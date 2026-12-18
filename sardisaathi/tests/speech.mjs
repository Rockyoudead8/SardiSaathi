// Run with npm run test:speech. Network fixtures never contact AWS.
import assert from 'node:assert/strict';
import { transcribe, upload, speak } from '../apps/web/src/lib/voice/speech.ts';
import { interpret, spokenCount } from '../apps/web/src/lib/voice/guide.ts';

assert(interpret('बाहर एक बुजुर्ग को कंबल चाहिए').flags.elderly);
assert(interpret('behosh hai, ambulance chahiye').types.includes('MEDICAL_EMERGENCY'));
assert(interpret('child outside needs food').types.includes('FOOD'));
assert.equal(spokenCount('दो'), 2);
const s = {
  areaId: 'delhi-north-demo',
  isAuthenticated: true,
  role: 'VOLUNTEER',
  jwtToken: 'test',
  apiMode: 'api',
};
const audio = new Blob(['audio'], { type: 'audio/webm;codecs=opus' });
const image = new Blob(['demo'], { type: 'image/jpeg' });
const original = global.fetch;
const signal = new AbortController().signal;
let failed = false,
  put = false,
  polled = false,
  played = false;
try {
  global.fetch = async (url, init) => {
    const path = new URL(url).pathname;
    if (path === '/voice/upload-url/authenticated') {
      const data = JSON.parse(init.body);
      assert.equal(init.headers.Authorization, 'Bearer test');
      return Response.json({
        uploadUrl: 'https://signed.invalid/put',
        requiredContentType: data.contentType,
        maxBytes: 100,
        objectKey: data.purpose === 'VOICE_REPORT' ? 'voice/test.webm' : 'evidence/test.jpg',
      });
    }
    if (path === '/put') {
      assert.equal(init.method, 'PUT');
      assert(!init.headers.Authorization);
      put = !failed;
      return new Response('', { status: failed ? 403 : 200 });
    }
    if (path === '/voice/transcribe') {
      assert(put);
      assert.equal(JSON.parse(init.body).languageHint, 'auto');
      return Response.json({ status: 'QUEUED', jobId: 'sample', provider: 'AMAZON_TRANSCRIBE' });
    }
    if (path === '/voice/transcribe/sample') {
      polled = true;
      return Response.json({ status: 'COMPLETED', transcriptText: 'Kambal chahiye' });
    }
    if (path === '/voice/speak') {
      assert.equal(JSON.parse(init.body).language, 'hi-IN');
      return Response.json({ audioUrl: 'https://signed.invalid/tts' });
    }
    assert.fail('Unexpected request');
  };
  global.Audio = class {
    play() {
      played = true;
    }
  };
  assert.deepEqual(await transcribe(s, audio, 'hinglish', signal), {
    text: 'Kambal chahiye',
    objectKey: 'voice/test.webm',
  });
  assert(polled);
  await speak(s, 'मदद', 'hi', signal);
  assert(played);
  assert.equal(await upload(s, image, 'TASK_EVIDENCE'), 'evidence/test.jpg');
  failed = true;
  await assert.rejects(upload(s, image, 'TASK_EVIDENCE'), /Upload failed/);
  await assert.rejects(upload(s, audio, 'TASK_EVIDENCE'), /JPEG/);
  console.log(
    'OK multilingual prompts, signed PUT, transcription polling, Polly playback and upload failure',
  );
} finally {
  global.fetch = original;
  delete global.Audio;
}
