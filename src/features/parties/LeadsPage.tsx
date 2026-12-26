import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Lock, Plus, UserPlus, X } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useErp } from '../../lib/erpStore';
import { maskPhone } from '../../lib/permissions';
import type { LeadStage } from '../../types/erp';

const STAGE_LABEL: Record<LeadStage, string> = {
  new: 'New',
  contacted: 'Contacted',
  sample_sent: 'Sample Sent',
  trial: 'Trial Order',
  won: 'Won (Party)',
  lost: 'Lost',
};

const NEXT_STAGE: Partial<Record<LeadStage, LeadStage>> = {
  new: 'contacted',
  contacted: 'sample_sent',
  sample_sent: 'trial',
};

export function LeadsPage() {
  const { role, can } = useAuth();
  const { visibleLeads, addLead, advanceLeadStage, convertLeadToParty } = useErp();

  const [filter, setFilter] = useState<'all' | LeadStage>('all');
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [businessType, setBusinessType] = useState('Cafe');
  const [city, setCity] = useState('Lucknow');
  const [area, setArea] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [source, setSource] = useState('Instagram');

  const canView = can('leads') !== 'none';
  const showPhones = can('party_phones') !== 'none';

  const filtered = useMemo(() => {
    if (filter === 'all') return visibleLeads;
    return visibleLeads.filter((l) => l.stage === filter);
  }, [visibleLeads, filter]);

  if (!canView) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 text-center">
        <Lock className="mx-auto mb-3 h-10 w-10 text-[var(--mut)]" />
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">Leads restricted</h2>
      </div>
    );
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const ok = await addLead({
      name: name.trim(),
      businessType,
      city,
      area: area.trim() || '-',
      contactName: contactName.trim() || 'Manager',
      phone: phone.trim() || '+91 98XXX XXXXX',
      source,
    });
    if (!ok) return;
    setModalOpen(false);
    setName('');
    setArea('');
    setContactName('');
    setPhone('');
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--ink)]">
            New Parties (Leads Pipeline)
          </h1>
          <p className="text-sm text-[var(--mut)]">
            Track prospects from New → Sample Sent (auto-deducts sample stock) → Trial → Active
            Party.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--pri)] px-4 py-2 text-sm font-semibold text-white"
        >
          <Plus className="h-4 w-4" />
          Add Lead
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(['all', 'new', 'contacted', 'sample_sent', 'trial', 'won'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilter(st)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
              filter === st
                ? 'border-[var(--pri)] bg-[var(--pri-50)] text-[var(--pri)]'
                : 'border-[var(--line)] bg-[var(--card)] text-[var(--ink2)]'
            }`}
          >
            {st === 'all' ? 'All' : STAGE_LABEL[st]}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((lead) => {
          const next = NEXT_STAGE[lead.stage];
          return (
            <div
              key={lead.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-bold text-[var(--ink)]">
                      {lead.name}
                    </h2>
                    <p className="text-xs text-[var(--mut)]">
                      {lead.city} · {lead.area} · {lead.businessType} · {lead.source}
                    </p>
                  </div>
                  <span className="rounded-full bg-[var(--pri-50)] px-2.5 py-0.5 text-xs font-bold text-[var(--pri)]">
                    {STAGE_LABEL[lead.stage]}
                  </span>
                </div>
                <p className="mt-2 text-xs text-[var(--ink2)]">
                  Contact: {lead.contactName}{' '}
                  {showPhones ? `(${maskPhone(lead.phone, role)})` : ''} · Follow-up:{' '}
                  {lead.nextFollowup}
                </p>
                {lead.sampleQtySent > 0 && (
                  <p className="mt-1 text-xs font-semibold text-[var(--teal)]">
                    Sample dispatched: {lead.sampleQtySent} pcs
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--line)] pt-3">
                {next && (
                  <button
                    type="button"
                    onClick={() => advanceLeadStage(lead.id, next)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--pri)]"
                  >
                    Move to {STAGE_LABEL[next]}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
                {lead.stage !== 'won' ? (
                  <button
                    type="button"
                    onClick={() => convertLeadToParty(lead.id)}
                    className="ml-auto inline-flex items-center gap-1 rounded-xl bg-[var(--pis)] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Convert to Party
                  </button>
                ) : (
                  <span className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-[var(--pis)]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Converted ({lead.convertedPartyId})
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleAdd}
            className="w-full max-w-md space-y-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[var(--ink)]">Add New Lead</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-[var(--mut)] hover:bg-[var(--bg2)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              type="text"
              required
              placeholder="Business / Cafe Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="City (e.g. Lucknow)"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Area"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Contact Person"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
                className="rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
              >
                <option>Cafe</option>
                <option>Restaurant</option>
                <option>Hotel</option>
                <option>Bakery</option>
                <option>Sweet shop</option>
              </select>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
              >
                <option>Instagram</option>
                <option>IndiaMART</option>
                <option>Referral</option>
                <option>Walk-in</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-[var(--line)] px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[var(--pri)] px-4 py-2 text-xs font-semibold text-white"
              >
                Save Lead
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
