import type { IncidentNeedType, PriorityLevel, TaskStatus, TaskType } from './enums.js';

export interface VolunteerProfile {
  volunteerId: string;
  displayName: string;
  areaId: string;
  available: boolean;
  skills: string[];
  resources: string[];
  radiusKm: number;
  activeTaskCount: number;
  lat?: number;
  lng?: number;
  updatedAt: string;
  isSyntheticDemo?: boolean;
}

export interface UpsertVolunteerProfileRequest {
  displayName?: string;
  areaId: string;
  available: boolean;
  skills: string[];
  resources: string[];
  radiusKm: number;
  lat?: number;
  lng?: number;
}

export const HANDOFF_BLOCK_REASONS = {
  LOCATION_UNCLEAR: 'Could not find the location',
  RECIPIENT_UNAVAILABLE: 'Recipient unavailable',
  SUPPLIES_UNAVAILABLE: 'Supplies unavailable',
  PARTIAL_DELIVERY: 'Only some supplies were delivered',
  UNSAFE: 'Unsafe to continue',
  OTHER: 'Other',
} as const;

export type HandoffBlockReason = keyof typeof HANDOFF_BLOCK_REASONS;

export type HandoffOutcome =
  | { outcome: 'DELIVERED' }
  | { outcome: 'BLOCKED'; reason: HandoffBlockReason };

export interface TaskRecord {
  taskId: string;
  taskType: TaskType;
  incidentId?: string;
  donationId?: string;
  shelterId?: string;
  areaId: string;
  title: string;
  instructions: string;
  needTypes: IncidentNeedType[];
  priorityLevel: PriorityLevel;
  status: TaskStatus;
  assignedVolunteerId?: string;
  acceptedAt?: string;
  evidenceObjectKey?: string;
  evidenceDownloadUrl?: string;
  resourceUsage?: Array<{ itemCategory: string; quantity: number; unit: string }>;
  progressNotes: Array<{
    timestamp: string;
    actorId: string;
    note: string;
    status: TaskStatus;
    handoff?: HandoffOutcome;
  }>;
  createdAt: string;
  updatedAt: string;
  isSyntheticDemo?: boolean;
}

export function isAssistanceHandoff(task: Pick<TaskRecord, 'taskType' | 'incidentId'>): boolean {
  return task.taskType === 'ASSISTANCE' && Boolean(task.incidentId);
}

export interface CreateTaskRequest {
  taskType: TaskType;
  incidentId?: string;
  donationId?: string;
  shelterId?: string;
  areaId: string;
  title: string;
  instructions: string;
  needTypes?: IncidentNeedType[];
  priorityLevel?: PriorityLevel;
}

export interface AcceptTaskRequest {
  explicitConfirmation: boolean;
}

export interface UpdateTaskStatusRequest {
  status: 'IN_PROGRESS' | 'REASSIGNMENT_REQUESTED' | 'CANCELLED' | 'COMPLETED';
  handoffBlockReason?: HandoffBlockReason;
  note?: string;
  resourceUsage?: Array<{ itemCategory: string; quantity: number; unit: string }>;
}

export interface CompleteTaskRequest {
  handoffDelivered?: true;
  evidenceObjectKey: string;
  note?: string;
  resourceUsage?: Array<{ itemCategory: string; quantity: number; unit: string }>;
}
