import { describe, it, expect } from 'vitest';
import { createTestContext, makeApiEvent } from './helpers.js';
import { seedDemoData } from '../src/seeds/demo-data.js';
import { seedTestOperations } from './operations-fixtures.js';
import { seedDemoDirectory, seedExampleHandoff } from '../src/seeds/operations.js';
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
  it('starts the local demo with one labeled example and no sample donations', async () => {
    const { runtime, store } = createTestContext();
    await seedDemoData(store);
    await seedDemoDirectory(runtime);
    await seedExampleHandoff(runtime);
    const reports = await runtime.incidents.listIncidents(admin);
    const tasks = await runtime.volunteersTasks.listNearbyTasks(admin, areaId);
    expect(reports).toHaveLength(1);
    expect(tasks).toHaveLength(1);
    expect(reports[0]).toMatchObject({ isSyntheticDemo: true, assignedTaskId: tasks[0]?.taskId });
    expect(tasks[0]).toMatchObject({
      status: 'AVAILABLE',
      incidentId: reports[0]?.incidentId,
      isSyntheticDemo: true,
    });
    expect(await runtime.donationsRewards.listDonations(admin)).toEqual([]);
  });
  it('links a single dispatch to a verified incident, then requires evidence and human review', async () => {
    const { runtime: r, store } = createTestContext();
    await seedDemoData(store);
    await seedTestOperations(r);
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
  it('records private handoff outcomes and requires review of the current delivery', async () => {
    const { runtime, store } = createTestContext();
    await seedDemoData(store);
    const anonymous: AuthContext = { ...admin, isAuthenticated: false, role: 'PUBLIC' };
    const { incidentId, trackingToken } = await runtime.incidents.createIncident({
      areaId,
      needTypes: ['BLANKET'],
      approximateLocation: 'Demo collection point',
      description: 'Blankets requested for the demo',
      sourceChannel: 'WEB_FORM',
    }, anonymous);
    const track = () => runtime.incidents.getIncident(incidentId, anonymous, trackingToken);
    const service = runtime.volunteersTasks;
    await runtime.incidents.verifyIncident(incidentId, { decision: 'VERIFY' }, admin);
    const publish = () => service.createTask({
      areaId,
      incidentId,
      taskType: 'ASSISTANCE',
      title: 'Blanket delivery',
      instructions: 'Deliver blankets at the collection point.',
    }, admin);
    const original = await publish();
    await service.acceptTask(original.taskId, { explicitConfirmation: true }, vol);
    const blocked = { status: 'REASSIGNMENT_REQUESTED' as const, handoffBlockReason: 'PARTIAL_DELIVERY' as const };
    await expect(service.updateTaskStatus(original.taskId, blocked, vol)).rejects.toThrow(/short note/);
    const attempt = await service.updateTaskStatus(original.taskId, {
      ...blocked,
      note: 'One blanket delivered; one still needed.',
    }, vol);
    expect(attempt.progressNotes.at(-1)?.handoff).toEqual({ outcome: 'BLOCKED', reason: 'PARTIAL_DELIVERY' });
    const publicView = await track();
    expect(publicView).toMatchObject({ status: 'VOLUNTEER_ASSIGNED', coordinatorFollowUp: true });
    expect(JSON.stringify(publicView)).not.toMatch(/blanket delivered|PARTIAL_DELIVERY|vol-demo-1|progressNotes/i);

    await service.updateTaskStatus(original.taskId, { status: 'CANCELLED' }, admin);
    expect(await track()).toMatchObject({ status: 'ASSISTANCE_REQUIRED' });
    expect(await track()).not.toHaveProperty('coordinatorFollowUp');
    expect(await track()).not.toHaveProperty('lastBlockedTaskId');
    expect(await runtime.incidents.getIncident(incidentId, admin))
      .toMatchObject({ lastBlockedTaskId: original.taskId });
    const task = await publish();
    await service.acceptTask(task.taskId, { explicitConfirmation: true }, vol);
    await service.updateTaskStatus(task.taskId, { status: 'IN_PROGRESS' }, vol);
    const submission = { evidenceObjectKey: 'evidence/blankets.jpg', handoffDelivered: true as const };
    await expect(service.completeTask(task.taskId, submission, vol)).rejects.toThrow(/number of blankets/);
    const delivery = {
      ...submission,
      resourceUsage: [{ itemCategory: 'BLANKETS', quantity: 1, unit: 'pieces' }],
    };
    let hasPhoto = false;
    runtime.evidenceStorage.hasTaskPhoto = async () => hasPhoto;
    await expect(service.completeTask(task.taskId, delivery, vol)).rejects.toThrow(/Upload a handoff photo/);
    hasPhoto = true;
    const completed = await service.completeTask(task.taskId, delivery, vol);
    expect(await track()).toMatchObject({ status: 'RESOLUTION_PENDING_VERIFICATION' });
    expect(await track()).not.toHaveProperty('resourceUsage');
    await expect(runtime.incidents.updateStatus(incidentId, { status: 'RESOLVED' }, admin))
      .rejects.toThrow(/current handoff/);
    await expect(runtime.incidents.updateStatus(incidentId, {
      status: 'RESOLVED',
      reviewedHandoffAt: original.createdAt,
    }, admin)).rejects.toThrow(/current handoff/);
    const approval = {
      status: 'RESOLVED' as const,
      reviewedHandoffAt: completed.progressNotes.at(-1)?.timestamp,
    };
    hasPhoto = false;
    await expect(runtime.incidents.updateStatus(incidentId, approval, admin))
      .rejects.toThrow(/photo is unavailable/);
    expect(await track()).toMatchObject({ status: 'RESOLUTION_PENDING_VERIFICATION' });
    hasPhoto = true;
    await runtime.incidents.updateStatus(incidentId, approval, admin);
    expect(await track()).toMatchObject({ status: 'RESOLVED' });
  });
  it('releases cancelled dispatch for a different volunteer', async () => {
    const { runtime: r, store } = createTestContext();
    await seedDemoData(store);
    await seedTestOperations(r);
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
    await seedTestOperations(r);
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
