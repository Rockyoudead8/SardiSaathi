'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { BedDouble, LocateFixed, MapPin, Phone } from 'lucide-react';
import { AreaMap } from '@/components/shared/AreaMap';
import { Empty, Panel, Tag, shelters, time, useData } from '@/components/shared/Workspace';
import { apiClient } from '@/lib/api/client';
import { shelterHelp } from '@/lib/shelter-help';

type Location = { lat: number; lng: number };

function distanceKm(from: Location, to: Location) {
  const radians = Math.PI / 180;
  const arc = Math.sin((to.lat - from.lat) * radians / 2) ** 2
    + Math.cos(from.lat * radians) * Math.cos(to.lat * radians)
    * Math.sin((to.lng - from.lng) * radians / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, arc)));
}

export default function Shelters() {
  const [people, setPeople] = useState('1');
  const [search, setSearch] = useState('');
  const [onlyFits, setOnlyFits] = useState(false);
  const [location, setLocation] = useState<Location>();
  const [locationMessage, setLocationMessage] = useState('');
  const [locating, setLocating] = useState(false);
  const { s, data, feedback, reload } = useData(shelters, true);
  const { data: riskMap, feedback: mapFeedback, reload: refreshMap } = useData(async (s) => (await apiClient.getRiskMap(s)).data, true);
  const count = Number(people);
  const validCount = Number.isInteger(count) && count >= 1 && count <= 100;

  const matches = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data?.filter((shelter) =>
      shelter.verified && shelter.operatingStatus !== 'CLOSED'
      && (!onlyFits || !validCount || (shelter.operatingStatus !== 'FULL' && shelter.availableBeds >= count))
      && [shelter.name, shelter.approximateAddress, ...shelter.amenities].join(' ').toLowerCase().includes(query),
    ).map((shelter) => ({
      shelter,
      distance: location ? distanceKm(location, shelter) : undefined,
    })).sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
  }, [data, search, onlyFits, count, location, validCount]);

  const map = useMemo(() => {
    if (!riskMap || !matches) return;
    return {
      ...riskMap,
      activeVolunteers: undefined,
      helpNeeded: undefined,
      publicShelters: matches.map(({ shelter }) => ({
        name: shelter.name,
        lat: shelter.lat,
        lng: shelter.lng,
        availableBeds: shelter.operatingStatus === 'FULL' ? 0 : shelter.availableBeds,
      })),
    };
  }, [riskMap, matches]);

  function locate() {
    if (!navigator.geolocation) {
      setLocationMessage('Location is unavailable. You can still search this area or use the map.');
      return;
    }
    setLocating(true);
    setLocationMessage('');
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setLocation({ lat: coords.latitude, lng: coords.longitude });
      setLocationMessage('Sorted by straight-line distance in the selected area.');
      setLocating(false);
    }, () => {
      setLocationMessage('Couldn’t get your location. Check your browser permissions or search the selected area.');
      setLocating(false);
    }, { timeout: 8000 });
  }

  return (
    <div className="stack">
      <div className="notice">
        <strong>Need somewhere warm?</strong> Check nearby shelters or send a booking request for coordinator review.
        Availability can change; a request doesn’t hold a bed. In immediate danger? <a className="link" href="tel:112">Call 112</a>.
      </div>
      <div className="split shelter-discovery">
        <Panel title="Verified shelters">
          <div className="fields">
            <label>
              Search by name, neighbourhood or amenity
              <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
            </label>
            <label>
              People needing beds
              <input type="number" min={1} max={100} required aria-invalid={!validCount} value={people} onChange={(event) => setPeople(event.target.value)} />
            </label>
          </div>
          {!validCount && <p role="alert">Enter a whole number from 1 to 100 to request beds.</p>}
          <div className="line">
            <button className="quiet" disabled={locating} onClick={locate}>
              <LocateFixed size={17} aria-hidden="true" /> {locating ? 'Finding location…' : 'Use my location'}
            </button>
            <button className="quiet" onClick={() => void Promise.all([reload(), refreshMap()])}>Refresh beds</button>
            <label className="line">
              <input type="checkbox" disabled={!validCount} checked={onlyFits && validCount} onChange={(event) => setOnlyFits(event.target.checked)} />
              Only show shelters that fit my group
            </label>
          </div>
          <small>Your location stays on this device for sorting.</small>
          {locationMessage && <p role="status">{locationMessage}</p>}
          {feedback}
          {matches && <small>{matches.length} matching {matches.length === 1 ? 'shelter' : 'shelters'}</small>}
          {matches?.map(({ shelter: h, distance }) => {
            const available = h.operatingStatus === 'FULL' ? 0 : h.availableBeds;
            const demo = s.isDemoAuthMode || h.isSyntheticDemo;
            return (
              <article key={h.shelterId} className="task stack">
                <div className="between"><h3>{h.name}</h3><Tag value={h.operatingStatus} /></div>
                <p><MapPin size={16} aria-hidden="true" className="inline" /> {h.approximateAddress}
                  {distance !== undefined && ` · ${distance.toFixed(1)} km away (approx.)`}
                </p>
                <p className="line"><BedDouble size={19} aria-hidden="true" />
                  <strong>{available} of {h.capacityBeds} beds available</strong>
                  {available > 0 && available < count && <small>Fewer beds than your group needs</small>}
                </p>
                {h.amenities.length > 0 && <p>{h.amenities.join(' · ')}</p>}
                <small>{demo && 'Demo shelter - ' }Updated {time(h.updatedAt)}</small>
                <div className="line">
                  {validCount && <Link className="primary" href={{
                    pathname: shelterHelp.href,
                    query: { shelterId: h.shelterId, shelter: h.name, area: h.areaId, people: count },
                  }}>Request booking</Link>}
                  {demo ? null : h.publicPhone ? (
                    <a className="quiet" href={`tel:${h.publicPhone}`} aria-label={`Call now: ${h.name}`}>
                      <Phone size={16} aria-hidden="true" /> Call now
                    </a>
                  ) : (
                    <div>
                      <button type="button" className="quiet" disabled><Phone size={16} aria-hidden="true" /> Call now</button>
                      <small>No phone number listed</small>
                    </div>
                  )}
                  {!demo && (
                    <a className="link" target="_blank" rel="noreferrer"
                      href={`https://www.google.com/maps/dir/?api=1&destination=${h.lat},${h.lng}`}>Directions ↗</a>
                  )}
                </div>
              </article>
            );
          })}
          {matches?.length === 0 && (
            <Empty>No shelters match. Try different filters, choose another area, or request help.</Empty>
          )}
        </Panel>
        <div className="stack">
          <Panel title="Shelter map">
            {mapFeedback}
            {map && <AreaMap map={map} fitShelters />}
            <small>Map pins show verified shelters matching your filters.</small>
          </Panel>
          <Panel title="Can’t find a suitable shelter?">
            <p>Tell a coordinator where you are and how many people need a bed.</p>
            <Link className="quiet" href={shelterHelp.href}>{shelterHelp.label}</Link>
          </Panel>
        </div>
      </div>
    </div>
  );
}
