import type { BackendRuntime } from '../handlers/runtime.js';
import type { AuthContext } from '../lib/auth.js';
import { DEMO_AREA_ID as areaId } from '@sardisaathi/shared-contracts';

export async function seedOperations(runtime: BackendRuntime) {
  const admin: AuthContext = {
    role: 'ADMIN',
    userId: 'admin-demo-1',
    groups: [],
    isAuthenticated: true,
    source: 'LOCAL_DEV_HEADER',
  };
  const donor: AuthContext = { ...admin, role: 'CITIZEN', userId: 'citizen-demo-1' };
  const vol: AuthContext = { ...admin, role: 'VOLUNTEER', userId: 'vol-demo-1' };
  const places = [
    [
      'Kashmere Gate metro',
      'An older person outside the metro needs shelter and a blanket.',
      28.6672,
      77.2289,
    ],
    ['ISBT Ring Road', 'Three people need warm clothing and food packets.', 28.6705, 77.226],
    ['Civil Lines', 'A family is waiting outside for transport to a shelter.', 28.677, 77.223],
    ['Model Town', 'Two people need food packets.', 28.703, 77.193],
  ] as const;
  for (const [
    i,
    [approximateLocation, description, approximateLat, approximateLng],
  ] of places.entries()) {
    const { incidentId } = await runtime.incidents.createIncident(
      {
        areaId,
        approximateLocation,
        approximateLat,
        approximateLng,
        description,
        sourceChannel: 'WEB_FORM',
        affectedCount: [1, 3, 4, 2][i],
        needTypes:
          i === 0
            ? ['SHELTER', 'BLANKET']
            : i === 1
              ? ['WARM_CLOTHING', 'FOOD']
              : i === 2
                ? ['SHELTER']
                : ['FOOD'],
        vulnerabilitySignals: {
          elderly: i === 0,
          outdoorsExposed: i !== 3,
          noWarmClothing: i === 0,
          youngChild: i === 2,
        },
      },
      donor,
    );
    if (i === 1 || i === 2)
      await runtime.incidents.verifyIncident(incidentId, { decision: 'VERIFY' }, admin);
    if (i === 1)
      await runtime.volunteersTasks.createTask(
        {
          areaId,
          taskType: 'ASSISTANCE',
          incidentId,
          title: 'Deliver food and warm clothing',
          instructions: 'Coordinate with the collection desk.',
        },
        admin,
      );
  }
  for (const [i, name] of ['Neha Kapoor', 'Imran Ali', 'Priya Singh'].entries())
    await runtime.volunteersTasks.upsertVolunteerProfile(
      {
        areaId,
        displayName: name,
        available: true,
        radiusKm: 6,
        skills: ['Hindi', 'Outreach'],
        resources: [i ? 'Blankets' : 'Transport'],
        lat: 28.693 - i * 0.013,
        lng: 77.218 + i * 0.01,
      },
      { ...vol, userId: 'vol-demo-' + (i + 2) },
    );
  await runtime.shelters.createShelter(
    {
      areaId,
      name: 'Civil Lines Community Hall',
      approximateAddress: 'Near Vidhan Sabha metro',
      lat: 28.687,
      lng: 77.222,
      capacityBeds: 40,
      occupiedBeds: 26,
      verified: true,
      initialInventory: [{ itemCategory: 'FOOD_PACKETS', quantity: 12, unit: 'packets' }],
    },
    admin,
  );
  for (const handoverMethod of ['DROP_OFF', 'PICKUP'] as const) {
    const { donationId } = await runtime.donationsRewards.createDonation(
      {
        areaId,
        collectionZone: handoverMethod === 'DROP_OFF' ? 'Kashmere Gate' : 'Civil Lines',
        donorDisplayName: 'Meera',
        handoverMethod,
        items: [{ category: 'BLANKETS', quantity: 4, unit: 'pieces', condition: 'NEW' }],
      },
      donor,
    );
    if (handoverMethod === 'DROP_OFF')
      await runtime.donationsRewards.recordHandover(
        donationId,
        { receivedAtCollectionPoint: true },
        admin,
      );
  }
}
