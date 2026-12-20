'use client';
import { apiClient as api } from '@/lib/api/client';
import {
  useData,
  shelters,
  Panel,
  Tag,
  human,
  time,
  field,
  Input,
  Form,
  canDispatch,
  Empty,
} from '@/components/shared/Workspace';
import type { ShelterOperatingStatus } from '@sardisaathi/shared-contracts';

const phonePattern = String.raw`\+?[0-9]{7,15}`;

export default function Shelters() {
  const { s, data, run, busy, feedback } = useData(shelters);
  const admin = canDispatch(s.role);
  return (
    <fieldset disabled={busy} className="stack">
      {feedback}
      <details className="panel">
        <summary>Register a shelter</summary>
        <Form
          submit={(f) =>
            run(
              () =>
                api.createShelter(s, {
                  areaId: s.areaId,
                  name: field(f, 'name'),
                  approximateAddress: field(f, 'address'),
                  publicPhone: field(f, 'publicPhone') || undefined,
                  capacityBeds: Number(field(f, 'capacity')),
                  lat: Number(field(f, 'lat')),
                  lng: Number(field(f, 'lng')),
                  verified: false,
                }),
              'Shelter registered for review',
            )
          }
        >
          <Input name="name" label="Name" minLength={2} />
          <Input name="address" label="Approximate address" minLength={3} />
          <Input name="publicPhone" label="Public shelter phone (optional)" required={false}
            type="tel" pattern={phonePattern} placeholder="+91 followed by the number" />
          <Input name="lat" type="number" label="Latitude" step="any" min={-90} max={90} />
          <Input name="lng" type="number" label="Longitude" step="any" min={-180} max={180} />
          <Input name="capacity" type="number" label="Beds" min={1} max={2000} />
          <button className="primary">Register shelter</button>
        </Form>
      </details>
      {data?.length === 0 && <Empty>No shelters registered in this area.</Empty>}
      {data?.map((h) => (
        <Panel
          key={h.shelterId + h.updatedAt}
          title={h.name}
          aside={<Tag value={h.operatingStatus} />}
        >
          <div className="stack">
            <small>
              {h.approximateAddress} · {h.verified ? 'Verified' : 'Unverified'} ·{' '}
              {time(h.updatedAt)}
            </small>
            <div className="line">
              <progress value={h.occupiedBeds} max={h.capacityBeds || 1} />
              <strong>
                {h.occupiedBeds} of {h.capacityBeds} occupied
              </strong>
            </div>
            <Form
              submit={(f) =>
                run(
                  () =>
                    api.updateShelter(s, h.shelterId, {
                      expectedUpdatedAt: h.updatedAt,
                      operatingStatus: field(f, 'status') as ShelterOperatingStatus,
                      capacityBeds: +field(f, 'capacity'),
                      occupiedBeds: +field(f, 'used'),
                      publicPhone: field(f, 'publicPhone') || null,
                      ...(admin ? { verified: f.has('verified') } : {}),
                    }),
                  'Shelter details updated',
                )
              }
            >
              <label>
                Status
                <select name="status" defaultValue={h.operatingStatus}>
                  {['OPEN', 'FULL', 'LIMITED', 'CLOSED'].map((v) => (
                    <option key={v} value={v}>
                      {human(v)}
                    </option>
                  ))}
                </select>
              </label>
              <Input
                type="number"
                min={0}
                max={2000}
                defaultValue={h.capacityBeds}
                name="capacity"
                label="Capacity"
              />
              <Input name="publicPhone" label="Public shelter phone (optional)" required={false}
                type="tel" pattern={phonePattern} defaultValue={h.publicPhone} />
              <Input
                type="number"
                min={0}
                max={2000}
                defaultValue={h.occupiedBeds}
                name="used"
                label="Occupied"
              />
              {admin && (
                <label className="line">
                  <input name="verified" type="checkbox" defaultChecked={h.verified} /> Verified
                </label>
              )}
              <button className="primary">Save shelter details</button>
            </Form>
            {'inventory' in h && (
              <>
                <h3>Inventory</h3>
                <div>
                  {h.inventory.map((item) => (
                    <div className="row" key={item.itemCategory}>
                      <div>
                        <strong>{human(item.itemCategory)}</strong>
                        <small>
                          {time(item.updatedAt)} {item.isStale ? '· Stale inventory' : ''}
                        </small>
                      </div>
                      <b>
                        {item.quantity} {item.unit}
                      </b>
                    </div>
                  ))}
                  {!h.inventory.length && <Empty>No inventory recorded.</Empty>}
                </div>
                <Form
                  submit={(f) =>
                    run(
                      () =>
                        api.updateShelterInventory(s, h.shelterId, {
                          itemCategory: field(f, 'category'),
                          quantityDelta: +field(f, 'delta'),
                          unit:
                            h.inventory.find((i) => i.itemCategory === field(f, 'category'))
                              ?.unit ??
                            (field(f, 'category') === 'FOOD_PACKETS' ? 'packets' : 'pieces'),
                          reason: field(f, 'reason'),
                        }),
                      'Stock updated',
                    )
                  }
                >
                  <label>
                    Supply
                    <select name="category">
                      {Array.from(
                        new Set([
                          ...h.inventory.map((i) => i.itemCategory),
                          'BLANKETS',
                          'FOOD_PACKETS',
                          'JACKETS',
                          'WARM_CLOTHING',
                          'THERMAL_WEAR',
                          'SWEATERS',
                        ]),
                      ).map((k) => (
                        <option key={k} value={k}>
                          {human(k)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Input
                    name="delta"
                    type="number"
                    label="Quantity change"
                    placeholder="+5 or -2"
                  />
                  <Input name="reason" minLength={2} label="Reason" />
                  <button className="quiet">Adjust stock</button>
                </Form>
              </>
            )}
          </div>
        </Panel>
      ))}
    </fieldset>
  );
}
