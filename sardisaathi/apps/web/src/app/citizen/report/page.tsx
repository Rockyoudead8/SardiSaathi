'use client';
import { useState } from 'react';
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
  const [result, save] = useState<ReceiptData>();
  return result ? <Receipt result={result} reset={() => save(undefined)} /> : <Draft save={save} />;
}
function Draft({ save }: { save: (data: ReceiptData) => void }) {
  const s = useSession(),
    { busy, run, feedback } = useSubmission();
  const [description, describe] = useState(''),
    [place, locate] = useState(''),
    [count, number] = useState(''),
    [types, choose] = useState<IncidentNeedType[]>([]),
    [flags, mark] = useState<VulnerabilitySignals>({}),
    [review, show] = useState(false),
    [landmark, pin] = useState('');
  const [suggestion, suggest] = useState('');
  const photo = usePhotoAttachment('REPORT_PHOTO');
  const [requestKey] = useState(() => crypto.randomUUID());
  const medical = types.includes('MEDICAL_EMERGENCY') || needs.MEDICAL_EMERGENCY.test(description);
  const area = AREA_OPTIONS.find((a) => a.areaId === s.areaId)?.label;
  const ready = description.trim().length >= 5 && place.trim().length >= 3 && !!count && types.length > 0;
  function extract() {
    void run(async () => {
      const parsed = interpret(description);
      const draft = (
        s.jwtToken
          ? await assist('report', description, s.areaId, s.jwtToken).catch(() => null)
          : null
      )?.draft;
      choose([...new Set([...types, ...parsed.types, ...(draft?.needs ?? [])])]);
      const suggested = { ...flags, ...parsed.flags };
      for (const key of Object.keys(signals) as (keyof VulnerabilitySignals)[]) {
        if (draft?.[key]) suggested[key] = true;
      }
      mark(suggested);
      if (!count && draft?.affectedCount) number(String(draft.affectedCount));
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
    description: description.trim(),
    affectedCount: Number(count),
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
  if (review)
    return (
      <Panel title="Review report" aside={<small>2 of 2</small>}>
        <div className="stack">
          {emergency}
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
            {s.isDemoAuthMode && 'Demo only.'}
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
      <Panel title="Request help for yourself or someone else" aside={<small>1 of 2 · {area}</small>}>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (ready) show(true);
          }}
        >
          {emergency}
          <label>
            What’s happening?
            <textarea
              required
              minLength={5}
              maxLength={2000}
              value={description}
              onChange={(e) => describe(e.target.value)}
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
                value={count}
                onChange={(e) => number(e.target.value)}
              />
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
            Review report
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
