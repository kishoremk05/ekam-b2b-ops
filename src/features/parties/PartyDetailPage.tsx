import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Lock, Plus } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { STAGE_LABELS, useErp } from '../../lib/erpStore';
import { formatINR } from '../../lib/formatters';
import { maskPhone } from '../../lib/permissions';

export const PartyDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { role, can } = useAuth();
  const {
    getParty,
    getPartyDisplayName,
    orders,
    products,
    getEffectiveRate,
    upsertPartyRate,
    applyFlatDiscount,
    showToast,
  } = useErp();

  const [tab, setTab] = useState<'overview' | 'orders' | 'rates'>('overview');
  const [discountPct, setDiscountPct] = useState(5);

  const party = id ? getParty(id) : undefined;
  if (!party) {
    return (
      <div className="rounded-[14px] border border-[var(--line)] bg-[var(--card)] p-8 text-center">
        Party not found. <Link to="/parties" className="text-[var(--pri-d)] underline">Back to parties</Link>
      </div>
    );
  }

  const partyOrders = orders.filter((o) => o.partyId === party.id);
  const canEditRates = can('pricing') === 'full';
  const canViewRates = can('pricing') !== 'none';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1 font-mono-code text-[12px] text-[var(--mut)]">
            <Link to="/parties" className="hover:underline">Parties</Link> / {party.code}
          </div>
          <h1 className="text-[24px] font-semibold leading-tight">{getPartyDisplayName(party)}</h1>
          <p className="mt-1 text-[var(--ink2)]">
            {party.businessType} · {party.city}, {party.area} · Contact: {party.contactName}
          </p>
        </div>
        {can('orders') === 'full' && (
          <button
            onClick={() => navigate(`/neworder?party=${party.id}`)}
            className="inline-flex h-9 items-center gap-1.5 rounded-[9px] bg-[var(--pri)] px-4 text-[13px] font-semibold text-white hover:bg-[var(--pri-d)]"
          >
            <Plus className="h-4 w-4" /> New order for {party.contactName}
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-[var(--line)]">
        {(
          [
            ['overview', 'Overview'],
            ['orders', `Orders (${partyOrders.length})`],
            ['rates', 'Rate Card'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`border-b-2 px-3.5 py-2.5 text-[13px] font-semibold transition ${
              tab === k
                ? 'border-[var(--pri)] text-[var(--pri-d)]'
                : 'border-transparent text-[var(--mut)] hover:text-[var(--ink)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <div>
          {tab === 'overview' && (
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-[14px] border border-[var(--line)] bg-[var(--card)] p-4 shadow-sm">
                <div className="text-[12px] text-[var(--mut)]">Ordering Rhythm</div>
                <div className="mt-1.5 font-display text-[22px] font-semibold">
                  Every {party.usualCadenceDays}d
                </div>
                <div className="mt-1 text-[12px] text-[var(--ink2)]">Customer since {party.since}</div>
              </div>
              <div className="rounded-[14px] border border-[var(--line)] bg-[var(--card)] p-4 shadow-sm">
                <div className="text-[12px] text-[var(--mut)]">Open Orders</div>
                <div className="mt-1.5 font-display text-[22px] font-semibold">
                  {partyOrders.filter((o) => o.stage < 4).length}
                </div>
                <div className="mt-1 text-[12px] text-[var(--ink2)]">
                  {partyOrders.length} total orders
                </div>
              </div>
              <div className="rounded-[14px] border border-[var(--line)] bg-[var(--card)] p-4 shadow-sm">
                <div className="text-[12px] text-[var(--mut)]">Credit Terms</div>
                <div className="mt-1.5 font-display text-[22px] font-semibold">
                  {party.creditDays ? `${party.creditDays} days` : 'Cash'}
                </div>
                <div className="mt-1 text-[12px] text-[var(--ink2)]">{party.dispatchPreference}</div>
              </div>
            </div>
          )}

          {tab === 'orders' && (
            <div className="overflow-hidden rounded-[14px] border border-[var(--line)] bg-[var(--card)] shadow-sm">
              <table className="w-full border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--line)] text-left text-[11.5px] uppercase text-[var(--mut)]">
                    <th className="px-4 py-2.5">Order</th>
                    <th className="px-4 py-2.5">Placed</th>
                    <th className="px-4 py-2.5">Stage</th>
                    {canViewRates && <th className="px-4 py-2.5 text-right">Total</th>}
                  </tr>
                </thead>
                <tbody>
                  {partyOrders.map((o) => (
                    <tr
                      key={o.id}
                      onClick={() => navigate(`/order/${o.id}`)}
                      className="cursor-pointer border-b border-[var(--line)] last:border-b-0 hover:bg-[var(--bg2)]"
                    >
                      <td className="px-4 py-3 font-mono-code font-semibold">{o.orderNo}</td>
                      <td className="px-4 py-3 text-[12.5px]">{o.createdAt}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-[var(--pri-50)] px-2.5 py-0.5 text-[11.5px] font-semibold text-[var(--pri-d)]">
                          {STAGE_LABELS[o.stage]}
                        </span>
                      </td>
                      {canViewRates && (
                        <td className="px-4 py-3 text-right font-semibold">
                          {formatINR(o.totalAmount)}
                        </td>
                      )}
                    </tr>
                  ))}
                  {partyOrders.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-[var(--mut)]">
                        No orders yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'rates' && (
            canViewRates ? (
              <div className="overflow-hidden rounded-[14px] border border-[var(--line)] bg-[var(--card)] shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-4 py-3">
                  <div>
                    <h3 className="text-[15px] font-semibold">Customer-Specific Rate Card</h3>
                    <p className="text-[12px] text-[var(--mut)]">
                      Orders &amp; GST invoices automatically use these rates.
                    </p>
                  </div>
                  {canEditRates && (
                    <div className="flex items-center gap-2">
                      <select
                        value={discountPct}
                        onChange={(e) => setDiscountPct(Number(e.target.value))}
                        className="h-8 rounded-[8px] border border-[var(--line2)] bg-[var(--card)] px-2 text-[12.5px]"
                      >
                        {[3, 5, 8, 10, 12].map((d) => (
                          <option key={d} value={d}>
                            -{d}%
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => applyFlatDiscount(party.id, discountPct)}
                        className="h-8 rounded-[8px] border border-[var(--line2)] bg-[var(--card)] px-3 text-[12.5px] font-semibold hover:bg-[var(--bg2)]"
                      >
                        Apply flat discount
                      </button>
                    </div>
                  )}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-[13px]">
                    <thead>
                      <tr className="border-b border-[var(--line)] text-left text-[11.5px] uppercase text-[var(--mut)]">
                        <th className="px-4 py-2.5">Product</th>
                        <th className="px-4 py-2.5 text-right">Standard</th>
                        <th className="px-4 py-2.5 text-right">Party Rate (₹)</th>
                        <th className="px-4 py-2.5 text-right">Pkg / Unit (₹)</th>
                        <th className="px-4 py-2.5 text-right">Transport / Order (₹)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((pr) => {
                        const eff = getEffectiveRate(party.id, pr.id);
                        return (
                          <tr key={pr.id} className="border-b border-[var(--line)] last:border-b-0">
                            <td className="px-4 py-2.5">
                              <div className="font-semibold">{pr.name}</div>
                              <div className="text-[11.5px] text-[var(--mut)]">
                                MOQ: {pr.moq} {pr.unit}
                              </div>
                            </td>
                            <td className="px-4 py-2.5 text-right text-[var(--mut)]">
                              {formatINR(pr.basePrice)}
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              {canEditRates ? (
                                <input
                                  type="number"
                                  value={eff.rate}
                                  onChange={(e) => {
                                    upsertPartyRate(
                                      party.id,
                                      pr.id,
                                      Number(e.target.value),
                                      eff.pkgPerUnit,
                                      eff.transportDefault
                                    );
                                    showToast(`Rate updated for ${pr.name}`);
                                  }}
                                  className="h-8 w-24 rounded-[7px] border border-[var(--line2)] bg-[var(--card)] px-2 text-right font-semibold"
                                />
                              ) : (
                                <span className="font-semibold">{formatINR(eff.rate)}</span>
                              )}
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              {canEditRates ? (
                                <input
                                  type="number"
                                  value={eff.pkgPerUnit}
                                  onChange={(e) =>
                                    upsertPartyRate(
                                      party.id,
                                      pr.id,
                                      eff.rate,
                                      Number(e.target.value),
                                      eff.transportDefault
                                    )
                                  }
                                  className="h-8 w-20 rounded-[7px] border border-[var(--line2)] bg-[var(--card)] px-2 text-right"
                                />
                              ) : (
                                formatINR(eff.pkgPerUnit)
                              )}
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              {canEditRates ? (
                                <input
                                  type="number"
                                  value={eff.transportDefault}
                                  onChange={(e) =>
                                    upsertPartyRate(
                                      party.id,
                                      pr.id,
                                      eff.rate,
                                      eff.pkgPerUnit,
                                      Number(e.target.value)
                                    )
                                  }
                                  className="h-8 w-24 rounded-[7px] border border-[var(--line2)] bg-[var(--card)] px-2 text-right"
                                />
                              ) : (
                                formatINR(eff.transportDefault)
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="rounded-[14px] border border-[var(--line)] bg-[var(--card)] p-8 text-center">
                <Lock className="mx-auto mb-2 h-6 w-6 text-[var(--rose)]" />
                <div className="font-semibold">Pricing is hidden for your role</div>
              </div>
            )
          )}
        </div>

        {/* Right Details Column */}
        <div className="space-y-4">
          <div className="rounded-[14px] border border-[var(--line)] bg-[var(--card)] p-4 shadow-sm">
            <h3 className="mb-3 text-[15px] font-semibold">Party Details</h3>
            <dl className="grid grid-cols-[110px_1fr] gap-y-2 text-[13px]">
              <dt className="text-[var(--mut)]">Contact</dt>
              <dd className="font-medium">{party.contactName}</dd>
              <dt className="text-[var(--mut)]">Phone</dt>
              <dd className="font-mono-code text-[12px]">{maskPhone(party.phone, role)}</dd>
              <dt className="text-[var(--mut)]">Dispatch</dt>
              <dd>{party.dispatchPreference}</dd>
              <dt className="text-[var(--mut)]">Brought by</dt>
              <dd>{party.broughtByName}</dd>
              <dt className="text-[var(--mut)]">Source</dt>
              <dd>{party.source}</dd>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
};
