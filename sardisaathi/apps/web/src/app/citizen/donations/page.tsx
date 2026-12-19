'use client';
import { useRef, useState } from 'react';
import type { CreateDonationRequest, DonationLineItem } from '@sardisaathi/shared-contracts';
import { Empty, Panel, human, time, useData } from '@/components/shared/Workspace';
import { Receipt, useSubmission, type ReceiptData } from '@/components/shared/Submission';
import { apiClient } from '@/lib/api/client';
import { relief } from '@/lib/api/relief';
import { usePhotoAttachment } from '@/components/shared/PhotoAttachment';
import { RewardOffers } from '@/components/shared/RewardOffers';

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
  return result ? <Receipt result={result} reset={() => save(undefined)} /> : <Gift save={save} />;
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
  const demand = data?.find((d) => d.category === category);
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
        ? 'SardiPoints are credited only after authorised receipt verification.'
        : 'Anonymous donations earn no points. Sign in before registering to earn SardiPoints.'}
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
    <div className="split">
      <Panel title="Donate supplies">
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            prepare();
          }}
        >
          {notice}
          <div className="fields">
            <label>
              Supply
              <select required value={category} onChange={(e) => item(e.target.value as Category)}>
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
            Registration is an offer. A coordinator must arrange collection. Please register one
            category at a time.
          </small>
          {photo.picker}
          {photo.preview}
          <button className="primary" disabled={zone.trim().length < 2}>
            Review donation
          </button>
        </form>
      </Panel>
      <div className="stack">
        <RewardOffers />
        <Panel title="Verified local needs">
          {feedback}
          {data?.map((d) => (
            <button
              type="button"
              key={d.demandId}
              className="row w-full text-left"
              onClick={() => item(d.category)}
            >
              <span>
                <b>{human(d.category)}</b>
                <small>
                  {time(d.updatedAt)} · {human(d.urgency)}
                </small>
              </span>
              <span className="link">
                {d.neededQuantity - d.fulfilledQuantity} {d.unit}
              </span>
            </button>
          ))}
          {data && !data.length && <Empty>No current requests in this area.</Empty>}
        </Panel>
      </div>
    </div>
  );
}
