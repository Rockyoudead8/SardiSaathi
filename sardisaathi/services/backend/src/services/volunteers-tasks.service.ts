import type { StoredIncident } from '../domain/privacy.js';
import crypto from 'node:crypto';
import { isAssistanceHandoff } from '@sardisaathi/shared-contracts';
import type {
  AcceptTaskRequest,
  CompleteTaskRequest,
  CreateTaskRequest,
  TaskRecord,
  UpdateTaskStatusRequest,
  UpsertVolunteerProfileRequest,
  VolunteerProfile,
} from '@sardisaathi/shared-contracts';
import { rankTasksForVolunteer } from '../domain/matching.js';
import { assertTaskTransition } from '../domain/state-machines.js';
import { recordAuditEvent } from '../lib/audit.js';
import { type AuthContext, requireRole } from '../lib/auth.js';
import { Errors } from '../lib/errors.js';
import type { EvidenceStorage } from '../lib/s3.js';
import {
  ConditionalCheckError,
  type DataStore,
  type StoreItem,
  type TransactOperation,
} from '../lib/store.js';

interface StoredVolunteer extends StoreItem, VolunteerProfile {}
interface StoredTask extends StoreItem, TaskRecord {}

export class VolunteersTasksService {
  constructor(
    private readonly store: DataStore,
    private readonly evidenceStorage?: EvidenceStorage,
  ) {}

  async upsertVolunteerProfile(
    req: UpsertVolunteerProfileRequest,
    auth: AuthContext,
  ): Promise<VolunteerProfile> {
    requireRole(auth, ['VOLUNTEER', 'ADMIN']);

    const volunteerId = auth.userId;
    const existing = await this.store.get<StoredVolunteer>(`VOLUNTEER#${volunteerId}`, 'PROFILE');
    const now = new Date().toISOString();

    const profile: StoredVolunteer = {
      PK: `VOLUNTEER#${volunteerId}`,
      SK: 'PROFILE',
      GSI1PK: 'VOLUNTEER_ALL',
      GSI1SK: `${req.areaId}#${volunteerId}`,
      GSI3PK: `AREA#${req.areaId}#VOLUNTEER`,
      GSI3SK: volunteerId,
      volunteerId,
      displayName:
        req.displayName ?? existing?.displayName ?? `Volunteer ${volunteerId.slice(0, 6)}`,
      areaId: req.areaId,
      available: req.available,
      skills: req.skills,
      resources: req.resources,
      radiusKm: req.radiusKm,
      activeTaskCount: existing?.activeTaskCount ?? 0,
      lat: req.lat,
      lng: req.lng,
      updatedAt: now,
    };

    await this.store.put(
      profile,
      existing
        ? [{ type: 'EQUALS', attr: 'activeTaskCount', value: existing.activeTaskCount }]
        : [{ type: 'NOT_EXISTS' }],
    );
    return profile;
  }

  async listNearbyVolunteers(
    auth: AuthContext,
    areaId?: string,
    includeOffDuty = false,
  ): Promise<VolunteerProfile[]> {
    requireRole(auth, ['ADMIN', 'NGO']);

    const items = areaId
      ? await this.store.queryGsi<StoredVolunteer>('GSI3', `AREA#${areaId}#VOLUNTEER`)
      : await this.store.queryGsi<StoredVolunteer>('GSI1', 'VOLUNTEER_ALL');

    return includeOffDuty ? items : items.filter((v) => v.available);
  }

  async setAvailability(auth: AuthContext, available: boolean): Promise<VolunteerProfile> {
    requireRole(auth, ['VOLUNTEER']);
    const pk = `VOLUNTEER#${auth.userId}`;
    if (!await this.store.get(pk, 'PROFILE')) throw Errors.notFound('Set up your shift preferences first.');
    return this.store.update<StoredVolunteer>(pk, 'PROFILE', {
      set: { available, updatedAt: new Date().toISOString() }, conditions: [{ type: 'EXISTS' }],
    });
  }

  async createTask(req: CreateTaskRequest, auth: AuthContext): Promise<TaskRecord> {
    requireRole(auth, ['ADMIN', 'NGO']);

    const now = new Date().toISOString();
    const taskId = `tsk-${crypto.randomUUID().slice(0, 10)}`;

    const task: StoredTask = {
      PK: `TASK#${taskId}`,
      SK: 'DETAILS',
      GSI2PK: 'TASK_STATUS#AVAILABLE',
      GSI2SK: `${now}#${taskId}`,
      GSI3PK: `AREA#${req.areaId}#TASK`,
      GSI3SK: `${now}#${taskId}`,
      taskId,
      taskType: req.taskType,
      incidentId: req.incidentId,
      donationId: req.donationId,
      shelterId: req.shelterId,
      areaId: req.areaId,
      title: req.title,
      instructions: req.instructions,
      needTypes: req.needTypes ?? [],
      priorityLevel: req.priorityLevel ?? 'MEDIUM',
      status: 'AVAILABLE',
      progressNotes: [
        {
          timestamp: now,
          actorId: auth.userId,
          note: 'Task created and opened for volunteer acceptance',
          status: 'AVAILABLE',
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    const ops: TransactOperation[] = [
      { op: 'PUT', item: task, conditions: [{ type: 'NOT_EXISTS' }] },
    ];
    if (req.incidentId) {
      const pk = 'INCIDENT#' + req.incidentId;
      const incident = await this.store.get<StoredIncident>(pk, 'DETAILS');
      if (!incident || incident.areaId !== req.areaId)
        throw Errors.validation('Select an incident in this area');
      if (incident.status !== 'ASSISTANCE_REQUIRED' || incident.sourceType !== 'VERIFIED_REPORT')
        throw Errors.conflict('Verify the report before dispatch');
      if (incident.assignedTaskId) throw Errors.conflict('This incident already has a task');
      task.priorityLevel = incident.priorityLevel;
      task.needTypes = incident.needTypes;
      ops.push(
        {
          op: 'UPDATE',
          pk,
          sk: 'DETAILS',
          set: { assignedTaskId: taskId, updatedAt: now },
          conditions: [
            { type: 'EQUALS', attr: 'status', value: 'ASSISTANCE_REQUIRED' },
            incident.assignedTaskId === ''
              ? { type: 'EQUALS', attr: 'assignedTaskId', value: '' }
              : { type: 'NOT_EXISTS_ATTR', attr: 'assignedTaskId' },
          ],
        },
        { op: 'PUT', item: { PK: pk, SK: 'TASK#' + taskId, taskId, createdAt: now } },
      );
    }
    if (req.donationId)
      ops.push({
        op: 'CHECK',
        pk: 'DONATION#' + req.donationId,
        sk: 'DETAILS',
        conditions: [
          { type: 'EQUALS', attr: 'areaId', value: req.areaId },
          { type: 'IN', attr: 'status', values: ['SUBMITTED', 'PENDING_VERIFICATION'] },
        ],
      });
    await this.store.transactWrite(ops);

    await recordAuditEvent(this.store, {
      actorId: auth.userId,
      actorRole: auth.role,
      action: 'TASK_CREATED',
      entityType: 'TASK',
      entityId: taskId,
      details: { incidentId: req.incidentId, areaId: req.areaId },
    });

    return task;
  }

  async listNearbyTasks(auth: AuthContext, areaId?: string): Promise<TaskRecord[]> {
    return (await this.taskBoard(auth, areaId)).items;
  }

  async taskBoard(auth: AuthContext, areaId?: string) {
    requireRole(auth, ['VOLUNTEER', 'ADMIN', 'NGO']);

    if (auth.role !== 'VOLUNTEER' && areaId)
      return { items: await this.store.queryGsi<StoredTask>('GSI3', 'AREA#' + areaId + '#TASK', undefined, {
        scanIndexForward: false,
      }) };
    const [volunteer, available, assigned] = await Promise.all([
      this.store.get<StoredVolunteer>(`VOLUNTEER#${auth.userId}`, 'PROFILE'),
      this.store.queryGsi<StoredTask>('GSI2', 'TASK_STATUS#AVAILABLE'),
      this.store.queryGsi<StoredTask>('GSI2', `VOLUNTEER#${auth.userId}#TASK`),
    ]);

    const mergedMap = new Map<string, StoredTask>();
    for (const task of available) {
      if (task.status === 'AVAILABLE' && (!areaId || task.areaId === areaId))
        mergedMap.set(task.taskId, task);
    }
    for (const task of assigned) {
      if (!['CANCELLED', 'COMPLETED'].includes(task.status))
        mergedMap.set(task.taskId, task);
    }

    return { items: rankTasksForVolunteer([...mergedMap.values()], volunteer), onDuty: volunteer?.available, dutyArea: volunteer?.areaId };
  }

  async getTask(taskId: string, auth: AuthContext): Promise<TaskRecord> {
    requireRole(auth, ['VOLUNTEER', 'ADMIN', 'NGO']);

    const task = await this.store.get<StoredTask>(`TASK#${taskId}`, 'DETAILS');
    if (!task) {
      throw Errors.notFound(`Task '${taskId}' not found`);
    }

    if (
      auth.role === 'VOLUNTEER' &&
      task.status !== 'AVAILABLE' &&
      task.assignedVolunteerId !== auth.userId
    ) {
      throw Errors.forbidden(
        'Volunteers may only inspect available tasks or their own assignments',
      );
    }

    let evidenceDownloadUrl: string | undefined;
    if (task.evidenceObjectKey && this.evidenceStorage) {
      evidenceDownloadUrl = await this.evidenceStorage.createPresignedDownloadUrl(
        task.evidenceObjectKey,
      );
    }

    return {
      ...task,
      evidenceDownloadUrl,
    };
  }

  /**
   * Conditional atomic claim: guarantees only ONE volunteer can accept an AVAILABLE task.
   * Requires explicitConfirmation=true (agents/UI cannot silently assign a volunteer).
   */
  async acceptTask(taskId: string, req: AcceptTaskRequest, auth: AuthContext): Promise<TaskRecord> {
    requireRole(auth, ['VOLUNTEER']);

    if (!req.explicitConfirmation) {
      throw Errors.validation(
        'Explicit volunteer confirmation is required before accepting a task',
      );
    }

    const existing = await this.store.get<StoredTask>(`TASK#${taskId}`, 'DETAILS');
    if (!existing) {
      throw Errors.notFound(`Task '${taskId}' not found`);
    }

    const now = new Date().toISOString();
    const updatedNotes = [
      ...existing.progressNotes,
      {
        timestamp: now,
        actorId: auth.userId,
        note: 'Volunteer explicitly accepted task',
        status: 'ACCEPTED' as const,
      },
    ];

    try {
      const volunteer = await this.store.get<StoredVolunteer>(
        'VOLUNTEER#' + auth.userId,
        'PROFILE',
      );
      if (volunteer && (!volunteer.available || volunteer.areaId !== existing.areaId))
        throw Errors.forbidden('Update your availability and area before accepting');
      const updated = await this.transition(
        existing,
        {
          status: 'ACCEPTED',
          assignedVolunteerId: auth.userId,
          acceptedAt: now,
          updatedAt: now,
          GSI2PK: 'VOLUNTEER#' + auth.userId + '#TASK',
          GSI2SK: now + '#' + taskId,
          progressNotes: updatedNotes,
        },
        'VOLUNTEER_ASSIGNED',
      );

      await recordAuditEvent(this.store, {
        actorId: auth.userId,
        actorRole: auth.role,
        action: 'TASK_ACCEPTED',
        entityType: 'TASK',
        entityId: taskId,
      });

      return updated;
    } catch (err) {
      if (err instanceof ConditionalCheckError) {
        throw Errors.conflict(
          'Task is no longer available and may have been claimed by another volunteer',
        );
      }
      throw err;
    }
  }

  async updateTaskStatus(
    taskId: string,
    req: UpdateTaskStatusRequest,
    auth: AuthContext,
  ): Promise<TaskRecord> {
    requireRole(auth, ['VOLUNTEER', 'ADMIN', 'NGO']);

    const current = await this.store.get<StoredTask>(`TASK#${taskId}`, 'DETAILS');
    if (!current) {
      throw Errors.notFound(`Task '${taskId}' not found`);
    }

    if (auth.role === 'VOLUNTEER' && current.assignedVolunteerId !== auth.userId) {
      throw Errors.forbidden('Only the assigned volunteer or Admin/NGO can update this task');
    }

    if (
      req.handoffBlockReason &&
      (auth.role !== 'VOLUNTEER' ||
        !isAssistanceHandoff(current) ||
        req.status !== 'REASSIGNMENT_REQUESTED')
    ) {
      throw Errors.validation('Only the assigned volunteer can report a blocked assistance handoff');
    }
    if (
      req.handoffBlockReason &&
      ['OTHER', 'PARTIAL_DELIVERY'].includes(req.handoffBlockReason) &&
      !req.note?.trim()
    ) {
      throw Errors.validation('Add a short note explaining what happened');
    }

    assertTaskTransition(current.status, req.status);

    const now = new Date().toISOString();
    const nextNotes = [
      ...current.progressNotes,
      {
        timestamp: now,
        actorId: auth.userId,
        note: req.note ?? (req.handoffBlockReason ? 'Handoff blocked' : `Status changed to ${req.status}`),
        status: req.status,
        ...(req.handoffBlockReason
          ? { handoff: { outcome: 'BLOCKED' as const, reason: req.handoffBlockReason } }
          : {}),
      },
    ];

    if (req.status === 'COMPLETED' && (auth.role === 'VOLUNTEER' || current.incidentId))
      throw Errors.forbidden(
        'Only coordinators can verify standalone tasks. Verify linked tasks on the incident.',
      );
    if (current.status === 'EVIDENCE_SUBMITTED' && auth.role === 'VOLUNTEER')
      throw Errors.forbidden('Evidence awaits review');
    const updated = await this.transition(
      current,
      {
        status: req.status,
        updatedAt: now,
        progressNotes: nextNotes,
        ...(req.resourceUsage ? { resourceUsage: req.resourceUsage } : {}),
      },
      req.status === 'CANCELLED'
        ? 'ASSISTANCE_REQUIRED'
        : req.status === 'IN_PROGRESS'
          ? 'IN_PROGRESS'
          : req.status === 'REASSIGNMENT_REQUESTED'
            ? current.status === 'ACCEPTED' ? 'VOLUNTEER_ASSIGNED' : 'IN_PROGRESS'
            : undefined,
    );

    await recordAuditEvent(this.store, {
      actorId: auth.userId,
      actorRole: auth.role,
      action: `TASK_STATUS_${req.status}`,
      entityType: 'TASK',
      entityId: taskId,
      details: { note: req.note },
    });

    return updated;
  }

  async completeTask(
    taskId: string,
    req: CompleteTaskRequest,
    auth: AuthContext,
  ): Promise<TaskRecord> {
    requireRole(auth, ['VOLUNTEER']);

    if (!/^evidence\/[\w/-]+\.(jpg|jpeg|png|webp)$/i.test(req.evidenceObjectKey)) {
      throw Errors.validation(
        'Completion evidence must reference a private S3 evidence/* object key',
      );
    }

    const current = await this.store.get<StoredTask>(`TASK#${taskId}`, 'DETAILS');
    if (!current) {
      throw Errors.notFound(`Task '${taskId}' not found`);
    }
    if (current.assignedVolunteerId !== auth.userId) {
      throw Errors.forbidden('Only the assigned volunteer can submit completion evidence');
    }

    assertTaskTransition(current.status, 'EVIDENCE_SUBMITTED');
    if (req.handoffDelivered) {
      if (!isAssistanceHandoff(current)) {
        throw Errors.validation('This handoff requires a linked assistance report');
      }
      if (req.evidenceObjectKey.startsWith('evidence/report/') ||
          req.evidenceObjectKey.startsWith('evidence/donation/') ||
          !(await this.evidenceStorage?.hasTaskPhoto(req.evidenceObjectKey))) {
        throw Errors.validation('Upload a handoff photo before submitting for review');
      }
      if (current.needTypes.includes('BLANKET')) {
        const quantities = req.resourceUsage?.filter(({ itemCategory }) => itemCategory === 'BLANKETS');
        const quantity = quantities?.[0];
        if (
          quantities?.length !== 1 ||
          !quantity ||
          quantity.unit !== 'pieces' ||
          !Number.isInteger(quantity.quantity) ||
          quantity.quantity < 1 ||
          quantity.quantity > 10000
        ) {
          throw Errors.validation('Record the number of blankets handed over');
        }
      }
    }

    const now = new Date().toISOString();
    const nextNotes = [
      ...current.progressNotes,
      {
        timestamp: now,
        actorId: auth.userId,
        note: req.note ?? (req.handoffDelivered
          ? 'Handoff reported; awaiting coordinator review'
          : 'Completion evidence submitted; awaiting Admin/NGO verification'),
        status: 'EVIDENCE_SUBMITTED' as const,
        ...(req.handoffDelivered ? { handoff: { outcome: 'DELIVERED' as const } } : {}),
      },
    ];

    const updated = await this.transition(
      current,
      {
        status: 'EVIDENCE_SUBMITTED',
        evidenceObjectKey: req.evidenceObjectKey,
        updatedAt: now,
        progressNotes: nextNotes,
        ...(req.resourceUsage ? { resourceUsage: req.resourceUsage } : {}),
      },
      'RESOLUTION_PENDING_VERIFICATION',
    );

    await recordAuditEvent(this.store, {
      actorId: auth.userId,
      actorRole: auth.role,
      action: 'TASK_EVIDENCE_SUBMITTED',
      entityType: 'TASK',
      entityId: taskId,
      details: { evidenceObjectKey: req.evidenceObjectKey },
    });

    return updated;
  }

  // Keep task, incident and volunteer load consistent, including concurrent cancellations.
  private async transition(
    task: StoredTask,
    changes: Partial<StoredTask>,
    incidentStatus?: StoredIncident['status'],
  ) {
    const claim = changes.status === 'ACCEPTED';
    if (claim && task.status !== 'AVAILABLE') throw Errors.conflict('Task already claimed');
    const ops: TransactOperation[] = [
      {
        op: 'UPDATE',
        pk: task.PK,
        sk: task.SK,
        set: changes,
        conditions: [
          { type: 'EQUALS', attr: 'status', value: task.status },
          ...(claim ? [{ type: 'NOT_EXISTS_ATTR' as const, attr: 'assignedVolunteerId' }] : []),
        ],
      },
    ];
    if (task.incidentId && incidentStatus)
      ops.push({
        op: 'UPDATE',
        pk: 'INCIDENT#' + task.incidentId,
        sk: 'DETAILS',
        set: {
          status: incidentStatus,
          coordinatorFollowUp: changes.status === 'REASSIGNMENT_REQUESTED',
          updatedAt: changes.updatedAt,
          ...(changes.status === 'CANCELLED' ? { assignedTaskId: '' } : {}),
          ...(changes.status === 'CANCELLED' && task.status === 'REASSIGNMENT_REQUESTED'
            ? { lastBlockedTaskId: task.taskId }
            : {}),
        },
        conditions: [
          { type: 'EQUALS', attr: 'assignedTaskId', value: task.taskId },
          {
            type: 'IN',
            attr: 'status',
            values: claim
              ? ['ASSISTANCE_REQUIRED']
              : [
                  'ASSISTANCE_REQUIRED',
                  'VOLUNTEER_ASSIGNED',
                  'IN_PROGRESS',
                  'RESOLUTION_PENDING_VERIFICATION',
                ],
          },
        ],
      });
    const id = changes.assignedVolunteerId ?? task.assignedVolunteerId;
    if (id && (claim || changes.status === 'CANCELLED' || changes.status === 'COMPLETED')) {
      const pk = 'VOLUNTEER#' + id;
      if (await this.store.get(pk, 'PROFILE'))
        ops.push({
          op: 'UPDATE',
          pk,
          sk: 'PROFILE',
          add: { activeTaskCount: claim ? 1 : -1 },
          set: { updatedAt: changes.updatedAt },
          conditions: claim
            ? [
                { type: 'EQUALS', attr: 'available', value: true },
                { type: 'EQUALS', attr: 'areaId', value: task.areaId },
              ]
            : [{ type: 'GTE', attr: 'activeTaskCount', value: 1 }],
        });
    }
    await this.store.transactWrite(ops);
    return { ...task, ...changes };
  }
}
