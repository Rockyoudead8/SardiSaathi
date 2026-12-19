# SardiSaathi — Finalised Single-Table DynamoDB Schema (Teammate 1)

Table: `SardiSaathi-${Stage}` (`PAY_PER_REQUEST`, PITR enabled, TTL attribute `ttlEpoch`).

## 1. Primary Keys (`PK`, `SK`) & Proven GSIs

| Entity | PK | SK | GSI1 (`GSI1PK` / `GSI1SK`) | GSI2 (`GSI2PK` / `GSI2SK`) | GSI3 (`GSI3PK` / `GSI3SK`) |
|---|---|---|---|---|---|
| Incident | `INCIDENT#<id>` | `DETAILS` | `AREA#<areaId>#INCIDENTS` / `<ts>#<id>` | — | `INCIDENT_QUEUE` / `<ts>#<id>` |
| Incident-Task Link | `INCIDENT#<id>` | `TASK#<taskId>` | — | — | — |
| User Incident Link | `USER#<userId>` | `INCIDENT#<ts>#<id>` | — | — | — |
| Task | `TASK#<taskId>` | `DETAILS` | — | `TASK_STATUS#AVAILABLE` or `VOLUNTEER#<id>#TASK` / `<ts>#<id>` | `AREA#<areaId>#TASK` / `<ts>#<id>` |
| Volunteer Profile | `VOLUNTEER#<id>` | `PROFILE` | `VOLUNTEER_ALL` / `<areaId>#<id>` | — | `AREA#<areaId>#VOLUNTEER` / `<id>` |
| Shelter Profile | `SHELTER#<id>` | `PROFILE` | `SHELTER_ALL` / `<areaId>#<id>` | — | `AREA#<areaId>#SHELTER` / `<id>` |
| Shelter Inventory | `SHELTER#<id>` | `INVENTORY#<CAT>` | — | — | — |
| Shelter Reservation | `SHELTER#<id>` | `RESERVATION#<resId>` | — | — | — |
| Donation | `DONATION#<id>` | `DETAILS` | `DONATION_QUEUE` / `<ts>#<id>` | — | `AREA#<areaId>#DONATIONS` / `<ts>#<id>` |
| Donation Demand | `DEMAND#<id>` | `DETAILS` | `DEMAND_ALL` / `<areaId>#<cat>` | — | `AREA#<areaId>#DEMAND` / `<cat>` |
| Reward Account | `USER#<userId>` | `REWARDS#ACCOUNT` | — | — | — |
| Reward Ledger | `USER#<userId>` | `REWARD#<ts>#<txId>` | — | — | — |
| Idempotency Guard | `IDEMPOTENCY#<key>` | `RECORD` | — | — | — |
| Weather Cache | `WEATHER#<areaId>` | `LATEST` | — | — | — |
| Audit Event | `AUDIT#<type>#<id>` | `EVENT#<ts>#<auditId>` | `AUDIT_LOG` / `<ts>#<auditId>` | — | — |

## 2. Access Patterns Verified

1. Get incident / donation / shelter / task / volunteer by ID -> `PK` + `SK` direct `GetItem`.
2. List incidents by area (Admin & Intelligence) -> `GSI1` (`AREA#<areaId>#INCIDENTS`), or all (`GSI3` `INCIDENT_QUEUE`).
3. List available tasks + volunteer's assigned tasks -> `GSI2` (`TASK_STATUS#AVAILABLE` and `VOLUNTEER#<id>#TASK`).
4. List shelters, demand, volunteers, and donations by area -> `GSI3` (`AREA#<areaId>#*`).
5. Atomic task claim -> `UpdateItem` with `status = AVAILABLE` AND `attribute_not_exists(assignedVolunteerId)`.
6. Atomic shelter reservation -> `TransactWriteItems` updating shelter occupancy (`verified = true`, `operatingStatus IN (OPEN, LIMITED)`, `availableBeds >= requested`) + inserting reservation (`attribute_not_exists(PK)`).
7. Idempotent SardiPoints credit -> `TransactWriteItems` updating donation + inserting `IDEMPOTENCY#DONATION_VERIFIED#<id>#v<n>` (`attribute_not_exists(PK)`) + appending `REWARD#<ts>#<txId>` + `ADD currentBalance`.

## Local integration changes

- Dispatch sets assignedTaskId on a verified incident in the same transaction as the task and its link. The incident stays ASSISTANCE_REQUIRED until a volunteer accepts. A cancelled task releases the link for a new dispatch. Read status from TASK details.
- Linked task updates transact against the current task status and incident link. Human approval updates task, incident and the existing volunteer profile together.
- Assistance handoff outcomes and blocker reasons are recorded on task progress entries. The linked incident's optional `coordinatorFollowUp` flag is updated in the same transaction and cleared when work resumes or is released for dispatch. Releasing a blocked task preserves its ID as `lastBlockedTaskId` on the operational incident so coordinators can reference the prior attempt. No key or index changes are required.
- A reservation creates a conditional guard at INCIDENT#id / RESERVATION with ttlEpoch. DynamoDB TTL cleanup is asynchronous. The guard does not decrement occupancy on expiry. Reconcile actual occupancy in Shelters.
- Shelter edits accept expectedUpdatedAt to avoid overwriting changes after a form was loaded.
- Verification stores verifiedItems, updates the donor index and increments matched demand for received units transactionally. The donor balance and reward ledger change only for account-linked donations.
