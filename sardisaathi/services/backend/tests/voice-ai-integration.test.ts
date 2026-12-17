import { describe, expect, it } from 'vitest';
import { buildIntelligenceHandler } from '../src/handlers/intelligence.js';
import { buildVoiceHandler } from '../src/handlers/voice.js';
import { seedDemoData } from '../src/seeds/demo-data.js';
import { createTestContext, makeApiEvent } from './helpers.js';

describe('Voice upload/Polly TTS and grounded AI summary integration', () => {
  it('issues scoped upload URLs, enforces auth on task evidence, and exposes Polly fallback cleanly', async () => {
    const { runtime } = createTestContext();
    const voiceHandler = buildVoiceHandler(runtime);

    // Public voice upload succeeds
    const voiceUrlRes = await voiceHandler(
      makeApiEvent({
        method: 'POST',
        path: '/voice/upload-url',
        body: {
          purpose: 'VOICE_REPORT',
          contentType: 'audio/webm',
          contentLengthBytes: 24576,
        },
      }),
    );
    expect(voiceUrlRes.statusCode).toBe(200);
    const voiceUrl = JSON.parse(voiceUrlRes.body!);
    expect(voiceUrl.objectKey).toMatch(/^voice\//);

    // Unauthenticated task evidence upload is blocked
    const unauthTaskEvidence = await voiceHandler(
      makeApiEvent({
        method: 'POST',
        path: '/voice/upload-url',
        body: {
          purpose: 'TASK_EVIDENCE',
          contentType: 'image/jpeg',
          contentLengthBytes: 50000,
        },
      }),
    );
    expect(unauthTaskEvidence.statusCode).toBe(401);

    // Polly TTS endpoint returns deterministic voice metadata locally
    const speakRes = await voiceHandler(
      makeApiEvent({
        method: 'POST',
        path: '/voice/speak',
        body: {
          text: 'Aapki shikayat darj ho gayi hai.',
          language: 'hi-IN',
        },
      }),
    );
    expect(speakRes.statusCode).toBe(200);
    const speakBody = JSON.parse(speakRes.body!);
    expect(speakBody.voiceId).toBe('Kajal');
    expect(speakBody.provider).toBe('FALLBACK_STUB');
  });

  it('includes grounded deterministic situation summary when includeSummary=true', async () => {
    const { runtime, store } = createTestContext();
    await seedDemoData(store);
    const intelHandler = buildIntelligenceHandler(runtime);

    const res = await intelHandler(
      makeApiEvent({
        method: 'GET',
        path: '/intelligence/overview',
        queryStringParameters: {
          areaId: 'delhi-north-demo',
          includeSummary: 'true',
        },
      }),
    );
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body!);
    expect(body.aiSummary).toBeDefined();
    expect(body.aiSummary.provider).toBe('DETERMINISTIC_TEMPLATE');
    expect(body.aiSummary.text).toContain('North Delhi');
    expect(body.aiSummary.disclaimer).toContain('verify operational records');
  });
});
