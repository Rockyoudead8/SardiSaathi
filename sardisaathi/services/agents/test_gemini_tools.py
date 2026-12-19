import json
import unittest
from unittest.mock import AsyncMock, patch

import httpx
from livekit.agents import llm
import gemini_tools
from live_voice import (ReasoningProvider, ReliefVoice, VOICE_PROTOCOL, decision_error,
                        tool_catalog)


def response(*calls):
    return {"candidates": [{"finishReason": "STOP", "content": {"parts": [
        {"functionCall": {"name": name, "args": args}} for name, args in calls]}}]}


class NativeTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        with patch.dict("os.environ", {"GEMINI_API_KEY": "offline-test"}):
            provider = ReasoningProvider.gemini("gemini-2.5-flash")
        self.voice = ReliefVoice(None, "synthetic", "citizen", "en", provider=provider)
        self.tools = tool_catalog({"reads": ["shelters", "weather"], "reviewableActions": ["report"]})
        self.snapshot = {"tools": self.tools, "role": "CITIZEN"}

    async def test_native_wire_and_browser_commit(self):
        def handler(request):
            self.assertEqual(request.url.host, "generativelanguage.googleapis.com")
            self.assertTrue(request.url.path.endswith(":generateContent"))
            self.assertFalse(request.url.query)
            data = json.loads(request.content)
            self.assertEqual(data["toolConfig"]["functionCallingConfig"]["mode"], "AUTO")
            tools = {x["name"]: x for x in data["tools"][0]["functionDeclarations"]}
            self.assertIn("read_shelters", tools)
            self.assertNotIn("request_accept", tools)
            self.assertNotIn("confirm", tools)
            self.assertEqual(tools["answer"]["parameters"]["required"], ["text", "answer"])
            return httpx.Response(200, json=response(("read_shelters", {})))

        select = gemini_tools.select
        self.voice.browser = AsyncMock(side_effect=[
            {"sessionId": "s", "version": 1, "protocol": VOICE_PROTOCOL,
             "capabilities": {"reads": ["shelters"]}},
            {"say": "App result", "authoritative": True, "version": 2}])
        text = "मुझे nearby shelters के बारे में बताइए।"
        ctx = llm.ChatContext()
        ctx.add_message(role="user", content=text)
        async def offline(*args):
            return await select(*args, transport=httpx.MockTransport(handler))
        with patch.object(gemini_tools, "select", offline):
            self.assertEqual([x async for x in self.voice.llm_node(ctx, [], {})], ["App result"])
        self.assertEqual(self.voice.browser.await_args.args[1]["hint"]["acts"],
                         [{"kind":"read","capability":"shelters","text":text}])

    async def test_direct_prose_cannot_dispatch_a_function(self):
        utterance = "How does a forecast work?"
        data = response()
        parts = data["candidates"][0]["content"]["parts"]
        parts.extend([{"text": "A forecast uses observations "}, {"text": "to model future conditions."}])
        functions = gemini_tools.declarations(self.tools)
        proposal = gemini_tools.decode(data, functions, utterance)
        with patch.object(gemini_tools, "select", return_value=proposal):
            intent = await self.voice.interpret(utterance, self.snapshot)
            self.assertEqual(intent.acts[0].kind, "answer")
            self.assertIsNone(intent.acts[0].capability)
            self.assertIn("model future conditions", intent.acts[0].answer)
        parts.append({"functionCall": {"name": "read_weather", "args": {}}})
        with self.assertRaisesRegex(ValueError, "expected_function"):
            gemini_tools.decode(data, functions, utterance)

    async def test_only_valid_ordered_clauses(self):
        functions = gemini_tools.declarations(self.tools)
        utterance = "Why wool? and weather"
        for name, args, reason in [
            ("request_accept", {}, "unknown_function"),
            ("read_weather", {"answer":"private"}, "argument_shape"),
            ("read_shelters", {"count":True}, "argument_type"),
            ("read_shelters", {"number":4}, "argument_range"),
            ("request_report", {"location":"private"}, "ungrounded_location")]:
            with self.assertRaises(ValueError) as failure:
                gemini_tools.decode(response((name, args)), functions, utterance)
            self.assertEqual(decision_error(failure.exception), reason)
        data = response(("answer", {"text":"Why wool?", "answer":"It traps air."}),
                        ("read_weather", {"text":"weather"}))
        proposal = gemini_tools.decode(data, functions, utterance)
        with patch.object(gemini_tools, "select", return_value=proposal):
            intent = await self.voice.interpret(utterance, self.snapshot)
            self.assertEqual([a.kind for a in intent.acts], ["answer", "read"])
            with self.assertRaises(ValueError):
                await self.voice.interpret("omitted " + utterance, self.snapshot)

    def test_duty_direction_is_required_and_false_is_preserved(self):
        functions = gemini_tools.declarations(tool_catalog({"reads": ["duty"], "reviewableActions": ["duty"]}))
        off = response(("request_duty", {"available": False}))
        self.assertIs(gemini_tools.decode(off, functions, "End my shift")["acts"][0]["available"], False)
        for args in ({}, {"available":"false"}, {"available":0}):
            with self.assertRaises(ValueError):
                gemini_tools.decode(response(("request_duty", args)), functions, "End my shift")

    async def test_quota_error_no_retry_or_payload_in_diagnostics(self):
        calls = []
        def handler(request):
            calls.append(request.url.host)
            return httpx.Response(429, text="private")
        with self.assertRaises(httpx.HTTPStatusError) as failure:
            await gemini_tools.select(self.voice.provider, "private", self.snapshot,
                                      transport=httpx.MockTransport(handler))
        self.assertEqual(decision_error(failure.exception), "http_429")
        self.assertEqual(len(calls), 1)
