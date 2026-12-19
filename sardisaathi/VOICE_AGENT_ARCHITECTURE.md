# Saathi and Seva — implemented design, 19 December 2026

Status: local verification only. See [audit](VOICE_AGENT_ARCHITECTURE_AUDIT.md),
[capabilities](VOICE_AGENT_CAPABILITY_MATRIX.md) and [test record](LLM_MODEL_EVALUATION.md).

## Ownership and contracts

1. `ReliefCall.tsx` owns the session, text input, captions, draft edits and
   LiveKit RPC caller checks. Text uses local interpretation even during a
   call. Both paths use `Dialogue.turn`. Only completed messages enter the
   worker's interpretation loop. The installed Gnani plugin `stt.py` ignores
   nonfinal messages and maps `segment_id` to `request_id`. The worker keeps
   the last 128 distinct nonempty IDs in insertion order. Empty IDs pass
   through; identical words can be legitimate separate turns.
2. `live_voice.py` chooses deterministic shortcuts or Strands interpretation
   with prompt `relief-8`. `ReasoningProvider.production()` defaults to Evon
   v3.5. The optional `VOICE_GEMINI_MODEL` setting selects Gemini Flash on
   Google's native `generateContent` endpoint. Gnani handles speech in both cases.
   `ReliefVoice.interpret` selects the adapter for both live and evaluation use.
   `gemini_tools.py` declares role-scoped functions with typed arguments,
   uses `AUTO` mode: plain text becomes a general answer; typed functions
   become proposals. It rejects responses mixing plain text and functions.
   It accepts
   one to five calls, binds the original transcript for a single call
   and requires quoted source clauses for multiple calls. It normalizes
   proposals into the existing `Intent` contract without executing tools.
   Invalid results and provider errors are logged by code only.
   The browser and worker require voice protocol 2; an incompatible client
   receives a refresh instruction before inference. This is independent of storage schema.
   `tool_catalog` describes only the current role's allowed capabilities.
   The browser supplies their descriptions from `roleCapabilities`, along
   with current topic, pending questions, choices and bounded history. The
   shelter page and voice catalog share `shelter-help.ts`: citizens can
   submit a shelter help report after review; only staff reserve a bed.
   For a single selection the worker binds the transcript to the selected
   tool, e.g. `{"acts":[{"tool":"read.shelters"}]}`. Multi-act decisions
   still require ordered quotations. These are JSON proposals, not executable calls.
   `model_context` passes up to six recent exchanges and selected workflow fields.
   Session bindings and structured record IDs stay outside the model input.
   On failed interpretation or an uninformative single response the browser
   can recover permitted local reads via `recoverReads`. Recovery cannot
   create an action. Unknown requests may still require clarification. `Intent` and
   `SpeechAct` validate proposals; the model has no write tool.
   A single `{kind:"answer",text,answer}` can stand alone or accompany reads.
   The quote binds it to the caller's words. The answer is at most 480 characters.
   `generatedSpeech.ts` screens it for operational claims, sensitive data and
   confirmation prompts. These checks are heuristic and cannot prove accuracy.
   The browser commits the accepted text to history before speech. Side questions
   leave missing fields open and suspend executable reviews until reviewed again.
3. Schema 2 separates `pendingQuestion` (yes/no target or field),
   `pendingChoice` (ordered task or shelter IDs) and `pendingConfirmation`
   (summary and deadline). `version` is the per-session revision.
   `sardi.turn` takes `{sessionId,version,turnId,text,hint}`. Browser
   rejects wrong sessions, stale revisions and recent duplicate IDs.
   `parseHint` bounds proposals to five ordered acts. `planner.ts`
   checks quoted coverage, role/capability, operation kind and reference
   text. `Dialogue` constrains suggested counts, ordinals and locations
   to the utterance and re-extracts item, condition and method locally.
   Unknown synonyms may need another question. There is no durable entity
   provenance ledger.
   Seva resolves a task name or number against the last displayed choices.
   Before opening a task review it refreshes the selected task by its stored
   ID, so a changed sort order cannot redirect the operation.
4. `executePlan` dispatches canonical reads through the authenticated
   client. The separate `sardi.read` interface remains available for compatibility.
   Live turns skip optional narration and its tools. A review stores an in-memory closure
   bound to the reviewed payload. Only a separate explicit confirmation
   executes it. The deadline uses the existing 15-minute retention window.
   Editing rebuilds the review. A failed write with unknown outcome blocks
   automatic replay. The backend owns authorization, validation and
   conditional writes. Incident and donation creation carry idempotency
   keys. Browser controls alone cannot guarantee distributed exactly-once delivery.
5. `sardi.turn` returns `{say,pending,failed,receipt,turnId,version,language,authoritative,outcome}`;
   receipt is a boolean. The worker rejects mismatched turn IDs and revisions.
   Non-authoritative fallback wording requires browser acceptance via `sardi.reply`.
   Session storage is scoped to signed-in user, role, area and API mode;
   a restored summary requires review again. Guest state stays in memory.
   Session snapshots can contain bounded transcripts and locations.
   Avoid entering private details. Never copy raw session storage into logs.

## Observed changes

| Input | Before | Now |
|---|---|---|
| Decline a shelter and ask about food | Lost food question, retained shelter selection | Clears selection, explains reporting, makes no availability promise |
| `नहीं, shelter नहीं चाहिए। क्या खाने की मदद मिल सकती है और मेरे पुराने report का status भी बता दो?` | Refusal could absorb a new topic | Decline, food explanation, session-scoped tracking |
| `मैं सामान donate कैसे कर सकता हूँ?` | Registration | Explains process and offers to start |
| `हाँ` after invitation | Nothing to confirm | Asks item; repeated yes repeats field question |
| Inject `SWEATERS` without saying it | Quantity prompt for sweaters | No item or quantity added |
| `accept task 1` | Implicit detail handler | Explicit reviewable request; reads and writes checked separately |
| Need blankets after checking demand | Could start donation | Need report; donation requires offer context |
| Unknown opening | Unconditional detail | Clarification |

[Shelter → food](docs/voice-screens/food-after-shelter.png) ·
[Process → invitation → item](docs/voice-screens/donation-question.png).
These are Chrome text interactions with local synthetic data.

## Rollback and release

No deployment or database migration. Roll back the web and worker builds
together to the previous tested artifacts. Drain calls and end sessions
before changing versions. Reconcile uncertain submissions via tracking;
never replay them. Schema 2 accepts older snapshots without the new offer
field; do not rely on an older browser to understand version 2 questions.
Run the suites in the test record before re-enabling calls. Keep candidate
providers out of the production worker until live gates pass.
