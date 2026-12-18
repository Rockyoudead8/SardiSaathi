'use client';

import React, { createContext, useContext, useMemo, useState } from 'react';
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
  CITIZEN: { userId: 'citizen-demo-1', displayName: 'Meera (Demo Citizen)' },
  VOLUNTEER: { userId: 'vol-demo-1', displayName: 'Aarav (Demo Volunteer)' },
  SHELTER_OPERATOR: { userId: 'shelter-op-1', displayName: 'Shelter Operator (Demo)' },
  NGO: { userId: 'ngo-demo-1', displayName: 'Relief NGO Coordinator (Demo)' },
  ADMIN: { userId: 'admin-demo-1', displayName: 'Operations Admin (Demo)' },
};

const SessionContext = createContext<SessionState | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const base =
    process.env.NEXT_PUBLIC_API_MODE === 'mock'
      ? undefined
      : process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');
  const demo =
    !base ||
    (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base) &&
      process.env.NEXT_PUBLIC_AUTH_MODE !== 'cognito');
  const [identity, setIdentity] = useState<{ role: UserRole; userId?: string; jwtToken?: string }>({
    role: 'PUBLIC',
  });
  const [areaId, setAreaId] = useState(AREA_OPTIONS[0].areaId);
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
          setIdentity({ role: next, userId: DEMO_USERS[next].userId });
        }
      },
      signOut() {
        forgetConversation();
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
  }, [identity, areaId, base, demo]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionState {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error('useSession must be used within SessionProvider');
  }
  return ctx;
}
