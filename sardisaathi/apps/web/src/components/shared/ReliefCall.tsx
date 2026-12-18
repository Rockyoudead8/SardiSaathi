'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Room } from 'livekit-client';
import { Check, ChevronDown, Mic, MicOff, Pencil, Phone, PhoneOff, X } from 'lucide-react';
import { AREA_OPTIONS, useSession } from '@/lib/auth/session';
import { Dialogue, type Answer, type Draft, type Hint } from '@/lib/voice/dialogue';
import { Receipt, type ReceiptData } from './Submission';
import { human, Tag, time } from './Workspace';
import type { Language } from '@/lib/voice/speech';

type Phase =
  'connecting' | 'listening' | 'working' | 'speaking' | 'typing' | 'review' | 'complete' | 'error';
type Line = { role: 'You' | 'Saathi' | 'Seva'; text: string };
type AgentLine = Line & { role: 'Saathi' | 'Seva' };
const phaseText: Record<Phase, string> = {
  connecting: 'Connecting…',
  listening: 'Listening…',
  working: 'Checking…',
  speaking: 'Speaking…',
  typing: 'Ready for your reply',
  review: 'Review before confirming',
  complete: 'Confirmed by the service',
  error: 'Action not confirmed',
};

function DraftCard({
  draft,
  kind,
  busy,
  onChange,
}: {
  draft: Draft;
  kind: 'report' | 'donate' | 'task';
  busy: boolean;
  onChange: (draft: Draft) => Promise<void>;
}) {
  const [edit, setEdit] = useState(false);
  const [draftState, set] = useState(draft);
  if (kind === 'task') return null;
  return (
    <div className="agent-card stack">
      <div className="between">
        <b>Draft · not submitted</b>
        <button
          className="quiet"
          type="button"
          disabled={busy}
          aria-expanded={edit}
          onClick={() => {
            set(draft);
            setEdit(!edit);
          }}
        >
          <Pencil size={14} />
          Edit
        </button>
      </div>
      <dl className="agent-facts">
        <div>
          <dt>{kind === 'donate' ? 'Item' : 'Help needed'}</dt>
          <dd>{human(draft.item ?? draft.need?.join(', ') ?? 'Not provided')}</dd>
        </div>
        <div>
          <dt>{kind === 'donate' ? 'Quantity' : 'People affected'}</dt>
          <dd>{draft.count ?? 'Not provided'}</dd>
        </div>
        <div>
          <dt>Area or public landmark</dt>
          <dd>{draft.area || 'Not provided'}</dd>
        </div>
        {kind === 'donate' && (
          <>
            <div>
              <dt>Condition</dt>
              <dd>{human(draft.condition ?? '')}</dd>
            </div>
            <div>
              <dt>Collection</dt>
              <dd>{human(draft.handover ?? '')}</dd>
            </div>
          </>
        )}
      </dl>
      {edit && (
        <form
          className="agent-edit stack"
          onSubmit={(e) => {
            e.preventDefault();
            void onChange(draftState);
          }}
        >
          <label>
            Area or public landmark
            <input
              required
              minLength={2}
              maxLength={150}
              value={draftState.area ?? ''}
              onChange={(e) => set({ ...draftState, area: e.target.value })}
            />
          </label>
          <label>
            {kind === 'donate' ? 'Quantity' : 'People affected'}
            <input
              type="number"
              min={1}
              max={1000}
              value={draftState.count ?? ''}
              onChange={(e) => set({ ...draftState, count: Number(e.target.value) })}
            />
          </label>
          {kind === 'report' && (
            <label>
              Help needed
              <select
                required
                value={draftState.need?.[0] ?? ''}
                onChange={(e) =>
                  set({ ...draftState, need: [e.target.value as NonNullable<Draft['need']>[0]] })
                }
              >
                <option value="">Select one</option>
                {['BLANKET', 'FOOD', 'SHELTER', 'WARM_CLOTHING', 'OTHER'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          )}
          {kind === 'donate' && (
            <div className="line">
              <label>
                Condition
                <select
                  value={draftState.condition ?? ''}
                  onChange={(e) =>
                    set({ ...draftState, condition: e.target.value as Draft['condition'] })
                  }
                >
                  <option value="NEW">New</option>
                  <option value="CLEAN_USABLE">Clean usable</option>
                  <option value="GENTLY_USED">Gently used</option>
                </select>
              </label>
              <label>
                Collection
                <select
                  value={draftState.handover ?? ''}
                  onChange={(e) =>
                    set({ ...draftState, handover: e.target.value as Draft['handover'] })
                  }
                >
                  <option value="PICKUP">Pickup</option>
                  <option value="DROP_OFF">Drop off</option>
                </select>
              </label>
            </div>
          )}
          <button className="primary" disabled={busy}>
            Save edits and review again
          </button>
        </form>
      )}
    </div>
  );
}

export function ReliefCall({ volunteer }: { volunteer: boolean }) {
  const s = useSession();
  const page = usePathname();
  const [language, setLanguage] = useState<Language>('hinglish');
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'idle' | 'voice' | 'text'>('idle');
  const [phase, setPhase] = useState<Phase>('connecting');
  const [muted, setMuted] = useState(false);
  const [message, setMessage] = useState('');
  const [transcript, setTranscript] = useState('');
  const [lines, setLines] = useState<Line[]>([]);
  const [last, setLast] = useState<Answer>();
  const [receipt, setReceipt] = useState<ReceiptData>();
  const [busy, setBusy] = useState(false);
  const active = useRef<Dialogue | null>(null);
  const room = useRef<Room | null>(null);
  const preparing = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const audio = useRef<HTMLDivElement>(null);
  const serial = useRef(0);
  const activeRef = useRef(active.current);
  activeRef.current = active.current;
  const path = useRef(page);
  path.current = page;
  const agentName = volunteer ? 'Seva' : 'Saathi';
  const area = AREA_OPTIONS.find((x) => x.areaId === s.areaId)?.label;

  function disconnect() {
    serial.current++;
    clearTimeout(timer.current);
    const old = room.current;
    room.current = null;
    if (old) void old.disconnect();
    audio.current?.replaceChildren();
  }
  function closeSession() {
    disconnect();
    active.current?.close();
    active.current = null;
  }
  useEffect(
    () => () => {
      serial.current++;
      clearTimeout(timer.current);
      const r = room.current;
      room.current = null;
      if (r) void r.disconnect();
      audio.current?.replaceChildren();
      activeRef.current?.close();
    },
    [],
  );
  function end() {
    closeSession();
    setMode('idle');
    setMuted(false);
    setLast(undefined);
    setBusy(false);
    setLines([]);
    setTranscript('');
    setMessage('Session ended. Continue below with text or the manual form.');
  }
  function begin() {
    const d = new Dialogue(s, volunteer, language);
    active.current = d;
    setLines([{ role: agentName, text: d.greeting() }]);
    setLast(undefined);
    setReceipt(undefined);
    setMessage('');
    return d;
  }
  function appendUser(text: string) {
    setLines((prev) => {
      const user: Line = { role: 'You', text };
      return prev[prev.length - 1]?.role === 'You' && prev[prev.length - 1].text === text
        ? prev
        : [...prev, user].slice(-40);
    });
  }

  function respond(d: Dialogue, result: Answer, text?: string) {
    if (active.current !== d) return;
    setLast(result);
    setTranscript('');
    setBusy(false);
    const response: AgentLine = { role: agentName, text: result.say };
    if (text)
      setLines((prev) => {
        const hasUser =
          prev[prev.length - 1]?.role === 'You' && prev[prev.length - 1].text === text;
        return [...prev, ...(hasUser ? [] : [{ role: 'You' as const, text }]), response].slice(-40);
      });
    else setLines((prev) => [...prev, response].slice(-40));
    if (result.receipt) setReceipt(result.receipt);
    setPhase(
      result.failed
        ? 'error'
        : result.receipt
          ? 'complete'
          : result.pending
            ? 'review'
            : mode === 'text'
              ? 'typing'
              : 'listening',
    );
  }
  async function process(d: Dialogue, text: string, hint?: Hint) {
    if (preparing.current || text.length > 1000 || !text.trim()) return JSON.stringify({ say: '' });
    preparing.current = true;
    setBusy(true);
    setPhase('working');
    setMessage('');
    appendUser(text);
    try {
      const result = await d.turn(text.trim(), hint);
      respond(d, result, text.trim());
      return JSON.stringify({
        say: result.say,
        pending: !!result.pending,
        failed: !!result.failed,
        receipt: !!result.receipt,
      });
    } finally {
      preparing.current = false;
    }
  }
  async function action(run: () => Promise<Answer>) {
    if (!active.current || preparing.current) return;
    preparing.current = true;
    setBusy(true);
    setPhase('working');
    setMessage('');
    try {
      respond(active.current, await run());
    } finally {
      preparing.current = false;
    }
  }
  function toText() {
    if (preparing.current) return;
    disconnect();
    setMode('text');
    setPhase('typing');
    setMuted(false);
    if (!active.current) begin();
    setMessage('Continuing by text. Your current conversation is kept on this screen.');
  }
  async function connect() {
    disconnect();
    const generation = serial.current;
    const d = active.current ?? begin();
    setMode('voice');
    setPhase('connecting');
    setBusy(false);
    setMessage('');
    try {
      const res = await fetch('/api/voice-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(s.jwtToken ? { Authorization: 'Bearer ' + s.jwtToken } : {}),
        },
        body: JSON.stringify({
          mode: volunteer ? 'volunteer' : 'citizen',
          language,
          areaId: s.areaId,
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        const detail = typeof body.error === 'string' ? ` ${body.error}` : '';
        throw Error(`Voice is unavailable.${detail} Use text instead.`);
      }
      const ticket = await res.json();
      const { Room, RoomEvent, Track } = await import('livekit-client');
      if (serial.current !== generation) return;
      const r = new Room();
      room.current = r;
      const isCurrent = () => room.current === r;
      function verify(caller: string) {
        if (!isCurrent() || !r.remoteParticipants.get(caller)?.isAgent)
          throw Error('An authenticated agent is required.');
      }
      r.localParticipant.registerRpcMethod('sardi.read', async (data) => {
        verify(data.callerIdentity);
        const body = JSON.parse(data.payload);
        return JSON.stringify(await d.read(body.capability, body.required_beds));
      });
      r.localParticipant.registerRpcMethod('sardi.reply', async (data) => {
        verify(data.callerIdentity);
        const body = JSON.parse(data.payload);
        if (typeof body.say !== 'string' || typeof body.utterance !== 'string' || body.say.length > 600 || body.utterance.length > 1000)
          throw new Error('Invalid spoken response');
        if (active.current === d) {
          d.annotateReply(body.utterance, body.say);
          const response: AgentLine = { role: agentName, text: body.say };
          setLines((prev) => prev.at(-1)?.role === agentName
            ? [...prev.slice(0, -1), response]
            : [...prev, response]);
        }
        return '{}';
      });
      r.localParticipant.registerRpcMethod('sardi.context', async (data) => {
        verify(data.callerIdentity);
        const { utterance } = JSON.parse(data.payload);
        return JSON.stringify(
          d.context(
            path.current,
            typeof utterance === 'string'
              ? { user: utterance.slice(0, 1000), agent: last?.say.slice(0, 400) ?? '' }
              : undefined,
          ),
        );
      });
      r.localParticipant.registerRpcMethod('sardi.turn', async (data) => {
        verify(data.callerIdentity);
        const body = JSON.parse(data.payload);
        if (typeof body.text !== 'string' || body.text.length > 1000)
          throw Error('Invalid utterance');
        return process(d, body.text.trim(), body.hint);
      });
      r.on(RoomEvent.TrackSubscribed, (track, _publication, participant) => {
        if (isCurrent() && participant.isAgent && track.kind === Track.Kind.Audio) {
          audio.current?.append(track.attach());
          clearTimeout(timer.current);
          setPhase('listening');
          setMessage('');
        }
      });
      r.on(RoomEvent.TrackUnsubscribed, (track) => track.detach().forEach((el) => el.remove()));
      r.on(RoomEvent.ParticipantAttributesChanged, (changed, participant) => {
        const value = changed['lk.agent.state'];
        if (
          isCurrent() &&
          participant.isAgent &&
          ['listening', 'thinking', 'speaking'].includes(value)
        ) {
          setPhase(value === 'thinking' ? 'working' : (value as 'listening' | 'speaking'));
        }
      });
      r.on(RoomEvent.TranscriptionReceived, (segments, participant) => {
        if (isCurrent() && participant && !participant.isAgent) {
          const text = segments
            .map((x) => x.text)
            .join(' ')
            .trim();
          setTranscript(text.slice(0, 1000));
        }
      });
      r.on(RoomEvent.Disconnected, () => {
        if (isCurrent()) {
          disconnect();
          setMode('text');
          setPhase('typing');
          setMuted(false);
          setMessage(
            'Voice disconnected. Your current draft is preserved; continue by text or check the manual form before retrying an action.',
          );
        }
      });
      await r.connect(ticket.url, ticket.token);
      if (!isCurrent()) {
        await r.disconnect();
        return;
      }
      timer.current = setTimeout(() => {
        if (isCurrent()) {
          disconnect();
          setMode('text');
          setPhase('typing');
          setMessage(
            'The voice service did not respond. Your current draft is available in the text conversation.',
          );
        }
      }, 30000);
      await r.startAudio();
      if (!isCurrent()) return;
      await r.localParticipant.setMicrophoneEnabled(true);
    } catch {
      if (serial.current !== generation) return;
      disconnect();
      setMode('text');
      setPhase('typing');
      setMessage(
        'Voice or microphone permission is unavailable. You can continue this conversation by text.',
      );
    }
  }
  async function toggleMute() {
    const r = room.current;
    if (!r) return;
    try {
      await r.localParticipant.setMicrophoneEnabled(muted);
      if (room.current === r) setMuted(!muted);
    } catch {
      toText();
      setMessage('Microphone unavailable. Continue by text.');
    }
  }
  const activeSession = mode !== 'idle';

  return (
    <section
      className="panel stack agent-shell"
      aria-label={`${volunteer ? 'Volunteer' : 'Citizen'} conversational assistant`}
    >
      <div className="between agent-header">
        <div className={`agent-avatar ${phase}`}>
          <Mic size={23} aria-hidden />
        </div>
        <div className="agent-title">
          <small>YOUR {volunteer ? 'VOLUNTEER' : 'CITIZEN'} ASSISTANT</small>
          <h2>{agentName}</h2>
          <p>
            {volunteer
              ? 'Your hands-free relief partner.'
              : 'Someone to help you take the next step.'}
          </p>
        </div>
        <button className="quiet agent-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <ChevronDown size={18} /> : <Phone size={18} />}
          {open ? 'Close panel' : `Talk to ${agentName}`}
        </button>
      </div>
      <div ref={audio} hidden />
      {open && (
        <div className="stack agent-body">
          <div className="agent-meta">
            <span>
              {volunteer ? 'Tasks · progress · field support' : 'Reports · shelters · donations'}
            </span>
            <span>English · हिन्दी · Hinglish</span>
          </div>
          <div className="agent-note">
            <span>Speak naturally. {agentName} remembers what you share in this conversation.</span>
            <span>
              Audio is processed by Gnani. Please keep private names, phone numbers and tracking
              tokens out of the call.
            </span>
          </div>
          {!activeSession ? (
            <div className="agent-start stack">
              <label>
                Conversation language
                <select value={language} onChange={(e) => setLanguage(e.target.value as Language)}>
                  <option value="hinglish">Hinglish</option>
                  <option value="en">English</option>
                  <option value="hi">हिन्दी</option>
                </select>
              </label>
              <div className="agent-actions">
                <button className="primary" onClick={connect}>
                  <Phone size={17} />
                  Start voice call
                </button>
                <button
                  className="quiet"
                  onClick={() => {
                    begin();
                    setMode('text');
                    setPhase('typing');
                  }}
                >
                  Use text instead
                </button>
              </div>
              <small>
                {area ? `Using your selected area: ${area}` : 'Select an area in the header first.'}{' '}
                Location and task data come from the relief service.
              </small>
            </div>
          ) : (
            <>
              <div className={`agent-orb ${muted ? 'muted' : ''} ${phase}`}>
                {muted ? <MicOff size={29} aria-hidden /> : <Mic size={29} aria-hidden />}
                <div>
                  <b>
                    {mode === 'text' && ['listening', 'speaking', 'connecting'].includes(phase)
                      ? 'Ready for your reply'
                      : phaseText[phase]}
                  </b>
                  <small>
                    {mode === 'voice'
                      ? muted
                        ? 'Microphone muted'
                        : 'Voice call active · speak to interrupt'
                      : 'Text conversation · same conversation context'}
                  </small>
                </div>
                {phase === 'working' && (
                  <span className="agent-checking">Checking with the relief service</span>
                )}
              </div>
              {transcript && <p className="agent-partial">You’re saying: “{transcript}”</p>}
              {lines.length > 0 && (
                <div
                  className="agent-transcript"
                  role="log"
                  aria-label="Conversation transcript"
                  aria-live="polite"
                >
                  <p>
                    <b>{agentName}</b>
                    {lines[0].text}
                  </p>
                  {lines.slice(1).map((line, i) => (
                    <p key={i} className={line.role === 'You' ? 'agent-user' : ''}>
                      <b>{line.role}</b>
                      {line.text}
                    </p>
                  ))}
                </div>
              )}
              {last?.danger && (
                <a className="notice danger" href="tel:112">
                  Immediate danger? Call 112 now.
                </a>
              )}
              {last?.pending && last.review && (
                <div className="agent-card agent-review stack">
                  <Tag value="NEEDS YOUR CONFIRMATION" />
                  <h3>{last.reviewKind === 'task' ? 'Ready to proceed?' : 'Is this correct?'}</h3>
                  <p>{last.review}</p>
                  {last.draft && last.reviewKind && (
                    <DraftCard
                      draft={last.draft}
                      kind={last.reviewKind}
                      busy={busy}
                      onChange={(draft) => action(() => active.current!.editDraft(draft))}
                    />
                  )}
                  <div className="agent-actions">
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() => action(() => active.current!.confirm())}
                    >
                      <Check size={17} />
                      Confirm
                    </button>
                    <button
                      className="quiet"
                      disabled={busy}
                      onClick={() => action(() => active.current!.cancel())}
                    >
                      <X size={17} />
                      Cancel
                    </button>
                  </div>
                </div>
              )}
              {last?.failed && (
                <p className="notice" role="alert">
                  The service has not confirmed this action. Check the linked screen or the manual
                  form before trying again.
                </p>
              )}
              {last?.tasks?.length ? (
                <div className="agent-tasks">
                  {last.tasks.slice(0, 3).map((task, i) => (
                    <div className="agent-card stack" key={task.taskId}>
                      <div className="between">
                        <b>{task.title}</b>
                        <Tag value={task.status} />
                      </div>
                      <small>
                        {AREA_OPTIONS.find((x) => x.areaId === task.areaId)?.label ?? task.areaId} ·{' '}
                        {human(task.priorityLevel)} priority · Updated {time(task.updatedAt)}
                      </small>
                      <p>
                        {task.instructions.length > 180
                          ? task.instructions.slice(0, 180) + '…'
                          : task.instructions}
                      </p>
                      {task.status === 'AVAILABLE' && !active.current?.context().pending && (
                        <button
                          className="quiet"
                          disabled={busy}
                          onClick={() => {
                            if (active.current) void process(active.current, `task ${i + 1}`);
                          }}
                        >
                          View task {i + 1}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : null}
              {last?.shelters?.map((shelter) => (
                <div className="agent-card stack" key={shelter.shelterId}>
                  <div className="between">
                    <b>{shelter.name}</b>
                    <Tag value={shelter.operatingStatus} />
                  </div>
                  <small>Verified shelter · Updated {time(shelter.updatedAt)}</small>
                  <p>{shelter.approximateAddress}</p>
                  <b>
                    {shelter.availableBeds} {shelter.availableBeds === 1 ? 'bed' : 'beds'} listed as
                    available
                  </b>
                  <small>Not a reservation. Confirm arrangements before travelling.</small>
                </div>
              ))}
              {last?.status && (
                <div className="agent-card stack">
                  <div className="between">
                    <b>{last.status.kind} status</b>
                    <Tag value={last.status.status} />
                  </div>
                  <small>
                    {last.status.reference}
                    {last.status.updatedAt ? ` · Updated ${time(last.status.updatedAt)}` : ''}
                  </small>
                  <p>Open tracking to see the latest safely returned details.</p>
                </div>
              )}
              {last?.link && (
                <Link className="link" href={last.link}>
                  Open the related screen →
                </Link>
              )}
              {last?.evidence && (
                <Link
                  className="primary"
                  href={`/volunteer/assignments?task=${encodeURIComponent(last.evidence)}`}
                >
                  Attach completion evidence
                </Link>
              )}
              <div className="agent-actions agent-controls">
                {mode === 'voice' && (
                  <button
                    className="quiet"
                    disabled={phase === 'connecting' || busy}
                    onClick={toggleMute}
                  >
                    {muted ? <MicOff size={16} /> : <Mic size={16} />}
                    {muted ? 'Unmute' : 'Mute'}
                  </button>
                )}
                {mode === 'voice' && (
                  <button className="quiet" disabled={busy} onClick={toText}>
                    <Pencil size={16} />
                    Switch to text
                  </button>
                )}
                {mode === 'text' && (
                  <button className="quiet" disabled={busy} onClick={connect}>
                    <Phone size={16} />
                    Continue with voice
                  </button>
                )}
                <button className="quiet" disabled={busy} onClick={end}>
                  <PhoneOff size={16} />
                  End session
                </button>
              </div>
              <form
                className="agent-input"
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  const text = String(new FormData(form).get('message') || '').trim();
                  if (text && active.current && !busy) {
                    setTranscript('');
                    void process(active.current, text);
                    form.reset();
                  }
                }}
              >
                <input
                  required
                  name="message"
                  aria-label="Conversation message"
                  maxLength={1000}
                  placeholder={busy ? 'Checking your request…' : 'Type your message…'}
                  disabled={busy}
                />
                <button className="primary" aria-label="Send reply" disabled={busy}>
                  Send reply
                </button>
              </form>
            </>
          )}
          {message && (
            <p className="agent-notice" role="status">
              {message}
            </p>
          )}
          {receipt && (
            <Receipt
              result={receipt}
              reset={() => {
                setReceipt(undefined);
                setLast(undefined);
              }}
            />
          )}
        </div>
      )}
    </section>
  );
}
