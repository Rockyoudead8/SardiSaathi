# Raahat ❄️

**Winter relief coordination for citizens, volunteers and local organisations.**

[Open the live demo](https://sardisaathi.amplify.app/) · [Run locally](#run-locally) · [Architecture](#architecture) · [Developer guide](sardisaathi/README.md)

Built for **AWS Winter Hacks** by Arpit Goyal, Lucky Sharma and Ansh Kumar Ramkesh.

Imagine spotting a family sleeping outside on a cold night. Where can they find beds nearby? Who can bring blankets? How do you know someone followed up? Raahat connects those steps in one place, from the first report to a coordinator's review of the completed task.

> [!IMPORTANT]
> Raahat is a hackathon prototype. Shelter listings, bed counts, incidents and rewards in the demo are illustrative. A booking request does not guarantee a bed. Use fictional details and sample images only. For immediate danger, contact local emergency services.

## What you can do

| Role | In Raahat |
| --- | --- |
| Citizen | Report a need, find shelters by distance and group size, request accommodation and track a report with a private receipt. |
| Donor | See which supplies an area needs, offer items for pickup or drop-off and earn Seva Points after verification. |
| Volunteer | Set availability, skills and travel radius, accept nearby tasks and submit completion evidence. |
| NGO or admin | Verify reports, dispatch volunteers, manage beds and inventory, review evidence and confirm donations. |

**Saathi**, the multilingual assistant, supports Hindi, English and Hinglish. Someone can say *“बाहर एक बुज़ुर्ग को कंबल चाहिए”* (“An elderly person outside needs a blanket”), review the suggested needs and add a general location before submitting. Coordinators remain responsible for verification and resolution.

**Cold-wave monitoring** brings local weather, available beds and supply gaps into the same dashboard. The scheduled job runs every 15 minutes. Weather cards show the observation time, and stale or missing weather data suppresses new threshold alerts.

<details>
<summary><strong>View screenshots — public home, operations dashboard and mobile</strong></summary>

### Public home
![Public cold-wave overview and citizen services](public.png)

### Operations dashboard
![Desktop operations overview](overview.png)

### Mobile
<img src="mobile.png" alt="Raahat on a mobile screen" width="320">

</details>

## Run locally

Use **Node.js 22**, npm and Git. The expanded demo runs with an in-memory backend and 30 days of synthetic activity across four areas. You can try the core workflows without AWS credentials or an `.env` file.

```sh
git clone https://github.com/Rockyoudead8/SardiSaathi.git
cd SardiSaathi/sardisaathi
npm ci
npm run demo:expanded
```

Open **[http://127.0.0.1:3000](http://127.0.0.1:3000)**. The API runs on `http://127.0.0.1:4000`. Restarting the backend resets demo changes. Weather and map tiles need internet access.

The repository and workspace packages retain the original **SardiSaathi** name. The application is called **Raahat**.

### Try a complete relief request

1. **Citizen** — Choose **Report a need**, describe a fictional blanket request, enter an approximate location and submit. Save the reference and private tracking token.
2. **Admin** — Return home, switch roles and open **Incidents**. Find the report, verify it, add instructions and publish a task.
3. **Volunteer** — Go on duty in the same area. Open **Available tasks**, accept the assignment and submit a sample photo as evidence.
4. **Admin** — Review the evidence and resolve the incident. Switch back to Citizen and use **Track status** to see the result.

The role switcher is for the local demo. The hosted application uses Amazon Cognito accounts and groups.

## Architecture

```mermaid
flowchart TD
    Web["Next.js on AWS Amplify"] -->|Sign in| Auth["Amazon Cognito"]
    Web -->|HTTP requests| API["Amazon API Gateway"]
    API --> App["AWS Lambda handlers"]
    App --> DB[("DynamoDB")]
    App -->|Presigned links| S3["Private S3 evidence bucket"]
    Timer["EventBridge · every 15 min"] --> Job["Intelligence Lambda"]
    Job --> Weather["Open-Meteo"]
    Job --> DB
    Job -->|Threshold alerts| SNS["Amazon SNS"]
    Web <-->|Audio| LiveKit["LiveKit"]
    LiveKit <--> Agent["Python agent on EC2"]
    Agent <--> Gnani["Gnani.ai · speech"]
    Agent <--> Gemini["Gemini · conversation"]
    Agent -->|Scoped requests| API
```

- **Web and API.** Next.js, React and TypeScript share request and response types with the Node.js backend. API Gateway routes requests to Lambda handlers for incidents, shelters, volunteers, donations and intelligence.
- **Data integrity.** DynamoDB transactions and conditional writes protect task claims, bed reservations and reward credits. A reservation checks that the incident is still active and the shelter has enough beds in the same transaction.
- **Voice.** The optional Python worker maintains a live audio connection through LiveKit. Gnani.ai handles speech recognition and synthesis, and Gemini supports conversation. See the [agent setup guide](sardisaathi/docs/ai-agents.md) for configuration.
- **Operations.** Amplify builds the frontend from GitHub. AWS SAM and CloudFormation manage the backend separately. IAM controls service access, CloudWatch collects logs and Systems Manager provides access to the EC2 host.

## Development

Run these commands from `sardisaathi/`. Stop the demo before starting the development server because both use the same ports.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the web app and local API with hot reload |
| `npm run demo` | Run the smaller set of demo fixtures |
| `npm test` | Build shared contracts and run backend tests |
| `npm run typecheck` | Check TypeScript across the workspaces |
| `npm run lint` | Lint the web application |
| `npm run build` | Build contracts, backend bundles and frontend |

Keep API keys, private tracking tokens and credentials out of Git. Never put secrets in `NEXT_PUBLIC_*` variables. Live voice uses external services, so avoid speaking private names, phone numbers or tracking tokens during demos.

## Explore the code

| Path | Contents |
| --- | --- |
| [apps/web](sardisaathi/apps/web) | Next.js pages, dashboards and browser API client |
| [services/backend](sardisaathi/services/backend) | Lambda handlers, domain logic and regression tests |
| [services/agents](sardisaathi/services/agents) | Python assistants and live voice worker |
| [packages/shared-contracts](sardisaathi/packages/shared-contracts) | Shared TypeScript types and fixtures |
| [template.yaml](sardisaathi/services/backend/template.yaml) | AWS SAM infrastructure definition |

[Architecture notes](sardisaathi/docs/architecture.md) · [API contracts](sardisaathi/docs/api-contracts.md) · [Database schema](sardisaathi/docs/database-schema.md) · [Voice evaluation](sardisaathi/docs/voice-agent-evaluation.md)

## Team

**Arpit Goyal** · **Lucky Sharma** · **Ansh Kumar Ramkesh**

Built during AWS Winter Hacks by WeMakeDevs and AWS. We used OpenAI Codex and ChatGPT for development, debugging and documentation.

