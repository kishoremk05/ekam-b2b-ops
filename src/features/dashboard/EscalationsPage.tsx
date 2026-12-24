import { BellRing, CheckCircle2, ShieldAlert } from 'lucide-react';
import { useErp } from '../../lib/erpStore';

export function EscalationsPage() {
  const { escalations, escalationRules, toggleEscalationRule, updateEscalationStatus } = useErp();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--ink)]">
          Follow-ups &amp; Escalation Matrix
        </h1>
        <p className="text-sm text-[var(--mut)]">
          Automated SLA alerts for 2-hour complaints, below-MOQ orders, low raw materials, and
          overdue customers.
        </p>
      </div>

      {/* Active Escalations */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-[var(--rose)]" />
          <h2 className="font-display text-base font-bold text-[var(--ink)]">
            Active Alerts ({escalations.filter((e) => e.status !== 'resolved').length})
          </h2>
        </div>

        <div className="space-y-2.5">
          {escalations.map((esc) => (
            <div
              key={esc.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[var(--pri)]">
                    {esc.entityRef}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      esc.severity === 'high'
                        ? 'bg-[var(--rose-50)] text-[var(--rose)]'
                        : esc.severity === 'medium'
                          ? 'bg-[var(--amb-50)] text-[var(--amb)]'
                          : 'bg-[var(--bg2)] text-[var(--mut)]'
                    }`}
                  >
                    {esc.severity}
                  </span>
                </div>
                <p className="mt-1 text-sm font-semibold text-[var(--ink)]">{esc.title}</p>
                <p className="text-xs text-[var(--mut)]">
                  Assigned: {esc.assignedTo} · {esc.triggeredAt}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {esc.status === 'resolved' ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--pis-50)] px-3 py-1 text-xs font-bold text-[var(--pis)]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Resolved
                  </span>
                ) : (
                  <>
                    {esc.status === 'open' && (
                      <button
                        type="button"
                        onClick={() => updateEscalationStatus(esc.id, 'acknowledged')}
                        className="rounded-xl border border-[var(--line)] px-3 py-1.5 text-xs font-semibold text-[var(--ink2)] hover:border-[var(--pri)]"
                      >
                        Acknowledge
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => updateEscalationStatus(esc.id, 'resolved')}
                      className="rounded-xl bg-[var(--pis)] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Resolve
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Configurable Rules */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <BellRing className="h-4 w-4 text-[var(--pri)]" />
          <h2 className="font-display text-base font-bold text-[var(--ink)]">
            Automated SLA Rules (pg_cron)
          </h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {escalationRules.map((rule) => (
            <div
              key={rule.id}
              className="flex items-center justify-between rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4"
            >
              <div>
                <p className="text-sm font-bold text-[var(--ink)]">{rule.name}</p>
                <p className="text-xs text-[var(--mut)]">
                  SLA: {rule.slaMinutes} mins · Notify: {rule.notifyRole}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleEscalationRule(rule.id)}
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  rule.isActive
                    ? 'bg-[var(--pis-50)] text-[var(--pis)]'
                    : 'bg-[var(--bg2)] text-[var(--mut)]'
                }`}
              >
                {rule.isActive ? 'Active' : 'Paused'}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
