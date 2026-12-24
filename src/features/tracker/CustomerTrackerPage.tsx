import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Package,
  RefreshCw,
  Snowflake,
  Truck,
  X,
} from 'lucide-react';
import { STAGE_LABELS, useErp } from '../../lib/erpStore';
import { supabase } from '../../lib/supabase';
import type { Order, OrderStage } from '../../types/erp';

const STAGES: OrderStage[] = [0, 1, 2, 3, 4];

export function CustomerTrackerPage() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { getOrderByToken, getParty, getProduct, showToast } = useErp();

  const localOrder = token ? getOrderByToken(token) : undefined;
  const [remoteOrder, setRemoteOrder] = useState<Order | undefined>(undefined);
  const [remotePartyName, setRemotePartyName] = useState<string | undefined>(undefined);
  const [remoteCity, setRemoteCity] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token || localOrder || !supabase) return;
    setLoading(true);
    supabase
      .rpc('get_order_by_tracking_token', { p_token: token })
      .then(({ data }) => {
        if (data && typeof data === 'object' && 'order_no' in data) {
          const d = data as Record<string, unknown>;
          setRemotePartyName(String(d.party_name ?? 'Valued Partner'));
          setRemoteCity(String(d.party_city ?? '—'));
          setRemoteOrder({
            id: String(d.id ?? ''),
            orderNo: String(d.order_no),
            partyId: '',
            stage: Number(d.stage ?? 0) as OrderStage,
            via: 'WhatsApp',
            trackingToken: token,
            moqFlag: false,
            neededBy: String(d.needed_by ?? '—'),
            items: Array.isArray(d.items)
              ? d.items.map((it: Record<string, unknown>) => ({
                  productId: String(it.product_name ?? it.product_id ?? ''),
                  qty: Number(it.qty ?? 0),
                  unitRate: 0,
                  belowMoq: false,
                  isCustomRate: false,
                }))
              : [],
            packagingCharge: 0,
            transportCharge: 0,
            otherCharges: 0,
            taxableAmount: 0,
            gstAmount: 0,
            totalAmount: 0,
            createdAt: '',
            events: [],
          });
        }
        setLoading(false);
      });
  }, [token, localOrder]);

  const order = localOrder ?? remoteOrder;
  const party = order?.partyId ? getParty(order.partyId) : undefined;

  const [reportOpen, setReportOpen] = useState(false);
  const [issueType, setIssueType] = useState('Temperature / Thawing');
  const [issueNote, setIssueNote] = useState('');
  const [reported, setReported] = useState(false);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] text-xs font-semibold text-[var(--mut)]">
        Loading order status...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-[var(--bg)] px-4 py-12 text-[var(--ink)]">
        <div className="mx-auto max-w-md rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 text-center shadow-sm">
          <Package className="mx-auto mb-3 h-10 w-10 text-[var(--mut)]" />
          <h1 className="font-display text-xl font-bold">Tracking link not found</h1>
          <p className="mt-2 text-sm text-[var(--mut)]">
            Please verify the tracking link shared on WhatsApp or contact the Ekam dispatch desk.
          </p>
          <Link
            to="/today"
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-[var(--pri)] px-4 py-2 text-sm font-semibold text-white"
          >
            Go to Ekam Portal
          </Link>
        </div>
      </div>
    );
  }

  function handleReportSubmit(e: React.FormEvent) {
    e.preventDefault();
    setReported(true);
    setReportOpen(false);
    showToast('Issue logged for the dispatch & quality team.');
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] px-4 py-8 text-[var(--ink)]">
      <div className="mx-auto max-w-2xl space-y-5">
        {/* Brand Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] px-5 py-4 shadow-sm">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--pri)]">
              Ekam Live Order Tracker
            </p>
            <h1 className="mt-0.5 font-display text-xl font-bold text-[var(--ink)]">
              {order.orderNo} · {party?.name ?? remotePartyName ?? 'Valued Partner'}
            </h1>
            <p className="text-xs text-[var(--mut)]">
              {party?.city ?? remoteCity ?? '—'} · Needed by{' '}
              <span className="font-mono font-semibold text-[var(--ink2)]">{order.neededBy}</span>
            </p>
          </div>
          <span className="rounded-full bg-[var(--pri-50)] px-3 py-1 text-xs font-bold text-[var(--pri)]">
            {STAGE_LABELS[order.stage]}
          </span>
        </header>

        {/* Live 5-Stage Progress */}
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 shadow-sm">
          <h2 className="font-display text-sm font-bold text-[var(--ink)]">Live Status</h2>
          <div className="mt-4 grid grid-cols-5 gap-2">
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
                    className={`mt-1.5 text-[11px] font-semibold ${
                      current || done ? 'text-[var(--ink)]' : 'text-[var(--mut)]'
                    }`}
                  >
                    {STAGE_LABELS[st]}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Cold-Chain Storage Notice */}
        <section className="flex items-start gap-3 rounded-2xl border border-[var(--teal)]/30 bg-[var(--teal-50)] p-4 text-xs text-[var(--ink2)]">
          <Snowflake className="mt-0.5 h-5 w-5 shrink-0 text-[var(--teal)]" />
          <div>
            <p className="font-bold text-[var(--teal)]">Frozen Storage &amp; Handling</p>
            <p className="mt-0.5">
              Transfer trays to <span className="font-mono font-semibold">-18°C</span> deep freezer
              immediately upon delivery. Thaw only the trays needed for same-day service.
            </p>
          </div>
        </section>

        {/* Dispatch Info */}
        {order.dispatch && (
          <section className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 shadow-sm">
            <h2 className="flex items-center gap-2 font-display text-sm font-bold text-[var(--ink)]">
              <Truck className="h-4 w-4 text-[var(--pri)]" />
              Dispatch Details
            </h2>
            <div className="mt-3 grid gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-xl bg-[var(--bg2)] p-3">
                <p className="text-[var(--mut)]">Mode &amp; Carrier</p>
                <p className="mt-0.5 font-semibold text-[var(--ink)]">
                  {order.dispatch.mode} · {order.dispatch.operatorName}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--bg2)] p-3">
                <p className="text-[var(--mut)]">Vehicle / LR Receipt</p>
                <p className="mt-0.5 font-mono font-semibold text-[var(--ink)]">
                  {order.dispatch.vehicleNo}
                  {order.dispatch.lrReceiptNo ? ` · ${order.dispatch.lrReceiptNo}` : ''}
                </p>
              </div>
              {(order.dispatch.boxesCount || order.dispatch.gelPacksCount) && (
                <div className="rounded-xl bg-[var(--bg2)] p-3">
                  <p className="text-[var(--mut)]">Cold Packaging</p>
                  <p className="mt-0.5 font-semibold text-[var(--ink)]">
                    {order.dispatch.boxesCount ?? 0} thermocol boxes ·{' '}
                    {order.dispatch.gelPacksCount ?? 0} gel packs
                  </p>
                </div>
              )}
              {order.dispatch.etaText && (
                <div className="rounded-xl bg-[var(--bg2)] p-3">
                  <p className="text-[var(--mut)]">Estimated Arrival</p>
                  <p className="mt-0.5 font-semibold text-[var(--ink)]">
                    {order.dispatch.etaText}
                  </p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Items */}
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 shadow-sm">
          <h2 className="font-display text-sm font-bold text-[var(--ink)]">
            Packed Items ({order.items.length} SKUs)
          </h2>
          <div className="mt-3 divide-y divide-[var(--line)]">
            {order.items.map((item) => {
              const prod = getProduct(item.productId);
              return (
                <div key={item.productId} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="font-semibold text-[var(--ink)]">
                      {prod?.name ?? item.productId}
                    </p>
                    <p className="text-xs text-[var(--mut)]">{prod?.packSize}</p>
                  </div>
                  <span className="font-mono font-bold text-[var(--ink)]">
                    {item.qty} {prod?.unit}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {reported && (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--pis)]/40 bg-[var(--pis-50)] p-3.5 text-xs font-semibold text-[var(--pis)]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Your issue report has been received. Our dispatch lead will call shortly.
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setReportOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--card)] px-4 py-2.5 text-xs font-semibold text-[var(--rose)] hover:border-[var(--rose)]"
          >
            <AlertCircle className="h-4 w-4" />
            Report a problem
          </button>

          <button
            type="button"
            onClick={() => {
              showToast('Opening reorder form with this party...');
              navigate(`/neworder?party=${order.partyId}`);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--pri)] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[var(--pri-d)]"
          >
            <RefreshCw className="h-4 w-4" />
            Order again
          </button>
        </div>
      </div>

      {/* Report Problem Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleReportSubmit}
            className="w-full max-w-md space-y-4 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[var(--ink)]">
                Report a Delivery / Quality Issue
              </h3>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="rounded-lg p-1 text-[var(--mut)] hover:bg-[var(--bg2)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ink2)]">Issue Type</label>
              <select
                value={issueType}
                onChange={(e) => setIssueType(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              >
                <option>Temperature / Thawing</option>
                <option>Short Quantity / Missing Tray</option>
                <option>Damaged Packaging</option>
                <option>Delayed Arrival</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ink2)]">Details</label>
              <textarea
                required
                rows={3}
                value={issueNote}
                onChange={(e) => setIssueNote(e.target.value)}
                placeholder="Describe what arrived and how many trays/boxes are affected..."
                className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="rounded-xl border border-[var(--line)] px-4 py-2 text-xs font-semibold text-[var(--ink2)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[var(--rose)] px-4 py-2 text-xs font-semibold text-white"
              >
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
