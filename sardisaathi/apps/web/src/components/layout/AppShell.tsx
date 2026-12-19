'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';
import {
  Snowflake,
  MapPin,
  ChevronDown,
  RefreshCw,
  LogOut,
  X,
} from 'lucide-react';
import { AREA_OPTIONS, useSession } from '@/lib/auth/session';
import { NavigationDrawer } from './NavigationDrawer';
import { Snowfall } from './Snowfall';
import { HeroFrost } from './HeroFrost';
import { SnowflakeCursor } from './SnowflakeCursor';
import type { UserRole } from '@sardisaathi/shared-contracts';

const adminLinks = [
  ['/', 'Overview'],
  ['/admin/incidents', 'Incidents'],
  ['/admin/shelters', 'Shelters'],
  ['/admin/donations', 'Donations'],
  ['/admin/volunteers', 'Dispatch'],
  ['/admin/analytics', 'Analytics'],
] as const;

const citizenServices = [
  ['/citizen/report', 'Report a need'],
  ['/citizen/shelters', 'Find shelter'],
  ['/citizen/donations', 'Donate supplies'],
  ['/citizen/track', 'Track status'],
  ['/citizen/rewards', 'SardiPoints'],
] as const;

const roles: Record<UserRole, string> = {
  PUBLIC: 'Citizen',
  CITIZEN: 'Citizen',
  VOLUNTEER: 'Volunteer',
  ADMIN: 'Admin',
  NGO: 'Admin',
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
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [rev, refresh] = useState(0);
  const ops = r === 'ADMIN' || r === 'NGO';
  const citizen = r === 'PUBLIC' || r === 'CITIZEN';
  const page = path.split('/')[2] || '';
  const adminSection = adminLinks.find(([href]) => href === (page ? '/admin/' + page : '/'));
  const title = path.startsWith('/citizen')
    ? (citizenServices.find(([href]) => href === path)?.[1] ?? 'Citizen services')
    : path.startsWith('/volunteer')
      ? 'Volunteer workspace'
      : page === 'incidents' && path.split('/')[3]
        ? 'Incident review'
        : page
          ? adminSection?.[1]
          : ops
            ? 'Response overview'
            : r === 'VOLUNTEER'
              ? 'Volunteer shift'
              : 'Cold wave overview';
  const blocked =
    path.startsWith('/admin') && (!ops || !adminSection);
  return (
    <>
      <SnowflakeCursor />
      <a href="#main-content" className="primary skip-link">Skip to content</a>
      <header className="top">
        <div className="wrap bar">
          <div className="brand-group">
            {citizen && <NavigationDrawer key="citizen" label="Citizen services" links={citizenServices} />}
            {ops && <NavigationDrawer key="admin" label="Admin navigation" links={adminLinks} />}
            <Link href="/" className="brand">
              <span>
                <Snowflake size={23} />
              </span>
              SardiSaathi
            </Link>
          </div>
          <div className="account">
            <div className="account-snow">
              {s.isDemoAuthMode && <span className="demo">Demo data</span>}
              <Snowfall />
            </div>
            {s.isDemoAuthMode ? (
              <>
                <label className="selectwrap role-select">
                  <select
                    aria-label="Demo role"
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
                  <ChevronDown size={15} />
                </label>
                {citizen && (
                  <button
                    className="link"
                    onClick={() => (r === 'PUBLIC' ? s.switchDemoSession('CITIZEN') : s.signOut())}
                  >
                    {r === 'PUBLIC' ? 'Demo sign in' : 'Sign out'}
                  </button>
                )}
              </>
            ) : s.isAuthenticated ? (
              <button className="quiet" onClick={s.signOut}>
                {roles[r]} <LogOut size={16} />
              </button>
            ) : (
              <button className="primary" onClick={() => dialog.current?.showModal()}>
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>
      <dialog ref={dialog}>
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
            <button type="button" aria-label="Close" onClick={() => dialog.current?.close()}>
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
            Sign in
          </button>
        </form>
      </dialog>
      <main id="main-content" tabIndex={-1} className="wrap">
        <div className={path === '/' ? 'heading heading-home' : 'heading'}>
          {path === '/' && <HeroFrost />}
          <div className="heading-title">
            <h1>{title}</h1>
            {path === '/' && <p className="display-title" aria-hidden="true">SardiSaathi</p>}
          </div>
          <div className="line">
            <label className="selectwrap area">
              <MapPin size={16} />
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
              <ChevronDown size={15} />
            </label>
            <button
              className="quiet"
              title="Refresh data"
              aria-label="Refresh data"
              onClick={() => refresh((x) => x + 1)}
            >
              <RefreshCw size={16} />
            </button>
          </div>
        </div>
        <div key={[s.areaId, r, rev].join('/')}>
          {blocked ? (
            <div className="panel stack">
              <h2>Coordinator access required</h2>
              <p>Use an authorised account to open this workspace.</p>
              <Link className="link" href="/">
                Return home
              </Link>
            </div>
          ) : (
            children
          )}
        </div>
      </main>
      <footer className="wrap between">
        <span>SardiSaathi · Cold wave response</span>
        <span>
          {s.apiMode === 'mock'
            ? 'Simulated data · resets on reload'
            : s.isDemoAuthMode
              ? 'Local demo · synthetic operations'
              : 'Operations portal'}{' '}
          · Times in IST
        </span>
      </footer>
    </>
  );
}
