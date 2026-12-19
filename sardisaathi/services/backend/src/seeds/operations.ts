import type { BackendRuntime } from '../handlers/runtime.js';
import type { AuthContext } from '../lib/auth.js';
import { DEMO_AREA_ID as areaId } from '@sardisaathi/shared-contracts';

const admin: AuthContext = {
  role: 'ADMIN',
  userId: 'admin-demo-1',
  groups: [],
  isAuthenticated: true,
  source: 'LOCAL_DEV_HEADER',
};

export async function seedDemoDirectory(runtime: BackendRuntime) {
  const vol: AuthContext = { ...admin, role: 'VOLUNTEER', userId: 'vol-demo-1' };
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
  const shelters = [];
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
    shelters.push({ shelterId: shelter.shelterId, name, zone });
  }
  return shelters;
}

export async function seedExampleHandoff(runtime: BackendRuntime) {
  const { incidentId } = await runtime.incidents.createIncident(
    {
      areaId,
      approximateLocation: 'Demo community hall (Example)',
      description: 'Sample request for two blankets to demonstrate volunteer handoff and coordinator review.',
      sourceChannel: 'ADMIN_ENTRY',
      affectedCount: 1,
      needTypes: ['BLANKET'],
    },
    admin,
  );
  await runtime.incidents.verifyIncident(incidentId, { decision: 'VERIFY' }, admin);
  const { taskId } = await runtime.volunteersTasks.createTask(
    {
      areaId,
      taskType: 'ASSISTANCE',
      incidentId,
      title: 'Example handoff — deliver two blankets',
      instructions: 'Use this sample task to try the handoff and photo review flow.',
    },
    admin,
  );
  await Promise.all([
    runtime.store.update('INCIDENT#' + incidentId, 'DETAILS', { set: { isSyntheticDemo: true } }),
    runtime.store.update('TASK#' + taskId, 'DETAILS', { set: { isSyntheticDemo: true } }),
  ]);
}
