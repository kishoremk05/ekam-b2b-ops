import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Factory,
  KeyRound,
  Languages,
  LogOut,
  Snowflake,
  Truck,
} from 'lucide-react';
import { useErp } from '../../lib/erpStore';
import { supabase } from '../../lib/supabase';

interface FloorStaffMember {
  id: string;
  name: string;
  roleHi: string;
  roleEn: string;
}

const SKU_HI: Record<string, string> = {
  P1: 'क्लासिक चीज़ कुनाफा',
  P2: 'पिस्ता कुनाफा',
  P3: 'नुटेला कुनाफा',
  P4: 'मिनी कुनाफा कप',
  P5: 'पार्टी ट्रे 10"',
  P6: 'कताइफी आटा (फ़्रोज़न)',
  P7: 'दुबई चॉकलेट फिलिंग',
  P8: 'कुनाफा रोल',
};

export function FloorAppPage() {
  const {
    products,
    orders,
    lots,
    freezerLogs,
    getParty,
    getProduct,
    getDailyTarget,
    enterProduction,
    logFreezerTemp,
    packOrder,
    dispatchOrder,
  } = useErp();

  const [lang, setLang] = useState<'en' | 'hi'>('hi');
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState(false);
  const [verifyingPin, setVerifyingPin] = useState(false);
  const [staff, setStaff] = useState<FloorStaffMember | null>(null);
  const [tab, setTab] = useState<'prod' | 'freezer' | 'dispatch'>('prod');
  const [customQty, setCustomQty] = useState<Record<string, string>>({});
  const [freezerUnit, setFreezerUnit] = useState('Deep Freezer A (-18°C)');
  const [freezerTemp, setFreezerTemp] = useState('-18.2');

  const t = (en: string, hi: string) => (lang === 'hi' ? hi : en);

  async function handlePinSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = pin.trim();
    if (!trimmed) {
      setPinError(true);
      return;
    }

    setVerifyingPin(true);
    setPinError(false);

    try {
      let verified: FloorStaffMember | null = null;

      if (supabase) {
        const { data, error } = await supabase.rpc('verify_floor_pin', { p_pin: trimmed });
        if (!error && data) {
          verified = data as FloorStaffMember;
        }
      } else {
        const res = await fetch('/api/floor/verify-pin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pin: trimmed }),
        });
        if (res.ok) {
          const payload = (await res.json()) as { staff?: FloorStaffMember };
          verified = payload.staff ?? null;
        }
      }

      if (!verified) {
        setPinError(true);
        return;
      }

      setStaff(verified);
      setPin('');
    } catch {
      setPinError(true);
    } finally {
      setVerifyingPin(false);
    }
  }

  if (!staff) {
    return (
      <div className="min-h-screen bg-[var(--bg)] px-4 py-10 text-[var(--ink)]">
        <div className="mx-auto max-w-sm space-y-5 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <Link
              to="/today"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--mut)] hover:text-[var(--ink)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              ERP
            </Link>
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'hi' ? 'en' : 'hi'))}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] px-3 py-1 text-xs font-bold text-[var(--pri)]"
            >
              <Languages className="h-3.5 w-3.5" />
              {lang === 'hi' ? 'English' : 'हिंदी'}
            </button>
          </div>

          <div className="text-center">
            <KeyRound className="mx-auto mb-2 h-9 w-9 text-[var(--pri)]" />
            <h1 className="font-display text-xl font-bold">
              {t('Kunafa Bros Floor App', 'कुनाफा ब्रोज़ फ़्लोर ऐप')}
            </h1>
            <p className="mt-1 text-xs text-[var(--mut)]">
              {t('Enter 4-digit staff PIN', 'अपना 4-अंक का पिन डालें')}
            </p>
          </div>

          <form onSubmit={handlePinSubmit} className="space-y-3">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                setPinError(false);
              }}
              placeholder="••••"
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] py-3 text-center font-mono text-2xl tracking-[0.5em] text-[var(--ink)] focus:border-[var(--pri)] focus:outline-none"
            />
            {pinError && (
              <p className="text-center text-xs font-semibold text-[var(--rose)]">
                {t('Invalid staff PIN.', 'गलत पिन।')}
              </p>
            )}
            <button
              type="submit"
              disabled={verifyingPin}
              className="w-full rounded-xl bg-[var(--pri)] py-3 text-sm font-bold text-white disabled:opacity-60"
            >
              {verifyingPin
                ? t('Verifying...', 'जाँच हो रही है...')
                : t('Unlock Floor Mode', 'फ़्लोर मोड खोलें')}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] px-3 py-4 text-[var(--ink)]">
      <div className="mx-auto max-w-md space-y-4">
        {/* Top bar */}
        <header className="flex items-center justify-between rounded-2xl border border-[var(--line)] bg-[var(--card)] px-4 py-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--pri)]">
              {t('Floor Mode', 'फ़्लोर मोड')} · {staff.name}
            </p>
            <p className="text-xs text-[var(--mut)]">
              {lang === 'hi' ? staff.roleHi : staff.roleEn}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'hi' ? 'en' : 'hi'))}
              className="rounded-full border border-[var(--line)] px-2.5 py-1 text-xs font-bold text-[var(--pri)]"
            >
              {lang === 'hi' ? 'EN' : 'हिं'}
            </button>
            <button
              type="button"
              onClick={() => setStaff(null)}
              title={t('Lock', 'लॉक')}
              className="rounded-full border border-[var(--line)] p-1.5 text-[var(--mut)] hover:text-[var(--rose)]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Tab Switch */}
        <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-1.5">
          <button
            type="button"
            onClick={() => setTab('prod')}
            className={`flex items-center justify-center gap-1 rounded-xl py-2.5 text-[11px] font-bold ${
              tab === 'prod' ? 'bg-[var(--pri)] text-white' : 'text-[var(--mut)]'
            }`}
          >
            <Factory className="h-3.5 w-3.5" />
            {t('Production', 'उत्पादन')}
          </button>
          <button
            type="button"
            onClick={() => setTab('dispatch')}
            className={`flex items-center justify-center gap-1 rounded-xl py-2.5 text-[11px] font-bold ${
              tab === 'dispatch' ? 'bg-[var(--ind)] text-white' : 'text-[var(--mut)]'
            }`}
          >
            <Truck className="h-3.5 w-3.5" />
            {t('Pack / Ship', 'पैकिंग')}
          </button>
          <button
            type="button"
            onClick={() => setTab('freezer')}
            className={`flex items-center justify-center gap-1 rounded-xl py-2.5 text-[11px] font-bold ${
              tab === 'freezer' ? 'bg-[var(--teal)] text-white' : 'text-[var(--mut)]'
            }`}
          >
            <Snowflake className="h-3.5 w-3.5" />
            {t('Freezer', 'फ़्रीज़र')}
          </button>
        </div>

        {tab === 'dispatch' ? (
          <div className="space-y-3">
            {orders
              .filter((o) => o.stage === 1 || o.stage === 2)
              .map((order) => {
                const party = getParty(order.partyId);
                return (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-bold text-[var(--pri)]">
                          {order.orderNo}
                        </span>
                        <p className="mt-0.5 text-sm font-bold text-[var(--ink)]">
                          {party?.city ?? '—'} ({party?.code ?? '—'})
                        </p>
                        <p className="text-[11px] text-[var(--mut)]">
                          {party?.dispatchPreference ?? 'Local'}
                        </p>
                      </div>
                      <span className="rounded-full bg-[var(--bg2)] px-2.5 py-1 text-[11px] font-bold text-[var(--ink2)]">
                        {order.stage === 1 ? t('To Pack', 'पैक करें') : t('To Ship', 'भेजें')}
                      </span>
                    </div>

                    <div className="mt-2 space-y-0.5 text-xs text-[var(--ink2)]">
                      {order.items.map((it) => {
                        const prod = getProduct(it.productId);
                        const label = lang === 'hi' ? SKU_HI[it.productId] ?? prod?.name : prod?.name;
                        return (
                          <p key={it.productId}>
                            • {it.qty} {prod?.unit} — {label}
                          </p>
                        );
                      })}
                    </div>

                    <div className="mt-3">
                      {order.stage === 1 ? (
                        <button
                          type="button"
                          onClick={() => {
                            const allocs = order.items
                              .map((it) => {
                                const lot = lots.find(
                                  (l) => l.productId === it.productId && l.qtyRemaining > 0,
                                );
                                return lot
                                  ? { lotId: lot.id, productId: it.productId, qty: it.qty }
                                  : null;
                              })
                              .filter((x): x is NonNullable<typeof x> => x !== null);
                            packOrder({
                              orderId: order.id,
                              boxesCount: 2,
                              gelPacksCount: 8,
                              lotAllocations: allocs,
                              actorName: staff.name,
                            });
                          }}
                          className="w-full rounded-xl bg-[var(--teal)] py-2.5 text-xs font-bold text-white"
                        >
                          {t('Mark Packed (FIFO)', 'पैक हो गया (FIFO)')}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            dispatchOrder({
                              orderId: order.id,
                              mode: party?.dispatchPreference.startsWith('Train')
                                ? 'Train'
                                : party?.dispatchPreference.startsWith('Bus')
                                  ? 'Bus'
                                  : 'Local',
                              operatorName: party?.dispatchPreference ?? 'Local delivery',
                              vehicleNo: 'UP32 XX 4471',
                              actorName: staff.name,
                            })
                          }
                          className="w-full rounded-xl bg-[var(--pri)] py-2.5 text-xs font-bold text-white"
                        >
                          {t('Mark Dispatched', 'डिस्पैच हो गया')}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            {orders.filter((o) => o.stage === 1 || o.stage === 2).length === 0 && (
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-6 text-center text-xs text-[var(--mut)]">
                {t('No pending orders to pack or ship.', 'पैकिंग या डिस्पैच के लिए कोई ऑर्डर बाकी नहीं।')}
              </div>
            )}
          </div>
        ) : tab === 'prod' ? (
          <div className="space-y-3">
            {products.map((prod) => {
              const stats = getDailyTarget(prod.id);
              const title = lang === 'hi' ? SKU_HI[prod.id] ?? prod.name : prod.name;
              return (
                <div
                  key={prod.id}
                  className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[11px] font-bold text-[var(--mut)]">
                        {prod.code}
                      </span>
                      <h2 className="font-display text-base font-bold text-[var(--ink)]">{title}</h2>
                    </div>
                    {stats.target === 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--pis-50)] px-2.5 py-1 text-[11px] font-bold text-[var(--pis)]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {t('Done', 'पूरा')}
                      </span>
                    ) : (
                      <span className="rounded-full bg-[var(--pri-50)] px-2.5 py-1 font-mono text-xs font-bold text-[var(--pri)]">
                        {t('Need', 'बाकी')} {stats.target}
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        enterProduction({
                          productId: prod.id,
                          qtyProduced: 10,
                          actorName: staff.name,
                        })
                      }
                      className="rounded-xl bg-[var(--bg2)] px-3.5 py-2 font-mono text-sm font-bold text-[var(--ink)] active:scale-95"
                    >
                      +10
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        enterProduction({
                          productId: prod.id,
                          qtyProduced: 50,
                          actorName: staff.name,
                        })
                      }
                      className="rounded-xl bg-[var(--bg2)] px-3.5 py-2 font-mono text-sm font-bold text-[var(--ink)] active:scale-95"
                    >
                      +50
                    </button>
                    <div className="ml-auto flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        placeholder={t('Qty', 'मात्रा')}
                        value={customQty[prod.id] ?? ''}
                        onChange={(e) =>
                          setCustomQty((prev) => ({ ...prev, [prod.id]: e.target.value }))
                        }
                        className="w-20 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-2.5 py-2 font-mono text-sm text-[var(--ink)]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const qty = Math.floor(Number(customQty[prod.id]) || 0);
                          if (qty <= 0) return;
                          enterProduction({
                            productId: prod.id,
                            qtyProduced: qty,
                            actorName: staff.name,
                          });
                          setCustomQty((prev) => ({ ...prev, [prod.id]: '' }));
                        }}
                        className="rounded-xl bg-[var(--pri)] px-3.5 py-2 text-xs font-bold text-white"
                      >
                        {t('Save', 'जोड़ें')}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const val = Number(freezerTemp);
                if (Number.isNaN(val)) return;
                logFreezerTemp({
                  unitName: freezerUnit,
                  tempC: val,
                  actorName: staff.name,
                });
              }}
              className="space-y-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4"
            >
              <label className="block text-xs font-bold text-[var(--ink2)]">
                {t('Freezer Unit', 'फ़्रीज़र यूनिट')}
              </label>
              <select
                value={freezerUnit}
                onChange={(e) => setFreezerUnit(e.target.value)}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--ink)]"
              >
                <option>Deep Freezer A (-18°C)</option>
                <option>Blast Chiller (-24°C)</option>
                <option>Dispatch Holding (-18°C)</option>
              </select>

              <label className="block text-xs font-bold text-[var(--ink2)]">
                {t('Temperature (°C)', 'तापमान (°C)')}
              </label>
              <input
                type="number"
                step="0.1"
                value={freezerTemp}
                onChange={(e) => setFreezerTemp(e.target.value)}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2.5 font-mono text-lg font-bold text-[var(--ink)]"
              />

              <button
                type="submit"
                className="w-full rounded-xl bg-[var(--teal)] py-3 text-sm font-bold text-white"
              >
                {t('Log Temperature', 'तापमान दर्ज करें')}
              </button>
            </form>

            <div className="space-y-2 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
              {freezerLogs.slice(0, 5).map((l) => (
                <div
                  key={l.id}
                  className="flex items-center justify-between border-b border-[var(--line)] pb-2 text-xs last:border-0 last:pb-0"
                >
                  <div>
                    <p className="font-semibold text-[var(--ink)]">{l.unitName}</p>
                    <p className="text-[11px] text-[var(--mut)]">
                      {l.loggedBy} · {l.loggedAt}
                    </p>
                  </div>
                  <span className="rounded-full bg-[var(--teal-50)] px-2.5 py-0.5 font-mono font-bold text-[var(--teal)]">
                    {l.tempC}°C
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
