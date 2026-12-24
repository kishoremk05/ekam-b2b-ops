import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Columns3,
  List,
  Plus,
  Search,
  Truck,
} from 'lucide-react';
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

  const [view, setView] = useState<'kanban' | 'list'>('kanban');
  const [filter, setFilter] = useState<FilterChip>('all');
  const [query, setQuery] = useState('');

  const showPricing = can('pricing') !== 'none';
  const canCreate = can('orders') === 'full' || can('orders') === 'city';

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visibleOrders.filter((order) => {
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
  }, [visibleOrders, filter, query, getParty, getPartyDisplayName]);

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
          <h1 className="font-display text-2xl font-bold text-[var(--ink)]">Orders Board</h1>
          <p className="text-sm text-[var(--mut)]">
            Track live production, packing, and outstation dispatch across all 5 stages.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-[var(--line)] bg-[var(--card)] p-1">
            <button
              type="button"
              onClick={() => setView('kanban')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                view === 'kanban'
                  ? 'bg-[var(--pri)] text-white'
                  : 'text-[var(--mut)] hover:text-[var(--ink)]'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" />
              Kanban
            </button>
            <button
              type="button"
              onClick={() => setView('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                view === 'list'
                  ? 'bg-[var(--pri)] text-white'
                  : 'text-[var(--mut)] hover:text-[var(--ink)]'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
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
      </div>

      {/* Filters & Search */}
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

      {/* Kanban View */}
      {view === 'kanban' ? (
        <div className="grid gap-4 lg:grid-cols-5">
          {STAGES.map((stage) => {
            const stageOrders = filteredOrders.filter((o) => o.stage === stage);
            return (
              <div
                key={stage}
                className="flex flex-col rounded-2xl border border-[var(--line)] bg-[var(--bg2)]/65 p-3"
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${STAGE_BADGE[stage]}`}
                  >
                    {STAGE_LABELS[stage]}
                  </span>
                  <span className="font-mono text-xs font-semibold text-[var(--mut)]">
                    {stageOrders.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {stageOrders.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[var(--line)] p-4 text-center text-xs text-[var(--mut)]">
                      No orders
                    </div>
                  ) : (
                    stageOrders.map((order) => {
                      const party = getParty(order.partyId);
                      return (
                        <Link
                          key={order.id}
                          to={`/order/${order.id}`}
                          className="block rounded-xl border border-[var(--line)] bg-[var(--card)] p-3 transition hover:border-[var(--pri)] hover:shadow-sm"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-bold text-[var(--pri)]">
                              {order.orderNo}
                            </span>
                            {order.moqFlag && (
                              <span
                                title="Below MOQ"
                                className="inline-flex items-center gap-0.5 rounded-full bg-[var(--amb-50)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--amb)]"
                              >
                                <AlertTriangle className="h-3 w-3" />
                                MOQ
                              </span>
                            )}
                          </div>
                          <p className="mt-1 font-semibold text-sm text-[var(--ink)]">
                            {getPartyDisplayName(party)}
                          </p>
                          <p className="text-xs text-[var(--mut)]">
                            {party?.city ?? '—'} · {order.via}
                          </p>
                          <div className="mt-2 space-y-0.5 text-xs text-[var(--ink2)]">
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
                          </div>
                          <div className="mt-2.5 flex items-center justify-between border-t border-[var(--line)] pt-2 text-xs">
                            <span className="text-[var(--mut)]">Need {order.neededBy}</span>
                            {showPricing && (
                              <span className="font-mono font-bold text-[var(--ink)]">
                                {formatINR(order.totalAmount)}
                              </span>
                            )}
                          </div>
                        </Link>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List View */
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
                      <p className="font-semibold text-[var(--ink)]">
                        {getPartyDisplayName(party)}
                      </p>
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
                      {order.items.length} SKUs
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
      )}
    </div>
  );
}
