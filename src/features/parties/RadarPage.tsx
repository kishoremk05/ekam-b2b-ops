import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, MessageSquare, Plus, Radar } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useErp } from '../../lib/erpStore';

type RadarFilter = 'all' | 'risk' | 'late' | 'due' | 'on_track';

const STATUS_BADGE: Record<'on_track' | 'due' | 'late' | 'risk', { label: string; cls: string }> = {
  on_track: { label: 'On Track', cls: 'bg-[var(--pis-50)] text-[var(--pis)]' },
  due: { label: 'Due Today', cls: 'bg-[var(--teal-50)] text-[var(--teal)]' },
  late: { label: 'Late', cls: 'bg-[var(--amb-50)] text-[var(--amb)]' },
  risk: { label: 'At Risk', cls: 'bg-[var(--rose-50)] text-[var(--rose)]' },
};

export function RadarPage() {
  const { can } = useAuth();
  const { visibleParties, getPartyDisplayName, getPartyRadarStatus, sendReorderReminder } =
    useErp();

  const [filter, setFilter] = useState<RadarFilter>('all');

  const canView = can('orders') === 'full' || can('orders') === 'city';

  const rows = useMemo(() => {
    return visibleParties
      .map((party) => ({
        party,
        radar: getPartyRadarStatus(party.id),
      }))
      .filter((r) => (filter === 'all' ? true : r.radar.status === filter));
  }, [visibleParties, filter, getPartyRadarStatus]);

  if (!canView) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 text-center">
        <Lock className="mx-auto mb-3 h-10 w-10 text-[var(--mut)]" />
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">
          Reorder Radar restricted
        </h2>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--ink)]">Reorder Radar</h1>
        <p className="text-sm text-[var(--mut)]">
          Monitors each customer&apos;s ordering rhythm and flags quiet accounts for one-click
          WhatsApp nudges.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { key: 'all', label: 'All Parties' },
            { key: 'risk', label: 'At Risk' },
            { key: 'late', label: 'Late' },
            { key: 'due', label: 'Due Today' },
            { key: 'on_track', label: 'On Track' },
          ] as { key: RadarFilter; label: string }[]
        ).map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
              filter === f.key
                ? 'border-[var(--pri)] bg-[var(--pri-50)] text-[var(--pri)]'
                : 'border-[var(--line)] bg-[var(--card)] text-[var(--ink2)]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--card)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--bg2)] text-xs font-semibold uppercase tracking-wider text-[var(--mut)]">
            <tr>
              <th className="px-4 py-3">Party</th>
              <th className="px-4 py-3">Usual Cadence</th>
              <th className="px-4 py-3">Days Since Last</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {rows.map(({ party, radar }) => {
              const badge = STATUS_BADGE[radar.status];
              return (
                <tr key={party.id}>
                  <td className="px-4 py-3">
                    <Link
                      to={`/party/${party.id}`}
                      className="font-semibold text-[var(--ink)] hover:text-[var(--pri)]"
                    >
                      {getPartyDisplayName(party)}
                    </Link>
                    <p className="text-xs text-[var(--mut)]">
                      {party.city} · {party.businessType}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[var(--ink2)]">
                    Every {radar.cadenceDays}d
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-bold text-[var(--ink)]">
                    {radar.daysSinceLast}d ago
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${badge.cls}`}
                    >
                      <Radar className="h-3 w-3" />
                      {badge.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => sendReorderReminder(party.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--pis)]"
                      >
                        <MessageSquare className="h-3.5 w-3.5 text-[var(--pis)]" />
                        Nudge
                      </button>
                      <Link
                        to={`/neworder?party=${party.id}`}
                        className="inline-flex items-center gap-1 rounded-xl bg-[var(--pri)] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Order
                      </Link>
                    </div>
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
