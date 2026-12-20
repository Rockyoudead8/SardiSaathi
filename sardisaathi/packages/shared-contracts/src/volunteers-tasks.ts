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
  progressNotes: Array<{ timestamp: string; actorId: string; note: string; status: TaskStatus }>;
  createdAt: string;
  updatedAt: string;
  isSyntheticDemo?: boolean;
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
  note?: string;
  resourceUsage?: Array<{ itemCategory: string; quantity: number; unit: string }>;
}

export interface CompleteTaskRequest {
  evidenceObjectKey: string;
  note?: string;
  resourceUsage?: Array<{ itemCategory: string; quantity: number; unit: string }>;
}
