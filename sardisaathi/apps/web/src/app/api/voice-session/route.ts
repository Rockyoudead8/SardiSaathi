import { randomUUID } from 'node:crypto';
import { AccessToken, RoomConfiguration, RoomAgentDispatch, TrackSource } from 'livekit-server-sdk';
const ticketWindowMs = 60_000;
const perIdentityLimit = 3;
const totalLimit = 12;
const issued: { identity: string; at: number }[] = [];
export async function POST(req: Request) {
  const { LIVEKIT_URL: url, LIVEKIT_API_KEY: key, LIVEKIT_API_SECRET: secret } = process.env;
  if (!url || !key || !secret)
    return Response.json(
      { error: 'Live audio is not configured. Continue in text.' },
      { status: 503 },
    );
  const body = await req.json().catch(() => null);
  if (
    !body ||
    !['citizen', 'volunteer'].includes(body.mode) ||
    !['en', 'hi', 'hinglish'].includes(body.language) ||
    typeof body.areaId !== 'string' ||
    !/^[-\w]{2,64}$/.test(body.areaId)
  )
    return new Response(null, { status: 400 });
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  const origin = req.headers.get('origin');
  const loopback = /^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/;
  const demo =
    (process.env.NODE_ENV === 'development' || process.env.SARDI_LOCAL_DEMO === '1') &&
    loopback.test(new URL(req.url).origin) &&
    !!origin &&
    loopback.test(origin) &&
    !!base &&
    loopback.test(base) &&
    process.env.NEXT_PUBLIC_AUTH_MODE !== 'cognito';
  const auth = req.headers.get('authorization');
  let identity = 'public';
  if (auth || body.mode === 'volunteer') {
    const headers: Record<string, string> = {};
    if (auth) headers.Authorization = auth;
    else if (demo) {
      headers['x-dev-role'] = 'VOLUNTEER';
      headers['x-dev-user-id'] = 'vol-demo-1';
    } else return new Response(null, { status: 401 });
    try {
      const check = await fetch(base + '/session', {
        headers,
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(4000),
      });
      if (!check.ok) return new Response(null, { status: 401 });
      const person = await check.json();
      if (!person.userId || person.role !== (body.mode === 'volunteer' ? 'VOLUNTEER' : 'CITIZEN'))
        return new Response(null, { status: 403 });
      identity = person.userId;
    } catch {
      return new Response(null, { status: 503 });
    }
  } else if (!demo) {
    return Response.json(
      { error: 'Sign in for live audio, or report a need without signing in.' },
      { status: 401 },
    );
  }
  const now = Date.now();
  while (issued.length && now - issued[0].at >= ticketWindowMs) issued.shift();
  const own = issued.filter(ticket => ticket.identity === identity);
  const blockedUntil = Math.max(
    own.length >= perIdentityLimit ? own[0].at + ticketWindowMs : now,
    issued.length >= totalLimit ? issued[0].at + ticketWindowMs : now,
  );
  if (blockedUntil > now) {
    const seconds = Math.ceil((blockedUntil - now) / 1000);
    return Response.json(
      { error: `Please wait ${seconds} seconds before starting another live session.` },
      { status: 429, headers: { 'Cache-Control': 'no-store', 'Retry-After': String(seconds) } },
    );
  }
  issued.push({ identity, at: now });
  const participant = `caller-${randomUUID()}`;
  const callTrace = randomUUID();
  const room = `sardi-${randomUUID()}`;
  const token = new AccessToken(key, secret, { identity: participant, ttl: '2m' });
  token.addGrant({
    room,
    roomJoin: true,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
    canPublishSources: [TrackSource.MICROPHONE],
    canUpdateOwnMetadata: false,
  });
  token.roomConfig = new RoomConfiguration({
    maxParticipants: 2,
    emptyTimeout: 15,
    departureTimeout: 5,
    agents: [
      new RoomAgentDispatch({
        agentName: 'sardisaathi',
        metadata: JSON.stringify({ participant, callTrace, mode: body.mode, language: body.language }),
      }),
    ],
  });
  console.info('voice_session_ticket', { callTrace, mode: body.mode });
  return Response.json(
    { url, token: await token.toJwt() },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
