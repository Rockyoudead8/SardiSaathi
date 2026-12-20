import { NextRequest, NextResponse } from 'next/server';

const headers = { 'Cache-Control': 'private, no-store' };

// Each tab holds only its random cookie selector. The refresh credential stays HttpOnly.
export async function POST(req: NextRequest) {
  const id = req.headers.get('x-session-id');
  const client = process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID;
  const region = process.env.NEXT_PUBLIC_AWS_REGION || 'ap-south-1';
  if (!client || !id || !/^[a-f0-9-]{36}$/.test(id) ||
      req.headers.get('content-type') !== 'application/json' ||
      req.headers.get('sec-fetch-site') !== 'same-origin')
    return new NextResponse(null, { status: 403, headers });

  const name = '__Secure-raahat-' + id;
  const body = await req.json().catch(() => null);
  const save = (value: string, maxAge: number) => {
    const response = new NextResponse(null, { status: 204, headers });
    response.cookies.set(name, value, {
      httpOnly: true, secure: true, sameSite: 'strict', path: '/api/session', maxAge,
    });
    return response;
  };
  if (body?.action === 'clear') return save('', 0);
  if (body?.action === 'save' && typeof body.refresh === 'string' &&
      body.refresh.length > 0 && body.refresh.length < 3700)
    return save(body.refresh, 3600);

  const refresh = req.cookies.get(name)?.value;
  if (body?.action !== 'restore' || !refresh)
    return new NextResponse(null, { status: 401, headers });
  const result = await fetch('https://cognito-idp.' + region + '.amazonaws.com/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-amz-json-1.1',
      'X-Amz-Target': 'AWSCognitoIdentityProviderService.InitiateAuth',
    },
    body: JSON.stringify({
      ClientId: client, AuthFlow: 'REFRESH_TOKEN_AUTH',
      AuthParameters: { REFRESH_TOKEN: refresh },
    }),
    cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8000),
  });
  const data = await result.json();
  const access = data.AuthenticationResult?.AccessToken;
  if (!result.ok || !access)
    return new NextResponse(null, { status: data.__type?.endsWith('NotAuthorizedException') ? 401 : 503, headers });
  return NextResponse.json({ access }, { headers });
}
