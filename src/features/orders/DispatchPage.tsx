import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Box,
  Camera,
  CheckCircle2,
  FileText,
  Snowflake,
  Truck,
  X,
} from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { STAGE_LABELS, useErp } from '../../lib/erpStore';
import type { DispatchInfo, Order } from '../../types/erp';

type DispatchTab = 'all' | 'to_pack' | 'to_dispatch' | 'dispatched' | 'outstation';

export function DispatchPage() {
  const { can } = useAuth();
  const {
    visibleOrders,
    lots,
    getParty,
    getPartyDisplayName,
    getProduct,
    getOrderInvoice,
    packOrder,
    dispatchOrder,
  } = useErp();

  const [tab, setTab] = useState<DispatchTab>('all');
  const [packTarget, setPackTarget] = useState<Order | null>(null);
  const [dispatchTarget, setDispatchTarget] = useState<Order | null>(null);

  // Pack modal state
  const [boxesCount, setBoxesCount] = useState(2);
  const [gelPacksCount, setGelPacksCount] = useState(8);
  const [photoName, setPhotoName] = useState('');

  // Dispatch modal state
  const [mode, setMode] = useState<DispatchInfo['mode']>('Local');
  const [operatorName, setOperatorName] = useState('');
  const [vehicleNo, setVehicleNo] = useState('');
  const [lrNo, setLrNo] = useState('');
  const [etaText, setEtaText] = useState('');
  const [roomTempHours, setRoomTempHours] = useState(6);

  const canAct = can('dispatch') !== 'none' || can('orders') === 'full';
  const canSeeInvoices = can('invoices_payments') !== 'none';

  const filtered = useMemo(() => {
    return visibleOrders.filter((o) => {
      const party = getParty(o.partyId);
      if (tab === 'to_pack') return o.stage === 1;
      if (tab === 'to_dispatch') return o.stage === 2;
      if (tab === 'dispatched') return o.stage >= 3;
      if (tab === 'outstation') return party ? party.city !== 'Lucknow' : false;
      return o.stage >= 1;
    });
  }, [visibleOrders, tab, getParty]);

  function openPackModal(order: Order) {
    const totalQty = order.items.reduce((s, i) => s + i.qty, 0);
    const recBoxes = Math.max(1, Math.ceil(totalQty / 50));
    setBoxesCount(recBoxes);
    setGelPacksCount(recBoxes * 4);
    setPhotoName('');
    setPackTarget(order);
  }

  function openDispatchModal(order: Order) {
    const party = getParty(order.partyId);
    const pref = party?.dispatchPreference ?? 'Local delivery';
    const inferredMode: DispatchInfo['mode'] = pref.startsWith('Train')
      ? 'Train'
      : pref.startsWith('Bus')
        ? 'Bus'
        : pref.startsWith('Own')
          ? 'Own vehicle'
          : 'Local';
    setMode(inferredMode);
    setOperatorName(pref);
    setVehicleNo(inferredMode === 'Train' ? 'SLR-2 Parcel Van' : 'UP32 XX 4471');
    setLrNo('');
    setEtaText(inferredMode === 'Local' ? 'Today evening' : 'Tomorrow morning');
    setRoomTempHours(party?.city === 'Lucknow' ? 2 : party?.city === 'Delhi' ? 14 : 8);
    setDispatchTarget(order);
  }

  function handleConfirmPack(e: React.FormEvent) {
    e.preventDefault();
    if (!packTarget) return;
    const lotAllocations = packTarget.items
      .map((item) => {
        const fifoLot = lots.find(
          (l) => l.productId === item.productId && l.qtyRemaining >= item.qty,
        ) ?? lots.find((l) => l.productId === item.productId && l.qtyRemaining > 0);
        if (!fifoLot) return null;
        return { lotId: fifoLot.id, productId: item.productId, qty: item.qty };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    packOrder({
      orderId: packTarget.id,
      boxesCount,
      gelPacksCount,
      lotAllocations,
    });
    setPackTarget(null);
  }

  function handleConfirmDispatch(e: React.FormEvent) {
    e.preventDefault();
    if (!dispatchTarget) return;
    dispatchOrder({
      orderId: dispatchTarget.id,
      mode,
      operatorName: operatorName.trim() || 'Local Carrier',
      vehicleNo: vehicleNo.trim() || 'TBD',
      lrReceiptNo: lrNo.trim() || undefined,
      etaText: etaText.trim() || undefined,
      roomTempHours,
    });
    setDispatchTarget(null);
  }

  const tabs: { key: DispatchTab; label: string }[] = [
    { key: 'all', label: 'All Active' },
    { key: 'to_pack', label: 'Ready to Pack' },
    { key: 'to_dispatch', label: 'Ready to Dispatch' },
    { key: 'dispatched', label: 'Dispatched' },
    { key: 'outstation', label: 'Outstation (Bus/Train)' },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--ink)]">
          Packing &amp; Dispatch Board
        </h1>
        <p className="text-sm text-[var(--mut)]">
          FIFO lot picking, thermocol + gel-pack calculation, and 70-hour cold-chain dispatch
          verification.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
              tab === t.key
                ? 'border-[var(--pri)] bg-[var(--pri-50)] text-[var(--pri)]'
                : 'border-[var(--line)] bg-[var(--card)] text-[var(--ink2)] hover:border-[var(--line2)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Dispatch Table */}
      <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--card)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--bg2)] text-xs font-semibold uppercase tracking-wider text-[var(--mut)]">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Party &amp; City</th>
              <th className="px-4 py-3">Route Preference</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Stage</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {filtered.map((order) => {
              const party = getParty(order.partyId);
              const inv = getOrderInvoice(order.id);
              return (
                <tr key={order.id} className="hover:bg-[var(--bg)]">
                  <td className="px-4 py-3">
                    <Link
                      to={`/order/${order.id}`}
                      className="font-mono font-bold text-[var(--pri)] hover:underline"
                    >
                      {order.orderNo}
                    </Link>
                    <p className="text-xs text-[var(--mut)]">Need {order.neededBy}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[var(--ink)]">{getPartyDisplayName(party)}</p>
                    <p className="text-xs text-[var(--mut)]">{party?.city ?? '—'}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--ink2)]">
                    {order.dispatch ? (
                      <div>
                        <p className="font-semibold text-[var(--ink)]">
                          {order.dispatch.mode} · {order.dispatch.operatorName}
                        </p>
                        <p className="font-mono text-[11px] text-[var(--mut)]">
                          {order.dispatch.vehicleNo}
                          {order.dispatch.lrReceiptNo ? ` · ${order.dispatch.lrReceiptNo}` : ''}
                        </p>
                      </div>
                    ) : (
                      party?.dispatchPreference ?? 'Local delivery'
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--ink2)]">
                    {order.items.map((it) => {
                      const p = getProduct(it.productId);
                      return (
                        <p key={it.productId}>
                          {it.qty} {p?.unit} × {p?.code}
                        </p>
                      );
                    })}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-[var(--bg2)] px-2.5 py-0.5 text-xs font-bold text-[var(--ink2)]">
                      {STAGE_LABELS[order.stage]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      {canAct && order.stage === 1 && (
                        <button
                          type="button"
                          onClick={() => openPackModal(order)}
                          className="inline-flex items-center gap-1 rounded-xl bg-[var(--teal)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95"
                        >
                          <Box className="h-3.5 w-3.5" />
                          Pack (FIFO)
                        </button>
                      )}
                      {canAct && order.stage === 2 && (
                        <button
                          type="button"
                          onClick={() => openDispatchModal(order)}
                          className="inline-flex items-center gap-1 rounded-xl bg-[var(--pri)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--pri-d)]"
                        >
                          <Truck className="h-3.5 w-3.5" />
                          Dispatch
                        </button>
                      )}
                      {canSeeInvoices && inv && (
                        <Link
                          to={`/invoice/${inv.id}`}
                          className="inline-flex items-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--pri)]"
                        >
                          <FileText className="h-3.5 w-3.5 text-[var(--pri)]" />
                          Invoice
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pack Modal */}
      {packTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleConfirmPack}
            className="w-full max-w-lg space-y-4 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[var(--ink)]">
                Pack {packTarget.orderNo} (FIFO Lot Picker)
              </h3>
              <button
                type="button"
                onClick={() => setPackTarget(null)}
                className="rounded-lg p-1 text-[var(--mut)] hover:bg-[var(--bg2)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3 text-xs">
              <p className="font-bold uppercase tracking-wider text-[var(--mut)]">
                Auto-Selected Oldest FIFO Lots
              </p>
              {packTarget.items.map((item) => {
                const prod = getProduct(item.productId);
                const lot =
                  lots.find((l) => l.productId === item.productId && l.qtyRemaining >= item.qty) ??
                  lots.find((l) => l.productId === item.productId && l.qtyRemaining > 0);
                return (
                  <div key={item.productId} className="flex items-center justify-between">
                    <span className="font-semibold text-[var(--ink)]">
                      {prod?.name} ({item.qty} {prod?.unit})
                    </span>
                    <span className="font-mono text-[var(--teal)]">
                      {lot ? `${lot.lotCode} (${lot.qtyRemaining} avail)` : 'Fresh batch'}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">
                  Thermocol Boxes
                </label>
                <input
                  type="number"
                  min={1}
                  value={boxesCount}
                  onChange={(e) => setBoxesCount(Math.max(1, Number(e.target.value) || 1))}
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">
                  Gel Packs (-18°C)
                </label>
                <input
                  type="number"
                  min={0}
                  value={gelPacksCount}
                  onChange={(e) => setGelPacksCount(Math.max(0, Number(e.target.value) || 0))}
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)]"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[var(--line2)] bg-[var(--bg)] p-3 text-xs text-[var(--ink2)]">
              <Camera className="h-4 w-4 text-[var(--pri)]" />
              <span>{photoName ? `Attached: ${photoName}` : 'Attach sealed box photo (optional)'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setPhotoName(e.target.files?.[0]?.name ?? '')}
              />
            </label>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPackTarget(null)}
                className="rounded-xl border border-[var(--line)] px-4 py-2 text-xs font-semibold text-[var(--ink2)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--teal)] px-4 py-2 text-xs font-semibold text-white"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Confirm Packed
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Dispatch Modal */}
      {dispatchTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleConfirmDispatch}
            className="w-full max-w-lg space-y-4 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[var(--ink)]">
                Dispatch {dispatchTarget.orderNo}
              </h3>
              <button
                type="button"
                onClick={() => setDispatchTarget(null)}
                className="rounded-lg p-1 text-[var(--mut)] hover:bg-[var(--bg2)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">Mode</label>
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value as DispatchInfo['mode'])}
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
                >
                  <option value="Local">Local</option>
                  <option value="Bus">Bus</option>
                  <option value="Train">Train</option>
                  <option value="Own vehicle">Own vehicle</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">
                  Est. Transit (Hours)
                </label>
                <input
                  type="number"
                  min={1}
                  value={roomTempHours}
                  onChange={(e) => setRoomTempHours(Math.max(1, Number(e.target.value) || 1))}
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)]"
                />
              </div>
            </div>

            {roomTempHours >= 70 ? (
              <div className="flex items-start gap-2 rounded-xl border border-[var(--rose)]/40 bg-[var(--rose-50)] p-3 text-xs text-[var(--rose)]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  <strong>70h Shelf-Life Warning:</strong> Transit exceeds Ekam&apos;s 70-hour
                  room-temperature safety window. Use refrigerated transport or split shipment.
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-xl bg-[var(--teal-50)] p-3 text-xs text-[var(--teal)]">
                <Snowflake className="h-4 w-4 shrink-0" />
                <span>
                  Cold-chain check OK ({roomTempHours}h &lt; 70h room-temp limit).
                </span>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">
                  Carrier / Train / Bus
                </label>
                <input
                  type="text"
                  required
                  value={operatorName}
                  onChange={(e) => setOperatorName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">
                  Vehicle / Coach No.
                </label>
                <input
                  type="text"
                  required
                  value={vehicleNo}
                  onChange={(e) => setVehicleNo(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">
                  LR / Parcel Receipt No.
                </label>
                <input
                  type="text"
                  value={lrNo}
                  onChange={(e) => setLrNo(e.target.value)}
                  placeholder="Optional"
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">ETA</label>
                <input
                  type="text"
                  value={etaText}
                  onChange={(e) => setEtaText(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDispatchTarget(null)}
                className="rounded-xl border border-[var(--line)] px-4 py-2 text-xs font-semibold text-[var(--ink2)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--pri)] px-4 py-2 text-xs font-semibold text-white"
              >
                <Truck className="h-3.5 w-3.5" />
                Dispatch &amp; Generate Invoice
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
