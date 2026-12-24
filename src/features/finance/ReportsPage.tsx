import { Download, FileSpreadsheet, Lock } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useErp } from '../../lib/erpStore';
import { formatINR } from '../../lib/formatters';

export function ReportsPage() {
  const { can, logAccess } = useAuth();
  const { visibleInvoices, getParty, getPartyDisplayName, showToast } = useErp();

  const canView = can('reports_gst') !== 'none' || can('invoices_payments') !== 'none';

  if (!canView) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 text-center">
        <Lock className="mx-auto mb-3 h-10 w-10 text-[var(--mut)]" />
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">
          GST Reports restricted
        </h2>
      </div>
    );
  }

  const totalTaxable = visibleInvoices.reduce((s, i) => s + i.taxableValue, 0);
  const totalCgst = visibleInvoices.reduce((s, i) => s + i.cgstAmount, 0);
  const totalSgst = visibleInvoices.reduce((s, i) => s + i.sgstAmount, 0);
  const totalIgst = visibleInvoices.reduce((s, i) => s + i.igstAmount, 0);

  function handleExportCsv() {
    const headers = [
      'InvoiceNo',
      'Party',
      'PlaceOfSupply',
      'TaxableValue',
      'CGST',
      'SGST',
      'IGST',
      'TotalAmount',
    ];
    const rows = visibleInvoices.map((inv) => [
      inv.invoiceNo,
      getPartyDisplayName(getParty(inv.partyId)).replace(/,/g, ' '),
      inv.placeOfSupply,
      inv.taxableValue,
      inv.cgstAmount,
      inv.sgstAmount,
      inv.igstAmount,
      inv.totalAmount,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ekam-gstr1-summary.csv';
    a.click();
    URL.revokeObjectURL(url);
    logAccess('Exported GSTR-1 CSV summary');
    showToast('GSTR-1 CSV downloaded');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--ink)]">
            Sales &amp; GST Reports (CA Ready)
          </h1>
          <p className="text-sm text-[var(--mut)]">
            GSTR-1 outward supply summary with CGST, SGST, and IGST splits.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--pri)] px-4 py-2 text-xs font-semibold text-white"
        >
          <Download className="h-4 w-4" />
          Export GSTR-1 CSV
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
          <p className="text-xs font-semibold text-[var(--mut)]">Taxable Turnover</p>
          <p className="mt-1 font-mono text-xl font-bold text-[var(--ink)]">
            {formatINR(totalTaxable)}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
          <p className="text-xs font-semibold text-[var(--mut)]">CGST (2.5%)</p>
          <p className="mt-1 font-mono text-xl font-bold text-[var(--ink)]">
            {formatINR(totalCgst)}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
          <p className="text-xs font-semibold text-[var(--mut)]">SGST (2.5%)</p>
          <p className="mt-1 font-mono text-xl font-bold text-[var(--ink)]">
            {formatINR(totalSgst)}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
          <p className="text-xs font-semibold text-[var(--mut)]">IGST (5%)</p>
          <p className="mt-1 font-mono text-xl font-bold text-[var(--ink)]">
            {formatINR(totalIgst)}
          </p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--card)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--bg2)] text-xs font-semibold uppercase tracking-wider text-[var(--mut)]">
            <tr>
              <th className="px-4 py-3">Invoice</th>
              <th className="px-4 py-3">Party</th>
              <th className="px-4 py-3">Place of Supply</th>
              <th className="px-4 py-3">Taxable</th>
              <th className="px-4 py-3">CGST + SGST</th>
              <th className="px-4 py-3">IGST</th>
              <th className="px-4 py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {visibleInvoices.map((inv) => {
              const party = getParty(inv.partyId);
              return (
                <tr key={inv.id}>
                  <td className="px-4 py-3 font-mono text-xs font-bold text-[var(--pri)]">
                    <span className="inline-flex items-center gap-1.5">
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      {inv.invoiceNo}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-[var(--ink)]">
                    {getPartyDisplayName(party)}
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--mut)]">{inv.placeOfSupply}</td>
                  <td className="px-4 py-3 font-mono text-xs">{formatINR(inv.taxableValue)}</td>
                  <td className="px-4 py-3 font-mono text-xs">
                    {formatINR(inv.cgstAmount + inv.sgstAmount)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{formatINR(inv.igstAmount)}</td>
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
