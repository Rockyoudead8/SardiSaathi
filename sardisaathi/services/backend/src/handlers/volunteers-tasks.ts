import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import { z } from 'zod';
import { HANDOFF_BLOCK_REASONS, type HandoffBlockReason } from '@sardisaathi/shared-contracts';
import { extractAuthContext } from '../lib/auth.js';
import { Errors } from '../lib/errors.js';
import { getRouteKey, handleError, jsonResponse, parseJsonBody } from '../lib/http.js';
import { getDefaultRuntime, type BackendRuntime } from './runtime.js';

const upsertProfileSchema = z.object({
  displayName: z.string().min(2).max(100).optional(),
  areaId: z.string().min(2).max(64),
  available: z.boolean(),
  skills: z.array(z.string().max(64)),
  resources: z.array(z.string().max(64)),
  radiusKm: z.number().min(1).max(100),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

const createTaskSchema = z.object({
  taskType: z.enum(['ASSISTANCE', 'DONATION_PICKUP', 'DONATION_DELIVERY', 'SHELTER_TRANSFER']),
  incidentId: z.string().max(64).optional(),
  donationId: z.string().max(64).optional(),
  shelterId: z.string().max(64).optional(),
  areaId: z.string().min(2).max(64),
  title: z.string().trim().min(3).max(160),
  instructions: z.string().trim().min(5).max(1500),
  needTypes: z
    .array(z.enum(['BLANKET', 'SHELTER', 'WARM_CLOTHING', 'FOOD', 'MEDICAL_EMERGENCY', 'OTHER']))
    .optional(),
  priorityLevel: z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']).optional(),
});

const acceptTaskSchema = z.object({
  explicitConfirmation: z.boolean(),
});

const updateTaskStatusSchema = z.object({
  status: z.enum(['IN_PROGRESS', 'REASSIGNMENT_REQUESTED', 'CANCELLED', 'COMPLETED']),
  handoffBlockReason: z
    .custom<HandoffBlockReason>(
      (value) => typeof value === 'string' && Object.hasOwn(HANDOFF_BLOCK_REASONS, value),
    )
    .optional(),
  note: z.string().max(500).optional(),
  resourceUsage: z
    .array(
      z.object({
        itemCategory: z.string().min(2).max(64),
        quantity: z.number().int().min(1),
        unit: z.string().min(1).max(32),
      }),
    )
    .optional(),
});

const completeTaskSchema = z.object({
  handoffDelivered: z.literal(true).optional(),
  evidenceObjectKey: z.string().min(5).max(256),
  note: z.string().max(500).optional(),
  resourceUsage: z
    .array(
      z.object({
        itemCategory: z.string().min(2).max(64),
        quantity: z.number().int().min(1),
        unit: z.string().min(1).max(32),
      }),
    )
    .optional(),
});

export function buildVolunteersTasksHandler(runtime: BackendRuntime) {
  return async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyStructuredResultV2> => {
    const requestId = event.requestContext.requestId;
    try {
      const auth = extractAuthContext(event, runtime.config);
      const method = event.requestContext.http.method.toUpperCase();
      const route = getRouteKey(event);
      const id = event.pathParameters?.id;

      if (method === 'GET' && route.includes('/volunteers/nearby')) {
        const areaId = event.queryStringParameters?.areaId;
        return jsonResponse(200, {
          items: await runtime.volunteersTasks.listNearbyVolunteers(
            auth, areaId, event.queryStringParameters?.includeOffDuty === 'true',
          ),
        });
      }

      if (method === 'PUT' && route.includes('/volunteers/profile')) {
        const body = parseJsonBody(event, z.union([upsertProfileSchema, z.object({ available: z.boolean() }).strict()]));
        if (!('areaId' in body)) return jsonResponse(200, await runtime.volunteersTasks.setAvailability(auth, body.available));
        return jsonResponse(200, await runtime.volunteersTasks.upsertVolunteerProfile(body, auth));
      }

      if (method === 'GET' && route.includes('/tasks/nearby')) {
        const areaId = event.queryStringParameters?.areaId;
        return jsonResponse(200, await runtime.volunteersTasks.taskBoard(auth, areaId));
      }

      if (method === 'POST' && route.endsWith('/tasks')) {
        const body = parseJsonBody(event, createTaskSchema);
        return jsonResponse(201, await runtime.volunteersTasks.createTask(body, auth));
      }

      if (method === 'POST' && id && route.includes('/accept')) {
        const body = parseJsonBody(event, acceptTaskSchema);
        return jsonResponse(200, await runtime.volunteersTasks.acceptTask(id, body, auth));
      }

      if (method === 'PATCH' && id && route.includes('/status')) {
        const body = parseJsonBody(event, updateTaskStatusSchema);
        return jsonResponse(200, await runtime.volunteersTasks.updateTaskStatus(id, body, auth));
      }

      if (method === 'POST' && id && route.includes('/complete')) {
        const body = parseJsonBody(event, completeTaskSchema);
        return jsonResponse(200, await runtime.volunteersTasks.completeTask(id, body, auth));
      }

      if (method === 'GET' && id) {
        return jsonResponse(200, await runtime.volunteersTasks.getTask(id, auth));
      }

      throw Errors.notFound(`Unknown volunteers/tasks route: ${route}`);
    } catch (err) {
      return handleError(err, requestId);
    }
  };
}

export const handler = (event: APIGatewayProxyEventV2) =>
  buildVolunteersTasksHandler(getDefaultRuntime())(event);
