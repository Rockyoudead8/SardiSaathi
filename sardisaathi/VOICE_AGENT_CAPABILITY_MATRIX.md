# Voice capabilities — 19 December 2026

“Implemented” means a local code path exists. Live speech acceptance is pending.

| Role | Operation | Status and authority |
|---|---|---|
| Citizen | Need, multi-need and food reports | Implemented: `relief.report`, confirmed creation, human review. No guaranteed delivery. |
| Citizen | Danger | Partial: immediate 112 guidance; no automatic dispatch or diagnosis. |
| Citizen | Shelter search and selection | Implemented: `listShelters`, verified OPEN/LIMITED listings, beds, timestamp, refreshed selection. No voice booking, routing or guarantee of freshness. |
| Citizen | Donation information and demand | Implemented: local category/process guidance; `getDonationDemand` for verified open demand. |
| Citizen | Donation registration | Partial: `relief.donate`, one category per review. Medicines unsupported. Verification and points are separate. |
| Citizen | Tracking | Implemented: `relief.track` for the session's matching receipts. Private tracking token stays outside the model. |
| Citizen | Weather, points, ledger, offers | Implemented: `getWeather`, balance, ledger and catalogue calls. Offers simulated. |
| Citizen | Area volunteer activity | Partial: `getRiskMap` aggregate count, no identities, free-responder count or ETA. |
| Both | Area shortages | Implemented: `getResourceGaps`; no inventory adjustments. |
| Volunteer | Nearby work, active tasks, details, next task | Implemented: authenticated `listNearbyTasks`; next suggestion prioritises in-progress then assigned work. Completed history unavailable in feed. |
| Volunteer | Duty | Implemented: read board and confirm `relief.duty`; scheduled windows unsupported by this agent. |
| Volunteer | Accept/start | Implemented: `relief.accept` / `progress`, reviewed, subject to backend ownership and task status. |
| Volunteer | Donor missing/unreachable, wrong address, mismatch, damaged supplies, shortage, unsafe | Partial: select an assigned pickup where applicable and confirm reassignment with note. No dedicated issue-code persistence or direct coordinator messaging. |
| Volunteer | Handover, delivery completion | Partial: `recordHandover` for eligible work; evidence UI and human review for completion. No independent verification. |
| Volunteer | New need, arrival and routing | Partial: report handoff. No dedicated voice arrival event or route service. |
| Neither | Award points, verify own donation, resolve incident, expose private contacts | Prohibited. |

Dedicated issue categories, dispatch, availability windows, route guidance and
history need an approved contract or integration before the agent advertises them.
