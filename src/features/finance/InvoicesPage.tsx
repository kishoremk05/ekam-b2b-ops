import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Lock, Search } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useErp } from '../../lib/erpStore';
import { formatINR } from '../../lib/formatters';
import type { Invoice } from '../../types/erp';

type StatusFilter = 'all' | Invoice['status'];

export function InvoicesPage() {
  const { can } = useAuth();
  const { visibleInvoices, getParty, getPartyDisplayName } = useErp();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');

  const canView = can('invoices_payments') !== 'none';

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visibleInvoices.filter((inv) => {
      if (statusFilter !== 'all' && inv.status !== statusFilter) return false;
      if (!q) return true;
      const party = getParty(inv.partyId);
      const label = getPartyDisplayName(party).toLowerCase();
      return inv.invoiceNo.toLowerCase().includes(q) || label.includes(q);
    });
  }, [visibleInvoices, statusFilter, query, getParty, getPartyDisplayName]);

  if (!canView) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 text-center">
        <Lock className="mx-auto mb-3 h-10 w-10 text-[var(--mut)]" />
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">Invoices restricted</h2>
        <p className="mt-1 text-sm text-[var(--mut)]">
          GST invoices and financial records are hidden for Kitchen and Dispatch roles.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--ink)]">GST Invoices</h1>
        <p className="text-sm text-[var(--mut)]">
          Auto-generated tax invoices on dispatch with CGST/SGST vs. IGST and segregated
          packaging &amp; transport charges.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'unpaid', 'partial', 'paid'] as StatusFilter[]).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize transition ${
                statusFilter === st
                  ? 'border-[var(--pri)] bg-[var(--pri-50)] text-[var(--pri)]'
                  : 'border-[var(--line)] bg-[var(--card)] text-[var(--ink2)]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mut)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search invoice # or party..."
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--card)] py-2 pl-9 pr-3 text-sm text-[var(--ink)] focus:border-[var(--pri)] focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--card)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--bg2)] text-xs font-semibold uppercase tracking-wider text-[var(--mut)]">
            <tr>
              <th className="px-4 py-3">Invoice #</th>
              <th className="px-4 py-3">Party &amp; Supply</th>
              <th className="px-4 py-3">Tax Split</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-xs text-[var(--mut)]">
                  No GST invoices generated yet. Invoices appear automatically when orders are
                  dispatched.
                </td>
              </tr>
            )}
            {filtered.map((inv) => {
              const party = getParty(inv.partyId);
              return (
                <tr key={inv.id} className="hover:bg-[var(--bg)]">
                  <td className="px-4 py-3">
                    <Link
                      to={`/invoice/${inv.id}`}
                      className="inline-flex items-center gap-1.5 font-mono font-bold text-[var(--pri)] hover:underline"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      {inv.invoiceNo}
                    </Link>
                    <p className="text-xs text-[var(--mut)]">{inv.issuedAt}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[var(--ink)]">{getPartyDisplayName(party)}</p>
                    <p className="text-xs text-[var(--mut)]">Place of Supply: {inv.placeOfSupply}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[var(--ink2)]">
                    {inv.isInterstate
                      ? `IGST ${formatINR(inv.igstAmount)}`
                      : `CGST ${formatINR(inv.cgstAmount)} + SGST ${formatINR(inv.sgstAmount)}`}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${
                        inv.status === 'paid'
                          ? 'bg-[var(--pis-50)] text-[var(--pis)]'
                          : inv.status === 'partial'
                            ? 'bg-[var(--amb-50)] text-[var(--amb)]'
                            : 'bg-[var(--rose-50)] text-[var(--rose)]'
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-[var(--ink)]">
                    {formatINR(inv.totalAmount)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
