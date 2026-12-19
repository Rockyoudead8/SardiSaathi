'use client';

import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { Card } from '@/components/shared/Card';
import { useSession } from '@/lib/auth/session';

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { role, isDemoAuthMode, switchDemoSession } = useSession();
  const allowed = role === 'ADMIN' || role === 'NGO';

  if (!allowed) {
    return (
      <Card
        title="Admin / NGO Operations Access Required"
        subtitle="Role-based access control is enforced by the backend API"
        action={<ShieldAlert className="h-5 w-5 text-black" />}
      >
        <p className="text-sm text-black">
          Your current session role is <strong>{role}</strong>. Sign in as an authorised coordinator
          to access incident verification, shelter inventory,
          donation verification, and dispatch controls.
        </p>
        {isDemoAuthMode && (
          <button
            type="button"
            onClick={() => switchDemoSession('ADMIN')}
            className="mt-4 bg-black px-4 py-2 text-xs font-semibold text-white hover:bg-black"
          >
            Switch Demo Preview to Admin / NGO
          </button>
        )}
      </Card>
    );
  }

  return <>{children}</>;
}
