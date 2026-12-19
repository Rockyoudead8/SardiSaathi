# Voice agent system audit

Scope: Saathi and Seva, starting at `099931ec` plus the uncommitted operational-intent work described in [the capability audit](VOICE_AGENT_AUDIT.md). The matrix in that audit is the API inventory, including features available only through forms.

## Phase 1: observed path and failure mechanism

1. Next `app/api/voice-session/route.ts` checks the backend session and issues a short-lived LiveKit room ticket; this Node route does not interpret speech. `ReliefCall.connect` publishes the caller's microphone. The worker's `live_voice.entrypoint` owns Prisma ASR, Silero VAD, Evon/Strands and Timbre. The installed Prisma adapter advertises final-only transcription. A browser caption and a committed user message are different events; only the latter can advance a workflow.
2. `ReliefVoice.llm_node` requests browser context before extraction. The old `Intent` schema offers **one** intent plus slots for an entire utterance. A fast-path keyword can also bypass the interpreter entirely. This loses the distinction between “what would happen if I accept?” and asking to accept, or a quantity correction followed by a question.
3. `Dialogue.handle` is the authoritative app state machine. `Dialogue.read` and reviewed application closures use authenticated HTTP adapters. Server-side services own authorization, task transitions and idempotent incident/donation creation. The Strands conversational agent has role-specific reads only. Switching roles cannot be delegated to the model.
4. `citizenTurn`/`volunteerTurn` use ordered branches and return immediately. A question outside a known branch can become a location while collecting a landmark. Changing workflows calls `reset`; persistence preserves the surviving draft, not the discarded one. The worker cannot reconstruct an approval or missing draft from chat history.
5. The panel attaches an audio track and listens for agent state, caption and playback events. Seeing a caption is not proof that the user heard a response. There is no verified per-word confidence signal in this path. Earlier live English evidence is documented in the capability audit; it is not a new multilingual device test.

**Baseline reproduction (English, isolated mock session):** “I need a blanket near Civil Lines” → asks for count. “What is the weather and how many volunteers are nearby?” → only the activity count and the original count question. “I want to donate jackets” → asks jacket quantity. “Resume my report” → tells the user to use secure tracking; only the jacket draft remains. The weather failure precedes response generation and the draft loss precedes persistence.

## Design and release boundaries

Keep TypeScript as the sole state owner. Treat model interpretation as an ordered proposal about quoted portions of the final transcript, not as a series of commands. Group reads, keep draft edits separate from reads, and reserve approval for a standalone user confirmation of an already-reviewed operation. Persist paused draft **data**, never callable approvals. Rebuild and revalidate reviews on resume. Use returned records for operational claims, and describe unsupported operations as such.

The public risk map exposes aggregate activity (busy volunteers included), not responder identity or ETA. The duty API accepts an own-profile update, not a schedule. Reassignment supports a note, not a verified donor notification, address change, or quantity adjustment. There is no supported citizen edit-after-submission, unrestricted volunteer history, emergency dispatch or automatic evidence verification. These are API/policy boundaries, not prompt defects.

## Implemented turn contract and ownership

The live LLM is **Gnani Evon via the custom Python/Strands worker**, not Gnani Agent Builder. `live_voice.py` constructs Strands `OpenAIModel` clients using Gnani's compatible API. The interpreter receives the final transcript, scoped capability names, draft, missing fields, selections and bounded recent context. Common direct turns skip inference. Local text fallback does not call Evon.

`SpeechAct`/`Intent` in `services/agents/live_voice.py` can return up to five ordered acts. An act has a kind, quoted text, optional capability, referenced entity, field, count/ordinal and location. `apps/web/src/lib/voice/planner.ts` checks that quoted spans cover the original message in order; omitted substantive text invalidates the proposal. It also builds conservative offline plans from the local vocabulary. Text fallback is less expressive than semantic interpretation. A proposed read may only select from that role's read registry. Reads cannot invoke the confirmation executor. One turn may request several reads or correct several fields of an active citizen draft. Competing action requests ask for clarification instead of silently choosing one.

`Dialogue` still owns all state. Active fields are distinct from `lastPlan`, `lastResults` (read kinds, not cached operational facts), selected record IDs, `lastOutcome` and a paused workflow frame. Switching report/donation preserves one previous draft. Explicit pause/resume works on citizen and shift drafts. Paused task frames keep references/intent and are rechecked against the task feed. Stored approvals contain no executable closure. A consequential write still requires a fresh, standalone affirmation of a review. Refusals invalidate pending operations. Reports already submitted cannot be edited by continuing a draft. Multiple nested past drafts and cross-device recovery are not implemented.

## Capability and tool matrix (post-change)

| Role / capability | Authoritative source | Behaviour and boundary |
|---|---|---|
| Citizen: need/emergency reporting | `POST /incidents`, confirmed application action | Collect/correct fields, separate report and donation drafts, advise 112 for immediate danger. No dispatch claim. |
| Citizen: shelters/facilities | `GET /shelters` | Verified non-closed records, ordered choices, listed beds and update time on the card. Re-read on lookup; neither ETA nor a reservation. |
| Citizen: volunteer activity | `GET /intelligence/risk-map` | Area count only; includes volunteers already working. No raw volunteer lookup or identity. |
| Citizen: donation guidance and registration | `/donations/demand`, `POST /donations` | Verified demand is not available inventory. Reviewed offer does not credit points. |
| Citizen: report/donation status, rewards | Secure record lookup, `/rewards/{balance,ledger,catalogue}` | Session receipt selects the authorized record; token stays in memory. Personal balance/history requires sign-in. Offers described as simulated. No spoken account-wide report list. |
| Both: resource gaps; citizen weather | `/intelligence/resource-gaps`, `/intelligence/weather` | Answer from service data, distinguish stale/missing weather. No access to private warehouse/shelter inventory via these reads. |
| Volunteer: next/current/incomplete/nearby tasks and details | `GET /tasks/nearby` | Multiple shift reads share one scoped board response per turn. Active and unfinished work are distinct. A missing task or ambiguous selection must not become a claim. |
| Volunteer: duty, claim and progress | `/volunteers/profile`, `/tasks/{id}/{accept,status}` | Review before changing duty or task state. Backend enforces owner, role and transitions; a conflicting claim is not success. |
| Volunteer: pickup/discrepancy/shortage, handover and delivery | Task reassignment note; `/donations/{id}/handover`; private completion form | A confirmed reassignment request is supported. It is not a structured quantity amendment or a donor notification. Evidence goes to human review. |
| Volunteer: new field need, emergency, completed history | Existing report form, emergency guidance, active task feed | Hands off a new need to the reporting form. No false submission. The active feed cannot establish completed work history. |
| Both: product help and unrelated questions | Role capability definitions; no operational API | Explain the confirmation/verification boundary. Clarify unsupported questions rather than inventing data. |

## Diagnostics and speech lifecycle

The Node ticket route mints a random call trace. Python logs it alongside an opaque ID derived from the committed LiveKit message ID. The same turn ID reaches the browser via `sardi.turn`; typed turns generate local UUIDs. The app associates plan, reference clarification, tool selection, response, UI updates, observed playback-state changes and HTTP outcomes with the turn. Optional `voiceTurn` on API requests links a validated UUID to the backend request ID in `getRouteKey`. The diagnostic field is not an authorization or idempotency key. Events do not include the utterance, audio, bearer token, private receipt or tool payload. A playback-state event means the browser enabled/blocked playback, not that a person heard it.

Prisma's installed adapter both advertises `interim_results=False` and assigns literal `confidence=1.0` when constructing `SpeechData`; that value is not measured ASR certainty. The UI accepts partials if a transport provides them, ignores duplicate/late segments after a final for the same ID, and never commits captions. “Two or three?” prompts for a count rather than silently selecting one. Provider-side audio before finalisation cannot be reliably correlated to a specific committed turn; no synthetic timing is reported.

## Before/after and verification

| Scenario | Before | Observed after |
|---|---|---|
| Weather and volunteer count while reviewing a report | Only volunteer count | Both reads returned under one turn ID; the local UI showed 16.2°C, 4 volunteers on duty or assigned, and the still-pending two-person report. These values are from that run. |
| Start a jacket donation, then “Resume my report” | Secure tracking prompt; report lost | Original blanket report for two at Civil Lines returned for review; no POST. |
| Ask Seva about duty and the next task | Single-intent selection | One board GET produced “You are on duty” and the named accepted assignment with its instructions. |

Actual Chrome captures, 412 px viewport, local API, synthetic scenarios in text mode: [two grounded reads](docs/voice-screens/system-multi-read.png), [resumed report](docs/voice-screens/system-resumed-report.png), [volunteer shift](docs/voice-screens/system-shift.png).

`npm run test:voice-eval` passed **72 generated multilingual read pairs and 18 generated uncertainty/pause/refusal sequences**, plus targeted restore, role denial, partial service failure, claimed-task conflict, malformed plan, stale caption, correction and duplicate-commit checks. The runner inspects HTTP methods, routes, trace IDs, backend fixture values, draft fields and mutation counts. `npm run test:dialogue` passed; the worker/agent suite passed 19 tests and the backend passed 18. Lint and workspace type checks passed. This measures engine behaviour, not Evon's recognition accuracy: semantic-output tests supply a structured model result.

**Human review gate:** Have a Hindi/English/Hinglish speaker run each screenshot scenario, deliberately interrupt one answer, misstate a count, decline a proposed action, and resume. Compare the final transcript with what was actually said; assess tool choice, retained fields, wording and confirmed backend outcome separately. Record timings for final transcript → first useful audio without retaining private audio. Stop on fabricated success, an unauthorized/duplicate action or missed emergency guidance. No physical-device or new paid Gnani call was run for this change; `GNANI_API_KEY` was not available in the process.
