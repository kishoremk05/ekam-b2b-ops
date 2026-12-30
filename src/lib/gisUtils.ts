export interface GeoPoint {
  lat: number;
  lng: number;
}

export const KITCHEN_ORIGIN: GeoPoint & { label: string } = {
  lat: 26.8467,
  lng: 80.9462,
  label: 'Kunafa Bros Kitchen (Lucknow)',
};

const CITY_COORDS: Record<string, GeoPoint> = {
  lucknow: { lat: 26.858, lng: 80.996 },
  kanpur: { lat: 26.4499, lng: 80.3319 },
  varanasi: { lat: 25.3176, lng: 82.9739 },
  delhi: { lat: 28.6139, lng: 77.209 },
  noida: { lat: 28.5355, lng: 77.391 },
  agra: { lat: 27.1767, lng: 78.0081 },
  prayagraj: { lat: 25.4358, lng: 81.8463 },
  chennai: { lat: 13.0827, lng: 80.2707 },
  mumbai: { lat: 19.076, lng: 72.8777 },
  bengaluru: { lat: 12.9716, lng: 77.5946 },
};

export function getCityCoords(city?: string | null): GeoPoint {
  const key = (city ?? '').trim().toLowerCase();
  return CITY_COORDS[key] ?? { lat: 26.872, lng: 80.975 };
}

export function haversineKm(a: GeoPoint, b: GeoPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

export function estimateEtaMinutes(km: number): number {
  if (km <= 0.2) return 2;
  return Math.max(3, Math.round((km / 28) * 60));
}
