'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { Panel, Tag, time } from './Workspace';
import { useSession } from '@/lib/auth/session';
import { relief } from '@/lib/api/relief';
import { TrackingUpdate, type TrackingRecord } from './TrackingUpdate';

export function useSubmission() {
  const lock = useRef(false);
  const [busy, set] = useState(false),
    [error, fail] = useState('');
  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    set(true);
    fail('');
    try {
      await action();
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Please try again.');
    } finally {
      lock.current = false;
      set(false);
    }
  }
  return {
    busy,
    clearError: () => fail(''),
    run,
    feedback: error ? (
      <p role="alert" className="notice">
        {error}
      </p>
    ) : null,
  };
}
export type ReceiptData = { trackingToken: string; status: string; createdAt: string } & (
  | { incidentId: string; medicalEscalationNotice?: string; possibleDuplicateIds: string[] }
  | { donationId: string; matchedDemandId?: string }
);
export function Receipt({ result, reset }: { result: ReceiptData; reset: () => void }) {
  const s = useSession();
  const [copied, set] = useState('');
  const [update, setUpdate] = useState<TrackingRecord>();
  const tracking = useSubmission();
  const id = 'incidentId' in result ? result.incidentId : result.donationId;
  return (
    <Panel
      title={'incidentId' in result ? 'Report submitted' : 'Donation registered'}
      aside={<Tag value={result.status} />}
    >
      <div className="stack">
        {s.isDemoAuthMode && (
          <p className="notice">Local record only. No real assistance or collection has been requested.</p>
        )}
        <small>{time(result.createdAt)}</small>
        {'incidentId' in result ? (
          <>
            {result.medicalEscalationNotice && <p role="alert">{result.medicalEscalationNotice}</p>}
            {result.possibleDuplicateIds.length > 0 && (
              <p>Possible duplicate flagged for human review.</p>
            )}
          </>
        ) : (
          <p>
            {result.matchedDemandId ? 'Matched to local demand. ' : ''}No points awarded at
            registration.{' '}
            {s.isAuthenticated
              ? 'An authorised reviewer must verify receipt first.'
              : 'Anonymous donations do not earn account points.'}
          </p>
        )}
        <div>
          Reference<code className="receipt">{id}</code>
        </div>
        {result.trackingToken === 'ALREADY_ISSUED' ? (
          <p>Already registered. Use the private token issued on your first submission.</p>
        ) : (
          <>
            <div>
              Private tracking token<code className="receipt">{result.trackingToken}</code>
            </div>
            <b>Save both values before leaving. Anyone with them can check the status.</b>
            <div className="line">
              <button
                className="quiet"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(id + '\n' + result.trackingToken);
                    set('Copied');
                  } catch {
                    set('Select and copy both values manually.');
                  }
                }}
              >
                Copy both
              </button>
              <span role="status">{copied}</span>
            </div>
          </>
        )}
        <div className="line">
          {result.trackingToken === 'ALREADY_ISSUED' ? <Link className="primary" href="/citizen/track">Track with original receipt</Link> :
            <button className="primary" disabled={tracking.busy} onClick={() => tracking.run(async () => {
              setUpdate(await relief(s).track('incidentId' in result ? 'incidents' : 'donations', id, result.trackingToken));
            })}>{tracking.busy ? 'Checking…' : update ? 'Refresh status' : 'incidentId' in result ? 'Track this report' : 'Track this donation'}</button>}
          <button className="quiet" onClick={reset}>
            Start another
          </button>
        </div>
        {tracking.feedback}
        {update && <TrackingUpdate record={update} />}
      </div>
    </Panel>
  );
}
