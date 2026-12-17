'use client';
import { useEffect, useRef, useState } from 'react';
import type {
  IntelligenceRiskMapResponse,
  OperationalIncidentView,
  VolunteerProfile,
} from '@sardisaathi/shared-contracts';
import { closed, time } from './Workspace';
export function AreaMap({
  map,
  reports,
  volunteers,
}: {
  map: IntelligenceRiskMapResponse;
  reports?: OperationalIncidentView[];
  volunteers?: VolunteerProfile[];
}) {
  const box = useRef<HTMLDivElement>(null),
    [offline, setOffline] = useState(false);
  const zone = map.zones[0];
  useEffect(() => {
    let disposed = false,
      clean = () => {};
    if (!zone) return;
    import('leaflet')
      .then((L) => {
        if (disposed || !box.current) return;
        const center: L.LatLngTuple = [zone.centerLat, zone.centerLng];
        const view = L.map(box.current, {
          scrollWheelZoom: false,
          attributionControl: true,
        }).setView(center, 12);
        const resize = new ResizeObserver(() => view.invalidateSize());
        resize.observe(box.current);
        clean = () => {
          resize.disconnect();
          view.remove();
        };
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 18,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        })
          .on('tileerror', () => {
            if (!disposed) setOffline(true);
          })
          .addTo(view);
        L.circle(center, {
          radius: zone.radiusMeters,
          weight: 1,
          dashArray: '5 6',
          color: '#3965d0',
          fillOpacity: 0.04,
        }).addTo(view);
        const groups: Record<string, L.LayerGroup> = {};
        const marker = (
          layer: string,
          lat: number | undefined,
          lng: number | undefined,
          color: string,
          text: string,
        ) => {
          if (lat == null || lng == null) return;
          const popup = document.createElement('span');
          popup.textContent = text;
          const group = groups[layer] ?? (groups[layer] = L.layerGroup().addTo(view));
          L.marker([lat, lng], {
            title: text,
            icon: L.divIcon({
              className: 'pin',
              html: '<i style="background:' + color + '"></i>',
              iconSize: [18, 18],
            }),
          })
            .bindPopup(popup)
            .addTo(group);
        };
        map.publicShelters.forEach((p) =>
          marker('Shelters', p.lat, p.lng, '#0c907f', p.name + ' · ' + p.availableBeds + ' beds'),
        );
        reports
          ?.filter((i) => !closed(i))
          .forEach((i) =>
            marker(
              'Reports',
              i.approximateLat,
              i.approximateLng,
              '#e65d43',
              i.approximateLocation + ' · ' + i.priorityLevel,
            ),
          );
        volunteers?.forEach((v) => marker('Volunteers', v.lat, v.lng, '#355de4', v.displayName));
        if (Object.keys(groups).length)
          L.control.layers({}, groups, { position: 'topright' }).addTo(view);
      })
      .catch(() => setOffline(true));
    return () => {
      disposed = true;
      clean();
    };
  }, [zone, map, reports, volunteers]);
  return (
    <>
      <div ref={box} className="map" aria-label="Area map" />
      <div className="legend">
        <span> Shelters</span>
        {reports && <span> Reports</span>}
        {volunteers && <span> Volunteers</span>}
      </div>
      <small>
        {offline ? 'Map tiles unavailable · ' : ''}Area records · {time(map.updatedAt)}
      </small>
    </>
  );
}
