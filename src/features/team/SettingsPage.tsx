import { useState } from 'react';
import { CheckSquare, Download, Lock, Save, Settings, Square } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useErp } from '../../lib/erpStore';

const INITIAL_CHECKLIST = [
  { id: 'c1', label: 'Apply Supabase migrations & initial seed data', done: true },
  { id: 'c2', label: 'Verify RLS city-wise isolation & phone masking across all 6 roles', done: true },
  { id: 'c3', label: 'Connect Meta WhatsApp Cloud API webhook URL to Node.js /api/whatsapp/webhook', done: false },
  { id: 'c4', label: 'CA sign-off on HSN (21069099) & 5% GST / CGST+SGST vs IGST split', done: false },
  { id: 'c5', label: 'Bookmark /m Floor App on kitchen tablet & verify 4-digit staff PINs', done: false },
];

const SETTINGS_STORAGE_KEY = 'ekam_erp_settings_v1';

function loadSavedSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function SettingsPage() {
  const { can } = useAuth();
  const { showToast } = useErp();

  const initial = loadSavedSettings();
  const [brandName, setBrandName] = useState(initial.brandName ?? 'Ekam Foods (Kunafa House)');
  const [gstin, setGstin] = useState(initial.gstin ?? '09AABCE1234F1Z5');
  const [fssai, setFssai] = useState(initial.fssai ?? '12725055000412');
  const [roomTempLimit, setRoomTempLimit] = useState(initial.roomTempLimit ?? '70');
  const [freezerThreshold, setFreezerThreshold] = useState(initial.freezerThreshold ?? '-15');
  const [checklist, setChecklist] = useState(INITIAL_CHECKLIST);

  const canEdit = can('team') === 'full';

  if (!canEdit) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 text-center">
        <Lock className="mx-auto mb-3 h-10 w-10 text-[var(--mut)]" />
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">Settings restricted</h2>
        <p className="mt-1 text-sm text-[var(--mut)]">
          Only the Owner can modify brand, GSTIN, FSSAI, and cold-chain threshold settings.
        </p>
      </div>
    );
  }

  function downloadTemplate(filename: string, csvContent: string) {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${filename}`);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-[var(--ink)]">
          <Settings className="h-6 w-6 text-[var(--pri)]" />
          System, Migration &amp; Go-Live Settings
        </h1>
        <p className="text-sm text-[var(--mut)]">
          Configure invoice header details, cold-chain safety limits, CSV migration templates, and
          rollout readiness.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          try {
            localStorage.setItem(
              SETTINGS_STORAGE_KEY,
              JSON.stringify({ brandName, gstin, fssai, roomTempLimit, freezerThreshold }),
            );
            showToast('Settings saved');
          } catch {
            showToast('Failed to save settings locally');
          }
        }}
        className="space-y-4 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5"
      >
        <div>
          <label className="block text-xs font-semibold text-[var(--ink2)]">
            Legal / Invoice Brand Name
          </label>
          <input
            type="text"
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[var(--ink2)]">GSTIN</label>
            <input
              type="text"
              value={gstin}
              onChange={(e) => setGstin(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--ink2)]">
              FSSAI License No.
            </label>
            <input
              type="text"
              value={fssai}
              onChange={(e) => setFssai(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)]"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[var(--ink2)]">
              Max Room-Temp Transit (Hours)
            </label>
            <input
              type="number"
              value={roomTempLimit}
              onChange={(e) => setRoomTempLimit(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--ink2)]">
              Freezer Alert Threshold (°C)
            </label>
            <input
              type="number"
              value={freezerThreshold}
              onChange={(e) => setFreezerThreshold(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)]"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--pri)] px-4 py-2 text-xs font-semibold text-white"
          >
            <Save className="h-3.5 w-3.5" />
            Save Settings
          </button>
        </div>
      </form>

      {/* Master Data Migration Templates */}
      <section className="space-y-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5">
        <h2 className="font-display text-base font-bold text-[var(--ink)]">
          Master Data Migration Templates
        </h2>
        <p className="text-xs text-[var(--mut)]">
          Download CSV templates to prepare Kunafa Bros opening parties, custom rate cards, and
          store stock before go-live.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              downloadTemplate(
                'ekam-parties-template.csv',
                'Name,BusinessType,City,Area,ContactName,Phone,CreditDays,CadenceDays,DispatchPreference\nShahi Darbar,Restaurant,Lucknow,Aminabad,Faizan,+919839041127,7,1,Local delivery\n',
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--pri)]"
          >
            <Download className="h-3.5 w-3.5 text-[var(--pri)]" />
            Parties CSV Template
          </button>
          <button
            type="button"
            onClick={() =>
              downloadTemplate(
                'ekam-party-rates-template.csv',
                'PartyCode,ProductCode,CustomRate,PackagingPerUnit,TransportPerOrder\nC07,CHS,58,2,450\n',
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--pri)]"
          >
            <Download className="h-3.5 w-3.5 text-[var(--pri)]" />
            Custom Rates CSV Template
          </button>
          <button
            type="button"
            onClick={() =>
              downloadTemplate(
                'ekam-opening-rm-stock.csv',
                'RMCode,Name,Unit,OpeningStock,LatestRate,ReorderLevel\nKAT,Kataifi Pastry Shreds,kg,145,260,40\n',
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--pri)]"
          >
            <Download className="h-3.5 w-3.5 text-[var(--pri)]" />
            Opening RM Stock CSV
          </button>
        </div>
      </section>

      {/* Go-Live Readiness Checklist */}
      <section className="space-y-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5">
        <h2 className="font-display text-base font-bold text-[var(--ink)]">
          Go-Live Readiness Checklist
        </h2>
        <div className="space-y-2">
          {checklist.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                setChecklist((prev) =>
                  prev.map((c) => (c.id === item.id ? { ...c, done: !c.done } : c)),
                )
              }
              className="flex w-full items-center gap-2.5 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-left text-xs font-medium text-[var(--ink)]"
            >
              {item.done ? (
                <CheckSquare className="h-4 w-4 shrink-0 text-[var(--pis)]" />
              ) : (
                <Square className="h-4 w-4 shrink-0 text-[var(--mut)]" />
              )}
              <span className={item.done ? 'line-through text-[var(--mut)]' : ''}>{item.label}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
