'use client';
import Link from 'next/link';
import { House, HeartHandshake, MapPin, Gift, Search, ArrowLeft } from 'lucide-react';
import { useSession } from '@/lib/auth/session';
import { ReliefCall } from './ReliefCall';

const citizenLinks = [
  ['report', 'Report a need', HeartHandshake],
  ['shelters', 'Find shelter', MapPin],
  ['donations', 'Donate supplies', Gift],
  ['track', 'Track status', Search],
  ['rewards', 'SardiPoints', House],
] as const;
export function CitizenActions() {
  return (
    <nav aria-label="Citizen actions" className="actiongrid">
      {citizenLinks.map(([slug, label, Icon]) => (
        <Link href={'/citizen/' + slug} key={slug}>
          <Icon aria-hidden="true" size={24} />
          {label}
        </Link>
      ))}
    </nav>
  );
}
export function ReliefNav({
  volunteer = false,
  children,
}: {
  volunteer?: boolean;
  children: React.ReactNode;
}) {
  const s = useSession();
  return (
    <div className="stack relief">
      <div className="line">
        <Link className="quiet" href="/">
          <ArrowLeft size={16} />
          Home
        </Link>
      </div>
      {volunteer && (!s.isAuthenticated || s.role !== 'VOLUNTEER') ? (
        <div className="panel stack">
          <h2>Volunteer access required</h2>
          <p>
            {s.isDemoAuthMode
              ? 'Select Volunteer in the demo role menu to see assignments.'
              : 'Sign in with a volunteer account to see assignments.'}
          </p>
        </div>
      ) : (
        <>
          {!volunteer && children}
          {(volunteer || ['PUBLIC', 'CITIZEN'].includes(s.role)) && (
            <ReliefCall key={[s.userId, s.areaId, s.role].join('/')} volunteer={volunteer} />
          )}
          {volunteer && children}
        </>
      )}
    </div>
  );
}
