import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Navigation } from 'lucide-react';
import { estimateEtaMinutes, haversineKm, type GeoPoint } from '../lib/gisUtils';

interface LiveTrackingMapProps {
  origin: GeoPoint & { label?: string };
  destination: GeoPoint & { label?: string };
  livePoint?: (GeoPoint & { isActive?: boolean; recordedAt?: string }) | null;
  isDelivered?: boolean;
}

function makeDivIcon(bg: string, label: string, pulse = false) {
  return L.divIcon({
    className: '',
    html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
      <div style="background:${bg};color:#fff;font-size:11px;font-weight:700;padding:4px 8px;border-radius:999px;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.25);border:2px solid #fff;${
        pulse ? 'animation:pulse 1.5s infinite;' : ''
      }">${label}</div>
      <div style="width:10px;height:10px;background:${bg};border:2px solid #fff;border-radius:999px;margin-top:2px;box-shadow:0 1px 4px rgba(0,0,0,0.3);"></div>
    </div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export function LiveTrackingMap({
  origin,
  destination,
  livePoint,
  isDelivered = false,
}: LiveTrackingMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const riderMarkerRef = useRef<L.Marker | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      zoomControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 18,
    }).addTo(map);

    L.marker([origin.lat, origin.lng], {
      icon: makeDivIcon('#0F172A', origin.label || 'Kitchen'),
    }).addTo(map);

    L.marker([destination.lat, destination.lng], {
      icon: makeDivIcon('#15803D', destination.label || 'Customer'),
    }).addTo(map);

    const bounds = L.latLngBounds([
      [origin.lat, origin.lng],
      [destination.lat, destination.lng],
    ]);
    if (livePoint) {
      bounds.extend([livePoint.lat, livePoint.lng]);
    }
    map.fitBounds(bounds.pad(0.22));
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      riderMarkerRef.current = null;
      routeLineRef.current = null;
    };
  }, [origin.lat, origin.lng, origin.label, destination.lat, destination.lng, destination.label]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (routeLineRef.current) {
      routeLineRef.current.remove();
      routeLineRef.current = null;
    }

    const points: L.LatLngExpression[] = livePoint
      ? [
          [origin.lat, origin.lng],
          [livePoint.lat, livePoint.lng],
          [destination.lat, destination.lng],
        ]
      : [
          [origin.lat, origin.lng],
          [destination.lat, destination.lng],
        ];

    routeLineRef.current = L.polyline(points, {
      color: '#D9771E',
      weight: 4,
      dashArray: '8 8',
      opacity: 0.85,
    }).addTo(map);

    if (livePoint) {
      const label = isDelivered ? 'Delivered' : 'Rider Live';
      const color = isDelivered ? '#15803D' : '#D9771E';
      if (riderMarkerRef.current) {
        riderMarkerRef.current.setLatLng([livePoint.lat, livePoint.lng]);
        riderMarkerRef.current.setIcon(makeDivIcon(color, label, !isDelivered));
      } else {
        riderMarkerRef.current = L.marker([livePoint.lat, livePoint.lng], {
          icon: makeDivIcon(color, label, !isDelivered),
          zIndexOffset: 500,
        }).addTo(map);
      }
      map.panTo([livePoint.lat, livePoint.lng], { animate: true });
    }
  }, [origin.lat, origin.lng, destination.lat, destination.lng, livePoint, isDelivered]);

  const currentPos = livePoint ?? origin;
  const remainingKm = haversineKm(currentPos, destination);
  const etaMins = estimateEtaMinutes(remainingKm);

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--card)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] bg-[var(--bg)] px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex h-2.5 w-2.5 rounded-full ${
              isDelivered
                ? 'bg-[var(--pis)]'
                : livePoint?.isActive
                  ? 'animate-pulse bg-[var(--pri)]'
                  : 'bg-[var(--mut)]'
            }`}
          />
          <span className="font-bold text-[var(--ink)]">
            {isDelivered
              ? 'Arrived at Destination'
              : livePoint?.isActive
                ? 'Live Rider GPS Active'
                : 'Route Overview'}
          </span>
        </div>
        {!isDelivered && (
          <div className="flex items-center gap-3 font-mono text-[11px] font-semibold text-[var(--ink2)]">
            <span className="inline-flex items-center gap-1">
              <Navigation className="h-3.5 w-3.5 text-[var(--pri)]" />
              {remainingKm.toFixed(1)} km away
            </span>
            <span className="rounded-full bg-[var(--pri-50)] px-2 py-0.5 text-[var(--pri-d)]">
              ETA ~{etaMins} min
            </span>
          </div>
        )}
      </div>
      <div ref={containerRef} className="h-64 w-full sm:h-72" />
    </div>
  );
}
