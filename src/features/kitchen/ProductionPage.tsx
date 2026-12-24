import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Factory, History, Plus, Smartphone } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useErp } from '../../lib/erpStore';

export function ProductionPage() {
  const { can } = useAuth();
  const {
    products,
    rawMaterials,
    productionEntries,
    getDailyTarget,
    getProduct,
    enterProduction,
  } = useErp();

  const [customQty, setCustomQty] = useState<Record<string, string>>({});
  const [rejectedQty, setRejectedQty] = useState<Record<string, string>>({});

  const canEnter = can('production') === 'full';
  const lowRawMaterials = rawMaterials.filter((rm) => rm.currentStock <= rm.reorderLevel);

  function handleCustomSubmit(productId: string) {
    const qty = Math.floor(Number(customQty[productId]) || 0);
    const rej = Math.max(0, Math.floor(Number(rejectedQty[productId]) || 0));
    if (qty <= 0) return;
    enterProduction({ productId, qtyProduced: qty, qtyRejected: rej });
    setCustomQty((prev) => ({ ...prev, [productId]: '' }));
    setRejectedQty((prev) => ({ ...prev, [productId]: '' }));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--ink)]">
            Today&apos;s Production
          </h1>
          <p className="text-sm text-[var(--mut)]">
            Target = Min Ready Stock + Open Orders − Current Ready Stock. Entries auto-deduct raw
            materials via active BOM.
          </p>
        </div>

        <Link
          to="/m"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--pri)]"
        >
          <Smartphone className="h-4 w-4 text-[var(--pri)]" />
          Open Floor Phone App (/m)
        </Link>
      </div>

      {lowRawMaterials.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--amb)]/40 bg-[var(--amb-50)] p-3.5 text-xs text-[var(--ink)]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--amb)]" />
          <div>
            <p className="font-bold text-[var(--amb)]">Raw materials below reorder level</p>
            <p className="mt-0.5 text-[var(--ink2)]">
              {lowRawMaterials
                .map((rm) => `${rm.name} (${rm.currentStock} ${rm.unit} left)`)
                .join(' · ')}
            </p>
          </div>
        </div>
      )}

      {/* SKU Production Targets */}
      <div className="grid gap-4 md:grid-cols-2">
        {products.map((prod) => {
          const stats = getDailyTarget(prod.id);
          const done = stats.target === 0;
          return (
            <div
              key={prod.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-full bg-[var(--bg2)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--ink2)]">
                      {prod.code}
                    </span>
                    <h2 className="mt-1.5 font-display text-base font-bold text-[var(--ink)]">
                      {prod.name}
                    </h2>
                    <p className="text-xs text-[var(--mut)]">{prod.packSize}</p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                      done
                        ? 'bg-[var(--pis-50)] text-[var(--pis)]'
                        : 'bg-[var(--pri-50)] text-[var(--pri)]'
                    }`}
                  >
                    {done ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Target met
                      </>
                    ) : (
                      <>
                        <Factory className="h-3.5 w-3.5" />
                        Make {stats.target} {prod.unit}
                      </>
                    )}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-[var(--bg2)] p-2.5 text-center text-xs">
                  <div>
                    <p className="text-[var(--mut)]">Ready</p>
                    <p className="font-mono font-bold text-[var(--ink)]">
                      {stats.readyStock} {prod.unit}
                    </p>
                  </div>
                  <div>
                    <p className="text-[var(--mut)]">Open Orders</p>
                    <p className="font-mono font-bold text-[var(--ink)]">
                      {stats.openDemand} {prod.unit}
                    </p>
                  </div>
                  <div>
                    <p className="text-[var(--mut)]">Min Stock</p>
                    <p className="font-mono font-bold text-[var(--ink)]">
                      {stats.minReadyStock} {prod.unit}
                    </p>
                  </div>
                </div>
              </div>

              {canEnter && (
                <div className="mt-4 space-y-2 border-t border-[var(--line)] pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => enterProduction({ productId: prod.id, qtyProduced: 10 })}
                      className="rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 font-mono text-xs font-bold text-[var(--ink)] hover:border-[var(--pri)] hover:text-[var(--pri)]"
                    >
                      +10 {prod.unit}
                    </button>
                    <button
                      type="button"
                      onClick={() => enterProduction({ productId: prod.id, qtyProduced: 50 })}
                      className="rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 font-mono text-xs font-bold text-[var(--ink)] hover:border-[var(--pri)] hover:text-[var(--pri)]"
                    >
                      +50 {prod.unit}
                    </button>
                    <div className="ml-auto flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        placeholder="Qty"
                        value={customQty[prod.id] ?? ''}
                        onChange={(e) =>
                          setCustomQty((prev) => ({ ...prev, [prod.id]: e.target.value }))
                        }
                        className="w-16 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2 py-1 font-mono text-xs text-[var(--ink)]"
                      />
                      <input
                        type="number"
                        min={0}
                        placeholder="Rej"
                        value={rejectedQty[prod.id] ?? ''}
                        onChange={(e) =>
                          setRejectedQty((prev) => ({ ...prev, [prod.id]: e.target.value }))
                        }
                        className="w-14 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2 py-1 font-mono text-xs text-[var(--ink)]"
                      />
                      <button
                        type="button"
                        onClick={() => handleCustomSubmit(prod.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[var(--pri)] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--pri-d)]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Log
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 6-Day Production History */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-[var(--pri)]" />
          <h2 className="font-display text-base font-bold text-[var(--ink)]">
            6-Day Production History
          </h2>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--card)]">
          <table className="w-full text-left text-sm">
            <thead className="bg-[var(--bg2)] text-xs font-semibold uppercase tracking-wider text-[var(--mut)]">
              <tr>
                <th className="px-4 py-3">Lot Code</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Produced</th>
                <th className="px-4 py-3">Rejected</th>
                <th className="px-4 py-3">Entered By</th>
                <th className="px-4 py-3">When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {productionEntries.map((entry) => {
                const prod = getProduct(entry.productId);
                return (
                  <tr key={entry.id}>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[var(--pri)]">
                      {entry.lotCode}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[var(--ink)]">
                      {prod?.name ?? entry.productId}
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-[var(--pis)]">
                      +{entry.qtyProduced} {prod?.unit}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--rose)]">
                      {entry.qtyRejected > 0 ? `${entry.qtyRejected} ${prod?.unit}` : '0'}
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--ink2)]">{entry.enteredBy}</td>
                    <td className="px-4 py-3 text-xs text-[var(--mut)]">{entry.enteredAt}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
