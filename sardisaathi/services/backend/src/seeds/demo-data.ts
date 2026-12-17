import { DEMO_AREA_ID, DEMO_AREA_LABEL } from '@sardisaathi/shared-contracts';
import type { DataStore } from '../lib/store.js';

/**
 * Seeds clearly labelled synthetic demo shelters, verified demand, and a sample volunteer.
 * All records carry `isSyntheticDemo: true` and must never be presented as live data.
 */
export async function seedDemoData(store: DataStore): Promise<void> {
  const now = new Date().toISOString();

  await store.put({
    PK: 'SHELTER#shelter-kashmere-demo',
    SK: 'PROFILE',
    GSI1PK: 'SHELTER_ALL',
    GSI1SK: `${DEMO_AREA_ID}#shelter-kashmere-demo`,
    GSI3PK: `AREA#${DEMO_AREA_ID}#SHELTER`,
    GSI3SK: 'shelter-kashmere-demo',
    shelterId: 'shelter-kashmere-demo',
    name: 'Kashmere Gate Night Shelter (Demo)',
    areaId: DEMO_AREA_ID,
    approximateAddress: 'Near Kashmere Gate Metro Gate 3 (Synthetic Demo)',
    lat: 28.6675,
    lng: 77.2283,
    operatingStatus: 'OPEN',
    verified: true,
    capacityBeds: 50,
    occupiedBeds: 38,
    availableBeds: 12,
    amenities: ['blankets', 'hot-tea', 'first-aid-kit'],
    updatedAt: now,
    isSyntheticDemo: true,
  });

  await store.put({
    PK: 'SHELTER#shelter-kashmere-demo',
    SK: 'INVENTORY#BLANKETS',
    shelterId: 'shelter-kashmere-demo',
    itemCategory: 'BLANKETS',
    quantity: 14,
    unit: 'pieces',
    updatedAt: now,
    isSyntheticDemo: true,
  });

  await store.put({
    PK: 'DEMAND#demand-blankets-delhi-north',
    SK: 'DETAILS',
    GSI1PK: 'DEMAND_ALL',
    GSI1SK: `${DEMO_AREA_ID}#BLANKETS`,
    GSI3PK: `AREA#${DEMO_AREA_ID}#DEMAND`,
    GSI3SK: 'BLANKETS',
    demandId: 'demand-blankets-delhi-north',
    areaId: DEMO_AREA_ID,
    areaLabel: DEMO_AREA_LABEL,
    category: 'BLANKETS',
    neededQuantity: 40,
    fulfilledQuantity: 15,
    unit: 'pieces',
    urgency: 'CRITICAL',
    verifiedDemand: true,
    updatedAt: now,
    isSyntheticDemo: true,
  });

  await store.put({
    PK: 'VOLUNTEER#vol-demo-1',
    SK: 'PROFILE',
    GSI1PK: 'VOLUNTEER_ALL',
    GSI1SK: `${DEMO_AREA_ID}#vol-demo-1`,
    GSI3PK: `AREA#${DEMO_AREA_ID}#VOLUNTEER`,
    GSI3SK: 'vol-demo-1',
    volunteerId: 'vol-demo-1',
    displayName: 'Aarav (Synthetic Demo Volunteer)',
    areaId: DEMO_AREA_ID,
    available: true,
    skills: ['first-aid', 'hindi', 'outreach'],
    resources: ['scooter', '4-blankets'],
    radiusKm: 6,
    activeTaskCount: 0,
    lat: 28.671,
    lng: 77.224,
    updatedAt: now,
    isSyntheticDemo: true,
  });
}
