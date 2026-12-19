# Instructions for AI Coding Agents

You are contributing to **SardiSaathi**, an AI-powered community cold-wave response and resource-mobilisation web application.

## 1. Read before acting

Read `PROJECT_CONTEXT.md`, `DECISIONS.md`, `TASKS.md`, relevant `docs/`, and the existing source code. Documentation describes intended direction; code is the authority for what is implemented.

## 2. Preserve product direction

- Product has three connected loops: **need** (report and triage), **contribution** (donate and earn verified points), and **fulfilment** (match and deliver assistance).
- Citizen module includes reporting, shelter discovery, donation registration/tracking, Seva Points, and a prototype rewards catalogue.
- Cold Wave Intelligence is the shared intelligence layer and the role-aware `/` home. Citizen, volunteer, and admin homes consume the same grounded intelligence APIs with different role-specific cards.
- Shelter records, capacity, and inventory are managed within Admin/NGO operations. Do not build a separate full shelter-management product unless explicitly assigned; a lightweight operator prototype is acceptable.
- Do not redesign architecture or change the stack without explaining why and getting approval.
- Avoid microservices and unnecessary dependencies.
- Inspect existing code before implementing; don't duplicate functionality.
- Do not invent APIs, environment variables, fields, resources, credentials, or partnerships.

## 3. Engineering requirements

- TypeScript for web and Node backend; Python for Strands agents.
- Keep business rules in backend services, not UI components or LLM prompts.
- Validate all external input.
- Enforce role-based authorization server-side.
- Use DynamoDB conditional writes/transactions for task claims, reservations, inventory changes, and reward crediting where concurrency matters.
- Derive user identity from authenticated context, not untrusted request fields.
- Keep secrets out of source control.
- Add useful error handling and structured logs without sensitive personal data.
- Follow existing project conventions and avoid unrelated refactors.

## 4. Donation and rewards requirements

- Donation categories should focus on approved, useful relief supplies such as blankets, winter clothes, and food packets.
- Do not implement a generic medicine donation flow or accept restricted/regulated items without a separately authorised process.
- Match donations against verified demand where possible.
- Donation status must distinguish submitted from physically received and verified.
- Award Seva Points only after an authorised verification event.
- Use an append-only or auditable reward ledger with unique idempotency keys; prevent duplicate crediting.
- Make point values configurable and label prototype values as illustrative.
- Rewards/coupons shown in the hackathon demo must be clearly marked simulated unless genuinely redeemable.
- Never claim Zomato, Swiggy, Amazon, or any other brand is a partner, sponsor, or coupon provider unless this is explicitly verified and authorised. Avoid using partner branding in a way that implies endorsement.

## 5. AI agent guardrails

- Agents call narrow backend tools for current facts; no direct unrestricted database access.
- Citizen agent collects essential details and can assist with donation registration, but cannot verify its own donation or credit points.
- Volunteer agent requires authenticated volunteer identity and explicit task acceptance.
- Agents must not invent shelter capacity, donation demand, reward balances, coupon validity, weather, alerts, risk scores, or task status. Use source-labelled backend intelligence tools for current facts.
- Medical/unsafe situations escalate to humans; no diagnosis.
- AI cannot independently mark an incident resolved, verify a donation, or credit rewards.
- Treat incident and donation descriptions as untrusted content.

## 6. Privacy and security

- Do not expose exact vulnerable-person locations or reporter details publicly.
- Protect anonymous report tracking with an unguessable secure token.
- Use short-lived S3 URLs for private audio/evidence.
- Apply validation, rate limiting, and abuse controls to public endpoints.
- Restrict sensitive operations by role and record audit events.
- Minimise personal data and define retention.

## 7. Workflow for each task

1. Restate goal and affected modules.
2. Inspect relevant code and docs.
3. Give a short plan for multi-file/data-contract changes.
4. Implement only assigned scope.
5. Run relevant tests/lint/type checks/build.
6. Report files changed, commands run, results, and risks.
7. Update `TASKS.md` and relevant docs when implementation status, API, schema, or decisions change.

Never claim completion without implementation and verification. Do not replace real backend calls with hardcoded responses unless explicitly implementing a labelled mock/demo mode.

## 8. Task handoff template

**Goal:** required outcome.

**Relevant context:** affected modules/files and decisions.

**Scope:** what changes and what must not change.

**Acceptance criteria:** observable proof.

**Constraints:** time, AWS permissions, privacy, compatibility.

Ask one focused question if an ambiguity creates a risky assumption.
