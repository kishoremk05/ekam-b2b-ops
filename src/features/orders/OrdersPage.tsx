import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Truck } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { STAGE_LABELS, useErp } from '../../lib/erpStore';
import { formatINR } from '../../lib/formatters';
import type { OrderStage } from '../../types/erp';

type FilterChip = 'all' | 'open' | 'moq' | 'lucknow' | 'outstation';

const STAGES: OrderStage[] = [0, 1, 2, 3, 4];

const STAGE_BADGE: Record<OrderStage, string> = {
  0: 'bg-[var(--amb-50)] text-[var(--amb)]',
  1: 'bg-[var(--ind-50)] text-[var(--ind)]',
  2: 'bg-[var(--teal-50)] text-[var(--teal)]',
  3: 'bg-[var(--pri-50)] text-[var(--pri)]',
  4: 'bg-[var(--pis-50)] text-[var(--pis)]',
};

export function OrdersPage() {
  const { can } = useAuth();
  const { visibleOrders, getParty, getPartyDisplayName, getProduct } = useErp();

  const [stageFilter, setStageFilter] = useState<'all' | OrderStage>('all');
  const [filter, setFilter] = useState<FilterChip>('all');
  const [query, setQuery] = useState('');

  const showPricing = can('pricing') !== 'none';
  const canCreate = can('orders') === 'full' || can('orders') === 'city';

  const stageCounts = useMemo(() => {
    const counts: Record<OrderStage, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 };
    for (const o of visibleOrders) {
      counts[o.stage] = (counts[o.stage] ?? 0) + 1;
    }
    return counts;
  }, [visibleOrders]);

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visibleOrders.filter((order) => {
      if (stageFilter !== 'all' && order.stage !== stageFilter) return false;
      const party = getParty(order.partyId);
      if (filter === 'open' && order.stage === 4) return false;
      if (filter === 'moq' && !order.moqFlag) return false;
      if (filter === 'lucknow' && party?.city !== 'Lucknow') return false;
      if (filter === 'outstation' && (!party || party.city === 'Lucknow')) return false;

      if (!q) return true;
      const partyLabel = getPartyDisplayName(party).toLowerCase();
      return (
        order.orderNo.toLowerCase().includes(q) ||
        partyLabel.includes(q) ||
        (party?.city.toLowerCase().includes(q) ?? false)
      );
    });
  }, [visibleOrders, stageFilter, filter, query, getParty, getPartyDisplayName]);

  const chips: { key: FilterChip; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'open', label: 'Open' },
    { key: 'moq', label: 'Below MOQ' },
    { key: 'lucknow', label: 'Lucknow' },
    { key: 'outstation', label: 'Outstation' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--ink)]">Orders</h1>
          <p className="text-sm text-[var(--mut)]">
            Filter and track orders across Received, Confirmed, Packed, Dispatched, and Delivered.
          </p>
        </div>

        {canCreate && (
          <Link
            to="/neworder"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--pri)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[var(--pri-d)]"
          >
            <Plus className="h-4 w-4" />
            New order
          </Link>
        )}
      </div>

      {/* Stage Filter Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setStageFilter('all')}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
            stageFilter === 'all'
              ? 'border-[var(--pri)] bg-[var(--pri)] text-white'
              : 'border-[var(--line)] bg-[var(--card)] text-[var(--ink2)] hover:border-[var(--line2)]'
          }`}
        >
          <span>All Stages</span>
          <span
            className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
              stageFilter === 'all' ? 'bg-white/20 text-white' : 'bg-[var(--bg2)] text-[var(--mut)]'
            }`}
          >
            {visibleOrders.length}
          </span>
        </button>

        {STAGES.map((st) => {
          const active = stageFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStageFilter(st)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                active
                  ? 'border-[var(--pri)] bg-[var(--pri-50)] text-[var(--pri-d)]'
                  : 'border-[var(--line)] bg-[var(--card)] text-[var(--ink2)] hover:border-[var(--line2)]'
              }`}
            >
              <span>{STAGE_LABELS[st]}</span>
              <span className="rounded-full bg-[var(--bg2)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--mut)]">
                {stageCounts[st]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Secondary Filters & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {chips.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setFilter(c.key)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                filter === c.key
                  ? 'border-[var(--pri)] bg-[var(--pri-50)] text-[var(--pri)]'
                  : 'border-[var(--line)] bg-[var(--card)] text-[var(--ink2)] hover:border-[var(--line2)]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mut)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order # or party..."
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--card)] py-2 pl-9 pr-3 text-sm text-[var(--ink)] focus:border-[var(--pri)] focus:outline-none"
          />
        </div>
      </div>

      {/* Orders List Table */}
      <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--card)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--bg2)] text-xs font-semibold uppercase tracking-wider text-[var(--mut)]">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Party</th>
              <th className="px-4 py-3">Stage</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Needed By</th>
              {showPricing && <th className="px-4 py-3 text-right">Total</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {filteredOrders.length === 0 && (
              <tr>
                <td
                  colSpan={showPricing ? 6 : 5}
                  className="px-4 py-8 text-center text-xs text-[var(--mut)]"
                >
                  No orders found for the selected stage or filter.
                </td>
              </tr>
            )}
            {filteredOrders.map((order) => {
              const party = getParty(order.partyId);
              return (
                <tr key={order.id} className="hover:bg-[var(--bg)]">
                  <td className="px-4 py-3">
                    <Link
                      to={`/order/${order.id}`}
                      className="font-mono font-bold text-[var(--pri)] hover:underline"
                    >
                      {order.orderNo}
                    </Link>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--mut)]">
                      <span>{order.via}</span>
                      {order.moqFlag && (
                        <span className="rounded-full bg-[var(--amb-50)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--amb)]">
                          Below MOQ
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[var(--ink)]">{getPartyDisplayName(party)}</p>
                    <p className="text-xs text-[var(--mut)]">{party?.city ?? '—'}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${STAGE_BADGE[order.stage]}`}
                    >
                      {order.stage === 3 && <Truck className="h-3 w-3" />}
                      {STAGE_LABELS[order.stage]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--ink2)]">
                    {order.items.slice(0, 2).map((item) => {
                      const prod = getProduct(item.productId);
                      return (
                        <p key={item.productId} className="truncate">
                          {item.qty} {prod?.unit} × {prod?.name ?? item.productId}
                        </p>
                      );
                    })}
                    {order.items.length > 2 && (
                      <p className="text-[11px] text-[var(--mut)]">
                        +{order.items.length - 2} more SKUs
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[var(--ink2)]">
                    {order.neededBy}
                  </td>
                  {showPricing && (
                    <td className="px-4 py-3 text-right font-mono font-bold text-[var(--ink)]">
                      {formatINR(order.totalAmount)}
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
