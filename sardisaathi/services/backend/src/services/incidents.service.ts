import crypto from 'node:crypto';
import type {
  CreateIncidentRequest,
  CreateIncidentResponse,
  IncidentStatus,
  OperationalIncidentView,
  PublicIncidentView,
  TaskRecord,
  UpdateIncidentStatusRequest,
  VerifyIncidentRequest,
} from '@sardisaathi/shared-contracts';
import { assessIncidentPriority, findPossibleDuplicateIds } from '../domain/priority.js';
import {
  toOperationalIncidentView,
  toPublicIncidentView,
  type StoredIncident,
} from '../domain/privacy.js';
import { assertIncidentTransition } from '../domain/state-machines.js';
import { recordAuditEvent } from '../lib/audit.js';
import {
  type AuthContext,
  generateTrackingToken,
  requireRole,
  verifyTrackingToken,
} from '../lib/auth.js';
import type { BackendConfig } from '../lib/config.js';
import { Errors } from '../lib/errors.js';
import { logInfo } from '../lib/logger.js';
import type { EvidenceStorage } from '../lib/s3.js';
import { ConditionalCheckError, type DataStore, type StoreItem, type TransactOperation } from '../lib/store.js';
import type { AlertNotifier } from './notifications.service.js';

export class IncidentsService {
  constructor(
    private readonly store: DataStore,
    private readonly config: BackendConfig,
    private readonly evidenceStorage?: EvidenceStorage,
    private readonly notifier?: AlertNotifier,
  ) {}

  async createIncident(
    req: CreateIncidentRequest,
    auth: AuthContext,
  ): Promise<CreateIncidentResponse> {
    const now = new Date().toISOString();
    const incidentId = `inc-${crypto.randomUUID().slice(0, 12)}`;
    const { rawToken, tokenHash } = generateTrackingToken(
      incidentId,
      this.config.trackingTokenSecret,
    );

    const priority = assessIncidentPriority({
      needTypes: req.needTypes,
      vulnerabilitySignals: req.vulnerabilitySignals,
      description: req.description,
      affectedCount: req.affectedCount,
    });

    const recentAreaItems = await this.store.queryGsi<StoredIncident>(
      'GSI1',
      `AREA#${req.areaId}#INCIDENTS`,
      undefined,
      { scanIndexForward: false, limit: 25 },
    );

    const possibleDuplicateIds = findPossibleDuplicateIds(
      {
        areaId: req.areaId,
        needTypes: req.needTypes,
        description: req.description,
        approximateLocation: req.approximateLocation,
      },
      recentAreaItems,
    );

    const initialStatus: IncidentStatus = priority.medicalEscalationRequired
      ? 'NEEDS_VERIFICATION'
      : possibleDuplicateIds.length > 0
        ? 'NEEDS_VERIFICATION'
        : 'REPORTED';

    const stored: StoredIncident = {
      PK: `INCIDENT#${incidentId}`,
      SK: 'DETAILS',
      GSI1PK: `AREA#${req.areaId}#INCIDENTS`,
      GSI1SK: `${now}#${incidentId}`,
      GSI3PK: 'INCIDENT_QUEUE',
      GSI3SK: `${now}#${incidentId}`,
      incidentId,
      trackingTokenHash: tokenHash,
      areaId: req.areaId,
      approximateLocation: req.approximateLocation,
      exactLandmarkOpsOnly: req.exactLandmarkOpsOnly,
      approximateLat: req.approximateLat,
      approximateLng: req.approximateLng,
      needTypes: req.needTypes,
      affectedCount: req.affectedCount ?? 1,
      vulnerabilitySignals: req.vulnerabilitySignals ?? {},
      description: req.description,
      reporterContactOpsOnly: req.reporterContactOpsOnly,
      status: initialStatus,
      priorityLevel: priority.level,
      priorityScore: priority.score,
      priorityReasons: priority.reasons,
      medicalEscalationRequired: priority.medicalEscalationRequired,
      possibleDuplicateIds,
      sourceType: 'UNVERIFIED_REPORT',
      sourceChannel: req.sourceChannel,
      voiceAudioObjectKey: req.voiceAudioObjectKey,
      photoObjectKey: req.photoObjectKey,
      transcriptText: req.transcriptText,
      createdAt: now,
      updatedAt: now,
    };

    const writes: TransactOperation[] = [
      { op: 'PUT', item: stored, conditions: [{ type: 'NOT_EXISTS' }] },
    ];
    if (auth.isAuthenticated && auth.userId) {
      writes.push({ op: 'PUT', item: {
        PK: `USER#${auth.userId}`,
        SK: `INCIDENT#${now}#${incidentId}`,
        incidentId,
        areaId: req.areaId,
        status: initialStatus,
        createdAt: now,
      } });
    }
    if (req.idempotencyKey) {
      writes.push({ op: 'PUT', item: {
        PK: `IDEMPOTENCY#INCIDENT_CREATE#${auth.userId ?? 'anonymous'}#${req.idempotencyKey}`,
        SK: 'REQUEST', incidentId, ttlEpoch: Math.floor(Date.now() / 1000) + 86400,
      }, conditions: [{ type: 'NOT_EXISTS' }] });
    }
    try {
      await this.store.transactWrite(writes);
    } catch (err) {
      if (req.idempotencyKey && err instanceof ConditionalCheckError)
        throw Errors.conflict('This report request has already been recorded. Check the original receipt.');
      throw err;
    }

    logInfo('incident_created', {
      incidentId,
      areaId: req.areaId,
      priorityLevel: priority.level,
      medicalEscalationRequired: priority.medicalEscalationRequired,
      possibleDuplicateCount: possibleDuplicateIds.length,
    });

    if (priority.medicalEscalationRequired && this.notifier) {
      await this.notifier.notifyOperationalAlert({
        areaId: req.areaId,
        severity: 'CRITICAL',
        subject: `[SardiSaathi] Medical Escalation Incident ${incidentId}`,
        message: `Incident ${incidentId} in ${req.areaId} flagged for immediate human medical escalation.`,
      });
    }

    return {
      incidentId,
      trackingToken: rawToken,
      status: initialStatus,
      priority,
      possibleDuplicateIds,
      medicalEscalationNotice: priority.medicalEscalationRequired
        ? 'Potential medical emergency flagged for immediate human escalation. If life-threatening, contact local emergency services (112/108) immediately.'
        : undefined,
      createdAt: now,
    };
  }

  async listIncidents(
    auth: AuthContext,
    filters?: { areaId?: string; status?: IncidentStatus },
  ): Promise<OperationalIncidentView[]> {
    requireRole(auth, ['ADMIN', 'NGO', 'VOLUNTEER']);

    const items = filters?.areaId
      ? await this.store.queryGsi<StoredIncident>(
          'GSI1',
          `AREA#${filters.areaId}#INCIDENTS`,
          undefined,
          { scanIndexForward: false, limit: 100 },
        )
      : await this.store.queryGsi<StoredIncident>('GSI3', 'INCIDENT_QUEUE', undefined, {
          scanIndexForward: false,
          limit: 100,
        });

    let filtered = filters?.status ? items.filter((i) => i.status === filters.status) : items;
    if (auth.role === 'VOLUNTEER') {
      const tasks = await this.store.queryGsi('GSI2', 'VOLUNTEER#' + auth.userId + '#TASK');
      const assigned = new Set(
        tasks
          .filter((t) =>
            ['ACCEPTED', 'IN_PROGRESS', 'REASSIGNMENT_REQUESTED', 'EVIDENCE_SUBMITTED'].includes(
              String(t.status),
            ),
          )
          .map((t) => t.taskId),
      );
      filtered = filtered.filter((i) => i.assignedTaskId && assigned.has(i.assignedTaskId));
    }
    return filtered.map((item) => toOperationalIncidentView(item));
  }

  async getIncident(
    incidentId: string,
    auth: AuthContext,
    trackingToken?: string,
  ): Promise<PublicIncidentView | OperationalIncidentView> {
    const item = await this.store.get<StoredIncident>(`INCIDENT#${incidentId}`, 'DETAILS');
    if (!item) {
      throw Errors.notFound(`Incident '${incidentId}' not found`);
    }

    const isOpsRole =
      auth.isAuthenticated && ['ADMIN', 'NGO', 'VOLUNTEER'].includes(auth.role);

    if (isOpsRole && auth.role === 'VOLUNTEER') {
      const task =
        item.assignedTaskId && (await this.store.get('TASK#' + item.assignedTaskId, 'DETAILS'));
      if (
        !task ||
        task.assignedVolunteerId !== auth.userId ||
        ['COMPLETED', 'CANCELLED'].includes(String(task.status))
      )
        throw Errors.forbidden('Only assigned volunteers can access this report');
    }
    if (isOpsRole) {
      let audioUrl: string | undefined;
      if (item.voiceAudioObjectKey && this.evidenceStorage) {
        audioUrl = await this.evidenceStorage.createPresignedDownloadUrl(item.voiceAudioObjectKey);
      }
      return { ...toOperationalIncidentView(item, audioUrl),
        ...(auth.role !== 'VOLUNTEER' && item.lastBlockedTaskId
          ? { lastBlockedTaskId: item.lastBlockedTaskId }
          : {}),
        photoUrl: item.photoObjectKey ? await this.evidenceStorage?.createPresignedDownloadUrl(item.photoObjectKey) : undefined };
    }

    if (
      verifyTrackingToken(
        incidentId,
        trackingToken,
        item.trackingTokenHash,
        this.config.trackingTokenSecret,
      )
    ) {
      return toPublicIncidentView(item);
    }

    throw Errors.forbidden('Valid tracking token or operational role is required to view incident');
  }

  async updateStatus(
    incidentId: string,
    req: UpdateIncidentStatusRequest,
    auth: AuthContext,
  ): Promise<OperationalIncidentView> {
    requireRole(auth, ['ADMIN', 'NGO', 'VOLUNTEER']);

    if (req.status === 'RESOLVED' && !['ADMIN', 'NGO'].includes(auth.role)) {
      throw Errors.forbidden(
        'Only authorised Admin/NGO operators can verify final incident resolution',
      );
    }

    const current = await this.store.get<StoredIncident>(`INCIDENT#${incidentId}`, 'DETAILS');
    if (!current) {
      throw Errors.notFound(`Incident '${incidentId}' not found`);
    }

    if (auth.role === 'VOLUNTEER') {
      const task =
        current.assignedTaskId &&
        (await this.store.get('TASK#' + current.assignedTaskId, 'DETAILS'));
      if (!task || task.assignedVolunteerId !== auth.userId)
        throw Errors.forbidden('Use your assigned task to update progress');
    }
    if (current.assignedTaskId && req.status !== 'RESOLVED')
      throw Errors.conflict('Update the linked task instead');
    assertIncidentTransition(current.status, req.status);

    const now = new Date().toISOString();
    try {
      const changes = {
        status: req.status,
        updatedAt: now,
        ...(req.status === 'RESOLVED'
          ? { sourceType: 'VERIFIED_REPORT' as const, verifiedBy: auth.userId, verifiedAt: now, coordinatorFollowUp: false }
          : {}),
      };
      const ops: TransactOperation[] = [
        {
          op: 'UPDATE',
          pk: current.PK,
          sk: current.SK,
          set: changes,
          conditions: [
            { type: 'EQUALS', attr: 'status', value: current.status },
            current.assignedTaskId === undefined
              ? { type: 'NOT_EXISTS_ATTR', attr: 'assignedTaskId' }
              : { type: 'EQUALS', attr: 'assignedTaskId', value: current.assignedTaskId },
          ],
        },
      ];
      if (current.assignedTaskId) {
        const pk = 'TASK#' + current.assignedTaskId;
        const task = await this.store.get<StoreItem & TaskRecord>(pk, 'DETAILS');
        if (!task?.evidenceObjectKey) throw Errors.conflict('Missing task evidence');
        const submission = task.progressNotes.at(-1);
        const latestHandoffAt = submission?.handoff?.outcome === 'DELIVERED'
          ? submission.timestamp
          : undefined;
        if (req.reviewedHandoffAt !== latestHandoffAt) {
          throw Errors.conflict('Review the current handoff evidence before verifying delivery');
        }
        if (latestHandoffAt && !(await this.evidenceStorage?.hasTaskPhoto(task.evidenceObjectKey))) {
          throw Errors.conflict('The handoff photo is unavailable. Request follow-up.');
        }
        ops.push({
          op: 'UPDATE',
          pk,
          sk: 'DETAILS',
          set: { status: 'COMPLETED', updatedAt: now },
          conditions: [
            { type: 'EQUALS', attr: 'status', value: 'EVIDENCE_SUBMITTED' },
            { type: 'EQUALS', attr: 'incidentId', value: incidentId },
            { type: 'EQUALS', attr: 'updatedAt', value: task.updatedAt },
            { type: 'EQUALS', attr: 'evidenceObjectKey', value: task.evidenceObjectKey },
          ],
        });
        const profile = 'VOLUNTEER#' + task.assignedVolunteerId;
        if (await this.store.get(profile, 'PROFILE'))
          ops.push({
            op: 'UPDATE',
            pk: profile,
            sk: 'PROFILE',
            add: { activeTaskCount: -1 },
            set: { updatedAt: now },
            conditions: [{ type: 'GTE', attr: 'activeTaskCount', value: 1 }],
          });
      }
      await this.store.transactWrite(ops);
      const updated = { ...current, ...changes };

      await recordAuditEvent(this.store, {
        actorId: auth.userId,
        actorRole: auth.role,
        action: `INCIDENT_STATUS_${req.status}`,
        entityType: 'INCIDENT',
        entityId: incidentId,
        details: { fromStatus: current.status, toStatus: req.status, note: req.note },
      });

      return toOperationalIncidentView(updated);
    } catch (err) {
      if (err instanceof ConditionalCheckError) {
        throw Errors.conflict('Incident status changed concurrently; please refresh and retry');
      }
      throw err;
    }
  }

  async verifyIncident(
    incidentId: string,
    req: VerifyIncidentRequest,
    auth: AuthContext,
  ): Promise<OperationalIncidentView> {
    requireRole(auth, ['ADMIN', 'NGO']);

    const current = await this.store.get<StoredIncident>(`INCIDENT#${incidentId}`, 'DETAILS');
    if (!current) {
      throw Errors.notFound(`Incident '${incidentId}' not found`);
    }

    if (current.assignedTaskId) throw Errors.conflict('Review the active task first');
    let nextStatus: IncidentStatus;
    let sourceType = current.sourceType;
    let medicalEscalationRequired = current.medicalEscalationRequired;

    switch (req.decision) {
      case 'VERIFY':
        nextStatus = 'ASSISTANCE_REQUIRED';
        sourceType = 'VERIFIED_REPORT';
        break;
      case 'MARK_DUPLICATE':
        nextStatus = 'DUPLICATE';
        break;
      case 'ESCALATE_MEDICAL':
        nextStatus = 'ASSISTANCE_REQUIRED';
        sourceType = 'VERIFIED_REPORT';
        medicalEscalationRequired = true;
        break;
      case 'REJECT':
        nextStatus = 'CANCELLED';
        break;
    }

    assertIncidentTransition(current.status, nextStatus);

    const now = new Date().toISOString();
    const updated = await this.store.update<StoredIncident>(`INCIDENT#${incidentId}`, 'DETAILS', {
      set: {
        status: nextStatus,
        sourceType,
        medicalEscalationRequired,
        verifiedBy: auth.userId,
        verifiedAt: now,
        updatedAt: now,
      },
      conditions: [{ type: 'EQUALS', attr: 'status', value: current.status }],
    });

    await recordAuditEvent(this.store, {
      actorId: auth.userId,
      actorRole: auth.role,
      action: `INCIDENT_VERIFY_${req.decision}`,
      entityType: 'INCIDENT',
      entityId: incidentId,
      details: { duplicateOfIncidentId: req.duplicateOfIncidentId, note: req.note },
    });

    if (req.decision === 'ESCALATE_MEDICAL')
      await this.notifier?.notifyOperationalAlert({
        areaId: current.areaId,
        severity: 'CRITICAL',
        subject: 'Medical escalation',
        message: 'Urgent human review requested for ' + incidentId,
      });
    return toOperationalIncidentView(updated);
  }
}
