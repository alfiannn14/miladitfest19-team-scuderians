'use client';

import { useEffect, useRef, useState } from 'react';
import type * as Leaflet from 'leaflet';

import 'leaflet/dist/leaflet.css';

export interface RouteMapPoint {
  latitude: number;
  longitude: number;
}

interface RouteMapProps {
  origin: RouteMapPoint;
  destination: RouteMapPoint;
  originLabel?: string;
  destinationLabel?: string;
}

type LatLngTuple = [number, number];

const OSRM_URL = 'https://router.project-osrm.org/route/v1/driving';

function toTuple(point: RouteMapPoint): LatLngTuple {
  return [point.latitude, point.longitude];
}

function makeIcon(L: typeof Leaflet, html: string): Leaflet.DivIcon {
  return L.divIcon({
    html,
    className: 'route-map-icon',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

const ORIGIN_HTML =
  '<span class="route-map-pin route-map-pin--origin"><span class="route-map-pin__dot"></span></span>';
const DESTINATION_HTML =
  '<span class="route-map-pin route-map-pin--destination"><span class="route-map-pin__dot"></span></span>';

export function RouteMap({
  origin,
  destination,
  originLabel = 'Posisi Pengajar',
  destinationLabel = 'Rumah Pencari',
}: RouteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );

  useEffect(() => {
    let disposed = false;
    let map: Leaflet.Map | null = null;

    async function setup() {
      const L = (await import('leaflet')).default;
      if (disposed || !containerRef.current) return;

      const originTuple = toTuple(origin);
      const destinationTuple = toTuple(destination);

      map = L.map(containerRef.current, {
        zoomControl: true,
        scrollWheelZoom: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap',
      }).addTo(map);

      L.marker(originTuple, { icon: makeIcon(L, ORIGIN_HTML) })
        .addTo(map)
        .bindTooltip(originLabel, { direction: 'top' });

      L.marker(destinationTuple, { icon: makeIcon(L, DESTINATION_HTML) })
        .addTo(map)
        .bindTooltip(destinationLabel, { direction: 'top' });

      map.fitBounds(L.latLngBounds([originTuple, destinationTuple]), {
        padding: [48, 48],
        maxZoom: 16,
      });

      setStatus('ready');

      try {
        const response = await fetch(
          `${OSRM_URL}/${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}?overview=full&geometries=geojson`,
        );
        if (!response.ok) throw new Error('Rute tidak tersedia');
        const data = (await response.json()) as {
          routes?: Array<{
            geometry?: { coordinates?: Array<[number, number]> };
          }>;
        };
        if (disposed || !map) return;
        const coordinates = data.routes?.[0]?.geometry?.coordinates;
        if (!coordinates || coordinates.length < 2) return;

        const latlngs: LatLngTuple[] = coordinates.map(
          ([longitude, latitude]) => [latitude, longitude],
        );

        L.polyline(latlngs, {
          color: '#00a8a8',
          weight: 5,
          opacity: 0.9,
          lineJoin: 'round',
        }).addTo(map);

        map.fitBounds(L.latLngBounds(latlngs), {
          padding: [48, 48],
          maxZoom: 16,
        });
      } catch {
        // Rute opsional: peta tetap tampil dengan kedua penanda.
      }
    }

    void setup();

    return () => {
      disposed = true;
      if (map) {
        map.remove();
        map = null;
      }
    };
  }, [origin, destination, originLabel, destinationLabel]);

  return (
    <div className="relative">
      <div
        ref={containerRef}
        className="h-[320px] w-full rounded-lg border border-hairline bg-surface-soft"
        role="img"
        aria-label="Peta rute dari posisi pengajar ke rumah pencari"
      />
      {status === 'loading' && (
        <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-surface-soft/80 text-sm text-ink-soft">
          Memuat peta...
        </div>
      )}
      {status === 'error' && (
        <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-surface-soft/80 text-sm text-critical">
          Peta tidak dapat dimuat.
        </div>
      )}
    </div>
  );
}

export default RouteMap;