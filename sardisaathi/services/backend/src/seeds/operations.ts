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
  for (const [name, zone, beds, occupied, lat, lng] of [
    ['Model Town Winter Hall', areaId, 32, 22, 28.704, 77.194],
    ['Daryaganj Community Room', 'delhi-central-demo', 26, 18, 28.644, 77.242],
    ['Mayur Vihar Relief Hall', 'delhi-east-demo', 36, 14, 28.606, 77.294],
    ['Sector 18 Winter Shelter', 'noida-sector18-demo', 24, 12, 28.571, 77.323],
  ] as const) {
    const shelter = await runtime.shelters.createShelter({
      areaId: zone, name: name + ' (Demo)', approximateAddress: name + ' collection desk (Demo)',
      capacityBeds: beds, occupiedBeds: occupied, verified: true, lat, lng,
    }, admin);
    await runtime.volunteersTasks.createTask({
      areaId: zone, shelterId: shelter.shelterId, taskType: 'DONATION_DELIVERY',
      title: 'Deliver bedding to ' + name, instructions: 'Collect clean bedding at the relief desk and check in at reception.',
      needTypes: ['BLANKET'],
    }, admin);
  }
  for (const [title, taskType] of [
    ['Escort a family to the shelter desk', 'SHELTER_TRANSFER'],
    ['Pack winter kits at the collection desk', 'ASSISTANCE'],
  ] as const) {
    const job = await runtime.volunteersTasks.createTask({
      areaId, title, taskType, instructions: 'Check in with the Civil Lines coordinator before starting.',
    }, admin);
    await runtime.volunteersTasks.acceptTask(job.taskId, { explicitConfirmation: true }, vol);
  }
  const gift = await runtime.donationsRewards.createDonation({
    areaId, handoverMethod: 'DROP_OFF', collectionZone: 'Winter clothing drive (Demo)',
    items: [{ category: 'JACKETS', quantity: 6, unit: 'pieces', condition: 'NEW' }],
  }, donor);
  await runtime.donationsRewards.recordHandover(gift.donationId, { receivedAtCollectionPoint: true }, admin);
  await runtime.donationsRewards.verifyDonation(gift.donationId, {
    decision: 'VERIFIED', verifiedItems: [{ category: 'JACKETS', receivedQuantity: 6, condition: 'NEW' }],
  }, admin);
}
