import type {
  IncidentNeedType,
  IncidentStatus,
  PriorityLevel,
  SourceType,
} from './enums.js';

export interface VulnerabilitySignals {
  elderly?: boolean;
  youngChild?: boolean;
  outdoorsExposed?: boolean;
  noWarmClothing?: boolean;
  suspectedMedicalEmergency?: boolean;
}

export interface CreateIncidentRequest {
  idempotencyKey?: string;
  areaId: string;
  approximateLocation: string;
  exactLandmarkOpsOnly?: string;
  approximateLat?: number;
  approximateLng?: number;
  needTypes: IncidentNeedType[];
  affectedCount?: number;
  vulnerabilitySignals?: VulnerabilitySignals;
  description: string;
  reporterContactOpsOnly?: string;
  language?: 'hi' | 'en' | 'hinglish';
  sourceChannel: 'WEB_FORM' | 'VOICE_AGENT' | 'CITIZEN_AGENT' | 'ADMIN_ENTRY';
  voiceAudioObjectKey?: string;
  photoObjectKey?: string;
  transcriptText?: string;
}

export interface PriorityAssessment {
  level: PriorityLevel;
  score: number;
  medicalEscalationRequired: boolean;
  reasons: string[];
  rulesetVersion: string;
}

export interface CreateIncidentResponse {
  incidentId: string;
  trackingToken: string;
  status: IncidentStatus;
  priority: PriorityAssessment;
  possibleDuplicateIds: string[];
  medicalEscalationNotice?: string;
  createdAt: string;
}

export interface PublicIncidentView {
  incidentId: string;
  areaId: string;
  approximateLocation: string;
  needTypes: IncidentNeedType[];
  affectedCount: number;
  status: IncidentStatus;
  priorityLevel: PriorityLevel;
  medicalEscalationRequired: boolean;
  sourceType: SourceType;
  coordinatorFollowUp?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OperationalIncidentView extends PublicIncidentView {
  exactLandmarkOpsOnly?: string;
  approximateLat?: number;
  approximateLng?: number;
  vulnerabilitySignals: VulnerabilitySignals;
  description: string;
  priorityScore: number;
  priorityReasons: string[];
  possibleDuplicateIds: string[];
  verifiedBy?: string;
  verifiedAt?: string;
  assignedTaskId?: string;
  lastBlockedTaskId?: string;
  voiceAudioPresignedUrl?: string;
  photoUrl?: string;
  transcriptText?: string;
  isSyntheticDemo?: boolean;
}

export interface UpdateIncidentStatusRequest {
  reviewedHandoffAt?: string;
  status: IncidentStatus;
  note?: string;
  evidenceObjectKey?: string;
}

export interface VerifyIncidentRequest {
  decision: 'VERIFY' | 'MARK_DUPLICATE' | 'ESCALATE_MEDICAL' | 'REJECT';
  duplicateOfIncidentId?: string;
  note?: string;
}
