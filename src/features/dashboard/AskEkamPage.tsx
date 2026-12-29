import { useState } from 'react';
import { Bot, Lock, Send, Sparkles } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useErp } from '../../lib/erpStore';

interface QaItem {
  q: string;
  a: string;
}

const QUICK_PROMPTS = [
  'What is our total sales revenue?',
  'Which SKUs or raw materials are low stock?',
  'Show open complaints',
  'How much unpaid payment is due?',
  'Any orders below MOQ?',
];

export function AskEkamPage() {
  const { can } = useAuth();
  const {
    askEkamQuery,
    visibleParties,
    visibleOrders,
    products,
    rawMaterials,
    visibleInvoices,
    visibleComplaints,
  } = useErp();

  const [input, setInput] = useState('');
  const [asking, setAsking] = useState(false);
  const [history, setHistory] = useState<QaItem[]>([
    {
      q: 'Live ERP Summary',
      a: askEkamQuery('summary'),
    },
  ]);

  const canAsk = can('pricing') !== 'none';

  if (!canAsk) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 text-center">
        <Lock className="mx-auto mb-3 h-10 w-10 text-[var(--mut)]" />
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">Ask Ekam restricted</h2>
        <p className="mt-1 text-sm text-[var(--mut)]">
          Business Q&amp;A is restricted for Floor and Dispatch roles to protect financial metrics.
        </p>
      </div>
    );
  }

  async function submitQuestion(question: string) {
    const q = question.trim();
    if (!q || asking) return;
    setInput('');
    setAsking(true);

    let answer = '';
    try {
      const apiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined) || '';
      const snapshot = {
        totalParties: visibleParties.length,
        totalOrders: visibleOrders.length,
        totalRevenueInclGst: visibleOrders.reduce((s, o) => s + o.totalAmount, 0),
        belowMoqOrders: visibleOrders.filter((o) => o.moqFlag).map((o) => o.orderNo),
        lowReadyStockSkus: products
          .filter((p) => p.readyStock < p.minReadyStock)
          .map((p) => ({ code: p.code, name: p.name, ready: p.readyStock, min: p.minReadyStock })),
        lowRawMaterials: rawMaterials
          .filter((rm) => rm.currentStock <= rm.reorderLevel)
          .map((rm) => ({ code: rm.code, name: rm.name, stock: rm.currentStock, reorder: rm.reorderLevel })),
        openComplaints: visibleComplaints
          .filter((c) => c.status !== 'resolved')
          .map((c) => ({ no: c.complaintNo, category: c.category, severity: c.severity })),
        unpaidInvoicesTotal: visibleInvoices.reduce(
          (s, i) => s + Math.max(0, i.totalAmount - i.paidAmount),
          0,
        ),
      };

      const res = await fetch(`${apiBase}/api/ai/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, snapshot }),
      });
      if (res.ok) {
        const payload = (await res.json()) as { answer?: string | null };
        if (payload.answer) {
          answer = payload.answer;
        }
      }
    } catch {
      // Fallback to deterministic query if server unreachable
    } finally {
      setAsking(false);
    }

    if (!answer) {
      answer = askEkamQuery(q);
    }
    setHistory((prev) => [...prev, { q, a: answer }]);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-[var(--ink)]">
          <Sparkles className="h-6 w-6 text-[var(--pri)]" />
          Ask Ekam
        </h1>
        <p className="text-sm text-[var(--mut)]">
          Ask questions in English or Hinglish about live sales, low stock, MOQ alerts, dues, and
          complaints.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => submitQuestion(prompt)}
            className="rounded-full border border-[var(--line)] bg-[var(--card)] px-3 py-1 text-xs font-semibold text-[var(--ink2)] hover:border-[var(--pri)] hover:text-[var(--pri)]"
          >
            {prompt}
          </button>
        ))}
      </div>

      <div className="space-y-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
        <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
          {history.map((item, idx) => (
            <div key={idx} className="space-y-1.5">
              <div className="ml-auto max-w-[80%] rounded-2xl bg-[var(--pri)] px-3.5 py-2 text-xs font-semibold text-white">
                {item.q}
              </div>
              <div className="flex max-w-[90%] items-start gap-2 rounded-2xl bg-[var(--bg2)] px-3.5 py-2.5 text-xs text-[var(--ink)]">
                <Bot className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pri)]" />
                <span>{item.a}</span>
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitQuestion(input);
          }}
          className="flex gap-2 border-t border-[var(--line)] pt-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='Ask e.g. "Aaj kitna sales hua?" or "Which stock is low?"'
            className="flex-1 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--pri)] focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--pri)] px-4 py-2 text-xs font-semibold text-white"
          >
            <Send className="h-3.5 w-3.5" />
            Ask
          </button>
        </form>
      </div>
    </div>
  );
}
