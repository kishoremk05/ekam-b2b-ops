import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ClipboardCheck, Package, Plus, Receipt, X } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useErp } from '../../lib/erpStore';
import { formatINR } from '../../lib/formatters';
import type { RawMaterial } from '../../types/erp';

export function RawMaterialsPage() {
  const { can } = useAuth();
  const { rawMaterials, addRawMaterial } = useErp();

  const [modalOpen, setModalOpen] = useState(false);
  const [rmCode, setRmCode] = useState('');
  const [rmName, setRmName] = useState('');
  const [rmUnit, setRmUnit] = useState<RawMaterial['unit']>('kg');
  const [rmStock, setRmStock] = useState('0');
  const [rmRate, setRmRate] = useState('200');
  const [rmReorder, setRmReorder] = useState('20');
  const [savingRm, setSavingRm] = useState(false);

  async function handleAddRm(e: React.FormEvent) {
    e.preventDefault();
    if (!rmCode.trim() || !rmName.trim()) return;
    setSavingRm(true);
    try {
      const created = await addRawMaterial({
        code: rmCode,
        name: rmName,
        unit: rmUnit,
        currentStock: Number(rmStock) || 0,
        latestRate: Number(rmRate) || 0,
        reorderLevel: Number(rmReorder) || 0,
      });
      if (!created) return;
      setModalOpen(false);
      setRmCode('');
      setRmName('');
    } finally {
      setSavingRm(false);
    }
  }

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
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3.5 py-2 text-xs font-semibold text-[var(--pri)] hover:border-[var(--pri)]"
            >
              <Plus className="h-4 w-4" />
              Add Raw Material
            </button>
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
            {rawMaterials.length === 0 && (
              <tr>
                <td
                  colSpan={showRates ? 6 : 4}
                  className="px-4 py-8 text-center text-xs text-[var(--mut)]"
                >
                  No raw materials added yet.
                  {showRates && (
                    <>
                      {' '}
                      <button
                        type="button"
                        onClick={() => setModalOpen(true)}
                        className="font-semibold text-[var(--pri)] hover:underline"
                      >
                        + Add Raw Material
                      </button>
                    </>
                  )}
                </td>
              </tr>
            )}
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[var(--ink)]">
                Add Raw Material
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-[var(--mut)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddRm} className="space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">Code</label>
                  <input
                    type="text"
                    required
                    value={rmCode}
                    onChange={(e) => setRmCode(e.target.value)}
                    placeholder="e.g. KAT"
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm uppercase"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-[var(--ink2)]">
                    Material Name
                  </label>
                  <input
                    type="text"
                    required
                    value={rmName}
                    onChange={(e) => setRmName(e.target.value)}
                    placeholder="e.g. Kataifi Pastry Shreds"
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">Unit</label>
                  <select
                    value={rmUnit}
                    onChange={(e) => setRmUnit(e.target.value as RawMaterial['unit'])}
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-2.5 py-2 text-sm"
                  >
                    <option value="kg">kg</option>
                    <option value="L">L</option>
                    <option value="pc">pc</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">Opening</label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    required
                    value={rmStock}
                    onChange={(e) => setRmStock(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-2.5 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">Rate (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    required
                    value={rmRate}
                    onChange={(e) => setRmRate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-2.5 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">Reorder</label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    required
                    value={rmReorder}
                    onChange={(e) => setRmReorder(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-2.5 py-2 font-mono text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[var(--line)] px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRm}
                  className="rounded-xl bg-[var(--pri)] px-4 py-2 text-xs font-bold text-white disabled:opacity-60"
                >
                  {savingRm ? 'Saving...' : 'Save Material'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
