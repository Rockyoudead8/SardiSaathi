# SardiSaathi — Architecture & Product Decisions

`Selected` means the direction has been chosen; it does **not** mean implementation is complete.

| Area | Decision | Rationale / constraint |
|---|---|---|
| Product | AI-powered, intelligence-led community cold-wave response and resource mobilisation platform | Shared intelligence converts local conditions and needs into coordinated action |
| Main entry point | `/` is the role-aware Cold Wave Home; public-safe when logged out, role-specific when authenticated | One unified PWA rather than disconnected dashboards |
| Cold-wave intelligence | Shared data/service layer used by citizen, volunteer, and admin homes | Combines weather, incidents, shelters, inventory, and volunteer readiness |
| Intelligence provenance | Every alert/card shows source and freshness; separate weather data, verified/unverified reports, operational records, and estimates | Avoid false certainty and fabricated emergency signals |
| Alert generation | Deterministic configurable thresholds/rules; LLM may summarise grounded inputs only | Explainable and safer than LLM-invented alerts |
| Weather provider | Open-Meteo HTTP adapter (`open-meteo`, no API key required) with DynamoDB cache (`WEATHER#<areaId>/LATEST`) and replaceable `WeatherProvider` interface | Fast hackathon setup without key blockers; swaps cleanly to OpenWeatherMap if needed |
| Core loops | Need loop, contribution loop, fulfilment loop | Citizen reports needs; citizens donate; volunteers/admin coordinate delivery |
| Platform | Responsive web app / PWA | One experience for citizens, volunteers, and desktop admins |
| Frontend | Next.js + TypeScript + Tailwind + shadcn/ui | Fast full-stack web development |
| Backend | Node.js + TypeScript on AWS Lambda + API Gateway (HTTP API v2) | Serverless and modular |
| Database | DynamoDB single-table (`SardiSaathi-<stage>`) with 3 proven GSIs | Avoid premature table proliferation; GSIs mapped to exact queries |
| AI framework | Strands Agents (Python) | Agent tool orchestration (owned by Lucky) |
| Voice | Amazon Transcribe + private S3 presigned URLs | Start with recorded audio and asynchronous processing |
| Authentication | Cognito User Pool + Role Groups for operational roles; HMAC-signed tracking tokens for anonymous citizen tracking | Protect volunteer, NGO, and admin actions without blocking emergency reports |
| Storage | Private S3 bucket (`voice/` 7-day expiry, `evidence/` 30-day expiry) | Private evidence storage with short-lived URLs (`300s`) |
| Deployment | AWS SAM (`services/backend/template.yaml`) | Single-command infrastructure + esbuild TypeScript Lambda bundling |
| Incident resolution | Human/admin verification required | AI/volunteers must not independently mark a case resolved |
| Task acceptance | Explicit volunteer confirmation + conditional update | No silent assignment, no double claims |
| Shelter reservation | Atomic DynamoDB `TransactWrite` checking verified/open status + capacity | Prevent overbooking |
| Donation rewards | Credit only after verified receipt; atomic `TransactWrite` + unique idempotency key (`DONATION_VERIFIED#<id>#v<ver>`) | Prevent duplicate/fraudulent credit |
| Prioritisation | Deterministic, explainable backend rules | Avoid opaque or hallucinated LLM priority |
| Medical escalation | Immediate human escalation; no diagnosis | Safety-critical |
| Demo data | Synthetic data acceptable (`isSyntheticDemo: true`, `demoOnly: true`) | Avoid implying real partners or live operations |

## Change log — 17 December 2026

- **Changed:** Selected AWS SAM (`services/backend/template.yaml`) for IaC/deployment and Open-Meteo behind `WeatherProvider` with DynamoDB caching.
- **Changed:** Finalised single-table DynamoDB schema (`GSI1`, `GSI2`, `GSI3`) and published typed shared contracts in `packages/shared-contracts`.

## 17 December 2026 local integration

- Target Lambda Node.js 22. Build each handler using workspace esbuild before running SAM so the local contracts package is bundled.
- Select Leaflet with OpenStreetMap tiles. Only Admin/NGO views add operational pins.
- Local demo uses loopback role headers and in-memory operations. API Gateway uses separate authenticated URL variants for operations that also have public endpoints.
- Suppress weather alerts on stale or missing observations. Use null fields when no acceptable cached reading exists.
