'use client';
import { useEffect, useRef, useState } from 'react';
import type * as Leaflet from 'leaflet';
import type {
  IntelligenceRiskMapResponse,
  OperationalIncidentView,
  VolunteerProfile,
} from '@sardisaathi/shared-contracts';
import { closed, time } from './Workspace';

type MarkerLayer = 'Shelters' | 'Reports' | 'Volunteers';
type MapView = {
  leaflet: typeof Leaflet;
  tiles: Leaflet.TileLayer;
  layers: Record<MarkerLayer, Leaflet.LayerGroup>;
};

export function AreaMap({
  map,
  reports,
  volunteers,
}: {
  map: IntelligenceRiskMapResponse;
  reports?: OperationalIncidentView[];
  volunteers?: VolunteerProfile[];
}) {
  const box = useRef<HTMLDivElement>(null);
  const [instance, setInstance] = useState<MapView>();
  const [tileError, setTileError] = useState(false);
  const [mapError, setMapError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const { centerLat, centerLng, radiusMeters } = map.zones[0] ?? {};
  const showReports = reports !== undefined;
  const showVolunteers = volunteers !== undefined;

  useEffect(() => {
    setInstance(undefined);
    setTileError(false);
    setMapError(false);
    if (centerLat == null || centerLng == null || radiusMeters == null) return;

    let disposed = false;
    let view: Leaflet.Map | undefined;
    let resize: ResizeObserver | undefined;
    import('leaflet').then((L) => {
      if (disposed || !box.current) return;

      const center: Leaflet.LatLngTuple = [centerLat, centerLng];
      view = L.map(box.current, { scrollWheelZoom: false }).setView(center, 12);
      const mountedView = view;
      resize = new ResizeObserver(() => mountedView.invalidateSize({ pan: false }));
      resize.observe(box.current);

      const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      });
      let failedTiles = false;
      tiles.on('loading', () => { failedTiles = false; });
      tiles.on('tileerror', () => { failedTiles = true; });
      tiles.on('load', () => {
        if (!disposed) setTileError(failedTiles);
      });
      tiles.addTo(mountedView);

      L.circle(center, {
        radius: radiusMeters,
        weight: 1,
        dashArray: '5 6',
        color: '#2956ac',
        fillOpacity: 0.07,
      }).addTo(mountedView);

      const layers = {
        Shelters: L.layerGroup().addTo(mountedView),
        Reports: L.layerGroup(),
        Volunteers: L.layerGroup(),
      };
      const overlays: Partial<Record<MarkerLayer, Leaflet.LayerGroup>> = {
        Shelters: layers.Shelters,
      };
      if (showReports) overlays.Reports = layers.Reports.addTo(mountedView);
      if (showVolunteers) overlays.Volunteers = layers.Volunteers.addTo(mountedView);
      L.control.layers(undefined, overlays, { position: 'topright' }).addTo(mountedView);
      setInstance({ leaflet: L, tiles, layers });
    }).catch(() => {
      if (!disposed) {
        resize?.disconnect();
        view?.remove();
        view = undefined;
        setMapError(true);
      }
    });

    return () => {
      disposed = true;
      resize?.disconnect();
      view?.remove();
    };
  }, [centerLat, centerLng, radiusMeters, showReports, showVolunteers, retryCount]);

  useEffect(() => {
    if (!instance) return;
    const { leaflet: L, layers } = instance;
    for (const layer of Object.values(layers)) layer.clearLayers();

    const marker = (
      layer: MarkerLayer,
      lat: number | undefined,
      lng: number | undefined,
      kind: 'shelter' | 'report' | 'volunteer',
      text: string,
    ) => {
      if (lat == null || lng == null) return;
      const popup = document.createElement('span');
      popup.textContent = text;
      L.marker([lat, lng], {
        title: text,
        alt: text,
        icon: L.divIcon({
          className: 'pin pin-' + kind,
          html: '<i></i>',
          iconSize: [18, 18],
        }),
      }).bindPopup(popup).addTo(layers[layer]);
    };

    for (const p of map.publicShelters)
      marker('Shelters', p.lat, p.lng, 'shelter', p.name + ' · ' + p.availableBeds + ' beds');
    for (const i of reports ?? []) {
      if (!closed(i))
        marker('Reports', i.approximateLat, i.approximateLng, 'report', i.approximateLocation + ' · ' + i.priorityLevel);
    }
    for (const v of volunteers ?? [])
      marker('Volunteers', v.lat, v.lng, 'volunteer', v.displayName);
  }, [instance, map.publicShelters, reports, volunteers]);

  const mapUrl = centerLat != null && centerLng != null
    ? `https://www.openstreetmap.org/#map=12/${centerLat}/${centerLng}`
    : undefined;

  return (
    <>
      <div ref={box} className="map" aria-label="Area map" />
      <div className="legend">
        <span className="map-key-shelter">Shelters</span>
        {showReports && <span className="map-key-report">Reports</span>}
        {showVolunteers && <span className="map-key-volunteer">Volunteers</span>}
      </div>
      <small>Area records · {time(map.updatedAt)}</small>
      {(mapError || tileError || !mapUrl) && (
        <div className="stack notice" role="status">
          <p>{mapError || !mapUrl ? 'The area map could not load.' : 'Some street map tiles could not load.'}</p>
          {mapUrl && (
            <div className="line">
              <button type="button" className="quiet" onClick={() => {
                if (instance) instance.tiles.redraw();
                else setRetryCount((count) => count + 1);
              }}>
                Retry map
              </button>
              <a className="link" href={mapUrl} target="_blank" rel="noreferrer">
                Open in OpenStreetMap ↗
              </a>
            </div>
          )}
        </div>
      )}
    </>
  );
}
