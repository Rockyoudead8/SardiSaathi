# SardiSaathi implementation status

- The web app uses an editorial theme with colored action cards, panel headings, and status labels across citizen, volunteer, and admin screens.

- Area overview reuses incident, shelter and inventory reads across capacity and shortage calculations. Operational inventory reads run in bounded batches; public shelter discovery does not read private inventories.

- Shelter management lives in Admin; there is no separate operator role. Volunteer home and workspace pages show Seva before the shift board.

- Citizen and guest home puts Saathi first. The menu beside the logo opens a left-hand drawer with the five citizen services or the six Admin sections, according to the active role. NGO coordinators use Admin. Donations have a focused page with illustrative reward offers.
- Volunteer shift board combines duty controls, available work, active assignments and report entry. The local demo starts with one labeled blanket report and its linked assignment. The shelter and volunteer directories support testing across areas.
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

## Assistance handoffs

- [x] Volunteers can capture or attach a private handoff photo, record delivered quantities, or report a blocked handoff with a reason and note.
- [x] Delivery stays pending until an Admin/NGO coordinator checks the submitted photo. The review screen shows the photo inline and the backend checks that it is available.
- [x] Local operations queues receive updates as soon as writes complete. The API remains the source of truth. Visible queues use polling when the update stream is unavailable.
- [x] Dispatch shows duty status and active task counts. Volunteers retain access to active assignments when viewing a different area.
- [x] Dispatch separates blocked handoffs from submissions awaiting review. Coordinators can release a blocked assignment for redispatch and verify an exact evidence submission.
- [x] Citizen tracking reports progress and coordinator follow-up without exposing private operational notes or evidence.
- [ ] Verify the flow on the existing staging backend and frontend.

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
