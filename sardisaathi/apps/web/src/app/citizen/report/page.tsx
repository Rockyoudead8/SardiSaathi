'use client';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import type {
  CreateIncidentRequest,
  IncidentNeedType,
  VulnerabilitySignals,
} from '@sardisaathi/shared-contracts';
import { Panel, human } from '@/components/shared/Workspace';
import { Receipt, useSubmission, type ReceiptData } from '@/components/shared/Submission';
import { relief } from '@/lib/api/relief';
import { AREA_OPTIONS, useSession } from '@/lib/auth/session';
import { interpret, needs, signals } from '@/lib/voice/guide';
import { assist } from '@/lib/voice/agent';
import { usePhotoAttachment } from '@/components/shared/PhotoAttachment';

export default function Report() {
  return <Suspense fallback={<p>Loading report form…</p>}><ReportForm /></Suspense>;
}

function ReportForm() {
  const params = useSearchParams();
  const { areaId } = useSession();
  const shelterId = params.get('shelterId') ?? '';
  const name = params.get('shelter')?.trim().slice(0, 160);
  const party = Number(params.get('people'));
  const booking = params.get('area') === areaId && /^[\w-]{1,64}$/.test(shelterId) && name
    ? { shelterId, name, people: Number.isInteger(party) && party >= 1 && party <= 100 ? party : undefined }
    : undefined;
  const [result, save] = useState<ReceiptData>();
  if (result) return (
    <div className="stack">
      {booking && <p className="notice">Booking request sent for coordinator review. No bed has been reserved.</p>}
      <Receipt result={result} reset={() => save(undefined)} />
    </div>
  );
  return <Draft key={params.toString()} save={save} booking={booking} />;
}
function Draft({ save, booking }: {
  save: (data: ReceiptData) => void;
  booking?: { shelterId: string; name: string; people?: number };
}) {
  const s = useSession(),
    { busy, run, feedback } = useSubmission();
  const [description, describe] = useState(booking ? 'Requesting shelter accommodation.' : ''),
    [place, locate] = useState(''),
    [count, number] = useState(booking?.people ? String(booking.people) : ''),
    [types, choose] = useState<IncidentNeedType[]>(booking ? ['SHELTER'] : []),
    [flags, mark] = useState<VulnerabilitySignals>({}),
    [review, show] = useState(false),
    [landmark, pin] = useState('');
  const [suggestion, suggest] = useState('');
  const photo = usePhotoAttachment('REPORT_PHOTO');
  const [requestKey] = useState(() => crypto.randomUUID());
  const medical = types.includes('MEDICAL_EMERGENCY') || needs.MEDICAL_EMERGENCY.test(description);
  const area = AREA_OPTIONS.find((a) => a.areaId === s.areaId)?.label;
  const people = Number(count);
  const validCount = Number.isInteger(people) && people >= 1 && people <= 100;
  const ready = description.trim().length >= 5 && place.trim().length >= 3 && validCount && types.length > 0;
  function extract() {
    void run(async () => {
      const parsed = interpret(description);
      const draft = (
        s.jwtToken
          ? await assist('report', description, s.areaId, s.jwtToken).catch(() => null)
          : null
      )?.draft;
      choose(current => [...new Set([...current, ...parsed.types, ...(draft?.needs ?? [])])]);
      const suggested = { ...parsed.flags };
      for (const key of Object.keys(signals) as (keyof VulnerabilitySignals)[]) {
        if (draft?.[key]) suggested[key] = true;
      }
      mark(current => ({ ...current, ...suggested }));
      if (draft?.affectedCount) number(current => current || String(draft.affectedCount));
      suggest(
        draft
          ? 'AI suggestions applied. Check the selections before continuing.'
          : 'Guided input applied. Check the selections and fill any gaps.',
      );
    });
  }
  const body: CreateIncidentRequest = {
    areaId: s.areaId,
    idempotencyKey: requestKey,
    approximateLocation: place.trim(),
    exactLandmarkOpsOnly: landmark.trim() || undefined,
    description: booking
      ? `Preferred shelter: ${booking.name} (${booking.shelterId}). ${description.trim()}`
      : description.trim(),
    affectedCount: people,
    needTypes: types,
    vulnerabilitySignals: { ...flags, suspectedMedicalEmergency: medical },
    sourceChannel: 'WEB_FORM',
  };
  const emergency = (
    <div className={medical ? 'notice danger' : 'notice'} role={medical ? 'alert' : undefined}>
      <b>
        {medical ? 'Possible medical emergency. ' : 'Immediate danger? '}
        <a href="tel:112" className="underline">
          Call 112 now
        </a>
        .
      </b>{' '}
      Do not wait for a reply here.{' '}
      {medical && 'This report will be flagged for human review when submitted.'}
    </div>
  );
  const bookingNotice = booking && (
    <p className="notice">Preferred shelter: <strong>{booking.name}</strong>. A coordinator will review your request. No bed is held or confirmed yet.</p>
  );
  if (review)
    return (
      <Panel title={booking ? 'Review booking request' : 'Review report'} aside={<small>2 of 2</small>}>
        <div className="stack">
          {emergency}
          {bookingNotice}
          <h3>
            {types.map(human).join(' · ')} · {count} {count === '1' ? 'person' : 'people'}
          </h3>
          <p>
            {place} · {area}
          </p>
          {landmark && <p>Private landmark: {landmark}</p>}
          <p>{description}</p>
          {photo.preview}
          <p>
            {Object.entries(signals)
              .filter(([k]) => flags[k as keyof VulnerabilitySignals])
              .map(([, v]) => v)
              .join(' · ')}
          </p>
          <small>
            Submitting sends an unverified report for coordinator review.{' '}
            {s.isDemoAuthMode && 'This local workspace does not dispatch assistance.'}
          </small>
          {feedback}
          <div className="line">
            <button className="quiet" disabled={busy} onClick={() => show(false)}>
              Edit details
            </button>
            <button
              className="primary"
              disabled={busy}
               onClick={() => run(async () => save(await relief(s).report({ ...body, photoObjectKey: await photo.objectKey() })))}
            >
              {busy ? 'Submitting…' : 'Confirm and submit'}
            </button>
          </div>
        </div>
      </Panel>
    );
  return (
    <div className="split">
      <Panel title={booking ? 'Request a shelter booking' : 'Request help for yourself or someone else'} aside={<small>1 of 2 · {area}</small>}>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (ready) show(true);
          }}
        >
          {emergency}
          {bookingNotice}
          {booking && !booking.people && !count && <p role="alert">Enter the number of people for this booking (1 to 100).</p>}
          {feedback}
          <label>
            What’s happening?
            <textarea
              required
              minLength={5}
              maxLength={booking ? 1700 : 2000}
              readOnly={busy}
              value={description}
              onChange={(e) => { describe(e.target.value); suggest(''); }}
              placeholder="Describe the situation without names or phone numbers."
            />
          </label>
          {description.trim().length >= 5 && (
            <button type="button" className="link" disabled={busy} onClick={extract}>
              {busy ? 'Checking…' : 'Suggest needs from description'}
            </button>
          )}
          {suggestion && <small role="status">{suggestion}</small>}
          <div className="fields">
            <label>
              Approximate location
              <input
                required
                maxLength={200}
                minLength={3}
                value={place}
                onChange={(e) => locate(e.target.value)}
                placeholder="Neighbourhood or metro station"
              />
            </label>
            <label>
              People affected
              <input
                type="number"
                required
                min={1}
                max={100}
                aria-invalid={!!count && !validCount}
                value={count}
                onChange={(e) => number(e.target.value)}
              />
              {count && !validCount &&
                <small role="alert">Enter a whole number from 1 to 100.</small>}
            </label>
          </div>
          <label>
            Precise landmark · responders only (optional)
            <input maxLength={250} value={landmark} onChange={(e) => pin(e.target.value)} />
          </label>
          <b>Help needed · choose at least one</b>
          <div className="choices">
            {(Object.keys(needs) as IncidentNeedType[]).map((k) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={types.includes(k)}
                  disabled={!!booking && k === 'SHELTER'}
                  onChange={(e) =>
                    choose(e.target.checked ? [...types, k] : types.filter((x) => x !== k))
                  }
                />
                {human(k)}
              </label>
            ))}
          </div>
          <b>Who is at risk? (optional)</b>
          <div className="choices">
            {Object.entries(signals).map(([k, v]) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={!!flags[k as keyof VulnerabilitySignals]}
                  onChange={(e) => mark({ ...flags, [k]: e.target.checked })}
                />
                {v}
              </label>
            ))}
          </div>
          {photo.picker}
          {photo.preview}
          <button className="primary" disabled={busy || !ready}>
            {booking ? 'Review booking request' : 'Review report'}
          </button>
        </form>
      </Panel>
      <div className="stack">
        <Panel title="Before you submit">
          <p>
            Use a general area in the location field. Put exact directions in the private landmark
            field. Save the tracking token after you submit.
          </p>
        </Panel>
      </div>
    </div>
  );
}
