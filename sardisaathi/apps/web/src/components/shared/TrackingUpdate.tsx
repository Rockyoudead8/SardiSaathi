import type { DonationPublicView, PublicIncidentView } from '@sardisaathi/shared-contracts';
import { human, Tag, time } from './Workspace';

const incidentUpdate: Record<PublicIncidentView['status'], string> = {
  REPORTED: 'Report received. It is waiting for coordinator review.',
  TRIAGE: 'A coordinator is reviewing the request.',
  NEEDS_VERIFICATION: 'The report needs verification before the response can proceed.',
  ASSISTANCE_REQUIRED: 'Help is needed. No volunteer assignment has been recorded yet.',
  VOLUNTEER_ASSIGNED: 'A volunteer has been assigned.',
  IN_PROGRESS: 'Work on this request is underway.',
  RESOLUTION_PENDING_VERIFICATION: 'A response has been reported. A coordinator still needs to verify the outcome.',
  RESOLVED: 'A coordinator has verified the resolution of this report.',
  DUPLICATE: 'This report was marked as a duplicate.',
  CANCELLED: 'This report was cancelled.',
  UNABLE_TO_RESOLVE: 'The team could not resolve this report.',
};

const donationUpdate: Record<DonationPublicView['status'], string> = {
  DRAFT: 'Your offer is still a draft.',
  SUBMITTED: 'Offer registered. Wait for a coordinator to confirm the handover.',
  PENDING_VERIFICATION: 'Handover recorded. The quantity received is awaiting verification.',
  PARTIALLY_VERIFIED: 'Receipt of part of your offer has been verified.',
  VERIFIED: 'Receipt of your donation has been verified.',
  REWARDED: 'Receipt has been verified and points have been credited.',
  REJECTED: 'The offer was not approved during verification.',
  CANCELLED: 'This donation was cancelled.',
};

export type TrackingRecord = DonationPublicView | PublicIncidentView;

export function TrackingUpdate({ record }: { record: TrackingRecord }) {
  const incident = 'incidentId' in record;
  const offered = !incident ? record.items.reduce((total, item) => total + item.quantity, 0) : 0;
  const verified = !incident ? record.verifiedQuantityTotal : undefined;
  return (
    <div className="stack" role="status">
      <div className="between"><Tag value={record.status} /><small>Updated {time(record.updatedAt)}</small></div>
      {incident ? <>
        <b>{incidentUpdate[record.status]}</b>
        <p>{record.approximateLocation} · {record.needTypes.map(human).join(' · ')} · {record.affectedCount} affected</p>
        <small>{human(record.sourceType)} · {human(record.priorityLevel)} priority</small>
        {record.medicalEscalationRequired && <p>Immediate danger? <a className="link" href="tel:112">Call 112</a>.</p>}
      </> : <>
        <b>{donationUpdate[record.status]}</b>
        <p>You offered: {record.items.map(i => `${i.quantity} ${i.unit} of ${human(i.category).toLowerCase()}`).join(', ')}.</p>
        {verified != null && <p>Verified as received: {verified} of {offered}.
          {verified < offered && ` Receipt of the remaining ${offered - verified} has not been confirmed.`}</p>}
        <p>{record.collectionZone} · {human(record.handoverMethod)}</p>
        <small>{record.pointsCredited ?? 0} Seva Points credited</small>
      </>}
    </div>
  );
}
