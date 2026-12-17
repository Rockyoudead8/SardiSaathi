import crypto from 'node:crypto';
import type { UserRole } from '@sardisaathi/shared-contracts';
import type { DataStore } from './store.js';

export interface AuditEntryInput {
  actorId: string;
  actorRole: UserRole;
  action: string;
  entityType: 'INCIDENT' | 'TASK' | 'SHELTER' | 'DONATION' | 'REWARD' | 'VOLUNTEER';
  entityId: string;
  details?: Record<string, unknown>;
}

export async function recordAuditEvent(store: DataStore, input: AuditEntryInput): Promise<void> {
  const now = new Date().toISOString();
  const auditId = crypto.randomUUID();
  await store.put({
    PK: `AUDIT#${input.entityType}#${input.entityId}`,
    SK: `EVENT#${now}#${auditId}`,
    GSI1PK: 'AUDIT_LOG',
    GSI1SK: `${now}#${auditId}`,
    auditId,
    actorId: input.actorId,
    actorRole: input.actorRole,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    details: input.details ?? {},
    createdAt: now,
  });
}
