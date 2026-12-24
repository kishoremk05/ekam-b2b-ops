import { useState } from 'react';
import { ClipboardCheck, Lock, Save } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useErp } from '../../lib/erpStore';
import { formatINR } from '../../lib/formatters';

export function StockAuditPage() {
  const { can } = useAuth();
  const { rawMaterials, stockAudits, getRawMaterial, submitStockAudit } = useErp();

  const [counts, setCounts] = useState<Record<string, string>>({});

  const canView = can('pricing') !== 'none';

  if (!canView) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 text-center">
        <Lock className="mx-auto mb-3 h-10 w-10 text-[var(--mut)]" />
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">
          Store audit restricted
        </h2>
        <p className="mt-1 text-sm text-[var(--mut)]">
          Variance &amp; financial wastage reports are restricted to Owner, Desk, and CA roles.
        </p>
      </div>
    );
  }

  function handleSaveAudit(e: React.FormEvent) {
    e.preventDefault();
    const numericCounts: Record<string, number> = {};
    for (const rm of rawMaterials) {
      const raw = counts[rm.id];
      numericCounts[rm.id] = raw !== undefined && raw !== '' ? Number(raw) : rm.currentStock;
    }
    submitStockAudit(numericCounts);
    setCounts({});
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--ink)]">
          Store Audit &amp; Recipe-vs-Actual Variance
        </h1>
        <p className="text-sm text-[var(--mut)]">
          Enter physical store counts to detect wastage, shortages, or excess and reconcile raw
          material balances.
        </p>
      </div>

      <form
        onSubmit={handleSaveAudit}
        className="space-y-4 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[var(--bg2)] text-xs font-semibold uppercase tracking-wider text-[var(--mut)]">
              <tr>
                <th className="px-3.5 py-2.5">Material</th>
                <th className="px-3.5 py-2.5">System Qty</th>
                <th className="px-3.5 py-2.5">Physical Count</th>
                <th className="px-3.5 py-2.5">Variance</th>
                <th className="px-3.5 py-2.5 text-right">₹ Impact</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {rawMaterials.map((rm) => {
                const rawVal = counts[rm.id];
                const physical =
                  rawVal !== undefined && rawVal !== '' ? Number(rawVal) : rm.currentStock;
                const diff = Math.round((physical - rm.currentStock) * 100) / 100;
                const impact = Math.round(diff * rm.latestRate);
                return (
                  <tr key={rm.id}>
                    <td className="px-3.5 py-2.5 font-semibold text-[var(--ink)]">
                      {rm.name}{' '}
                      <span className="font-mono text-xs text-[var(--mut)]">({rm.unit})</span>
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-xs text-[var(--ink2)]">
                      {rm.currentStock} {rm.unit}
                    </td>
                    <td className="px-3.5 py-2.5">
                      <input
                        type="number"
                        step="0.1"
                        min={0}
                        placeholder={String(rm.currentStock)}
                        value={counts[rm.id] ?? ''}
                        onChange={(e) =>
                          setCounts((prev) => ({ ...prev, [rm.id]: e.target.value }))
                        }
                        className="w-28 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 font-mono text-sm text-[var(--ink)]"
                      />
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-xs font-bold">
                      <span
                        className={
                          diff < 0
                            ? 'text-[var(--rose)]'
                            : diff > 0
                              ? 'text-[var(--pis)]'
                              : 'text-[var(--mut)]'
                        }
                      >
                        {diff > 0 ? `+${diff}` : diff} {rm.unit}
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono text-xs font-bold">
                      <span
                        className={
                          impact < 0
                            ? 'text-[var(--rose)]'
                            : impact > 0
                              ? 'text-[var(--pis)]'
                              : 'text-[var(--mut)]'
                        }
                      >
                        {formatINR(impact)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--pri)] px-4 py-2 text-xs font-semibold text-white"
          >
            <Save className="h-3.5 w-3.5" />
            Save &amp; Reconcile Audit
          </button>
        </div>
      </form>

      {/* Past Audits */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="h-4 w-4 text-[var(--pri)]" />
          <h2 className="font-display text-base font-bold text-[var(--ink)]">Audit History</h2>
        </div>

        <div className="space-y-3">
          {stockAudits.map((audit) => (
            <div
              key={audit.id}
              className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-[var(--ink)]">
                  Audited by {audit.auditedBy} ·{' '}
                  <span className="font-normal text-[var(--mut)]">{audit.auditedAt}</span>
                </p>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-bold ${
                    audit.totalVarianceValue < 0
                      ? 'bg-[var(--rose-50)] text-[var(--rose)]'
                      : 'bg-[var(--pis-50)] text-[var(--pis)]'
                  }`}
                >
                  Net Variance: {formatINR(audit.totalVarianceValue)}
                </span>
              </div>
              {audit.items.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-2 text-xs">
                  {audit.items.map((it) => {
                    const rm = getRawMaterial(it.rawMaterialId);
                    return (
                      <span
                        key={it.rawMaterialId}
                        className="rounded-lg bg-[var(--bg2)] px-2.5 py-1 text-[var(--ink2)]"
                      >
                        {rm?.name}: {it.varianceQty > 0 ? `+${it.varianceQty}` : it.varianceQty}{' '}
                        {rm?.unit} ({formatINR(it.varianceValue)})
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
