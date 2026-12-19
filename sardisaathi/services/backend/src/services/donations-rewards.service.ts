import crypto from 'node:crypto';
import {
  DEMO_REWARDS_CATALOGUE_FIXTURE,
  type CreateDonationRequest,
  type CreateDonationResponse,
  type DonationDemandItem,
  type DonationOperationalView,
  type DonationPublicView,
  type DonationStatus,
  type RecordHandoverRequest,
  type RewardLedgerEntry,
  type RewardsBalanceResponse,
  type RewardsCatalogueResponse,
  type RewardsLedgerResponse,
  type VerifyDonationRequest,
  type VerifyDonationResponse,
} from '@sardisaathi/shared-contracts';
import { toOperationalDonationView, toPublicDonationView } from '../domain/privacy.js';
import {
  buildDonationRewardIdempotencyKey,
  calculateVerifiedSardiPoints,
  validateDonationItemsApproved,
} from '../domain/rewards-policy.js';
import { assertDonationTransition } from '../domain/state-machines.js';
import { recordAuditEvent } from '../lib/audit.js';
import {
  type AuthContext,
  generateTrackingToken,
  requireRole,
  verifyTrackingToken,
} from '../lib/auth.js';
import type { BackendConfig } from '../lib/config.js';
import { Errors } from '../lib/errors.js';
import type { EvidenceStorage } from '../lib/s3.js';
import {
  ConditionalCheckError,
  type DataStore,
  type StoreItem,
  type TransactOperation,
} from '../lib/store.js';

interface StoredDonation extends StoreItem {
  donationId: string;
  trackingTokenHash: string;
  donorId?: string;
  donorDisplayName?: string;
  donorContactOpsOnly?: string;
  photoObjectKey?: string;
  areaId: string;
  collectionZone: string;
  handoverMethod: CreateDonationRequest['handoverMethod'];
  items: CreateDonationRequest['items'];
  matchedDemandId?: string;
  status: DonationStatus;
  verifiedQuantityTotal?: number;
  pointsCredited?: number;
  rewardTransactionId?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  verificationNote?: string;
  evidenceObjectKey?: string;
  createdAt: string;
  updatedAt: string;
}

interface StoredDemand extends StoreItem, DonationDemandItem {}

interface StoredRewardAccount extends StoreItem {
  userId: string;
  currentBalance: number;
  lifetimeEarned: number;
  updatedAt: string;
}

interface StoredIdempotency extends StoreItem {
  idempotencyKey: string;
  donationId: string;
  rewardTransactionId?: string;
  pointsCredited: number;
  status: DonationStatus;
  verifiedAt: string;
}

export class DonationsRewardsService {
  constructor(
    private readonly store: DataStore,
    private readonly config: BackendConfig,
    private readonly evidenceStorage?: EvidenceStorage,
  ) {}

  async createDonation(
    req: CreateDonationRequest,
    auth: AuthContext,
  ): Promise<CreateDonationResponse> {
    validateDonationItemsApproved(req.items, req.notes);

    if (req.idempotencyKey) {
      const existingIdem = await this.store.get<StoreItem & { donationId: string }>(
        `IDEMPOTENCY#DONATION_CREATE#${auth.userId ?? 'anonymous'}#${req.idempotencyKey}`,
        'RECORD',
      );
      if (existingIdem) {
        const existingDonation = await this.store.get<StoredDonation>(
          `DONATION#${existingIdem.donationId}`,
          'DETAILS',
        );
        if (existingDonation) {
          return {
            donationId: existingDonation.donationId,
            trackingToken: 'ALREADY_ISSUED',
            status: existingDonation.status,
            pointsAwarded: 0,
            pointsNotice:
              'Registration alone does not earn SardiPoints. Points are credited once after authorised receipt verification.',
            matchedDemandId: existingDonation.matchedDemandId,
            createdAt: existingDonation.createdAt,
          };
        }
      }
    }

    const localDemand = await this.getDonationDemand(req.areaId);
    const matched = localDemand.find(
      (d) =>
        (!req.matchedDemandId || req.matchedDemandId === d.demandId) &&
        req.items.some((i) => i.category === d.category && i.unit === d.unit),
    );
    if (req.matchedDemandId && !matched)
      throw Errors.validation('Requested demand is unavailable or does not match these items');
    req = { ...req, matchedDemandId: matched?.demandId };
    const now = new Date().toISOString();
    const donationId = `don-${crypto.randomUUID().slice(0, 12)}`;
    const { rawToken, tokenHash } = generateTrackingToken(
      donationId,
      this.config.trackingTokenSecret,
    );

    const stored: StoredDonation = {
      PK: `DONATION#${donationId}`,
      SK: 'DETAILS',
      GSI1PK: 'DONATION_QUEUE',
      GSI1SK: `${now}#${donationId}`,
      GSI3PK: `AREA#${req.areaId}#DONATIONS`,
      GSI3SK: `${now}#${donationId}`,
      donationId,
      trackingTokenHash: tokenHash,
      donorId: auth.isAuthenticated ? auth.userId : undefined,
      donorDisplayName: req.donorDisplayName,
      donorContactOpsOnly: req.donorContactOpsOnly,
      photoObjectKey: req.photoObjectKey,
      areaId: req.areaId,
      collectionZone: req.collectionZone,
      handoverMethod: req.handoverMethod,
      items: req.items,
      matchedDemandId: req.matchedDemandId,
      status: 'SUBMITTED',
      createdAt: now,
      updatedAt: now,
    };

    const ops: TransactOperation[] = [
      { op: 'PUT', item: stored, conditions: [{ type: 'NOT_EXISTS' }] },
    ];

    if (req.idempotencyKey) {
      ops.push({
        op: 'PUT',
        item: {
          PK: `IDEMPOTENCY#DONATION_CREATE#${auth.userId ?? 'anonymous'}#${req.idempotencyKey}`,
          SK: 'RECORD',
          donationId,
          createdAt: now,
        },
        conditions: [{ type: 'NOT_EXISTS' }],
      });
    }

    if (auth.isAuthenticated && auth.userId) {
      ops.push({
        op: 'PUT',
        item: {
          PK: `USER#${auth.userId}`,
          SK: `DONATION#${now}#${donationId}`,
          donationId,
          status: 'SUBMITTED',
          createdAt: now,
        },
      });
    }

    await this.store.transactWrite(ops);

    return {
      donationId,
      trackingToken: rawToken,
      status: 'SUBMITTED',
      pointsAwarded: 0,
      pointsNotice:
        'Registration alone does not earn SardiPoints. Points are credited once after authorised receipt verification.',
      matchedDemandId: req.matchedDemandId,
      createdAt: now,
    };
  }

  async listDonations(
    auth: AuthContext,
    filters?: { areaId?: string; status?: DonationStatus },
  ): Promise<DonationOperationalView[]> {
    requireRole(auth, ['ADMIN', 'NGO']);

    const items = filters?.areaId
      ? await this.store.queryGsi<StoredDonation>(
          'GSI3',
          `AREA#${filters.areaId}#DONATIONS`,
          undefined,
          { scanIndexForward: false, limit: 100 },
        )
      : await this.store.queryGsi<StoredDonation>('GSI1', 'DONATION_QUEUE', undefined, {
          scanIndexForward: false,
          limit: 100,
        });

    const filtered = filters?.status ? items.filter((d) => d.status === filters.status) : items;
    return Promise.all(filtered.map(async d => ({
      ...toOperationalDonationView(d),
      photoUrl: d.photoObjectKey ? await this.evidenceStorage?.createPresignedDownloadUrl(d.photoObjectKey) : undefined,
    })));
  }

  async getDonation(
    donationId: string,
    auth: AuthContext,
    trackingToken?: string,
  ): Promise<DonationPublicView | DonationOperationalView> {
    const item = await this.store.get<StoredDonation>(`DONATION#${donationId}`, 'DETAILS');
    if (!item) {
      throw Errors.notFound(`Donation '${donationId}' not found`);
    }

    const isOps =
      auth.isAuthenticated && ['ADMIN', 'NGO', 'VOLUNTEER'].includes(auth.role);
    if (isOps || (auth.isAuthenticated && item.donorId === auth.userId)) {
      return toOperationalDonationView(item);
    }

    if (
      verifyTrackingToken(
        donationId,
        trackingToken,
        item.trackingTokenHash,
        this.config.trackingTokenSecret,
      )
    ) {
      return toPublicDonationView(item);
    }

    throw Errors.forbidden('Valid tracking token or authorised role is required to view donation');
  }

  async getDonationDemand(areaId?: string): Promise<DonationDemandItem[]> {
    const items = areaId
      ? await this.store.queryGsi<StoredDemand>('GSI3', `AREA#${areaId}#DEMAND`)
      : await this.store.queryGsi<StoredDemand>('GSI1', 'DEMAND_ALL');

    return items.filter((d) => d.verifiedDemand && d.neededQuantity > d.fulfilledQuantity);
  }

  async recordHandover(
    donationId: string,
    req: RecordHandoverRequest,
    auth: AuthContext,
  ): Promise<DonationOperationalView> {
    requireRole(auth, ['VOLUNTEER', 'ADMIN', 'NGO']);

    const current = await this.store.get<StoredDonation>(`DONATION#${donationId}`, 'DETAILS');
    if (!current) {
      throw Errors.notFound(`Donation '${donationId}' not found`);
    }

    if (!req.receivedAtCollectionPoint)
      throw Errors.validation('Confirm receipt at the collection point first');
    assertDonationTransition(current.status, 'PENDING_VERIFICATION');

    const now = new Date().toISOString();
    const changes = {
      status: 'PENDING_VERIFICATION' as const, handoverRecordedBy: auth.userId,
      handoverRecordedAt: now, updatedAt: now,
    };
    const writes: TransactOperation[] = [{
      op: 'UPDATE', pk: current.PK, sk: current.SK, set: changes,
      conditions: [{ type: 'EQUALS', attr: 'status', value: current.status }],
    }];
    if (auth.role === 'VOLUNTEER') {
      const assigned = await this.store.queryGsi('GSI2', `VOLUNTEER#${auth.userId}#TASK`);
      const task = assigned.find(row => row.donationId === donationId && row.status === 'IN_PROGRESS');
      if (!task) throw Errors.forbidden('An active pickup assignment is required for this handover.');
      writes.push({ op: 'CHECK', pk: task.PK, sk: task.SK, conditions: [
        { type: 'EQUALS', attr: 'assignedVolunteerId', value: auth.userId },
        { type: 'EQUALS', attr: 'status', value: 'IN_PROGRESS' },
        { type: 'EQUALS', attr: 'donationId', value: donationId },
      ] });
    }
    try {
      await this.store.transactWrite(writes);
    } catch (err) {
      if (err instanceof ConditionalCheckError) throw Errors.conflict('The assignment or donation status changed.');
      throw err;
    }

    await recordAuditEvent(this.store, {
      actorId: auth.userId,
      actorRole: auth.role,
      action: 'DONATION_HANDOVER_RECORDED',
      entityType: 'DONATION',
      entityId: donationId,
      details: { receivedAtCollectionPoint: req.receivedAtCollectionPoint, note: req.note },
    });

    return toOperationalDonationView({ ...current, ...changes });
  }

  /**
   * Authorised donation verification & atomic idempotent SardiPoints crediting.
   * Guarantees retries or concurrent verification requests cannot credit points twice.
   */
  async verifyDonation(
    donationId: string,
    req: VerifyDonationRequest,
    auth: AuthContext,
  ): Promise<VerifyDonationResponse> {
    requireRole(auth, ['ADMIN', 'NGO']);

    const verificationVersion = req.verificationVersion ?? 1;
    const idempotencyKey = buildDonationRewardIdempotencyKey(donationId, verificationVersion);

    // Fast idempotent replay check before running state checks
    const existingIdem = await this.store.get<StoredIdempotency>(
      `IDEMPOTENCY#${idempotencyKey}`,
      'RECORD',
    );
    if (existingIdem) {
      return {
        donationId,
        status: existingIdem.status,
        pointsCredited: existingIdem.pointsCredited,
        rewardTransactionId: existingIdem.rewardTransactionId,
        alreadyCredited: true,
        verifiedAt: existingIdem.verifiedAt,
      };
    }

    const current = await this.store.get<StoredDonation>(`DONATION#${donationId}`, 'DETAILS');
    if (!current) {
      throw Errors.notFound(`Donation '${donationId}' not found`);
    }

    if (current.status === 'REWARDED') {
      return {
        donationId,
        status: current.status,
        pointsCredited: current.pointsCredited ?? 0,
        rewardTransactionId: current.rewardTransactionId,
        alreadyCredited: true,
        verifiedAt: current.verifiedAt ?? current.updatedAt,
      };
    }

    if (current.donorId === auth.userId)
      throw Errors.forbidden('Someone else must verify your donation');
    const remaining = new Map<string, number>();
    for (const line of current.items)
      remaining.set(line.category, (remaining.get(line.category) ?? 0) + line.quantity);
    for (const line of req.verifiedItems) {
      const available = remaining.get(line.category);
      if (available === undefined || line.receivedQuantity > available)
        throw Errors.validation('Received items exceed the registered donation');
      remaining.set(line.category, available - line.receivedQuantity);
    }
    const incomplete = [...remaining.values()].some((qty) => qty > 0);
    if (req.decision !== 'REJECTED' && incomplete !== (req.decision === 'PARTIALLY_VERIFIED'))
      throw Errors.validation('Decision must match the received quantities');
    if (req.decision === 'REJECTED' && req.verifiedItems.some((item) => item.receivedQuantity))
      throw Errors.validation('Rejected donations cannot have approved quantities');

    const targetStatus: DonationStatus =
      req.decision === 'REJECTED'
        ? 'REJECTED'
        : req.decision === 'PARTIALLY_VERIFIED'
          ? 'PARTIALLY_VERIFIED'
          : 'VERIFIED';

    assertDonationTransition(current.status, targetStatus);

    const verifiedQuantityTotal = req.verifiedItems.reduce(
      (sum, item) => sum + Math.max(0, item.receivedQuantity),
      0,
    );

    if (req.decision !== 'REJECTED' && verifiedQuantityTotal <= 0) {
      throw Errors.validation(
        'Verified quantity must be greater than zero when approving a donation',
      );
    }

    const pointsToCredit =
      req.decision === 'REJECTED'
        ? 0
        : calculateVerifiedSardiPoints(req.verifiedItems, this.config);

    const now = new Date().toISOString();
    const shouldCreditAccount = Boolean(
      current.donorId && pointsToCredit > 0 && req.decision !== 'REJECTED',
    );
    const finalStatus: DonationStatus = shouldCreditAccount ? 'REWARDED' : targetStatus;
    const rewardTransactionId = shouldCreditAccount
      ? `rtx-${crypto.randomUUID().slice(0, 12)}`
      : undefined;

    const ops: TransactOperation[] = [
      {
        op: 'UPDATE',
        pk: `DONATION#${donationId}`,
        sk: 'DETAILS',
        set: {
          status: finalStatus,
          verifiedQuantityTotal,
          verifiedItems: req.verifiedItems,
          pointsCredited: shouldCreditAccount ? pointsToCredit : 0,
          rewardTransactionId,
          verifiedBy: auth.userId,
          verifiedAt: now,
          verificationNote: req.note,
          evidenceObjectKey: req.evidenceObjectKey,
          updatedAt: now,
        },
        conditions: [
          { type: 'EXISTS' },
          { type: 'IN', attr: 'status', values: ['SUBMITTED', 'PENDING_VERIFICATION'] },
        ],
      },
      {
        op: 'PUT',
        item: {
          PK: `IDEMPOTENCY#${idempotencyKey}`,
          SK: 'RECORD',
          idempotencyKey,
          donationId,
          rewardTransactionId,
          pointsCredited: shouldCreditAccount ? pointsToCredit : 0,
          status: finalStatus,
          verifiedAt: now,
        },
        conditions: [{ type: 'NOT_EXISTS' }],
      },
    ];

    if (current.matchedDemandId && targetStatus !== 'REJECTED') {
      const pk = 'DEMAND#' + current.matchedDemandId;
      const demand = await this.store.get<StoredDemand>(pk, 'DETAILS');
      if (demand?.verifiedDemand && demand.areaId === current.areaId) {
        const received = req.verifiedItems
          .filter((i) => i.category === demand.category)
          .reduce((n, i) => n + i.receivedQuantity, 0);
        const increment = Math.min(received, demand.neededQuantity - demand.fulfilledQuantity);
        if (increment > 0)
          ops.push({
            op: 'UPDATE',
            pk,
            sk: 'DETAILS',
            add: { fulfilledQuantity: increment },
            set: { updatedAt: now },
            conditions: [
              { type: 'EQUALS', attr: 'fulfilledQuantity', value: demand.fulfilledQuantity },
              { type: 'EQUALS', attr: 'verifiedDemand', value: true },
            ],
          });
      }
    }
    if (current.donorId)
      ops.push({
        op: 'UPDATE',
        pk: 'USER#' + current.donorId,
        sk: 'DONATION#' + current.createdAt + '#' + donationId,
        set: { status: finalStatus, donationId },
      });
    if (shouldCreditAccount && current.donorId && rewardTransactionId) {
      ops.push(
        {
          op: 'PUT',
          item: {
            PK: `USER#${current.donorId}`,
            SK: `REWARD#${now}#${rewardTransactionId}`,
            transactionId: rewardTransactionId,
            idempotencyKey,
            pointsDelta: pointsToCredit,
            reason: `Verified relief donation (${verifiedQuantityTotal} units received)`,
            sourceDonationId: donationId,
            verifiedBy: auth.userId,
            createdAt: now,
          },
          conditions: [{ type: 'NOT_EXISTS' }],
        },
        {
          op: 'UPDATE',
          pk: `USER#${current.donorId}`,
          sk: 'REWARDS#ACCOUNT',
          add: {
            currentBalance: pointsToCredit,
            lifetimeEarned: pointsToCredit,
          },
          set: {
            userId: current.donorId,
            updatedAt: now,
          },
        },
      );
    }

    try {
      await this.store.transactWrite(ops);
    } catch (err) {
      if (err instanceof ConditionalCheckError) {
        // Check if another concurrent request won the idempotency race
        const wonIdem = await this.store.get<StoredIdempotency>(
          `IDEMPOTENCY#${idempotencyKey}`,
          'RECORD',
        );
        if (wonIdem) {
          return {
            donationId,
            status: wonIdem.status,
            pointsCredited: wonIdem.pointsCredited,
            rewardTransactionId: wonIdem.rewardTransactionId,
            alreadyCredited: true,
            verifiedAt: wonIdem.verifiedAt,
          };
        }
        throw Errors.conflict('Donation could not be verified due to concurrent status change');
      }
      throw err;
    }

    await recordAuditEvent(this.store, {
      actorId: auth.userId,
      actorRole: auth.role,
      action: `DONATION_${finalStatus}`,
      entityType: 'DONATION',
      entityId: donationId,
      details: {
        verifiedQuantityTotal,
        pointsCredited: shouldCreditAccount ? pointsToCredit : 0,
        rewardTransactionId,
        idempotencyKey,
      },
    });

    return {
      donationId,
      status: finalStatus,
      pointsCredited: shouldCreditAccount ? pointsToCredit : 0,
      rewardTransactionId,
      alreadyCredited: false,
      verifiedAt: now,
    };
  }

  async getRewardsBalance(auth: AuthContext): Promise<RewardsBalanceResponse> {
    requireRole(auth, ['CITIZEN', 'VOLUNTEER', 'ADMIN', 'NGO']);

    const account = await this.store.get<StoredRewardAccount>(
      `USER#${auth.userId}`,
      'REWARDS#ACCOUNT',
    );
    const userDonations = await this.store.queryByPk<StoreItem & { status: DonationStatus }>(
      `USER#${auth.userId}`,
      'DONATION#',
    );
    const pendingCount = userDonations.filter((d) =>
      ['SUBMITTED', 'PENDING_VERIFICATION'].includes(d.status),
    ).length;

    return {
      userId: auth.userId,
      currentBalance: account?.currentBalance ?? 0,
      lifetimeEarned: account?.lifetimeEarned ?? 0,
      pendingDonationsCount: pendingCount,
      policyNote:
        'Prototype SardiPoints balance. Points are awarded only after authorised donation verification, are not cash, and have no monetary redemption value.',
      updatedAt: account?.updatedAt ?? new Date().toISOString(),
    };
  }

  async getRewardsLedger(auth: AuthContext): Promise<RewardsLedgerResponse> {
    requireRole(auth, ['CITIZEN', 'VOLUNTEER', 'ADMIN', 'NGO']);

    const account = await this.store.get<StoredRewardAccount>(
      `USER#${auth.userId}`,
      'REWARDS#ACCOUNT',
    );
    const entries = await this.store.queryByPk<StoreItem & RewardLedgerEntry>(
      `USER#${auth.userId}`,
      'REWARD#',
      { scanIndexForward: false },
    );

    return {
      userId: auth.userId,
      currentBalance: account?.currentBalance ?? 0,
      entries: entries.map((e) => ({
        transactionId: e.transactionId,
        idempotencyKey: e.idempotencyKey,
        pointsDelta: e.pointsDelta,
        reason: e.reason,
        sourceDonationId: e.sourceDonationId,
        verifiedBy: e.verifiedBy,
        createdAt: e.createdAt,
      })),
    };
  }

  getRewardsCatalogue(): RewardsCatalogueResponse {
    return {
      demoPolicyNotice:
        'All rewards shown are simulated hackathon demo items (demoOnly=true). SardiSaathi has no active commercial brand partnerships or coupon redemption.',
      items: DEMO_REWARDS_CATALOGUE_FIXTURE,
    };
  }
}
