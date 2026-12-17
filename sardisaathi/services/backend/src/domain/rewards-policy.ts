import type { ApprovedDonationCategory, ItemCondition } from '@sardisaathi/shared-contracts';
import type { BackendConfig } from '../lib/config.js';
import { Errors } from '../lib/errors.js';

const APPROVED_CATEGORIES = new Set<ApprovedDonationCategory>([
  'BLANKETS',
  'JACKETS',
  'SWEATERS',
  'WARM_CLOTHING',
  'FOOD_PACKETS',
  'THERMAL_WEAR',
]);

const RESTRICTED_KEYWORDS = [
  'medicine',
  'tablet',
  'capsule',
  'syrup',
  'insulin',
  'antibiotic',
  'prescription',
  'drug',
  'syringe',
  'cash',
  'money',
];

export function validateDonationItemsApproved(
  items: Array<{ category: string; quantity: number }>,
  notes?: string,
): void {
  const noteLower = (notes ?? '').toLowerCase();
  for (const kw of RESTRICTED_KEYWORDS) {
    if (noteLower.includes(kw)) {
      throw Errors.restrictedItem(
        'Medicines, regulated items, and cash cannot be registered through the generic donation flow',
        { keyword: kw },
      );
    }
  }

  for (const item of items) {
    if (!APPROVED_CATEGORIES.has(item.category as ApprovedDonationCategory)) {
      throw Errors.restrictedItem(
        `Donation category '${item.category}' is not in the approved relief supply list`,
        { category: item.category },
      );
    }
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw Errors.validation('Donation item quantity must be a positive integer');
    }
  }
}

const CONDITION_MULTIPLIER: Record<ItemCondition, number> = {
  NEW: 1.2,
  GENTLY_USED: 1.0,
  CLEAN_USABLE: 0.9,
};

/**
 * Deterministic prototype SardiPoints calculation based only on verified received quantities.
 * Registration alone earns 0 points. Points are not cash.
 */
export function calculateVerifiedSardiPoints(
  verifiedItems: Array<{
    category: ApprovedDonationCategory;
    receivedQuantity: number;
    condition: ItemCondition;
  }>,
  config: BackendConfig,
): number {
  let total = 0;
  for (const item of verifiedItems) {
    if (item.receivedQuantity <= 0) continue;
    const base = config.prototypePointsPerUnit[item.category] ?? 0;
    const mult = CONDITION_MULTIPLIER[item.condition] ?? 1.0;
    total += Math.round(base * item.receivedQuantity * mult);
  }
  return total;
}

export function buildDonationRewardIdempotencyKey(
  donationId: string,
  verificationVersion = 1,
): string {
  return `DONATION_VERIFIED#${donationId}#v${verificationVersion}`;
}
