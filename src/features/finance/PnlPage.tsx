import { Lock, TrendingUp } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useErp } from '../../lib/erpStore';
import { formatINR } from '../../lib/formatters';

export function PnlPage() {
  const { can } = useAuth();
  const { orders, purchaseBills, expenses, getRecipeCost } = useErp();

  const canView = can('reports_gst') !== 'none' || can('invoices_payments') !== 'none';

  if (!canView) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 text-center">
        <Lock className="mx-auto mb-3 h-10 w-10 text-[var(--mut)]" />
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">P&amp;L restricted</h2>
      </div>
    );
  }

  const orderRevenue = orders.reduce((s, o) => s + o.taxableAmount, 0);
  const estimatedCogs = orders.reduce((s, o) => {
    const orderCost = o.items.reduce((acc, it) => {
      const c = getRecipeCost(it.productId);
      return acc + c.totalCost * it.qty;
    }, 0);
    return s + orderCost;
  }, 0);
  const totalPurchases = purchaseBills.reduce((s, b) => s + b.totalAmount, 0);
  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const grossProfit = orderRevenue - estimatedCogs;
  const netProfit = grossProfit - totalExpenses;
  const netMarginPct = orderRevenue > 0 ? Math.round((netProfit / orderRevenue) * 1000) / 10 : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--ink)]">Monthly P&amp;L</h1>
        <p className="text-sm text-[var(--mut)]">
          Real-time operating profitability combining order revenue, BOM COGS, and operating
          expenses.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
          <p className="text-xs font-semibold text-[var(--mut)]">Taxable Sales</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[var(--ink)]">
            {formatINR(orderRevenue)}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
          <p className="text-xs font-semibold text-[var(--mut)]">BOM COGS (Est.)</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[var(--amb)]">
            {formatINR(Math.round(estimatedCogs))}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
          <p className="text-xs font-semibold text-[var(--mut)]">Operating Expenses</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[var(--rose)]">
            {formatINR(totalExpenses)}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
          <p className="text-xs font-semibold text-[var(--mut)]">Net Profit ({netMarginPct}%)</p>
          <p
            className={`mt-1 font-mono text-2xl font-bold ${
              netProfit >= 0 ? 'text-[var(--pis)]' : 'text-[var(--rose)]'
            }`}
          >
            {formatINR(Math.round(netProfit))}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-[var(--pri)]" />
          <h2 className="font-display text-base font-bold text-[var(--ink)]">
            Profitability Statement
          </h2>
        </div>

        <div className="mt-4 space-y-2.5 text-sm">
          <div className="flex justify-between">
            <span className="text-[var(--ink2)]">Total Order Revenue (Excl. GST)</span>
            <span className="font-mono font-semibold text-[var(--ink)]">
              {formatINR(orderRevenue)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--ink2)]">Less: Recipe Material &amp; Overhead COGS</span>
            <span className="font-mono text-[var(--amb)]">
              -{formatINR(Math.round(estimatedCogs))}
            </span>
          </div>
          <div className="flex justify-between border-t border-[var(--line)] pt-2 font-semibold">
            <span className="text-[var(--ink)]">Gross Profit</span>
            <span className="font-mono text-[var(--ink)]">
              {formatINR(Math.round(grossProfit))}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--ink2)]">Less: Operating Expenses</span>
            <span className="font-mono text-[var(--rose)]">-{formatINR(totalExpenses)}</span>
          </div>
          <div className="flex justify-between border-t border-[var(--line)] pt-2 text-base font-bold">
            <span className="text-[var(--ink)]">Net Operating Profit</span>
            <span className="font-mono text-[var(--pis)]">
              {formatINR(Math.round(netProfit))}
            </span>
          </div>
          <p className="pt-2 text-xs text-[var(--mut)]">
            Note: Raw material store purchases recorded this period total {formatINR(totalPurchases)}.
          </p>
        </div>
      </div>
    </div>
  );
}
