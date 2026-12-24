import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FileText, Lock, MessageSquare, Printer } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useErp } from '../../lib/erpStore';
import { formatINR } from '../../lib/formatters';

export function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { can } = useAuth();
  const { visibleInvoices, orders, getParty, getPartyDisplayName, getProduct, showToast } =
    useErp();

  const canView = can('invoices_payments') !== 'none';
  const invoice = visibleInvoices.find((inv) => inv.id === id);

  if (!canView) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 text-center">
        <Lock className="mx-auto mb-3 h-10 w-10 text-[var(--mut)]" />
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">Invoice restricted</h2>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 text-center">
        <FileText className="mx-auto mb-3 h-10 w-10 text-[var(--mut)]" />
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">Invoice not found</h2>
        <Link
          to="/invoices"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[var(--pri)] px-4 py-2 text-sm font-semibold text-white"
        >
          Back to Invoices
        </Link>
      </div>
    );
  }

  const order = orders.find((o) => o.id === invoice.orderId);
  const party = getParty(invoice.partyId);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          to="/invoices"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--mut)] hover:text-[var(--ink)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Invoices
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              showToast(`WhatsApp PDF queued for ${getPartyDisplayName(party)} (${invoice.invoiceNo})`)
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--pis)]"
          >
            <MessageSquare className="h-3.5 w-3.5 text-[var(--pis)]" />
            Send on WhatsApp
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--pri)] px-4 py-2 text-xs font-semibold text-white"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Printable Tax Invoice Sheet */}
      <div className="space-y-6 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--line)] pb-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--pri)]">
              Tax Invoice
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-[var(--ink)]">
              Ekam Foods (Kunafa House)
            </h1>
            <p className="text-xs text-[var(--mut)]">
              Lucknow Central Kitchen, Uttar Pradesh · GSTIN: 09AABCE1234F1Z5
            </p>
          </div>
          <div className="text-right">
            <p className="font-mono text-lg font-bold text-[var(--ink)]">{invoice.invoiceNo}</p>
            <p className="text-xs text-[var(--mut)]">Issued: {invoice.issuedAt}</p>
            {order && (
              <p className="text-xs text-[var(--mut)]">Order Ref: {order.orderNo}</p>
            )}
          </div>
        </div>

        <div className="grid gap-4 text-xs sm:grid-cols-2">
          <div className="rounded-xl bg-[var(--bg2)] p-3.5">
            <p className="font-bold uppercase tracking-wider text-[var(--mut)]">Bill To</p>
            <p className="mt-1 text-sm font-bold text-[var(--ink)]">
              {getPartyDisplayName(party)}
            </p>
            <p className="text-[var(--ink2)]">
              {party?.area}, {party?.city}
            </p>
            <p className="mt-1 text-[var(--mut)]">Credit Terms: {party?.creditDays ?? 7} days</p>
          </div>
          <div className="rounded-xl bg-[var(--bg2)] p-3.5">
            <p className="font-bold uppercase tracking-wider text-[var(--mut)]">Supply &amp; Batch</p>
            <p className="mt-1 text-[var(--ink2)]">
              Place of Supply: <strong className="text-[var(--ink)]">{invoice.placeOfSupply}</strong>{' '}
              ({invoice.isInterstate ? 'Interstate IGST' : 'Intra-state CGST+SGST'})
            </p>
            <p className="mt-1 font-mono text-[11px] text-[var(--mut)]">
              Lots: {invoice.lotCodes.join(', ')}
            </p>
          </div>
        </div>

        {/* Itemized Table */}
        <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--bg2)] font-semibold uppercase tracking-wider text-[var(--mut)]">
              <tr>
                <th className="px-3.5 py-2.5">Item</th>
                <th className="px-3.5 py-2.5">HSN</th>
                <th className="px-3.5 py-2.5">Qty</th>
                <th className="px-3.5 py-2.5">Rate</th>
                <th className="px-3.5 py-2.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {order?.items.map((item) => {
                const prod = getProduct(item.productId);
                return (
                  <tr key={item.productId}>
                    <td className="px-3.5 py-2.5 font-semibold text-[var(--ink)]">
                      {prod?.name ?? item.productId}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-[var(--mut)]">21069099</td>
                    <td className="px-3.5 py-2.5 font-mono">
                      {item.qty} {prod?.unit}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono">{formatINR(item.unitRate)}</td>
                    <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-[var(--ink)]">
                      {formatINR(item.qty * item.unitRate)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Segregated Charges & GST Totals */}
        <div className="ml-auto max-w-xs space-y-1.5 text-xs">
          <div className="flex justify-between text-[var(--ink2)]">
            <span>Items Subtotal</span>
            <span className="font-mono">{formatINR(invoice.itemsSubtotal)}</span>
          </div>
          <div className="flex justify-between text-[var(--ink2)]">
            <span>Packaging Charge (Thermocol / Gel)</span>
            <span className="font-mono">{formatINR(invoice.packagingCharge)}</span>
          </div>
          <div className="flex justify-between text-[var(--ink2)]">
            <span>Transportation Charge</span>
            <span className="font-mono">{formatINR(invoice.transportCharge)}</span>
          </div>
          {invoice.otherCharges > 0 && (
            <div className="flex justify-between text-[var(--ink2)]">
              <span>Other Customer Charges</span>
              <span className="font-mono">{formatINR(invoice.otherCharges)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-[var(--line)] pt-1.5 font-semibold text-[var(--ink)]">
            <span>Taxable Value</span>
            <span className="font-mono">{formatINR(invoice.taxableValue)}</span>
          </div>
          {invoice.isInterstate ? (
            <div className="flex justify-between text-[var(--ink2)]">
              <span>IGST (5%)</span>
              <span className="font-mono">{formatINR(invoice.igstAmount)}</span>
            </div>
          ) : (
            <>
              <div className="flex justify-between text-[var(--ink2)]">
                <span>CGST (2.5%)</span>
                <span className="font-mono">{formatINR(invoice.cgstAmount)}</span>
              </div>
              <div className="flex justify-between text-[var(--ink2)]">
                <span>SGST (2.5%)</span>
                <span className="font-mono">{formatINR(invoice.sgstAmount)}</span>
              </div>
            </>
          )}
          <div className="flex justify-between border-t border-[var(--line)] pt-2 text-base font-bold text-[var(--ink)]">
            <span>Grand Total</span>
            <span className="font-mono">{formatINR(invoice.totalAmount)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
