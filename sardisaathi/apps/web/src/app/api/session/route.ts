import { NextRequest, NextResponse } from 'next/server';

const headers = { 'Cache-Control': 'private, no-store' };

// Each tab holds only its random cookie selector. The short-lived access credential stays HttpOnly.
export async function POST(req: NextRequest) {
  const id = req.headers.get('x-session-id');
  const client = process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID;
  if (!client || !id || !/^[a-f0-9-]{36}$/.test(id) ||
      req.headers.get('content-type') !== 'application/json' ||
      req.headers.get('sec-fetch-site') !== 'same-origin')
    return new NextResponse(null, { status: 403, headers });

  const name = '__Secure-raahat-access-' + id;
  const body = await req.json().catch(() => null);
  const save = (value: string, maxAge: number) => {
    const response = new NextResponse(null, { status: 204, headers });
    response.cookies.set(name, value, {
      httpOnly: true, secure: true, sameSite: 'strict', path: '/api/session', maxAge,
    });
    return response;
  };
  if (body?.action === 'clear') return save('', 0);
  if (body?.action === 'save' && typeof body.access === 'string' &&
      body.access.length > 0 && body.access.length < 3700)
    return save(body.access, 3600);

  // Reuse the original access token until expiry. The client verifies it with
  // the protected backend /session endpoint before rendering any signed-in UI.
  const access = req.cookies.get(name)?.value;
  if (body?.action !== 'restore' || !access)
    return new NextResponse(null, { status: 401, headers });
  return NextResponse.json({ access }, { headers });
}
