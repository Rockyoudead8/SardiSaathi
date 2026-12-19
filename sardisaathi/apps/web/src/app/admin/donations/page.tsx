'use client';
import { PrivatePhoto } from '@/components/shared/PhotoAttachment';
import {
  useData,
  ACTIVE_QUEUE_REFRESH_MS,
  donations,
  tasks,
  canDispatch,
  Panel,
  Tag,
  human,
  time,
  field,
  Input,
  Form,
  Empty,
} from '@/components/shared/Workspace';
import { apiClient as api } from '@/lib/api/client';
import type { ItemCondition } from '@sardisaathi/shared-contracts';
export default function Donations() {
  const { s, data, run, busy, feedback } = useData(async (s) => {
    const [items, jobs] = await Promise.all([donations(s), canDispatch(s.role) ? tasks(s) : []]);
    return { items, jobs };
  }, ACTIVE_QUEUE_REFRESH_MS);
  return (
    <fieldset disabled={busy} className="stack">
      {feedback}
      {!data?.items.length && data && <Empty>No donations recorded in this area.</Empty>}
      {data?.items.map((d) => {
        const id = d.donationId;
        const pickup = data.jobs.find((j) => j.donationId === id && j.status !== 'CANCELLED');
        return (
          <Panel key={id + d.status} title={d.collectionZone} aside={<Tag value={d.status} />}>
            <div className="stack">
              <small>
                {id} · {d.donorDisplayName || 'Anonymous donor'} · {human(d.handoverMethod)} ·{' '}
                {time(d.updatedAt)}
              </small>
              <strong>
                {d.items
                  .map(
                    (i) => i.quantity + ' × ' + human(i.category) + ' (' + human(i.condition) + ')',
                  )
                  .join(' · ')}
              </strong>
              <PrivatePhoto url={d.photoUrl} />
              {d.status === 'SUBMITTED' ? (
                <div className="line">
                  {pickup ? (
                    <span>Pickup · {human(pickup.status)}</span>
                  ) : (
                    d.handoverMethod === 'PICKUP' &&
                    canDispatch(s.role) && (
                      <button
                        className="quiet"
                        onClick={() =>
                          run(
                            () =>
                              api.createTask(s, {
                                taskType: 'DONATION_PICKUP',
                                donationId: id,
                                areaId: s.areaId,
                                title: 'Pickup at ' + d.collectionZone,
                                instructions:
                                  'Collect the registered supplies and confirm delivery with the coordinator.',
                              }),
                            'Pickup published',
                          )
                        }
                      >
                        Publish pickup
                      </button>
                    )
                  )}
                  <button
                    className="primary"
                    onClick={() =>
                      run(
                        () => api.recordHandover(s, id, { receivedAtCollectionPoint: true }),
                        'Handover recorded. Verify the usable quantities.',
                      )
                    }
                  >
                    Confirm physical receipt
                  </button>
                </div>
              ) : d.status === 'PENDING_VERIFICATION' ? (
                <Form
                  className="stack"
                  submit={(f) => {
                    const verifiedItems = d.items.map((i, j) => ({
                      category: i.category,
                      receivedQuantity: +field(f, 'quantity' + j),
                      condition: field(f, 'condition' + j) as ItemCondition,
                    }));
                    const total = verifiedItems.reduce((n, i) => n + i.receivedQuantity, 0);
                    const decision =
                      total === 0
                        ? 'REJECTED'
                        : total === d.items.reduce((n, i) => n + i.quantity, 0)
                          ? 'VERIFIED'
                          : 'PARTIALLY_VERIFIED';
                    return run(
                      () =>
                        api.verifyDonation(s, id, {
                          decision,
                          verifiedItems,
                          note: field(f, 'note'),
                        }),
                      'Review recorded',
                    );
                  }}
                >
                  {d.items.map((i, j) => (
                    <div className="fields" key={j}>
                      <Input
                        name={'quantity' + j}
                        label={human(i.category) + ' received (max ' + i.quantity + ')'}
                        type="number"
                        min={0}
                        max={i.quantity}
                      />
                      <label>
                        Condition
                        <select name={'condition' + j} defaultValue={i.condition}>
                          {['NEW', 'GENTLY_USED', 'CLEAN_USABLE'].map((k) => (
                            <option key={k} value={k}>
                              {human(k)}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  ))}
                  <Input name="note" label="Verification note" maxLength={500} required={false} />
                  <small>
                    Only count usable supplies. Enter zero for all items to reject the donation.
                  </small>
                  <label className="line">
                    <input type="checkbox" required /> I checked the quantities and condition in
                    person
                  </label>
                  <button className="primary">Submit verification</button>
                </Form>
              ) : (
                <div className="notice">
                  {d.verifiedQuantityTotal ?? 0} accepted · {d.pointsCredited ?? 0} prototype
                  SardiPoints · {d.rewardTransactionId ?? 'No credit transaction'}{' '}
                  {d.verifiedBy && ' · Reviewed by ' + d.verifiedBy}
                </div>
              )}
            </div>
          </Panel>
        );
      })}
    </fieldset>
  );
}
