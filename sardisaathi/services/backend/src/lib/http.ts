import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import type { ZodSchema } from 'zod';
import type { ApiErrorEnvelope } from '@sardisaathi/shared-contracts';
import { AppError, Errors } from './errors.js';
import { ConditionalCheckError } from './store.js';
import { logError, logInfo } from './logger.js';

const DEFAULT_HEADERS = {
  'Content-Type': 'application/json',
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-store',
};

export function jsonResponse<T>(statusCode: number, body: T): APIGatewayProxyStructuredResultV2 {
  return {
    statusCode,
    headers: DEFAULT_HEADERS,
    body: JSON.stringify(body),
  };
}

export function handleError(err: unknown, requestId: string): APIGatewayProxyStructuredResultV2 {
  if (err instanceof ConditionalCheckError) return handleError(Errors.conflict('Record changed. Refresh and retry.'), requestId);
  if (err instanceof AppError) {
    const payload: ApiErrorEnvelope = {
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
        requestId,
      },
    };
    return jsonResponse(err.statusCode, payload);
  }

  logError('unhandled_api_error', err, { requestId });
  const payload: ApiErrorEnvelope = {
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected internal error occurred',
      requestId,
    },
  };
  return jsonResponse(500, payload);
}

export function parseJsonBody<T>(event: APIGatewayProxyEventV2, schema: ZodSchema<T, import('zod').ZodTypeDef, unknown>): T {
  if (!event.body) {
    throw Errors.validation('Request body is required');
  }
  let parsedJson: unknown;
  try {
    const raw = event.isBase64Encoded
      ? Buffer.from(event.body, 'base64').toString('utf8')
      : event.body;
    parsedJson = JSON.parse(raw);
  } catch {
    throw Errors.validation('Request body must be valid JSON');
  }

  const result = schema.safeParse(parsedJson);
  if (!result.success) {
    throw Errors.validation('Request validation failed', {
      issues: result.error.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      })),
    });
  }
  return result.data;
}

export function getRouteKey(event: APIGatewayProxyEventV2): string {
  const trace = event.queryStringParameters?.voiceTurn;
  if (trace && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trace)) {
    logInfo('voice_backend_request', { turnId: trace, requestId: event.requestContext.requestId,
      method: event.requestContext.http.method });
  }
  const method = event.requestContext.http.method.toUpperCase();
  const rawPath = event.routeKey && event.routeKey !== '$default'
    ? event.routeKey
    : `${method} ${event.rawPath}`;
  return rawPath.replace(/\/authenticated$/, '');
}

const rateBuckets = new Map<string, { count: number; resetAtMs: number }>();

/**
 * Lightweight per-container rate guard for public abuse protection.
 * Complemented by API Gateway stage throttling in production.
 */
export function enforcePublicRateLimit(
  key: string,
  maxRequests = 30,
  windowMs = 60_000,
): void {
  const now = Date.now();
  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAtMs <= now) {
    rateBuckets.set(key, { count: 1, resetAtMs: now + windowMs });
    return;
  }
  if (existing.count >= maxRequests) {
    throw Errors.rateLimited();
  }
  existing.count += 1;
}

export function resetRateLimitsForTests(): void {
  rateBuckets.clear();
}
