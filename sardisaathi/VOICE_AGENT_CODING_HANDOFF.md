# SardiSaathi voice agents — coding agent handoff

**Repository snapshot:** 2026-12-19 · **Runtime:** Next.js/TypeScript + Python/LiveKit/Strands + Node/TypeScript relief APIs · **Production rollout:** unverified

Use this file as engineering context for work on Saathi (citizen) and Seva (volunteer). It describes the implementation and open issues. The accompanying task determines what to change. This file alone does not authorize deployment, paid inference, access to private data, or real relief operations.

## 1. Establish the working tree

- Resolve all paths below from the directory containing `package.json`, `apps/web`, `services/agents` and `services/backend`. In the original workspace this is `sardisaathi/` beneath the Git root.
- Read `AGENTS.md`, `PROJECT_CONTEXT.md`, `DECISIONS.md`, `TASKS.md`, `docs/ai-agents.md` and `docs/api-contracts.md`. Inspect `git status --short` and the working files before editing. Preserve unrelated changes. At handoff, important voice files were uncommitted, including the planner and tests. A clean clone may differ.
- Verify this inventory against the checkout. If files are missing, identify the revision mismatch before recreating code. Treat source and reproducible tests as authoritative. The historical audit describes the **pre-fix** state.
- Keep both roles on the shared dialogue engine. Preserve English, Hindi and Hinglish. Explain architectural or stack changes and obtain approval before introducing them. Never invent an API to fill a capability gap.

## 2. Runtime ownership and source map

| Path | Entry points and responsibilities |
|---|---|
| `apps/web/src/components/shared/ReliefCall.tsx` | `begin`, `connect`, `process`, `respond`, `toText`; one active `Dialogue`, LiveKit RPC registration, transcript, playback, draft correction, review and evidence UI. |
| `apps/web/src/app/api/voice-session/route.ts` | `POST /api/voice-session`; checks mode/language/area and backend session, issues short-lived room token and dispatches worker. |
| `services/agents/live_voice.py` | `entrypoint`, `ReliefVoice.stt_node`, `llm_node`, `tts_node`, `workflow_understands`, `ReasoningProvider`, `Intent`, `SpeechAct`, `parse_interpretation`. Owns media, fast path, model extraction, RPC and spoken output. |
| `services/agents/conversational_agent.py` | `ReliefConversation.respond`, `_citizen_tools`, `_volunteer_tools`; optional response generation with role-scoped read tools. |
| `apps/web/src/lib/voice/dialogue.ts` | `Dialogue.turn → handle → executePlan`, `citizenRead`, `citizenTurn`, `readShift`, `volunteerTurn`, `review`, `read`, `context`, `correct`, `editDraft`, `restore`, `save`. Owns mutable conversation state and execution. |
| `apps/web/src/lib/voice/planner.ts` | `validateActs`, `planTurn`, `classify`, `permitted`; role lists, canonical read phrases, quoted coverage, proposal conflicts and local fallback. |
| `apps/web/src/lib/voice/operations.ts` | `operationalIntent`, `dutyCommand`; distinguishes shift commands, task actions and operational queries. |
| `apps/web/src/lib/voice/{guide,transcript,session,diagnostics}.ts` | Need/number extraction, captions, session storage key and stage telemetry. |
| `apps/web/src/lib/api/client.ts`, `apps/web/src/lib/auth/session.tsx` | Session-aware HTTP calls, scoped credentials, voice correlation and session lifecycle. Follow `relief(...)` imports in `dialogue.ts` for the exact mutation adapter. |
| `services/backend/src/handlers/`, `services/backend/src/services/` | Authoritative input validation, identity, ownership, permitted transitions, idempotency and persistence. Start with `incidents`, `donations-rewards`, `volunteers-tasks`, `shelters`, `intelligence`. |
| `packages/shared-contracts/src/` | Shared domain DTOs and enums. Live conversation proposals also have separate Python and browser schemas; update both when changing them. |
| `services/agents/evaluate_reasoning.py`, `services/agents/test_live_voice.py`, `tests/voice-*.{cjs,mjs}` | Provider-only evaluation, mocked worker contracts, dialogue/HTTP/browser verification. |

The custom Python worker invokes Gnani directly. Changing Gnani Agent Builder settings does not modify this path. The browser executes domain requests through the existing API client. The Python worker has no direct database or domain write tool. Keep server-side authorization independent of browser and model decisions.

## 3. Trace a turn before changing it

```text
VOICE
  ReliefCall.connect → Next POST /api/voice-session → LiveKit room
  → Python entrypoint → Silero VAD + Gnani Prisma STT → committed message
  → llm_node → sardi.context → fast path OR Strands/Evon → validated hint
  → sardi.turn → ReliefCall.process → Dialogue.turn

TEXT
  ReliefCall message form → process → Dialogue.turn (local interpretation)

SHARED
  Dialogue.turn → handle
    → explicit answer / decline / language / safety branches
    → planTurn → executePlan → canonical reads or draft/review
    → single local detail/request may fall through to role handler
    → separate confirmation → captured operation → authorized backend
  → Answer → UI

VOICE OUTPUT
  sardi.turn response → browser wording (no second model or tool call)
  → revision check and optional sardi.reply acceptance → Gnani Timbre TTS
  → LiveKit remote track → browser playback
```

### Session and media

- `POST /api/voice-session` accepts `{mode:"citizen"|"volunteer", language:"en"|"hi"|"hinglish", areaId:string}`. Signed-in callers send authorization. Outside the gated loopback demo, live audio requires a verified session and matching role. Demo identity headers are development-only.
- The route returns `{url,token}` with `no-store`. The two-minute join token grants one random room, microphone publishing, subscription and data. The room has two participants; dispatch name `sardisaathi`, metadata `{participant,callTrace,mode,language}`. The worker limits a call to five minutes. Switching back from text requests a fresh ticket. The rolling one-minute limit permits three tickets per identity and twelve total per process, with `Retry-After` on throttling.
- Prisma `prisma-v3.0` uses Hindi/English codemix. The inspected plugin ignores nonfinal events and maps `segment_id` to `request_id`. Do not assume live partial captions. The worker drops repeated nonempty IDs within a FIFO window of 128. Missing IDs pass through. Do not deduplicate by transcript text: two separate “yes” turns can be legitimate.
- LiveKit preemptive generation is disabled. The worker derives a stable UUID from the message ID, requests context, and sends a bounded transcript (1,000 characters). Timbre `timbre-v3.0` uses Shivani for Saathi and Devansh for Seva. TTS waits for the first reply chunk so a language change applies to that turn.
- On provider failure, preserve the draft and allow text continuation. Text shares state and confirmation behavior but bypasses Evon, ASR and TTS. A successful text test cannot establish voice quality.

### Browser RPC contract

Browser methods verify the caller is an agent in the current room. Do not accept an identity, API path, credentials or executable action supplied by model output.

| Method | Worker → browser | Browser → worker / invariant |
|---|---|---|
| `sardi.context` | `{opening:true}`, `{utterance}` or `{}` | Greeting or bounded app-owned context: role, language, workflow, draft, choices, pending state, capabilities, recent exchanges, session/revision and optional shortcuts. Keep payload within LiveKit limits. |
| `sardi.turn` | `{protocol:2,text,hint,turnId,sessionId,version}` | `{say,pending,failed,receipt,turnId,version,language,authoritative,outcome}` for a normal result. `receipt` is a boolean; private tracking tokens stay in the browser. Rejected or duplicate turns can return empty speech. |
| `sardi.read` | `{capability,...args,sessionId,turnId,version}` for bound worker reads | Limited role-specific public/owned data. Validate scope and input. Names may differ from planner names, e.g. `available_tasks` vs `nearby`, `latest_status` vs `track`. |
| `sardi.reply` | `{turnId,version,say}` | `{accepted}`. Only accept optional wording for the current committed exchange. Suppress stale generated speech. |

### Interpretation and planning

`ReasoningProvider.production()` defaults to `evon-v3.5` with JSON prompt `relief-8`. A worker-only `VOICE_GEMINI_MODEL` selects Gemini Flash with a separate `GEMINI_API_KEY`. Never send real relief records to a free-tier demo provider. `ReliefVoice.interpret` routes Gemini to `services/agents/gemini_tools.py` (`gemini-tools-5`), which calls native `generateContent` with typed function declarations and decodes proposals into `Intent`. Live turns use an eight-second deadline for Gemini and four seconds for Evon. Inspect `decision_error` codes and `services/agents/test_gemini_tools.py` for validation failures. See `LLM_MODEL_EVALUATION.md` for the latest routing comparison.

`sardi.context` advertises `protocol:2`. `model_context` removes RPC bindings. `tool_catalog` expands role capabilities into named tools. `parse_interpretation` converts the selected tool to the internal act contract. A single selection can omit `text`; the worker binds the actual transcript. Several selections require explicit verbatim clauses. `recoverReads` reuses the local planner for failed or uncertain interpretation only when the recovered plan consists of permitted reads. Trace `voice_stage=interpret` and `voice_stage=commit` by turn to distinguish model decisions from what the application executed.

Input to the interpreter: `{utterance,context}`. Example **proposal** for a citizen:

```json
{
  "acts": [
    {"kind": "decline", "text": "नहीं"},
    {"kind": "explain", "capability": "food_help", "text": "खाना कैसे मिलेगा?"}
  ]
}
```

- `acts` may contain 1–5 entries. Kinds: `answer`, `read`, `request`, `correct`, `decline`, `pause`, `resume`, `explain`, `clarify`, `outside`, `detail`. There is no model-authorized confirmation kind.
- Voice only: `{kind:"answer", text:<quote>, answer:<speech>}` is limited to one per turn, alone or with reads. `generatedSpeech.ts` screens the text. General speech can be wrong; never use it as evidence for a field or a tool result. An interrupted confirmation requires fresh review. `model_context` selects workflow state and up to six prior exchanges. `interpretationFailed` permits recovery through local reads only; otherwise ask for a retry.
- `text` quotes the current turn in order. Optional fields: `capability`, `reference`, `field`, `location`, `count` (1–1000), `number` (ordinal 1–3). Inspect `Intent` for legacy top-level fields and safety flags. Domain validators may impose tighter limits.
- `parse_interpretation` checks shape, missing operational capabilities and ordered quote coverage. `parseHint` and `validateActs` check the RPC boundary. `planTurn` checks quoted references, role, operation kind and conflicts. Invalid browser proposals can produce clarification. Valid JSON alone does not establish correct meaning.
- The planner combines model proposals, deterministic policies and a regex-based offline fallback. It is not a complete semantic parser. Avoid adding broad keyword routes. A single request for “food and blankets” must preserve both needs. A refusal followed by a question must preserve both acts.
- `Dialogue` checks suggested values against the current utterance and extracts item, condition and handover method locally. Do not silently fill missing values from examples, earlier unrelated results or a model guess. Location and count ambiguity still need adversarial tests. There is no durable field-level provenance ledger.

## 4. State transitions and write boundary

`schemaVersion: 2` identifies the snapshot format. `version` is a conversation revision. `sessionId`, `turnId` and `callTrace` have different lifetimes. `callTrace` correlates a call; it is not an idempotency key.

| State | Meaning | Handling an affirmative |
|---|---|---|
| `pendingQuestion.kind === "yes_no"` | Invitation to begin donation, check demand or start food report | Start the indicated draft or read. Never submit. |
| `pendingQuestion.kind === "field"` | A required detail is missing | Ask for the actual field again. Never manufacture an item or quantity. |
| `pendingChoice` | Ordered shelter/task IDs | Ask for a selection when ambiguous; resolve against the stored list and current authorized data. |
| `pendingConfirmation` | Exact review summary and expiry backed by an in-memory closure | Only a separate, explicit confirmation may execute the captured operation. |
| Restored review / expired review | Summary exists without executable approval | Require fresh review. Never reconstruct approval from history. |
| `uncertain` | A write may have reached the server | Block blind retries. Reconcile through tracking or the assignments view. |

- `turn` guards closed/busy state, recent turn IDs and expected version. The recent-ID window is bounded. Corrections and draft edits invalidate previous approvals. The review expires after 15 minutes; session inactivity and LiveKit call duration use separate timers.
- `frame()` / `shiftFrame()` retain a paused workflow. `resumeDraft()` rebuilds the next question or review. There is one paused frame per role, not an unbounded workflow stack. A declined action must never be resurrected by a subsequent “yes”.
- `sessionStorage` key `sardi.relief.conversation.v1` is retained for compatibility despite schema 2. Signed-in snapshots are scoped to identity, role, area, API mode and authentication state. Guests use memory. Recent exchanges and locations can be sensitive. Keep receipts, tracking tokens, credentials and raw transcripts out of diagnostics.
- `review(summary, execute)` prepares an operation. Explicit confirmation clears the pending action and saves uncertain state before I/O. Use backend results to report success. Reconcile conflicts, authorization failures and timeouts separately. Incident and donation creation use idempotency keys; the backend remains responsible for atomic persistence and ownership checks. Do not claim distributed exactly-once execution from client guards.

## 5. Capabilities and constraints

| Role | Read / explain | Reviewable actions and handoffs |
|---|---|---|
| Saathi | `weather`, `shelters`, `points`, `ledger`, `catalogue`, `activity`, `demand`, `track`, `gaps`; explain `categories`, `donation_process`, `food_help` | `report`, `donate`. One donation category per review. Track only matching session receipts. |
| Seva | `nearby`, `mine`, `details`, `duty`, `next_task`, `gaps`, `incomplete`, `history` | `accept`, `start`, `handover`, `complete`, `pickup_issue`, `shortage`, `reassign`, `blocked`, `duty`, `field_need`. Some open a form or evidence flow; inspect handler before assuming a write. |

1. `duty` can be a read or command. `dutyCommand` requires the caller's words for a shift change. Never classify every operation except pickup issues as a read.
2. A donor who cannot be reached is a pickup issue. Resolve one active owned pickup or ask which one. Current recovery is a confirmed reassignment request with a note. No dedicated issue-code persistence or automatic coordinator notification is established.
3. Completion requires evidence and human review. `history` explains the feed limitation. `field_need` hands off to reporting. Scheduled availability, arrival events, routing and voice bed reservation are unsupported.
4. A shelter listing is not a reservation. Filter verified, operational records and show timestamp/capacity cautiously. Volunteer activity is aggregate only. Food reporting cannot guarantee supply, responder availability or delivery.
5. Donations are submitted before separate verification. No regulated medicine flow, autonomous verification, reward crediting or incident resolution. Catalogue offers are simulated.
6. For imminent danger give immediate 112 guidance. Never diagnose or imply dispatch. Do not disclose private contacts, locations of vulnerable people, private evidence URLs or tracking tokens.

## 6. Regression fixtures to preserve

| Sequence | Required assertion |
|---|---|
| `find shelters` → `नहीं, खाना कैसे मिलेगा?` | Drop shelter focus, explain food reporting, no reused bed result and no write. |
| `नहीं, shelter नहीं चाहिए। क्या खाने की मदद मिल सकती है और मेरे पुराने report का status भी बता दो?` | Decline → food explanation → authorized tracking attempt. No fabricated status. |
| `मैं सामान donate कैसे कर सकता हूँ?` → `हाँ` → `हाँ` | Explain → ask item → ask item again. No submission and no invented sweater. |
| Inject `item:SWEATERS`, a location and a count absent from speech | Draft must not acquire those values. |
| `What can I donate?` → `yes` → `Two people need blankets near Civil Lines` | Explain categories → demand read → report draft. Never turn the need into a donation. |
| `I need food and blankets` | One coherent report containing both needs. |
| `accept task 1` with conflicting model read | Clarify; no read or write based on the conflicting proposal. |
| `Donor phone nahi utha raha` with model decline | Do not silently cancel the active task. Clarify the conflict. |
| Explicit review → concurrent confirmations / stale revision / expired review | At most one matching local mutation; stale or expired approval cannot write. |
| Edit a field, switch user, restore a review, fail a tool or receive a late model reply | Preserve unrelated fields; isolate users; require re-review; never fabricate success or overwrite newer state. |

## 7. Run and verify

Windows PowerShell, from the application root. Check existing listeners and workers first. `npm.cmd run dev` starts the local web app (`127.0.0.1:3000`) and seeded, in-memory API (`127.0.0.1:4000`). Use the local demo only with synthetic records.

```powershell
npm.cmd run test:dialogue
npm.cmd run test:voice-eval
npm.cmd run test:voice-policy
npm.cmd run test:voice-local
npm.cmd run test:speech
npm.cmd test
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run build
```

`test:voice-local` launches its own temporary backend on port 4197. `test:voice-panel` needs the running app and Chrome. `test:speech` exercises simulated speech integrations, not the live Gnani stack.

```powershell
# From services/agents, using the repository's live worker virtual environment
.\.venv\Scripts\python.exe -m unittest -q
# Start only if no matching worker is already running:
.\start-local.ps1
```

LiveKit credentials: `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`. Worker additionally needs `GNANI_API_KEY`. `start-local.ps1` can load these from ignored `apps/web/.env.local`. Keep secrets server-side. Never print the file, put values in commands, or commit secrets. The evaluator is a separate process and needs the key in its own environment.

```powershell
# Opt-in live tests only. These consume provider resources.
# From the application root, with a running app and worker:
node tests/voice-live.mjs
# From services/agents, with GNANI_API_KEY available in the process:
.\.venv\Scripts\python.exe evaluate_reasoning.py --baseline-only --repeats 2
```

### Evidence at handoff (2026-12-19)

- **Offline:** 90 generated scenarios plus 27 topic switches passed. Fixtures and mocked HTTP; zero Evon calls. Python suite: 21 passed. Backend suite: 18 passed. Lint, typecheck and local production compilation passed during implementation.
- **Local HTTP:** synthetic shelter lookup, report/donation submission and tracking, concurrent confirmation, session isolation and volunteer duty readback passed. This uses local auth and an in-memory store.
- **Live media:** Chrome with synthetic English audio transcribed “How can I donate blankets?”, displayed process guidance and an invitation, and showed a playing remote audio element. No submission. This does not verify physical microphones, perceived audio quality or which prompt revision an already-running worker loaded.
- **Live interpretation only:** Evon `relief-4` scored **10/16** exact matches across eight development inputs repeated twice (p50 622.5 ms, p95 1850 ms). No transport or schema failures in that rerun. Remaining semantic errors included category vs process, skipped refusal and an accept command interpreted as a lookup. `relief-5` regressed to 5/16 and was reverted. This is not held-out end-to-end accuracy. No alternative provider was verified.

## 8. Debugging and next implementation priorities

1. Reproduce with synthetic data. Compare the committed transcript, proposed acts, `context().lastPlan`, actual API calls and rendered answer. Identify the first divergence. Separate ASR errors from interpretation, planning, execution, reply and playback errors.
2. Inspect browser `sardi.voice` events by `turnId` and worker `voice_stage` events by call/turn. Keep diagnostics limited to stage, timing, identifiers and fixed outcome codes. Never paste raw private payloads into a ticket.
3. Prioritize semantic coverage, explicit field provenance, reference expiry and safe uncertainty. Add held-out multilingual sequences beyond existing fixtures. Evaluate another authorized model using identical prompts, contexts and assertions before considering a switch. Measure tool arguments and final outcomes separately.
4. Test genuine Hindi/Hinglish speech, interruptions, missing segment IDs, reconnections, cross-account isolation, concurrent task claims and timeout reconciliation in an approved environment. No production readiness claim until those gates pass.
5. For a new capability, trace the backend contract first. Update planner role lists and `permitted`, context exposure, Python interpretation, the role handler, optional read-tool mapping, UI and negative tests together. If the API is absent, document the gap. Keep safety and authorization server-enforced.
6. Report changed files, commands, exact results, model/prompt version, mocked vs real dependencies, unverified behavior and rollback steps. Roll web and worker artifacts back together after draining calls; reconcile uncertain outcomes before retrying.

**Related files if present:** `VOICE_AGENT_ARCHITECTURE_AUDIT.md` (pre-fix reproduction), `VOICE_AGENT_ARCHITECTURE.md` (implementation overview), `VOICE_AGENT_CAPABILITY_MATRIX.md` (coverage), `LLM_MODEL_EVALUATION.md` (test evidence), `docs/voice-screens/` (screenshots).
