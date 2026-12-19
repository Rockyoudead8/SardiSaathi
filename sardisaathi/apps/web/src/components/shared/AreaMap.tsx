'use client';
import { useEffect, useRef, useState } from 'react';
import type {
  IntelligenceRiskMapResponse,
  OperationalIncidentView,
  VolunteerProfile,
} from '@sardisaathi/shared-contracts';
import { closed, time } from './Workspace';

type AreaMapData = Omit<IntelligenceRiskMapResponse, 'publicShelters'> & {
  publicShelters: Array<Pick<IntelligenceRiskMapResponse['publicShelters'][number], 'name' | 'lat' | 'lng' | 'availableBeds'>>;
};

export function AreaMap({
  map,
  reports,
  volunteers,
  fitShelters = false,
}: {
  map: AreaMapData;
  reports?: OperationalIncidentView[];
  volunteers?: VolunteerProfile[];
  fitShelters?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null),
    [offline, setOffline] = useState(false);
  const zone = map.zones[0];
  const activity = map.helpNeeded ?? map.activeVolunteers;
  const layer = map.helpNeeded ? 'Help needed' : 'Active volunteers';
  const noun = map.helpNeeded ? 'verified request' : 'active volunteer';
  const total = activity && activity.cells.reduce((n, cell) => n + cell.count, activity.withoutLocation);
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
           count?: number,
        ) => {
          if (lat == null || lng == null) return;
          const popup = document.createElement('span');
          popup.textContent = text;
          const group = groups[layer] ?? (groups[layer] = L.layerGroup().addTo(view));
          L.marker([lat, lng], {
            title: text,
            alt: text,
            zIndexOffset: count == null ? 0 : 500,
            icon: L.divIcon({
              className: 'pin',
              html: count == null ? '<i style="background:' + color + '"></i>'
                : `<b style="background:${color}">${Number(count)}</b>`,
              iconSize: count == null ? [18, 18] : [30, 30],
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
        activity?.cells.forEach(cell => marker(layer, cell.lat, cell.lng,
          map.helpNeeded ? '#aa4125' : '#355de4',
          `${cell.count} ${noun}${cell.count === 1 ? '' : 's'} in this neighbourhood (approx.)`, cell.count));
        if (activity?.cells.length || (fitShelters && map.publicShelters.length)) {
          const bounds = L.latLngBounds((activity?.cells ?? []).map(cell => [cell.lat, cell.lng]));
          map.publicShelters.forEach(p => bounds.extend([p.lat, p.lng]));
          view.fitBounds(bounds, { padding: [28, 28], maxZoom: 15 });
        }
        if (Object.keys(groups).length)
          L.control.layers({}, groups, { position: 'topright' }).addTo(view);
      })
      .catch(() => setOffline(true));
    return () => {
      disposed = true;
      clean();
    };
  }, [zone, map, reports, volunteers, activity, layer, noun, fitShelters]);
  return (
    <>
      <div ref={box} className="map" aria-label="Area map" />
      <div className="legend">
        <span> Shelters</span>
        {reports && <span className="needs-key"> Reports</span>}
        {volunteers && <span className="volunteers-key"> Volunteers</span>}
        {activity && <span className={map.helpNeeded ? 'needs-key' : 'volunteers-key'}> {layer}: {total}</span>}
      </div>
      {activity && <p className="text-sm">{total === 0 ? `No ${noun}s recorded in this area.` :
        map.helpNeeded ? 'Numbers show verified requests awaiting assistance by neighbourhood.' :
        'Numbers show volunteers on duty or on an assignment by neighbourhood.'}
        {activity.withoutLocation > 0 && ` ${activity.withoutLocation} included in the total without a map location.`}</p>}
      <small>
        {offline ? 'Map tiles unavailable · ' : ''}Area records · {time(map.updatedAt)}
      </small>
    </>
  );
}
