import type { DonationStatus, IncidentStatus, TaskStatus } from '@sardisaathi/shared-contracts';
import { Errors } from '../lib/errors.js';

const INCIDENT_TRANSITIONS: Record<IncidentStatus, IncidentStatus[]> = {
  REPORTED: ['TRIAGE', 'NEEDS_VERIFICATION', 'ASSISTANCE_REQUIRED', 'DUPLICATE', 'CANCELLED'],
  TRIAGE: ['NEEDS_VERIFICATION', 'ASSISTANCE_REQUIRED', 'VOLUNTEER_ASSIGNED', 'DUPLICATE', 'CANCELLED', 'UNABLE_TO_RESOLVE'],
  NEEDS_VERIFICATION: ['ASSISTANCE_REQUIRED', 'DUPLICATE', 'CANCELLED', 'UNABLE_TO_RESOLVE'],
  ASSISTANCE_REQUIRED: ['VOLUNTEER_ASSIGNED', 'IN_PROGRESS', 'CANCELLED', 'UNABLE_TO_RESOLVE'],
  VOLUNTEER_ASSIGNED: ['IN_PROGRESS', 'ASSISTANCE_REQUIRED', 'CANCELLED', 'UNABLE_TO_RESOLVE'],
  IN_PROGRESS: ['RESOLUTION_PENDING_VERIFICATION', 'ASSISTANCE_REQUIRED', 'UNABLE_TO_RESOLVE'],
  RESOLUTION_PENDING_VERIFICATION: ['RESOLVED', 'IN_PROGRESS', 'UNABLE_TO_RESOLVE'],
  RESOLVED: [],
  DUPLICATE: [],
  CANCELLED: [],
  UNABLE_TO_RESOLVE: ['ASSISTANCE_REQUIRED'],
};

const TASK_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  AVAILABLE: ['ACCEPTED', 'CANCELLED'],
  ACCEPTED: ['IN_PROGRESS', 'REASSIGNMENT_REQUESTED', 'CANCELLED'],
  IN_PROGRESS: ['EVIDENCE_SUBMITTED', 'REASSIGNMENT_REQUESTED', 'CANCELLED'],
  EVIDENCE_SUBMITTED: ['COMPLETED', 'IN_PROGRESS'],
  COMPLETED: [],
  REASSIGNMENT_REQUESTED: ['AVAILABLE', 'CANCELLED'],
  CANCELLED: [],
};

const DONATION_TRANSITIONS: Record<DonationStatus, DonationStatus[]> = {
  DRAFT: ['SUBMITTED', 'CANCELLED'],
  SUBMITTED: ['PENDING_VERIFICATION', 'VERIFIED', 'PARTIALLY_VERIFIED', 'REJECTED', 'CANCELLED'],
  PENDING_VERIFICATION: ['VERIFIED', 'PARTIALLY_VERIFIED', 'REJECTED', 'CANCELLED'],
  PARTIALLY_VERIFIED: ['REWARDED', 'VERIFIED'],
  VERIFIED: ['REWARDED'],
  REWARDED: [],
  REJECTED: [],
  CANCELLED: [],
};

export function assertIncidentTransition(from: IncidentStatus, to: IncidentStatus): void {
  if (!INCIDENT_TRANSITIONS[from].includes(to)) {
    throw Errors.invalidStateTransition(
      `Cannot transition incident from '${from}' to '${to}'`,
      { from, to },
    );
  }
}

export function assertTaskTransition(from: TaskStatus, to: TaskStatus): void {
  if (!TASK_TRANSITIONS[from].includes(to)) {
    throw Errors.invalidStateTransition(
      `Cannot transition task from '${from}' to '${to}'`,
      { from, to },
    );
  }
}

export function assertDonationTransition(from: DonationStatus, to: DonationStatus): void {
  if (!DONATION_TRANSITIONS[from].includes(to)) {
    throw Errors.invalidStateTransition(
      `Cannot transition donation from '${from}' to '${to}'`,
      { from, to },
    );
  }
}
