'use client';

import { useState } from 'react';
import { Panel } from '@/components/shared/Workspace';
import { useSession } from '@/lib/auth/session';

export default function Profile() {
  const session = useSession();
  const [mobile, setMobile] = useState('');
  const [aadhaar, setAadhaar] = useState('');
  const [saved, setSaved] = useState(false);

  return (
    <div className="split">
      <Panel title="Profile details" aside={<span className="demo">Prototype</span>}>
        <form className="stack" autoComplete="off" onSubmit={(event) => {
          event.preventDefault();
          setSaved(true);
        }}>
          <strong>{session.displayName}</strong>
          <p className="notice">Use sample details only. This preview does not verify your identity. Information is cleared when you leave the page.</p>
          <label>
            Sample mobile number
            <input type="tel" inputMode="numeric" required pattern="[0-9]{10}" maxLength={10}
              value={mobile} onChange={(event) => { setMobile(event.target.value); setSaved(false); }} />
          </label>
          <label>
            Sample Aadhaar number
            <input type="password" inputMode="numeric" required pattern="[0-9]{12}" maxLength={12}
              value={aadhaar} onChange={(event) => { setAadhaar(event.target.value); setSaved(false); }} />
          </label>
          <div className="line">
            <button type="button" className="quiet" onClick={() => {
              setMobile('0000000000');
              setAadhaar('000000000000');
              setSaved(false);
            }}>Use sample details</button>
            <button className="primary">Save preview</button>
          </div>
          {saved && <p role="status">Preview saved · Mobile ending {mobile.slice(-4)} · Aadhaar ending {aadhaar.slice(-4)}</p>}
        </form>
      </Panel>
    </div>
  );
}
