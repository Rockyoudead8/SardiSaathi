import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import { z } from 'zod';
import { extractAuthContext } from '../lib/auth.js';
import { Errors } from '../lib/errors.js';
import { getRouteKey, handleError, jsonResponse, parseJsonBody } from '../lib/http.js';
import { getDefaultRuntime, type BackendRuntime } from './runtime.js';

const publicPhone = z.string().trim().regex(/^\+?[0-9]{7,15}$/, 'Enter a public number with 7–15 digits and an optional leading +');

const createShelterSchema = z.object({
  name: z.string().min(2).max(160),
  areaId: z.string().min(2).max(64),
  approximateAddress: z.string().min(3).max(250),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  capacityBeds: z.number().int().min(1).max(2000),
  occupiedBeds: z.number().int().min(0).max(2000).optional(),
  operatingStatus: z.enum(['OPEN', 'LIMITED', 'FULL', 'CLOSED']).optional(),
  verified: z.boolean().optional(),
  amenities: z.array(z.string().max(64)).optional(),
  publicPhone: publicPhone.optional(),
  initialInventory: z
    .array(
      z.object({
        itemCategory: z.string().min(2).max(64),
        quantity: z.number().int().min(0),
        unit: z.string().min(1).max(32),
      }),
    )
    .optional(),
});

const updateShelterSchema = z.object({
  expectedUpdatedAt: z.string().datetime().optional(),
  operatingStatus: z.enum(['OPEN', 'LIMITED', 'FULL', 'CLOSED']).optional(),
  capacityBeds: z.number().int().min(0).max(2000).optional(),
  occupiedBeds: z.number().int().min(0).max(2000).optional(),
  verified: z.boolean().optional(),
  amenities: z.array(z.string().max(64)).optional(),
  publicPhone: publicPhone.nullable().optional(),
});

const updateInventorySchema = z.object({
  itemCategory: z.string().min(2).max(64),
  quantityDelta: z.number().int().optional(),
  absoluteQuantity: z.number().int().min(0).optional(),
  unit: z.string().min(1).max(32),
  reason: z.string().min(2).max(250),
});

const createReservationSchema = z.object({
  incidentId: z.string().min(2).max(64),
  bedsRequested: z.number().int().min(1).max(20),
  notes: z.string().max(300).optional(),
});

export function buildSheltersHandler(runtime: BackendRuntime) {
  return async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyStructuredResultV2> => {
    const requestId = event.requestContext.requestId;
    try {
      const auth = extractAuthContext(event, runtime.config);
      const method = event.requestContext.http.method.toUpperCase();
      const route = getRouteKey(event);
      const id = event.pathParameters?.id;

      if (method === 'GET' && route.endsWith('/shelters')) {
        const qs = event.queryStringParameters;
        const lat = qs?.lat ? Number(qs.lat) : undefined;
        const lng = qs?.lng ? Number(qs.lng) : undefined;
        const requiredBeds = qs?.requiredBeds ? Number(qs.requiredBeds) : undefined;
        const needs = qs?.needs ? qs.needs.split(',').filter(Boolean) : undefined;
        return jsonResponse(
          200,
          await runtime.shelters.listShelters(auth, {
            areaId: qs?.areaId,
            lat: Number.isFinite(lat) ? lat : undefined,
            lng: Number.isFinite(lng) ? lng : undefined,
            requiredBeds: Number.isFinite(requiredBeds) ? requiredBeds : undefined,
            needs,
          }),
        );
      }

      if (method === 'POST' && route.endsWith('/shelters')) {
        const body = parseJsonBody(event, createShelterSchema);
        return jsonResponse(201, await runtime.shelters.createShelter(body, auth));
      }

      if (method === 'PATCH' && id && route.includes('/inventory')) {
        const body = parseJsonBody(event, updateInventorySchema);
        return jsonResponse(200, await runtime.shelters.updateInventory(id, body, auth));
      }

      if (method === 'POST' && id && route.includes('/reservations')) {
        const body = parseJsonBody(event, createReservationSchema);
        return jsonResponse(201, await runtime.shelters.reserveBeds(id, body, auth));
      }

      if (method === 'PATCH' && id) {
        const body = parseJsonBody(event, updateShelterSchema);
        return jsonResponse(200, await runtime.shelters.updateShelter(id, body, auth));
      }

      throw Errors.notFound(`Unknown shelters route: ${route}`);
    } catch (err) {
      return handleError(err, requestId);
    }
  };
}

export const handler = (event: APIGatewayProxyEventV2) =>
  buildSheltersHandler(getDefaultRuntime())(event);
