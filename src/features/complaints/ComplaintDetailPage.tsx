import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Clock } from 'lucide-react';
import { useErp } from '../../lib/erpStore';
import type { Complaint } from '../../types/erp';

export function ComplaintDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { visibleComplaints, orders, getParty, getPartyDisplayName, updateComplaintStatus } =
    useErp();

  const complaint = visibleComplaints.find((c) => c.id === id);
  const [note, setNote] = useState(complaint?.resolutionNote ?? '');

  if (!complaint) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 text-center">
        <AlertCircle className="mx-auto mb-3 h-10 w-10 text-[var(--mut)]" />
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">Complaint not found</h2>
        <Link
          to="/complaints"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[var(--pri)] px-4 py-2 text-sm font-semibold text-white"
        >
          Back to Complaints
        </Link>
      </div>
    );
  }

  const party = getParty(complaint.partyId);
  const order = orders.find((o) => o.id === complaint.orderId);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <Link
          to="/complaints"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--mut)] hover:text-[var(--ink)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Complaints
        </Link>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-display text-2xl font-bold text-[var(--ink)]">
            {complaint.complaintNo} · {complaint.category}
          </h1>
          {complaint.status === 'resolved' ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--pis-50)] px-3 py-1 text-xs font-bold text-[var(--pis)]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Resolved
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--rose-50)] px-3 py-1 text-xs font-bold text-[var(--rose)]">
              <Clock className="h-3.5 w-3.5" />
              SLA {complaint.slaRemainingMins}m left
            </span>
          )}
        </div>
        <p className="text-sm text-[var(--mut)]">
          {getPartyDisplayName(party)} · Assigned to {complaint.assignedTo}
        </p>
      </div>

      <div className="grid gap-3 text-xs sm:grid-cols-3">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
          <p className="text-[var(--mut)]">Linked Order</p>
          <p className="mt-1 font-mono text-sm font-bold text-[var(--pri)]">
            {order ? (
              <Link to={`/order/${order.id}`} className="hover:underline">
                {order.orderNo}
              </Link>
            ) : (
              '—'
            )}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
          <p className="text-[var(--mut)]">Batch Lot</p>
          <p className="mt-1 font-mono text-sm font-bold text-[var(--ink)]">
            {complaint.lotCode ?? '—'}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
          <p className="text-[var(--mut)]">Transport Route</p>
          <p className="mt-1 text-sm font-semibold text-[var(--ink)]">
            {complaint.routeInfo ?? '—'}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 space-y-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
            Customer Report
          </p>
          <p className="mt-1 text-sm text-[var(--ink)]">{complaint.description}</p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[var(--ink2)]">
            Resolution / Credit Note Details
          </label>
          <textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Root cause, cold-chain check, or replacement/credit note issued..."
            className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(['open', 'investigating', 'resolved'] as Complaint['status'][]).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => updateComplaintStatus(complaint.id, st, note.trim() || undefined)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold capitalize transition ${
                complaint.status === st
                  ? 'bg-[var(--pri)] text-white'
                  : 'border border-[var(--line)] bg-[var(--bg)] text-[var(--ink2)] hover:border-[var(--pri)]'
              }`}
            >
              Mark {st}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
