import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import { z } from 'zod';
import { extractAuthContext } from '../lib/auth.js';
import { Errors } from '../lib/errors.js';
import { enforcePublicRateLimit, getRouteKey, handleError, jsonResponse, parseJsonBody } from '../lib/http.js';
import { getDefaultRuntime, type BackendRuntime } from './runtime.js';

const uploadUrlSchema = z.object({
  purpose: z.enum(['VOICE_REPORT', 'TASK_EVIDENCE', 'DONATION_EVIDENCE', 'REPORT_PHOTO', 'DONATION_PHOTO']),
  contentType: z.enum([
    'audio/webm',
    'audio/wav',
    'audio/mpeg',
    'audio/mp4',
    'image/jpeg',
    'image/png',
    'image/webp',
  ]),
  contentLengthBytes: z.number().int().positive(),
  areaId: z.string().max(64).optional(),
});

const startTranscribeSchema = z.object({
  objectKey: z.string().min(5).max(256),
  languageHint: z.enum(['hi-IN', 'en-IN', 'auto']).optional(),
});

const speakSchema = z.object({
  text: z.string().min(1).max(1500),
  language: z.enum(['hi-IN', 'en-IN']).default('hi-IN'),
});

export function buildVoiceHandler(runtime: BackendRuntime) {
  return async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyStructuredResultV2> => {
    const requestId = event.requestContext.requestId;
    try {
      const auth = extractAuthContext(event, runtime.config);
      const method = event.requestContext.http.method.toUpperCase();
      const route = getRouteKey(event);
      const jobId = event.pathParameters?.jobId;

      if (method === 'POST' && route.includes('/voice/upload-url')) {
        if (!auth.isAuthenticated) {
          const sourceIp = event.requestContext.http.sourceIp ?? 'anonymous';
          enforcePublicRateLimit(`voice-upload:${sourceIp}`, 20, 60_000);
        }
        const body = parseJsonBody(event, uploadUrlSchema);
        if (body.purpose === 'TASK_EVIDENCE' && !auth.isAuthenticated) {
          throw Errors.unauthorized('Authentication required to upload task evidence');
        }
        return jsonResponse(200, await runtime.voice.createUploadUrl(body));
      }

      if (method === 'POST' && route.includes('/voice/transcribe')) {
        if (!auth.isAuthenticated) {
          const sourceIp = event.requestContext.http.sourceIp ?? 'anonymous';
          enforcePublicRateLimit(`voice-transcribe:${sourceIp}`, 15, 60_000);
        }
        const body = parseJsonBody(event, startTranscribeSchema);
        return jsonResponse(202, await runtime.voice.startTranscription(body));
      }

      if (method === 'POST' && route.includes('/voice/speak')) {
        if (!auth.isAuthenticated) {
          const sourceIp = event.requestContext.http.sourceIp ?? 'anonymous';
          enforcePublicRateLimit(`voice-speak:${sourceIp}`, 20, 60_000);
        }
        const body = parseJsonBody(event, speakSchema);
        return jsonResponse(200, await runtime.voice.synthesizeSpeech(body));
      }

      if (method === 'GET' && jobId) {
        return jsonResponse(200, await runtime.voice.getTranscriptionStatus(jobId));
      }

      throw Errors.notFound(`Unknown voice route: ${route}`);
    } catch (err) {
      return handleError(err, requestId);
    }
  };
}

export const handler = (event: APIGatewayProxyEventV2) =>
  buildVoiceHandler(getDefaultRuntime())(event);
