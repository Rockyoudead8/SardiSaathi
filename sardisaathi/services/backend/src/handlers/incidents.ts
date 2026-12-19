import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import { z } from 'zod';
import type { IncidentStatus } from '@sardisaathi/shared-contracts';
import { extractAuthContext, getCaseInsensitiveHeader } from '../lib/auth.js';
import { Errors } from '../lib/errors.js';
import { enforcePublicRateLimit, getRouteKey, handleError, jsonResponse, parseJsonBody } from '../lib/http.js';
import { getDefaultRuntime, type BackendRuntime } from './runtime.js';

const createIncidentSchema = z.object({
  areaId: z.string().min(2).max(64),
  approximateLocation: z.string().min(3).max(200),
  exactLandmarkOpsOnly: z.string().max(250).optional(),
  approximateLat: z.number().min(-90).max(90).optional(),
  approximateLng: z.number().min(-180).max(180).optional(),
  needTypes: z
    .array(z.enum(['BLANKET', 'SHELTER', 'WARM_CLOTHING', 'FOOD', 'MEDICAL_EMERGENCY', 'OTHER']))
    .min(1),
  affectedCount: z.number().int().min(1).max(100).optional(),
  vulnerabilitySignals: z
    .object({
      elderly: z.boolean().optional(),
      youngChild: z.boolean().optional(),
      outdoorsExposed: z.boolean().optional(),
      noWarmClothing: z.boolean().optional(),
      suspectedMedicalEmergency: z.boolean().optional(),
    })
    .optional(),
  description: z.string().min(5).max(2000),
  reporterContactOpsOnly: z.string().max(120).optional(),
  photoObjectKey: z.string().regex(/^evidence\/report\/\d{4}-\d{2}-\d{2}\/[\da-f-]{36}\.(jpg|png|webp)$/).optional(),
  language: z.enum(['hi', 'en', 'hinglish']).optional(),
  sourceChannel: z.enum(['WEB_FORM', 'VOICE_AGENT', 'CITIZEN_AGENT', 'ADMIN_ENTRY']),
  idempotencyKey: z.string().uuid().optional(),
  voiceAudioObjectKey: z.string().max(256).regex(/^voice\/[\w/-]+\.[a-z0-9]+$/i).optional(),
  transcriptText: z.string().max(4000).optional(),
});

const updateStatusSchema = z.object({
  status: z.enum([
    'REPORTED',
    'TRIAGE',
    'NEEDS_VERIFICATION',
    'ASSISTANCE_REQUIRED',
    'VOLUNTEER_ASSIGNED',
    'IN_PROGRESS',
    'RESOLUTION_PENDING_VERIFICATION',
    'RESOLVED',
    'DUPLICATE',
    'CANCELLED',
    'UNABLE_TO_RESOLVE',
  ]),
  note: z.string().max(500).optional(),
  evidenceObjectKey: z.string().max(256).optional(),
  reviewedHandoffAt: z.string().datetime().optional(),
});

const verifyIncidentSchema = z.object({
  decision: z.enum(['VERIFY', 'MARK_DUPLICATE', 'ESCALATE_MEDICAL', 'REJECT']),
  duplicateOfIncidentId: z.string().max(64).optional(),
  note: z.string().max(500).optional(),
});

export function buildIncidentsHandler(runtime: BackendRuntime) {
  return async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyStructuredResultV2> => {
    const requestId = event.requestContext.requestId;
    try {
      const auth = extractAuthContext(event, runtime.config);
      const method = event.requestContext.http.method.toUpperCase();
      const route = getRouteKey(event);
      const id = event.pathParameters?.id;

      if (method === 'POST' && route.endsWith('/incidents')) {
        if (!auth.isAuthenticated) {
          const sourceIp = event.requestContext.http.sourceIp ?? 'anonymous';
          enforcePublicRateLimit(`create-incident:${sourceIp}`, 20, 60_000);
        }
        const body = parseJsonBody(event, createIncidentSchema);
        const created = await runtime.incidents.createIncident(body, auth);
        return jsonResponse(201, created);
      }

      if (method === 'GET' && route.endsWith('/incidents')) {
        const areaId = event.queryStringParameters?.areaId;
        const status = event.queryStringParameters?.status as IncidentStatus | undefined;
        return jsonResponse(200, {
          items: await runtime.incidents.listIncidents(auth, { areaId, status }),
        });
      }

      if (method === 'GET' && id) {
        const token =
          getCaseInsensitiveHeader(event.headers, 'x-tracking-token') ??
          event.queryStringParameters?.trackingToken;
        return jsonResponse(200, await runtime.incidents.getIncident(id, auth, token));
      }

      if (method === 'PATCH' && id && route.includes('/status')) {
        const body = parseJsonBody(event, updateStatusSchema);
        return jsonResponse(200, await runtime.incidents.updateStatus(id, body, auth));
      }

      if (method === 'POST' && id && route.includes('/verify')) {
        const body = parseJsonBody(event, verifyIncidentSchema);
        return jsonResponse(200, await runtime.incidents.verifyIncident(id, body, auth));
      }

      throw Errors.notFound(`Unknown incidents route: ${route}`);
    } catch (err) {
      return handleError(err, requestId);
    }
  };
}

export const handler = (event: APIGatewayProxyEventV2) =>
  buildIncidentsHandler(getDefaultRuntime())(event);
