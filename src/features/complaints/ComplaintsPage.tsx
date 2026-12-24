import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock, Lock } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useErp } from '../../lib/erpStore';
import type { Complaint } from '../../types/erp';

type StatusTab = 'all' | Complaint['status'];

export function ComplaintsPage() {
  const { can } = useAuth();
  const { visibleComplaints, orders, getParty, getPartyDisplayName } = useErp();

  const [tab, setTab] = useState<StatusTab>('all');

  const canView = can('orders') !== 'none' || can('dispatch') !== 'none';

  const filtered = useMemo(() => {
    if (tab === 'all') return visibleComplaints;
    return visibleComplaints.filter((c) => c.status === tab);
  }, [visibleComplaints, tab]);

  if (!canView) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 text-center">
        <Lock className="mx-auto mb-3 h-10 w-10 text-[var(--mut)]" />
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">
          Complaints restricted
        </h2>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--ink)]">
          Complaints &amp; 2-Hour SLA
        </h1>
        <p className="text-sm text-[var(--mut)]">
          Auto-detected from WhatsApp and the customer tracker, linked to Order, Batch Lot, and
          Transport Route.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(['all', 'open', 'investigating', 'resolved'] as StatusTab[]).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setTab(st)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize transition ${
              tab === st
                ? 'border-[var(--pri)] bg-[var(--pri-50)] text-[var(--pri)]'
                : 'border-[var(--line)] bg-[var(--card)] text-[var(--ink2)]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.map((cmp) => {
          const party = getParty(cmp.partyId);
          const order = orders.find((o) => o.id === cmp.orderId);
          return (
            <Link
              key={cmp.id}
              to={`/complaint/${cmp.id}`}
              className="block rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 transition hover:border-[var(--pri)] hover:shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[var(--pri)]">
                      {cmp.complaintNo}
                    </span>
                    <span className="font-bold text-sm text-[var(--ink)]">
                      {getPartyDisplayName(party)}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        cmp.severity === 'high'
                          ? 'bg-[var(--rose-50)] text-[var(--rose)]'
                          : 'bg-[var(--amb-50)] text-[var(--amb)]'
                      }`}
                    >
                      {cmp.severity}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[var(--ink2)]">{cmp.category}</p>
                  <p className="mt-0.5 text-xs text-[var(--mut)]">{cmp.description}</p>
                </div>

                <div className="text-right">
                  {cmp.status === 'resolved' ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--pis-50)] px-2.5 py-0.5 text-xs font-bold text-[var(--pis)]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Resolved
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--rose-50)] px-2.5 py-0.5 text-xs font-bold text-[var(--rose)]">
                      <Clock className="h-3.5 w-3.5" />
                      SLA {cmp.slaRemainingMins}m left
                    </span>
                  )}
                  <p className="mt-1 text-[11px] text-[var(--mut)]">
                    Assigned: {cmp.assignedTo}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-3 border-t border-[var(--line)] pt-2.5 text-[11px] text-[var(--mut)]">
                {order && <span>Order: {order.orderNo}</span>}
                {cmp.lotCode && <span>Lot: {cmp.lotCode}</span>}
                {cmp.routeInfo && <span>Route: {cmp.routeInfo}</span>}
                <span className="ml-auto">{cmp.createdAt}</span>
              </div>
            </Link>
          );
        })}

        {filtered.length === 0 && (
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 text-center text-sm text-[var(--mut)]">
            <AlertCircle className="mx-auto mb-2 h-8 w-8 text-[var(--mut)]" />
            No complaints in this view.
          </div>
        )}
      </div>
    </div>
  );
}
