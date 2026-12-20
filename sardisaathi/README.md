# SardiSaathi

A cold-wave relief coordination PWA for citizens, volunteers and NGO teams. Includes citizen and volunteer workflows, the operations dashboard, typed APIs, guided voice input and optional [Strands assistants](docs/ai-agents.md).

## Run the integrated demo

Use Node.js 22 and npm. From the folder with this README, run

```sh
npm ci
npm run demo:expanded
```

Open [the app](http://127.0.0.1:3000/) and select **Admin** in the demo role menu. All four areas have seeded records. No AWS credentials or environment file are required for the seeded demo. The local HTTP API runs at `http://127.0.0.1:4000`. It uses the same handlers as Lambda with an in-memory store. Restarting the backend resets all demo changes. Use synthetic data only.

Weather comes from Open-Meteo when available. Leaflet loads OpenStreetMap tiles over the internet. The weather card labels its source and time. Stale or missing weather suppresses new threshold alerts. Demo records do not represent live assistance. The browser never caches private reports for offline use.

[Desktop overview](docs/screenshots/overview.png) · [Mobile overview](docs/screenshots/mobile.png) · [Public home](docs/screenshots/public.png)

The demo builds the pages before serving them, avoiding first-click compilation. To restart the same build with the shared data, use `npm run demo:start -- --expanded`. After editing the app, rebuild with `npm run demo:expanded`, or use `npm run dev` for Turbopack hot reload. The launchers use the same ports; run one at a time.

`npm run demo:expanded` loads the shared [Raahat snapshot](demo/raahat-neighbourhood-seed.json). It includes 30 days of synthetic activity across all four areas; **Admin → Analytics** labels simulated traffic separately. Use `npm run demo` for the smaller default fixtures.

To use a different synthetic snapshot, set `RAAHAT_LOCAL_SEED_FILE` to its absolute path before starting the demo. To generate a fresh snapshot on Windows from this directory:

```powershell
npm run contracts
$env:RAAHAT_LOCAL_SEED_FILE = Join-Path $env:TEMP "raahat-seed-$([guid]::NewGuid()).json"
node --import tsx services/backend/src/seeds/raahat-fixtures.ts $env:RAAHAT_LOCAL_SEED_FILE
npm run demo
```

## Demo walkthrough

1. From the public or Citizen home choose **Report a need**. Try “बाहर एक बुजुर्ग को कंबल चाहिए” with Hindi speech or type it and select **Suggest needs from description**. Enter a general location and count, review and confirm. Copy both receipt values before leaving. Under **Track status**, paste both into Reference or enter them separately.
2. Use **Home** before switching roles, or use separate tabs for each role. As Admin, open **Incidents**, find the new report by ID and click **Verify report**. Add instructions and publish the task. Inspect **Dispatch** to see the available task.
3. As Volunteer, mark yourself on duty and open **Available tasks** on the shift board. Choose a task, confirm acceptance, then open the assignment, start it and attach a synthetic photo. Return as Admin to review the evidence. Report, donation and evidence images use expiring links; the local API holds photos in memory until restart. The browser-only mock records a reference only.
4. Open **Shelters** to update capacity or adjust stock. A negative quantity removes supplies. Add a reason for the audit log.
5. As Citizen register two new blankets for pickup. As Admin, publish the pickup under **Donations**. As Volunteer, accept, start and record physical handover at the collection point. Submit evidence for task review. As Admin verify actual quantities and condition in **Donations**. Open **Seva Points** from Donations or Tracking as Citizen to see the credit and simulated offers. Anonymous donations earn no points.
6. **Analytics** shows recent reports by day and priority, resource gaps, verified activity and a situation summary. Switch to East Delhi to see results for another area.

## Verification

Run these checks with the dev server stopped. Rebuilding shared contracts can restart the local backend.

```sh
npm run lint
npm run typecheck
npm test
npm run test:speech
npm run build
```

For a browser check start a fresh `npm run dev`, then run `npm run test:browser` in a second terminal. It uses installed Chrome via Playwright Core and changes the local demo state. Restart the demo before repeating. Set BROWSER_CHANNEL to msedge for installed Edge. The integrated test uses localhost only for API writes.

Run `npm run test:relief` against the integrated demo for the cross-role report, evidence, donation and tracking walkthrough. The Chrome test supplies a synthetic microphone and a fixed Hindi transcript. `test:speech` uses mocked network responses. Neither proves live AWS speech or real-device recognition quality.

## Team integration

| Location | Responsibility |
| --- | --- |
| packages/shared-contracts | Request, response and fixture types |
| services/backend | SAM, Lambda APIs, DynamoDB, Cognito, private S3, weather and role checks |
| apps/web | Shared navigation, home, map and Admin/NGO operations |
| apps/web/src/app/citizen and volunteer | Reporting, tracking, shelter discovery, contributions, volunteer tasks and assignments |
| services/agents | Role-scoped Strands tools, structured turns and offline tests |

Use [API contracts](docs/api-contracts.md) and the [data model](docs/database-schema.md). For UI-only development, `npm run dev:web` with no API URL uses browser fixtures. The mock adapter resets on reload and approximates derived counts. Use the integrated demo to test business logic. The separate API command is `npm run dev:backend`.

## Prepare AWS deployment

The backend builds into seven self-contained bundles. Build them before SAM so the shared workspace dependency is included. Run from the project root with the AWS SAM CLI installed.

```sh
npm run build
cd services/backend
sam validate --lint --region ap-south-1
sam build --region ap-south-1
```

These steps prepare artifacts locally. No stack was deployed. For a later authorised deployment, review the SAM changeset with the designated AWS operator. Supply a unique secret of at least 32 characters for TrackingTokenSecret through protected deployment configuration. Set AllowedOrigin to the exact web origin. Keep BedrockModelId empty to use template summaries. The optional budget and SNS email subscription require OpsAlertEmail. The budget sends notifications at 50% and 80% of the configured amount and does not stop usage.

After deployment use `apps/web/.env.example` as a local template. Configure the HTTPS API base URL including stage, Cognito client ID, AWS region, API mode and Cognito auth mode. Run `npm run dev:web` or rebuild the web app. The combined dev command always uses loopback. Use confirmed accounts with permanent passwords and Cognito groups. The app checks the access token through the protected session endpoint. On HTTPS, a tab can restore its Cognito session after reload for up to one hour using a secure HttpOnly cookie. Sign out from My profile. Challenge-based sign-in remains future work.

Live IAM permissions, billing coverage, notifications, cloud speech, evidence storage, Bedrock access and deployed transaction behavior still need a staged cloud test. The optional summary calls Bedrock only for coordinators when configured. The prototype uses a single-region table, queues capped at 100 recent records and manual occupancy reconciliation after reservation expiry. Do not use for real emergency response without operational review.
