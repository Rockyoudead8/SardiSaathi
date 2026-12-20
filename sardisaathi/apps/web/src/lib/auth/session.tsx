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

function saveDemoPreference(key: string, value?: string) {
  try {
    if (value === undefined) window.sessionStorage.removeItem(key);
    else window.sessionStorage.setItem(key, value);
  } catch { /* Demo still works when browser storage is unavailable. */ }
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
  useEffect(() => {
    if (!demo) return;
    try {
      const storedRole = window.sessionStorage.getItem(demoRoleKey);
      if (storedRole && storedRole !== 'PUBLIC' && Object.hasOwn(DEMO_USERS, storedRole)) {
        const role = storedRole as UserRole;
        setIdentity({ role, userId: DEMO_USERS[role].userId });
      }
      const area = window.sessionStorage.getItem(demoAreaKey);
      if (area && AREA_OPTIONS.some(option => option.areaId === area)) updateArea(area);
    } catch { /* Use a fresh demo session when storage is unavailable. */ }
  }, [demo]);
  const setAreaId = useCallback((area: string) => {
    updateArea(area);
    if (demo) saveDemoPreference(demoAreaKey, area);
  }, [demo]);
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
          saveDemoPreference(demoRoleKey, next === 'PUBLIC' ? undefined : next);
          setIdentity({ role: next, userId: DEMO_USERS[next].userId });
        }
      },
      signOut() {
        forgetConversation();
        if (demo) saveDemoPreference(demoRoleKey);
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
            AuthParameters: { USERNAME: email, PASSWORD: password },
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
        const check = await fetch(base + '/session', {
          headers: { Authorization: 'Bearer ' + jwtToken },
          cache: 'no-store',
        });
        if (!check.ok) throw Error('The server could not verify your session.');
        const { role, userId } = await check.json();
        setIdentity({ role, userId, jwtToken });
      },
    };
  }, [identity, areaId, base, demo, setAreaId]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionState {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error('useSession must be used within SessionProvider');
  }
  return ctx;
}
