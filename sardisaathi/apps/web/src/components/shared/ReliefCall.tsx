'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Room } from 'livekit-client';
import { ArrowUp, AudioLines, Check, ChevronDown, Copy, MessageCircle, Mic, MicOff, Pencil, Phone, PhoneOff, Volume2, X } from 'lucide-react';
import { AREA_OPTIONS, useSession } from '@/lib/auth/session';
import { Dialogue, parseHint, requestedLanguage, type Answer, type Draft, type Hint } from '@/lib/voice/dialogue';
import { dutyCommand } from '@/lib/voice/operations';
import { isCompound } from '@/lib/voice/planner';
import { voiceEvent } from '@/lib/voice/diagnostics';
import { Receipt, type ReceiptData } from './Submission';
import { human, Tag, time } from './Workspace';
import { upload, type Language } from '@/lib/voice/speech';
import { ChatAttachments, PhotoChip } from './ChatAttachments';
import { captionStream } from '@/lib/voice/transcript';
import { conversationIntent } from '@/lib/voice/conversation';

type Phase =
  'connecting' | 'listening' | 'working' | 'tool' | 'thinking' | 'speaking' | 'typing' | 'review' | 'complete' | 'lookup-error' | 'error';
type Line = { role: 'You' | 'Saathi' | 'Seva'; text: string };
type AgentLine = Line & { role: 'Saathi' | 'Seva' };
const phaseText: Record<Phase, string> = {
  connecting: 'Connecting…',
  listening: 'Listening…',
  working: 'Checking…',
  tool: 'Looking up relief information…',
  thinking: 'Understanding your request…',
  speaking: 'Speaking…',
  typing: 'Ready for your reply',
  review: 'Review before confirming',
  complete: 'Confirmed by the service',
  'lookup-error': 'Information unavailable',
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
  const [soundBlocked, setSoundBlocked] = useState(false);
  const [message, setMessage] = useState('');
  const [transcript, setTranscript] = useState('');
  const [partial, setPartial] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const [photo, setPhoto] = useState<File>();
  const [editingId, setEditingId] = useState<string>();
  const [lines, setLines] = useState<Line[]>([]);
  const [last, setLast] = useState<Answer>();
  const [receipt, setReceipt] = useState<ReceiptData>();
  const [busy, setBusy] = useState(false);
  const active = useRef<Dialogue | null>(null);
  const room = useRef<Room | null>(null);
  const preparing = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const audio = useRef<HTMLDivElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const resultAnchor = useRef<HTMLDivElement>(null);
  const serial = useRef(0);
  const activeRef = useRef(active.current);
  activeRef.current = active.current;
  const path = useRef(page);
  path.current = page;
  const agentName = volunteer ? 'Seva' : 'Saathi';
  const area = AREA_OPTIONS.find((x) => x.areaId === s.areaId)?.label;
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [lines]);
  useEffect(() => {
    if (!last?.pending && !last?.failed && !receipt) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    resultAnchor.current?.scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });
  }, [last, receipt]);

  function disconnect() {
    serial.current++;
    clearTimeout(timer.current);
    const old = room.current;
    room.current = null;
    if (old) void old.disconnect();
    audio.current?.replaceChildren();
    setSoundBlocked(false);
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
      activeRef.current?.detach();
    },
    [],
  );
  function end() {
    closeSession();
    setMode('idle');
    setMuted(false);
    setLast(undefined);
    setReceipt(undefined);
    setBusy(false);
    setLines([]);
    setTranscript('');
    setMessage('Session ended. Continue below with text or the manual form.');
    setEditingId(undefined);
    setPhoto(undefined);
  }
  function begin() {
    let storage: Storage | undefined;
    try { storage = window.sessionStorage; } catch { /* Private browser mode. */ }
    const d = new Dialogue(s, volunteer, language, storage, () => {
      if (active.current === d) {
        end();
        setMessage('Your inactive conversation expired and the draft was cleared.');
      }
    });
    const state = d.context();
    active.current = d;
    activeRef.current = d;
    setLanguage(state.language);
    setLines([{ role: agentName, text: d.greeting() }, ...state.recent.flatMap(({user, agent}): Line[] =>
      [{ role: 'You', text: user }, { role: agentName, text: agent }])]);
    setLast(undefined);
    setReceipt(undefined);
    setMessage(state.uncertain ? 'Previous action not confirmed. Check its status before retrying.' :
      state.resumeReview ? `Draft restored: ${state.resumeReview}. Review again before confirming.` :
      state.recent.length ? 'Resumed your conversation in this tab.' : '');
    return d;
  }
  function respond(d: Dialogue, result: Answer, text?: string) {
    if (active.current !== d) return;
    voiceEvent(d.context().turnId, 'ui', result.failed ? 'show_error' : 'show_response');
    if (result.languageChange) setLanguage(result.languageChange);
    setLast(previous => result.conversational ? {
      ...result, shelters: previous?.shelters, tasks: previous?.tasks, status: previous?.status,
    } : result);
    setEditingId(undefined);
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
    if (result.receipt) {
      setReceipt(result.receipt);
      setPhoto(undefined);
    }
    setPhase(
      result.failed
        ? result.writeFailed ? 'error' : 'lookup-error'
        : result.completed || result.receipt
          ? 'complete'
          : result.pending
            ? 'review'
            : mode === 'text'
              ? 'typing'
              : 'listening',
    );
  }
  async function process(d: Dialogue, text: string, hint?: Hint, turnId?: string, version?: number) {
    if (preparing.current || text.length > 1000 || !text.trim()) return JSON.stringify({ say: '' });
    preparing.current = true;
    setBusy(true);
    setPhase('working');
    setMessage('');
    try {
      const result = await d.turn(text.trim(), hint, turnId, version, turnId ? 'voice' : 'text');
      if (!result.say || active.current !== d) return JSON.stringify({ say: '', authoritative: true });
      respond(d, result, text.trim());
      const state = d.context();
      const kind = state.lastPlan[0]?.kind;
      return JSON.stringify({
        outcome: result.failed ? 'failed' : result.pending ? 'review' : state.recoveredRead ? 'recovered_read' :
          kind === 'read' || kind === 'clarify' || kind === 'answer' ? kind : 'handled',
        say: result.say,
        pending: !!result.pending,
        failed: !!result.failed,
        receipt: !!result.receipt,
        version: state.version,
        turnId: state.turnId,
        language: state.language,
        authoritative: !!(result.conversational || result.languageChange || result.workflowQuestion || result.link || result.tasks || result.shelters || result.danger || result.audioHelp ||
          result.evidence || result.completed || result.failed || hint?.intent === 'outside' ||
          (turnId && d.context().turnId !== turnId)),
      });
    } finally {
      preparing.current = false;
      if (active.current === d) setBusy(false);
    }
  }
  async function action(run: () => Promise<Answer>) {
    const d = active.current;
    if (!d || preparing.current) return;
    preparing.current = true;
    setBusy(true);
    setPhase('working');
    setMessage('');
    try {
      respond(d, await run());
    } catch (err) {
      if (active.current === d) {
        setMessage(err instanceof Error ? err.message : 'Could not complete that action. Check the draft and try again.');
        setPhase(last?.pending ? 'review' : 'typing');
        setBusy(false);
      }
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
          language: d.context().language,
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
      const receiveCaption = captionStream();
      let receivedAudio = false;
      room.current = r;
      const isCurrent = () => room.current === r;
      function verify(caller: string) {
        if (!isCurrent() || !r.remoteParticipants.get(caller)?.isAgent)
          throw Error('An authenticated agent is required.');
      }
      r.localParticipant.registerRpcMethod('sardi.read', async (data) => {
        verify(data.callerIdentity);
        const body = JSON.parse(data.payload);
        const state = d.context();
        const bound = body.sessionId !== undefined;
        if (bound && (body.sessionId !== state.sessionId || body.turnId !== state.turnId || body.version !== state.version))
          throw Error('This turn is no longer current.');
        setPhase('tool');
        try {
          return JSON.stringify(await d.read(body.capability, body.required_beds, body.kind, body.reference, bound));
        } finally {
          if (isCurrent() && d.context().version === state.version) setPhase(current => current === 'tool' ? 'thinking' : current);
        }
      });
      r.localParticipant.registerRpcMethod('sardi.reply', async (data) => {
        verify(data.callerIdentity);
        const body = JSON.parse(data.payload);
        if (typeof body.say !== 'string' || typeof body.turnId !== 'string' || body.say.length > 600 ||
            !Number.isInteger(body.version))
          throw new Error('Invalid spoken response');
        const accepted = active.current === d && d.annotateReply(body.turnId, body.say, body.version);
        if (accepted) {
          const response: AgentLine = { role: agentName, text: body.say };
          setLines((prev) => prev.at(-1)?.role === agentName
            ? [...prev.slice(0, -1), response]
            : [...prev, response]);
        }
        return JSON.stringify({ accepted });
      });
      r.localParticipant.registerRpcMethod('sardi.context', async (data) => {
        verify(data.callerIdentity);
        const request = JSON.parse(data.payload);
        if (request.opening === true)
          return JSON.stringify({ say: d.opening().slice(0, 600) });
        const context = d.context(path.current);
        // LiveKit RPC has a 15 KiB payload limit. Bound by bytes for Devanagari too.
        const utterance = typeof request.utterance === 'string' ? request.utterance.slice(0, 1000) : '';
        const snapshot = { ...context, protocol: 2, requestedLanguage: requestedLanguage(utterance),
          conversationIntent: isCompound(utterance) ? undefined :
            conversationIntent(utterance) ??
            (volunteer && dutyCommand(utterance) !== undefined ? 'duty' : undefined) };
        const size = () => new TextEncoder().encode(JSON.stringify(snapshot)).length;
        while (snapshot.recent.length > 1 && size() > 14500) snapshot.recent.shift();
        if (size() > 14500) snapshot.recent = [];
        if (size() > 14500) throw Error('Conversation context exceeds RPC limit');
        return JSON.stringify(snapshot);
      });
      r.localParticipant.registerRpcMethod('sardi.turn', async (data) => {
        verify(data.callerIdentity);
        const body = JSON.parse(data.payload);
        if (body.protocol !== 2) {
          const say = 'Voice worker update required. Restart the worker or use text.';
          setMessage(say);
          return JSON.stringify({say, authoritative:true, failed:true, outcome:'failed'});
        }
        if (typeof body.text !== 'string' || body.text.length > 1000 ||
            typeof body.turnId !== 'string' || !/^[\w-]{1,128}$/.test(body.turnId) ||
            body.sessionId !== d.context().sessionId || !Number.isInteger(body.version))
          throw Error('Invalid utterance');
        return process(d, body.text.trim(), parseHint(body.hint), body.turnId, body.version);
      });
      r.on(RoomEvent.TrackSubscribed, (track, _publication, participant) => {
        if (isCurrent() && participant.isAgent && track.kind === Track.Kind.Audio) {
          receivedAudio = true;
          audio.current?.append(track.attach());
          void enableSound(false);
          clearTimeout(timer.current);
          const state = participant.attributes['lk.agent.state'];
          if (state === 'speaking' || state === 'listening' || state === 'thinking') setPhase(state);
          setMessage('');
        }
      });
      r.on(RoomEvent.AudioPlaybackStatusChanged, () => {
        if (isCurrent()) {
          const blocked = !r.canPlaybackAudio;
          voiceEvent(d.context().turnId, 'playback', blocked ? 'blocked' : 'enabled');
          setSoundBlocked(blocked);
          if (blocked) setMessage('The browser is blocking audio. Choose Enable sound or continue by text.');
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
          setPhase(current => ['review', 'complete', 'error', 'lookup-error', 'tool'].includes(current)
            ? current : value as 'thinking' | 'listening' | 'speaking');
        }
      });
      r.on(RoomEvent.TranscriptionReceived, (segments, participant) => {
        if (isCurrent() && participant?.identity === r.localParticipant.identity) {
          const segment = segments.at(-1);
          if (!segment) return;
          const event = receiveCaption(d.context().sessionId, segment);
          if (!event) return;
          setPartial(event.kind === 'partial');
          setTranscript(event.text);
        }
      });
      r.on(RoomEvent.ParticipantDisconnected, participant => {
        if (isCurrent() && participant.isAgent) {
          disconnect();
          setMode('text');
          setPhase('typing');
          setMessage('The voice worker disconnected. Continue your draft by text.');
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
        if (isCurrent() && !receivedAudio) {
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
    } catch (err) {
      if (serial.current !== generation) return;
      disconnect();
      setMode('text');
      setPhase('typing');
      setMessage(
        err instanceof Error && err.message.startsWith('Voice is unavailable.') ? err.message :
          'Voice or microphone permission is unavailable. You can continue this conversation by text.',
      );
    }
  }
  async function enableSound(announce = true) {
    const r = room.current;
    if (!r) return;
    try {
      await r.startAudio();
      const elements = audio.current?.querySelectorAll('audio') ?? [];
      await Promise.all([...elements].map(element => element.paused ? element.play().then(() => undefined) : Promise.resolve()));
      if (room.current !== r) return;
      setSoundBlocked(!r.canPlaybackAudio);
      if (announce) {
        setMessage(!r.canPlaybackAudio
          ? 'Your browser is still blocking audio. Check its site sound permission or continue by text.'
          : 'Browser audio is enabled. If you still cannot hear the reply, check your device output and volume.');
      }
    } catch {
      if (room.current !== r) return;
      setSoundBlocked(true);
      if (announce) setMessage('Audio playback could not start. Allow sound in browser settings, or continue this conversation by text.');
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
  const suggestions = volunteer ? ['Show my assignments', 'Am I on duty?'] : ['Find nearby shelters', 'How can I donate supplies?'];
  function prepareMessage(text: string) {
    const field = input.current;
    if (!field) return;
    const combined = [field.value.trim(), text].filter(Boolean).join('\n');
    if (combined.length > 1000) {
      setMessage('This would exceed 1,000 characters. Shorten your message or file first.');
      return;
    }
    field.value = combined;
    field.focus();
  }

  return (
    <section
      className="panel stack agent-shell"
      aria-label={`${volunteer ? 'Volunteer' : 'Citizen'} conversational assistant`}
    >
      <div className="between agent-header">
        <div className={`agent-avatar ${phase}`}>
          <AudioLines size={28} aria-hidden />
        </div>
        <div className="agent-title">
          <small>RAAHAT VOICE · {volunteer ? 'FIELD ASSISTANT' : 'CITIZEN ASSISTANT'}</small>
          <h2>{agentName}</h2>
          <p>
            {volunteer
              ? 'Your hands-free relief partner.'
              : 'बोलकर मदद लें · Speak or type in Hindi, Hinglish, or English.'}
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
          <details className="agent-note">
            <summary>About this conversation</summary>
            <p>
              Audio is processed by Gnani. Please keep private names, phone numbers and tracking
              tokens out of the call.
            </p>
            <small>{s.apiMode === 'mock' ? 'Local workspace · simulated relief service. ' : ''}
              {s.isAuthenticated ? 'Drafts resume in this tab for 15 minutes. End session to clear.' :
                'Guest conversations stay on this screen only.'}</small>
          </details>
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
                  <Mic size={17} />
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
                  <MessageCircle size={17} />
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
                {mode === 'text' ? <MessageCircle size={29} aria-hidden /> : muted ? <MicOff size={29} aria-hidden /> : <Mic size={29} aria-hidden />}
                <div>
                  <b>
                    {mode === 'text' && ['listening', 'speaking', 'connecting'].includes(phase)
                      ? 'Ready for your reply'
                        : muted && phase === 'listening' ? 'Microphone muted'
                          : partial && transcript ? 'Transcribing…'
                            : phase === 'lookup-error' && last?.interpretationFailure ? 'Voice answer unavailable' : phaseText[phase]}
                  </b>
                  <small>
                    {mode === 'voice'
                      ? muted
                        ? 'Microphone muted'
                         : phase === 'connecting' ? 'Waiting for the voice service' : 'Voice conversation'
                      : 'Text chat · your draft stays with you'}
                  </small>
                </div>
              </div>
               {transcript && <p className="agent-partial" role="status"><strong>{partial ? 'Live caption' : 'You said'}</strong> {transcript}</p>}
              {lines.length > 0 && (
                <div
                  className="agent-transcript"
                  ref={log}
                  role="log"
                  aria-label="Conversation transcript"
                  aria-live="polite"
                >
                   {lines.map((line, i) => (
                    <p key={i} className={line.role === 'You' ? 'agent-user' : ''}>
                      <b>{line.role}</b>
                      {line.text}
                      {line.role !== 'You' && i === lines.length - 1 && (
                        <button type="button" className="chat-copy" aria-label="Copy latest reply"
                          title="Copy latest reply" onClick={async () => {
                            try { await navigator.clipboard.writeText(line.text); setMessage('Reply copied.'); }
                            catch { setMessage('Select the reply text to copy it.'); }
                          }}><Copy size={14} aria-hidden="true" /> Copy</button>
                      )}
                    </p>
                  ))}
                </div>
              )}
              <div ref={resultAnchor} aria-hidden />
              {last?.danger && (
                <a className="notice danger" href="tel:112">
                  Immediate danger? Call 112 now.
                </a>
              )}
              {active.current?.context().resumeReview && (
                <button className="quiet" disabled={busy} onClick={() => action(() => volunteer
                  ? active.current!.turn('Review restored task') : active.current!.editDraft({}))}>
                  Review restored draft
                </button>
              )}
              {!last?.pending && !last?.completed && !last?.failed && active.current?.context().workflow === 'report' &&
                active.current.draft().area && (
                <div className="agent-card">
                  <b>Report in progress</b>
                  <p>{active.current.draft().need?.map(human).join(', ')} · {active.current.draft().area}</p>
                </div>
              )}
              {last?.pending && last.review && (
                <div className="agent-card agent-review stack">
                  <Tag value="NEEDS YOUR CONFIRMATION" />
                  <h3>{last.reviewKind === 'task' ? 'Ready to proceed?' : 'Is this correct?'}</h3>
                  <p>{last.review}</p>
                  {last.draft && last.reviewKind && (
                    <DraftCard
                      key={active.current?.context().version}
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
                      onClick={() => action(() => photo && (last.reviewKind === 'report' || last.reviewKind === 'donate')
                        ? active.current!.confirmWithPhoto(() => upload(s, photo, last.reviewKind === 'report' ? 'REPORT_PHOTO' : 'DONATION_PHOTO'))
                        : active.current!.confirm())}
                    >
                      <Check size={17} />
                      {photo && !volunteer ? 'Confirm with photo' : 'Confirm'}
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
                <div className={`notice ${last.writeFailed ? 'danger' : ''}`} role="alert">
                  <b>{last.writeFailed ? 'Action not confirmed'
                    : last.interpretationFailure ? 'Voice answer unavailable' : 'Information unavailable'}</b>
                  <p>{last.writeFailed
                    ? 'Check the record before retrying. Do not send it again blindly.'
                    : last.interpretationFailure ? last.say
                    : 'Nothing was submitted. Your draft is still here; try the question again.'}</p>
                  {!last.writeFailed && !volunteer && ['report', 'donate'].includes(active.current?.context().workflow || '') && (
                    <button className="quiet" type="button" disabled={busy}
                      onClick={() => action(() => active.current!.editDraft({}))}>
                      Review my draft
                    </button>
                  )}
                </div>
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
                       {last.tasks!.length > 1 && task.status === 'AVAILABLE' && !active.current?.context().pending && (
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
                {active.current?.editableTurn && (
                  <button className="quiet" disabled={busy} onClick={() => {
                    if (mode === 'voice') toText();
                    const previous = lines.findLast(l => l.role === 'You');
                    if (input.current && previous) {
                      setEditingId(active.current?.editableTurn);
                      input.current.value = previous.text;
                      input.current.focus();
                      input.current.select();
                    }
                  }}>Correct what I said</button>
                )}
                {mode === 'voice' && (soundBlocked || last?.audioHelp) && (
                  <button className={soundBlocked ? 'primary' : 'quiet'} disabled={phase === 'connecting'} onClick={() => void enableSound()}>
                    <Volume2 size={16} />
                    Enable sound
                  </button>
                )}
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
                    const d = active.current;
                    if (editingId) void action(() => d.correct(editingId, text).then(result => {
                      setLines(prev => [...prev, { role: 'You' as const, text: `Correction: ${text}` }]);
                      return result;
                    }));
                    else void process(d, text);
                    form.reset();
                  }
                }}
              >
                {photo && <div className="chat-photo-row">
                  <PhotoChip file={photo} disabled={busy} onRemove={() => setPhoto(undefined)} />
                  <small>Choose “Confirm with photo” on a report or donation to send it privately. The assistant does not analyse images.</small>
                </div>}
                <label className="chat-composer-label" htmlFor={`chat-${agentName}`}>Message {agentName}</label>
                <textarea
                  ref={input}
                  id={`chat-${agentName}`}
                  rows={2}
                  required
                  name="message"
                  aria-label="Conversation message"
                  maxLength={1000}
                  placeholder={busy ? 'Checking your request…' : `Ask ${agentName} a question…`}
                  disabled={busy}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      e.currentTarget.form?.requestSubmit();
                    }
                  }}
                />
                <div className="chat-toolbar">
                  <ChatAttachments disabled={busy} onText={prepareMessage} onNotice={setMessage}
                    onPhoto={volunteer ? undefined : (file) => { setPhoto(file); setMessage(''); }} />
                  <button className="primary" disabled={busy}>
                   <ArrowUp size={17} aria-hidden="true" />
                   {editingId ? 'Apply correction' : 'Send reply'}
                  </button>
                </div>
              </form>
              {lines.length === 1 && <div className="chat-suggestions" aria-label="Suggested questions">
                {suggestions.map(text => <button key={text} className="quiet" disabled={busy} type="button"
                  onClick={() => prepareMessage(text)}>{text}</button>)}
              </div>}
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
