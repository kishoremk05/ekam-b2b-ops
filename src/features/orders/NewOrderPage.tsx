import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  PackageCheck,
  Plus,
  RotateCcw,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useErp } from '../../lib/erpStore';
import { formatINR } from '../../lib/formatters';
import type { Order, Product } from '../../types/erp';

const CHANNELS: Order['via'][] = ['WhatsApp', 'WhatsApp (AI)', 'Call', 'Walk-in'];
const ITEMS_PER_PAGE = 3;

export function NewOrderPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { can } = useAuth();
  const {
    products,
    visibleParties,
    visibleOrders,
    getParty,
    getPartyDisplayName,
    getEffectiveRate,
    getRecipeCost,
    addParty,
    addProduct,
    createOrder,
    showToast,
  } = useErp();

  const [skuSearch, setSkuSearch] = useState('');
  const [skuPage, setSkuPage] = useState(1);

  const [skuModalOpen, setSkuModalOpen] = useState(false);
  const [skuCode, setSkuCode] = useState('');
  const [skuName, setSkuName] = useState('');
  const [skuUnit, setSkuUnit] = useState<Product['unit']>('pc');
  const [skuPackSize, setSkuPackSize] = useState('1 pc');
  const [skuPrice, setSkuPrice] = useState('120');
  const [skuMoq, setSkuMoq] = useState('10');
  const [skuMinStock, setSkuMinStock] = useState('30');
  const [skuReadyStock, setSkuReadyStock] = useState('50');
  const [savingSku, setSavingSku] = useState(false);

  async function handleQuickAddSku(e: React.FormEvent) {
    e.preventDefault();
    if (!skuCode.trim() || !skuName.trim()) return;
    setSavingSku(true);
    try {
      const created = await addProduct({
        code: skuCode,
        name: skuName,
        unit: skuUnit,
        packSize: skuPackSize,
        basePrice: Number(skuPrice) || 0,
        moq: Math.max(1, Number(skuMoq) || 1),
        minReadyStock: Math.max(0, Number(skuMinStock) || 0),
        readyStock: Math.max(0, Number(skuReadyStock) || 0),
        gstRate: 5,
      });
      if (!created) return;
      setSkuModalOpen(false);
      setSkuCode('');
      setSkuName('');
      setSkuSearch(created.code);
      setSkuPage(1);
    } finally {
      setSavingSku(false);
    }
  }

  const filteredProducts = useMemo(() => {
    const q = skuSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) => p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q),
    );
  }, [products, skuSearch]);

  const totalSkuPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));
  const safeSkuPage = Math.min(skuPage, totalSkuPages);
  const pagedProducts = useMemo(() => {
    const start = (safeSkuPage - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredProducts, safeSkuPage]);

  const [partyModalOpen, setPartyModalOpen] = useState(false);
  const [newPartyName, setNewPartyName] = useState('');
  const [newPartyType, setNewPartyType] = useState('Cafe');
  const [newPartyCity, setNewPartyCity] = useState('Lucknow');
  const [newPartyArea, setNewPartyArea] = useState('');
  const [newPartyContact, setNewPartyContact] = useState('');
  const [newPartyPhone, setNewPartyPhone] = useState('');
  const [savingParty, setSavingParty] = useState(false);

  async function handleQuickAddParty(e: React.FormEvent) {
    e.preventDefault();
    if (!newPartyName.trim()) return;
    setSavingParty(true);
    try {
      const created = await addParty({
        name: newPartyName.trim(),
        businessType: newPartyType,
        city: newPartyCity.trim() || 'Lucknow',
        area: newPartyArea.trim() || '-',
        contactName: newPartyContact.trim() || 'Manager',
        phone: newPartyPhone.trim(),
        creditDays: 7,
        usualCadenceDays: 7,
        dispatchPreference:
          (newPartyCity.trim() || 'Lucknow') === 'Lucknow'
            ? 'Local delivery'
            : `Bus - ${newPartyCity.trim()}`,
      });
      if (!created) return;
      setPartyId(created.id);
      setChargesEdited(false);
      setPartyModalOpen(false);
      setNewPartyName('');
      setNewPartyArea('');
      setNewPartyContact('');
      setNewPartyPhone('');
    } finally {
      setSavingParty(false);
    }
  }

  const showPricing = can('pricing') !== 'none';
  const canCreateOrder = can('orders') === 'full' || can('orders') === 'city';

  const initialPartyId = searchParams.get('party') ?? '';
  const [step, setStep] = useState<1 | 2 | 3 | 4>(initialPartyId ? 2 : 1);
  const [partyId, setPartyId] = useState<string>(
    initialPartyId && visibleParties.some((p) => p.id === initialPartyId)
      ? initialPartyId
      : visibleParties[0]?.id ?? '',
  );
  const [via, setVia] = useState<Order['via']>('WhatsApp');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [packagingCharge, setPackagingCharge] = useState<number>(0);
  const [transportCharge, setTransportCharge] = useState<number>(0);
  const [otherCharges, setOtherCharges] = useState<number>(0);
  const [chargesEdited, setChargesEdited] = useState(false);

  const tomorrowIso = useMemo(() => {
    const d = new Date(Date.now() + 86400000);
    return d.toISOString().slice(0, 10);
  }, []);
  const [neededBy, setNeededBy] = useState<string>(tomorrowIso);
  const [notes, setNotes] = useState<string>('');
  const [confirmBelowMoq, setConfirmBelowMoq] = useState<boolean>(false);

  const selectedParty = getParty(partyId);

  const lastPartyOrder = useMemo(() => {
    if (!partyId) return undefined;
    return visibleOrders.find((o) => o.partyId === partyId);
  }, [partyId, visibleOrders]);

  const activeLines = useMemo(() => {
    return products
      .map((product) => {
        const qty = quantities[product.id] ?? 0;
        if (qty <= 0) return null;
        const eff = partyId
          ? getEffectiveRate(partyId, product.id)
          : {
              rate: product.basePrice,
              isCustom: false,
              pkgPerUnit: 0,
              transportDefault: 0,
            };
        const belowMoq = qty < product.moq;
        const shortStock = qty > product.readyStock;
        return {
          product,
          qty,
          ...eff,
          belowMoq,
          shortStock,
          lineTotal: qty * eff.rate,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [products, quantities, partyId, getEffectiveRate]);

  // Auto-compute default packaging & transport charges from rate card or city/qty defaults unless manually edited
  useEffect(() => {
    if (chargesEdited || !partyId) return;
    let pkg = 0;
    let trn = 0;
    let totalQty = 0;
    for (const line of activeLines) {
      totalQty += line.qty;
      pkg += line.pkgPerUnit * line.qty;
      if (line.transportDefault > trn) trn = line.transportDefault;
    }
    if (pkg === 0 && totalQty > 0) {
      pkg = totalQty * 5; // Default ₹5/unit cold-box packaging estimate
    }
    if (trn === 0 && activeLines.length > 0) {
      const pref = (selectedParty?.dispatchPreference ?? '').toLowerCase();
      trn = pref.includes('bus') || pref.includes('train') ? 450 : 150;
    }
    setPackagingCharge(pkg);
    setTransportCharge(trn);
  }, [activeLines, partyId, chargesEdited, selectedParty]);

  const estimatedCogs = useMemo(
    () => activeLines.reduce((acc, l) => acc + getRecipeCost(l.product.id).totalCost * l.qty, 0),
    [activeLines, getRecipeCost],
  );

  const anyBelowMoq = activeLines.some((l) => l.belowMoq);

  const summary = useMemo(() => {
    const itemsSubtotal = activeLines.reduce((acc, l) => acc + l.lineTotal, 0);
    const taxable = itemsSubtotal + packagingCharge + transportCharge + otherCharges;
    const gst = Math.round(taxable * 0.05);
    return {
      itemsSubtotal,
      taxable,
      gst,
      total: taxable + gst,
    };
  }, [activeLines, packagingCharge, transportCharge, otherCharges]);

  if (!canCreateOrder) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 text-center">
        <ShoppingBag className="mx-auto mb-3 h-10 w-10 text-[var(--mut)]" />
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">
          Order entry restricted
        </h2>
        <p className="mt-1 text-sm text-[var(--mut)]">
          Your current role has view-only or non-order access. Switch to Owner, Sales Desk, or Sales
          Rep to create a new order.
        </p>
        <Link
          to="/orders"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[var(--pri)] px-4 py-2 text-sm font-semibold text-white"
        >
          Back to Orders
        </Link>
      </div>
    );
  }

  function handleRepeatLastOrder() {
    if (!lastPartyOrder) return;
    const next: Record<string, number> = {};
    for (const item of lastPartyOrder.items) {
      next[item.productId] = item.qty;
    }
    setQuantities(next);
    setChargesEdited(false);
    setConfirmBelowMoq(false);
    showToast(`Loaded ${lastPartyOrder.items.length} items from ${lastPartyOrder.orderNo}`);
  }

  function updateQty(productId: string, raw: string) {
    const parsed = Math.max(0, Math.floor(Number(raw) || 0));
    setQuantities((prev) => ({ ...prev, [productId]: parsed }));
    setConfirmBelowMoq(false);
  }

  function handleSubmit() {
    if (!partyId || activeLines.length === 0) return;
    if (anyBelowMoq && !confirmBelowMoq) {
      showToast('Please confirm the below-MOQ override before placing the order.');
      return;
    }
    const created = createOrder({
      partyId,
      via,
      neededBy,
      notes: notes.trim() || undefined,
      packagingCharge,
      transportCharge,
      otherCharges,
      lines: activeLines.map((l) => ({ productId: l.product.id, qty: l.qty })),
    });
    navigate(`/order/${created.id}`);
  }

  const steps = [
    { num: 1 as const, label: 'Party & Channel' },
    { num: 2 as const, label: 'Items & MOQ' },
    { num: 3 as const, label: 'Charges & Date' },
    { num: 4 as const, label: 'Review & Place' },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--mut)] hover:text-[var(--ink)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Orders Board
          </Link>
          <h1 className="mt-1 font-display text-2xl font-bold text-[var(--ink)]">
            New B2B Order
          </h1>
          <p className="text-sm text-[var(--mut)]">
            Customer-specific rate cards, live MOQ alerts, and segregated charges.
          </p>
        </div>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-2 sm:grid-cols-4">
        {steps.map((s) => {
          const active = step === s.num;
          const done = step > s.num;
          return (
            <button
              key={s.num}
              type="button"
              onClick={() => {
                if (s.num === 1 || partyId) setStep(s.num);
              }}
              className={`flex items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                active
                  ? 'bg-[var(--pri)] text-white shadow-sm'
                  : done
                    ? 'bg-[var(--pis-50)] text-[var(--pis)]'
                    : 'text-[var(--mut)] hover:bg-[var(--bg2)]'
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                  active
                    ? 'bg-white/20 text-white'
                    : done
                      ? 'bg-[var(--pis)] text-white'
                      : 'bg-[var(--bg2)] text-[var(--mut)]'
                }`}
              >
                {done ? <Check className="h-3 w-3" /> : s.num}
              </span>
              <span className="truncate">{s.label}</span>
            </button>
          );
        })}
      </div>

      {/* Step 1: Party & Channel */}
      {step === 1 && (
        <div className="space-y-5 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
                Select Party ({visibleParties.length} accessible)
              </label>
              <button
                type="button"
                onClick={() => setPartyModalOpen(true)}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-1.5 text-xs font-bold text-[var(--pri)] transition hover:border-[var(--pri)] hover:bg-[var(--pri-50)]/40"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Party
              </button>
            </div>
            <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
              {visibleParties.map((p) => {
                const selected = p.id === partyId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setPartyId(p.id);
                      setChargesEdited(false);
                    }}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      selected
                        ? 'border-[var(--pri)] bg-[var(--pri-50)]/60 ring-1 ring-[var(--pri)]'
                        : 'border-[var(--line)] bg-[var(--bg)] hover:border-[var(--line2)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[var(--ink)]">
                          {getPartyDisplayName(p)}
                        </p>
                        <p className="text-xs text-[var(--mut)]">
                          {p.city} · {p.area} · {p.businessType}
                        </p>
                      </div>
                      <span className="rounded-full bg-[var(--bg2)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--ink2)]">
                        {p.code}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-[var(--ink2)]">
                      Dispatch: <span className="font-medium">{p.dispatchPreference}</span> · Credit{' '}
                      {p.creditDays}d
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
              Order Channel
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {CHANNELS.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setVia(ch)}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                    via === ch
                      ? 'border-[var(--pri)] bg-[var(--pri)] text-white'
                      : 'border-[var(--line)] bg-[var(--bg)] text-[var(--ink2)] hover:border-[var(--line2)]'
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              disabled={!partyId}
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--pri)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--pri-d)] disabled:opacity-50"
            >
              Continue to Items
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Items & MOQ */}
      {step === 2 && (
        <div className="space-y-4 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-[var(--ink)]">
                Items for {getPartyDisplayName(selectedParty)}
              </h2>
              <p className="text-xs text-[var(--mut)]">
                Enter quantities in each SKU&apos;s billing unit. MOQ warnings trigger live.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSkuModalOpen(true)}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-1.5 text-xs font-bold text-[var(--pri)] transition hover:border-[var(--pri)] hover:bg-[var(--pri-50)]/40"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Product
              </button>
              {lastPartyOrder && (
                <button
                  type="button"
                  onClick={handleRepeatLastOrder}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--pri)]"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[var(--pri)]" />
                  Repeat last order ({lastPartyOrder.orderNo})
                </button>
              )}
            </div>
          </div>

          {/* Search SKU */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mut)]" />
            <input
              type="text"
              value={skuSearch}
              onChange={(e) => {
                setSkuSearch(e.target.value);
                setSkuPage(1);
              }}
              placeholder="Search product by name or SKU code..."
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] py-2 pl-9 pr-3 text-sm text-[var(--ink)] focus:border-[var(--pri)] focus:outline-none"
            />
          </div>

          {anyBelowMoq && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[var(--amb)]/40 bg-[var(--amb-50)] p-3 text-xs text-[var(--amb)]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-bold">Below MOQ detected</p>
                <p className="mt-0.5 text-[var(--ink2)]">
                  One or more SKUs are below minimum order quantity. You can still place the order
                  with an explicit override confirmation in Step 4.
                </p>
              </div>
            </div>
          )}

          <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--bg2)] text-xs font-semibold uppercase tracking-wider text-[var(--mut)]">
                <tr>
                  <th className="px-3.5 py-2.5">SKU</th>
                  <th className="px-3.5 py-2.5">MOQ</th>
                  <th className="px-3.5 py-2.5">Ready Stock</th>
                  {showPricing && <th className="px-3.5 py-2.5">Rate</th>}
                  <th className="px-3.5 py-2.5 w-32">Order Qty</th>
                  {showPricing && <th className="px-3.5 py-2.5 text-right">Line Total</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)] bg-[var(--card)]">
                {filteredProducts.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-xs text-[var(--mut)]">
                      {products.length === 0 ? (
                        <>
                          No SKUs found.{' '}
                          <button
                            type="button"
                            onClick={() => setSkuModalOpen(true)}
                            className="font-semibold text-[var(--pri)] hover:underline"
                          >
                            + Add Product / SKU
                          </button>
                        </>
                      ) : (
                        'No products match your search.'
                      )}
                    </td>
                  </tr>
                )}
                {pagedProducts.map((product) => {
                  const qty = quantities[product.id] ?? 0;
                  const eff = partyId
                    ? getEffectiveRate(partyId, product.id)
                    : { rate: product.basePrice, isCustom: false, pkgPerUnit: 0, transportDefault: 0 };
                  const belowMoq = qty > 0 && qty < product.moq;
                  const shortStock = qty > product.readyStock;
                  return (
                    <tr key={product.id} className={qty > 0 ? 'bg-[var(--pri-50)]/25' : ''}>
                      <td className="px-3.5 py-3">
                        <p className="font-semibold text-[var(--ink)]">{product.name}</p>
                        <p className="text-xs text-[var(--mut)]">
                          {product.code} · {product.packSize}
                        </p>
                        {belowMoq && (
                          <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[var(--amb-50)] px-2 py-0.5 text-[11px] font-semibold text-[var(--amb)]">
                            <AlertTriangle className="h-3 w-3" />
                            Below MOQ ({product.moq} {product.unit})
                          </span>
                        )}
                        {shortStock && (
                          <span className="ml-1 mt-1 inline-flex items-center gap-1 rounded-full bg-[var(--rose-50)] px-2 py-0.5 text-[11px] font-semibold text-[var(--rose)]">
                            Short stock ({product.readyStock} ready)
                          </span>
                        )}
                      </td>
                      <td className="px-3.5 py-3 font-mono text-xs text-[var(--ink2)]">
                        {product.moq} {product.unit}
                      </td>
                      <td className="px-3.5 py-3 font-mono text-xs text-[var(--ink2)]">
                        {product.readyStock} {product.unit}
                      </td>
                      {showPricing && (
                        <td className="px-3.5 py-3">
                          <span className="font-mono font-semibold text-[var(--ink)]">
                            {formatINR(eff.rate)}
                          </span>
                          <span className="text-xs text-[var(--mut)]">/{product.unit}</span>
                          {eff.isCustom && (
                            <span className="ml-1.5 rounded-full bg-[var(--pis-50)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--pis)]">
                              Custom
                            </span>
                          )}
                        </td>
                      )}
                      <td className="px-3.5 py-3">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={0}
                            value={qty || ''}
                            placeholder="0"
                            onChange={(e) => updateQty(product.id, e.target.value)}
                            className="w-20 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 font-mono text-sm text-[var(--ink)] focus:border-[var(--pri)] focus:outline-none"
                          />
                          <span className="text-xs text-[var(--mut)]">{product.unit}</span>
                        </div>
                      </td>
                      {showPricing && (
                        <td className="px-3.5 py-3 text-right font-mono font-semibold text-[var(--ink)]">
                          {qty > 0 ? formatINR(qty * eff.rate) : '—'}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination (3 products per page) */}
          {filteredProducts.length > ITEMS_PER_PAGE && (
            <div className="flex items-center justify-between text-xs text-[var(--mut)]">
              <span>
                Page {safeSkuPage} of {totalSkuPages} ({filteredProducts.length} products)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safeSkuPage <= 1}
                  onClick={() => setSkuPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-[var(--line)] px-3 py-1 font-semibold text-[var(--ink)] disabled:opacity-40"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={safeSkuPage >= totalSkuPages}
                  onClick={() => setSkuPage((p) => Math.min(totalSkuPages, p + 1))}
                  className="rounded-lg border border-[var(--line)] px-3 py-1 font-semibold text-[var(--ink)] disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] px-4 py-2 text-sm font-semibold text-[var(--ink2)] hover:bg-[var(--bg2)]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
            <button
              type="button"
              disabled={activeLines.length === 0}
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--pri)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--pri-d)] disabled:opacity-50"
            >
              Continue ({activeLines.length} SKUs)
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Charges & Needed By */}
      {step === 3 && (
        <div className="space-y-5 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[var(--ink)]">
                Segregated Charges &amp; Delivery Date
              </h2>
              <p className="text-xs text-[var(--mut)]">
                Packaging (₹5/unit default or party rate) &amp; transport (₹150 local / ₹450
                outstation) stay separated from item subtotals.
              </p>
            </div>
            {showPricing && (
              <button
                type="button"
                onClick={() => setChargesEdited(false)}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--pri)] hover:border-[var(--pri)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Auto-Calculate
              </button>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink2)]">Needed By</label>
              <input
                type="date"
                value={neededBy}
                onChange={(e) => setNeededBy(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--pri)] focus:outline-none"
              />
            </div>

            {showPricing && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">
                    Packaging Charge (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={packagingCharge}
                    onChange={(e) => {
                      setChargesEdited(true);
                      setPackagingCharge(Math.max(0, Number(e.target.value) || 0));
                    }}
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--pri)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">
                    Transportation Charge (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={transportCharge}
                    onChange={(e) => {
                      setChargesEdited(true);
                      setTransportCharge(Math.max(0, Number(e.target.value) || 0));
                    }}
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--pri)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">
                    Other / Cold-Pack Charge (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={otherCharges}
                    onChange={(e) => {
                      setChargesEdited(true);
                      setOtherCharges(Math.max(0, Number(e.target.value) || 0));
                    }}
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--pri)] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--ink2)]">
                      Items Subtotal: <strong className="font-mono text-[var(--ink)]">{formatINR(summary.itemsSubtotal)}</strong>
                      {' · '}Est. BOM COGS: <strong className="font-mono text-[var(--ink)]">{formatINR(estimatedCogs)}</strong>
                      {' · '}Pkg + Transport: <strong className="font-mono text-[var(--ink)]">{formatINR(packagingCharge + transportCharge + otherCharges)}</strong>
                    </span>
                    <span className="font-bold text-[var(--pis)]">
                      Est. Gross Profit: {formatINR(summary.itemsSubtotal - estimatedCogs)}
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--ink2)]">
              Order / Dispatch Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Thermocol box + 2 gel packs, call before reaching Charbagh..."
              className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--pri)] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] px-4 py-2 text-sm font-semibold text-[var(--ink2)] hover:bg-[var(--bg2)]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--pri)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--pri-d)]"
            >
              Review Order
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Review & Place */}
      {step === 4 && (
        <div className="space-y-5 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line)] pb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
                Order Summary
              </p>
              <h2 className="mt-0.5 font-display text-lg font-bold text-[var(--ink)]">
                {getPartyDisplayName(selectedParty)}
              </h2>
              <p className="text-xs text-[var(--mut)]">
                Channel: {via} · Needed by: {neededBy}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--teal-50)] px-3 py-1 text-xs font-semibold text-[var(--teal)]">
              <PackageCheck className="h-3.5 w-3.5" />
              {activeLines.length} SKUs
            </span>
          </div>

          <div className="divide-y divide-[var(--line)] rounded-xl border border-[var(--line)]">
            {activeLines.map((l) => (
              <div key={l.product.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <div>
                  <p className="font-semibold text-[var(--ink)]">
                    {l.product.name}{' '}
                    <span className="font-mono text-xs text-[var(--mut)]">
                      ({l.qty} {l.product.unit})
                    </span>
                  </p>
                  {l.belowMoq && (
                    <span className="text-[11px] font-semibold text-[var(--amb)]">
                      Below MOQ ({l.product.moq} {l.product.unit})
                    </span>
                  )}
                </div>
                {showPricing && (
                  <span className="font-mono font-semibold text-[var(--ink)]">
                    {formatINR(l.lineTotal)}
                  </span>
                )}
              </div>
            ))}
          </div>

          {showPricing && (
            <div className="space-y-1.5 rounded-xl bg-[var(--bg2)] p-4 text-sm">
              <div className="flex justify-between text-[var(--ink2)]">
                <span>Items Subtotal</span>
                <span className="font-mono">{formatINR(summary.itemsSubtotal)}</span>
              </div>
              <div className="flex justify-between text-[var(--ink2)]">
                <span>Packaging Charge</span>
                <span className="font-mono">{formatINR(packagingCharge)}</span>
              </div>
              <div className="flex justify-between text-[var(--ink2)]">
                <span>Transportation Charge</span>
                <span className="font-mono">{formatINR(transportCharge)}</span>
              </div>
              {otherCharges > 0 && (
                <div className="flex justify-between text-[var(--ink2)]">
                  <span>Other Charges</span>
                  <span className="font-mono">{formatINR(otherCharges)}</span>
                </div>
              )}
              <div className="flex justify-between text-[var(--ink2)]">
                <span>GST (5%)</span>
                <span className="font-mono">{formatINR(summary.gst)}</span>
              </div>
              <div className="flex justify-between border-t border-[var(--line)] pt-2 text-base font-bold text-[var(--ink)]">
                <span>Grand Total</span>
                <span className="font-mono">{formatINR(summary.total)}</span>
              </div>
            </div>
          )}

          {anyBelowMoq && (
            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--amb)]/40 bg-[var(--amb-50)] p-3.5 text-xs text-[var(--ink)]">
              <input
                type="checkbox"
                checked={confirmBelowMoq}
                onChange={(e) => setConfirmBelowMoq(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[var(--amb)]"
              />
              <span>
                <strong className="text-[var(--amb)]">Below-MOQ Override:</strong> I confirm this
                order is intentionally below minimum order quantity and should be flagged on the
                Orders Board.
              </span>
            </label>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] px-4 py-2 text-sm font-semibold text-[var(--ink2)] hover:bg-[var(--bg2)]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
            <button
              type="button"
              disabled={anyBelowMoq && !confirmBelowMoq}
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--pis)] px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-95 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              Place Order
            </button>
          </div>
        </div>
      )}

      {partyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[var(--ink)]">
                Quick Add Party
              </h3>
              <button
                type="button"
                onClick={() => setPartyModalOpen(false)}
                className="rounded-lg p-1 text-[var(--mut)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleQuickAddParty} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">
                  Party / Business Name
                </label>
                <input
                  type="text"
                  required
                  value={newPartyName}
                  onChange={(e) => setNewPartyName(e.target.value)}
                  placeholder="e.g. Royal Kunafa Cafe"
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">Type</label>
                  <select
                    value={newPartyType}
                    onChange={(e) => setNewPartyType(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
                  >
                    <option value="Cafe">Cafe</option>
                    <option value="Restaurant">Restaurant</option>
                    <option value="Bakery">Bakery</option>
                    <option value="Caterer">Caterer</option>
                    <option value="Distributor">Distributor</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">City</label>
                  <input
                    type="text"
                    required
                    value={newPartyCity}
                    onChange={(e) => setNewPartyCity(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">Area</label>
                  <input
                    type="text"
                    value={newPartyArea}
                    onChange={(e) => setNewPartyArea(e.target.value)}
                    placeholder="e.g. Gomti Nagar"
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">
                    Contact Name
                  </label>
                  <input
                    type="text"
                    value={newPartyContact}
                    onChange={(e) => setNewPartyContact(e.target.value)}
                    placeholder="e.g. Manager"
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">
                  WhatsApp / Phone
                </label>
                <input
                  type="text"
                  value={newPartyPhone}
                  onChange={(e) => setNewPartyPhone(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPartyModalOpen(false)}
                  className="rounded-xl border border-[var(--line)] px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingParty}
                  className="rounded-xl bg-[var(--pri)] px-4 py-2 text-xs font-bold text-white disabled:opacity-60"
                >
                  {savingParty ? 'Saving...' : 'Save & Select Party'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {skuModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[var(--ink)]">
                Quick Add Product / SKU
              </h3>
              <button
                type="button"
                onClick={() => setSkuModalOpen(false)}
                className="rounded-lg p-1 text-[var(--mut)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleQuickAddSku} className="space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">SKU Code</label>
                  <input
                    type="text"
                    required
                    value={skuCode}
                    onChange={(e) => setSkuCode(e.target.value)}
                    placeholder="e.g. PST"
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm uppercase"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-[var(--ink2)]">
                    Product Name
                  </label>
                  <input
                    type="text"
                    required
                    value={skuName}
                    onChange={(e) => setSkuName(e.target.value)}
                    placeholder="e.g. Pistachio Kunafa"
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">Unit</label>
                  <select
                    value={skuUnit}
                    onChange={(e) => setSkuUnit(e.target.value as Product['unit'])}
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
                  >
                    <option value="pc">pc</option>
                    <option value="tray">tray</option>
                    <option value="kg">kg</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">Pack Size</label>
                  <input
                    type="text"
                    value={skuPackSize}
                    onChange={(e) => setSkuPackSize(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">
                    Base Price (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={skuPrice}
                    onChange={(e) => setSkuPrice(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">MOQ</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={skuMoq}
                    onChange={(e) => setSkuMoq(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">Min Stock</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={skuMinStock}
                    onChange={(e) => setSkuMinStock(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">Ready Qty</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={skuReadyStock}
                    onChange={(e) => setSkuReadyStock(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSkuModalOpen(false)}
                  className="rounded-xl border border-[var(--line)] px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSku}
                  className="rounded-xl bg-[var(--pri)] px-4 py-2 text-xs font-bold text-white disabled:opacity-60"
                >
                  {savingSku ? 'Saving...' : 'Save SKU'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
