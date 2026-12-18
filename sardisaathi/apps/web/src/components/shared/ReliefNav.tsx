'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  House,
  HeartHandshake,
  MapPin,
  Gift,
  Search,
  ClipboardList,
  Briefcase,
  UserRound,
  ArrowLeft,
} from 'lucide-react';
import { useSession } from '@/lib/auth/session';
import { ReliefCall } from './ReliefCall';

const citizenLinks = [
  ['report', 'Report a need', HeartHandshake],
  ['shelters', 'Find shelter', MapPin],
  ['donations', 'Donate supplies', Gift],
  ['track', 'Track status', Search],
  ['rewards', 'SardiPoints', House],
] as const;
const volunteerLinks = [
  ['tasks', 'Nearby tasks', ClipboardList],
  ['assignments', 'My assignments', Briefcase],
  ['profile', 'Availability', UserRound],
] as const;
export function ReliefNav({
  volunteer = false,
  children,
}: {
  volunteer?: boolean;
  children: React.ReactNode;
}) {
  const path = usePathname(),
    s = useSession();
  const base = volunteer ? '/volunteer/' : '/citizen/';
  return (
    <div className="stack relief">
      <div className="line">
        <Link className="quiet" href="/">
          <ArrowLeft size={16} />
          Home
        </Link>
        {(volunteer ? volunteerLinks : citizenLinks).map(([slug, label, Icon]) => (
          <Link
            key={slug}
            className={path === base + slug ? 'primary' : 'quiet'}
            aria-current={path === base + slug ? 'page' : undefined}
            href={base + slug}
          >
            <Icon size={16} />
            {label}
          </Link>
        ))}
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
          {(volunteer || ['PUBLIC', 'CITIZEN'].includes(s.role)) && (
            <ReliefCall key={[s.userId, s.areaId, s.role].join('/')} volunteer={volunteer} />
          )}
          {children}
        </>
      )}
    </div>
  );
}
