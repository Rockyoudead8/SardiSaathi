'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Panel } from '@/components/shared/Workspace';
import { useSession } from '@/lib/auth/session';

export default function ProfileDetails({ embedded = false }: { embedded?: boolean }) {
  const session = useSession();
  const [mobile, setMobile] = useState('');
  const [aadhaar, setAadhaar] = useState('');
  const [saved, setSaved] = useState(false);

  return (
    <div className={embedded ? undefined : "split"}>
      <Panel title="Profile details">
        <form className="stack" autoComplete="off" onSubmit={(event) => {
          event.preventDefault();
          setSaved(true);
        }}>
          <div className="between">
            <strong>{session.isAuthenticated ? session.displayName : 'Guest'}</strong>
            {session.isAuthenticated && !session.isDemoAuthMode && (
              <button type="button" className="quiet" onClick={session.signOut}>Sign out</button>
            )}
          </div>
          {!embedded && <Link href="/" className="link">Return home</Link>}
          <p className="notice">Use fictional numbers only. Details stay on this page and are cleared when you leave. No identity verification takes place.</p>
          <label>
            Mobile number
            <input type="tel" inputMode="numeric" required pattern="[0-9]{10}" maxLength={10}
              value={mobile} onChange={(event) => { setMobile(event.target.value); setSaved(false); }} />
          </label>
          <label>
            Aadhaar number
            <input type="password" inputMode="numeric" required pattern="[0-9]{12}" maxLength={12}
              value={aadhaar} onChange={(event) => { setAadhaar(event.target.value); setSaved(false); }} />
          </label>
          <div className="line">
            <button type="button" className="quiet" onClick={() => {
              setMobile('0000000000');
              setAadhaar('000000000000');
              setSaved(false);
            }}>Fill with fictional numbers</button>
            <button className="primary">Apply details</button>
          </div>
          {saved && <p role="status">Details applied · Mobile ending {mobile.slice(-4)} · Aadhaar ending {aadhaar.slice(-4)}</p>}
        </form>
      </Panel>
    </div>
  );
}
