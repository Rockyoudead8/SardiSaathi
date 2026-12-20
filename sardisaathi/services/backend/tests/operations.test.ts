import { describe, it, expect } from 'vitest';
import { createTestContext, makeApiEvent } from './helpers.js';
import { seedDemoData } from '../src/seeds/demo-data.js';
import { seedOperations } from '../src/seeds/operations.js';
import { buildIntelligenceHandler } from '../src/handlers/intelligence.js';
import type { AuthContext } from '../src/lib/auth.js';
const admin: AuthContext = {
  role: 'ADMIN',
  userId: 'coordinator',
  source: 'LOCAL_DEV_HEADER',
  groups: [],
  isAuthenticated: true,
};
const vol: AuthContext = { ...admin, role: 'VOLUNTEER', userId: 'vol-demo-1' };
const areaId = 'delhi-north-demo';
describe('Operational workflows', () => {
  it.each(['MISSING', 'RESOLVED', 'DUPLICATE', 'CANCELLED', 'UNABLE_TO_RESOLVE'])(
    'does not consume beds or create a reservation for a %s incident', async (status) => {
      const { runtime, store } = createTestContext();
      await seedDemoData(store);
      const id = 'shelter-kashmere-demo';
      if (status !== 'MISSING') await store.put({ PK: 'INCIDENT#closed', SK: 'DETAILS', status });
      const before = await store.get('SHELTER#' + id, 'PROFILE');
      await expect(runtime.shelters.reserveBeds(id, { incidentId: 'closed', bedsRequested: 1 }, admin))
        .rejects.toThrow(/reservation/);
      expect(await store.get('SHELTER#' + id, 'PROFILE')).toEqual(before);
      expect(await store.get('INCIDENT#closed', 'RESERVATION')).toBeFalsy();
    },
  );

  it('rejects duplicate initial stock before creating the shelter', async () => {
    const { runtime } = createTestContext();
    await expect(runtime.shelters.createShelter({
      name: 'Test shelter', areaId, approximateAddress: 'Test road', lat: 28, lng: 77,
      capacityBeds: 4, initialInventory: [
        { itemCategory: 'Blankets', quantity: 2, unit: 'pieces' },
        { itemCategory: ' BLANKETS ', quantity: 3, unit: 'pieces' },
      ],
    }, admin)).rejects.toThrow(/category/);
    expect((await runtime.shelters.listShelters(admin, { areaId })).shelters).toHaveLength(0);
  });

  it('links a single dispatch to a verified incident, then requires evidence and human review', async () => {
    const { runtime: r, store } = createTestContext();
    await seedDemoData(store);
    await seedOperations(r);
    const service = r.volunteersTasks;
    const initialLoad = (await store.get('VOLUNTEER#vol-demo-1', 'PROFILE'))?.activeTaskCount;
    const report = (await r.incidents.listIncidents(admin)).find((i) => i.status === 'REPORTED')!;
    const id = report.incidentId;
    const publish = () =>
      service.createTask(
        {
          areaId,
          incidentId: id,
          title: 'Relief',
          instructions: 'Help requested',
          taskType: 'ASSISTANCE',
        },
        admin,
      );
    await expect(publish()).rejects.toThrow(/Verify/);
    await r.incidents.verifyIncident(id, { decision: 'VERIFY' }, admin);
    expect(
      (await Promise.allSettled([publish(), publish()])).filter((x) => x.status === 'fulfilled'),
    ).toHaveLength(1);
    const task = (await service.listNearbyTasks(admin, areaId)).find((t) => t.incidentId === id)!;
    await service.acceptTask(task.taskId, { explicitConfirmation: true }, vol);
    expect((await r.incidents.getIncident(id, admin)).status).toBe('VOLUNTEER_ASSIGNED');
    await expect(
      service.updateTaskStatus(task.taskId, { status: 'IN_PROGRESS' }, { ...vol, userId: 'other' }),
    ).rejects.toThrow();
    await service.updateTaskStatus(task.taskId, { status: 'IN_PROGRESS' }, vol);
    await expect(r.incidents.updateStatus(id, { status: 'RESOLVED' }, admin)).rejects.toThrow();
    await service.completeTask(task.taskId, { evidenceObjectKey: 'evidence/demo.jpg' }, vol);
    await expect(
      service.updateTaskStatus(task.taskId, { status: 'COMPLETED' }, vol),
    ).rejects.toThrow();
    expect((await r.incidents.getIncident(id, admin)).status).toBe(
      'RESOLUTION_PENDING_VERIFICATION',
    );
    await r.incidents.updateStatus(id, { status: 'RESOLVED' }, admin);
    expect((await service.getTask(task.taskId, admin)).status).toBe('COMPLETED');
    expect((await store.get('VOLUNTEER#vol-demo-1', 'PROFILE'))?.activeTaskCount).toBe(initialLoad);
  });
  it('releases cancelled dispatch for a different volunteer', async () => {
    const { runtime: r, store } = createTestContext();
    await seedDemoData(store);
    await seedOperations(r);
    const service = r.volunteersTasks,
      task = (await service.listNearbyTasks(vol, areaId)).find(t => t.status === 'AVAILABLE' && t.incidentId)!;
    await service.acceptTask(task.taskId, { explicitConfirmation: true }, vol);
    await service.updateTaskStatus(task.taskId, { status: 'REASSIGNMENT_REQUESTED' }, vol);
    await service.updateTaskStatus(task.taskId, { status: 'CANCELLED' }, admin);
    const next = await service.createTask(
      {
        areaId,
        taskType: 'ASSISTANCE',
        incidentId: task.incidentId,
        title: 'New help',
        instructions: 'Deliver supplies',
      },
      admin,
    );
    expect(next.status).toBe('AVAILABLE');
  });
  it('prevents excessive receipt, self-verification and stale donor balances', async () => {
    const { runtime: r } = createTestContext();
    const d = r.donationsRewards;
    const { donationId } = await d.createDonation(
      {
        areaId,
        collectionZone: 'Hub',
        handoverMethod: 'DROP_OFF',
        items: [{ category: 'JACKETS', quantity: 3, condition: 'NEW', unit: 'pieces' }],
      },
      admin,
    );
    const verify = (quantity: number, auth: AuthContext) =>
      d.verifyDonation(
        donationId,
        {
          decision: 'PARTIALLY_VERIFIED',
          verifiedItems: [{ category: 'JACKETS', receivedQuantity: quantity, condition: 'NEW' }],
        },
        auth,
      );
    await expect(d.recordHandover(donationId, { receivedAtCollectionPoint: true }, vol))
      .rejects.toThrow(/active pickup assignment/);
    await expect(verify(2, admin)).rejects.toThrow(/Someone else/);
    const other = { ...admin, userId: 'other' };
    await expect(verify(4, other)).rejects.toThrow(/exceed/);
    expect((await verify(2, other)).pointsCredited).toBe(108);
    expect(await d.getRewardsBalance(admin)).toMatchObject({
      pendingDonationsCount: 0,
      currentBalance: 108,
    });
  });
  it('does not derive an alert from a weather outage', async () => {
    const { runtime, weatherProvider } = createTestContext();
    weatherProvider.shouldFail = true;
    const result = await runtime.intelligence.getOverview(areaId, admin);
    expect(result.weather.temperatureC).toBeNull();
    expect(result.alerts).toEqual([]);
  });
  it('ignores dev headers under Cognito and reads verified authorizer groups', async () => {
    const { runtime, config } = createTestContext();
    config.authMode = 'cognito';
    const event = makeApiEvent({
      method: 'GET',
      path: '/session',
      auth: { role: 'ADMIN', userId: 'spoof' },
    });
    const handle = buildIntelligenceHandler(runtime);
    expect((await handle(event)).statusCode).toBe(401);
    Object.assign(event.requestContext, {
      authorizer: { jwt: { claims: { sub: 'id', 'cognito:groups': '["NGO","Citizen"]' } } },
    });
    expect(JSON.parse((await handle(event)).body!)).toEqual({ userId: 'id', role: 'NGO' });
  });
  it('updates matched demand once and prevents a duplicate bed reservation', async () => {
    const { runtime: r, store } = createTestContext();
    await seedDemoData(store);
    await seedOperations(r);
    const d = r.donationsRewards;
    const donation = (await d.listDonations(admin)).find(
      (d) => d.status === 'PENDING_VERIFICATION',
    )!;
    expect(donation.matchedDemandId).toBe('demand-blankets-delhi-north');
    const verify = () =>
      d.verifyDonation(
        donation.donationId,
        {
          decision: 'VERIFIED',
          verifiedItems: [{ category: 'BLANKETS', receivedQuantity: 4, condition: 'NEW' }],
        },
        admin,
      );
    await verify();
    await verify();
    expect((await d.getDonationDemand(areaId))[0]?.fulfilledQuantity).toBe(19);
    const [report] = await r.incidents.listIncidents(admin);
    const reserve = () =>
      r.shelters.reserveBeds(
        'shelter-kashmere-demo',
        { incidentId: report!.incidentId, bedsRequested: 1 },
        admin,
      );
    await reserve();
    await expect(reserve()).rejects.toThrow(/reservation/);
    expect((await store.get('SHELTER#shelter-kashmere-demo', 'PROFILE'))?.availableBeds).toBe(11);
  });
});
