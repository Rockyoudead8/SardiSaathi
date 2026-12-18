'use client';
import { useEffect, useRef, useState } from 'react';
import { Mic, Square, Volume2 } from 'lucide-react';
import { useSession } from '@/lib/auth/session';
import { locale, speak, transcribe, type Language } from '@/lib/voice/speech';

interface Recognition {
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: (e: { results: { transcript: string }[][] }) => void;
  onerror: () => void;
  onend: () => void;
}
export function Voice({
  prompt,
  onText,
  initial = 'en',
}: {
  prompt: Record<Language, string>;
  onText: (text: string, language: Language, key?: string) => void;
  initial?: Language;
}) {
  const s = useSession();
  const [lang, setLang] = useState(initial),
    [state, set] = useState(''),
    [error, fail] = useState(''),
    [clip, preview] = useState('');
  const cancel = useRef<AbortController | null>(null),
    stop = useRef<() => void>(() => {});
  useEffect(() => () => cancel.current?.abort(), []);
  useEffect(
    () => () => {
      if (clip) URL.revokeObjectURL(clip);
    },
    [clip],
  );
  function begin() {
    cancel.current?.abort();
    cancel.current = new AbortController();
    fail('');
    return cancel.current.signal;
  }
  async function record(previewOnly = false) {
    const signal = begin();
    set('Starting microphone…');
    preview('');
    const fallback = () => {
      if (!signal.aborted) {
        set('');
        fail('Speech unavailable. Type your response below.');
      }
    };
    try {
      const browser = window as typeof window & {
        SpeechRecognition?: new () => Recognition;
        webkitSpeechRecognition?: new () => Recognition;
      };
      const Recognizer = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
      if (s.isDemoAuthMode && Recognizer && !previewOnly) {
        const rec = new Recognizer();
        rec.lang = locale(lang);
        rec.onresult = (e) => {
          if (!signal.aborted) onText(e.results[0][0].transcript, lang);
        };
        rec.onerror = fallback;
        rec.onend = () => {
          if (!signal.aborted) set('');
        };
        stop.current = () => rec.stop();
        signal.addEventListener('abort', () => rec.abort(), { once: true });
        rec.start();
      } else {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const release = () => stream.getTracks().forEach((t) => t.stop());
        if (signal.aborted) {
          release();
          return;
        }
        signal.addEventListener('abort', release, { once: true });
        let recorder: MediaRecorder;
        try {
          const mimeType = ['audio/webm', 'audio/mp4'].find((t) =>
            MediaRecorder.isTypeSupported(t),
          );
          if (!mimeType) throw Error();
          recorder = new MediaRecorder(stream, { mimeType });
          const parts: Blob[] = [];
          recorder.ondataavailable = (e) => parts.push(e.data);
          recorder.onerror = () => {
            release();
            fallback();
          };
          recorder.onstop = async () => {
            release();
            if (signal.aborted) return;
            const blob = new Blob(parts, { type: mimeType });
            preview(URL.createObjectURL(blob));
            if (s.isDemoAuthMode) {
              if (previewOnly) set('');
              else fallback();
              return;
            }
            set('Transcribing…');
            try {
              const result = await transcribe(s, blob, lang, signal);
              if (!signal.aborted) {
                onText(result.text, lang, result.objectKey);
                set('');
              }
            } catch {
              fallback();
            }
          };
          stop.current = () => {
            if (recorder.state === 'recording') recorder.stop();
          };
          recorder.start();
        } catch {
          release();
          throw Error();
        }
      }
      set('Recording');
      const timeout = setTimeout(() => {
        try {
          stop.current();
        } catch {
          fallback();
        }
      }, 60000);
      signal.addEventListener('abort', () => clearTimeout(timeout), { once: true });
    } catch {
      fallback();
    }
  }
  return (
    <div className="voicebox stack">
      <div className="between">
        <b className="line">
          <Mic size={18} />
          Voice assistant
        </b>
        <select
          aria-label="Speech language"
          disabled={!!state}
          value={lang}
          onChange={(e) => setLang(e.target.value as Language)}
        >
          <option value="en">English</option>
          <option value="hi">हिन्दी</option>
          <option value="hinglish">Hinglish</option>
        </select>
      </div>
      <p aria-live="polite">{prompt[lang]}</p>
      <div className="line">
        <button
          type="button"
          className="primary"
          disabled={!!state && state !== 'Recording'}
          onClick={() => (state ? stop.current() : void record())}
        >
          {state === 'Recording' ? (
            <>
              <Square size={15} />
              Stop recording
            </>
          ) : (
            <>
              <Mic size={16} />
              {state || 'Speak'}
            </>
          )}
        </button>
        {state ? (
          <button
            type="button"
            className="quiet"
            onClick={() => {
              cancel.current?.abort();
              set('');
            }}
          >
            Cancel
          </button>
        ) : (
          <button
            type="button"
            className="quiet"
            onClick={() => {
              const signal = begin();
              void speak(s, prompt[lang], lang, signal).catch(() => {
                if (!signal.aborted) fail('Audio playback unavailable.');
              });
            }}
          >
            <Volume2 size={16} />
            Listen
          </button>
        )}
      </div>
      <small>
        {s.isDemoAuthMode
          ? 'Demo · Uses browser speech services where available.'
          : 'Audio is uploaded privately for transcription.'}{' '}
        You can also type below.
      </small>
      {s.isDemoAuthMode && !state && (
        <button className="link" type="button" onClick={() => record(true)}>
          Record a local preview
        </button>
      )}
      {clip && <audio controls src={clip} className="w-full" />}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
