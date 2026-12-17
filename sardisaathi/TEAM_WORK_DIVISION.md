# SardiSaathi — Team Work Division (3 members)

> This is the agreed ownership plan for the hackathon build. One owner per deliverable; shared integration contracts are explicit. Lucky owns both voice agents and citizen/volunteer feature workflows. Teammate 1 owns backend/AWS/data. Teammate 2 owns the shared role-aware home and Admin/NGO frontend.

## 1. Ownership at a glance

| Workstream | Owner | Scope |
|---|---|---|
| Backend, AWS, database, auth | Teammate 1 | Lambda/API Gateway, DynamoDB, Cognito/RBAC, domain APIs, transactions, storage, deployment |
| Shared Cold Wave Intelligence services | Teammate 1 | Weather adapter, alert rules, area aggregates, intelligence API contracts, provenance/freshness |
| Shared PWA shell and role-aware home | Teammate 2 | `/` public/citizen/volunteer/admin home composition, navigation, common cards, responsive layout |
| Admin/NGO operations UI | Teammate 2 | Incident queue/map, verification, dispatch, shelters/inventory, donation verification, volunteer monitoring, analytics |
| Citizen and volunteer workflows | Lucky | Citizen reporting/donation/tracking/rewards UI; volunteer task feed/active tasks/progress UI |
| Citizen and volunteer voice agents | Lucky | Both Strands agents, prompts, tool schemas/adapters, Hindi/English/Hinglish, voice interaction |
| Speech pipeline and agent integration | Lucky | Browser recording, S3 upload flow integration, Transcribe/Polly integration, backend tool calls, errors/evaluation |
