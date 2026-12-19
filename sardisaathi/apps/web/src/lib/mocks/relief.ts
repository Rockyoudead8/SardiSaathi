import {
  DEMO_REWARDS_CATALOGUE_FIXTURE,
  isAssistanceHandoff,
  type AcceptTaskRequest,
  type CompleteTaskRequest,
  type CreateDonationRequest,
  type CreateIncidentRequest,
  type UpdateTaskStatusRequest,
  type UpsertVolunteerProfileRequest,
  type OperationalIncidentView,
  type DonationOperationalView,
  type HandoffOutcome,
} from '@sardisaathi/shared-contracts';
import type { SessionState } from '../auth/session';
import { MOCK_INCIDENTS, MOCK_DONATIONS, MOCK_TASKS, MOCK_VOLUNTEERS } from './admin.mock';

const tokens = new Map<string, string>();
const now = () => new Date().toISOString();
function issue(id: string) {
  const token = crypto.randomUUID();
  tokens.set(id, token);
  return token;
}
export const demoRelief = {
  async report(b: CreateIncidentRequest) {
    const incidentId = 'inc-' + crypto.randomUUID(),
      createdAt = now();
    const medical =
      b.needTypes.includes('MEDICAL_EMERGENCY') ||
      !!b.vulnerabilitySignals?.suspectedMedicalEmergency;
    const item: OperationalIncidentView = {
      ...b,
      photoUrl: b.photoObjectKey && 'https://local-s3-stub.invalid/' + b.photoObjectKey,
      incidentId,
      createdAt,
      updatedAt: createdAt,
      affectedCount: b.affectedCount ?? 1,
      vulnerabilitySignals: b.vulnerabilitySignals ?? {},
      sourceType: 'UNVERIFIED_REPORT',
      status: 'NEEDS_VERIFICATION',
      priorityLevel: medical ? 'CRITICAL' : 'MEDIUM',
      priorityScore: 0,
      priorityReasons: ['Demo only'],
      possibleDuplicateIds: [],
      medicalEscalationRequired: medical,
      isSyntheticDemo: true,
    };
    MOCK_INCIDENTS.unshift(item);
    return {
      incidentId,
      createdAt,
      status: item.status,
      trackingToken: issue(incidentId),
      possibleDuplicateIds: [],
      medicalEscalationNotice: medical ? 'Demo only. Call 112 now.' : undefined,
    };
  },
  async donate(s: SessionState, b: CreateDonationRequest) {
    const donationId = 'don-' + crypto.randomUUID(),
      createdAt = now();
    const item: DonationOperationalView = {
      ...b,
      photoUrl: b.photoObjectKey && 'https://local-s3-stub.invalid/' + b.photoObjectKey,
      donationId,
      createdAt,
      updatedAt: createdAt,
      status: 'SUBMITTED',
      donorId: s.userId,
      isSyntheticDemo: true,
    };
    MOCK_DONATIONS.unshift(item);
    return {
      donationId,
      createdAt,
      status: item.status,
      trackingToken: issue(donationId),
      matchedDemandId: b.matchedDemandId,
    };
  },
  async donation(id: string) {
    const d = MOCK_DONATIONS.find((x) => x.donationId === id);
    if (!d) throw Error('Donation unavailable');
    return { ...d };
  },
  async track(kind: string, id: string, token: string) {
    if (tokens.get(id) !== token) throw Error('Invalid reference or token.');
    if (kind === 'donations') {
      const d = await this.donation(id);
      return { donationId: id, areaId: d.areaId, collectionZone: d.collectionZone, handoverMethod: d.handoverMethod,
        items: d.items, status: d.status, verifiedQuantityTotal: d.verifiedQuantityTotal, pointsCredited: d.pointsCredited,
        createdAt: d.createdAt, updatedAt: d.updatedAt };
    }
    const i = MOCK_INCIDENTS.find((x) => x.incidentId === id);
    if (!i) throw Error('Report unavailable');
    return { incidentId: id, areaId: i.areaId, approximateLocation: i.approximateLocation, needTypes: i.needTypes,
      affectedCount: i.affectedCount, status: i.status, priorityLevel: i.priorityLevel, medicalEscalationRequired: i.medicalEscalationRequired,
      coordinatorFollowUp: i.coordinatorFollowUp,
      sourceType: i.sourceType, createdAt: i.createdAt, updatedAt: i.updatedAt };
  },
  async catalogue() {
    return { items: DEMO_REWARDS_CATALOGUE_FIXTURE };
  },
  async ledger(s: SessionState) {
    const entries = MOCK_DONATIONS.filter((d) => d.donorId === s.userId && d.pointsCredited).map(
      (d) => ({
        transactionId: d.donationId,
        sourceDonationId: d.donationId,
        createdAt: d.verifiedAt ?? d.updatedAt,
        pointsDelta: d.pointsCredited!,
        reason: 'Verified donation',
      }),
    );
    return { entries, currentBalance: entries.reduce((sum, e) => sum + e.pointsDelta, 0) };
  },
  async profile(s: SessionState, b: UpsertVolunteerProfileRequest) {
    const p = {
      ...b,
      volunteerId: s.userId!,
      displayName: b.displayName ?? s.displayName,
      activeTaskCount: MOCK_TASKS.filter(
        (t) => t.assignedVolunteerId === s.userId && !['CANCELLED', 'COMPLETED'].includes(t.status),
      ).length,
      updatedAt: now(),
      isSyntheticDemo: true,
    };
    const old = MOCK_VOLUNTEERS.find((v) => v.volunteerId === s.userId);
    if (old) Object.assign(old, p);
    else MOCK_VOLUNTEERS.push(p);
    return p;
  },
  async duty(s: SessionState, available: boolean) {
    const p = MOCK_VOLUNTEERS.find(v => v.volunteerId === s.userId);
    if (!p || s.role !== 'VOLUNTEER') throw Error('Set up your shift preferences first.');
    p.available = available;
    return p;
  },
  async task(
    s: SessionState,
    id: string,
    b: AcceptTaskRequest | UpdateTaskStatusRequest | CompleteTaskRequest,
  ) {
    const t = MOCK_TASKS.find((x) => x.taskId === id);
    if (!t) throw Error('Task unavailable');
    const incident = MOCK_INCIDENTS.find((i) => i.incidentId === t.incidentId);
    let handoff: HandoffOutcome | undefined;
    if ('explicitConfirmation' in b) {
      const profile = MOCK_VOLUNTEERS.find((v) => v.volunteerId === s.userId);
      if (profile && (!profile.available || profile.areaId !== t.areaId))
        throw Error('Check your availability and area.');
      if (!b.explicitConfirmation || t.status !== 'AVAILABLE')
        throw Error('Task no longer available.');
      t.assignedVolunteerId = s.userId;
      t.status = 'ACCEPTED';
      if (incident) incident.status = 'VOLUNTEER_ASSIGNED';
    } else {
      if (t.assignedVolunteerId !== s.userId || !['ACCEPTED', 'IN_PROGRESS'].includes(t.status))
        throw Error('Refresh your assignments.');
      if ('evidenceObjectKey' in b) {
        if (t.status !== 'IN_PROGRESS') throw Error('Start the task first.');
        if (b.handoffDelivered) {
          if (!isAssistanceHandoff(t)) throw Error('This handoff requires a linked assistance report.');
          if (t.needTypes.includes('BLANKET') && !b.resourceUsage?.some(
            (item) => item.itemCategory === 'BLANKETS' && Number.isInteger(item.quantity) && item.quantity > 0,
          )) throw Error('Record the number of blankets handed over.');
          handoff = { outcome: 'DELIVERED' };
        }
        t.evidenceObjectKey = b.evidenceObjectKey;
        t.resourceUsage = b.resourceUsage;
        t.status = 'EVIDENCE_SUBMITTED';
        if (incident) incident.status = 'RESOLUTION_PENDING_VERIFICATION';
      } else {
        if (b.handoffBlockReason) {
          if (!isAssistanceHandoff(t) || b.status !== 'REASSIGNMENT_REQUESTED')
            throw Error('This task cannot record a blocked handoff.');
          if (['OTHER', 'PARTIAL_DELIVERY'].includes(b.handoffBlockReason) && !b.note?.trim())
            throw Error('Add a short note explaining what happened.');
          handoff = { outcome: 'BLOCKED', reason: b.handoffBlockReason };
        }
        t.status = b.status;
        if (incident && b.status === 'IN_PROGRESS') incident.status = b.status;
      }
    }
    t.updatedAt = now();
    if (incident) {
      incident.updatedAt = t.updatedAt;
      incident.coordinatorFollowUp = t.status === 'REASSIGNMENT_REQUESTED';
    }
    t.progressNotes.push({
      timestamp: t.updatedAt,
      note: ('note' in b && b.note) || t.status,
      actorId: s.userId!,
      status: t.status,
      ...(handoff ? { handoff } : {}),
    });
    return { ...t };
  },
};
