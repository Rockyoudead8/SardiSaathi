# SardiSaathi

A cold-wave relief coordination PWA for citizens, volunteers and NGO teams. This build covers the shared home, operations dashboard, backend, contracts and local AWS packaging. Lucky's two frontend routes are integration placeholders. No voice agents are included.

## Run the integrated demo

Use Node.js 22 and npm. From the folder with this README, run

```sh
npm ci
npm run dev
```

Open [the app](http://127.0.0.1:3000/) and select **Admin** in the demo role menu. Keep **North Delhi** selected to see seeded records. No AWS credentials or environment file are required. The local HTTP API runs at `http://127.0.0.1:4000`. It uses the same handlers as Lambda with an in-memory store. Restarting the backend resets all demo changes. Use synthetic data only.

Weather comes from Open-Meteo when available. Leaflet loads OpenStreetMap tiles over the internet. The weather card labels its source and time. Stale or missing weather suppresses new threshold alerts. Demo records do not represent live assistance. The browser never caches private reports for offline use.

[Desktop overview](docs/screenshots/overview.png) · [Mobile overview](docs/screenshots/mobile.png) · [Public home](docs/screenshots/public.png)

## Demo walkthrough

1. Open the public home. Inspect the forecast, verified shelter pins and donation demand. Public visitors cannot see individual incident pins.
2. Switch to Admin. Open **Incidents** and select **Kashmere Gate metro**. Review the priority factors and click **Verify report**. Add instructions and publish the task. Inspect **Dispatch** to see the available task.
3. A volunteer must explicitly accept the task, mark it in progress and submit evidence via the API. The browser test performs these calls with a synthetic volunteer and evidence reference. Return to incident review, check evidence and verify the resolution. To reassign, cancel the active task in Dispatch and publish another from the incident.
4. Open **Shelters** to update capacity or adjust stock. A negative quantity removes supplies. Add a reason for the audit log.
5. In **Donations**, open the four-blanket receipt. Verify two new blankets. The demo policy credits 120 SardiPoints to the donor once. Switch to Citizen and return home to see the balance. These points have no cash value.
6. **Analytics** shows recent reports by day and priority, resource gaps, verified activity and a situation summary. Switch to East Delhi for an empty queue.

## Verification

Run these checks with the dev server stopped. Rebuilding shared contracts can restart the local backend.

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

For a browser check start a fresh `npm run dev`, then run `npm run test:browser` in a second terminal. It uses installed Chrome via Playwright Core and changes the local demo state. Restart the demo before repeating. Set BROWSER_CHANNEL to msedge for installed Edge. The integrated test uses localhost only for API writes.

## Team integration

| Location | Responsibility |
| --- | --- |
| packages/shared-contracts | Request, response and fixture types |
| services/backend | SAM, Lambda APIs, DynamoDB, Cognito, private S3, weather and role checks |
| apps/web | Shared navigation, home, map and Admin/NGO operations |
| apps/web/src/app/citizen and volunteer | Lucky's existing placeholders |
| services/agents | Reserved for Lucky |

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

After deployment use `apps/web/.env.example` as a local template. Configure the HTTPS API base URL including stage, Cognito client ID, AWS region, API mode and Cognito auth mode. Run `npm run dev:web` or rebuild the web app. The combined dev command always uses loopback. Use confirmed accounts with permanent passwords and Cognito groups. The app checks the access token through the protected session endpoint. Sign in again after reload or token expiry. Challenge-based sign-in and token refresh remain future work.

Live IAM permissions, billing coverage, notifications, cloud speech, evidence storage, Bedrock access and deployed transaction behavior still need a staged cloud test. The optional summary calls Bedrock only for coordinators when configured. The prototype uses a single-region table, queues capped at 100 recent records and manual occupancy reconciliation after reservation expiry. Do not use for real emergency response without operational review.
