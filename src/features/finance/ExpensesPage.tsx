import { useState } from 'react';
import { Lock, Plus, Wallet } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useErp } from '../../lib/erpStore';
import { formatINR } from '../../lib/formatters';
import type { ExpenseRecord } from '../../types/erp';

const CATEGORIES: ExpenseRecord['category'][] = [
  'Fuel & Transport',
  'Kitchen Gas & Power',
  'Packaging',
  'Staff & Rent',
  'Misc',
];

export function ExpensesPage() {
  const { can } = useAuth();
  const { expenses, addExpense } = useErp();

  const [category, setCategory] = useState<ExpenseRecord['category']>('Fuel & Transport');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState<ExpenseRecord['mode']>('UPI');

  const canView = can('reports_gst') !== 'none';

  if (!canView) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 text-center">
        <Lock className="mx-auto mb-3 h-10 w-10 text-[var(--mut)]" />
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">Expenses restricted</h2>
      </div>
    );
  }

  const total = expenses.reduce((s, e) => s + e.amount, 0);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const amt = Number(amount) || 0;
    if (amt <= 0 || !description.trim()) return;
    const ok = await addExpense({ category, description: description.trim(), amount: amt, mode });
    if (!ok) return;
    setDescription('');
    setAmount('');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--ink)]">
            Operating Expenses
          </h1>
          <p className="text-sm text-[var(--mut)]">
            Log kitchen gas, power, transport fuel, packaging consumables, and overhead expenses.
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] px-4 py-2.5 text-right">
          <p className="text-[11px] font-semibold text-[var(--mut)]">Month-to-Date</p>
          <p className="font-mono text-lg font-bold text-[var(--ink)]">{formatINR(total)}</p>
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        className="grid gap-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 sm:grid-cols-5"
      >
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as ExpenseRecord['category'])}
          className="rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)]"
        >
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <input
          type="text"
          required
          placeholder="Description..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)] sm:col-span-2"
        />
        <input
          type="number"
          min={1}
          required
          placeholder="Amount ₹"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--ink)]"
        />
        <div className="flex gap-2">
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as ExpenseRecord['mode'])}
            className="w-24 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-2 py-2 text-xs text-[var(--ink)]"
          >
            <option value="UPI">UPI</option>
            <option value="Cash">Cash</option>
            <option value="Bank">Bank</option>
          </select>
          <button
            type="submit"
            className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[var(--pri)] px-3 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--card)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--bg2)] text-xs font-semibold uppercase tracking-wider text-[var(--mut)]">
            <tr>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3">Mode</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {expenses.map((exp) => (
              <tr key={exp.id}>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg2)] px-2.5 py-0.5 text-xs font-semibold text-[var(--ink2)]">
                    <Wallet className="h-3 w-3 text-[var(--pri)]" />
                    {exp.category}
                  </span>
                </td>
                <td className="px-4 py-3 font-medium text-[var(--ink)]">{exp.description}</td>
                <td className="px-4 py-3 text-xs text-[var(--mut)]">{exp.mode}</td>
                <td className="px-4 py-3 text-xs text-[var(--mut)]">{exp.incurredAt}</td>
                <td className="px-4 py-3 text-right font-mono font-bold text-[var(--ink)]">
                  {formatINR(exp.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
