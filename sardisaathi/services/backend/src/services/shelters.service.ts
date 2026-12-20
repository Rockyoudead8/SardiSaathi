import crypto from 'node:crypto';
import type {
  CreateShelterRequest,
  CreateShelterReservationRequest,
  ShelterInventoryItem,
  ShelterOperationalView,
  ShelterPublicView,
  ShelterRecommendation,
  ShelterReservation,
  UpdateShelterInventoryRequest,
  UpdateShelterRequest,
} from '@sardisaathi/shared-contracts';
import { recommendShelters } from '../domain/matching.js';
import { recordAuditEvent } from '../lib/audit.js';
import { type AuthContext, requireRole } from '../lib/auth.js';
import type { BackendConfig } from '../lib/config.js';
import { Errors } from '../lib/errors.js';
import { ConditionalCheckError, type DataStore, type StoreItem } from '../lib/store.js';

export interface StoredShelter extends StoreItem {
  shelterId: string;
  name: string;
  areaId: string;
  approximateAddress: string;
  lat: number;
  lng: number;
  operatingStatus: ShelterPublicView['operatingStatus'];
  verified: boolean;
  capacityBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  amenities: string[];
  publicPhone?: string | null;
  updatedAt: string;
  isSyntheticDemo?: boolean;
}

export interface StoredInventory extends StoreItem {
  shelterId: string;
  itemCategory: string;
  quantity: number;
  unit: string;
  updatedAt: string;
}

export async function readShelterInventories(store: DataStore, shelters: StoredShelter[]) {
  const inventory = new Map<string, StoredInventory[]>();
  // Bound concurrent DynamoDB queries even for an area with many shelters.
  const batchSize = 8;
  for (let offset = 0; offset < shelters.length; offset += batchSize) {
    await Promise.all(shelters.slice(offset, offset + batchSize).map(async ({ shelterId }) => {
      inventory.set(shelterId, await store.queryByPk<StoredInventory>(`SHELTER#${shelterId}`, 'INVENTORY#'));
    }));
  }
  return inventory;
}

function toPublicShelter(item: StoredShelter): ShelterPublicView {
  return {
    shelterId: item.shelterId,
    name: item.name,
    areaId: item.areaId,
    approximateAddress: item.approximateAddress,
    lat: item.lat,
    lng: item.lng,
    operatingStatus: item.operatingStatus,
    verified: item.verified,
    capacityBeds: item.capacityBeds,
    occupiedBeds: item.occupiedBeds,
    availableBeds: item.availableBeds,
    amenities: item.amenities,
    ...(item.publicPhone ? { publicPhone: item.publicPhone } : {}),
    updatedAt: item.updatedAt,
    isSyntheticDemo: item.isSyntheticDemo,
  };
}

export class SheltersService {
  constructor(
    private readonly store: DataStore,
    private readonly config: BackendConfig,
  ) {}

  async listShelters(
    auth: AuthContext,
    query?: {
      areaId?: string;
      lat?: number;
      lng?: number;
      requiredBeds?: number;
      needs?: string[];
    },
  ): Promise<{
    shelters: Array<ShelterPublicView | ShelterOperationalView>;
    recommendations?: ShelterRecommendation[];
  }> {
    const isOps =
      auth.isAuthenticated && ['ADMIN', 'NGO', 'VOLUNTEER'].includes(auth.role);

    const rawShelters = query?.areaId
      ? await this.store.queryGsi<StoredShelter>('GSI3', `AREA#${query.areaId}#SHELTER`)
      : await this.store.queryGsi<StoredShelter>('GSI1', 'SHELTER_ALL');

    const visible = isOps
      ? rawShelters
      : rawShelters.filter((s) => s.verified && s.operatingStatus !== 'CLOSED');

    const shelters: Array<ShelterPublicView | ShelterOperationalView> = [];
    const inventories = isOps ? await readShelterInventories(this.store, visible) : undefined;
    for (const s of visible) {
      const pub = toPublicShelter(s);
      if (inventories) {
        const invItems = inventories.get(s.shelterId) ?? [];
        const staleCutoffMs = Date.now() - this.config.staleInventoryHours * 3600 * 1000;
        const inventory: ShelterInventoryItem[] = invItems.map((i) => ({
          itemCategory: i.itemCategory,
          quantity: i.quantity,
          unit: i.unit,
          updatedAt: i.updatedAt,
          isStale: Date.parse(i.updatedAt) < staleCutoffMs,
        }));
        shelters.push({ ...pub, inventory });
      } else {
        shelters.push(pub);
      }
    }

    let recommendations: ShelterRecommendation[] | undefined;
    if (query?.lat !== undefined && query?.lng !== undefined) {
      recommendations = recommendShelters(
        visible.map(toPublicShelter),
        query.lat,
        query.lng,
        query.requiredBeds ?? 1,
        query.needs ?? [],
      );
    }

    return { shelters, recommendations };
  }

  async createShelter(
    req: CreateShelterRequest,
    auth: AuthContext,
  ): Promise<ShelterOperationalView> {
    requireRole(auth, ['ADMIN', 'NGO']);

    const categories = new Set<string>();
    for (const entry of req.initialInventory ?? []) {
      const category = entry.itemCategory.trim().toUpperCase();
      if (category.length < 2 || categories.has(category)) {
        throw Errors.validation('Each inventory category must be valid and listed only once');
      }
      categories.add(category);
    }
    const occupied = req.occupiedBeds ?? 0;
    if (occupied > req.capacityBeds || req.capacityBeds < 0 || occupied < 0) {
      throw Errors.validation('Occupied beds must be between 0 and capacityBeds');
    }

    const now = new Date().toISOString();
    const shelterId = `sh-${crypto.randomUUID().slice(0, 10)}`;
    const availableBeds = req.capacityBeds - occupied;
    const verified =
      auth.role === 'ADMIN' || auth.role === 'NGO' ? Boolean(req.verified ?? true) : false;

    const item: StoredShelter = {
      PK: `SHELTER#${shelterId}`,
      SK: 'PROFILE',
      GSI1PK: 'SHELTER_ALL',
      GSI1SK: `${req.areaId}#${shelterId}`,
      GSI3PK: `AREA#${req.areaId}#SHELTER`,
      GSI3SK: shelterId,
      shelterId,
      name: req.name,
      areaId: req.areaId,
      approximateAddress: req.approximateAddress,
      lat: req.lat,
      lng: req.lng,
      operatingStatus: req.operatingStatus ?? (availableBeds === 0 ? 'FULL' : 'OPEN'),
      verified,
      capacityBeds: req.capacityBeds,
      occupiedBeds: occupied,
      availableBeds,
      amenities: req.amenities ?? [],
      ...(req.publicPhone ? { publicPhone: req.publicPhone } : {}),
      updatedAt: now,
    };

    await this.store.put(item, [{ type: 'NOT_EXISTS' }]);

    const inventory: ShelterInventoryItem[] = [];
    for (const inv of req.initialInventory ?? []) {
      const cat = inv.itemCategory.trim().toUpperCase();
      await this.store.put({
        PK: `SHELTER#${shelterId}`,
        SK: `INVENTORY#${cat}`,
        shelterId,
        itemCategory: cat,
        quantity: inv.quantity,
        unit: inv.unit,
        updatedAt: now,
      });
      inventory.push({ itemCategory: cat, quantity: inv.quantity, unit: inv.unit, updatedAt: now });
    }

    await recordAuditEvent(this.store, {
      actorId: auth.userId,
      actorRole: auth.role,
      action: 'SHELTER_CREATED',
      entityType: 'SHELTER',
      entityId: shelterId,
    });

    return { ...toPublicShelter(item), inventory };
  }

  async updateShelter(
    shelterId: string,
    req: UpdateShelterRequest,
    auth: AuthContext,
  ): Promise<ShelterPublicView> {
    requireRole(auth, ['ADMIN', 'NGO']);

    if (req.verified !== undefined && !['ADMIN', 'NGO'].includes(auth.role)) {
      throw Errors.forbidden('Only Admin/NGO can verify a shelter');
    }

    const current = await this.store.get<StoredShelter>(`SHELTER#${shelterId}`, 'PROFILE');
    if (!current) {
      throw Errors.notFound(`Shelter '${shelterId}' not found`);
    }

    if (req.expectedUpdatedAt && req.expectedUpdatedAt !== current.updatedAt)
      throw Errors.conflict('Shelter changed since this form was opened. Refresh and retry.');
    const nextCapacity = req.capacityBeds ?? current.capacityBeds;
    const nextOccupied = req.occupiedBeds ?? current.occupiedBeds;
    if (nextCapacity < 0 || nextOccupied < 0 || nextOccupied > nextCapacity) {
      throw Errors.validation('occupiedBeds cannot exceed capacityBeds');
    }

    const nextAvailable = nextCapacity - nextOccupied;
    const now = new Date().toISOString();

    const updated = await this.store.update<StoredShelter>(`SHELTER#${shelterId}`, 'PROFILE', {
      set: {
        capacityBeds: nextCapacity,
        occupiedBeds: nextOccupied,
        availableBeds: nextAvailable,
        operatingStatus: req.operatingStatus ?? current.operatingStatus,
        verified: req.verified ?? current.verified,
        amenities: req.amenities ?? current.amenities,
        ...(req.publicPhone !== undefined ? { publicPhone: req.publicPhone } : {}),
        updatedAt: now,
      },
      conditions: [
        { type: 'EQUALS', attr: 'occupiedBeds', value: current.occupiedBeds },
        { type: 'EQUALS', attr: 'updatedAt', value: current.updatedAt },
      ],
    });

    await recordAuditEvent(this.store, {
      actorId: auth.userId,
      actorRole: auth.role,
      action: 'SHELTER_UPDATED',
      entityType: 'SHELTER',
      entityId: shelterId,
      details: { capacityBeds: nextCapacity, occupiedBeds: nextOccupied },
    });

    return toPublicShelter(updated);
  }

  async updateInventory(
    shelterId: string,
    req: UpdateShelterInventoryRequest,
    auth: AuthContext,
  ): Promise<ShelterInventoryItem> {
    requireRole(auth, ['ADMIN', 'NGO']);

    const shelter = await this.store.get<StoredShelter>(`SHELTER#${shelterId}`, 'PROFILE');
    if (!shelter) {
      throw Errors.notFound(`Shelter '${shelterId}' not found`);
    }

    const category = req.itemCategory.trim().toUpperCase();
    if (category.length < 2) throw Errors.validation('Enter an inventory category');
    const sk = `INVENTORY#${category}`;
    const now = new Date().toISOString();

    const existing = await this.store.get<StoredInventory>('SHELTER#' + shelterId, sk);
    if (
      (req.absoluteQuantity === undefined) === (req.quantityDelta === undefined) ||
      req.quantityDelta === 0
    )
      throw Errors.validation('Choose one stock adjustment or absolute count');
    if (existing && existing.unit !== req.unit)
      throw Errors.validation('Use existing units: ' + existing.unit);
    if (req.absoluteQuantity !== undefined) {
      if (req.absoluteQuantity < 0) {
        throw Errors.validation('Inventory quantity cannot be negative');
      }
      await this.store.put(
        {
          PK: `SHELTER#${shelterId}`,
          SK: sk,
          shelterId,
          itemCategory: category,
          quantity: req.absoluteQuantity,
          unit: req.unit,
          updatedAt: now,
        },
        existing
          ? [{ type: 'EQUALS', attr: 'quantity', value: existing.quantity }]
          : [{ type: 'NOT_EXISTS' }],
      );
      await recordAuditEvent(this.store, {
        actorId: auth.userId,
        actorRole: auth.role,
        action: 'SHELTER_INVENTORY_SET',
        entityType: 'SHELTER',
        entityId: shelterId,
        details: { category, absoluteQuantity: req.absoluteQuantity, reason: req.reason },
      });
      return {
        itemCategory: category,
        quantity: req.absoluteQuantity,
        unit: req.unit,
        updatedAt: now,
      };
    }

    const delta = req.quantityDelta ?? 0;

    if (!existing) {
      if (delta < 0) {
        throw Errors.conflict('Insufficient inventory to decrement');
      }
      await this.store.put(
        {
          PK: `SHELTER#${shelterId}`,
          SK: sk,
          shelterId,
          itemCategory: category,
          quantity: delta,
          unit: req.unit,
          updatedAt: now,
        },
        [{ type: 'NOT_EXISTS' }],
      );
      await recordAuditEvent(this.store, {
        actorId: auth.userId,
        actorRole: auth.role,
        action: 'SHELTER_INVENTORY_DELTA',
        entityType: 'SHELTER',
        entityId: shelterId,
        details: { category, delta, reason: req.reason },
      });
      return { itemCategory: category, quantity: delta, unit: req.unit, updatedAt: now };
    }

    try {
      const updated = await this.store.update<StoredInventory>(`SHELTER#${shelterId}`, sk, {
        add: { quantity: delta },
        set: { unit: req.unit, updatedAt: now },
        conditions:
          delta < 0
            ? [{ type: 'GTE', attr: 'quantity', value: Math.abs(delta) }]
            : [{ type: 'EXISTS' }],
      });

      await recordAuditEvent(this.store, {
        actorId: auth.userId,
        actorRole: auth.role,
        action: 'SHELTER_INVENTORY_DELTA',
        entityType: 'SHELTER',
        entityId: shelterId,
        details: { category, delta, newQuantity: updated.quantity, reason: req.reason },
      });

      return {
        itemCategory: category,
        quantity: updated.quantity,
        unit: updated.unit,
        updatedAt: now,
      };
    } catch (err) {
      if (err instanceof ConditionalCheckError) {
        throw Errors.conflict(`Insufficient '${category}' stock for requested decrement`);
      }
      throw err;
    }
  }

  /**
   * Atomic bed reservation using DynamoDB TransactWrite.
   * Re-checks verified status, operating status, and remaining capacity inside the transaction
   * to prevent overbooking under concurrent requests.
   */
  async reserveBeds(
    shelterId: string,
    req: CreateShelterReservationRequest,
    auth: AuthContext,
  ): Promise<ShelterReservation> {
    requireRole(auth, ['ADMIN', 'NGO', 'VOLUNTEER']);

    if (!Number.isInteger(req.bedsRequested) || req.bedsRequested <= 0) {
      throw Errors.validation('bedsRequested must be a positive integer');
    }

    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 4 * 3600 * 1000).toISOString();
    const reservationId = `res-${crypto.randomUUID().slice(0, 10)}`;

    const reservation: ShelterReservation = {
      reservationId,
      shelterId,
      incidentId: req.incidentId,
      bedsReserved: req.bedsRequested,
      status: 'CONFIRMED',
      createdBy: auth.userId,
      expiresAt,
      createdAt: now,
    };

    try {
      await this.store.transactWrite([
        {
          // Check the incident in the same transaction as the bed decrement.
          op: 'CHECK',
          pk: 'INCIDENT#' + req.incidentId,
          sk: 'DETAILS',
          conditions: [{
            type: 'IN',
            attr: 'status',
            values: [
              'REPORTED', 'TRIAGE', 'NEEDS_VERIFICATION', 'ASSISTANCE_REQUIRED',
              'VOLUNTEER_ASSIGNED', 'IN_PROGRESS', 'RESOLUTION_PENDING_VERIFICATION',
            ],
          }],
        },
        {
          op: 'PUT',
          item: {
            PK: 'INCIDENT#' + req.incidentId,
            SK: 'RESERVATION',
            reservationId,
            shelterId,
            expiresAt,
            ttlEpoch: Math.ceil(Date.parse(expiresAt) / 1000),
          },
          conditions: [{ type: 'NOT_EXISTS' }],
        },
        {
          op: 'UPDATE',
          pk: `SHELTER#${shelterId}`,
          sk: 'PROFILE',
          add: {
            occupiedBeds: req.bedsRequested,
            availableBeds: -req.bedsRequested,
          },
          set: { updatedAt: now },
          conditions: [
            { type: 'EXISTS' },
            { type: 'EQUALS', attr: 'verified', value: true },
            { type: 'IN', attr: 'operatingStatus', values: ['OPEN', 'LIMITED'] },
            {
              type: 'LTE_SUM_ATTR',
              leftAttr: 'occupiedBeds',
              addValue: req.bedsRequested,
              rightAttr: 'capacityBeds',
            },
            { type: 'GTE', attr: 'availableBeds', value: req.bedsRequested },
          ],
        },
        {
          op: 'PUT',
          item: {
            PK: `SHELTER#${shelterId}`,
            SK: `RESERVATION#${reservationId}`,
            ...reservation,
          },
          conditions: [{ type: 'NOT_EXISTS' }],
        },
      ]);
    } catch (err) {
      if (err instanceof ConditionalCheckError) {
        throw Errors.conflict(
          'Shelter reservation failed: check that the incident is active, has no reservation and the shelter has available beds',
        );
      }
      throw err;
    }

    await recordAuditEvent(this.store, {
      actorId: auth.userId,
      actorRole: auth.role,
      action: 'SHELTER_RESERVATION_CONFIRMED',
      entityType: 'SHELTER',
      entityId: shelterId,
      details: { reservationId, incidentId: req.incidentId, bedsReserved: req.bedsRequested },
    });

    return reservation;
  }
}
