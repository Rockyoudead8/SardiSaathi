import type {
  ApprovedDonationCategory,
  DonationStatus,
  HandoverMethod,
  ItemCondition,
} from './enums.js';

export interface DonationLineItem {
  category: ApprovedDonationCategory;
  quantity: number;
  unit: string;
  condition: ItemCondition;
}

export interface CreateDonationRequest {
  areaId: string;
  collectionZone: string;
  handoverMethod: HandoverMethod;
  items: DonationLineItem[];
  matchedDemandId?: string;
  donorDisplayName?: string;
  donorContactOpsOnly?: string;
  photoObjectKey?: string;
  notes?: string;
  idempotencyKey?: string;
}

export interface CreateDonationResponse {
  donationId: string;
  trackingToken: string;
  status: DonationStatus;
  pointsAwarded: 0;
  pointsNotice: string;
  matchedDemandId?: string;
  createdAt: string;
}

export interface DonationPublicView {
  donationId: string;
  areaId: string;
  collectionZone: string;
  handoverMethod: HandoverMethod;
  items: DonationLineItem[];
  status: DonationStatus;
  verifiedQuantityTotal?: number;
  pointsCredited?: number;
  createdAt: string;
  updatedAt: string;
}

export interface DonationOperationalView extends DonationPublicView {
  photoUrl?: string;
  donorId?: string;
  donorDisplayName?: string;
  matchedDemandId?: string;
  handoverRecordedBy?: string;
  handoverRecordedAt?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  verificationNote?: string;
  evidenceObjectKey?: string;
  rewardTransactionId?: string;
  isSyntheticDemo?: boolean;
}

export interface DonationDemandItem {
  demandId: string;
  areaId: string;
  areaLabel: string;
  category: ApprovedDonationCategory;
  neededQuantity: number;
  fulfilledQuantity: number;
  unit: string;
  urgency: 'MODERATE' | 'HIGH' | 'CRITICAL';
  verifiedDemand: boolean;
  updatedAt: string;
  isSyntheticDemo?: boolean;
}

export interface RecordHandoverRequest {
  note?: string;
  receivedAtCollectionPoint: boolean;
}

export interface VerifyDonationRequest {
  decision: 'VERIFIED' | 'PARTIALLY_VERIFIED' | 'REJECTED';
  verifiedItems: Array<{
    category: ApprovedDonationCategory;
    receivedQuantity: number;
    condition: ItemCondition;
  }>;
  evidenceObjectKey?: string;
  note?: string;
  verificationVersion?: number;
}

export interface VerifyDonationResponse {
  donationId: string;
  status: DonationStatus;
  pointsCredited: number;
  rewardTransactionId?: string;
  alreadyCredited: boolean;
  verifiedAt: string;
}

export interface RewardsBalanceResponse {
  userId: string;
  currentBalance: number;
  lifetimeEarned: number;
  pendingDonationsCount: number;
  policyNote: string;
  updatedAt: string;
}

export interface RewardLedgerEntry {
  transactionId: string;
  idempotencyKey: string;
  pointsDelta: number;
  reason: string;
  sourceDonationId?: string;
  verifiedBy: string;
  createdAt: string;
}

export interface RewardsLedgerResponse {
  userId: string;
  currentBalance: number;
  entries: RewardLedgerEntry[];
}

export interface RewardCatalogueItem {
  rewardId: string;
  title: string;
  description: string;
  pointsCost: number;
  demoOnly: true;
  redeemable: false;
  disclaimer: string;
}

export interface RewardsCatalogueResponse {
  demoPolicyNotice: string;
  items: RewardCatalogueItem[];
}
