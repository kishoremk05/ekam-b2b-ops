import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  Lock,
  MessageCircle,
  Radar,
  ShoppingCart,
  Truck,
} from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useErp } from '../../lib/erpStore';
import { formatINR } from '../../lib/formatters';
import { ROLES_META } from '../../lib/permissions';

export const TodayPage: React.FC = () => {
  const { user, role, can } = useAuth();
  const {
    products,
    visibleOrders,
    visibleParties,
    visibleDrafts,
    visibleComplaints,
    getParty,
    getPartyDisplayName,
    getPartyRadarStatus,
  } = useErp();

  const openOrders = visibleOrders.filter((o) => o.stage < 4);
  const openOrdersValue = openOrders.reduce((s, o) => s + o.totalAmount, 0);
  const unconfirmedCount = openOrders.filter((o) => o.stage === 0).length;
  const readyToDispatchCount = openOrders.filter((o) => o.stage === 1 || o.stage === 2).length;
  const moqOrders = openOrders.filter((o) => o.moqFlag);
  const pendingDrafts = visibleDrafts.filter((d) => d.status === 'pending');
  const openComplaints = visibleComplaints.filter((c) => c.status !== 'resolved');

  const lowStockSkus = products.filter((p) => p.readyStock < p.minReadyStock);
  const quietParties = visibleParties.filter((p) => {
    const st = getPartyRadarStatus(p.id).status;
    return st === 'late' || st === 'risk';
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold leading-tight">
            Good morning, {user.name}
          </h1>
          <p className="mt-1 text-[var(--ink2)]">
            Viewing as <b>{ROLES_META[role].name}</b>
            {user.allowedCities ? ` · Filtered to: ${user.allowedCities.join(', ')}` : ' · All cities'}
          </p>
        </div>
        {can('orders') === 'full' && (
          <Link
            to="/neworder"
            className="inline-flex h-9 items-center gap-1.5 rounded-[9px] bg-[var(--pri)] px-4 text-[13px] font-semibold text-white hover:bg-[var(--pri-d)]"
          >
            + New order
          </Link>
        )}
      </div>

      {/* Role restriction notice */}
      {role !== 'owner' && (
        <div className="flex items-center gap-2.5 rounded-[12px] border border-[var(--line2)] bg-[var(--card)] px-4 py-3 text-[13px] text-[var(--ink2)]">
          <Lock className="h-4 w-4 text-[var(--pri)]" />
          <span>
            {ROLES_META[role].desc}
            {can('party_phones') === 'none' && ' Customer phone numbers are masked.'}
          </span>
        </div>
      )}

      {/* Live Summary Banner */}
      <div className="rounded-[14px] border border-[var(--line)] border-l-4 border-l-[var(--pri)] bg-[var(--card)] p-4 shadow-sm">
        <div className="font-display text-[18px] font-medium leading-snug">
          <b className="text-[var(--pri-d)]">{openOrders.length} orders open</b>
          {can('pricing') !== 'none' ? ` worth ${formatINR(openOrdersValue)}` : ''}.{' '}
          {pendingDrafts.length} WhatsApp AI draft{pendingDrafts.length === 1 ? '' : 's'} waiting
          for review, {moqOrders.length} below-MOQ order{moqOrders.length === 1 ? '' : 's'}, and{' '}
          {quietParties.length} quiet part{quietParties.length === 1 ? 'y' : 'ies'}.
        </div>
      </div>

      {/* Live KPI Tiles */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link
          to="/orders"
          className="rounded-[14px] border border-[var(--line)] bg-[var(--card)] p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[var(--line2)]"
        >
          <div className="flex items-center gap-2 text-[12px] text-[var(--mut)]">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--pri-50)] text-[var(--pri-d)]">
              <ShoppingCart className="h-3.5 w-3.5" />
            </span>
            Open orders
          </div>
          <div className="mt-2 font-display text-[26px] font-semibold">{openOrders.length}</div>
          <div className="mt-1 text-[12px] text-[var(--ink2)]">
            {can('pricing') !== 'none' ? `${formatINR(openOrdersValue)} · ` : ''}
            {unconfirmedCount} not confirmed
          </div>
        </Link>

        <Link
          to="/dispatch"
          className="rounded-[14px] border border-[var(--line)] bg-[var(--card)] p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[var(--line2)]"
        >
          <div className="flex items-center gap-2 text-[12px] text-[var(--mut)]">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--teal-50)] text-[var(--teal)]">
              <Truck className="h-3.5 w-3.5" />
            </span>
            Ready to pack / ship
          </div>
          <div className="mt-2 font-display text-[26px] font-semibold">{readyToDispatchCount}</div>
          <div className="mt-1 text-[12px] text-[var(--ink2)]">
            Confirmed &amp; packed queue
          </div>
        </Link>

        <Link
          to="/production"
          className="rounded-[14px] border border-[var(--line)] bg-[var(--card)] p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[var(--line2)]"
        >
          <div className="flex items-center gap-2 text-[12px] text-[var(--mut)]">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--rose-50)] text-[var(--rose)]">
              <Flame className="h-3.5 w-3.5" />
            </span>
            Below minimum stock
          </div>
          <div className="mt-2 font-display text-[26px] font-semibold">
            {lowStockSkus.length} of {products.length}
          </div>
          <div className="mt-1 truncate text-[12px] text-[var(--ink2)]">
            {lowStockSkus.length > 0
              ? lowStockSkus.map((p) => p.code).join(', ')
              : 'All SKUs above minimum'}
          </div>
        </Link>

        <Link
          to="/radar"
          className="rounded-[14px] border border-[var(--line)] bg-[var(--card)] p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[var(--line2)]"
        >
          <div className="flex items-center gap-2 text-[12px] text-[var(--mut)]">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--ind-50)] text-[var(--ind)]">
              <Radar className="h-3.5 w-3.5" />
            </span>
            Late or gone quiet
          </div>
          <div className="mt-2 font-display text-[26px] font-semibold">{quietParties.length}</div>
          <div className="mt-1 text-[12px] text-[var(--ink2)]">
            {openComplaints.length} open complaint{openComplaints.length === 1 ? '' : 's'}
          </div>
        </Link>
      </div>

      {/* Live Action Queue */}
      <div className="rounded-[14px] border border-[var(--line)] bg-[var(--card)] shadow-sm">
        <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3.5">
          <h3 className="text-[15px] font-semibold">Needs attention</h3>
          <span className="text-[12px] text-[var(--mut)]">Live action queue</span>
        </div>
        <div>
          {pendingDrafts.map((draft) => {
            const party = getParty(draft.partyId);
            return (
              <div
                key={draft.id}
                className="flex items-center gap-3 border-b border-[var(--line)] px-4 py-3"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--ind-50)] text-[var(--ind)]">
                  <MessageCircle className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold">
                    WhatsApp AI Draft from {getPartyDisplayName(party)}
                  </div>
                  <div className="text-[12px] text-[var(--mut)]">
                    {draft.items.length} SKU(s) parsed · {Math.round(draft.confidence * 100)}%
                    confidence
                  </div>
                </div>
                <Link
                  to="/wa"
                  className="rounded-[8px] bg-[var(--pri)] px-3 py-1.5 text-[12px] font-semibold text-white"
                >
                  Review
                </Link>
              </div>
            );
          })}

          {moqOrders.map((ord) => (
            <div
              key={ord.id}
              className="flex items-center gap-3 border-b border-[var(--line)] px-4 py-3 last:border-b-0"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--rose-50)] text-[var(--rose)]">
                <AlertTriangle className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold">
                  MOQ Alert: Order {ord.orderNo} is below Minimum Order Quantity
                </div>
                <div className="text-[12px] text-[var(--mut)]">
                  {getPartyDisplayName(getParty(ord.partyId))} · Needs review
                </div>
              </div>
              <Link
                to={`/order/${ord.id}`}
                className="rounded-[8px] border border-[var(--line2)] px-3 py-1.5 text-[12px] font-semibold hover:bg-[var(--bg2)]"
              >
                Open
              </Link>
            </div>
          ))}

          {pendingDrafts.length === 0 && moqOrders.length === 0 && (
            <div className="flex items-center gap-2.5 px-4 py-5 text-[13px] text-[var(--mut)]">
              <CheckCircle2 className="h-4 w-4 text-[var(--pis)]" />
              <span>All caught up — no pending WhatsApp AI drafts or below-MOQ alerts.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
