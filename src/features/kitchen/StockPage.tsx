import { useState } from 'react';
import { AlertTriangle, Boxes, Plus, Snowflake, ThermometerSnowflake, X } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useErp } from '../../lib/erpStore';
import type { Product } from '../../types/erp';

const FREEZER_UNITS = [
  'Deep Freezer A (-18°C)',
  'Blast Chiller (-24°C)',
  'Dispatch Holding (-18°C)',
];

export function StockPage() {
  const { can } = useAuth();
  const { products, lots, freezerLogs, getProduct, logFreezerTemp, addProduct, restockProduct } =
    useErp();

  const canManageProducts = can('production') === 'full' || can('pricing') === 'full';
  const [unitName, setUnitName] = useState(FREEZER_UNITS[0]);
  const [tempC, setTempC] = useState('-18.2');
  const [notes, setNotes] = useState('');

  const [restockTarget, setRestockTarget] = useState<Product | null>(null);
  const [restockQty, setRestockQty] = useState('50');
  const [restockMin, setRestockMin] = useState('30');
  const [restockDays, setRestockDays] = useState('45');
  const [savingRestock, setSavingRestock] = useState(false);

  async function handleRestockSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!restockTarget) return;
    setSavingRestock(true);
    try {
      const ok = await restockProduct({
        productId: restockTarget.id,
        qtyToAdd: Number(restockQty) || 0,
        minReadyStock: Number(restockMin) || 0,
        shelfDays: Number(restockDays) || 45,
      });
      if (ok) setRestockTarget(null);
    } finally {
      setSavingRestock(false);
    }
  }

  const [skuModalOpen, setSkuModalOpen] = useState(false);
  const [skuCode, setSkuCode] = useState('');
  const [skuName, setSkuName] = useState('');
  const [skuUnit, setSkuUnit] = useState<Product['unit']>('pc');
  const [skuPackSize, setSkuPackSize] = useState('1 pc');
  const [skuPrice, setSkuPrice] = useState('120');
  const [skuMoq, setSkuMoq] = useState('10');
  const [skuMinStock, setSkuMinStock] = useState('30');
  const [skuReadyStock, setSkuReadyStock] = useState('50');
  const [skuGstRate, setSkuGstRate] = useState('5');
  const [savingSku, setSavingSku] = useState(false);

  async function handleAddSku(e: React.FormEvent) {
    e.preventDefault();
    if (!skuCode.trim() || !skuName.trim()) return;
    setSavingSku(true);
    try {
      const created = await addProduct({
        code: skuCode,
        name: skuName,
        unit: skuUnit,
        packSize: skuPackSize,
        basePrice: Number(skuPrice) || 0,
        moq: Math.max(1, Number(skuMoq) || 1),
        minReadyStock: Math.max(0, Number(skuMinStock) || 0),
        readyStock: Math.max(0, Number(skuReadyStock) || 0),
        gstRate: Number(skuGstRate) || 5,
      });
      if (!created) return;
      setSkuModalOpen(false);
      setSkuCode('');
      setSkuName('');
    } finally {
      setSavingSku(false);
    }
  }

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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--ink)]">
            Ready Stock, FIFO Lots &amp; Cold Chain
          </h1>
          <p className="text-sm text-[var(--mut)]">
            Monitor finished goods inventory, FIFO batch best-before dates, and -18°C freezer logs.
          </p>
        </div>
        {canManageProducts && (
          <button
            type="button"
            onClick={() => setSkuModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--pri)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--pri-d)]"
          >
            <Plus className="h-4 w-4" />
            Add Product / SKU
          </button>
        )}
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
              {canManageProducts && (
                <button
                  type="button"
                  onClick={() => {
                    setRestockTarget(prod);
                    setRestockQty('50');
                    setRestockMin(String(prod.minReadyStock));
                    setRestockDays('45');
                  }}
                  className="mt-3 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] py-1.5 text-xs font-bold text-[var(--pri)] transition hover:border-[var(--pri)] hover:bg-[var(--pri-50)]/40"
                >
                  + Update / Restock
                </button>
              )}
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

      {restockTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-[var(--ink)]">
                  Update / Restock {restockTarget.code}
                </h3>
                <p className="text-xs text-[var(--mut)]">{restockTarget.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setRestockTarget(null)}
                className="rounded-lg p-1 text-[var(--mut)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleRestockSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">
                  Add Stock Qty ({restockTarget.unit})
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={restockQty}
                  onChange={(e) => setRestockQty(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">
                    Min Ready Stock
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={restockMin}
                    onChange={(e) => setRestockMin(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">
                    Shelf Life (Days)
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={restockDays}
                    onChange={(e) => setRestockDays(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRestockTarget(null)}
                  className="rounded-xl border border-[var(--line)] px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRestock}
                  className="rounded-xl bg-[var(--pri)] px-4 py-2 text-xs font-bold text-white disabled:opacity-60"
                >
                  {savingRestock ? 'Updating...' : 'Save Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {skuModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[var(--ink)]">
                Add Product / SKU
              </h3>
              <button
                type="button"
                onClick={() => setSkuModalOpen(false)}
                className="rounded-lg p-1 text-[var(--mut)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddSku} className="space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">SKU Code</label>
                  <input
                    type="text"
                    required
                    value={skuCode}
                    onChange={(e) => setSkuCode(e.target.value)}
                    placeholder="e.g. CHS"
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm uppercase"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-[var(--ink2)]">
                    Product Name
                  </label>
                  <input
                    type="text"
                    required
                    value={skuName}
                    onChange={(e) => setSkuName(e.target.value)}
                    placeholder="e.g. Classic Cheese Kunafa"
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">Unit</label>
                  <select
                    value={skuUnit}
                    onChange={(e) => setSkuUnit(e.target.value as Product['unit'])}
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
                  >
                    <option value="pc">pc</option>
                    <option value="tray">tray</option>
                    <option value="kg">kg</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">Pack Size</label>
                  <input
                    type="text"
                    value={skuPackSize}
                    onChange={(e) => setSkuPackSize(e.target.value)}
                    placeholder="e.g. 1 pc"
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">
                    Base Price (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={skuPrice}
                    onChange={(e) => setSkuPrice(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">MOQ</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={skuMoq}
                    onChange={(e) => setSkuMoq(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-2.5 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">Min Stock</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={skuMinStock}
                    onChange={(e) => setSkuMinStock(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-2.5 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">Ready Qty</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={skuReadyStock}
                    onChange={(e) => setSkuReadyStock(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-2.5 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">GST %</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    required
                    value={skuGstRate}
                    onChange={(e) => setSkuGstRate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-2.5 py-2 font-mono text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSkuModalOpen(false)}
                  className="rounded-xl border border-[var(--line)] px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSku}
                  className="rounded-xl bg-[var(--pri)] px-4 py-2 text-xs font-bold text-white disabled:opacity-60"
                >
                  {savingSku ? 'Saving...' : 'Save SKU'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
