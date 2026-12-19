import { describe, expect, it } from 'vitest';
import { buildIncidentsHandler } from '../src/handlers/incidents.js';
import { createTestContext, makeApiEvent } from './helpers.js';

describe('Incidents workflow, priority, duplicates, and privacy', () => {
  it('records a retried voice report once without reissuing the private receipt', async () => {
    const { runtime } = createTestContext();
    const handler = buildIncidentsHandler(runtime);
    const event = makeApiEvent({ method: 'POST', path: '/incidents', body: {
      sourceChannel: 'VOICE_AGENT', areaId: 'delhi-north-demo', approximateLocation: 'Civil Lines',
      description: 'Blankets requested', needTypes: ['BLANKET'],
      idempotencyKey: 'c1b9666e-9157-4b57-8a2d-27c05fbb206f',
    } });
    const results = await Promise.all([handler(event), handler(event)]);
    expect(results.map(r => r.statusCode).sort()).toEqual([201, 409]);
    expect(results.find(r => r.statusCode === 409)?.body).not.toContain('trackingToken');
  });
  it('persists a citizen report, hides sensitive ops fields on public tracking, and exposes them to Admin', async () => {
    const { runtime } = createTestContext();
    const handler = buildIncidentsHandler(runtime);

    // 1. Public citizen submits report (no login required)
    const createRes = await handler(
      makeApiEvent({
        method: 'POST',
        path: '/incidents',
        body: {
          areaId: 'delhi-north-demo',
          approximateLocation: 'Outside Kashmere Gate Metro Gate 3',
          exactLandmarkOpsOnly: 'Behind blue tea kiosk, pillar 14',
          needTypes: ['BLANKET', 'SHELTER'],
          affectedCount: 1,
          vulnerabilitySignals: {
            elderly: true,
            outdoorsExposed: true,
            noWarmClothing: true,
          },
          description: 'Elderly person shivering outdoors without a blanket',
          reporterContactOpsOnly: '+91-9876543210',
          photoObjectKey: 'evidence/report/2026-12-19/7ae13c4a-cbe8-4b3c-b9a3-1bcfffa40fe7.png',
          language: 'hi',
          sourceChannel: 'VOICE_AGENT',
        },
      }),
    );

    expect(createRes.statusCode).toBe(201);
    const created = JSON.parse(createRes.body!);
    expect(created.incidentId).toMatch(/^inc-/);
    expect(created.trackingToken).toBeTruthy();
    expect(created.priority.level).toBe('CRITICAL');
    expect(created.priority.medicalEscalationRequired).toBe(false);

    // 2. Public tracking with valid token strips sensitive fields
    const trackRes = await handler(
      makeApiEvent({
        method: 'GET',
        path: `/incidents/${created.incidentId}`,
        routeKey: 'GET /incidents/{id}',
        pathParameters: { id: created.incidentId },
        headers: { 'x-tracking-token': created.trackingToken },
      }),
    );
    expect(trackRes.statusCode).toBe(200);
    const publicView = JSON.parse(trackRes.body!);
    expect(publicView.incidentId).toBe(created.incidentId);
    expect(publicView.exactLandmarkOpsOnly).toBeUndefined();
    expect(publicView.reporterContactOpsOnly).toBeUndefined();
    expect(publicView.photoObjectKey).toBeUndefined();
    expect(publicView.photoUrl).toBeUndefined();

    // 3. Invalid tracking token is rejected
    const badTrackRes = await handler(
      makeApiEvent({
        method: 'GET',
        path: `/incidents/${created.incidentId}`,
        routeKey: 'GET /incidents/{id}',
        pathParameters: { id: created.incidentId },
        headers: { 'x-tracking-token': 'forged.token' },
      }),
    );
    expect(badTrackRes.statusCode).toBe(403);

    // 4. Admin lists incidents and sees operational details
    const listRes = await handler(
      makeApiEvent({
        method: 'GET',
        path: '/incidents',
        auth: { userId: 'admin-1', role: 'ADMIN' },
      }),
    );
    expect(listRes.statusCode).toBe(200);
    const listed = JSON.parse(listRes.body!);
    expect(listed.items).toHaveLength(1);
    expect(listed.items[0].exactLandmarkOpsOnly).toBe('Behind blue tea kiosk, pillar 14');
  });

  it('triggers immediate medical escalation and flags possible duplicates without auto-merging', async () => {
    const { runtime } = createTestContext();
    const handler = buildIncidentsHandler(runtime);

    const first = await handler(
      makeApiEvent({
        method: 'POST',
        path: '/incidents',
        body: {
          areaId: 'delhi-north-demo',
          approximateLocation: 'ISBT Kashmere Gate Ring Road',
          needTypes: ['BLANKET'],
          description: 'Elderly person sleeping near ISBT Kashmere Gate ring road without blanket',
          sourceChannel: 'WEB_FORM',
        },
      }),
    );
    const firstBody = JSON.parse(first.body!);

    const second = await handler(
      makeApiEvent({
        method: 'POST',
        path: '/incidents',
        body: {
          areaId: 'delhi-north-demo',
          approximateLocation: 'ISBT Kashmere Gate Ring Road',
          needTypes: ['BLANKET'],
          description: 'Elderly person near ISBT Kashmere Gate ring road is behosh and needs blanket',
          sourceChannel: 'CITIZEN_AGENT',
        },
      }),
    );
    expect(second.statusCode).toBe(201);
    const secondBody = JSON.parse(second.body!);
    expect(secondBody.priority.medicalEscalationRequired).toBe(true);
    expect(secondBody.status).toBe('NEEDS_VERIFICATION');
    expect(secondBody.possibleDuplicateIds).toContain(firstBody.incidentId);
    expect(secondBody.medicalEscalationNotice).toContain('112/108');
  });

  it('prevents volunteers from resolving incidents directly while allowing Admin resolution', async () => {
    const { runtime } = createTestContext();
    const handler = buildIncidentsHandler(runtime);

    const createRes = await handler(
      makeApiEvent({
        method: 'POST',
        path: '/incidents',
        body: {
          areaId: 'delhi-north-demo',
          approximateLocation: 'Civil Lines',
          needTypes: ['BLANKET'],
          description: 'Person needs warm blanket near bus stop',
          sourceChannel: 'WEB_FORM',
        },
      }),
    );
    const { incidentId } = JSON.parse(createRes.body!);

    await handler(
      makeApiEvent({
        method: 'POST',
        path: `/incidents/${incidentId}/verify`,
        routeKey: 'POST /incidents/{id}/verify',
        pathParameters: { id: incidentId },
        body: { decision: 'VERIFY' },
        auth: { userId: 'admin-1', role: 'ADMIN' },
      }),
    );

    await handler(
      makeApiEvent({
        method: 'PATCH',
        path: `/incidents/${incidentId}/status`,
        routeKey: 'PATCH /incidents/{id}/status',
        pathParameters: { id: incidentId },
        body: { status: 'IN_PROGRESS' },
        auth: { userId: 'admin-1', role: 'ADMIN' },
      }),
    );

    await handler(
      makeApiEvent({
        method: 'PATCH',
        path: `/incidents/${incidentId}/status`,
        routeKey: 'PATCH /incidents/{id}/status',
        pathParameters: { id: incidentId },
        body: { status: 'RESOLUTION_PENDING_VERIFICATION' },
        auth: { userId: 'admin-1', role: 'ADMIN' },
      }),
    );

    // Volunteer cannot mark RESOLVED
    const volResolve = await handler(
      makeApiEvent({
        method: 'PATCH',
        path: `/incidents/${incidentId}/status`,
        routeKey: 'PATCH /incidents/{id}/status',
        pathParameters: { id: incidentId },
        body: { status: 'RESOLVED' },
        auth: { userId: 'vol-1', role: 'VOLUNTEER' },
      }),
    );
    expect(volResolve.statusCode).toBe(403);

    // Admin can verify RESOLVED
    const adminResolve = await handler(
      makeApiEvent({
        method: 'PATCH',
        path: `/incidents/${incidentId}/status`,
        routeKey: 'PATCH /incidents/{id}/status',
        pathParameters: { id: incidentId },
        body: { status: 'RESOLVED' },
        auth: { userId: 'admin-1', role: 'ADMIN' },
      }),
    );
    expect(adminResolve.statusCode).toBe(200);
    expect(JSON.parse(adminResolve.body!).status).toBe('RESOLVED');
  });
});
