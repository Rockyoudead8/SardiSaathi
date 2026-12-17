import crypto from 'node:crypto';
import type { APIGatewayProxyEventV2 } from 'aws-lambda';
import type { UserRole } from '@sardisaathi/shared-contracts';
import type { BackendConfig } from './config.js';
import { Errors } from './errors.js';

export interface AuthContext {
  userId?: string;
  role: UserRole;
  groups: string[];
  isAuthenticated: boolean;
  source: 'COGNITO_JWT' | 'LOCAL_DEV_HEADER' | 'ANONYMOUS';
}

const ROLE_PRIORITY: Array<{ group: string; role: UserRole }> = [
  { group: 'Admin', role: 'ADMIN' },
  { group: 'NGO', role: 'NGO' },
  { group: 'ShelterOperator', role: 'SHELTER_OPERATOR' },
  { group: 'Volunteer', role: 'VOLUNTEER' },
  { group: 'Citizen', role: 'CITIZEN' },
];

function parseGroups(rawGroups: unknown): string[] {
  if (Array.isArray(rawGroups)) {
    return rawGroups.filter((g): g is string => typeof g === 'string');
  }
  if (typeof rawGroups === 'string' && rawGroups.trim().length > 0) {
    return rawGroups
      .replace(/^\[|\]$/g, '')
      .split(/[,\s]+/)
      .map((s) => s.trim().replace(/^"|"$/g, ''))
      .filter(Boolean);
  }
  return [];
}

function mapGroupsToRole(groups: string[]): UserRole {
  const normalized = new Set(groups.map((g) => g.toLowerCase()));
  for (const entry of ROLE_PRIORITY) {
    if (normalized.has(entry.group.toLowerCase())) {
      return entry.role;
    }
  }
  return 'CITIZEN';
}

export function extractAuthContext(
  event: APIGatewayProxyEventV2,
  config: BackendConfig,
): AuthContext {
  const requestContext = event.requestContext as APIGatewayProxyEventV2['requestContext'] & {
    authorizer?: { jwt?: { claims?: Record<string, unknown> } };
  };
  const claims = requestContext.authorizer?.jwt?.claims;
  if (claims && typeof claims.sub === 'string') {
    const groups = parseGroups(claims['cognito:groups']);
    return {
      userId: claims.sub,
      role: mapGroupsToRole(groups),
      groups,
      isAuthenticated: true,
      source: 'COGNITO_JWT',
    };
  }

  // Strictly gated local-dev testing hook; disabled in Cognito/prod mode.
  if (config.authMode === 'local-dev') {
    const devUserId = getCaseInsensitiveHeader(event.headers, 'x-dev-user-id');
    const devRole = getCaseInsensitiveHeader(event.headers, 'x-dev-role') as UserRole | undefined;
    if (devUserId && devRole && ['CITIZEN', 'VOLUNTEER', 'SHELTER_OPERATOR', 'NGO', 'ADMIN'].includes(devRole)) {
      return {
        userId: devUserId,
        role: devRole,
        groups: [devRole],
        isAuthenticated: true,
        source: 'LOCAL_DEV_HEADER',
      };
    }
  }

  return {
    role: 'PUBLIC',
    groups: [],
    isAuthenticated: false,
    source: 'ANONYMOUS',
  };
}

export function requireAuth(auth: AuthContext): asserts auth is AuthContext & { userId: string } {
  if (!auth.isAuthenticated || !auth.userId) {
    throw Errors.unauthorized();
  }
}

export function requireRole(auth: AuthContext, allowedRoles: UserRole[]): asserts auth is AuthContext & { userId: string } {
  requireAuth(auth);
  if (!allowedRoles.includes(auth.role)) {
    throw Errors.forbidden(`Role '${auth.role}' is not permitted for this action`);
  }
}

export function getCaseInsensitiveHeader(
  headers: Record<string, string | undefined> | undefined,
  name: string,
): string | undefined {
  if (!headers) return undefined;
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target) {
      return v;
    }
  }
  return undefined;
}

export function generateTrackingToken(resourceId: string, secret: string): {
  rawToken: string;
  tokenHash: string;
} {
  const nonce = crypto.randomBytes(18).toString('base64url');
  const mac = crypto
    .createHmac('sha256', secret)
    .update(`${resourceId}:${nonce}`)
    .digest('base64url');
  const rawToken = `${nonce}.${mac}`;
  return {
    rawToken,
    tokenHash: hashTrackingToken(rawToken, secret),
  };
}

export function hashTrackingToken(rawToken: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(rawToken).digest('hex');
}

export function verifyTrackingToken(
  resourceId: string,
  providedToken: string | undefined,
  expectedHash: string,
  secret: string,
): boolean {
  if (!providedToken || !expectedHash) return false;
  const parts = providedToken.split('.');
  if (parts.length !== 2) return false;
  const [nonce, mac] = parts;
  if (!nonce || !mac) return false;

  const expectedMac = crypto
    .createHmac('sha256', secret)
    .update(`${resourceId}:${nonce}`)
    .digest('base64url');
  const macBuf = Buffer.from(mac);
  const expectedMacBuf = Buffer.from(expectedMac);
  if (macBuf.length !== expectedMacBuf.length || !crypto.timingSafeEqual(macBuf, expectedMacBuf)) {
    return false;
  }

  const actualHash = Buffer.from(hashTrackingToken(providedToken, secret));
  const storedHash = Buffer.from(expectedHash);
  return actualHash.length === storedHash.length && crypto.timingSafeEqual(actualHash, storedHash);
}
