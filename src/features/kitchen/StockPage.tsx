import { useState } from 'react';
import { AlertTriangle, Boxes, Snowflake, ThermometerSnowflake } from 'lucide-react';
import { useErp } from '../../lib/erpStore';

const FREEZER_UNITS = [
  'Deep Freezer A (-18°C)',
  'Blast Chiller (-24°C)',
  'Dispatch Holding (-18°C)',
];

export function StockPage() {
  const { products, lots, freezerLogs, getProduct, logFreezerTemp } = useErp();

  const [unitName, setUnitName] = useState(FREEZER_UNITS[0]);
  const [tempC, setTempC] = useState('-18.2');
  const [notes, setNotes] = useState('');

  function handleLogTemp(e: React.FormEvent) {
    e.preventDefault();
    const parsed = Number(tempC);
    if (Number.isNaN(parsed)) return;
    logFreezerTemp({
      unitName,
      tempC: parsed,
      notes: notes.trim() || undefined,
    });
    setNotes('');
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--ink)]">
          Ready Stock, FIFO Lots &amp; Cold Chain
        </h1>
        <p className="text-sm text-[var(--mut)]">
          Monitor finished goods inventory, FIFO batch best-before dates, and -18°C freezer logs.
        </p>
      </div>

      {/* SKU Stock Overview */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((prod) => {
          const ratio = prod.minReadyStock > 0 ? prod.readyStock / prod.minReadyStock : 1;
          const status =
            ratio >= 1
              ? { label: 'Healthy', cls: 'bg-[var(--pis-50)] text-[var(--pis)]' }
              : ratio >= 0.5
                ? { label: 'Low', cls: 'bg-[var(--amb-50)] text-[var(--amb)]' }
                : { label: 'Critical', cls: 'bg-[var(--rose-50)] text-[var(--rose)]' };

          return (
            <div
              key={prod.id}
              className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-[var(--mut)]">{prod.code}</span>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${status.cls}`}>
                  {status.label}
                </span>
              </div>
              <p className="mt-1.5 font-semibold text-sm text-[var(--ink)]">{prod.name}</p>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="font-mono text-xl font-bold text-[var(--ink)]">
                  {prod.readyStock}{' '}
                  <span className="text-xs font-normal text-[var(--mut)]">{prod.unit}</span>
                </span>
                <span className="text-xs text-[var(--mut)]">Min {prod.minReadyStock}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* FIFO Lots */}
        <section className="space-y-3 lg:col-span-2">
          <div className="flex items-center gap-2">
            <Boxes className="h-4 w-4 text-[var(--pri)]" />
            <h2 className="font-display text-base font-bold text-[var(--ink)]">
              FIFO Finished Stock Lots
            </h2>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--card)]">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--bg2)] text-xs font-semibold uppercase tracking-wider text-[var(--mut)]">
                <tr>
                  <th className="px-4 py-3">Lot Code</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Remaining</th>
                  <th className="px-4 py-3">Made</th>
                  <th className="px-4 py-3">Best Before</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {lots.map((lot) => {
                  const prod = getProduct(lot.productId);
                  const expiringSoon = lot.daysUntilExpiry <= 7;
                  return (
                    <tr key={lot.id} className={expiringSoon ? 'bg-[var(--amb-50)]/40' : ''}>
                      <td className="px-4 py-3 font-mono text-xs font-bold text-[var(--pri)]">
                        {lot.lotCode}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[var(--ink)]">
                        {prod?.name ?? lot.productId}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-[var(--ink)]">
                        {lot.qtyRemaining} {prod?.unit}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--mut)]">{lot.madeAt}</td>
                      <td className="px-4 py-3 text-xs">
                        <span className="font-mono text-[var(--ink2)]">{lot.bestBeforeAt}</span>
                        {expiringSoon && (
                          <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-[var(--amb-50)] px-2 py-0.5 text-[10px] font-bold text-[var(--amb)]">
                            <AlertTriangle className="h-3 w-3" />
                            {lot.daysUntilExpiry}d left
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Freezer Temperature Log */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <ThermometerSnowflake className="h-4 w-4 text-[var(--teal)]" />
            <h2 className="font-display text-base font-bold text-[var(--ink)]">
              Freezer Temp Log (-18°C)
            </h2>
          </div>

          <form
            onSubmit={handleLogTemp}
            className="space-y-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4"
          >
            <div>
              <label className="block text-xs font-semibold text-[var(--ink2)]">Freezer Unit</label>
              <select
                value={unitName}
                onChange={(e) => setUnitName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)]"
              >
                {FREEZER_UNITS.map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">Temp (°C)</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={tempC}
                  onChange={(e) => setTempC(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">Note</label>
                <input
                  type="text"
                  placeholder="Optional"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)]"
                />
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--teal)] px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
            >
              <Snowflake className="h-3.5 w-3.5" />
              Log Temperature
            </button>
          </form>

          <div className="space-y-2 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
            {freezerLogs.slice(0, 6).map((log) => {
              const warm = log.tempC > -15;
              return (
                <div
                  key={log.id}
                  className="flex items-center justify-between border-b border-[var(--line)] pb-2 text-xs last:border-0 last:pb-0"
                >
                  <div>
                    <p className="font-semibold text-[var(--ink)]">{log.unitName}</p>
                    <p className="text-[11px] text-[var(--mut)]">
                      {log.loggedBy} · {log.loggedAt}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono font-bold ${
                      warm
                        ? 'bg-[var(--rose-50)] text-[var(--rose)]'
                        : 'bg-[var(--teal-50)] text-[var(--teal)]'
                    }`}
                  >
                    {log.tempC}°C
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
