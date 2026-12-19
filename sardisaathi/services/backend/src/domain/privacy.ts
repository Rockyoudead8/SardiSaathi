import type {
  DonationOperationalView,
  DonationPublicView,
  IncidentNeedType,
  IncidentStatus,
  OperationalIncidentView,
  PriorityLevel,
  PublicIncidentView,
  SourceType,
  VulnerabilitySignals,
} from '@sardisaathi/shared-contracts';
import type { StoreItem } from '../lib/store.js';

export interface StoredIncident extends StoreItem {
  incidentId: string;
  trackingTokenHash: string;
  areaId: string;
  approximateLocation: string;
  exactLandmarkOpsOnly?: string;
  approximateLat?: number;
  approximateLng?: number;
  needTypes: IncidentNeedType[];
  affectedCount: number;
  vulnerabilitySignals: VulnerabilitySignals;
  description: string;
  reporterContactOpsOnly?: string;
  status: IncidentStatus;
  priorityLevel: PriorityLevel;
  priorityScore: number;
  priorityReasons: string[];
  medicalEscalationRequired: boolean;
  possibleDuplicateIds: string[];
  sourceType: SourceType;
  sourceChannel: string;
  voiceAudioObjectKey?: string;
  photoObjectKey?: string;
  transcriptText?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  assignedTaskId?: string;
  lastBlockedTaskId?: string;
  coordinatorFollowUp?: boolean;
  createdAt: string;
  updatedAt: string;
  isSyntheticDemo?: boolean;
}

export function toPublicIncidentView(item: StoredIncident): PublicIncidentView {
  return {
    incidentId: item.incidentId,
    areaId: item.areaId,
    approximateLocation: item.approximateLocation,
    needTypes: item.needTypes,
    affectedCount: item.affectedCount,
    status: item.status,
    priorityLevel: item.priorityLevel,
    medicalEscalationRequired: item.medicalEscalationRequired,
    sourceType: item.sourceType,
    ...(item.coordinatorFollowUp ? { coordinatorFollowUp: true } : {}),
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

export function toOperationalIncidentView(
  item: StoredIncident,
  voiceAudioPresignedUrl?: string,
): OperationalIncidentView {
  return {
    ...toPublicIncidentView(item),
    exactLandmarkOpsOnly: item.exactLandmarkOpsOnly,
    approximateLat: item.approximateLat,
    approximateLng: item.approximateLng,
    vulnerabilitySignals: item.vulnerabilitySignals,
    description: item.description,
    priorityScore: item.priorityScore,
    priorityReasons: item.priorityReasons,
    possibleDuplicateIds: item.possibleDuplicateIds,
    verifiedBy: item.verifiedBy,
    verifiedAt: item.verifiedAt,
    assignedTaskId: item.assignedTaskId,
    voiceAudioPresignedUrl,
    transcriptText: item.transcriptText,
    isSyntheticDemo: item.isSyntheticDemo,
  };
}

export function toPublicDonationView(item: Record<string, unknown>): DonationPublicView {
  return {
    donationId: String(item.donationId),
    areaId: String(item.areaId),
    collectionZone: String(item.collectionZone),
    handoverMethod: item.handoverMethod as DonationPublicView['handoverMethod'],
    items: item.items as DonationPublicView['items'],
    status: item.status as DonationPublicView['status'],
    verifiedQuantityTotal:
      typeof item.verifiedQuantityTotal === 'number' ? item.verifiedQuantityTotal : undefined,
    pointsCredited: typeof item.pointsCredited === 'number' ? item.pointsCredited : undefined,
    createdAt: String(item.createdAt),
    updatedAt: String(item.updatedAt),
  };
}

export function toOperationalDonationView(item: Record<string, unknown>): DonationOperationalView {
  return {
    ...toPublicDonationView(item),
    donorId: typeof item.donorId === 'string' ? item.donorId : undefined,
    donorDisplayName:
      typeof item.donorDisplayName === 'string' ? item.donorDisplayName : undefined,
    matchedDemandId: typeof item.matchedDemandId === 'string' ? item.matchedDemandId : undefined,
    handoverRecordedBy:
      typeof item.handoverRecordedBy === 'string' ? item.handoverRecordedBy : undefined,
    handoverRecordedAt:
      typeof item.handoverRecordedAt === 'string' ? item.handoverRecordedAt : undefined,
    verifiedBy: typeof item.verifiedBy === 'string' ? item.verifiedBy : undefined,
    verifiedAt: typeof item.verifiedAt === 'string' ? item.verifiedAt : undefined,
    verificationNote:
      typeof item.verificationNote === 'string' ? item.verificationNote : undefined,
    evidenceObjectKey:
      typeof item.evidenceObjectKey === 'string' ? item.evidenceObjectKey : undefined,
    rewardTransactionId:
      typeof item.rewardTransactionId === 'string' ? item.rewardTransactionId : undefined,
    isSyntheticDemo: Boolean(item.isSyntheticDemo),
  };
}
