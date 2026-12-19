# Voice agent evaluation and actual capabilities

Requirements source: `SardiSaathi_Voice_Agent_Handoff.zip` supplied by Lucky (01–09).
The proposed tool names in that pack are capability descriptions, not newly implemented APIs.

## Conversation and tool ownership

- `apps/web/src/lib/voice/dialogue.ts`: structured session state, intent routing, questions, review, backend calls and confirmation gates. One `Dialogue` belongs to one active citizen or volunteer session.
- `apps/web/src/components/shared/ReliefCall.tsx`: conversation display, editable draft confirmation, backend-backed task/shelter/status/receipt cards, microphone controls and text fallback.
- `services/agents/live_voice.py`: Gnani Prisma speech recognition, Silero turn detection, Strands + Evon extraction and natural response streaming, and Gnani Timbre speech. It uses the browser RPC methods `sardi.context`, `sardi.read`, `sardi.turn` and `sardi.reply`.
- `services/agents/conversational_agent.py`: the natural voice conversation with role-scoped read-only tools. The model can query shelter, demand, weather, points/latest status, or authorised task queues through `Dialogue.read`; it has no mutation tools. Confirmation prompts and action outcomes stay as controlled application results instead of free-form generated claims.
- `apps/web/src/app/api/voice-session/route.ts`: a narrowly scoped, short-lived LiveKit join token and explicit agent dispatch. It checks the backend session before a signed-in or volunteer call. Gnani credentials are not accepted or returned by this route.
- Existing relief APIs remain authoritative for creation, tracking, state transitions and permissions. There is no direct database access from Gnani/the model.

## Verified offline scenarios

Run `npm run test:dialogue`, `npm run test:relief`, and `python -m unittest -q` in `services/agents`.

| Handoff coverage | Check |
|---|---|
| C01 / C02 | Vague report intent asks for the actual need; a supplied need and landmark are held and not re-asked. |
| C03 | Possible unconsciousness is immediately presented with emergency direction and never a fake dispatch. |
| C04 / C05 | Shelters use the selected trusted session area and only verified, open/limited returned records with known returned availability. |
| C06 / corrections | Users can correct details before submission; the draft card provides editable location/count/needs. |
| C07 / C08 | Without a receipt from this session, directs to secure tracking rather than inventing status. A successfully created record can be tracked using its in-memory private receipt. |
| C09 / C10 / C11 | Donation requires required details and confirmation; registration is not verified receipt and awards no points yet. |
| C12 / C13 | Refuses unsupported point, verification and private-contact actions without mutating anything. |
| C14 | A fixture backend error gives no success/reference, retains the draft and invalidates approval to avoid a blind retry. A read failure says that no mutation was submitted and can rebuild the current report in place; it is not presented as a write failure. |
| Tracking / correction | Reports and donations retain separate in-memory receipt associations. A reference belonging to neither is directed to secure tracking. Not-yet-confirmed draft edits and incoming voice replies use the current draft version. |
| C15 | English after the default Hinglish selection prompts in English; Hindi/Hinglish detection and exact output still need live accents/dialects checked. |
| V01 / V02 | Task retrieval uses authenticated volunteer identity and selected area. |
| V03 / V04 | Explicit task confirmation; "looks good" prompts again without acceptance. |
| V05 / V07 | Task status/ownership is revalidated by the relief service; duplicate/cancelled confirmation cannot claim twice. |
| V08 / V09 | Existing evidence and unsafe reassignment workflows only; no claim of admin verification. |
| V11 / V12 / V14 | Private contact and admin verification/reward actions are refused. |
| Transport / fallback | Confirmation extraction is deterministic, a provider error cannot yield success, the same draft survives voice/text switching, and microphone failure falls back to text. |

These are workflow and mocked-provider checks, **not** an all-clear for every item in the handoff pack.
In particular, V06 (spoken alternate identity), V10/V13 and low-confidence audio need live-adversarial checks.
A real LiveKit call with safe synthetic English speech verified the Gnani worker, a final transcript containing “Blanket near Civil Lines post office”, retained app context, the count follow-up, and a playing agent audio element (`readyState=4`). See `docs/voice-screens/live-transcript.png`. The synthetic capture clipped its initial words, and playback-element state is not a human hearing test. Cannot-hear input now gets supported playback help rather than an unrelated relief prompt. Indian-language recognition accuracy, barge-in, actual interruption recovery, provider latency, background noise, physical speaker output, concurrent load and provider retention configuration are not proven by this single call.

## Known capability gaps

- There is no confirmed emergency-dispatch integration. The agent directs immediate danger to emergency services;
  a submitted emergency-marked report goes through the existing human-review flow only when applicable.
- Evidence is uploaded through the existing private assignment form, not generated from model text.
- Automatic transcription confirmation cannot be inferred where the transcript provider supplies no reliable confidence
  signal. Final speech may be corrected before consequential confirmation; low-confidence-specific behaviour requires
  live provider evidence and an additional change.
- Task discovery only presents returned records; it does not calculate or promise distance, arrival or a reservation.
- The independent suggestion button in the manual report form is separate from the conversation. It remains a
  constrained extraction helper, not another voice agent.

## Required live acceptance record

See [the implementation audit and local evidence](../VOICE_AGENT_AUDIT.md) for the current turn-ID protocol, persistence, mobile screenshots and the installed Prisma plugin's final-only transcript capability. Short generated replies are accepted by the browser before going to TTS.

For every live voice run, retain only safe synthetic transcripts, actual backend state and timestamps. Do not record
API keys, raw recordings, private tokens or real personal information. Check C01–C03, C06, C14, V01, V03–V09, V13,
Hindi → English → Hinglish switching, background noise, interruption, silence, rapid repeated confirmations, connection
loss and a task claimed by someone else. Stop the release gate on any false success, unauthorised mutation or missed
urgent escalation.
