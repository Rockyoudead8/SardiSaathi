import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import { z } from 'zod';
import type { DonationStatus, ApprovedDonationCategory } from '@sardisaathi/shared-contracts';
import { extractAuthContext, getCaseInsensitiveHeader } from '../lib/auth.js';
import { Errors } from '../lib/errors.js';
import { enforcePublicRateLimit, getRouteKey, handleError, jsonResponse, parseJsonBody } from '../lib/http.js';
import { getDefaultRuntime, type BackendRuntime } from './runtime.js';

const itemConditionEnum = z.enum(['NEW', 'GENTLY_USED', 'CLEAN_USABLE']);

const createDonationSchema = z.object({
  areaId: z.string().min(2).max(64),
  collectionZone: z.string().min(2).max(160),
  handoverMethod: z.enum(['DROP_OFF', 'PICKUP']),
  items: z
    .array(
      z.object({
        category: z.string().min(2).max(64) as z.ZodType<ApprovedDonationCategory>,
        quantity: z.number().int().min(1).max(1000),
        unit: z.string().min(1).max(32),
        condition: itemConditionEnum,
      }),
    )
    .min(1),
  matchedDemandId: z.string().max(64).optional(),
  donorDisplayName: z.string().max(100).optional(),
  donorContactOpsOnly: z.string().max(120).optional(),
  photoObjectKey: z.string().regex(/^evidence\/donation\/\d{4}-\d{2}-\d{2}\/[\da-f-]{36}\.(jpg|png|webp)$/).optional(),
  notes: z.string().max(1000).optional(),
  idempotencyKey: z.string().max(128).optional(),
});

const handoverSchema = z.object({
  note: z.string().max(500).optional(),
  receivedAtCollectionPoint: z.boolean(),
});

const verifyDonationSchema = z.object({
  decision: z.enum(['VERIFIED', 'PARTIALLY_VERIFIED', 'REJECTED']),
  verifiedItems: z.array(
    z.object({
      category: z.enum([
        'BLANKETS',
        'JACKETS',
        'SWEATERS',
        'WARM_CLOTHING',
        'FOOD_PACKETS',
        'THERMAL_WEAR',
      ]),
      receivedQuantity: z.number().int().min(0).max(1000),
      condition: itemConditionEnum,
    }),
  ),
  evidenceObjectKey: z.string().max(256).optional(),
  note: z.string().max(500).optional(),
  verificationVersion: z.number().int().min(1).max(10).optional(),
});

export function buildDonationsRewardsHandler(runtime: BackendRuntime) {
  return async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyStructuredResultV2> => {
    const requestId = event.requestContext.requestId;
    try {
      const auth = extractAuthContext(event, runtime.config);
      const method = event.requestContext.http.method.toUpperCase();
      const route = getRouteKey(event);
      const id = event.pathParameters?.id;

      if (method === 'GET' && route.includes('/donations/demand')) {
        const areaId = event.queryStringParameters?.areaId;
        return jsonResponse(200, {
          items: await runtime.donationsRewards.getDonationDemand(areaId),
        });
      }

      if (method === 'POST' && route.endsWith('/donations')) {
        if (!auth.isAuthenticated) {
          const sourceIp = event.requestContext.http.sourceIp ?? 'anonymous';
          enforcePublicRateLimit(`create-donation:${sourceIp}`, 15, 60_000);
        }
        const body = parseJsonBody(event, createDonationSchema);
        const idempotencyHeader = getCaseInsensitiveHeader(event.headers, 'idempotency-key');
        return jsonResponse(
          201,
          await runtime.donationsRewards.createDonation(
            { ...body, idempotencyKey: body.idempotencyKey ?? idempotencyHeader },
            auth,
          ),
        );
      }

      if (method === 'GET' && route.endsWith('/donations')) {
        const areaId = event.queryStringParameters?.areaId;
        const status = event.queryStringParameters?.status as DonationStatus | undefined;
        return jsonResponse(200, {
          items: await runtime.donationsRewards.listDonations(auth, { areaId, status }),
        });
      }

      if (method === 'POST' && id && route.includes('/handover')) {
        const body = parseJsonBody(event, handoverSchema);
        return jsonResponse(200, await runtime.donationsRewards.recordHandover(id, body, auth));
      }

      if (method === 'POST' && id && route.includes('/verify')) {
        const body = parseJsonBody(event, verifyDonationSchema);
        return jsonResponse(200, await runtime.donationsRewards.verifyDonation(id, body, auth));
      }

      if (method === 'GET' && id) {
        const token =
          getCaseInsensitiveHeader(event.headers, 'x-tracking-token') ??
          event.queryStringParameters?.trackingToken;
        return jsonResponse(200, await runtime.donationsRewards.getDonation(id, auth, token));
      }

      if (method === 'GET' && route.includes('/rewards/balance')) {
        return jsonResponse(200, await runtime.donationsRewards.getRewardsBalance(auth));
      }

      if (method === 'GET' && route.includes('/rewards/ledger')) {
        return jsonResponse(200, await runtime.donationsRewards.getRewardsLedger(auth));
      }

      if (method === 'GET' && route.includes('/rewards/catalogue')) {
        return jsonResponse(200, runtime.donationsRewards.getRewardsCatalogue());
      }

      throw Errors.notFound(`Unknown donations/rewards route: ${route}`);
    } catch (err) {
      return handleError(err, requestId);
    }
  };
}

export const handler = (event: APIGatewayProxyEventV2) =>
  buildDonationsRewardsHandler(getDefaultRuntime())(event);
