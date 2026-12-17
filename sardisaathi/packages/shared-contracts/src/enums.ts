export type UserRole =
  | 'PUBLIC'
  | 'CITIZEN'
  | 'VOLUNTEER'
  | 'SHELTER_OPERATOR'
  | 'NGO'
  | 'ADMIN';

export type SourceType =
  | 'WEATHER_PROVIDER'
  | 'VERIFIED_REPORT'
  | 'UNVERIFIED_REPORT'
  | 'OPERATIONAL_RECORD'
  | 'SYSTEM_ESTIMATE';

export type IncidentStatus =
  | 'REPORTED'
  | 'TRIAGE'
  | 'NEEDS_VERIFICATION'
  | 'ASSISTANCE_REQUIRED'
  | 'VOLUNTEER_ASSIGNED'
  | 'IN_PROGRESS'
  | 'RESOLUTION_PENDING_VERIFICATION'
  | 'RESOLVED'
  | 'DUPLICATE'
  | 'CANCELLED'
  | 'UNABLE_TO_RESOLVE';

export type PriorityLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export type IncidentNeedType =
  | 'BLANKET'
  | 'SHELTER'
  | 'WARM_CLOTHING'
  | 'FOOD'
  | 'MEDICAL_EMERGENCY'
  | 'OTHER';

export type TaskType =
  | 'ASSISTANCE'
  | 'DONATION_PICKUP'
  | 'DONATION_DELIVERY'
  | 'SHELTER_TRANSFER';

export type TaskStatus =
  | 'AVAILABLE'
  | 'ACCEPTED'
  | 'IN_PROGRESS'
  | 'EVIDENCE_SUBMITTED'
  | 'COMPLETED'
  | 'REASSIGNMENT_REQUESTED'
  | 'CANCELLED';

export type DonationStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'PENDING_VERIFICATION'
  | 'PARTIALLY_VERIFIED'
  | 'VERIFIED'
  | 'REWARDED'
  | 'REJECTED'
  | 'CANCELLED';

/**
 * Approved relief supply categories only.
 * Medicines and regulated items are intentionally excluded.
 */
export type ApprovedDonationCategory =
  | 'BLANKETS'
  | 'JACKETS'
  | 'SWEATERS'
  | 'WARM_CLOTHING'
  | 'FOOD_PACKETS'
  | 'THERMAL_WEAR';

export type ItemCondition = 'NEW' | 'GENTLY_USED' | 'CLEAN_USABLE';

export type HandoverMethod = 'DROP_OFF' | 'PICKUP';

export type ShelterOperatingStatus = 'OPEN' | 'LIMITED' | 'FULL' | 'CLOSED';

export type ReservationStatus = 'CONFIRMED' | 'CHECKED_IN' | 'EXPIRED' | 'CANCELLED';

export type AlertLevel = 'INFO' | 'MODERATE' | 'HIGH' | 'SEVERE';
