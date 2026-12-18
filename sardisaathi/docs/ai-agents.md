# SardiSaathi — AI Agent Design

## In-app conversations: Saathi and Seva

Open **Talk to Saathi** on the citizen home or a citizen screen, or **Talk to Seva** on the volunteer home or a volunteer screen. **Use text instead** runs the same session and confirmation logic without provider credentials. **Start voice call** connects the microphone to a private LiveKit room. The Python worker uses Gnani Prisma for streaming recognition, Silero for turn detection, Strands with Gnani Evon for understanding and streaming natural follow-ups, and Gnani Timbre for speech. `conversational_agent.py` provides role-scoped read tools; `live_voice.py` sequences extraction, guarded application actions and response generation. Agent Builder is not required. Each module has one voice entry point; manual forms remain available.

The TypeScript `Dialogue` owns the current page context, workflow, next question, collected fields, task references, confirmation and up to six recent exchanges. The worker receives a byte-bounded view, without bearer tokens or private receipts. Generated replies are buffered until the browser accepts them for the current turn. Explicit approval is required for writes; “looks good” does not confirm.

Signed-in callers can resume in the same tab for 15 minutes after their last turn. Restore matches identity, role, area and API mode, and requires a fresh review before confirmation. Restore never replays a write. Operational task data is fetched again; private tracking receipts remain in memory only. Guest drafts stay in memory. Ending a session or signing out removes the saved draft.

The panel reports actual microphone/provider transcript and agent-attribute events when supplied. It does not show synthetic audio amplitude. Text without a connected voice worker is the deterministic offline workflow fallback. During an active voice call, the spoken agent uses Gnani for natural follow-ups plus the same guarded draft; switching between text and voice preserves that draft. An unconfirmed backend action is presented as unconfirmed, never successful; use the related manual form before retrying it. After a successful report/donation, only the in-memory receipt may authorize a status lookup—tracking tokens are not spoken or sent to Gnani. Worker sessions are capped at five minutes; review the provider's retention settings before using real incident data. Use synthetic scenarios for the demo.

**Live setup:** Use a LiveKit server reachable by both browser and worker (WSS for a hosted app). Supply `LIVEKIT_URL`, `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET` to the Next server and worker. Supply `GNANI_API_KEY` to the worker only. Keep secrets out of `NEXT_PUBLIC_*`. Configure the existing backend URL and authentication as usual; hosted live sessions require sign-in.

From `services/agents`, in the Python virtual environment:

```sh
python -m pip install -r requirements-live.txt
python live_voice.py download-files
python live_voice.py dev
```

For local Windows development, `.\start-local.ps1` reuses the existing LiveKit variables in `apps/web/.env.local` when they are not already set. It securely prompts for the Gnani key if needed; that key is neither printed nor persisted by the helper.

Start the app separately with `npm run dev` from `sardisaathi`. To check without paid calls, run `npm run test:dialogue` there and `python -m unittest -q` in `services/agents` with the live dependencies installed. These checks do not measure microphone quality, Hinglish recognition, interruptions or end-to-end latency. For live acceptance, use a synthetic report, interrupt the first prompt, correct the count and confirm once; then sign in as a volunteer, select a task, cancel the first claim and explicitly confirm the next.

**Voice latency:** When `Dialogue.ask` supplies the next workflow question, the worker sends that exact reply to Timbre immediately. It does not fetch context again or wait for an Evon rewrite. The worker skips extraction for explicit commands, simple requests it can parse in the current workflow, and counts answering a count question. Ambiguous turns use Evon's native JSON-schema output through Strands, validated against `Intent`, with a four-second interpretation budget. Optional wording generation has a three-second budget; tool results and confirmations remain authoritative. Restart the local Python worker after editing it: the installed Python `dev` command does not hot-reload.

> Owned by **Lucky** (Citizen & Volunteer Strands Agents). Agents consume Teammate 1's backend endpoints (`docs/api-contracts.md`) through permission-scoped tools and never access DynamoDB directly.

## Guardrails

- Agents never invent shelter capacity, donation demand, reward balances, coupon validity, weather, alerts, risk scores, or task status.
- Citizen agent cannot verify donations, credit SardiPoints, or mark incidents `RESOLVED`.
- Volunteer agent requires authenticated volunteer identity and explicit task acceptance (`explicitConfirmation: true`).
- Potential medical emergencies trigger immediate human escalation (`medicalEscalationRequired: true`).
- Demo coupons are explicitly labelled `demoOnly: true` / simulated; no brand partnerships claimed.

## Optional suggestions in the manual report form

From `services/agents`:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m unittest -q
```

The Next server action in `apps/web/src/lib/voice/agent.ts` requires the monorepo layout with the web process started in `apps/web`, a Python virtual environment alongside `turn.py`, the confirmed HTTPS API, and server-side `AWS_REGION` and `BEDROCK_MODEL_ID` with access provided by the AWS owner. Use a model supporting Strands structured output and tools. The cloud operator must verify those permissions and Python runtime availability on the target host. No agent endpoint or AWS resources are created here.

The server checks `/session` before starting a turn. **Suggest needs from description** extracts constrained fields for a Citizen. Python receives the transcript and selected snapshot fields through stdin, not the bearer token. The model never supplies an API URL or a success message. The standalone `build_agent` factory accepts a trusted, session-bound read transport for additional read tools. The web turns supply only snapshots required for extraction and task selection; shelter, demand, points and tracking screens read their APIs directly. Missing configuration, invalid output or timeouts fall back to guided input.
