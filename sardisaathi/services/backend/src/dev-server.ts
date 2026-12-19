import { seedDemoDirectory, seedExampleHandoff } from './seeds/operations.js';
import http from 'node:http';
import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import { buildDonationsRewardsHandler } from './handlers/donations-rewards.js';
import { buildIncidentsHandler } from './handlers/incidents.js';
import { buildIntelligenceHandler } from './handlers/intelligence.js';
import { createRuntime } from './handlers/runtime.js';
import { buildSheltersHandler } from './handlers/shelters.js';
import { buildVoiceHandler } from './handlers/voice.js';
import { buildVolunteersTasksHandler } from './handlers/volunteers-tasks.js';
import { loadConfig } from './lib/config.js';
import { InMemoryDataStore } from './lib/memory-store.js';
import { LocalPhotoStorage } from './lib/local-photos.js';
import { seedDemoData } from './seeds/demo-data.js';

const PORT = Number(process.env.PORT ?? 4000);
const config = loadConfig();
config.authMode = 'local-dev';
config.alertsSnsTopicArn=undefined;
config.bedrockModelId=undefined;

const store = new InMemoryDataStore();
await seedDemoData(store);

const photos = new LocalPhotoStorage(PORT, config.presignedUrlTtlSeconds);
const runtime = createRuntime({
  config,
  store,
  evidenceStorage: photos,
  useAwsTranscribe: false,
});

await seedDemoDirectory(runtime);
await seedExampleHandoff(runtime);
const intelligenceHandler = buildIntelligenceHandler(runtime);
const incidentsHandler = buildIncidentsHandler(runtime);
const sheltersHandler = buildSheltersHandler(runtime);
const volunteersTasksHandler = buildVolunteersTasksHandler(runtime);
const donationsRewardsHandler = buildDonationsRewardsHandler(runtime);
const voiceHandler = buildVoiceHandler(runtime);

function matchRoute(method: string, pathname: string): {
  handler: (e: APIGatewayProxyEventV2) => Promise<APIGatewayProxyStructuredResultV2>;
  routeKey: string;
  pathParameters: Record<string, string>;
} | null {
  pathname = pathname.replace(/\/authenticated$/, '');
  const m = method.toUpperCase();
  const segments = pathname.split('/').filter(Boolean);

  if (pathname.startsWith('/intelligence/areas/') && segments[3] === 'signals' && segments[2]) {
    return {
      handler: intelligenceHandler,
      routeKey: `${m} /intelligence/areas/{areaId}/signals`,
      pathParameters: { areaId: segments[2] },
    };
  }
  if (pathname === '/session' || pathname.startsWith('/intelligence/')) {
    return { handler: intelligenceHandler, routeKey: `${m} ${pathname}`, pathParameters: {} };
  }
  if (pathname === '/incidents') {
    return { handler: incidentsHandler, routeKey: `${m} /incidents`, pathParameters: {} };
  }
  if (segments[0] === 'incidents' && segments[1]) {
    const suffix = segments[2] ? `/${segments[2]}` : '';
    return {
      handler: incidentsHandler,
      routeKey: `${m} /incidents/{id}${suffix}`,
      pathParameters: { id: segments[1] },
    };
  }
  if (pathname === '/shelters') {
    return { handler: sheltersHandler, routeKey: `${m} /shelters`, pathParameters: {} };
  }
  if (segments[0] === 'shelters' && segments[1]) {
    const suffix = segments[2] ? `/${segments[2]}` : '';
    return {
      handler: sheltersHandler,
      routeKey: `${m} /shelters/{id}${suffix}`,
      pathParameters: { id: segments[1] },
    };
  }
  if (pathname === '/volunteers/nearby' || pathname === '/volunteers/profile' || pathname === '/tasks/nearby' || pathname === '/tasks') {
    return { handler: volunteersTasksHandler, routeKey: `${m} ${pathname}`, pathParameters: {} };
  }
  if (segments[0] === 'tasks' && segments[1]) {
    const suffix = segments[2] ? `/${segments[2]}` : '';
    return {
      handler: volunteersTasksHandler,
      routeKey: `${m} /tasks/{id}${suffix}`,
      pathParameters: { id: segments[1] },
    };
  }
  if (pathname === '/donations' || pathname === '/donations/demand' || pathname.startsWith('/rewards/')) {
    return { handler: donationsRewardsHandler, routeKey: `${m} ${pathname}`, pathParameters: {} };
  }
  if (segments[0] === 'donations' && segments[1]) {
    const suffix = segments[2] ? `/${segments[2]}` : '';
    return {
      handler: donationsRewardsHandler,
      routeKey: `${m} /donations/{id}${suffix}`,
      pathParameters: { id: segments[1] },
    };
  }
  if (pathname === '/voice/upload-url' || pathname === '/voice/transcribe' || pathname === '/voice/speak') {
    return { handler: voiceHandler, routeKey: `${m} ${pathname}`, pathParameters: {} };
  }
  if (segments[0] === 'voice' && segments[1] === 'transcribe' && segments[2]) {
    return {
      handler: voiceHandler,
      routeKey: `${m} /voice/transcribe/{jobId}`,
      pathParameters: { jobId: segments[2] },
    };
  }
  return null;
}

const queueStreams = new Set<http.ServerResponse>();
const queueRoutes = /^(?:\/incidents|\/tasks|\/volunteers|\/donations|\/shelters)(?:\/|$)/;

function sendQueueUpdate() {
  for (const stream of queueStreams) {
    if (!stream.write('data: refresh\n\n')) stream.end();
  }
}

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin ?? 'http://localhost:3000';
  const localOrigin = /^http:\/\/(?:localhost|127\.0\.0\.1):300[01]$/.test(origin);
  if (localOrigin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type,Authorization,X-Tracking-Token,Idempotency-Key,X-Dev-User-Id,X-Dev-Role',
  );

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);
  if (req.method === 'GET' && url.pathname === '/local-queue-updates') {
    const role = req.headers['x-dev-role'];
    if (
      !localOrigin ||
      typeof role !== 'string' ||
      !['ADMIN', 'NGO', 'VOLUNTEER'].includes(role) ||
      typeof req.headers['x-dev-user-id'] !== 'string' ||
      !req.headers['x-dev-user-id'].trim()
    ) {
      res.writeHead(403).end();
      return;
    }
    if (queueStreams.size >= 64) {
      res.writeHead(503).end();
      return;
    }
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-store',
    });
    res.write('data: refresh\n\n');
    queueStreams.add(res);
    const heartbeat = setInterval(() => {
      if (!res.write(': heartbeat\n\n')) res.end();
    }, 20000);
    res.on('close', () => {
      clearInterval(heartbeat);
      queueStreams.delete(res);
    });
    return;
  }
  if (url.pathname.startsWith('/local-photo/')) {
    await photos.serve(url.pathname.slice('/local-photo/'.length), req, res);
    return;
  }
  const matched = matchRoute(req.method ?? 'GET', url.pathname);
  if (!matched) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Route not found' } }));
    return;
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const rawBody = chunks.length > 0 ? Buffer.concat(chunks).toString('utf8') : undefined;

  const queryStringParameters: Record<string, string> = {};
  for (const [k, v] of url.searchParams.entries()) {
    queryStringParameters[k] = v;
  }

  const headers: Record<string, string> = {};
  for (const [k, v] of Object.entries(req.headers)) {
    if (typeof v === 'string') headers[k] = v;
    else if (Array.isArray(v)) headers[k] = v.join(',');
  }

  const event: APIGatewayProxyEventV2 = {
    version: '2.0',
    routeKey: matched.routeKey,
    rawPath: url.pathname,
    rawQueryString: url.search.replace(/^\?/, ''),
    headers,
    pathParameters: matched.pathParameters,
    queryStringParameters,
    body: rawBody,
    isBase64Encoded: false,
    requestContext: {
      accountId: 'local-dev',
      apiId: 'local-http',
      domainName: 'localhost',
      domainPrefix: 'localhost',
      http: {
        method: (req.method ?? 'GET').toUpperCase(),
        path: url.pathname,
        protocol: 'HTTP/1.1',
        sourceIp: req.socket.remoteAddress ?? '127.0.0.1',
        userAgent: req.headers['user-agent'] ?? 'node-http',
      },
      requestId: `local-${Date.now()}`,
      routeKey: matched.routeKey,
      stage: 'dev',
      time: new Date().toISOString(),
      timeEpoch: Date.now(),
    },
  };

  const result = await matched.handler(event);
  res.writeHead(result.statusCode ?? 200, {
    'Content-Type': 'application/json',
    ...(result.headers as Record<string, string> | undefined),
  });
  res.end(result.body ?? '');
  if (
    ['POST', 'PATCH', 'PUT'].includes(event.requestContext.http.method) &&
    queueRoutes.test(url.pathname) &&
    (result.statusCode ?? 200) < 300
  ) sendQueueUpdate();
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`SardiSaathi local backend listening on http://localhost:${PORT} (local-dev auth + seeded demo data)`);
});
