import { describe, expect, it, vi } from 'vitest';
import { buildIntelligenceHandler } from '../src/handlers/intelligence.js';
import { seedDemoData } from '../src/seeds/demo-data.js';
import { createTestContext, makeApiEvent } from './helpers.js';

describe('Cold Wave Intelligence caching, threshold alerts, provenance, and role scoping', () => {
  it('caches weather responses, generates deterministic alerts, and scopes volunteer readiness by role', async () => {
    const { runtime, store, weatherProvider } = createTestContext();
    await seedDemoData(store);
    weatherProvider.temperatureC = 3.8;
    weatherProvider.feelsLikeC = 1.5;

    const handler = buildIntelligenceHandler(runtime);
    const indexReads = vi.spyOn(store, 'queryGsi');
    const inventoryReads = vi.spyOn(store, 'queryByPk');

    // 1. Public overview omits volunteerReadiness and triggers SEVERE alert (<= 4C)
    const pubRes = await handler(
      makeApiEvent({
        method: 'GET',
        path: '/intelligence/overview',
        queryStringParameters: { areaId: 'delhi-north-demo' },
      }),
    );
    expect(pubRes.statusCode).toBe(200);
    const pubBody = JSON.parse(pubRes.body!);
    expect(pubBody.viewerRole).toBe('PUBLIC');
    expect(pubBody.volunteerReadiness).toBeUndefined();
    expect(pubBody.alerts.some((a: { level: string }) => a.level === 'SEVERE')).toBe(true);
    expect(pubBody.weather.provenance.sourceType).toBe('WEATHER_PROVIDER');
    expect(weatherProvider.calls).toBe(1);
    expect(indexReads.mock.calls.map(([, key]) => key).sort()).toEqual([
      'AREA#delhi-north-demo#DEMAND', 'AREA#delhi-north-demo#INCIDENTS', 'AREA#delhi-north-demo#SHELTER',
    ]);
    expect(inventoryReads.mock.calls).toEqual([['SHELTER#shelter-kashmere-demo', 'INVENTORY#']]);
    expect(pubBody.shelterSummary.availableBeds).toBe(12);
    expect(pubBody.resourceGaps.find((gap: { itemCategory: string }) => gap.itemCategory === 'BLANKETS'))
      .toMatchObject({ availableShelterStock: 14, shortageQuantity: 11 });

    // 2. Second request uses DynamoDB cache instead of calling upstream weather provider again
    const adminRes = await handler(
      makeApiEvent({
        method: 'GET',
        path: '/intelligence/overview',
        queryStringParameters: { areaId: 'delhi-north-demo' },
        auth: { userId: 'admin-1', role: 'ADMIN' },
      }),
    );
    expect(adminRes.statusCode).toBe(200);
    const adminBody = JSON.parse(adminRes.body!);
    expect(adminBody.viewerRole).toBe('ADMIN');
    expect(adminBody.volunteerReadiness).toBeDefined();
    expect(adminBody.volunteerReadiness.availableVolunteers).toBe(1);
    expect(weatherProvider.calls).toBe(1);
  });

  it('serves labelled stale fallback when weather provider fails after a cached snapshot exists', async () => {
    const { runtime, config, weatherProvider } = createTestContext();
    config.weatherCacheTtlSeconds = 0; // force re-fetch attempt
    const handler = buildIntelligenceHandler(runtime);

    const first = await handler(
      makeApiEvent({
        method: 'GET',
        path: '/intelligence/weather',
        queryStringParameters: { areaId: 'delhi-north-demo' },
      }),
    );
    expect(first.statusCode).toBe(200);
    expect(JSON.parse(first.body!).weather.isStale).toBe(false);

    weatherProvider.shouldFail = true;
    const second = await handler(
      makeApiEvent({
        method: 'GET',
        path: '/intelligence/weather',
        queryStringParameters: { areaId: 'delhi-north-demo' },
      }),
    );
    expect(second.statusCode).toBe(200);
    const secondBody = JSON.parse(second.body!);
    expect(secondBody.weather.isStale).toBe(true);
    expect(secondBody.weather.provenance.statusOrConfidence).toBe('STALE_FALLBACK');
  });

  it('returns anonymous active volunteer counts but no help-needed locations on the public map', async () => {
    const { runtime, store } = createTestContext();
    await seedDemoData(store);
    const handler = buildIntelligenceHandler(runtime);

    const mapRes = await handler(
      makeApiEvent({
        method: 'GET',
        path: '/intelligence/risk-map',
        queryStringParameters: { areaId: 'delhi-north-demo' },
      }),
    );
    expect(mapRes.statusCode).toBe(200);
    const body = JSON.parse(mapRes.body!);
    expect(body.zones).toHaveLength(1);
    expect(body.publicShelters).toHaveLength(1);
    expect(body.activeVolunteers).toEqual({ cells: [{ lat: 28.67, lng: 77.22, count: 1 }], withoutLocation: 0 });
    expect(body.helpNeeded).toBeUndefined();
  });
});
