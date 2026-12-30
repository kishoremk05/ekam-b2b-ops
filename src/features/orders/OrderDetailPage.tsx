import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  PackageOpen,
  QrCode,
  Truck,
  X,
} from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { STAGE_LABELS, useErp } from '../../lib/erpStore';
import { formatINR } from '../../lib/formatters';
import type { OrderStage } from '../../types/erp';

const STAGES: OrderStage[] = [0, 1, 2, 3, 4];

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { can } = useAuth();
  const {
    visibleOrders,
    getParty,
    getPartyDisplayName,
    getProduct,
    getRecipeCost,
    getOrderInvoice,
    advanceOrderStage,
    dispatchOrder,
    showToast,
  } = useErp();

  const [advancing, setAdvancing] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const order = visibleOrders.find((o) => o.id === id);

  if (!order) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 text-center">
        <PackageOpen className="mx-auto mb-3 h-10 w-10 text-[var(--mut)]" />
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">Order not found</h2>
        <p className="mt-1 text-sm text-[var(--mut)]">
          This order either does not exist or is outside your city/role scope.
        </p>
        <Link
          to="/orders"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[var(--pri)] px-4 py-2 text-sm font-semibold text-white"
        >
          Back to Orders
        </Link>
      </div>
    );
  }

  const party = getParty(order.partyId);
  const orderInvoice = getOrderInvoice(order.id);
  const itemsSubtotal = Math.max(
    0,
    order.taxableAmount - order.packagingCharge - order.transportCharge - order.otherCharges,
  );
  const estimatedCogs = order.items.reduce(
    (sum, item) => sum + getRecipeCost(item.productId).totalCost * item.qty,
    0,
  );
  const showPricing = can('pricing') !== 'none';
  const canAdvance =
    order.stage < 4 &&
    (can('orders') !== 'none' || can('dispatch') !== 'none' || can('production') !== 'none');

  const shortStockLines = order.items.filter((item) => {
    const prod = getProduct(item.productId);
    return prod ? prod.readyStock < item.qty : false;
  });

  const trackerUrl = `/t/${order.trackingToken}`;

  function copyTrackerLink() {
    const full = `${window.location.origin}${trackerUrl}`;
    navigator.clipboard?.writeText(full);
    showToast('Customer tracking link copied.');
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            to="/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--mut)] hover:text-[var(--ink)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Orders Board
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-[var(--ink)]">{order.orderNo}</h1>
            <span className="rounded-full bg-[var(--pri-50)] px-3 py-0.5 text-xs font-bold text-[var(--pri)]">
              {STAGE_LABELS[order.stage]}
            </span>
          </div>
          <p className="text-sm text-[var(--mut)]">
            {getPartyDisplayName(party)} · {party?.city ?? '—'} · Via {order.via} · Needed by{' '}
            <span className="font-mono font-semibold text-[var(--ink2)]">{order.neededBy}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={copyTrackerLink}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--pri)]"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy Tracker Link
          </button>
          <Link
            to={trackerUrl}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--pri)]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open Tracker
          </Link>
          <button
            type="button"
            onClick={() => setQrOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-2 text-xs font-semibold text-[var(--pri)] hover:border-[var(--pri)]"
          >
            <QrCode className="h-3.5 w-3.5" />
            Box QR Label
          </button>
          {order.stage >= 3 && !orderInvoice && can('invoices_payments') !== 'none' && (
            <button
              type="button"
              onClick={() =>
                dispatchOrder({
                  orderId: order.id,
                  mode: 'Local',
                  operatorName: 'Direct Dispatch',
                  vehicleNo: 'N/A',
                  roomTempHours: 4,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--pis)] px-3.5 py-2 text-xs font-semibold text-white transition hover:opacity-95"
            >
              Generate GST Invoice
            </button>
          )}
          {canAdvance && (
            <button
              type="button"
              disabled={advancing}
              onClick={async () => {
                setAdvancing(true);
                try {
                  await advanceOrderStage(order.id);
                } finally {
                  setAdvancing(false);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--pri)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[var(--pri-d)] disabled:opacity-60"
            >
              {advancing
                ? 'Updating...'
                : `Move to ${STAGE_LABELS[(order.stage + 1) as OrderStage]}`}
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* 5-Stage Stepper */}
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
        <div className="grid grid-cols-5 gap-2">
          {STAGES.map((st) => {
            const done = order.stage > st;
            const current = order.stage === st;
            return (
              <div key={st} className="flex flex-col items-center text-center">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                    done
                      ? 'bg-[var(--pis)] text-white'
                      : current
                        ? 'bg-[var(--pri)] text-white ring-4 ring-[var(--pri-50)]'
                        : 'bg-[var(--bg2)] text-[var(--mut)]'
                  }`}
                >
                  {done ? <Check className="h-4 w-4" /> : st + 1}
                </div>
                <span
                  className={`mt-1.5 text-xs font-semibold ${
                    current || done ? 'text-[var(--ink)]' : 'text-[var(--mut)]'
                  }`}
                >
                  {STAGE_LABELS[st]}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Alerts */}
      {order.moqFlag && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[var(--amb)]/40 bg-[var(--amb-50)] p-3.5 text-xs text-[var(--ink)]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--amb)]" />
          <div>
            <p className="font-bold text-[var(--amb)]">Below-MOQ Order</p>
            <p className="mt-0.5 text-[var(--ink2)]">
              One or more SKUs were ordered below minimum order quantity with an approved override.
            </p>
          </div>
        </div>
      )}

      {shortStockLines.length > 0 && order.stage < 3 && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[var(--rose)]/35 bg-[var(--rose-50)] p-3.5 text-xs text-[var(--ink)]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--rose)]" />
          <div>
            <p className="font-bold text-[var(--rose)]">Ready stock short for production</p>
            <p className="mt-0.5 text-[var(--ink2)]">
              {shortStockLines
                .map((l) => {
                  const p = getProduct(l.productId);
                  return `${p?.name ?? l.productId} (need ${l.qty}, ready ${p?.readyStock ?? 0})`;
                })
                .join(' · ')}
            </p>
          </div>
        </div>
      )}

      {/* Line Items */}
      <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--card)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--bg2)] text-xs font-semibold uppercase tracking-wider text-[var(--mut)]">
            <tr>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Qty</th>
              <th className="px-4 py-3">Ready Stock</th>
              {showPricing && <th className="px-4 py-3">Unit Rate</th>}
              {showPricing && <th className="px-4 py-3 text-right">Amount</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {order.items.map((item) => {
              const prod = getProduct(item.productId);
              const short = prod ? prod.readyStock < item.qty : false;
              return (
                <tr key={item.productId}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[var(--ink)]">
                      {prod?.name ?? item.productId}
                    </p>
                    <p className="text-xs text-[var(--mut)]">
                      {prod?.code} · {prod?.packSize}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-[var(--ink)]">
                    {item.qty} {prod?.unit}
                    {item.belowMoq && (
                      <span className="ml-2 rounded-full bg-[var(--amb-50)] px-2 py-0.5 text-[10px] font-bold text-[var(--amb)]">
                        Below MOQ
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">
                    <span className={short ? 'font-bold text-[var(--rose)]' : 'text-[var(--pis)]'}>
                      {prod?.readyStock ?? 0} {prod?.unit}
                    </span>
                  </td>
                  {showPricing && (
                    <td className="px-4 py-3 font-mono text-[var(--ink2)]">
                      {formatINR(item.unitRate)}
                      {item.isCustomRate && (
                        <span className="ml-1.5 rounded-full bg-[var(--pis-50)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--pis)]">
                          Custom
                        </span>
                      )}
                    </td>
                  )}
                  {showPricing && (
                    <td className="px-4 py-3 text-right font-mono font-semibold text-[var(--ink)]">
                      {formatINR(item.qty * item.unitRate)}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Dispatch & Notes */}
        <div className="space-y-4 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
          <h3 className="font-display text-sm font-bold text-[var(--ink)]">
            Dispatch &amp; Stage Timeline
          </h3>
          {order.dispatch ? (
            <div className="rounded-xl bg-[var(--pri-50)]/60 p-3 text-xs text-[var(--ink2)]">
              <p className="flex items-center gap-1.5 font-bold text-[var(--pri)]">
                <Truck className="h-3.5 w-3.5" />
                {order.dispatch.mode} · {order.dispatch.operatorName}
              </p>
              <p className="mt-1 font-mono">
                Vehicle: {order.dispatch.vehicleNo}
                {order.dispatch.lrReceiptNo ? ` · LR: ${order.dispatch.lrReceiptNo}` : ''}
              </p>
              {order.dispatch.etaText && <p className="mt-0.5">ETA: {order.dispatch.etaText}</p>}
            </div>
          ) : (
            <p className="text-xs text-[var(--mut)]">
              Dispatch details will be attached once packed and handed over to transport.
            </p>
          )}

          {order.notes && (
            <div className="rounded-xl bg-[var(--bg2)] p-3 text-xs text-[var(--ink2)]">
              <span className="font-semibold text-[var(--ink)]">Notes: </span>
              {order.notes}
            </div>
          )}

          <div className="space-y-2 border-t border-[var(--line)] pt-3">
            {order.events.map((ev, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--ink)]">
                  {STAGE_LABELS[ev.stage]} ·{' '}
                  <span className="font-normal text-[var(--mut)]">{ev.actorName}</span>
                </span>
                <span className="font-mono text-[11px] text-[var(--mut)]">
                  {new Date(ev.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Segregated Charges Summary */}
        {showPricing && (
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
            <h3 className="font-display text-sm font-bold text-[var(--ink)]">
              Segregated Billing Summary
            </h3>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between text-[var(--ink2)]">
                <span>Items Subtotal</span>
                <span className="font-mono">
                  {formatINR(
                    order.taxableAmount -
                      order.packagingCharge -
                      order.transportCharge -
                      order.otherCharges,
                  )}
                </span>
              </div>
              <div className="flex justify-between text-[var(--ink2)]">
                <span>Packaging Charge</span>
                <span className="font-mono">{formatINR(order.packagingCharge)}</span>
              </div>
              <div className="flex justify-between text-[var(--ink2)]">
                <span>Transportation Charge</span>
                <span className="font-mono">{formatINR(order.transportCharge)}</span>
              </div>
              <div className="flex justify-between text-[var(--ink2)]">
                <span>Other Charges</span>
                <span className="font-mono">{formatINR(order.otherCharges)}</span>
              </div>
              <div className="flex justify-between border-t border-[var(--line)] pt-2 text-[var(--ink2)]">
                <span>Taxable Value</span>
                <span className="font-mono">{formatINR(order.taxableAmount)}</span>
              </div>
              <div className="flex justify-between text-[var(--ink2)]">
                <span>GST (5%)</span>
                <span className="font-mono">{formatINR(order.gstAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-[var(--line)] pt-2 text-base font-bold text-[var(--ink)]">
                <span>Total Invoice Value</span>
                <span className="font-mono">{formatINR(order.totalAmount)}</span>
              </div>
              <div className="mt-2 flex justify-between border-t border-dashed border-[var(--line)] pt-2 text-xs text-[var(--mut)]">
                <span>Est. BOM Cost ({formatINR(estimatedCogs)})</span>
                <span className="font-mono font-semibold text-[var(--pis)]">
                  Gross Profit: {formatINR(itemsSubtotal - estimatedCogs)}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {qrOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 text-center shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[var(--ink)]">
                Driver Box QR Label
              </h3>
              <button
                type="button"
                onClick={() => setQrOpen(false)}
                className="rounded-lg p-1 text-[var(--mut)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mx-auto inline-block rounded-2xl border border-[var(--line)] bg-white p-4">
              <QRCodeSVG
                value={`${window.location.origin}/d/${order.trackingToken}`}
                size={180}
              />
            </div>
            <p className="mt-3 font-mono text-sm font-bold text-[var(--ink)]">{order.orderNo}</p>
            <p className="text-xs text-[var(--mut)]">
              {getPartyDisplayName(party)} · {party?.city ?? '—'}
            </p>
            <p className="mt-2 text-[11px] text-[var(--ink2)]">
              Driver scans this QR on <strong>/d</strong> to auto-dispatch &amp; start Live GPS.
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(
                    `${window.location.origin}/d/${order.trackingToken}`,
                  );
                  showToast('Driver GPS link copied');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] px-3.5 py-2 text-xs font-semibold"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Driver Link
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-xl bg-[var(--pri)] px-4 py-2 text-xs font-bold text-white"
              >
                Print Label
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
