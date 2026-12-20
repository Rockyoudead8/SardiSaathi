# Voice audit — 19 December 2026, pre-change working tree

`ReliefCall` submits typed text to `Dialogue.turn`. LiveKit dispatches
`live_voice.ReliefVoice`: Prisma final → `llm_node` → `sardi.context`
({utterance}) → `workflow_understands`/browser shortcut or Strands Evon
v3.5 (Vachana, temperature 0, Intent JSON schema, 4s deadline). The inline
system prompt asks for verbatim ordered acts and explicit new facts;
input is `{utterance,context}`. No Agent Builder setting is consulted.
`sardi.turn` sends `{text,hint,turnId,sessionId,version}` to `parseHint`
and the same Dialogue instance. `handle` checks literal confirmation
before `planTurn`; `executePlan` dispatches canonical reads or calls
`citizenTurn`/`volunteerTurn`. Single offline details and requests fall
through to these handlers. `review` captures an executable closure;
confirmation invokes the relief/API client under the browser session.
The worker speaks authoritative results directly. Otherwise
`conversational_agent.ReliefConversation` uses role prompts, read-only
`sardi.read` tools and `{caller_utterance,typed_extracted_facts,
app_owned_context,app_owned_workflow_result}`; `sardi.reply` checks
turn/version before accepting a rewrite. The model cannot call writes.

## Reproduction (Node + tsx, mock citizen, delhi-north-demo)

1. `find shelters` → Kashmere Gate demo. `नहीं, खाना कैसे मिलेगा?` →
   `मैं वह काम आगे नहीं बढ़ाऊँगी।` The food question disappears.
   `classify` consumes the full refusal, and the shelter selection survives.
   Exact spoken repetition was not reproduced offline.
2. `मैं सामान donate कैसे कर सकता हूँ?` → `request:donate`.
   Both planner and fallback use broad keyword matching. Injecting
   `{item:'SWEATERS'}` yields `sweaters कितने हैं?`: enum membership
   is checked without evidence. `हाँ` → `अभी पुष्टि के लिए कुछ नहीं है।`
   because no application-owned yes/no question exists.
3. `accept task 1` → `detail`, then volunteer handler. `operationalIntent`
   currently returns pickup_issue and reads only; the implicit read
   default is a future hazard. Duty is both a read and a command.
4. `tests/voice-eval.cjs` replaces fetch. 54 paired citizen reads,
   18 volunteer combinations and 18 recovery cases all bypass Evon,
   ASR, TTS and real HTTP. Injected hints exercise contracts only.
   `test_live_voice.py` mocks RPC and inference. No provider key was
   configured in the worker environment; LiveKit settings alone are insufficient.
