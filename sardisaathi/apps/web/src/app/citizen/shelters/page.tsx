'use client';
import { shelterHelp } from '@/lib/shelter-help';
import { useState } from 'react';
import Link from 'next/link';
import { Panel, time, Tag, useData, Empty } from '@/components/shared/Workspace';
import { apiClient } from '@/lib/api/client';

export default function Shelters() {
  const [beds, set] = useState('1'),
    [search, filter] = useState(''),
    [coords, locate] = useState<{ lat: number; lng: number }>(),
    [error, fail] = useState('');
  const { data, feedback } = useData(
    async (s) => (await apiClient.listShelters(s, { areaId: s.areaId })).data.shelters,
    true,
  );
  const distance = (lat: number, lng: number) => {
    if (!coords) return 0;
    const rad = Math.PI / 180;
    return (
      12742 *
      Math.asin(
        Math.sqrt(
          Math.sin(((lat - coords.lat) * rad) / 2) ** 2 +
            Math.cos(lat * rad) *
              Math.cos(coords.lat * rad) *
              Math.sin(((lng - coords.lng) * rad) / 2) ** 2,
        ),
      )
    );
  };
  const matches = data
    ?.filter(
      (h) =>
        h.verified &&
        ['OPEN', 'LIMITED'].includes(h.operatingStatus) &&
        h.availableBeds >= Math.max(1, Number(beds)) &&
        [h.name, h.approximateAddress, ...h.amenities]
          .join(' ')
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
    )
    .sort((a, b) => distance(a.lat, a.lng) - distance(b.lat, b.lng));
  return (
    <div className="split">
      <Panel title="Verified shelters">
        <div className="fields">
          <label>
            Minimum beds
            <input type="number" min="1" value={beds} onChange={(e) => set(e.target.value)} />
          </label>
          <label>
            Name, area or amenity
            <input type="search" value={search} onChange={(e) => filter(e.target.value)} />
          </label>
          <button
            className="quiet"
            onClick={() => {
              if (!navigator.geolocation) {
                fail('Location unavailable. Use the area selector.');
                return;
              }
              navigator.geolocation.getCurrentPosition(
                (p) => {
                  locate({ lat: p.coords.latitude, lng: p.coords.longitude });
                  fail('');
                },
                () => fail('Location unavailable. Use the area selector.'),
                { timeout: 8000 },
              );
            }}
          >
            Nearest first
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {feedback}
        {matches?.map((h) => (
          <article key={h.shelterId} className="task stack">
            <div className="between">
              <h3>{h.name}</h3>
              <Tag value={h.operatingStatus} />
            </div>
            <p>
              {h.approximateAddress}{' '}
              {coords && `· ${distance(h.lat, h.lng).toFixed(1)} km away (approx.)`}
            </p>
            <div className="between">
              <b>{h.availableBeds} beds available</b>
              <a
                className="link"
                target="_blank"
                rel="noreferrer"
                href={`https://www.google.com/maps/dir/?api=1&destination=${h.lat},${h.lng}`}
              >
                Directions ↗
              </a>
            </div>
            <small>
              {h.amenities.join(' · ')} {h.isSyntheticDemo ? 'Demo · ' : ''}Shelter records ·{' '}
              {time(h.updatedAt)}
            </small>
          </article>
        ))}
        {matches && !matches.length && (
          <div className="stack">
            <Empty>No open shelters match. Choose another area above or request help here.</Empty>
            <div className="line">
              {(search || beds !== '1') && <button className="quiet" onClick={() => { set('1'); filter(''); }}>Clear filters</button>}
               <Link className="quiet" href={shelterHelp.href}>{shelterHelp.label}</Link>
            </div>
          </div>
        )}
      </Panel>
      <div className="stack">
        <p className="notice">
          Availability can change. These results are recommendations, not reservations. Your
          location stays on this device for sorting.
        </p>
      </div>
    </div>
  );
}
