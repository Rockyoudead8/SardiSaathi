import json
import unittest
from unittest.mock import AsyncMock, MagicMock, PropertyMock, patch

from livekit.agents import llm
from live_voice import Intent, ReliefVoice, workflow_understands


class LiveTurnTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        with patch.dict("os.environ", {"GNANI_API_KEY": "offline-placeholder"}):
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
        context = llm.ChatContext()
        context.add_message(role="user", content=text)
        return [chunk async for chunk in self.voice.llm_node(context, [], {})]

    async def test_confirmation_is_not_inferred_by_model(self):
        self.assertEqual(await self.reply("हाँ"), ["Verified backend result"])
        self.voice.interpreter.invoke_async.assert_not_called()
        self.assertEqual(self.payload["text"], "हाँ")
        self.assertEqual(self.payload["version"], 1)
        self.assertTrue(self.payload["turnId"])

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
        self.assertEqual(self.payload["hint"], {})
        self.voice.browser.side_effect = TimeoutError()
        self.assertEqual(await self.reply("yes"), ["Check the app before trying again."])

    async def test_late_generated_reply_is_not_spoken_over_a_new_draft(self):
        async def generated(_):
            self.allow_replies = False  # Browser's draft changed before generated speech was accepted.
            yield "The first task is a blanket delivery."
        self.voice.conversation.respond = generated
        self.voice.interpreter.invoke_async.return_value = Intent(intent="details").model_dump_json()
        self.assertEqual(await self.reply("tell me more about that"), [])
        self.assertEqual(self.requests[-1][0], "sardi.reply")

    async def test_strands_tool_stream_contains_the_awaited_browser_result(self):
        read = AsyncMock(return_value=[{"title": "Blanket delivery"}])
        tool = self.voice.conversation._volunteer_tools(read)[0]
        events = [event async for event in tool.stream(
            {"toolUseId": "read-1", "name": "read_available_tasks", "input": {}}, {})]
        read.assert_awaited_once_with("sardi.read", {"capability": "available_tasks"})
        self.assertIn("Blanket delivery", str(events))

    async def test_common_turn_uses_only_context_and_guarded_workflow(self):
        self.voice.mode = "citizen"
        self.assertEqual(await self.reply("I need a blanket near Civil Lines post office."),
                         ["Verified backend result"])
        self.voice.interpreter.invoke_async.assert_not_awaited()
        self.assertEqual([name for name, _ in self.requests], ["sardi.context", "sardi.turn"])
        self.assertTrue(workflow_understands("तीन लोग", {"nextQuestion": "count"}, "citizen"))
        self.assertFalse(workflow_understands("तीन लोग", {}, "citizen"))
        self.assertFalse(workflow_understands("I need food near there for them", {}, "citizen"))
