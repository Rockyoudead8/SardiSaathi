import json
import unittest
from unittest.mock import AsyncMock, MagicMock, PropertyMock, patch

from livekit.agents import Agent, llm, stt
from live_voice import Intent, ReliefVoice, ReasoningProvider, workflow_understands, parse_interpretation, tool_catalog, VOICE_PROTOCOL


class LiveTurnTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        with patch.dict("os.environ", {"GNANI_API_KEY": "offline-placeholder", "VOICE_GEMINI_MODEL": ""}):
            self.voice = ReliefVoice(MagicMock(), "caller", "volunteer", "en")
        self.voice.browser = AsyncMock(side_effect=self.browser)
        self.voice.interpreter = MagicMock()
        self.voice.interpreter.invoke_async = AsyncMock()
        self.allow_replies = True
        async def no_speech(payload):
            return
            yield
        self.voice.conversation.respond = no_speech
        self.requests = []

    async def browser(self, method, data):
        self.requests.append((method, data))
        if method == "sardi.context":
            return {"sessionId": "session", "version": 2 if getattr(self, 'turn_id', '') else 1,
                    "turnId": getattr(self, 'turn_id', ''),
                    "flow": "", "selected": "Blanket delivery"}
        if method == "sardi.reply":
            return {"accepted": data.get("version") == 2 and self.allow_replies}
        self.payload = data
        self.turn_id = data.get("turnId")
        return {"say": "Verified backend result", "version": 2}

    async def reply(self, text):
        original = self.voice.browser
        async def versioned(method, payload):
            result = await original(method, payload)
            return {"protocol": VOICE_PROTOCOL, **result} if method == "sardi.context" else result
        context = llm.ChatContext()
        context.add_message(role="user", content=text)
        with patch.object(self.voice, "browser", versioned):
            return [chunk async for chunk in self.voice.llm_node(context, [], {})]

    def test_gemini_requires_explicit_choice_and_separate_key(self):
        with patch.dict("os.environ", {"GNANI_API_KEY":"speech", "GEMINI_API_KEY":"ai-studio-placeholder",
                                      "VOICE_GEMINI_MODEL":""}) as env:
            self.assertEqual(ReasoningProvider.production().model_id, "evon-v3.5")
            env["VOICE_GEMINI_MODEL"] = "gemini-2.5-flash"
            provider = ReasoningProvider.production()
            self.assertEqual(provider.base_url, "https://generativelanguage.googleapis.com/v1beta/openai/")
            self.assertNotIn("ai-studio-placeholder", repr(provider))
            provider.model(extract=True)
            del env["GEMINI_API_KEY"]
            with self.assertRaises(ValueError):
                ReasoningProvider.production()

    async def test_stale_client_cannot_dispatch(self):
        self.voice.browser.side_effect = [{"sessionId":"s","version":1,"protocol":1}]
        self.assertIn("refresh", (await self.reply("confirm"))[0])
        self.assertEqual(self.voice.browser.await_count, 1)

    async def test_single_selection_bound_to_original_transcript(self):
        self.voice.mode = "citizen"
        text = "मुझे nearby shelters के बारे में बताइए।"
        self.voice.interpreter.invoke_async.return_value = '{"acts":[{"tool":"read.shelters"}]}'
        self.voice.browser.side_effect = [
            {"sessionId":"s","version":2,"capabilities":{"reads":["shelters"]}},
            {"version":3,"say":"Verified listing","outcome":"read","authoritative":True}]
        self.assertEqual(await self.reply(text), ["Verified listing"])
        proposal = self.voice.browser.await_args.args[1]["hint"]["acts"]
        self.assertEqual(proposal, [{"kind":"read","capability":"shelters","text":text}])
        tools = json.loads(self.voice.interpreter.invoke_async.call_args.args[0])["context"]["tools"]
        self.assertNotIn("request.accept", tools)
        self.assertIn("read.shelters", tools)

    def test_tool_contract_rejects_unauthorized_or_unbound_calls(self):
        tools = tool_catalog({"reads":["weather","points"]})
        for acts in ([{"tool":"request.accept"}], [{"tool":"read.points","kind":"request"}],
                     [{"tool":"read.weather"},{"tool":"read.points"}]):
            with self.assertRaises(ValueError):
                parse_interpretation(json.dumps({"acts":acts}),"weather and points",tools)

    async def test_confirmation_is_not_inferred_by_model(self):
        self.assertEqual(await self.reply("हाँ"), ["Verified backend result"])
        self.voice.interpreter.invoke_async.assert_not_called()
        self.assertEqual(self.payload["text"], "हाँ")
        self.assertEqual(self.payload["version"], 1)
        self.assertTrue(self.payload["turnId"])

    async def test_answer_committed_by_browser_before_speech(self):
        phrase = "Will it still work when wet?"
        act = {"kind": "answer", "text": phrase, "answer": "Wool can still insulate when damp."}
        self.voice.interpreter.invoke_async.return_value = json.dumps({"acts": [act]})
        self.voice.browser.side_effect = [
            {"sessionId": "private-binding", "version": 8, "referenceId": "private-id",
             "recent": [{"id": "old", "user": "Why wool?", "agent": "It traps air."}]},
            {"version": 9, "say": "Browser-approved wording.", "authoritative": True}]
        self.assertEqual(await self.reply(phrase), ["Browser-approved wording."])
        sent = self.voice.browser.await_args.args[1]
        self.assertEqual(sent["hint"]["acts"], [act])
        self.assertEqual(sent["sessionId"], "private-binding")
        self.voice.interpreter.invoke_async.assert_awaited_once()
        prompt = self.voice.interpreter.invoke_async.call_args.args[0]
        self.assertIn("Why wool?", prompt)
        self.assertNotIn("private-", prompt)

    def test_speech_is_disjoint_from_actions(self):
        base = {"kind": "answer", "text": "Why?", "answer": "A short explanation."}
        for item in ({"answer": ""}, {"answer": "a"*481}, {"capability": "accept"},
                     {"count": 2}, {"kind": "read", "capability": "mine"}):
            with self.assertRaises(ValueError):
                parse_interpretation(json.dumps({"acts": [{**base, **item}]}), "Why?")
        with self.assertRaises(ValueError):
            parse_interpretation(json.dumps({"acts": [base, {"kind": "request", "text": "accept",
                                                              "capability": "accept"}]}), "Why? and accept")

    async def test_only_repeated_final_ids_are_dropped(self):
        async def events(*_):
            yield stt.SpeechEvent(type=stt.SpeechEventType.INTERIM_TRANSCRIPT, request_id="0")
            for key in [*map(str, range(129)), "128", "1", "", ""]:
                yield stt.SpeechEvent(type=stt.SpeechEventType.FINAL_TRANSCRIPT, request_id=key)
        with patch.object(Agent.default, "stt_node", events):
            ids = [e.request_id async for e in self.voice.stt_node(None, None)]
        self.assertEqual(ids, ["0", *map(str, range(129)), "", ""])

    async def test_nonmedical_danger_speaks_before_context_even_on_outage(self):
        self.voice.browser.side_effect = TimeoutError()
        for phrase in ("There is immediate danger here", "यहाँ खतरा है", "hum khatre mein hain"):
            ctx = llm.ChatContext()
            ctx.add_message(role="user", content=phrase)
            stream = self.voice.llm_node(ctx, [], {})
            self.voice.browser.reset_mock()
            self.assertIn("112", await anext(stream))
            self.voice.browser.assert_not_awaited()
            self.assertEqual([part async for part in stream], [])
        self.voice.interpreter.invoke_async.assert_not_awaited()

    async def test_shift_question_uses_authoritative_duty_read(self):
        self.voice.browser.side_effect = [
            {"sessionId": "session", "version": 3, "conversationIntent": "duty"},
            {"say": "You are off duty.", "authoritative": True}]
        self.assertEqual(await self.reply("Am I on duty?"), ["You are off duty."])
        self.assertEqual(self.voice.browser.await_args.args[1]["hint"], {"intent": "duty"})
        self.voice.interpreter.invoke_async.assert_not_awaited()

    async def test_compound_turn_preserves_distinct_read_and_refusal(self):
        phrase = "Not now; tell me which assignments are still open"
        acts = [{"kind": "decline", "text": "Not now"},
                {"kind": "read", "text": "tell me which assignments are still open", "capability": "incomplete"}]
        self.voice.interpreter.invoke_async.return_value = Intent(acts=acts).model_dump_json(exclude_none=True)
        self.voice.browser.side_effect = [
            {"sessionId": "synthetic", "version": 4, "capabilities": {"reads": ["incomplete"]}},
            {"version": 5, "say": "One unfinished assignment.", "authoritative": True}]
        self.assertEqual(await self.reply(phrase), ["One unfinished assignment."])
        sent = self.voice.browser.await_args.args[1]
        self.assertEqual(sent["hint"]["acts"], acts)
        self.assertEqual(sent["version"], 4)
        self.assertEqual(sent["text"], phrase)

    async def test_extracts_intent_but_does_not_speak_model_generated_success(self):
        self.voice.interpreter.invoke_async.return_value = Intent(
            intent="accept", number=2).model_dump_json()
        await self.reply("दूसरा काम लेना है")
        self.assertEqual(self.payload["hint"]["number"], 2)
        self.assertEqual(self.payload["text"], "दूसरा काम लेना है")
        self.assertIn("Blanket delivery", self.voice.interpreter.invoke_async.call_args.args[0])

    async def test_cannot_hear_is_audio_help_not_out_of_scope(self):
        self.voice.browser.side_effect = [
            {"sessionId": "session", "version": 1, "conversationIntent": "audio_help"},
            {"say": "Enable sound.", "authoritative": True}]
        await self.reply("cant hear you")
        self.assertEqual(self.voice.browser.await_args.args[1]["hint"]["intent"], "audio_help")
        self.voice.interpreter.invoke_async.assert_not_called()

    async def test_hindi_microphone_check_uses_current_final_turn(self):
        spoken = "क्या आपको मेरी आवाज़ आ रही है?"
        self.voice.browser.side_effect = [
            {"sessionId": "session", "version": 3, "conversationIntent": "mic_check"},
            {"say": "हाँ, आपकी आवाज़ आ रही है।", "authoritative": True}]
        self.assertEqual(await self.reply(spoken), ["हाँ, आपकी आवाज़ आ रही है।"])
        payload = self.voice.browser.await_args.args[1]
        self.assertEqual((payload["text"], payload["hint"]), (spoken, {"intent": "mic_check"}))
        self.voice.interpreter.invoke_async.assert_not_called()

    async def test_model_receives_utterance_and_app_owned_context(self):
        self.voice.interpreter.invoke_async.return_value = Intent(
            intent="details", number=1).model_dump_json()
        await self.reply("Tell me about the first one")
        method, payload = self.requests[0]
        self.assertEqual(payload, {"utterance": "Tell me about the first one"})
        self.assertEqual(method, "sardi.context")
        context_call = self.voice.interpreter.invoke_async.call_args.args[0]
        self.assertIn("Blanket delivery", context_call)
        self.assertIn("Tell me about the first one", context_call)
        self.assertNotIn("GNANI_API_KEY", context_call)

    async def test_explicit_switch_sets_timbre_before_speaking(self):
        self.voice.language = "hi"
        self.voice.browser.side_effect = [
            {"sessionId": "session", "version": 1, "requestedLanguage": "en"},
            {"say": "Yes, I'll speak English.", "language": "en", "authoritative": True}]
        with patch.object(ReliefVoice, "session", new_callable=PropertyMock) as session:
            self.assertEqual(await self.reply("Can you speak in English?"), ["Yes, I'll speak English."])
            session.return_value.tts.update_options.assert_called_once_with(language="en-IN")
        self.voice.interpreter.invoke_async.assert_not_awaited()

    async def test_failed_model_falls_back_and_failed_tool_never_claims_success(self):
        self.voice.interpreter.invoke_async.side_effect = RuntimeError()
        await self.reply("which jobs are nearby")
        self.assertEqual(self.payload["hint"]["acts"][0]["kind"], "clarify")
        self.voice.browser.side_effect = TimeoutError()
        self.assertEqual(await self.reply("yes"), ["Check the app before trying again."])

    async def test_missing_capability_clarifies_without_guessing(self):
        self.voice.interpreter.invoke_async.return_value = json.dumps({
            "acts": [{"kind": "read", "text": "What is left to do?"}]
        })
        await self.reply("What is left to do?")
        self.assertEqual(self.payload["hint"]["acts"][0]["kind"], "clarify")

    async def test_late_generated_reply_is_not_spoken_over_a_new_draft(self):
        self.allow_replies = False
        self.voice.conversation.respond = MagicMock()
        self.voice.interpreter.invoke_async.return_value = Intent(intent="details").model_dump_json()
        self.assertEqual(await self.reply("tell me more about that"), [])
        self.assertEqual(self.requests[-1][0], "sardi.reply")
        self.voice.conversation.respond.assert_not_called()

    async def test_strands_tool_stream_contains_the_awaited_browser_result(self):
        read = AsyncMock(return_value=[{"title": "Blanket delivery"}])
        tool = self.voice.conversation._volunteer_tools(read)[0]
        events = [event async for event in tool.stream(
            {"toolUseId": "read-1", "name": "read_available_tasks", "input": {}}, {})]
        read.assert_awaited_once_with("sardi.read", {"capability": "available_tasks"})
        self.assertIn("Blanket delivery", str(events))

    async def test_substantive_turn_uses_one_decision_and_same_snapshot(self):
        self.voice.mode = "citizen"
        phrase = "I need a blanket near Civil Lines post office."
        self.voice.interpreter.invoke_async.return_value = json.dumps({
            "acts": [{"kind":"request","capability":"report","text":phrase}]})
        self.voice.browser.side_effect = [
            {"sessionId":"s", "version":8, "workflow":"donate", "nextQuestion":"quantity",
             "lastQuestion":"How many blankets?", "recent":[{"id":"old","user":"blankets","agent":"How many blankets?"}]},
            {"version":9,"say":"Which area?","authoritative":True}]
        self.assertEqual(await self.reply(phrase), ["Which area?"])
        self.voice.interpreter.invoke_async.assert_awaited_once()
        data = self.voice.interpreter.invoke_async.call_args.args[0]
        self.assertEqual(data.count(phrase),1)
        self.assertEqual(json.loads(data)["context"]["lastQuestion"],"How many blankets?")
        self.assertEqual(self.voice.browser.await_args.args[1]["version"],8)
        self.assertEqual(self.voice.browser.await_count,2)
        self.assertTrue(workflow_understands("तीन लोग", {"nextQuestion": "count"}, "citizen"))
        self.assertFalse(workflow_understands("तीन लोग", {}, "citizen"))
        self.assertFalse(workflow_understands("I need food near there for them", {}, "citizen"))
        for mixed in ("Yes, but make it three", "नहीं, खाना कैसे मिलेगा?", "Five and check demand"):
            self.assertFalse(workflow_understands(mixed, {"nextQuestion":"quantity"}, "citizen"))

    async def test_late_authoritative_result_is_silent(self):
        self.voice.browser.side_effect = [{"sessionId":"s","version":3},
            {"version":5,"say":"Old answer","authoritative":True}]
        self.assertEqual(await self.reply("yes"), [])
