'use client';
import Link from 'next/link';
import { useState } from 'react';
import { HeartHandshake, MapPin, Gift, Search, ArrowLeft } from 'lucide-react';
import { useSession } from '@/lib/auth/session';
import { ReliefCall } from './ReliefCall';

const citizenLinks = [
  ['shelters', 'Find shelter', 'Check beds and directions.', 'आश्रय खोजें', 'खाली बिस्तर और रास्ता देखें।', MapPin],
  ['report', 'Request help', 'For yourself or someone else.', 'मदद माँगें', 'अपने लिए या किसी और के लिए।', HeartHandshake],
  ['donations', 'Donate supplies', 'See what your area needs.', 'सामान दान करें', 'देखें आपके इलाके में क्या चाहिए।', Gift],
  ['track', 'Track a report or donation', 'Check what happened next.', 'रिपोर्ट या दान की स्थिति', 'जानें आगे क्या हुआ।', Search],
] as const;
export function CitizenActions() {
  const [hindi, setHindi] = useState(false);
  return (
    <section className="stack" lang={hindi ? 'hi' : 'en'}>
    <div className="between">
      <h2>{hindi ? 'आज आप क्या करना चाहते हैं?' : 'What would you like to do today?'}</h2>
      <button className="link" type="button" onClick={() => setHindi(!hindi)}>{hindi ? 'English' : 'हिन्दी'}</button>
    </div>
    <nav aria-label="Citizen actions" className="actiongrid">
      {citizenLinks.map(([slug, label, hint, hindiLabel, hindiHint, Icon]) => (
        <Link href={'/citizen/' + slug} key={slug} aria-label={hindi ? hindiLabel : label}>
          <Icon aria-hidden="true" size={24} />
          <strong className={slug === 'track' ? 'action-full-label' : undefined}>{hindi ? hindiLabel : label}</strong>
          {slug === 'track' && <strong className="action-short-label">{hindi ? 'स्थिति देखें' : 'Track status'}</strong>}
          <span className="action-hint">{hindi ? hindiHint : hint}</span>
        </Link>
      ))}
    </nav>
    <small>{hindi ? 'तत्काल खतरा है?' : 'Immediate danger?'} <a className="link" href="tel:112">{hindi ? '112 पर कॉल करें' : 'Call 112'}</a></small>
    </section>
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
              ? 'Select Volunteer in the workspace role menu to see assignments.'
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
