'use client';

import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { Card } from '@/components/shared/Card';
import { useSession } from '@/lib/auth/session';

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { role, isDemoAuthMode, switchDemoSession } = useSession();
  const allowed = role === 'ADMIN' || role === 'NGO' || role === 'SHELTER_OPERATOR';

  if (!allowed) {
    return (
      <Card
        title="Admin / NGO Operations Access Required"
        subtitle="Role-based access control is enforced by the backend API"
        action={<ShieldAlert className="h-5 w-5 text-amber-600" />}
      >
        <p className="text-sm text-slate-700">
          Your current session role is <strong>{role}</strong>. Sign in as an authorised Admin,
          NGO Coordinator, or Shelter Operator to access incident verification, shelter inventory,
          donation verification, and dispatch controls.
        </p>
        {isDemoAuthMode && (
          <button
            type="button"
            onClick={() => switchDemoSession('ADMIN')}
            className="mt-4 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500"
          >
            Switch Demo Preview to Admin / NGO
          </button>
        )}
      </Card>
    );
  }

  return <>{children}</>;
}
