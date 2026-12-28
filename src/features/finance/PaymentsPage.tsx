import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, CheckCircle2, CreditCard, Lock, X } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useErp } from '../../lib/erpStore';
import { formatINR } from '../../lib/formatters';
import type { Invoice, PaymentRecord } from '../../types/erp';

export function PaymentsPage() {
  const { can } = useAuth();
  const { visibleInvoices, payments, getParty, getPartyDisplayName, recordPayment } = useErp();

  const [payTarget, setPayTarget] = useState<Invoice | null>(null);
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState<PaymentRecord['mode']>('UPI');
  const [refNo, setRefNo] = useState('');
  const [screenshotName, setScreenshotName] = useState('');

  const canView = can('invoices_payments') !== 'none';

  if (!canView) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 text-center">
        <Lock className="mx-auto mb-3 h-10 w-10 text-[var(--mut)]" />
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">Payments restricted</h2>
      </div>
    );
  }

  const totalOutstanding = visibleInvoices.reduce(
    (s, inv) => s + Math.max(0, inv.totalAmount - inv.paidAmount),
    0,
  );
  const totalCollected = payments.reduce((s, p) => s + p.amount, 0);

  function openPayModal(inv: Invoice) {
    const due = Math.max(0, inv.totalAmount - inv.paidAmount);
    setAmount(String(due));
    setMode('UPI');
    setRefNo('');
    setScreenshotName('');
    setPayTarget(inv);
  }

  function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!payTarget) return;
    const amt = Number(amount) || 0;
    if (amt <= 0) return;
    recordPayment({
      invoiceId: payTarget.id,
      amount: amt,
      mode,
      referenceNo: refNo.trim() || undefined,
      screenshotName: screenshotName || undefined,
    });
    setPayTarget(null);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--ink)]">
          Payments &amp; Receivables Aging
        </h1>
        <p className="text-sm text-[var(--mut)]">
          Track open invoice dues, aging buckets, and record UPI / NEFT payment receipts.
        </p>
      </div>

      {/* Aging Buckets */}
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
          <p className="text-xs font-semibold text-[var(--mut)]">0–15 Days (Current)</p>
          <p className="mt-1 font-mono text-xl font-bold text-[var(--ink)]">
            {formatINR(totalOutstanding)}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
          <p className="text-xs font-semibold text-[var(--mut)]">16–30 Days</p>
          <p className="mt-1 font-mono text-xl font-bold text-[var(--amb)]">{formatINR(0)}</p>
        </div>
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
          <p className="text-xs font-semibold text-[var(--mut)]">31–60+ Days</p>
          <p className="mt-1 font-mono text-xl font-bold text-[var(--rose)]">{formatINR(0)}</p>
        </div>
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
          <p className="text-xs font-semibold text-[var(--mut)]">Collected (Recent)</p>
          <p className="mt-1 font-mono text-xl font-bold text-[var(--pis)]">
            {formatINR(totalCollected)}
          </p>
        </div>
      </div>

      {/* Open Invoices */}
      <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--card)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--bg2)] text-xs font-semibold uppercase tracking-wider text-[var(--mut)]">
            <tr>
              <th className="px-4 py-3">Invoice</th>
              <th className="px-4 py-3">Party</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Paid</th>
              <th className="px-4 py-3">Balance Due</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {visibleInvoices.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-xs text-[var(--mut)]">
                  No open invoices or pending dues yet.
                </td>
              </tr>
            )}
            {visibleInvoices.map((inv) => {
              const party = getParty(inv.partyId);
              const due = Math.max(0, inv.totalAmount - inv.paidAmount);
              return (
                <tr key={inv.id}>
                  <td className="px-4 py-3">
                    <Link
                      to={`/invoice/${inv.id}`}
                      className="font-mono font-bold text-[var(--pri)] hover:underline"
                    >
                      {inv.invoiceNo}
                    </Link>
                    <p className="text-xs text-[var(--mut)]">{inv.issuedAt}</p>
                  </td>
                  <td className="px-4 py-3 font-semibold text-[var(--ink)]">
                    {getPartyDisplayName(party)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{formatINR(inv.totalAmount)}</td>
                  <td className="px-4 py-3 font-mono text-xs text-[var(--pis)]">
                    {formatINR(inv.paidAmount)}
                  </td>
                  <td className="px-4 py-3 font-mono font-bold text-[var(--rose)]">
                    {formatINR(due)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {due > 0 ? (
                      <button
                        type="button"
                        onClick={() => openPayModal(inv)}
                        className="inline-flex items-center gap-1 rounded-xl bg-[var(--pis)] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                        Record Payment
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--pis)]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Settled
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Payment History */}
      <section className="space-y-3">
        <h2 className="font-display text-base font-bold text-[var(--ink)]">Recent Receipts</h2>
        <div className="space-y-2">
          {payments.length === 0 && (
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] px-4 py-6 text-center text-xs text-[var(--mut)]">
              No payment receipts recorded yet.
            </div>
          )}
          {payments.map((p) => {
            const party = getParty(p.partyId);
            return (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--line)] bg-[var(--card)] px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-bold text-[var(--ink)]">
                    {getPartyDisplayName(party)} · {p.mode}
                  </p>
                  <p className="text-[var(--mut)]">
                    {p.referenceNo ? `Ref: ${p.referenceNo} · ` : ''}
                    {p.paidAt}
                    {p.screenshotName ? ` · ${p.screenshotName}` : ''}
                  </p>
                </div>
                <span className="font-mono text-sm font-bold text-[var(--pis)]">
                  +{formatINR(p.amount)}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {payTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleConfirm}
            className="w-full max-w-md space-y-4 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[var(--ink)]">
                Record Payment ({payTarget.invoiceNo})
              </h3>
              <button
                type="button"
                onClick={() => setPayTarget(null)}
                className="rounded-lg p-1 text-[var(--mut)] hover:bg-[var(--bg2)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">
                  Amount (₹)
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">Mode</label>
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value as PaymentRecord['mode'])}
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
                >
                  <option value="UPI">UPI</option>
                  <option value="NEFT/RTGS">NEFT/RTGS</option>
                  <option value="Cash">Cash</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ink2)]">
                UTR / Reference No.
              </label>
              <input
                type="text"
                value={refNo}
                onChange={(e) => setRefNo(e.target.value)}
                placeholder="Optional"
                className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)]"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[var(--line2)] bg-[var(--bg)] p-3 text-xs text-[var(--ink2)]">
              <Camera className="h-4 w-4 text-[var(--pri)]" />
              <span>{screenshotName || 'Attach UPI / bank screenshot (optional)'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setScreenshotName(e.target.files?.[0]?.name ?? '')}
              />
            </label>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPayTarget(null)}
                className="rounded-xl border border-[var(--line)] px-4 py-2 text-xs font-semibold text-[var(--ink2)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[var(--pis)] px-4 py-2 text-xs font-semibold text-white"
              >
                Save Receipt
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
