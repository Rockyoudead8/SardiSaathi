import type { APIGatewayProxyEventV2 } from 'aws-lambda';
import type { UserRole, WeatherConditionSnapshot } from '@sardisaathi/shared-contracts';
import { createRuntime, type BackendRuntime } from '../src/handlers/runtime.js';
import { loadConfig, type AreaDefinition } from '../src/lib/config.js';
import { resetRateLimitsForTests } from '../src/lib/http.js';
import { InMemoryDataStore } from '../src/lib/memory-store.js';
import { StubEvidenceStorage } from '../src/lib/s3.js';
import type { WeatherProvider } from '../src/services/intelligence.service.js';

export class MockWeatherProvider implements WeatherProvider {
  public calls = 0;
  public shouldFail = false;
  public temperatureC = 5.2;
  public feelsLikeC = 2.8;

  async fetchWeather(area: AreaDefinition): Promise<WeatherConditionSnapshot> {
    this.calls += 1;
    if (this.shouldFail) {
      throw new Error('Simulated upstream weather outage');
    }
    const now = new Date().toISOString();
    return {
      temperatureC: this.temperatureC,
      feelsLikeC: this.feelsLikeC,
      minExpected24hC: this.temperatureC - 1.5,
      windKmh: 11,
      humidityPercent: 80,
      conditionSummary: 'Cold test weather',
      isStale: false,
      provenance: {
        sourceType: 'WEATHER_PROVIDER',
        sourceName: 'MockWeatherProvider',
        observedAt: now,
        updatedAt: now,
        areaId: area.areaId,
        areaLabel: area.areaLabel,
        granularity: 'CITY_ZONE',
        statusOrConfidence: 'MEASURED',
      },
      forecastNext24h: [],
    };
  }
}

export function createTestContext() {
  resetRateLimitsForTests();
  const config = loadConfig();
  config.authMode = 'local-dev';
  config.trackingTokenSecret = 'unit-test-tracking-secret';

  const store = new InMemoryDataStore();
  const weatherProvider = new MockWeatherProvider();
  const runtime: BackendRuntime = createRuntime({
    config,
    store,
    evidenceStorage: new StubEvidenceStorage(300),
    weatherProvider,
    useAwsTranscribe: false,
  });

  return { runtime, store, weatherProvider, config };
}

export function makeApiEvent(options: {
  method: string;
  path: string;
  routeKey?: string;
  body?: unknown;
  pathParameters?: Record<string, string>;
  queryStringParameters?: Record<string, string>;
  headers?: Record<string, string>;
  auth?: { userId: string; role: UserRole };
}): APIGatewayProxyEventV2 {
  const headers: Record<string, string> = { ...(options.headers ?? {}) };
  if (options.auth && options.auth.role !== 'PUBLIC') {
    headers['x-dev-user-id'] = options.auth.userId;
    headers['x-dev-role'] = options.auth.role;
  }

  return {
    version: '2.0',
    routeKey: options.routeKey ?? `${options.method.toUpperCase()} ${options.path}`,
    rawPath: options.path,
    rawQueryString: '',
    headers,
    pathParameters: options.pathParameters,
    queryStringParameters: options.queryStringParameters,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    isBase64Encoded: false,
    requestContext: {
      accountId: '123456789012',
      apiId: 'test-api',
      domainName: 'test.local',
      domainPrefix: 'test',
      http: {
        method: options.method.toUpperCase(),
        path: options.path,
        protocol: 'HTTP/1.1',
        sourceIp: '127.0.0.1',
        userAgent: 'vitest',
      },
      requestId: 'req-test-1',
      routeKey: options.routeKey ?? `${options.method.toUpperCase()} ${options.path}`,
      stage: 'dev',
      time: new Date().toISOString(),
      timeEpoch: Date.now(),
    },
  };
}
