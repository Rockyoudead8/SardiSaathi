# SardiSaathi — AI Agent Design

> Owned by **Lucky** (Citizen & Volunteer Strands Agents). Agents consume Teammate 1's backend endpoints (`docs/api-contracts.md`) through permission-scoped tools and never access DynamoDB directly.

## Guardrails

- Agents never invent shelter capacity, donation demand, reward balances, coupon validity, weather, alerts, risk scores, or task status.
- Citizen agent cannot verify donations, credit SardiPoints, or mark incidents `RESOLVED`.
- Volunteer agent requires authenticated volunteer identity and explicit task acceptance (`explicitConfirmation: true`).
- Potential medical emergencies trigger immediate human escalation (`medicalEscalationRequired: true`).
- Demo coupons are explicitly labelled `demoOnly: true` / simulated; no brand partnerships claimed.
