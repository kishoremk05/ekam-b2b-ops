import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  MapPin,
  Navigation,
  QrCode,
  Radio,
  Truck,
} from 'lucide-react';
import { LiveTrackingMap } from '../../components/LiveTrackingMap';
import { getCityCoords, KITCHEN_ORIGIN, type GeoPoint } from '../../lib/gisUtils';
import { supabase } from '../../lib/supabase';

interface DriverOrder {
  id: string;
  order_no: string;
  stage: number;
  tracking_token: string;
  needed_by: string;
  party_name: string;
  party_city: string;
  party_area?: string;
  party_lat?: number | null;
  party_lng?: number | null;
}

export function DriverTripPage() {
  const { token: paramToken } = useParams<{ token?: string }>();
  const navigate = useNavigate();

  const [driverName, setDriverName] = useState('Driver');
  const [manualInput, setManualInput] = useState(paramToken ?? '');
  const [scanning, setScanning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<DriverOrder | null>(null);
  const [gpsActive, setGpsActive] = useState(false);
  const [livePos, setLivePos] = useState<GeoPoint | null>(null);
  const [simProgress, setSimProgress] = useState(0.25);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const lastPingRef = useRef<number>(0);

  async function loadAndDispatchByScan(rawCode: string) {
    const clean = rawCode.trim();
    if (!clean || !supabase) {
      setError('Enter a valid Order # or QR tracking link.');
      return;
    }
    setLoading(true);
    setError(null);
    setStatusMsg(null);
    try {
      const { data, error: rpcErr } = await supabase.rpc('driver_scan_dispatch', {
        p_token_or_order: clean,
        p_driver_name: driverName.trim() || 'Driver',
      });
      if (rpcErr || !data) {
        setError(rpcErr?.message || 'Order not found for that QR code or Order #.');
        return;
      }
      const loaded = data as DriverOrder;
      setOrder(loaded);
      setStatusMsg(`Order ${loaded.order_no} scanned & marked Dispatched!`);
      if (!paramToken) {
        navigate(`/d/${loaded.tracking_token}`, { replace: true });
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (paramToken) {
      void loadAndDispatchByScan(paramToken);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramToken]);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      if (scannerRef.current) {
        void scannerRef.current.stop().catch(() => undefined);
      }
    };
  }, []);

  async function startQrScanner() {
    setError(null);
    setScanning(true);
    try {
      const qr = new Html5Qrcode('driver-qr-reader');
      scannerRef.current = qr;
      await qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        async (decodedText) => {
          await qr.stop().catch(() => undefined);
          scannerRef.current = null;
          setScanning(false);
          setManualInput(decodedText);
          await loadAndDispatchByScan(decodedText);
        },
        () => undefined,
      );
    } catch {
      setScanning(false);
      setError('Camera permission denied or unavailable. Enter Order # (e.g. SO-2150) below.');
    }
  }

  async function stopQrScanner() {
    if (scannerRef.current) {
      await scannerRef.current.stop().catch(() => undefined);
      scannerRef.current = null;
    }
    setScanning(false);
  }

  async function sendGpsPing(lat: number, lng: number, speed: number | null, isActive = true) {
    if (!order || !supabase) return;
    setLivePos({ lat, lng });
    await supabase.rpc('push_dispatch_location', {
      p_token: order.tracking_token,
      p_lat: lat,
      p_lng: lng,
      p_speed: speed,
      p_heading: null,
      p_is_active: isActive,
    });
  }

  function startLiveGps() {
    if (!order) return;
    if (!navigator.geolocation) {
      setError('Browser geolocation is unavailable. Use "Simulate Move" for demo.');
      return;
    }
    setError(null);
    setGpsActive(true);
    setStatusMsg('Live GPS sharing active — customer sees your pin moving.');

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const now = Date.now();
        if (now - lastPingRef.current < 8000 && lastPingRef.current !== 0) return;
        lastPingRef.current = now;
        const speedKmh =
          pos.coords.speed !== null && !Number.isNaN(pos.coords.speed)
            ? Math.round(pos.coords.speed * 3.6 * 10) / 10
            : null;
        void sendGpsPing(pos.coords.latitude, pos.coords.longitude, speedKmh, true);
      },
      () => {
        setError('GPS signal unavailable indoors — use "Simulate Move" for demo.');
        setGpsActive(false);
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
    );
  }

  async function handleSimulateStep() {
    if (!order) return;
    const dest =
      order.party_lat && order.party_lng
        ? { lat: order.party_lat, lng: order.party_lng }
        : getCityCoords(order.party_city);
    const nextProgress = Math.min(0.95, simProgress + 0.18);
    setSimProgress(nextProgress);
    const lat = KITCHEN_ORIGIN.lat + (dest.lat - KITCHEN_ORIGIN.lat) * nextProgress;
    const lng = KITCHEN_ORIGIN.lng + (dest.lng - KITCHEN_ORIGIN.lng) * nextProgress;
    setGpsActive(true);
    await sendGpsPing(lat, lng, 32, true);
    setStatusMsg(`Simulated GPS step (${Math.round(nextProgress * 100)}% of route).`);
  }

  async function handleMarkDelivered() {
    if (!order || !supabase) return;
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setGpsActive(false);
    const { error: delErr } = await supabase.rpc('driver_mark_delivered', {
      p_token: order.tracking_token,
      p_driver_name: driverName.trim() || 'Driver',
    });
    if (delErr) {
      setError(delErr.message);
      return;
    }
    setOrder((prev) => (prev ? { ...prev, stage: 4 } : prev));
    setStatusMsg('Order marked Delivered! Customer acknowledgment requested on tracker.');
  }

  const destPoint: GeoPoint = order
    ? order.party_lat && order.party_lng
      ? { lat: order.party_lat, lng: order.party_lng }
      : getCityCoords(order.party_city)
    : getCityCoords('Lucknow');

  return (
    <div className="min-h-screen bg-[var(--bg)] px-4 py-6 text-[var(--ink)]">
      <div className="mx-auto max-w-md space-y-4">
        <div className="flex items-center justify-between">
          <Link
            to="/m"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--mut)] hover:text-[var(--ink)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Floor App
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--pri-50)] px-3 py-1 text-xs font-bold text-[var(--pri)]">
            <Truck className="h-3.5 w-3.5" />
            Driver QR &amp; Live GPS
          </span>
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h1 className="font-display text-lg font-bold">Scan Box QR to Dispatch</h1>
            <QrCode className="h-5 w-5 text-[var(--pri)]" />
          </div>

          <input
            type="text"
            value={driverName}
            onChange={(e) => setDriverName(e.target.value)}
            placeholder="Driver Name"
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs"
          />

          {!scanning ? (
            <button
              type="button"
              onClick={startQrScanner}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--pri)] py-3 text-sm font-bold text-white"
            >
              <Camera className="h-4 w-4" />
              Scan Box QR Code
            </button>
          ) : (
            <div className="space-y-2">
              <div id="driver-qr-reader" className="overflow-hidden rounded-xl border border-[var(--line)]" />
              <button
                type="button"
                onClick={stopQrScanner}
                className="w-full rounded-xl border border-[var(--line)] py-2 text-xs font-semibold"
              >
                Stop Camera
              </button>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadAndDispatchByScan(manualInput);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder="Or enter Order # (e.g. SO-2150) or token"
              className="flex-1 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-[var(--ink)] px-3.5 py-2 text-xs font-bold text-[var(--bg)] disabled:opacity-50"
            >
              {loading ? '...' : 'Load'}
            </button>
          </form>

          {error && (
            <p className="rounded-xl bg-[var(--rose-50)] px-3 py-2 text-xs font-semibold text-[var(--rose)]">
              {error}
            </p>
          )}
          {statusMsg && (
            <p className="rounded-xl bg-[var(--pis-50)] px-3 py-2 text-xs font-semibold text-[var(--pis)]">
              {statusMsg}
            </p>
          )}
        </div>

        {order && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-mono text-xs font-bold text-[var(--pri)]">{order.order_no}</p>
                  <h2 className="font-display text-base font-bold">{order.party_name}</h2>
                  <p className="flex items-center gap-1 text-xs text-[var(--mut)]">
                    <MapPin className="h-3.5 w-3.5" />
                    {order.party_city}
                    {order.party_area ? ` · ${order.party_area}` : ''}
                  </p>
                </div>
                <span className="rounded-full bg-[var(--pri-50)] px-2.5 py-1 text-[11px] font-bold text-[var(--pri)]">
                  {order.stage >= 4 ? 'Delivered' : 'Dispatched'}
                </span>
              </div>

              {order.stage < 4 && (
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={startLiveGps}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold text-white ${
                      gpsActive ? 'bg-[var(--pis)]' : 'bg-[var(--pri)]'
                    }`}
                  >
                    <Radio className="h-3.5 w-3.5" />
                    {gpsActive ? 'GPS Active' : 'Start Live GPS'}
                  </button>
                  <button
                    type="button"
                    onClick={handleSimulateStep}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--bg)] py-2.5 text-xs font-bold text-[var(--ink)]"
                  >
                    <Navigation className="h-3.5 w-3.5 text-[var(--pri)]" />
                    Simulate Move
                  </button>
                </div>
              )}

              {order.stage < 4 && (
                <button
                  type="button"
                  onClick={handleMarkDelivered}
                  className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--pis)] py-3 text-sm font-bold text-white"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Mark Delivered
                </button>
              )}
            </div>

            <LiveTrackingMap
              origin={KITCHEN_ORIGIN}
              destination={{ ...destPoint, label: order.party_name }}
              livePoint={livePos ? { ...livePos, isActive: gpsActive } : null}
              isDelivered={order.stage >= 4}
            />
          </div>
        )}
      </div>
    </div>
  );
}
