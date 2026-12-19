# SardiSaathi — Published API Contracts (Teammate 1)

> **Authority:** Typed TypeScript contracts live in `packages/shared-contracts/src/`. Standard error envelope: `{ "error": { "code", "message", "details?", "requestId" } }`.

## Authentication and frontend integration

Use the API Gateway stage URL as the base. The local demo uses http://127.0.0.1:4000 with synthetic identities. AWS uses a Cognito bearer access token. GET /session returns the server-selected role and userId. Production never accepts local role headers.

API Gateway applies its JWT authorizer to protected routes only. The following authenticated variants share handlers and response types with the public routes below. Use the authenticated path whenever identity or operational fields are needed.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/incidents/{id}/authenticated` | Operational report detail. Volunteers only see their active assignments. |
| POST | `/incidents/authenticated` | Associate a report with an account |
| GET | `/shelters/authenticated` | Include inventory for operational users |
| POST | `/donations/authenticated` | Associate the donation with a donor for future credits |
| GET | `/donations/{id}/authenticated` | Owner or operational view |
| POST | `/voice/upload-url/authenticated` | Authenticated uploads including task evidence |

A signed-in donor should use the authenticated creation route. Anonymous donations receive no account credits. Save the first tracking token privately. Retry responses may indicate ALREADY_ISSUED.

## 1. Cold Wave Intelligence

Report and donation creation accept an optional `photoObjectKey` from the private upload endpoint (`REPORT_PHOTO` or `DONATION_PHOTO`, JPEG/PNG/WebP up to 5 MB). The photo is excluded from public tracking. Authorised incident detail and admin donation queue responses may include a short-lived `photoUrl`. An attached photo does not verify a report or donation.

`GET /tasks/nearby` also returns the signed-in volunteer’s `onDuty` and `dutyArea` when a profile exists. `PUT /volunteers/profile` with just `{ "available": false }` updates only that volunteer’s availability, preserving preferences and assignments.

| Method | Path | Purpose | Access |
|---|---|---|---|
| GET | `/intelligence/overview?areaId=...` | Role-filtered area summary, weather, alerts, incidents, shelters, resource gaps | Public-safe; `volunteerReadiness` included only for `VOLUNTEER`/`ADMIN`/`NGO` |
| GET | `/intelligence/overview/authenticated?areaId=...` | Same overview via Cognito JWT authorizer | Authenticated roles |
| GET | `/intelligence/weather?areaId=...` | Current conditions & 24h forecast with provenance/freshness | Public-safe |
| GET | `/intelligence/alerts?areaId=...` | Deterministic threshold cold-wave alerts | Public-safe |
| GET | `/intelligence/risk-map?areaId=...` (alias `/intelligence/map`) | Zone totals, verified shelters and anonymous neighbourhood counts of volunteers on duty or on an assignment | Public-safe |
| GET | `/intelligence/risk-map/authenticated?areaId=...` | Role-aware map. Volunteers see neighbourhood counts of verified incidents awaiting assistance. Records without coordinates are counted separately. | JWT |
| GET | `/intelligence/resource-gaps?areaId=...` | Estimated demand vs verified shelter stock gaps | Public-safe |
| GET | `/intelligence/areas/{areaId}/signals` | Area operational signal summary | Public-safe / role-scoped |

Use a configured area ID such as `delhi-north-demo`. Weather measurements can be null during an outage without a recent cached snapshot. Check isStale before presenting alerts. The INFO level represents routine monitoring. With includeSummary=true, the overview can include a templated summary. Only authenticated coordinators can invoke a configured Bedrock model.

## 2. Incidents

Voice-originated requests may carry an optional `voiceTurn` UUID query parameter for diagnostic correlation with a backend request ID. It does not affect identity, scope, record selection, caching policy or idempotency.

| Method | Path | Purpose | Access |
|---|---|---|---|
| POST | `/incidents` | Create incident; returns `incidentId`, `trackingToken`, deterministic priority & duplicate flags | Public (rate-limited) / Authenticated |
| GET | `/incidents?areaId=...&status=...` | Operational incident queue | `ADMIN`, `NGO`, assigned `VOLUNTEER` |
| GET | `/incidents/{id}` | Public redacted view via `X-Tracking-Token`, or full operational view for ops roles | Tracking token or Ops role |
| PATCH | `/incidents/{id}/status` | Validated state transition (`RESOLVED` restricted to `ADMIN`/`NGO`) | `ADMIN`, `NGO`, `VOLUNTEER` |
| POST | `/incidents/{id}/verify` | `VERIFY`, `MARK_DUPLICATE`, `ESCALATE_MEDICAL`, `REJECT` | `ADMIN`, `NGO` |

Incident creation accepts an optional UUID `idempotencyKey`. The first request atomically stores the report, its authenticated-owner index (when applicable), and a caller-scoped deduplication marker with a 24-hour TTL. Reusing a still-present key returns `409` without issuing another tracking token. Older callers do not need to send the field.

## 3. Shelters & Reservations (Admin/NGO capability)

| Method | Path | Purpose | Access |
|---|---|---|---|
| GET | `/shelters?areaId=...&lat=...&lng=...&requiredBeds=...&needs=...` | List shelters + optional ranked recommendations (`recommendationOnly: true`) | Public-safe (verified/non-closed); Ops sees inventory + stale flag |
| POST | `/shelters` | Register shelter + initial inventory | `ADMIN`, `NGO` |
| PATCH | `/shelters/{id}` | Update status/capacity/occupancy and verification | `ADMIN`, `NGO` |
| PATCH | `/shelters/{id}/inventory` | Absolute set or conditional delta (prevents negative stock) | `ADMIN`, `NGO` |
| POST | `/shelters/{id}/reservations` | Atomic `TransactWrite` bed reservation | `ADMIN`, `NGO`, `VOLUNTEER` |

Shelter records may include an optional `publicPhone`, intended only for a publicly listed shelter number. Admin/NGO can set it on create or update; `null` on update clears it. Citizen booking requests use the incident workflow with a preferred shelter and do not change occupancy.

## 4. Volunteers & Tasks

| Method | Path | Purpose | Access |
|---|---|---|---|
| GET | `/volunteers/nearby?areaId=...` | Available volunteers | `ADMIN`, `NGO` |
| PUT | `/volunteers/profile` | Upsert own volunteer profile (identity derived from JWT) | `VOLUNTEER`, `ADMIN` |
| GET | `/tasks/nearby?areaId=...` | Ranked available + assigned tasks for volunteers. Coordinators supplying areaId see all area tasks | `VOLUNTEER`, `ADMIN`, `NGO` |
| POST | `/tasks` | Create assistance/pickup/delivery task | `ADMIN`, `NGO` |
| GET | `/tasks/{id}` | Task details + short-lived evidence download URL | Assigned `VOLUNTEER` / `ADMIN` / `NGO` |
| POST | `/tasks/{id}/accept` | Conditional claim (`explicitConfirmation: true` required) | `VOLUNTEER` |
| PATCH | `/tasks/{id}/status` | Progress update (`IN_PROGRESS`, `REASSIGNMENT_REQUESTED`, `CANCELLED`). Admin/NGO can also approve standalone evidence with `COMPLETED` | Assigned `VOLUNTEER` / `ADMIN` / `NGO` |
| POST | `/tasks/{id}/complete` | Submit private `evidence/*` key; transitions incident to `RESOLUTION_PENDING_VERIFICATION` | Assigned `VOLUNTEER` |

## 5. Donations & Seva Points

| Method | Path | Purpose | Access |
|---|---|---|---|
| POST | `/donations` | Register approved supplies (`pointsAwarded: 0`, rejects medicines/cash with `422`) | Public (rate-limited) / Authenticated |
| GET | `/donations?areaId=...&status=...` | Donation verification queue | `ADMIN`, `NGO` |
| GET | `/donations/demand?areaId=...` | Verified local shortages | Public-safe |
| GET | `/donations/{id}` | Track donation (`X-Tracking-Token`, owner, or ops role) | Token / Donor / Ops |
| POST | `/donations/{id}/handover` | Record handover (`PENDING_VERIFICATION`) | `VOLUNTEER`, `ADMIN`, `NGO` |
| POST | `/donations/{id}/verify` | Verify actual receipt & atomically/idempotently credit Seva Points once | `ADMIN`, `NGO` |
| GET | `/rewards/balance` | Authenticated user's Seva Points balance | Authenticated |
| GET | `/rewards/ledger` | Append-only reward transactions | Authenticated |
| GET | `/rewards/catalogue` | Simulated demo rewards (`demoOnly: true`, `redeemable: false`) | Public |

Volunteer donation handover requires an in-progress assignment for that donation. The backend checks assignment ownership and status in the same transaction as the handover. Coordinator roles retain their existing handover access.

## 6. Voice & Evidence URLs

| Method | Path | Purpose | Access |
|---|---|---|---|
| POST | `/voice/upload-url` | Short-lived (`300s`) private S3 PUT URL for `voice/*` or `evidence/*` | Public (rate-limited for `VOICE_REPORT`/`DONATION_EVIDENCE`); Auth for `TASK_EVIDENCE` |
| POST | `/voice/transcribe` | Start async Amazon Transcribe job (`hi-IN` / `en-IN` / `auto`) | Public (rate-limited) / Authenticated |
| GET | `/voice/transcribe/{jobId}` | Poll transcription job status & text | Public / Authenticated |
| POST | `/voice/speak` | Synthesise Hindi/English reply via Amazon Polly (`Kajal`/`Aditi`) to short-lived S3 URL | Public (rate-limited) / Authenticated |
