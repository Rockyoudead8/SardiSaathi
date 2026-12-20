'use client';
import ProfileDetails from '@/components/shared/ProfileDetails';
import { DataRefresh } from '@/components/shared/Workspace';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';
import {
  Snowflake,
  LayoutDashboard,
  TriangleAlert,
  House,
  Gift,
  Users,
  ChartNoAxesCombined,
  MapPin,
  RefreshCw,
  CircleUserRound,
  X,
} from 'lucide-react';
import { AREA_OPTIONS, useSession } from '@/lib/auth/session';
import { SnowflakeCursor } from './SnowflakeCursor';
import { Snowfall } from './Snowfall';
import type { UserRole } from '@sardisaathi/shared-contracts';

const nav = [
  ['', 'Overview', LayoutDashboard],
  ['incidents', 'Incidents', TriangleAlert],
  ['shelters', 'Shelters', House],
  ['donations', 'Donations', Gift],
  ['volunteers', 'Dispatch', Users],
  ['analytics', 'Analytics', ChartNoAxesCombined],
] as const;
const roles: Record<UserRole, string> = {
  PUBLIC: 'Citizen',
  CITIZEN: 'Citizen',
  VOLUNTEER: 'Volunteer',
  ADMIN: 'Admin',
  NGO: 'NGO',
};

export function AppShell({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator)
      navigator.serviceWorker
        .register('/sw.js')
        .catch(() => console.warn('Offline notice unavailable'));
  }, []);
  const path = usePathname(),
    s = useSession(),
    r = s.role;
  const profile = useRef<HTMLDialogElement>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  useEffect(() => {
    if (!s.isAuthenticated) profile.current?.close();
  }, [s.isAuthenticated]);
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [rev, refresh] = useState(0);
  const ops = r === 'ADMIN' || r === 'NGO';
  const winterPage = path === '/citizen/donations' || path === '/citizen/rewards';
  const page = path.split('/')[2] || '';
  const title = path === '/profile' ? 'My profile' : path.startsWith('/citizen')
    ? ({
        report: 'Request help',
        shelters: 'Find shelter',
        donations: 'Donate supplies',
        track: 'Track a report or donation',
        rewards: 'Seva Points',
      }[page] ?? 'Citizen services')
    : path.startsWith('/volunteer')
      ? 'Volunteer workspace'
      : page === 'incidents' && path.split('/')[3]
        ? 'Incident review'
        : page
          ? nav.find((n) => n[0] === page)?.[1]
          : ops
            ? 'Response overview'
            : r === 'VOLUNTEER'
              ? 'Volunteer shift'
              : 'Citizen services';
  const blocked =
    path.startsWith('/admin') && (!ops || !nav.some((n) => n[0] === page));
  return (
    <>
      {winterPage && <SnowflakeCursor />}
      <header className="top">
        <div className="wrap bar">
          <Link href="/" className="brand">
            <span>
              <Snowflake size={32} aria-hidden="true" />
            </span>
            Raahat
          </Link>
          {ops && (
            <nav>
              {nav.map(([key, label, Icon]) => (
                <Link
                  key={key}
                  aria-current={key === page ? 'page' : undefined}
                  href={key ? '/admin/' + key : '/'}
                >
                  <Icon size={17} />
                  {label}
                </Link>
              ))}
            </nav>
          )}
          <div className="account">
            {s.isAuthenticated ? (
              <button type="button" className="quiet profile-button" aria-label="My profile"
                title="My profile" aria-haspopup="dialog" onClick={() => {
                  setProfileOpen(true);
                  profile.current?.showModal();
                }}>
                <CircleUserRound size={19} aria-hidden="true" />
              </button>
            ) : <Link className="quiet profile-button" href="/profile" aria-label="My profile" title="My profile"
              aria-current={path === '/profile' ? 'page' : undefined}>
              <CircleUserRound size={19} aria-hidden="true" />
            </Link>}
            {s.isDemoAuthMode ? (
              <label className="selectwrap role-select">
                <Users size={16} aria-hidden="true" />
                <select
                  aria-label="Workspace role"
                  value={r === 'PUBLIC' ? 'CITIZEN' : r === 'NGO' ? 'ADMIN' : r}
                  onChange={(e) => s.switchDemoSession(e.target.value as UserRole)}
                >
                  {Object.entries(roles)
                    .filter(([key]) => key !== 'PUBLIC' && key !== 'NGO')
                    .map(([key, name]) => (
                      <option key={key} value={key}>
                        {name}
                      </option>
                    ))}
                </select>
              </label>
            ) : s.isAuthenticated ? (
              <span>{roles[r]}</span>
            ) : (
              <button className="primary" onClick={() => { setError(''); dialog.current?.showModal(); }}>
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>
      <dialog ref={profile} aria-label="My profile" onClose={() => setProfileOpen(false)}>
        <div className="between">
          <h2>My profile</h2>
          <button type="button" aria-label="Close profile" onClick={() => profile.current?.close()}><X /></button>
        </div>
        {profileOpen && s.isAuthenticated && <ProfileDetails embedded key={s.userId} />}
      </dialog>
      <dialog ref={dialog} onClose={() => { dialog.current?.querySelector('form')?.reset(); setError(''); }} onCancel={e => { if (busy) e.preventDefault(); }}>
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            setBusy(true);
            setError('');
            try {
              await s.signIn(form.email.value, form.password.value);
              form.reset();
              dialog.current?.close();
            } catch (err) {
              setError((err as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="between">
            <h2>Sign in</h2>
            <button type="button" aria-label="Close" disabled={busy} onClick={() => dialog.current?.close()}>
              <X />
            </button>
          </div>
          <label>
            Email
            <input type="email" name="email" autoComplete="username" required />
          </label>
          <label>
            Password
            <input type="password" name="password" autoComplete="current-password" required />
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={busy}>
            {busy ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </dialog>
      <main className={winterPage ? 'wrap winter-page' : 'wrap'}>
        <div className={path === '/' ? 'heading frost-heading' : 'heading'}>
          <h1>{title}</h1>
          <div className="line">
            {winterPage && <Snowfall />}
            <label className="selectwrap">
              <MapPin size={16} aria-hidden="true" />
              <select
                aria-label="Area"
                value={s.areaId}
                onChange={(e) => s.setAreaId(e.target.value)}
              >
                {AREA_OPTIONS.map((a) => (
                  <option key={a.areaId} value={a.areaId}>
                    {a.label.split(' (')[0]}
                  </option>
                ))}
              </select>
            </label>
            {!['/citizen/report', '/citizen/track', '/volunteer/profile', '/profile'].includes(path) && <button
              className="quiet"
              title="Refresh data"
              aria-label="Refresh data"
              onClick={() => refresh((x) => x + 1)}
            >
              <RefreshCw size={16} />
            </button>}
          </div>
        </div>
        <div key={[s.areaId, r, s.userId].join('/')}>
          {blocked ? (
            <div className="panel stack">
              <h2>Coordinator access required</h2>
              <p>Use an authorised account to open this workspace.</p>
              <Link className="link" href="/">
                Return home
              </Link>
            </div>
          ) : (
            <DataRefresh.Provider value={rev}>{children}</DataRefresh.Provider>
          )}
        </div>
      </main>
      <footer className="wrap between">
        <span>Raahat · Cold wave response</span>
        <span>
          {s.apiMode === 'mock'
            ? 'Simulated data · resets on reload'
            : s.isDemoAuthMode
              ? 'Local workspace · illustrative records'
              : 'Operations portal'}{' '}
          · Times in IST
        </span>
      </footer>
    </>
  );
}
