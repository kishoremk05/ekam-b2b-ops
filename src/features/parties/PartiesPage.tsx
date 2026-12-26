import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Download, Lock, Plus, Search, X } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useErp } from '../../lib/erpStore';
import { formatINR } from '../../lib/formatters';
import { maskPhone } from '../../lib/permissions';

export const PartiesPage: React.FC = () => {
  const { role, can, logAccess } = useAuth();
  const { visibleParties, partyRates, products, addParty, getPartyDisplayName, showToast } =
    useErp();
  const navigate = useNavigate();

  const [filter, setFilter] = useState<'all' | 'lucknow' | 'outstation' | 'special'>('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);

  // Add party form state
  const [name, setName] = useState('');
  const [businessType, setBusinessType] = useState('Cafe');
  const [city, setCity] = useState('Lucknow');
  const [area, setArea] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [creditDays, setCreditDays] = useState(7);
  const cadence = 7;
  const [dispatchPref, setDispatchPref] = useState('Local delivery');
  const [customRates, setCustomRates] = useState<Record<string, number>>({});
  const [flatDisc, setFlatDisc] = useState(0);

  const canExport = can('export_parties') === 'full';
  const canSeeNames = can('party_names') !== 'none';

  const specialPartyIds = useMemo(
    () => new Set(partyRates.map((r) => r.partyId)),
    [partyRates]
  );

  const filteredParties = useMemo(() => {
    return visibleParties.filter((p) => {
      if (filter === 'lucknow' && p.city !== 'Lucknow') return false;
      if (filter === 'outstation' && p.city === 'Lucknow') return false;
      if (filter === 'special' && !specialPartyIds.has(p.id)) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${p.name} ${p.city} ${p.area} ${p.contactName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [visibleParties, filter, search, specialPartyIds]);

  if (!canSeeNames) {
    return (
      <div className="rounded-[14px] border border-[var(--line)] bg-[var(--card)] p-12 text-center shadow-sm">
        <Lock className="mx-auto mb-3 h-8 w-8 text-[var(--rose)]" />
        <h3 className="text-[17px] font-semibold">Party list is hidden for your role</h3>
        <p className="mt-1 text-[var(--mut)]">
          Production staff see order codes and cities on the Production &amp; Dispatch screens only.
        </p>
      </div>
    );
  }

  const handleExport = () => {
    if (!canExport) {
      logAccess('Attempted to export party list', true);
      showToast('Export blocked: Owners only');
      return;
    }
    const headers = ['Code', 'Name', 'Type', 'City', 'Area', 'Contact', 'Phone', 'Credit Days'];
    const rows = filteredParties.map((p) => [
      p.code,
      p.name,
      p.businessType,
      p.city,
      p.area,
      p.contactName,
      p.phone,
      String(p.creditDays),
    ]);
    const csv = [headers, ...rows].map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kunafa-bros-parties.csv';
    a.click();
    URL.revokeObjectURL(url);
    logAccess(`Exported ${filteredParties.length} parties to CSV`);
    showToast('Party list exported (action logged)');
  };

  const applyDiscountToDraft = (pct: number) => {
    setFlatDisc(pct);
    const next: Record<string, number> = {};
    products.forEach((pr) => {
      next[pr.id] = Math.round(pr.basePrice * (1 - pct / 100));
    });
    setCustomRates(next);
  };

  const handleSaveParty = async () => {
    if (!name.trim()) return;
    const created = await addParty({
      name: name.trim(),
      businessType,
      city: city.trim() || 'Lucknow',
      area: area.trim(),
      contactName: contactName.trim() || 'Manager',
      phone: phone.trim(),
      creditDays,
      usualCadenceDays: cadence,
      dispatchPreference: dispatchPref,
      customRates,
    });
    if (!created) return;
    setModalOpen(false);
    setStep(1);
    setName('');
    setCustomRates({});
    setFlatDisc(0);
    navigate(`/party/${created.id}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold leading-tight">Parties</h1>
          <p className="mt-1 text-[var(--ink2)]">
            Wholesale customers, city-filtered access, and custom per-party rate cards.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExport}
            disabled={!canExport}
            title={canExport ? 'Export CSV' : 'Only Owners can export'}
            className="inline-flex h-9 items-center gap-1.5 rounded-[9px] border border-[var(--line2)] bg-[var(--card)] px-3.5 text-[13px] font-semibold hover:bg-[var(--bg2)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {canExport ? <Download className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
            Export
          </button>
          {role === 'owner' && (
            <button
              onClick={() => setModalOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-[9px] bg-[var(--pri)] px-4 text-[13px] font-semibold text-white hover:bg-[var(--pri-d)]"
            >
              <Plus className="h-4 w-4" /> Add party
            </button>
          )}
        </div>
      </div>

      {can('party_phones') === 'none' && (
        <div className="flex items-center gap-2 rounded-[12px] border border-[var(--ind)]/25 bg-[var(--ind-50)] px-3.5 py-2.5 text-[12.5px] text-[var(--ink2)]">
          <Lock className="h-4 w-4 shrink-0 text-[var(--ind)]" />
          <span>
            Phone numbers are masked and export is disabled for your role.
          </span>
        </div>
      )}

      {/* Filters & Search */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ['all', `All (${visibleParties.length})`],
            ['lucknow', 'Lucknow'],
            ['outstation', 'Outstation'],
            ['special', 'Special rates'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            className={`rounded-full border px-3 py-1 text-[12.5px] font-medium transition ${
              filter === k
                ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]'
                : 'border-[var(--line2)] bg-[var(--card)] text-[var(--ink)] hover:bg-[var(--bg2)]'
            }`}
          >
            {label}
          </button>
        ))}

        <div className="ml-auto flex h-9 items-center gap-2 rounded-[9px] border border-[var(--line2)] bg-[var(--card)] px-3">
          <Search className="h-3.5 w-3.5 text-[var(--mut)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by name or city..."
            className="bg-transparent text-[13px] outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-[14px] border border-[var(--line)] bg-[var(--card)] shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[var(--line)] text-left text-[11.5px] uppercase tracking-wider text-[var(--mut)]">
                <th className="px-4 py-2.5 font-semibold">Party</th>
                <th className="px-4 py-2.5 font-semibold">City</th>
                <th className="px-4 py-2.5 font-semibold">Rhythm</th>
                <th className="px-4 py-2.5 font-semibold">Pricing</th>
                <th className="px-4 py-2.5 font-semibold">Phone</th>
                <th className="px-4 py-2.5 font-semibold">Credit</th>
              </tr>
            </thead>
            <tbody>
              {filteredParties.map((p) => (
                <tr
                  key={p.id}
                  onClick={() => navigate(`/party/${p.id}`)}
                  className="cursor-pointer border-b border-[var(--line)] last:border-b-0 hover:bg-[var(--bg2)]"
                >
                  <td className="px-4 py-3">
                    <Link to={`/party/${p.id}`} className="font-semibold hover:text-[var(--pri-d)]">
                      {getPartyDisplayName(p)}
                    </Link>
                    <div className="text-[11.5px] text-[var(--mut)]">
                      {p.businessType} · {p.contactName}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div>{p.city}</div>
                    <div className="text-[11.5px] text-[var(--mut)]">{p.area}</div>
                  </td>
                  <td className="px-4 py-3 text-[12.5px]">
                    Every {p.usualCadenceDays} day{p.usualCadenceDays > 1 ? 's' : ''}
                  </td>
                  <td className="px-4 py-3">
                    {specialPartyIds.has(p.id) ? (
                      <span className="rounded-full bg-[var(--pis-50)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--pis)]">
                        Custom rates
                      </span>
                    ) : (
                      <span className="text-[12px] text-[var(--mut)]">Standard</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono-code text-[12px]">
                    {maskPhone(p.phone, role)}
                  </td>
                  <td className="px-4 py-3 text-[12.5px]">
                    {p.creditDays ? `${p.creditDays} days` : 'Cash'}
                  </td>
                </tr>
              ))}
              {filteredParties.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[var(--mut)]">
                    No parties match your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Party 2-Step Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-[18px] bg-[var(--card)] shadow-2xl">
            <div className="flex items-start justify-between border-b border-[var(--line)] px-5 py-4">
              <div>
                <h3 className="text-[17px] font-semibold">Add Party</h3>
                <p className="text-[12.5px] text-[var(--mut)]">
                  Step {step} of 2 · {step === 1 ? 'Business details' : 'Customer-specific rate card'}
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 hover:bg-[var(--bg2)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-5">
              {step === 1 ? (
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div className="flex flex-col gap-1">
                    <label className="text-[12px] font-semibold text-[var(--ink2)]">Business Name</label>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Cafe Saffron"
                      className="h-9 rounded-[9px] border border-[var(--line2)] bg-[var(--card)] px-3 outline-none focus:border-[var(--pri)]"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[12px] font-semibold text-[var(--ink2)]">Type</label>
                    <select
                      value={businessType}
                      onChange={(e) => setBusinessType(e.target.value)}
                      className="h-9 rounded-[9px] border border-[var(--line2)] bg-[var(--card)] px-3 outline-none"
                    >
                      <option>Cafe</option>
                      <option>Restaurant</option>
                      <option>Sweet shop</option>
                      <option>Bakery</option>
                      <option>Hotel</option>
                      <option>Distributor</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[12px] font-semibold text-[var(--ink2)]">City</label>
                    <input
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="h-9 rounded-[9px] border border-[var(--line2)] bg-[var(--card)] px-3 outline-none focus:border-[var(--pri)]"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[12px] font-semibold text-[var(--ink2)]">Area</label>
                    <input
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder="e.g. Gomti Nagar"
                      className="h-9 rounded-[9px] border border-[var(--line2)] bg-[var(--card)] px-3 outline-none focus:border-[var(--pri)]"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[12px] font-semibold text-[var(--ink2)]">Contact Person</label>
                    <input
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="e.g. Mr. Verma"
                      className="h-9 rounded-[9px] border border-[var(--line2)] bg-[var(--card)] px-3 outline-none focus:border-[var(--pri)]"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[12px] font-semibold text-[var(--ink2)]">WhatsApp Number</label>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98XXX XXXXX"
                      className="h-9 rounded-[9px] border border-[var(--line2)] bg-[var(--card)] px-3 outline-none focus:border-[var(--pri)]"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[12px] font-semibold text-[var(--ink2)]">Credit Days</label>
                    <select
                      value={creditDays}
                      onChange={(e) => setCreditDays(Number(e.target.value))}
                      className="h-9 rounded-[9px] border border-[var(--line2)] bg-[var(--card)] px-3 outline-none"
                    >
                      <option value={0}>Cash / Advance</option>
                      <option value={7}>7 days</option>
                      <option value={15}>15 days</option>
                      <option value={21}>21 days</option>
                      <option value={30}>30 days</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[12px] font-semibold text-[var(--ink2)]">Dispatch Mode</label>
                    <input
                      value={dispatchPref}
                      onChange={(e) => setDispatchPref(e.target.value)}
                      className="h-9 rounded-[9px] border border-[var(--line2)] bg-[var(--card)] px-3 outline-none"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[13px]">
                      Set custom rates for <b>{name || 'this party'}</b> (defaults to standard price).
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-[12px] text-[var(--mut)]">Flat discount</span>
                      <select
                        value={flatDisc}
                        onChange={(e) => applyDiscountToDraft(Number(e.target.value))}
                        className="h-8 rounded-[8px] border border-[var(--line2)] bg-[var(--card)] px-2 text-[12.5px]"
                      >
                        {[0, 3, 5, 8, 10].map((d) => (
                          <option key={d} value={d}>
                            {d}%
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <table className="w-full border-collapse text-[13px]">
                    <thead>
                      <tr className="border-b border-[var(--line)] text-left text-[11.5px] uppercase text-[var(--mut)]">
                        <th className="py-2">Product</th>
                        <th className="py-2 text-right">Standard</th>
                        <th className="py-2 text-right">Party Rate (₹)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((pr) => (
                        <tr key={pr.id} className="border-b border-[var(--line)] last:border-b-0">
                          <td className="py-2 font-medium">{pr.name}</td>
                          <td className="py-2 text-right text-[var(--mut)]">{formatINR(pr.basePrice)}</td>
                          <td className="py-2 text-right">
                            <input
                              type="number"
                              value={customRates[pr.id] ?? pr.basePrice}
                              onChange={(e) =>
                                setCustomRates((prev) => ({
                                  ...prev,
                                  [pr.id]: Number(e.target.value),
                                }))
                              }
                              className="h-8 w-24 rounded-[7px] border border-[var(--line2)] bg-[var(--card)] px-2 text-right"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-[var(--line)] px-5 py-3.5">
              {step === 2 && (
                <button
                  onClick={() => setStep(1)}
                  className="h-9 rounded-[9px] px-4 text-[13px] font-semibold hover:bg-[var(--bg2)]"
                >
                  Back
                </button>
              )}
              {step === 1 ? (
                <button
                  disabled={!name.trim()}
                  onClick={() => setStep(2)}
                  className="h-9 rounded-[9px] bg-[var(--pri)] px-4 text-[13px] font-semibold text-white hover:bg-[var(--pri-d)] disabled:opacity-50"
                >
                  Next: Rate card
                </button>
              ) : (
                <button
                  onClick={handleSaveParty}
                  className="h-9 rounded-[9px] bg-[var(--pri)] px-4 text-[13px] font-semibold text-white hover:bg-[var(--pri-d)]"
                >
                  Create Party
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
