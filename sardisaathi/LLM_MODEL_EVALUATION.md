# Voice evaluation — 19 December 2026

## Capability grounding — `gemini-tools-3`

The browser supplies descriptions of all authorized capabilities and the current topic.
The native tool schema requires clause text; validation still binds a single call
to the original transcript and checks full coverage for compound calls. Offline
tests verify a contextual shelter request, the separate review/confirmation,
and that confirmation creates an incident rather than reserving a bed.
The earlier live routing scores do not measure this revision.

## Native Gemini functions — 20 December 2026 IST

`python evaluate_reasoning.py --gemini-only gemini-2.5-flash` uses the live
worker's `interpret` implementation. One pass on the same 16 synthetic inputs:

| Gemini 2.5 Flash | Exact | Invalid | Transport failures | p50 / p95 ms |
|---|---:|---:|---:|---:|
| JSON, relief-8 | 11/16 | 4 | 0 | 1169 / 2133 |
| Native functions, gemini-tools-1 | 11/16 | 2 | 1 | 1833 / 2342 |

Both shelter questions passed. The donation offer and contextual cotton
follow-up were classified as explanations. A refusal plus food question
received HTTP 503. Two multi-part turns (weather plus points, wind plus
weather) failed `missing_clause`: individual calls omitted their source
clauses. The validator rejected those plans before dispatch. A single
pass cannot establish a latency trend or a general accuracy improvement.
The 14/16 and zero transport failure criteria were missed. Evon remains
active. No audio, relief tools or real accounts participated in this evaluation.

Offline checks: 31 Python tests plus dialogue, voice evaluation, policy and
local HTTP suites passed. `test_gemini_tools.py` mocks the native HTTP
boundary and checks argument shape, role scope, grounding, quota errors
and browser-owned output.

## Tool routing comparison — protocol 2

`evaluate_reasoning.py --paired` ran 32 live Gnani requests: the same 16
synthetic inputs once per prompt. Scoring uses ordered act kinds and
capabilities, quote coverage and absence of invented top-level items.
Latency is model invocation wall time, excluding audio, browser policy,
network calls to relief APIs and playback.

| Provider / prompt | Exact routes | Invalid | Transport failures | p50 / p95 ms |
|---|---:|---:|---:|---:|
| Evon v3.5 / relief-7 | 0/16 | 13 | 0 | 656.5 / 1474 |
| Evon v3.5 / relief-8 | 4/16 | 3 | 0 | 491.5 / 1015 |
| Gemini 2.5 Flash / relief-8 | 11/16 | 4 | 0 | 1169 / 2133 |

Gemini passed both shelter inputs and fell short of the 14/16 switch threshold.
The local worker remains on Evon. Four Gemini responses failed validation:
the refusal plus food question, checklist question, wind plus temperature
question and shift question. The cotton follow-up was routed as a correction.
The scorer retained no raw replies, so the precise validation failures are
unknown. Capture sanitized validation reasons before the next comparison.

Both shelter questions passed under `relief-8`. Many unrelated questions
still produced reads. The screenshot response was absent from the current
browser bundle, and the original model decision was not captured. The
exact cause of that historical reply remains uncertain.

Chrome replay of the screenshot utterance in text mode reached the local
`GET /shelters` endpoint (200), displayed the returned listing and made
zero POST requests. Injected `clarify`, `outside` and `detail` responses
each recovered one authorized read via the voice path in `test:voice-eval`.
These are separate checks. Neither used a microphone. Local verification:
28 Python tests, 18 backend tests, dialogue, voice policy, generated evaluation,
local HTTP, simulated speech, lint, typecheck and production build passed.

The initial Gemini comparison used Google's compatibility endpoint with
`relief-8`. Local demo selection requires at least
14 exact routes, both shelter requests correct and no transport failures.
This gate does not measure factuality of generated answers, speech quality,
real-world task success or sustainable call throughput. Do not compare
percentages directly with older eight-input prompt-development runs.

## Conversational turns — Evon v3.5, `relief-7`

Offline checks passed: `test:voice-eval`, `test:voice-policy`, `test:dialogue`,
`test:voice-local`, `test:speech`, lint, typecheck, production build,
18 backend tests and 24 Python tests.
Injected answers covered contextual follow-ups, a mixed explanation and
weather read, blocked operational claims, emergency routing, re-review
after a side question and read-only recovery on interpretation failure.
These checks exercise the contract. No live inference or microphone run
was performed for this revision.

With live approval, run `python evaluate_reasoning.py --baseline-only --conversation --repeats 2`
from `services/agents` in the worker environment. Six synthetic inputs
measure routing and shape separately from the original eight-case suite.
Check actual answer relevance, safety, pronunciation and timing in a call
with `prompt=relief-7`. Start a donation, ask an unrelated question and
a follow-up, then provide the quantity. Repeat with a Seva task selection.
Stop before confirming. Retain the previous worker and web build together
for rollback.

## Previous context pass — Evon v3.5, `relief-6` (offline verification)

No paid inference or live audio was run for this revision. The provider
results further down are historical. Use `--prompt-version relief-4` to
select the previous prompt in `evaluate_reasoning.py`. This pass used
`relief-6`; neither native tool calling nor a second model is required.

**First divergence:** in a synthetic text replay the second turn, an offer of
five blankets during a food report, was classified as clarification. The
report kept waiting for location. Turn four stored “continue” as the location.
Before: revisions 2/4, `clarify`/`detail`, 10/1 ms. After: `request`/`resume`,
9/1 ms, donation awaiting condition, no location assigned. Single-run wall
times include local handling and say nothing about live latency. No STT
or model participated. A separate mixed affirmative with an incomplete
quantity correction recreated the unchanged review; it now clears that
quantity and asks for a replacement before another review.

**Rerun from `sardisaathi` (Windows):**

| Command | Context pass |
|---|---|
| `npm.cmd run test:dialogue` | PASS, existing fixtures |
| `npm.cmd run test:voice-eval` | PASS, 90 generated cases plus contextual state, injected proposals, stale selections and HTTP call assertions |
| `npm.cmd run test:voice-policy` | PASS, 27 switches plus policy regressions |
| `npm.cmd run test:voice-local` | PASS, seeded disposable HTTP server, both roles |
| `npm.cmd run test:speech` | PASS, simulated media services |
| `npm.cmd test` | PASS, 18 tests / 5 files |
| `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run build` | PASS, including local production compilation |
| `.\.venv\Scripts\python.exe -m unittest -q` from `services/agents` | PASS, 22 tests, mocked worker/provider |

**Manual acceptance once authorized:** drain calls, restart one worker and
check `prompt=relief-6`. Use synthetic details and stop at review. Compare
the final transcript, screen and spoken response for each sequence:

1. English: offer blankets → five → new → pickup → public landmark → cancel.
2. Hindi: find shelters → “नहीं, खाने की मदद कैसे मिलेगी?” → decline.
3. Hinglish: offer five items → “Actually teen” → switch language → review.
4. Seva: list tasks → second one → request acceptance → cancel.
5. Seva: “Donor phone nahi utha raha” → resolve pickup or ask which → cancel.

**Rollback:** drain calls, restore the pre-pass browser and worker together
with the `relief-4` prompt, and reconcile uncertain writes through tracking
before retrying. Preserve unrelated working-tree edits. No storage migration.

## Earlier baseline — historical results

**Decision: retain `evon-v3.5` as baseline.** No comparative winner.
Gnani was configured after the original audit. Candidate access remains unverified.

## Gnani live checks, 19 December 2026

`node tests/voice-live.mjs` — Chrome on Windows, existing LiveKit worker,
local web UI and synthetic English audio. The transcript reproduced
“How can I donate blankets?” and the browser displayed the correct
process and invitation, with active remote audio and speaking state.
[Screenshot](docs/voice-screens/live-donation-question.png). No relief
submission. This does not measure physical playback, microphone quality,
the worker's deployed prompt revision or the accuracy of intermediate acts.

In `services/agents` with the key in the process environment:
`.venv\Scripts\python.exe evaluate_reasoning.py --baseline-only --repeats 1 --diagnostics`.
Live Vachana, no backend. Prompt `relief-2` scored 0/8 exact matches
on two passes. Diagnostic pass p50 764 ms, p95 3304 ms. Evon produced
syntactically valid objects with missing capabilities. Prompt `relief-3`
uses JSON object output, explicit examples and local Pydantic validation.
Operational acts without a capability now trigger fallback. `relief-3`
scored 1/8 (p50 658.5 ms, p95 1624 ms); several clauses were paraphrases.
`relief-4` removes concrete example utterances and validates ordered
quotes before sending the proposal to the browser. These eight inputs
were used in development, so results are descriptive only.

`relief-4` first scored 5/8. Errors included category versus process,
missing refusal and an acceptance command interpreted as a task lookup.
An experimental role-specific `relief-5` scored 5/16 with six invalid
outputs (`--repeats 2 --diagnostics`) and was reverted. The retained
`relief-4` rerun (`.venv\Scripts\python.exe evaluate_reasoning.py --baseline-only --repeats 2`)
scored **10/16**, zero invalid outputs or transport failures, p50 622.5 ms,
p95 1850 ms. The metric compares ordered kinds and capabilities, verbatim
text and absence of invented donation items. It does not score every
argument, final answers or write outcomes. `tests/voice-policy.cjs`
replays observed conflicts independently of network access. These
results do not establish release readiness.

## Reproducible local results

Commands run from `sardisaathi` on Windows unless specified. No live
provider or model prompt was used except mocked worker configuration
(`evon-v3.5`, final prompt `relief-4`). Local backend uses demo auth, synthetic
seed data and an in-memory store.

| Command | Environment | Result |
|---|---|---|
| `npm.cmd run test:dialogue` | Local interpretation and fixtures | PASS, corrections, confirmations, permissions, tasks, emergency and tracking |
| `npm.cmd run test:voice-eval` | Mock HTTP, some injected proposals | PASS, 54 citizen + 18 volunteer pairs and 18 recovery sequences; zero Evon calls |
| `npm.cmd run test:voice-policy` | Mock API and simulated voice hints | PASS, policy assertions and 27 additional multilingual switches |
| `npm.cmd run test:voice-local` | Disposable backend on 4197, real HTTP | PASS, shelter, food report, concurrent confirmations, donation, tracking, session isolation, volunteer duty and readback |
| `npm.cmd run test:voice-panel` | Chrome, local app on 3000 and API on 4000 | PASS, shelter read, Hindi topic change, invitation and item; no submissions |
| `npm.cmd run test:speech` | Simulated speech services | PASS, prompts, signed upload, polling, playback and failure |
| `npm.cmd test` | Backend tests, local service implementations | PASS, 18 tests in 5 files |
| `.venv\Scripts\python.exe -m unittest -q` in `services/agents` | Offline agents, mock inference/RPC and synthetic segment events | PASS, 21 tests; expected timeout/fallback logs |
| `npm.cmd run lint` | Web source | PASS |
| `npm.cmd run typecheck` | Shared contracts, backend and web | PASS |
| `npm.cmd run build` | Production compilation | PASS |

The extra generated cases are regression coverage. They were used during
development and cannot serve as a blind held-out benchmark.

## Live lane still required

`services/agents/evaluate_reasoning.py` accepts `--candidate-model`,
`--candidate-url` and `--candidate-key-env` for an approved OpenAI-compatible
endpoint and separate secret; baseline reads `GNANI_API_KEY`. It uses
eight synthetic inputs, the same prompts and schema per role, three
repeats by default, a four-second deadline and no backend tools. Reports
exact act matches, invalid responses, provider failures and latency.
This is an interpretation smoke test.

Before rollout, verify candidate access and prices; compare read-tool
calls, arguments, grounding, cost, and held-out multi-turn outcomes on
identical snapshots. Review actual Hindi/Hinglish calls, repeated finals
without segment IDs, interruptions, reconnection and real device playback.
Exercise cross-account permissions, races and timeout reconciliation in
staging. Require zero unauthorized or duplicate writes, leaks and false
successes. Start with read-only shadow traffic after privacy approval.
