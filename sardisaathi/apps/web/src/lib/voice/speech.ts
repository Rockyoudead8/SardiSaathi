import type {
  VoiceUploadUrlRequest,
  VoiceUploadUrlResponse,
  TranscriptionStatusResponse,
  SynthesizeSpeechResponse,
} from '@sardisaathi/shared-contracts';
import type { SessionState } from '../auth/session';
import { requestJson } from '../api/client';

export type Language = 'hi' | 'en' | 'hinglish';
export const locale = (language: Language) => (language === 'en' ? 'en-IN' : 'hi-IN');
export async function upload(
  s: SessionState,
  file: Blob,
  purpose: VoiceUploadUrlRequest['purpose'],
  signal?: AbortSignal,
) {
  const audio = purpose === 'VOICE_REPORT';
  const contentType = file.type.split(';')[0] as VoiceUploadUrlRequest['contentType'];
  if (
    !(
      audio
        ? ['audio/webm', 'audio/mp4', 'audio/wav', 'audio/mpeg']
        : ['image/jpeg', 'image/png', 'image/webp']
    ).includes(contentType) ||
    !file.size ||
    file.size > (audio ? 10 : 5) * 1024 * 1024
  )
    throw Error(
      audio
        ? 'Use an audio recording up to 10 MB.'
        : 'Choose a JPEG, PNG or WebP image up to 5 MB.',
    );
  if (s.apiMode === 'mock') {
    if (audio) throw Error('Transcription unavailable in demo mode.');
    return `evidence/demo/${crypto.randomUUID()}.${contentType.split('/')[1]}`;
  }
  const body: VoiceUploadUrlRequest = {
    areaId: s.areaId,
    purpose,
    contentType,
    contentLengthBytes: file.size,
  };
  const ticket = await requestJson<VoiceUploadUrlResponse>(
    '/voice/upload-url' + (s.isAuthenticated ? '/authenticated' : ''),
    s,
    { method: 'POST', body: JSON.stringify(body) },
  );
  const url = new URL(ticket.uploadUrl);
  const localPhoto = s.isDemoAuthMode && url.origin === process.env.NEXT_PUBLIC_API_BASE_URL &&
    url.hostname === '127.0.0.1' && url.pathname.startsWith('/local-photo/');
  if (
    (url.protocol !== 'https:' && !localPhoto) ||
    file.size > ticket.maxBytes ||
    ticket.requiredContentType !== contentType
  )
    throw Error('Invalid upload instructions.');
  if (s.isDemoAuthMode && !audio && url.hostname === 'local-s3-stub.invalid')
    return ticket.objectKey;
  const response = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': contentType },
    body: file,
    signal: AbortSignal.any([AbortSignal.timeout(45000), ...(signal ? [signal] : [])]),
    redirect: 'error',
  });
  if (!response.ok) throw Error('Upload failed. Please try again.');
  return ticket.objectKey;
}
export async function transcribe(
  s: SessionState,
  file: Blob,
  language: Language,
  signal: AbortSignal,
) {
  const objectKey = await upload(s, file, 'VOICE_REPORT', signal);
  const options = { signal: AbortSignal.any([signal, AbortSignal.timeout(90000)]) };
  let job = await requestJson<TranscriptionStatusResponse>('/voice/transcribe', s, {
    ...options,
    method: 'POST',
    body: JSON.stringify({
      objectKey,
      languageHint: language === 'hinglish' ? 'auto' : locale(language),
    }),
  });
  for (
    let i = 0;
    i < 40 && ['IN_PROGRESS', 'QUEUED'].includes(job.status) && job.provider !== 'FALLBACK_STUB';
    i++
  ) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    options.signal.throwIfAborted();
    job = await requestJson<TranscriptionStatusResponse>(
      '/voice/transcribe/' + encodeURIComponent(job.jobId),
      s,
      options,
    );
  }
  if (job.status !== 'COMPLETED' || !job.transcriptText?.trim())
    throw Error('Could not transcribe.');
  return { text: job.transcriptText.trim(), objectKey };
}
export async function speak(
  s: SessionState,
  text: string,
  language: Language,
  signal: AbortSignal,
) {
  const lang = locale(language);
  if (!s.isDemoAuthMode) {
    const result = await requestJson<SynthesizeSpeechResponse>('/voice/speak', s, {
      method: 'POST',
      body: JSON.stringify({ text, language: lang }),
    }).catch(() => null);
    signal.throwIfAborted();
    if (result?.audioUrl?.startsWith('https://')) {
      const player = new Audio(result.audioUrl);
      signal.addEventListener('abort', () => player.pause(), { once: true });
      return player.play();
    }
  }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  signal.addEventListener('abort', () => speechSynthesis.cancel(), { once: true });
  speechSynthesis.speak(utterance);
}
