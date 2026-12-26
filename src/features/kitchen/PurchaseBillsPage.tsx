import { useState } from 'react';
import { CheckCircle2, FileUp, Lock, Plus, Receipt, X } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useErp } from '../../lib/erpStore';
import { formatINR } from '../../lib/formatters';
import type { PurchaseBill } from '../../types/erp';

export function PurchaseBillsPage() {
  const { can } = useAuth();
  const {
    rawMaterials,
    purchaseBills,
    getRawMaterial,
    recordPurchaseBill,
    markBillPaid,
  } = useErp();

  const [modalOpen, setModalOpen] = useState(false);
  const [billNo, setBillNo] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [paymentMode, setPaymentMode] = useState<PurchaseBill['paymentMode']>('UPI');
  const [isPaid, setIsPaid] = useState(true);
  const [fileName, setFileName] = useState('');
  const [rmId, setRmId] = useState(rawMaterials[0]?.id ?? 'RM1');
  const [qty, setQty] = useState('25');
  const [unitRate, setUnitRate] = useState(String(rawMaterials[0]?.latestRate ?? 260));

  const canView = can('pricing') !== 'none';

  if (!canView) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 text-center">
        <Lock className="mx-auto mb-3 h-10 w-10 text-[var(--mut)]" />
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">
          Purchase bills restricted
        </h2>
        <p className="mt-1 text-sm text-[var(--mut)]">
          Supplier rates and bills are hidden for Kitchen and Dispatch roles.
        </p>
      </div>
    );
  }

  const totalPendingDues = purchaseBills
    .filter((b) => !b.isPaid)
    .reduce((sum, b) => sum + b.totalAmount, 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = Number(qty) || 0;
    const r = Number(unitRate) || 0;
    if (q <= 0 || r < 0) return;

    const saved = await recordPurchaseBill({
      billNo: billNo.trim() || `BILL-${Math.floor(1000 + Math.random() * 8999)}`,
      supplierName: supplierName.trim() || 'Local Supplier',
      paymentMode,
      isPaid: paymentMode === 'Credit' ? isPaid : true,
      fileName: fileName || undefined,
      items: [{ rawMaterialId: rmId, qty: q, unitRate: r }],
    });
    if (!saved) return;
    setModalOpen(false);
    setBillNo('');
    setSupplierName('');
    setFileName('');
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--ink)]">Purchase Bills</h1>
          <p className="text-sm text-[var(--mut)]">
            Recording a purchase bill updates raw material stock and recalculates live recipe
            costs automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--pri)] px-4 py-2 text-sm font-semibold text-white"
        >
          <Plus className="h-4 w-4" />
          New Purchase Bill
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
          <p className="text-xs font-semibold text-[var(--mut)]">Bills Recorded</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[var(--ink)]">
            {purchaseBills.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
          <p className="text-xs font-semibold text-[var(--mut)]">Total Purchases</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[var(--ink)]">
            {formatINR(purchaseBills.reduce((s, b) => s + b.totalAmount, 0))}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
          <p className="text-xs font-semibold text-[var(--mut)]">Supplier Credit Dues</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[var(--rose)]">
            {formatINR(totalPendingDues)}
          </p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--card)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--bg2)] text-xs font-semibold uppercase tracking-wider text-[var(--mut)]">
            <tr>
              <th className="px-4 py-3">Bill #</th>
              <th className="px-4 py-3">Supplier</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Mode</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {purchaseBills.map((bill) => (
              <tr key={bill.id}>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[var(--pri)]">
                    <Receipt className="h-3.5 w-3.5" />
                    {bill.billNo}
                  </span>
                  <p className="text-xs text-[var(--mut)]">
                    {bill.billDate}
                    {bill.fileName ? ` · ${bill.fileName}` : ''}
                  </p>
                </td>
                <td className="px-4 py-3 font-semibold text-[var(--ink)]">{bill.supplierName}</td>
                <td className="px-4 py-3 text-xs text-[var(--ink2)]">
                  {bill.items.map((it) => {
                    const rm = getRawMaterial(it.rawMaterialId);
                    return (
                      <p key={it.rawMaterialId}>
                        {it.qty} {rm?.unit} {rm?.name} @ {formatINR(it.unitRate)}
                      </p>
                    );
                  })}
                </td>
                <td className="px-4 py-3 text-xs text-[var(--ink2)]">{bill.paymentMode}</td>
                <td className="px-4 py-3">
                  {bill.isPaid ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--pis-50)] px-2.5 py-0.5 text-xs font-bold text-[var(--pis)]">
                      <CheckCircle2 className="h-3 w-3" />
                      Paid
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => markBillPaid(bill.id)}
                      className="rounded-full bg-[var(--rose-50)] px-2.5 py-0.5 text-xs font-bold text-[var(--rose)] hover:underline"
                    >
                      Credit Due · Mark Paid
                    </button>
                  )}
                </td>
                <td className="px-4 py-3 text-right font-mono font-bold text-[var(--ink)]">
                  {formatINR(bill.totalAmount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg space-y-4 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[var(--ink)]">
                Record Purchase Bill
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-[var(--mut)] hover:bg-[var(--bg2)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">Bill No.</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SUP-9012"
                  value={billNo}
                  onChange={(e) => setBillNo(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">Supplier</label>
                <input
                  type="text"
                  required
                  placeholder="Supplier name"
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-1">
                <label className="block text-xs font-semibold text-[var(--ink2)]">
                  Raw Material
                </label>
                <select
                  value={rmId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setRmId(nextId);
                    const rm = getRawMaterial(nextId);
                    if (rm) setUnitRate(String(rm.latestRate));
                  }}
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-2.5 py-2 text-xs text-[var(--ink)]"
                >
                  {rawMaterials.map((rm) => (
                    <option key={rm.id} value={rm.id}>
                      {rm.name} ({rm.unit})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">Qty</label>
                <input
                  type="number"
                  step="0.1"
                  min={0.1}
                  required
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">
                  New Rate (₹)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  required
                  value={unitRate}
                  onChange={(e) => setUnitRate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">
                  Payment Mode
                </label>
                <select
                  value={paymentMode}
                  onChange={(e) => {
                    const m = e.target.value as PurchaseBill['paymentMode'];
                    setPaymentMode(m);
                    setIsPaid(m !== 'Credit');
                  }}
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
                >
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Credit">Credit</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">Bill File</label>
                <label className="mt-1 flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-[var(--line2)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink2)]">
                  <FileUp className="h-3.5 w-3.5 text-[var(--pri)]" />
                  <span className="truncate">{fileName || 'Attach PDF/Photo'}</span>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    className="hidden"
                    onChange={(e) => setFileName(e.target.files?.[0]?.name ?? '')}
                  />
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-[var(--line)] px-4 py-2 text-xs font-semibold text-[var(--ink2)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[var(--pri)] px-4 py-2 text-xs font-semibold text-white"
              >
                Save Bill &amp; Update Stock
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
