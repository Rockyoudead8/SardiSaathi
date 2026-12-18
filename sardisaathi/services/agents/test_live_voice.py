import json
import unittest
from unittest.mock import AsyncMock, MagicMock, patch

from livekit.agents import llm
from live_voice import Intent, ReliefVoice


class LiveTurnTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        with patch.dict("os.environ", {"GNANI_API_KEY": "offline-placeholder"}):
            self.voice = ReliefVoice(MagicMock(), "caller", "volunteer", "en")
        self.voice.browser = AsyncMock(side_effect=self.browser)
        self.voice.interpreter = MagicMock()
        self.voice.interpreter.invoke_async = AsyncMock()
        async def no_speech(payload):
            return
            yield
        self.voice.conversation.respond = no_speech
        self.requests = []

    async def browser(self, method, data):
        self.requests.append((method, data))
        if method == "sardi.context":
            return {"flow": "", "selected": "Blanket delivery"}
        self.payload = data
        return {"say": "Verified backend result"}

    async def reply(self, text):
        context = llm.ChatContext()
        context.add_message(role="user", content=text)
        return [chunk async for chunk in self.voice.llm_node(context, [], {})]

    async def test_confirmation_is_not_inferred_by_model(self):
        self.assertEqual(await self.reply("हाँ"), ["Verified backend result"])
        self.voice.interpreter.invoke_async.assert_not_called()
        self.assertEqual(self.payload, {"text": "हाँ", "hint": {}})

    async def test_extracts_intent_but_does_not_speak_model_generated_success(self):
        self.voice.interpreter.invoke_async.return_value.structured_output = Intent(
            intent="accept", number=2)
        await self.reply("दूसरा काम लेना है")
        self.assertEqual(self.payload["hint"]["number"], 2)
        self.assertEqual(self.payload["text"], "दूसरा काम लेना है")
        self.assertIn("Blanket delivery", self.voice.interpreter.invoke_async.call_args.args[0])

    async def test_model_receives_utterance_and_app_owned_context(self):
        self.voice.interpreter.invoke_async.return_value.structured_output = Intent(
            intent="details", number=1)
        await self.reply("Tell me about the first one")
        method, payload = self.requests[0]
        self.assertEqual(payload, {"utterance": "Tell me about the first one"})
        self.assertEqual(method, "sardi.context")
        context_call = self.voice.interpreter.invoke_async.call_args.args[0]
        self.assertIn("Blanket delivery", context_call)
        self.assertIn("Tell me about the first one", context_call)
        self.assertNotIn("GNANI_API_KEY", context_call)

    async def test_failed_model_falls_back_and_failed_tool_never_claims_success(self):
        self.voice.interpreter.invoke_async.side_effect = RuntimeError()
        await self.reply("which jobs are nearby")
        self.assertEqual(self.payload["hint"], {})
        self.voice.browser.side_effect = TimeoutError()
        self.assertEqual(await self.reply("yes"), ["Check the app before trying again."])
