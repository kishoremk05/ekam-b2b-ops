import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Lock,
  MessageSquare,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useErp } from '../../lib/erpStore';
import { maskPhone } from '../../lib/permissions';

export function WhatsappDeskPage() {
  const navigate = useNavigate();
  const { role, can } = useAuth();
  const {
    visibleParties,
    visibleMessages,
    visibleDrafts,
    getParty,
    getPartyDisplayName,
    getProduct,
    simulateIncomingMessage,
    sendWhatsappReply,
    convertAiDraftToOrder,
    dismissAiDraft,
    showToast,
  } = useErp();

  const [selectedPartyId, setSelectedPartyId] = useState<string>(visibleParties[0]?.id ?? 'C06');
  const [replyText, setReplyText] = useState('');
  const [simText, setSimText] = useState('');

  const canAccess = can('orders') === 'full' || can('orders') === 'city';
  const showPhones = can('party_phones') !== 'none';

  const activeParty = getParty(selectedPartyId) ?? visibleParties[0];

  const threadMessages = useMemo(() => {
    if (!activeParty) return [];
    return visibleMessages.filter((m) => m.partyId === activeParty.id);
  }, [visibleMessages, activeParty]);

  const pendingDrafts = useMemo(
    () => visibleDrafts.filter((d) => d.status === 'pending'),
    [visibleDrafts],
  );

  if (!canAccess) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 text-center">
        <Lock className="mx-auto mb-3 h-10 w-10 text-[var(--mut)]" />
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">
          WhatsApp Desk restricted
        </h2>
        <p className="mt-1 text-sm text-[var(--mut)]">
          Customer WhatsApp conversations are restricted to Owner, Sales Desk, and Sales Reps.
        </p>
      </div>
    );
  }

  function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!activeParty || !replyText.trim()) return;
    sendWhatsappReply(activeParty.id, replyText);
    setReplyText('');
  }

  async function handleSimulate(text: string) {
    if (!activeParty) {
      showToast('Select or add a party first to simulate WhatsApp messages');
      return;
    }
    if (!text.trim()) {
      showToast('Enter a message to simulate');
      return;
    }
    const ok = await simulateIncomingMessage(activeParty.id, text);
    if (ok) setSimText('');
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--ink)]">
            Shared WhatsApp Desk &amp; AI Drafts
          </h1>
          <p className="text-sm text-[var(--mut)]">
            Phone numbers are masked per RBAC; AI auto-parses Hinglish/English orders, status
            checks, and complaints.
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left: Party Threads */}
        <div className="space-y-2 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-3 lg:col-span-3">
          <p className="px-1 text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
            Customer Threads ({visibleParties.length})
          </p>
          <div className="space-y-1.5">
            {visibleParties.map((party) => {
              const selected = activeParty?.id === party.id;
              const lastMsg = [...visibleMessages]
                .reverse()
                .find((m) => m.partyId === party.id);
              return (
                <button
                  key={party.id}
                  type="button"
                  onClick={() => setSelectedPartyId(party.id)}
                  className={`w-full rounded-xl border p-2.5 text-left transition ${
                    selected
                      ? 'border-[var(--pri)] bg-[var(--pri-50)]/60'
                      : 'border-transparent hover:bg-[var(--bg2)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <p className="truncate text-xs font-bold text-[var(--ink)]">
                      {getPartyDisplayName(party)}
                    </p>
                    {lastMsg && (
                      <span className="rounded-full bg-[var(--bg2)] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[var(--mut)]">
                        {lastMsg.intent}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-[var(--mut)]">
                    {showPhones ? maskPhone(party.phone, role) : 'Phone hidden'} · {party.city}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Center: Conversation + Simulator */}
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
              <div>
                <h2 className="font-display text-sm font-bold text-[var(--ink)]">
                  {getPartyDisplayName(activeParty)}
                </h2>
                <p className="font-mono text-xs text-[var(--mut)]">
                  {activeParty && showPhones ? maskPhone(activeParty.phone, role) : 'Masked'}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--pis-50)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--pis)]">
                <MessageSquare className="h-3 w-3" />
                Cloud API
              </span>
            </div>

            <div className="my-4 max-h-72 space-y-2.5 overflow-y-auto pr-1">
              {threadMessages.length === 0 ? (
                <p className="py-8 text-center text-xs text-[var(--mut)]">
                  No messages yet. Simulate an incoming customer message below.
                </p>
              ) : (
                threadMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs ${
                      msg.direction === 'out'
                        ? 'ml-auto bg-[var(--pri)] text-white'
                        : 'bg-[var(--bg2)] text-[var(--ink)]'
                    }`}
                  >
                    <p>{msg.body}</p>
                    <p
                      className={`mt-1 flex items-center justify-between gap-2 text-[10px] ${
                        msg.direction === 'out' ? 'text-white/75' : 'text-[var(--mut)]'
                      }`}
                    >
                      <span>
                        {msg.createdAt} · {msg.intent}
                      </span>
                      {msg.intent === 'complaint' && (
                        <Link
                          to="/complaints"
                          className="font-bold text-[var(--rose)] hover:underline"
                        >
                          Logged in Complaints &rarr;
                        </Link>
                      )}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="space-y-3 border-t border-[var(--line)] pt-3">
            <form onSubmit={handleSendReply} className="flex gap-2">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Reply via server (number stays masked)..."
                className="flex-1 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)] focus:border-[var(--pri)] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-[var(--pri)] px-3.5 py-2 text-xs font-semibold text-white"
              >
                <Send className="h-3.5 w-3.5" />
                Send
              </button>
            </form>

            {/* Incoming Webhook Simulator */}
            <div className="rounded-xl border border-dashed border-[var(--line2)] bg-[var(--bg)] p-2.5">
              <p className="mb-1.5 flex items-center gap-1 text-[11px] font-bold text-[var(--mut)]">
                <Sparkles className="h-3 w-3 text-[var(--pri)]" />
                Test Incoming Customer WhatsApp
              </p>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={simText}
                  onChange={(e) => setSimText(e.target.value)}
                  placeholder='e.g. "25 cheese kunafa bhej do"'
                  className="flex-1 rounded-lg border border-[var(--line)] bg-[var(--card)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
                />
                <button
                  type="button"
                  onClick={() => handleSimulate(simText)}
                  className="rounded-lg bg-[var(--ink)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--bg)]"
                >
                  Simulate
                </button>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setSimText('Bhai 20 pistachio kunafa aur 10 nutella kunafa bhej do')
                  }
                  className="rounded-md bg-[var(--bg2)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ink2)] hover:text-[var(--pri)]"
                >
                  + Hinglish Order
                </button>
                <button
                  type="button"
                  onClick={() => setSimText('Parcel thaw ho gaya, 1 box melted')}
                  className="rounded-md bg-[var(--bg2)] px-2 py-0.5 text-[10px] font-semibold text-[var(--rose)]"
                >
                  + Complaint
                </button>
                <button
                  type="button"
                  onClick={() => setSimText('Order status kya hai?')}
                  className="rounded-md bg-[var(--bg2)] px-2 py-0.5 text-[10px] font-semibold text-[var(--teal)]"
                >
                  + Status Query
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right: AI Order Drafts */}
        <div className="space-y-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 font-display text-sm font-bold text-[var(--ink)]">
              <Bot className="h-4 w-4 text-[var(--pri)]" />
              AI Order Drafts ({pendingDrafts.length})
            </h2>
          </div>

          {pendingDrafts.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[var(--line)] p-6 text-center text-xs text-[var(--mut)]">
              No pending AI drafts. Incoming order messages appear here automatically.
            </p>
          ) : (
            <div className="space-y-3">
              {pendingDrafts.map((draft) => {
                const party = getParty(draft.partyId);
                return (
                  <div
                    key={draft.id}
                    className="space-y-2.5 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[var(--ink)]">
                          {getPartyDisplayName(party)}
                        </p>
                        <p className="text-[11px] text-[var(--mut)]">
                          Confidence {Math.round(draft.confidence * 100)}% · {draft.createdAt}
                        </p>
                      </div>
                      {draft.moqFlag && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-[var(--amb-50)] px-2 py-0.5 text-[10px] font-bold text-[var(--amb)]">
                          <AlertTriangle className="h-3 w-3" />
                          MOQ
                        </span>
                      )}
                    </div>

                    <div className="space-y-1 text-xs text-[var(--ink2)]">
                      {draft.items.map((it) => {
                        const prod = getProduct(it.productId);
                        return (
                          <p key={it.productId}>
                            • <strong>{it.qty}</strong> {prod?.unit} × {prod?.name}
                          </p>
                        );
                      })}
                    </div>

                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          const created = convertAiDraftToOrder(draft.id);
                          if (created) navigate(`/order/${created.id}`);
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[var(--pis)] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Convert to Order
                      </button>
                      <button
                        type="button"
                        onClick={() => dismissAiDraft(draft.id)}
                        className="rounded-lg border border-[var(--line)] p-1.5 text-[var(--mut)] hover:text-[var(--rose)]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
