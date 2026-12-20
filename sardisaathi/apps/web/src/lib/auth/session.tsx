'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { UserRole } from '@sardisaathi/shared-contracts';
import { forgetConversation } from '../voice/session';

export interface AreaOption {
  areaId: string;
  label: string;
}

export const AREA_OPTIONS: AreaOption[] = [
  { areaId: 'delhi-north-demo', label: 'North Delhi (Demo Zone)' },
  { areaId: 'delhi-central-demo', label: 'Central Delhi (Demo Zone)' },
  { areaId: 'delhi-east-demo', label: 'East Delhi (Demo Zone)' },
  { areaId: 'noida-sector18-demo', label: 'Noida Sector 18 (Demo Zone)' },
];

export type ApiMode = 'api' | 'mock';

export interface SessionState {
  /** Only set on a Dialogue-owned copy; not an authentication or idempotency key. */
  voiceTurnId?: string;
  role: UserRole;
  userId?: string;
  displayName: string;
  isAuthenticated: boolean;
  areaId: string;
  apiMode: ApiMode;
  isDemoAuthMode: boolean;
  jwtToken?: string;
  setAreaId: (areaId: string) => void;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
  switchDemoSession: (role: UserRole) => void;
}

const DEMO_USERS: Record<UserRole, { userId?: string; displayName: string }> = {
  PUBLIC: { displayName: 'Public Visitor' },
  CITIZEN: { userId: 'citizen-demo-1', displayName: 'Meera' },
  VOLUNTEER: { userId: 'vol-demo-1', displayName: 'Aarav' },
  NGO: { userId: 'ngo-demo-1', displayName: 'Relief NGO Coordinator' },
  ADMIN: { userId: 'admin-demo-1', displayName: 'Operations Admin' },
};

const SessionContext = createContext<SessionState | null>(null);
const demoRoleKey = 'sardi.demo.role';
const demoAreaKey = 'sardi.demo.area';

function savePreference(key: string, value?: string) {
  try {
    if (value === undefined) window.sessionStorage.removeItem(key);
    else window.sessionStorage.setItem(key, value);
  } catch { /* Demo still works when browser storage is unavailable. */ }
}

const tabKey = 'raahat.session.id';
function tabId() {
  try { return window.sessionStorage.getItem(tabKey); } catch { return null; }
}
function sessionRequest(id: string, action: string, refresh?: string) {
  return fetch('/api/session', {
    method: 'POST', cache: 'no-store', redirect: 'error',
    headers: { 'Content-Type': 'application/json', 'X-Session-Id': id },
    body: JSON.stringify({ action, refresh }), signal: AbortSignal.timeout(10000),
  });
}
function clearTab() {
  const id = tabId();
  savePreference(tabKey);
  if (id) void sessionRequest(id, 'clear').catch(() => {});
}
async function verify(base: string, jwtToken: string) {
  const check = await fetch(base + '/session', {
    headers: { Authorization: 'Bearer ' + jwtToken },
    cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(10000),
  });
  if (check.status === 401) return null;
  if (!check.ok) throw Error('The server could not verify your session.');
  const { role, userId } = await check.json();
  return { role, userId, jwtToken };
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const base =
    process.env.NEXT_PUBLIC_API_MODE === 'mock'
      ? undefined
      : process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');
  const demo =
    !base ||
    (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base) &&
      process.env.NEXT_PUBLIC_AUTH_MODE !== 'cognito');
  const [identity, setIdentity] = useState<{ role: UserRole; userId?: string; jwtToken?: string }>(
    demo ? { role: 'CITIZEN', userId: DEMO_USERS.CITIZEN.userId } : { role: 'PUBLIC' },
  );
  const [areaId, updateArea] = useState(AREA_OPTIONS[0].areaId);
  const active = React.useRef(identity);
  active.current = identity;
  const [restoring, setRestoring] = useState(true);
  const [restoreError, setRestoreError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let current = true;
    async function restore() {
      try {
        const area = window.sessionStorage.getItem(demoAreaKey);
        if (area && AREA_OPTIONS.some(option => option.areaId === area)) updateArea(area);
      } catch { /* Storage is optional. */ }
      const id = tabId();
      if (demo || !id || !base?.startsWith('https://')) return;
      const response = await sessionRequest(id, 'restore');
      if (!current) return;
      if (response.status === 401) { clearTab(); forgetConversation(); return; }
      if (!response.ok) throw Error('Restore failed');
      const identity = await verify(base, (await response.json()).access);
      if (!current) return;
      if (identity) setIdentity(identity);
      else { clearTab(); forgetConversation(); }
    }
    restore().catch(() => { if (current) setRestoreError(true); })
      .finally(() => { if (current) setRestoring(false); });
    return () => { current = false; };
  }, [base, demo, retry]);
  useEffect(() => {
    if (!demo) return;
    try {
      const storedRole = window.sessionStorage.getItem(demoRoleKey);
      if (storedRole && storedRole !== 'PUBLIC' && Object.hasOwn(DEMO_USERS, storedRole)) {
        const role = storedRole as UserRole;
        setIdentity({ role, userId: DEMO_USERS[role].userId });
      }
    } catch { /* Use a fresh demo session when storage is unavailable. */ }
  }, [demo]);
  const setAreaId = useCallback((area: string) => {
    updateArea(area);
    savePreference(demoAreaKey, area);
  }, []);
  const value = useMemo<SessionState>(() => {
    const { role } = identity;
    return {
      ...identity,
      displayName: demo ? DEMO_USERS[role].displayName : role.replace('_', ' '),
      isAuthenticated: role !== 'PUBLIC',
      areaId,
      setAreaId,
      apiMode: base ? 'api' : 'mock',
      isDemoAuthMode: demo,
      switchDemoSession(next) {
        if (demo) {
          if (role !== 'PUBLIC' && role !== next) forgetConversation();
          savePreference(demoRoleKey, next === 'PUBLIC' ? undefined : next);
          setIdentity({ role: next, userId: DEMO_USERS[next].userId });
        }
      },
      signOut() {
        if (identity !== active.current) return;
        forgetConversation();
        if (demo) savePreference(demoRoleKey);
        else clearTab();
        setIdentity({ role: 'PUBLIC' });
      },
      async signIn(email, password) {
        const client = process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID;
        const region = process.env.NEXT_PUBLIC_AWS_REGION || 'ap-south-1';
        if (!client || !base?.startsWith('https://'))
          throw Error('Configure the Cognito client and HTTPS API first.');
        const result = await fetch('https://cognito-idp.' + region + '.amazonaws.com/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-amz-json-1.1',
            'X-Amz-Target': 'AWSCognitoIdentityProviderService.InitiateAuth',
          },
          body: JSON.stringify({
            AuthFlow: 'USER_PASSWORD_AUTH',
            ClientId: client,
            AuthParameters: { USERNAME: email.trim(), PASSWORD: password },
          }),
        });
        const response = await result.json();
        const jwtToken = response.AuthenticationResult?.AccessToken;
        if (!jwtToken)
          throw Error(
            response.ChallengeName
              ? 'Complete the account challenge with your coordinator.'
              : 'Sign-in failed. Check your email and password.',
          );
        const verified = await verify(base, jwtToken);
        if (!verified) throw Error('The server could not verify your session.');
        const refresh = response.AuthenticationResult.RefreshToken;
        if (refresh && window.isSecureContext) {
          const id = crypto.randomUUID();
          savePreference(tabKey, id);
          if (tabId() === id) {
            const saved = await sessionRequest(id, 'save', refresh).catch(() => null);
            if (!saved?.ok) savePreference(tabKey);
          }
        }
        setIdentity(verified);
      },
    };
  }, [identity, areaId, base, demo, setAreaId]);

  if (restoring) return <main className="wrap" role="status">Loading workspace...</main>;
  if (restoreError) return <main className="wrap">
    <p role="alert">Could not reconnect to your account.</p>
    <button onClick={() => { setRestoring(true); setRestoreError(false); setRetry(n => n + 1); }}>Retry</button>
    <button onClick={() => { clearTab(); forgetConversation(); setRestoreError(false); }}>Sign out</button>
  </main>;
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionState {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error('useSession must be used within SessionProvider');
  }
  return ctx;
}
