'use client';
import { useRef, useState } from 'react';
import type { CreateDonationRequest, DonationLineItem } from '@sardisaathi/shared-contracts';
import { Empty, Panel, human, time, useData } from '@/components/shared/Workspace';
import { Receipt, useSubmission, type ReceiptData } from '@/components/shared/Submission';
import { apiClient } from '@/lib/api/client';
import { relief } from '@/lib/api/relief';
import { usePhotoAttachment } from '@/components/shared/PhotoAttachment';
import { RewardsLink } from '@/components/shared/RewardOffers';

const categories = {
  BLANKETS: /blanket|kambal|कंबल|कम्बल/i,
  JACKETS: /jacket|जैकेट/i,
  SWEATERS: /sweater|स्वेटर/i,
  WARM_CLOTHING: /clothes|clothing|kapde|कपड़/i,
  THERMAL_WEAR: /thermal|थर्मल/i,
  FOOD_PACKETS: /food|khana|खाना|भोजन/i,
};
type Category = keyof typeof categories;
export default function Donate() {
  const [result, save] = useState<ReceiptData>();
  return (
    <div className="stack">
      <RewardsLink />
      {result ? <Receipt result={result} reset={() => save(undefined)} /> : <Gift save={save} />}
    </div>
  );
}
function Gift({ save }: { save: (result: ReceiptData) => void }) {
  const { s, data, feedback } = useData(async (s) =>
    (await apiClient.getDonationDemand(s)).data.filter(
      (d) => d.verifiedDemand && d.neededQuantity > d.fulfilledQuantity,
    ),
  );
  const submit = useSubmission();
  const photo = usePhotoAttachment('DONATION_PHOTO');
  const [category, item] = useState<Category | ''>(''),
    [qty, quantity] = useState(''),
    [zone, place] = useState(''),
    [method, methodOf] = useState<CreateDonationRequest['handoverMethod']>('DROP_OFF'),
    [condition, quality] = useState<DonationLineItem['condition']>('NEW'),
    [contact, phone] = useState(''),
    [review, set] = useState<CreateDonationRequest>();
  const attempt = useRef<{ payload: string; key: string } | null>(null);
  const quantityInput = useRef<HTMLInputElement>(null);
  const [selectedId, selectRequest] = useState('');
  const demand = data?.find((d) => d.demandId === selectedId && d.category === category)
    ?? data?.find((d) => d.category === category);
  function prepare() {
    if (!category || zone.trim().length < 2) return;
    const draft: CreateDonationRequest = {
      areaId: s.areaId,
      collectionZone: zone.trim(),
      handoverMethod: method,
      donorContactOpsOnly: contact.trim() || undefined,
      items: [
        {
          category,
          condition: category === 'FOOD_PACKETS' ? 'NEW' : condition,
          quantity: Number(qty),
          unit: demand?.unit ?? (category === 'FOOD_PACKETS' ? 'packets' : 'pieces'),
        },
      ],
      matchedDemandId: demand?.demandId,
    };
    const payload = JSON.stringify(draft);
    if (attempt.current?.payload !== payload)
      attempt.current = { payload, key: crypto.randomUUID() };
    set({ ...draft, idempotencyKey: attempt.current.key });
  }
  const notice = (
    <p className="notice">
      {s.isAuthenticated
        ? 'Seva Points are credited only after authorised receipt verification.'
        : 'Anonymous donations earn no points. Sign in before registering to earn Seva Points.'}
    </p>
  );
  if (review)
    return (
      <Panel title="Review donation">
        <div className="stack">
          {notice}
          <b>
            {human(review.items[0].category)} · {qty} {review.items[0].unit} ·{' '}
            {human(review.items[0].condition)}
          </b>
          <p>
            {human(method)} · {zone}
          </p>
          {contact && <p>Private contact: {contact}</p>}
          {photo.preview}
          {submit.feedback}
          <div className="line">
            <button className="quiet" disabled={submit.busy} onClick={() => set(undefined)}>
              Edit donation
            </button>
            <button
              className="primary"
              disabled={submit.busy}
              onClick={() => submit.run(async () => save(await relief(s).donate({ ...review, photoObjectKey: await photo.objectKey() })))}
            >
              Confirm donation
            </button>
          </div>
        </div>
      </Panel>
    );
  return (
    <div className="stack">
      <Panel title="Verified local needs">
        {feedback}
        {data?.map((d) => (
          <div className="row" key={d.demandId}>
            <div>
              <b>{human(d.category)} · {d.neededQuantity - d.fulfilledQuantity} {d.unit} requested</b>
              <small>{human(d.urgency)} · {d.isSyntheticDemo ? 'Demo request' : 'Coordinator request'} · {time(d.updatedAt)}</small>
            </div>
            <button type="button" className="quiet" onClick={() => {
              selectRequest(d.demandId);
              item(d.category);
              quantityInput.current?.focus();
            }}>Offer {human(d.category).toLowerCase()}</button>
          </div>
        ))}
        {data && !data.length && <Empty>No open requests in this area. You can still offer supplies below.</Empty>}
      </Panel>
      <Panel title="Your offer">
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            prepare();
          }}
        >
          <div className="fields">
            <label>
              Supply
              <select required value={category} onChange={(e) => {
                selectRequest('');
                item(e.target.value as Category);
              }}>
                <option value="">Choose supply</option>
                {Object.keys(categories).map((c) => (
                  <option key={c} value={c}>
                    {human(c)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Quantity
              <input
                ref={quantityInput}
                type="number"
                required
                min={1}
                max={1000}
                value={qty}
                onChange={(e) => quantity(e.target.value)}
              />
            </label>
          </div>
          {category === 'FOOD_PACKETS' ? (
            <p>Offer only new, sealed food packets.</p>
          ) : (
            <label>
              Condition
              <select
                value={condition}
                onChange={(e) => quality(e.target.value as typeof condition)}
              >
                {['NEW', 'GENTLY_USED', 'CLEAN_USABLE'].map((c) => (
                  <option key={c} value={c}>
                    {human(c)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="fields">
            <label>
              Handover
              <select value={method} onChange={(e) => methodOf(e.target.value as typeof method)}>
                <option value="DROP_OFF">Drop off</option>
                <option value="PICKUP">Pickup</option>
              </select>
            </label>
            <label>
              Collection zone
              <input
                required
                minLength={2}
                maxLength={160}
                value={zone}
                onChange={(e) => place(e.target.value)}
                placeholder="General area only"
              />
            </label>
          </div>
          <label>
            Private contact for coordination (optional)
            <input maxLength={120} value={contact} onChange={(e) => phone(e.target.value)} />
          </label>
          <small>
            {method === 'PICKUP'
              ? 'A coordinator must arrange pickup. Add a private contact if you want to be reached.'
              : 'Wait for a coordinator to confirm the drop-off place and time before travelling.'}
            {' '}Registration is an offer, not a confirmed handover.
          </small>
          {notice}
          {photo.picker}
          {photo.preview}
          <button className="primary" disabled={zone.trim().length < 2}>
            Review donation
          </button>
        </form>
      </Panel>
    </div>
  );
}
