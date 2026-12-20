import { describe, expect, it } from 'vitest';
import { buildDonationsRewardsHandler } from '../src/handlers/donations-rewards.js';
import { buildSheltersHandler } from '../src/handlers/shelters.js';
import { buildVolunteersTasksHandler } from '../src/handlers/volunteers-tasks.js';
import { createTestContext, makeApiEvent } from './helpers.js';

describe('Concurrency, conditional writes, and idempotent Seva Points', () => {
  it('allows only one volunteer to claim an available task and requires explicit confirmation', async () => {
    const { runtime } = createTestContext();
    const handler = buildVolunteersTasksHandler(runtime);

    const taskRes = await handler(
      makeApiEvent({
        method: 'POST',
        path: '/tasks',
        body: {
          taskType: 'ASSISTANCE',
          areaId: 'delhi-north-demo',
          title: 'Deliver 2 blankets near Kashmere Gate',
          instructions: 'Confirm safety and hand over blankets',
          needTypes: ['BLANKET'],
          priorityLevel: 'HIGH',
        },
        auth: { userId: 'admin-1', role: 'ADMIN' },
      }),
    );
    expect(taskRes.statusCode).toBe(201);
    const { taskId } = JSON.parse(taskRes.body!);

    // Silent accept without explicitConfirmation fails
    const silentRes = await handler(
      makeApiEvent({
        method: 'POST',
        path: `/tasks/${taskId}/accept`,
        routeKey: 'POST /tasks/{id}/accept',
        pathParameters: { id: taskId },
        body: { explicitConfirmation: false },
        auth: { userId: 'vol-1', role: 'VOLUNTEER' },
      }),
    );
    expect(silentRes.statusCode).toBe(400);

    // Concurrent race between two volunteers
    const [r1, r2] = await Promise.all([
      handler(
        makeApiEvent({
          method: 'POST',
          path: `/tasks/${taskId}/accept`,
          routeKey: 'POST /tasks/{id}/accept',
          pathParameters: { id: taskId },
          body: { explicitConfirmation: true },
          auth: { userId: 'vol-1', role: 'VOLUNTEER' },
        }),
      ),
      handler(
        makeApiEvent({
          method: 'POST',
          path: `/tasks/${taskId}/accept`,
          routeKey: 'POST /tasks/{id}/accept',
          pathParameters: { id: taskId },
          body: { explicitConfirmation: true },
          auth: { userId: 'vol-2', role: 'VOLUNTEER' },
        }),
      ),
    ]);

    const statuses = [r1.statusCode, r2.statusCode].sort();
    expect(statuses).toEqual([200, 409]);
  });

  it('prevents shelter overbooking and negative inventory under concurrent requests', async () => {
    const { runtime, store } = createTestContext();
    const handler = buildSheltersHandler(runtime);

    const createRes = await handler(
      makeApiEvent({
        method: 'POST',
        path: '/shelters',
        body: {
          name: 'Test Shelter',
          areaId: 'delhi-north-demo',
          approximateAddress: 'Ring Road Sector 2',
          lat: 28.67,
          lng: 77.22,
          capacityBeds: 10,
          occupiedBeds: 8,
          verified: true,
          initialInventory: [{ itemCategory: 'BLANKETS', quantity: 3, unit: 'pieces' }],
        },
        auth: { userId: 'admin-1', role: 'ADMIN' },
      }),
    );
    expect(createRes.statusCode).toBe(201);
    const { shelterId } = JSON.parse(createRes.body!);

    for (const id of ['inc-1', 'inc-2', 'inc-3']) {
      await store.put({ PK: 'INCIDENT#' + id, SK: 'DETAILS', status: 'ASSISTANCE_REQUIRED' });
    }
    // 3 concurrent 1-bed reservations for only 2 remaining beds
    const results = await Promise.all([
      handler(
        makeApiEvent({
          method: 'POST',
          path: `/shelters/${shelterId}/reservations`,
          routeKey: 'POST /shelters/{id}/reservations',
          pathParameters: { id: shelterId },
          body: { incidentId: 'inc-1', bedsRequested: 1 },
          auth: { userId: 'vol-1', role: 'VOLUNTEER' },
        }),
      ),
      handler(
        makeApiEvent({
          method: 'POST',
          path: `/shelters/${shelterId}/reservations`,
          routeKey: 'POST /shelters/{id}/reservations',
          pathParameters: { id: shelterId },
          body: { incidentId: 'inc-2', bedsRequested: 1 },
          auth: { userId: 'vol-2', role: 'VOLUNTEER' },
        }),
      ),
      handler(
        makeApiEvent({
          method: 'POST',
          path: `/shelters/${shelterId}/reservations`,
          routeKey: 'POST /shelters/{id}/reservations',
          pathParameters: { id: shelterId },
          body: { incidentId: 'inc-3', bedsRequested: 1 },
          auth: { userId: 'vol-3', role: 'VOLUNTEER' },
        }),
      ),
    ]);

    const codes = results.map((r) => r.statusCode).sort();
    expect(codes).toEqual([201, 201, 409]);

    // Inventory decrement beyond available stock (3 blankets) is rejected
    const badDecrement = await handler(
      makeApiEvent({
        method: 'PATCH',
        path: `/shelters/${shelterId}/inventory`,
        routeKey: 'PATCH /shelters/{id}/inventory',
        pathParameters: { id: shelterId },
        body: { itemCategory: 'BLANKETS', quantityDelta: -5, unit: 'pieces', reason: 'Dispatch' },
        auth: { userId: 'admin-1', role: 'ADMIN' },
      }),
    );
    expect(badDecrement.statusCode).toBe(409);
  });

  it('rejects medicines, awards 0 points on registration, and credits Seva Points once on retried verification', async () => {
    const { runtime } = createTestContext();
    const handler = buildDonationsRewardsHandler(runtime);

    // 1. Restricted item check
    const medicineAttempt = await handler(
      makeApiEvent({
        method: 'POST',
        path: '/donations',
        body: {
          areaId: 'delhi-north-demo',
          collectionZone: 'Rohini Sector 7',
          handoverMethod: 'DROP_OFF',
          items: [{ category: 'MEDICINES', quantity: 5, unit: 'boxes', condition: 'NEW' }],
        },
        auth: { userId: 'citizen-1', role: 'CITIZEN' },
      }),
    );
    expect(medicineAttempt.statusCode).toBe(422);

    // 2. Valid blanket donation earns 0 points at registration
    const donateRes = await handler(
      makeApiEvent({
        method: 'POST',
        path: '/donations',
        body: {
          areaId: 'delhi-north-demo',
          collectionZone: 'Kashmere Gate Hub',
          handoverMethod: 'DROP_OFF',
          items: [{ category: 'BLANKETS', quantity: 2, unit: 'pieces', condition: 'NEW' }],
        },
        auth: { userId: 'citizen-1', role: 'CITIZEN' },
      }),
    );
    expect(donateRes.statusCode).toBe(201);
    const donation = JSON.parse(donateRes.body!);
    expect(donation.pointsAwarded).toBe(0);

    // Citizen cannot self-verify
    const selfVerify = await handler(
      makeApiEvent({
        method: 'POST',
        path: `/donations/${donation.donationId}/verify`,
        routeKey: 'POST /donations/{id}/verify',
        pathParameters: { id: donation.donationId },
        body: {
          decision: 'VERIFIED',
          verifiedItems: [{ category: 'BLANKETS', receivedQuantity: 2, condition: 'NEW' }],
        },
        auth: { userId: 'citizen-1', role: 'CITIZEN' },
      }),
    );
    expect(selfVerify.statusCode).toBe(403);

    // 3. Admin verifies concurrently / retries twice -> points credited ONCE (2 * 50 * 1.2 = 120)
    const [v1, v2] = await Promise.all([
      handler(
        makeApiEvent({
          method: 'POST',
          path: `/donations/${donation.donationId}/verify`,
          routeKey: 'POST /donations/{id}/verify',
          pathParameters: { id: donation.donationId },
          body: {
            decision: 'VERIFIED',
            verifiedItems: [{ category: 'BLANKETS', receivedQuantity: 2, condition: 'NEW' }],
          },
          auth: { userId: 'admin-1', role: 'ADMIN' },
        }),
      ),
      handler(
        makeApiEvent({
          method: 'POST',
          path: `/donations/${donation.donationId}/verify`,
          routeKey: 'POST /donations/{id}/verify',
          pathParameters: { id: donation.donationId },
          body: {
            decision: 'VERIFIED',
            verifiedItems: [{ category: 'BLANKETS', receivedQuantity: 2, condition: 'NEW' }],
          },
          auth: { userId: 'admin-1', role: 'ADMIN' },
        }),
      ),
    ]);
    expect(v1.statusCode).toBe(200);
    expect(v2.statusCode).toBe(200);

    const balanceRes = await handler(
      makeApiEvent({
        method: 'GET',
        path: '/rewards/balance',
        auth: { userId: 'citizen-1', role: 'CITIZEN' },
      }),
    );
    expect(balanceRes.statusCode).toBe(200);
    const balance = JSON.parse(balanceRes.body!);
    expect(balance.currentBalance).toBe(120);

    const ledgerRes = await handler(
      makeApiEvent({
        method: 'GET',
        path: '/rewards/ledger',
        auth: { userId: 'citizen-1', role: 'CITIZEN' },
      }),
    );
    const ledger = JSON.parse(ledgerRes.body!);
    expect(ledger.entries).toHaveLength(1);
    expect(ledger.entries[0].pointsDelta).toBe(120);
  });
});
