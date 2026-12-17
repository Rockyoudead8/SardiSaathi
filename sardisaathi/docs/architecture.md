# SardiSaathi — System Architecture

## 1. Product architecture

SardiSaathi has three connected workflows:
- **Need:** citizen reports a cold-wave need; system triages and coordinates help.
- **Contribution:** citizen offers relief supplies; authorised staff verify receipt; rewards ledger credits points.
- **Fulfilment:** volunteers and administrators match, collect, allocate, and deliver assistance.

Build a modular serverless application, not a microservice fleet.

```text
Citizen / Volunteer / Admin-NGO
             |
        Next.js PWA
             |
    API Gateway + Cognito
             |
      Lambda application layer
   +---------+----------+-----------+
 Incidents  Donations  Tasks/Volunteers
 Shelters   Rewards    Admin/Matching
   +---------+----------+-----------+
             |
          DynamoDB
             |
      Domain services
 (priority, matching, verification,
  reservations, reward ledger)

Citizen Agent / Volunteer Agent
             |
    Permission-scoped backend tools

S3: audio + donation/task evidence
Transcribe / Polly / Bedrock
EventBridge: scheduled checks
SNS: notifications if feasible
CloudWatch: logs and metrics
```

## 2. Backend modules (`services/backend`)

- `incidents` — create, list, detail, status, verification, deterministic priority, duplicate flagging
- `donations` — registration, demand matching, handover, verification
- `rewards` — points ledger, balances, demo catalogue (`demoOnly: true`)
- `shelters` — records, capacity, inventory, atomic reservations (owned by Admin/NGO experience)
- `volunteers` — profile, availability, skills
- `tasks` — assistance and donation pickup/delivery tasks with conditional claim
- `matching` — shelter, donation-to-demand, volunteer recommendations
- `intelligence` — weather adapter/cache, alert rules, area aggregation, risk/resource-gap summaries, provenance/freshness
- `voice` — private S3 presigned upload/download URLs and async Transcribe orchestration hooks
