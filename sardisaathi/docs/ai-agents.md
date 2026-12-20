# SardiSaathi — AI Agent Design

## In-app conversations: Saathi and Seva

The [current implementation and rollback guide](../VOICE_AGENT_ARCHITECTURE.md)
describes dialogue schema 2, [supported operations](../VOICE_AGENT_CAPABILITY_MATRIX.md)
and [verification by test environment](../LLM_MODEL_EVALUATION.md).

For the multi-act interpretation contract, role capability matrix, paused workflow frames, stage diagnostics and generated evaluations, see [the voice agent system audit](../VOICE_AGENT_SYSTEM_AUDIT.md). The live interpreter is the application's Python/Strands integration with Gnani Evon, not an Agent Builder deployment.

Saathi can answer “How many volunteers are nearby?” from the public area's activity count; this includes volunteers already on assignments and is not an ETA or a list of people. Points history is personal and requires sign-in. Catalogue offers are simulated. These reads can be asked during a report or donation review.

Seva can answer “Am I on duty?”, review “Go off duty” before applying the change, or suggest the next task from the current area's feed (in progress, then accepted, then available). “The donor isn't answering” uses the volunteer's own pickup assignment and offers a confirmed reassignment request with a note. It does not notify the donor, change the donation quantity or verify receipt. Immediate-danger guidance is available without a task lookup. Restart the Python worker together with the updated web client to use the new live routing.

Open **Talk to Saathi** on citizen screens or **Talk to Seva** on volunteer screens. **Use text instead** uses local interpretation with the same state and confirmation logic. **Start voice call** connects to a private LiveKit room. The Python worker uses Gnani Prisma for recognition, Silero for turn detection, Strands with Gnani Evon for interpretation and Gnani Timbre for speech. `Dialogue` owns domain reads, reviews and wording. The live turn does not call the optional `conversational_agent.py` narrator.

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

**Voice latency:** Standalone controls, clear conversational shortcuts and counts answering a count question can skip inference. Substantive speech uses one tool selection with a four-second deadline for Evon or eight seconds for Gemini, Pydantic validation and browser policy checks. The model can supply a short general answer in the same call. The browser screens that wording and supplies operational facts from role-scoped reads. No second reasoning or wording call follows. Drain calls and restart the local worker before testing a new revision: the installed Python `dev` command does not hot-reload. Refresh browser tabs and verify protocol 2 and `prompt=relief-8` or `prompt=gemini-tools-5`.

**Optional Gemini demo:** `start-local.ps1` reads `GEMINI_API_KEY` from the ignored `apps/web/.env.local`. The key by itself does not switch providers. Set `VOICE_GEMINI_MODEL` in the worker environment to the approved model ID before startup. Verify `prompt=gemini-tools-5` for direct conversation and native function selection using the browser's role-specific capability descriptions. Seva's duty write proposal includes a boolean `available` distinct from the duty status read. Seva resolves task names and ordinals against the last displayed list, and rechecks a selected task before review. Clear the model setting and restart to restore Evon. `GNANI_API_KEY` is still required for Prisma and Timbre. Google receives the utterance, recent exchanges and selected workflow context when enabled. Use synthetic records only. Free-tier limits may interrupt a call. There is no silent provider failover.

> Owned by **Lucky** (Citizen & Volunteer Strands Agents). Agents consume Teammate 1's backend endpoints (`docs/api-contracts.md`) through permission-scoped tools and never access DynamoDB directly.

## Guardrails

- Agents never invent shelter capacity, donation demand, reward balances, coupon validity, weather, alerts, risk scores, or task status.
- Citizen agent cannot verify donations, credit Seva Points, or mark incidents `RESOLVED`.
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
