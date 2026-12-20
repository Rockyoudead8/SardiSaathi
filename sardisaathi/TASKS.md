# SardiSaathi implementation status

## Raahat home and shared UI

- [x] Add role-specific official Delhi resource links to the home page, with a pausable desktop marquee and swipe browsing on touch devices.
- [x] Use one Delhi-time formatter for incident, weather and provenance timestamps, and soften shared card and control shapes across the workspace.
- [x] Keep the home carousel within the phone viewport and style native dropdowns consistently across the workspace.
- [x] Integrate the expanded local Raahat seed and verify all four areas, including simulated traffic and volunteer workloads.

- Saathi and Seva share the updated voice panel, live captions, conversation bubbles and editable text-file import. Citizens can include a private photo when confirming a report or donation; volunteers attach evidence to a selected assignment.

- Raahat UI: the Gemini citizen, volunteer and admin workflows use the Trueno typeface and blue/ink palette from `main`. The demo role selector was checked at 320, 390, 768 and 1440 pixels.

## Citizen demo updates

- [x] Link Seva Points from Donations and Tracking, show the account balance and activity, and label brand offer concepts as non-redeemable.
- [x] Show a filtered shelter map and bed counts, add public shelter calling, and route booking requests through coordinator review.
- [x] Add a top-bar profile prototype with page-local sample mobile and Aadhaar fields.

## Native Gemini evaluation — 20 December 2026

- [x] Keep demo role and selected area across reloads in the same tab. Verified Volunteer reload and sign-out in Chrome.

- [x] Resolve Seva task names and ordinals against the displayed list and verify the selected task by ID before review. Preserve the list on ambiguous detail requests.

- [x] Seva duty writes carry a typed on/off target and require confirmation. Verify both directions, readback and conflicting directions using the disposable local API.

- [x] Supply role-specific capability descriptions and current topic to Gemini. Route citizen shelter assistance through the reviewed incident workflow; no reservation is created.

- [x] Distinguish interpretation, provider, timeout and quota failures from relief API lookup errors in the voice panel.

- [x] Permit immediate voice → text → voice reconnects within a bounded ticket burst. Verified ticket issuance, throttling and expiry with a synthetic clock.

- [x] Allow Gemini to return direct conversational answers in AUTO mode, with function proposals on a separate lane. Verify using Python and browser-policy fixtures; live quality remains unmeasured for `gemini-tools-2`.

- [x] Implement native function declarations and sanitized provider diagnostics. Compare 16 synthetic turns: 11 exact routes; both shelter queries passed. Keep Gemini inactive under the agreed gate.
- [ ] Address missing source clauses on multi-call turns while preserving refusal coverage. Recheck routing and transport reliability before activation.

## Voice reliability — 19 December 2026

- [x] Give Gemini live voice turns up to eight seconds after reproducing four-second timeouts in Saathi and Seva.
- [x] Protocol 2 and `relief-8`: role-scoped tool catalog, transcript binding, read-only recovery, version checks and separate reasoning provider configuration. See `LLM_MODEL_EVALUATION.md`.
- [ ] Verify current worker with real multilingual speech and measure provider quota headroom before demo.

- [x] `relief-7`: conversational voice answers with contextual memory, read-only combinations, review suspension and local read recovery. See `VOICE_AGENT_ARCHITECTURE.md`.
- [ ] Verify `relief-7` routing, wording, latency and real microphone follow-ups for both roles with approved live inference.

- [x] Context pass: Evon `relief-6`, one live interpretation, guarded field corrections, ordinal refresh and stale reply checks. Offline and seeded backend tests documented in `LLM_MODEL_EVALUATION.md`.
- [ ] Before live acceptance, drain calls, restart the worker and verify its prompt revision. Prior live measurements are for older prompts.

- [x] Reproduce conversation failures, distinguish questions/choices/reviews, validate proposed capabilities and quoted details, exercise generated regressions and isolated HTTP writes. See `VOICE_AGENT_ARCHITECTURE.md`.
- [x] Check Gnani live interpretation and synthetic English speech over LiveKit. See `LLM_MODEL_EVALUATION.md` for measured limitations.
- [ ] Run live model comparison, human Hindi/Hinglish audio review, interruption/reconnection tests and staging concurrency checks before rollout. API gaps are in `VOICE_AGENT_CAPABILITY_MATRIX.md`.

- Shared voice turn planning, scoped read capabilities, paused drafts, turn diagnostics and generated evaluations: see `VOICE_AGENT_SYSTEM_AUDIT.md` and run `npm run test:voice-eval`. Live semantic accuracy and physical-device interruption still require human evaluation.

- Saathi/Seva: immediate-danger instructions, citizen area-level volunteer activity and simulated rewards, volunteer duty review, next-task selection and pickup-issue reassignment now use the shared dialogue. Physical-device and live multilingual voice acceptance remain open; see `VOICE_AGENT_AUDIT.md`.

- Citizen maps group active volunteers by approximate neighbourhood; volunteer maps group verified requests awaiting assistance. Both show unmapped records in the area total.

- Citizen home offers four public tasks: find shelter, request help, donate, and track. Verified requests lead the donation form. Receipts can fetch status in place; returning citizens can paste both private receipt values into tracking. Tracking distinguishes offered quantities from verified receipt.

- Area overview reuses incident, shelter and inventory reads across capacity and shortage calculations. Operational inventory reads run in bounded batches; public shelter discovery does not read private inventories.

- Shelter management lives in Admin; there is no separate operator role. Volunteer home and workspace pages show Seva before the shift board.

- Citizen and guest share home actions above the weather; NGO coordinators use Admin. Donations have a focused page with illustrative reward offers.
- Volunteer shift board combines duty controls, available work, active assignments and report entry. Local fixtures include active assignments, shelters across four zones and a verified donation with ledger credit.
- Reports and donations accept optional private photos; task completion accepts evidence photos. Use `npm run demo` for prebuilt local navigation.

## Verified locally on 17 December 2026

- [x] Shared TypeScript contracts, npm lockfile, local API and web launcher.
- [x] Role-specific home, source-labelled weather and thresholds, shelter pins, operational map layers, stock estimates and readiness.
- [x] Incident creation and secure tracking API, prioritisation, medical flags, review, dispatch and human completion verification.
- [x] Task acceptance, progress and evidence APIs, cancellation and redispatch. Admin actions update linked task and volunteer load transactionally.
- [x] Shelter registration and updates, bed reservation and stock adjustment checks.
- [x] Donation receipt, partial verification, matching, ledger deduplication and donor balance.
- [x] Admin analytics, labelled browser mocks, local seeded operations, desktop and mobile Chrome checks.
- [x] AWS CLI identity check, SAM template lint and local Lambda packaging.

## Before a cloud demo

- [ ] Review the target account, credit eligibility, quotas, budget email, allowed web origin and service availability with the AWS operator.
- [ ] Deploy the backend, confirm Cognito groups, exercise real IAM, DynamoDB, S3 and audio workflows, and verify alarms.
- [ ] Verify web hosting, device installation, cross-browser behavior and incident-level privacy in the deployed environment.
- [ ] Add scalable pagination and reservation expiry reconciliation before operational use.

## Lucky — citizen, volunteer and speech (18 December 2026)

- [x] Citizen report with review, secure tracking, shelter discovery, donation registration, points ledger and simulated catalogue.
- [x] Volunteer task search, explicit claim, assignments, handover, progress and evidence submission for coordinator review.
- [x] Cross-role Chrome demo: Hindi transcript through verified resolution, pickup through verified credit, tracking and mobile layout.
- [x] Guided voice input, private upload/Transcribe/Polly adapters with mocked network checks, and role-scoped Strands tools with offline tests.
- [x] Use Saathi and Seva as the sole voice controls in their respective modules; add conversation panels, a LiveKit/Gnani worker, role-scoped workflows and offline dialogue tests.
- [ ] Verify actual Gnani calls with a configured LiveKit instance: microphone playback, interruption recovery, Hindi/English/Hinglish recognition and confirmed backend actions.
- [x] Repair async voice reads and turn identity, restore scoped drafts, support corrections and ordered choices, deduplicate incident writes, and exercise the mobile panel against the local service. See `VOICE_AGENT_AUDIT.md`.
- [x] Send workflow questions directly to TTS. In local synthetic English calls the visible-reply-to-first-audio gap fell from 19.4 s to 1.6–1.7 s. The Python extraction shortcut requires a worker restart for live measurement.
- [x] Handle explicit reply-language requests locally, retain the draft and confirmation, and update the Timbre locale before synthesis. Hindi-to-English acknowledgement checked in Chrome; same-turn locale change checked with the worker fixture.
- [x] Distinguish incoming microphone checks from playback complaints and typed messages; preserve workflow fields and ordered search references across conversational questions. Added Hindi/English/Hinglish dialogue regressions and checked an English microphone question over LiveKit/Gnani.
- [ ] AWS owner: validate real Cognito sessions, S3 CORS, uploads, transcription, playback and Strands structured turns with an enabled Bedrock model. Check Hindi, English and Hinglish on target devices.
