import { Link } from 'react-router-dom';
import { AlertTriangle, ClipboardCheck, Package, Receipt } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useErp } from '../../lib/erpStore';
import { formatINR } from '../../lib/formatters';

export function RawMaterialsPage() {
  const { can } = useAuth();
  const { rawMaterials } = useErp();

  const showRates = can('pricing') !== 'none';
  const lowItems = rawMaterials.filter((rm) => rm.currentStock <= rm.reorderLevel);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--ink)]">
            Raw Material Store
          </h1>
          <p className="text-sm text-[var(--mut)]">
            Live store balances updated automatically by production BOM consumption and purchase
            bills.
          </p>
        </div>

        {showRates && (
          <div className="flex items-center gap-2">
            <Link
              to="/audit"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--pri)]"
            >
              <ClipboardCheck className="h-4 w-4 text-[var(--pri)]" />
              Stock Audit
            </Link>
            <Link
              to="/purchase"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--pri)] px-4 py-2 text-xs font-semibold text-white"
            >
              <Receipt className="h-4 w-4" />
              Record Purchase Bill
            </Link>
          </div>
        )}
      </div>

      {lowItems.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--amb)]/40 bg-[var(--amb-50)] p-3.5 text-xs text-[var(--ink)]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--amb)]" />
          <div>
            <p className="font-bold text-[var(--amb)]">Reorder Alert ({lowItems.length} items)</p>
            <p className="mt-0.5 text-[var(--ink2)]">
              {lowItems.map((rm) => `${rm.name} (${rm.currentStock} ${rm.unit})`).join(' · ')}
            </p>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--card)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--bg2)] text-xs font-semibold uppercase tracking-wider text-[var(--mut)]">
            <tr>
              <th className="px-4 py-3">Material</th>
              <th className="px-4 py-3">In Stock</th>
              <th className="px-4 py-3">Reorder Level</th>
              <th className="px-4 py-3">Status</th>
              {showRates && <th className="px-4 py-3">Latest Rate</th>}
              {showRates && <th className="px-4 py-3 text-right">Stock Value</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {rawMaterials.map((rm) => {
              const low = rm.currentStock <= rm.reorderLevel;
              return (
                <tr key={rm.id}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-[var(--mut)]" />
                      <div>
                        <p className="font-semibold text-[var(--ink)]">{rm.name}</p>
                        <p className="text-xs text-[var(--mut)]">
                          {rm.code} · {rm.nameHi}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono font-bold text-[var(--ink)]">
                    {rm.currentStock} {rm.unit}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[var(--mut)]">
                    {rm.reorderLevel} {rm.unit}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        low
                          ? 'bg-[var(--amb-50)] text-[var(--amb)]'
                          : 'bg-[var(--pis-50)] text-[var(--pis)]'
                      }`}
                    >
                      {low ? 'Reorder' : 'OK'}
                    </span>
                  </td>
                  {showRates && (
                    <td className="px-4 py-3 font-mono text-xs text-[var(--ink2)]">
                      {formatINR(rm.latestRate, 2)}/{rm.unit}
                    </td>
                  )}
                  {showRates && (
                    <td className="px-4 py-3 text-right font-mono font-semibold text-[var(--ink)]">
                      {formatINR(rm.currentStock * rm.latestRate)}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
