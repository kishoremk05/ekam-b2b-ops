import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../app/AuthContext';
import { supabase } from './supabase';
import type {
  AiOrderDraft,
  Complaint,
  DispatchInfo,
  EscalationInstance,
  EscalationRule,
  ExpenseRecord,
  FinishedStockLot,
  FreezerLog,
  Invoice,
  Lead,
  LeadStage,
  Order,
  OrderStage,
  Party,
  PartyRate,
  PaymentRecord,
  Product,
  ProductionEntry,
  PurchaseBill,
  PurchaseBillItem,
  RawMaterial,
  Recipe,
  StockAuditEntry,
  StockAuditItem,
  WhatsappMessage,
} from '../types/erp';

export const STAGE_LABELS: Record<OrderStage, string> = {
  0: 'Received',
  1: 'Confirmed',
  2: 'Packed',
  3: 'Dispatched',
  4: 'Delivered',
};

interface CreateOrderInput {
  partyId: string;
  via: Order['via'];
  neededBy: string;
  notes?: string;
  packagingCharge: number;
  transportCharge: number;
  otherCharges: number;
  lines: { productId: string; qty: number }[];
}

interface AddPartyInput {
  name: string;
  businessType: string;
  city: string;
  area: string;
  contactName: string;
  phone: string;
  creditDays: number;
  usualCadenceDays: number;
  dispatchPreference: string;
  customRates?: Record<string, number>;
}

interface EnterProductionInput {
  productId: string;
  qtyProduced: number;
  qtyRejected?: number;
  actorName?: string;
}

interface LogFreezerInput {
  unitName: string;
  tempC: number;
  actorName?: string;
  notes?: string;
}

interface PackOrderInput {
  orderId: string;
  boxesCount: number;
  gelPacksCount: number;
  lotAllocations: { lotId: string; productId: string; qty: number }[];
  actorName?: string;
}

interface DispatchOrderInput {
  orderId: string;
  mode: DispatchInfo['mode'];
  operatorName: string;
  vehicleNo: string;
  lrReceiptNo?: string;
  etaText?: string;
  roomTempHours?: number;
  actorName?: string;
}

interface RecordPurchaseBillInput {
  billNo: string;
  supplierName: string;
  paymentMode: PurchaseBill['paymentMode'];
  isPaid: boolean;
  fileName?: string;
  items: PurchaseBillItem[];
}

interface RecordPaymentInput {
  invoiceId: string;
  amount: number;
  mode: PaymentRecord['mode'];
  referenceNo?: string;
  screenshotName?: string;
}

interface AddExpenseInput {
  category: ExpenseRecord['category'];
  description: string;
  amount: number;
  mode: ExpenseRecord['mode'];
}

interface ErpStoreValue {
  isLoadingData: boolean;
  refreshAll: () => Promise<void>;
  products: Product[];
  parties: Party[];
  visibleParties: Party[];
  partyRates: PartyRate[];
  orders: Order[];
  visibleOrders: Order[];
  rawMaterials: RawMaterial[];
  recipes: Recipe[];
  lots: FinishedStockLot[];
  productionEntries: ProductionEntry[];
  freezerLogs: FreezerLog[];
  invoices: Invoice[];
  visibleInvoices: Invoice[];
  purchaseBills: PurchaseBill[];
  stockAudits: StockAuditEntry[];
  payments: PaymentRecord[];
  expenses: ExpenseRecord[];
  visibleMessages: WhatsappMessage[];
  visibleDrafts: AiOrderDraft[];
  visibleComplaints: Complaint[];
  visibleLeads: Lead[];
  escalationRules: EscalationRule[];
  escalations: EscalationInstance[];
  getProduct: (id: string) => Product | undefined;
  getParty: (id: string) => Party | undefined;
  getRawMaterial: (id: string) => RawMaterial | undefined;
  getInvoice: (id: string) => Invoice | undefined;
  getOrderInvoice: (orderId: string) => Invoice | undefined;
  getRecipeForProduct: (productId: string) => Recipe | undefined;
  getRecipeCost: (productId: string) => {
    materialCost: number;
    overhead: number;
    totalCost: number;
    grossMarginPct: number;
  };
  getDailyTarget: (productId: string) => {
    openDemand: number;
    readyStock: number;
    minReadyStock: number;
    target: number;
  };
  getPartyDisplayName: (party?: Party) => string;
  getEffectiveRate: (partyId: string, productId: string) => { rate: number; isCustom: boolean; pkgPerUnit: number; transportDefault: number };
  addParty: (input: AddPartyInput) => Promise<Party | null>;
  addProduct: (input: {
    code: string;
    name: string;
    unit: Product['unit'];
    packSize: string;
    basePrice: number;
    moq: number;
    minReadyStock: number;
    readyStock: number;
    gstRate: number;
  }) => Promise<Product | null>;
  restockProduct: (input: {
    productId: string;
    qtyToAdd: number;
    minReadyStock?: number;
    shelfDays?: number;
  }) => Promise<boolean>;
  addRawMaterial: (input: {
    code: string;
    name: string;
    unit: RawMaterial['unit'];
    currentStock: number;
    latestRate: number;
    reorderLevel: number;
  }) => Promise<RawMaterial | null>;
  upsertPartyRate: (partyId: string, productId: string, customRate: number, pkgPerUnit?: number, transportOrder?: number) => void;
  applyFlatDiscount: (partyId: string, discountPct: number) => void;
  createOrder: (input: CreateOrderInput) => Order;
  advanceOrderStage: (orderId: string) => Promise<boolean>;
  getOrderByToken: (token: string) => Order | undefined;
  enterProduction: (input: EnterProductionInput) => ProductionEntry | null;
  createRecipeForProduct: (productId: string, overheadPerUnit?: number) => Promise<Recipe | null>;
  addRecipeItem: (recipeId: string, rawMaterialId: string, qtyPerUnit: number) => Promise<boolean>;
  removeRecipeItem: (recipeId: string, rawMaterialId: string) => Promise<boolean>;
  updateRecipeItem: (recipeId: string, rawMaterialId: string, qtyPerUnit: number) => void;
  updateRecipeOverhead: (recipeId: string, overheadPerUnit: number) => void;
  logFreezerTemp: (input: LogFreezerInput) => void;
  packOrder: (input: PackOrderInput) => void;
  dispatchOrder: (input: DispatchOrderInput) => Invoice | null;
  recordPurchaseBill: (input: RecordPurchaseBillInput) => Promise<PurchaseBill | null>;
  markBillPaid: (billId: string) => void;
  submitStockAudit: (counts: Record<string, number>) => StockAuditEntry;
  recordPayment: (input: RecordPaymentInput) => void;
  addExpense: (input: AddExpenseInput) => Promise<boolean>;
  simulateIncomingMessage: (partyId: string, body: string) => Promise<boolean>;
  sendWhatsappReply: (partyId: string, body: string) => void;
  convertAiDraftToOrder: (draftId: string) => Order | null;
  dismissAiDraft: (draftId: string) => void;
  updateComplaintStatus: (id: string, status: Complaint['status'], resolutionNote?: string) => void;
  getPartyRadarStatus: (partyId: string) => {
    status: 'on_track' | 'due' | 'late' | 'risk';
    daysSinceLast: number;
    cadenceDays: number;
  };
  sendReorderReminder: (partyId: string) => void;
  addLead: (input: { name: string; businessType: string; city: string; area: string; contactName: string; phone: string; source: string }) => Promise<boolean>;
  advanceLeadStage: (leadId: string, stage: LeadStage) => void;
  convertLeadToParty: (leadId: string) => Promise<Party | null>;
  toggleEscalationRule: (ruleId: string) => void;
  updateEscalationStatus: (id: string, status: EscalationInstance['status']) => void;
  askEkamQuery: (question: string) => string;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const ErpContext = createContext<ErpStoreValue | null>(null);

export const ErpProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, can, logAccess, isAuthenticated } = useAuth();
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [partyRates, setPartyRates] = useState<PartyRate[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [rawMaterials, setRawMaterials] = useState<RawMaterial[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [lots, setLots] = useState<FinishedStockLot[]>([]);
  const [productionEntries, setProductionEntries] = useState<ProductionEntry[]>([]);
  const [freezerLogs, setFreezerLogs] = useState<FreezerLog[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [purchaseBills, setPurchaseBills] = useState<PurchaseBill[]>([]);
  const [stockAudits, setStockAudits] = useState<StockAuditEntry[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [waMessages, setWaMessages] = useState<WhatsappMessage[]>([]);
  const [aiDrafts, setAiDrafts] = useState<AiOrderDraft[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [escalationRules, setEscalationRules] = useState<EscalationRule[]>([]);
  const [escalations, setEscalations] = useState<EscalationInstance[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage((cur) => (cur === msg ? null : cur)), 3400);
  };

  const refreshAll = useCallback(async () => {
    if (!supabase || !isAuthenticated) return;
    setIsLoadingData(true);
    try {
      const [
        prodRes,
        partyRes,
        privRes,
        rateRes,
        ordRes,
        ordItemRes,
        dispRes,
        rmRes,
        recRes,
        recItemRes,
        lotRes,
        peRes,
        flRes,
        invRes,
        pbRes,
        pbiRes,
        audRes,
        audiRes,
        payRes,
        expRes,
        waRes,
        draftRes,
        cmpRes,
        leadRes,
        ruleRes,
        escRes,
      ] = await Promise.all([
        supabase.from('products').select('*').order('code'),
        supabase.from('parties_safe').select('*').order('created_at', { ascending: false }),
        supabase.from('parties_private').select('party_id, phone_e164'),
        supabase.from('party_rates').select('*'),
        supabase.from('orders').select('*').order('created_at', { ascending: false }),
        supabase.from('order_items').select('*'),
        supabase.from('dispatches').select('*'),
        supabase.from('raw_materials').select('*').order('code'),
        supabase.from('recipes').select('*').eq('is_active', true),
        supabase.from('recipe_items').select('*'),
        supabase.from('finished_stock_lots').select('*').order('best_before_at', { ascending: true }),
        supabase.from('production_entries').select('*').order('entered_at', { ascending: false }).limit(40),
        supabase.from('freezer_logs').select('*').order('logged_at', { ascending: false }).limit(20),
        supabase.from('invoices').select('*').order('issued_at', { ascending: false }),
        supabase.from('purchase_bills').select('*').order('created_at', { ascending: false }),
        supabase.from('purchase_bill_items').select('*'),
        supabase.from('stock_audits').select('*').order('audited_at', { ascending: false }),
        supabase.from('stock_audit_items').select('*'),
        supabase.from('payments').select('*').order('paid_at', { ascending: false }),
        supabase.from('expenses').select('*').order('created_at', { ascending: false }),
        supabase.from('whatsapp_messages').select('*').order('created_at', { ascending: true }),
        supabase.from('ai_order_drafts').select('*').order('created_at', { ascending: false }),
        supabase.from('complaints').select('*').order('created_at', { ascending: false }),
        supabase.from('leads').select('*').order('created_at', { ascending: false }),
        supabase.from('escalation_rules').select('*'),
        supabase.from('escalation_instances').select('*').order('triggered_at', { ascending: false }),
      ]);

      const lotStockByProduct = new Map<string, number>();
      for (const lot of lotRes.data ?? []) {
        const pid = lot.product_id as string;
        lotStockByProduct.set(pid, (lotStockByProduct.get(pid) ?? 0) + Number(lot.qty_remaining ?? 0));
      }

      if (prodRes.data) {
        setProducts(
          prodRes.data.map((p) => ({
            id: p.id,
            code: p.code,
            name: p.name,
            unit: (p.unit as Product['unit']) ?? 'pc',
            packSize: p.pack_size ?? '',
            basePrice: Number(p.base_price ?? 0),
            moq: Number(p.moq ?? 1),
            minReadyStock: Number(p.min_ready_stock ?? 0),
            readyStock: Number(p.ready_stock ?? lotStockByProduct.get(p.id) ?? 0),
            gstRate: Number(p.gst_rate ?? 5),
          })),
        );
      }

      const phoneByParty = new Map<string, string>();
      for (const pr of privRes.data ?? []) {
        phoneByParty.set(pr.party_id, pr.phone_e164);
      }

      if (partyRes.data) {
        setParties(
          partyRes.data.map((p) => ({
            id: p.id,
            code: p.code,
            name: p.name,
            businessType: p.business_type,
            city: p.city,
            area: p.area ?? '-',
            contactName: p.contact_name,
            phone: phoneByParty.get(p.id) ?? p.masked_phone ?? '',
            creditDays: Number(p.credit_days ?? 7),
            usualCadenceDays: Number(p.usual_cadence_days ?? 7),
            dispatchPreference: p.dispatch_preference ?? 'Local delivery',
            source: p.source ?? 'Direct',
            broughtByName: 'Team',
            since: p.created_at ? new Date(p.created_at).toLocaleDateString() : '',
          })),
        );
      }

      if (rateRes.data) {
        setPartyRates(
          rateRes.data.map((r) => ({
            partyId: r.party_id,
            productId: r.product_id,
            customRate: Number(r.custom_rate),
            packagingChargePerUnit: Number(r.packaging_charge_per_unit ?? 0),
            transportChargePerOrder: Number(r.transport_charge_per_order ?? 0),
          })),
        );
      }

      if (ordRes.data) {
        const itemsByOrder = new Map<string, Order['items']>();
        for (const it of ordItemRes.data ?? []) {
          const arr = itemsByOrder.get(it.order_id) ?? [];
          arr.push({
            productId: it.product_id,
            qty: Number(it.qty),
            unitRate: Number(it.unit_rate),
            belowMoq: Boolean(it.below_moq),
            isCustomRate: Boolean(it.is_custom_rate),
          });
          itemsByOrder.set(it.order_id, arr);
        }
        const dispByOrder = new Map<string, DispatchInfo>();
        for (const d of dispRes.data ?? []) {
          dispByOrder.set(d.order_id, {
            mode: d.mode as DispatchInfo['mode'],
            operatorName: d.operator_name,
            vehicleNo: d.vehicle_no,
            lrReceiptNo: d.lr_receipt_no ?? undefined,
            boxesCount: d.boxes_count ?? undefined,
            gelPacksCount: d.gel_packs_count ?? undefined,
            etaText: d.eta_text ?? undefined,
          });
        }
        setOrders(
          ordRes.data.map((o) => ({
            id: o.id,
            orderNo: o.order_no,
            partyId: o.party_id,
            stage: Number(o.stage) as OrderStage,
            via: (o.via as Order['via']) ?? 'WhatsApp',
            trackingToken: o.tracking_token,
            moqFlag: Boolean(o.moq_flag),
            neededBy: o.needed_by ?? 'Tomorrow',
            notes: o.notes ?? undefined,
            items: itemsByOrder.get(o.id) ?? [],
            packagingCharge: Number(o.packaging_charge ?? 0),
            transportCharge: Number(o.transport_charge ?? 0),
            otherCharges: Number(o.other_charges ?? 0),
            taxableAmount: Number(o.taxable_amount ?? o.taxable_value ?? 0),
            gstAmount: Number(o.gst_amount ?? 0),
            totalAmount: Number(o.total_amount ?? 0),
            createdAt: o.created_at ? new Date(o.created_at).toLocaleString() : '',
            events: [{ stage: Number(o.stage) as OrderStage, actorName: 'System', createdAt: o.created_at ? new Date(o.created_at).toLocaleString() : '' }],
            dispatch: dispByOrder.get(o.id),
          })),
        );
      }

      if (rmRes.data) {
        setRawMaterials(
          rmRes.data.map((rm) => ({
            id: rm.id,
            code: rm.code,
            name: rm.name,
            nameHi: rm.name_hi ?? '',
            unit: (rm.unit as RawMaterial['unit']) ?? 'kg',
            currentStock: Number(rm.current_stock ?? 0),
            latestRate: Number(rm.latest_rate ?? 0),
            reorderLevel: Number(rm.reorder_level ?? 0),
          })),
        );
      }

      if (recRes.data) {
        const itemsByRecipe = new Map<string, Recipe['items']>();
        for (const ri of recItemRes.data ?? []) {
          const arr = itemsByRecipe.get(ri.recipe_id) ?? [];
          arr.push({ rawMaterialId: ri.raw_material_id, qtyPerUnit: Number(ri.qty_per_unit) });
          itemsByRecipe.set(ri.recipe_id, arr);
        }
        setRecipes(
          recRes.data.map((r) => ({
            id: r.id,
            productId: r.product_id,
            version: Number(r.version ?? 1),
            overheadPerUnit: Number(r.overhead_per_unit ?? 0),
            items: itemsByRecipe.get(r.id) ?? [],
          })),
        );
      }

      if (lotRes.data) {
        setLots(
          lotRes.data.map((l) => {
            const diffDays = l.best_before_at
              ? Math.ceil((new Date(l.best_before_at).getTime() - Date.now()) / 86400000)
              : 45;
            return {
              id: l.id,
              productId: l.product_id,
              lotCode: l.lot_code,
              qtyInitial: Number(l.qty_initial),
              qtyRemaining: Number(l.qty_remaining),
              madeAt: l.made_at ? new Date(l.made_at).toLocaleDateString() : '',
              bestBeforeAt: l.best_before_at ? new Date(l.best_before_at).toLocaleDateString() : '',
              daysUntilExpiry: diffDays,
            };
          }),
        );
      }

      if (peRes.data) {
        setProductionEntries(
          peRes.data.map((pe) => ({
            id: pe.id,
            productId: pe.product_id,
            qtyProduced: Number(pe.qty_produced),
            qtyRejected: Number(pe.qty_rejected ?? 0),
            lotCode: pe.lot_code,
            enteredBy: pe.entered_by ?? 'Floor Staff',
            enteredAt: pe.entered_at ? new Date(pe.entered_at).toLocaleString() : '',
            dayOffset: 0,
          })),
        );
      }

      if (flRes.data) {
        setFreezerLogs(
          flRes.data.map((f) => ({
            id: f.id,
            unitName: f.unit_name,
            tempC: Number(f.temp_c),
            loggedBy: f.logged_by ?? 'Floor Staff',
            notes: f.notes ?? undefined,
            loggedAt: f.logged_at ? new Date(f.logged_at).toLocaleString() : '',
          })),
        );
      }

      if (invRes.data) {
        setInvoices(
          invRes.data.map((inv) => ({
            id: inv.id,
            invoiceNo: inv.invoice_no,
            orderId: inv.order_id,
            partyId: inv.party_id,
            placeOfSupply: inv.place_of_supply,
            isInterstate: Boolean(inv.is_interstate),
            itemsSubtotal: Number(inv.items_subtotal ?? 0),
            packagingCharge: Number(inv.packaging_charge ?? 0),
            transportCharge: Number(inv.transport_charge ?? 0),
            otherCharges: Number(inv.other_charges ?? 0),
            taxableValue: Number(inv.taxable_value ?? 0),
            cgstAmount: Number(inv.cgst_amount ?? 0),
            sgstAmount: Number(inv.sgst_amount ?? 0),
            igstAmount: Number(inv.igst_amount ?? 0),
            totalAmount: Number(inv.total_amount ?? 0),
            paidAmount: Number(inv.paid_amount ?? 0),
            status: (inv.status as Invoice['status']) ?? 'unpaid',
            issuedAt: inv.issued_at ? new Date(inv.issued_at).toLocaleString() : '',
            lotCodes: [],
          })),
        );
      }

      if (pbRes.data) {
        const pbiByBill = new Map<string, PurchaseBillItem[]>();
        for (const it of pbiRes.data ?? []) {
          const arr = pbiByBill.get(it.bill_id) ?? [];
          arr.push({
            rawMaterialId: it.raw_material_id,
            qty: Number(it.qty),
            unitRate: Number(it.unit_rate),
          });
          pbiByBill.set(it.bill_id, arr);
        }
        setPurchaseBills(
          pbRes.data.map((b) => ({
            id: b.id,
            billNo: b.bill_no,
            supplierName: b.supplier_name,
            paymentMode: b.payment_mode as PurchaseBill['paymentMode'],
            isPaid: Boolean(b.is_paid),
            fileName: b.bill_file_path ?? undefined,
            totalAmount: Number(b.total_amount ?? 0),
            billDate: b.bill_date ?? '',
            items: pbiByBill.get(b.id) ?? [],
          })),
        );
      }

      if (audRes.data) {
        const aiByAud = new Map<string, StockAuditItem[]>();
        for (const it of audiRes.data ?? []) {
          const arr = aiByAud.get(it.audit_id) ?? [];
          arr.push({
            rawMaterialId: it.raw_material_id,
            systemQty: Number(it.system_qty),
            physicalQty: Number(it.physical_qty),
            varianceQty: Number(it.variance_qty),
            varianceValue: Number(it.variance_value),
          });
          aiByAud.set(it.audit_id, arr);
        }
        setStockAudits(
          audRes.data.map((a) => ({
            id: a.id,
            auditedBy: a.audited_by,
            auditedAt: a.audited_at ? new Date(a.audited_at).toLocaleString() : '',
            totalVarianceValue: Number(a.total_variance_value ?? 0),
            items: aiByAud.get(a.id) ?? [],
          })),
        );
      }

      if (payRes.data) {
        setPayments(
          payRes.data.map((p) => ({
            id: p.id,
            invoiceId: p.invoice_id,
            partyId: p.party_id,
            amount: Number(p.amount),
            mode: p.mode as PaymentRecord['mode'],
            referenceNo: p.reference_no ?? undefined,
            screenshotName: p.screenshot_path ?? undefined,
            paidAt: p.paid_at ? new Date(p.paid_at).toLocaleString() : '',
          })),
        );
      }

      if (expRes.data) {
        setExpenses(
          expRes.data.map((e) => ({
            id: e.id,
            category: e.category as ExpenseRecord['category'],
            description: e.description,
            amount: Number(e.amount),
            mode: e.mode as ExpenseRecord['mode'],
            incurredAt: e.incurred_at ?? '',
          })),
        );
      }

      if (waRes.data) {
        setWaMessages(
          waRes.data.map((m) => ({
            id: m.id,
            partyId: m.party_id,
            direction: m.direction as 'in' | 'out',
            body: m.body,
            intent: (m.intent as WhatsappMessage['intent']) ?? 'general',
            createdAt: m.created_at ? new Date(m.created_at).toLocaleString() : '',
          })),
        );
      }

      if (draftRes.data) {
        setAiDrafts(
          draftRes.data.map((d) => ({
            id: d.id,
            messageId: d.message_id ?? '',
            partyId: d.party_id,
            items: Array.isArray(d.parsed_items) ? d.parsed_items : [],
            confidence: Number(d.confidence ?? 0.9),
            moqFlag: Boolean(d.moq_flag),
            status: (d.status as AiOrderDraft['status']) ?? 'pending',
            convertedOrderId: d.converted_order_id ?? undefined,
            createdAt: d.created_at ? new Date(d.created_at).toLocaleString() : '',
          })),
        );
      }

      if (cmpRes.data) {
        setComplaints(
          cmpRes.data.map((c) => ({
            id: c.id,
            complaintNo: c.complaint_no,
            partyId: c.party_id,
            orderId: c.order_id ?? undefined,
            lotCode: c.lot_code ?? undefined,
            routeInfo: c.route_info ?? undefined,
            category: c.category,
            description: c.description,
            severity: (c.severity as Complaint['severity']) ?? 'medium',
            status: (c.status as Complaint['status']) ?? 'open',
            assignedTo: c.assigned_to ?? 'Owner',
            slaRemainingMins: c.sla_due_at
              ? Math.max(0, Math.round((new Date(c.sla_due_at).getTime() - Date.now()) / 60000))
              : 120,
            resolutionNote: c.resolution_note ?? undefined,
            createdAt: c.created_at ? new Date(c.created_at).toLocaleString() : '',
          })),
        );
      }

      if (leadRes.data) {
        setLeads(
          leadRes.data.map((l) => ({
            id: l.id,
            name: l.name,
            businessType: l.business_type,
            city: l.city,
            area: l.area ?? '-',
            contactName: l.contact_name,
            phone: l.phone,
            source: l.source ?? 'Instagram',
            stage: (l.stage as LeadStage) ?? 'new',
            ownerName: l.owner_name ?? 'Sales',
            nextFollowup: l.next_followup_at ?? 'Tomorrow',
            sampleQtySent: Number(l.sample_qty_sent ?? 0),
            convertedPartyId: l.converted_party_id ?? undefined,
          })),
        );
      }

      if (ruleRes.data) {
        setEscalationRules(
          ruleRes.data.map((r) => ({
            id: r.id,
            name: r.name,
            triggerType: r.trigger_type,
            slaMinutes: Number(r.sla_minutes ?? 120),
            notifyRole: r.notify_role ?? 'owner',
            isActive: Boolean(r.is_active),
          })),
        );
      }

      if (escRes.data) {
        setEscalations(
          escRes.data.map((e) => ({
            id: e.id,
            entityRef: e.entity_ref,
            title: e.title,
            severity: (e.severity as EscalationInstance['severity']) ?? 'medium',
            assignedTo: e.assigned_to ?? 'Owner',
            status: (e.status as EscalationInstance['status']) ?? 'open',
            triggeredAt: e.triggered_at ? new Date(e.triggered_at).toLocaleString() : '',
          })),
        );
      }
    } finally {
      setIsLoadingData(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      void refreshAll();
    } else {
      setProducts([]);
      setParties([]);
      setOrders([]);
    }
  }, [isAuthenticated, refreshAll]);

  const visibleParties = useMemo(() => {
    if (!user.allowedCities) return parties;
    return parties.filter((p) => user.allowedCities!.includes(p.city));
  }, [parties, user.allowedCities]);

  const visibleOrders = useMemo(() => {
    if (!user.allowedCities) return orders;
    const allowedIds = new Set(visibleParties.map((p) => p.id));
    return orders.filter((o) => allowedIds.has(o.partyId));
  }, [orders, visibleParties, user.allowedCities]);

  const visibleInvoices = useMemo(() => {
    if (!user.allowedCities) return invoices;
    const allowedIds = new Set(visibleParties.map((p) => p.id));
    return invoices.filter((inv) => allowedIds.has(inv.partyId));
  }, [invoices, visibleParties, user.allowedCities]);

  const visibleMessages = useMemo(() => {
    if (!user.allowedCities) return waMessages;
    const allowedIds = new Set(visibleParties.map((p) => p.id));
    return waMessages.filter((m) => allowedIds.has(m.partyId));
  }, [waMessages, visibleParties, user.allowedCities]);

  const visibleDrafts = useMemo(() => {
    if (!user.allowedCities) return aiDrafts;
    const allowedIds = new Set(visibleParties.map((p) => p.id));
    return aiDrafts.filter((d) => allowedIds.has(d.partyId));
  }, [aiDrafts, visibleParties, user.allowedCities]);

  const visibleComplaints = useMemo(() => {
    if (!user.allowedCities) return complaints;
    const allowedIds = new Set(visibleParties.map((p) => p.id));
    return complaints.filter((c) => allowedIds.has(c.partyId));
  }, [complaints, visibleParties, user.allowedCities]);

  const visibleLeads = useMemo(() => {
    if (!user.allowedCities) return leads;
    return leads.filter((l) => user.allowedCities!.includes(l.city));
  }, [leads, user.allowedCities]);

  const getProduct = (id: string) => products.find((p) => p.id === id);
  const getParty = (id: string) => parties.find((p) => p.id === id);
  const getRawMaterial = (id: string) => rawMaterials.find((rm) => rm.id === id);
  const getInvoice = (id: string) => invoices.find((inv) => inv.id === id);
  const getOrderInvoice = (orderId: string) => invoices.find((inv) => inv.orderId === orderId);
  const getOrderByToken = (token: string) =>
    orders.find((o) => o.trackingToken.toLowerCase() === token.toLowerCase());
  const getRecipeForProduct = (productId: string) =>
    recipes.find((r) => r.productId === productId);

  const getPartyDisplayName = (party?: Party): string => {
    if (!party) return 'Unknown';
    const level = can('party_names');
    if (level === 'full') return party.name;
    if (level === 'city') {
      const parts = party.name.split(' ');
      const short = parts[0] + (parts[1] ? ` ${parts[1][0]}.` : '');
      return `${short} · ${party.city}`;
    }
    return `${party.city} customer (${party.code})`;
  };

  const getEffectiveRate = (partyId: string, productId: string) => {
    const prod = getProduct(productId);
    const custom = partyRates.find((r) => r.partyId === partyId && r.productId === productId);
    if (custom) {
      return {
        rate: custom.customRate,
        isCustom: true,
        pkgPerUnit: custom.packagingChargePerUnit,
        transportDefault: custom.transportChargePerOrder,
      };
    }
    return {
      rate: prod?.basePrice ?? 0,
      isCustom: false,
      pkgPerUnit: 0,
      transportDefault: 0,
    };
  };

  const addParty = async (input: AddPartyInput): Promise<Party | null> => {
    const tempId = crypto.randomUUID();
    const code = `C${parties.length + 13}`;
    const newParty: Party = {
      id: tempId,
      code,
      name: input.name,
      businessType: input.businessType,
      city: input.city,
      area: input.area || '-',
      contactName: input.contactName,
      phone: input.phone || '+91 98XXX XXXXX',
      creditDays: input.creditDays,
      usualCadenceDays: input.usualCadenceDays,
      dispatchPreference: input.dispatchPreference,
      source: 'Direct',
      broughtByName: user.name,
      since: 'Today',
    };

    if (supabase) {
      const { data, error } = await supabase
        .from('parties')
        .insert({
          id: tempId,
          code,
          name: input.name,
          business_type: input.businessType,
          city: input.city,
          area: input.area || '-',
          contact_name: input.contactName,
          credit_days: input.creditDays,
          usual_cadence_days: input.usualCadenceDays,
          dispatch_preference: input.dispatchPreference,
          source: 'Direct',
          brought_by: user.id || null,
        })
        .select()
        .single();

      if (error || !data) {
        showToast(`Failed to save party: ${error?.message ?? 'Permission denied'}`);
        return null;
      }

      await supabase.from('parties_private').insert({
        party_id: data.id,
        phone_e164: input.phone || '+910000000000',
      });
      if (input.customRates) {
        const rows = Object.entries(input.customRates)
          .filter(([, rate]) => rate > 0)
          .map(([productId, customRate]) => ({
            party_id: data.id,
            product_id: productId,
            custom_rate: customRate,
          }));
        if (rows.length > 0) {
          await supabase.from('party_rates').insert(rows);
        }
      }
      await refreshAll();
    } else {
      setParties((prev) => [newParty, ...prev]);
    }

    void logAccess(`Created party ${newParty.name} (${newParty.city})`);
    showToast(`${newParty.name} saved`);
    return newParty;
  };

  const addProduct = async (input: {
    code: string;
    name: string;
    unit: Product['unit'];
    packSize: string;
    basePrice: number;
    moq: number;
    minReadyStock: number;
    readyStock: number;
    gstRate: number;
  }): Promise<Product | null> => {
    const cleanCode = input.code.trim().toUpperCase();
    const cleanName = input.name.trim();
    if (!cleanCode || !cleanName) return null;

    if (supabase) {
      const { data, error } = await supabase
        .from('products')
        .insert({
          code: cleanCode,
          name: cleanName,
          unit: input.unit,
          pack_size: input.packSize.trim() || null,
          base_price: input.basePrice,
          moq: input.moq,
          min_ready_stock: input.minReadyStock,
          gst_rate: input.gstRate,
          is_active: true,
        })
        .select()
        .single();

      if (error || !data) {
        showToast(`Failed to add SKU: ${error?.message ?? 'Permission denied'}`);
        return null;
      }

      if (input.readyStock > 0) {
        await supabase.from('finished_stock_lots').insert({
          product_id: data.id,
          lot_code: `${cleanCode}-OPEN-${Date.now().toString().slice(-4)}`,
          qty_initial: input.readyStock,
          qty_remaining: input.readyStock,
          made_at: new Date().toISOString(),
          best_before_at: new Date(Date.now() + 45 * 86400_000).toISOString(),
        });
      }

      await refreshAll();
      showToast(`SKU ${cleanCode} (${cleanName}) added`);
      return {
        id: data.id,
        code: data.code,
        name: data.name,
        unit: (data.unit as Product['unit']) ?? input.unit,
        packSize: data.pack_size ?? '',
        basePrice: Number(data.base_price ?? input.basePrice),
        moq: Number(data.moq ?? input.moq),
        minReadyStock: Number(data.min_ready_stock ?? input.minReadyStock),
        readyStock: input.readyStock,
        gstRate: Number(data.gst_rate ?? input.gstRate),
      };
    }

    const created: Product = {
      id: crypto.randomUUID(),
      code: cleanCode,
      name: cleanName,
      unit: input.unit,
      packSize: input.packSize.trim(),
      basePrice: input.basePrice,
      moq: input.moq,
      minReadyStock: input.minReadyStock,
      readyStock: input.readyStock,
      gstRate: input.gstRate,
    };
    setProducts((prev) => [...prev, created]);
    showToast(`SKU ${cleanCode} (${cleanName}) added`);
    return created;
  };

  const restockProduct = async (input: {
    productId: string;
    qtyToAdd: number;
    minReadyStock?: number;
    shelfDays?: number;
  }): Promise<boolean> => {
    const prod = getProduct(input.productId);
    if (!prod) return false;
    const qty = Math.max(0, Number(input.qtyToAdd) || 0);
    const shelfDays = Math.max(1, Number(input.shelfDays) || 45);

    if (supabase) {
      if (input.minReadyStock !== undefined && input.minReadyStock !== prod.minReadyStock) {
        const { error: prodErr } = await supabase
          .from('products')
          .update({ min_ready_stock: Math.max(0, input.minReadyStock) })
          .eq('id', input.productId);
        if (prodErr) {
          showToast(`Failed to update SKU: ${prodErr.message}`);
          return false;
        }
      }

      if (qty > 0) {
        const lotCode = `${prod.code}-RST-${Date.now().toString().slice(-4)}`;
        const { error: lotErr } = await supabase.from('finished_stock_lots').insert({
          product_id: input.productId,
          lot_code: lotCode,
          qty_initial: qty,
          qty_remaining: qty,
          made_at: new Date().toISOString(),
          best_before_at: new Date(Date.now() + shelfDays * 86400_000).toISOString(),
        });
        if (lotErr) {
          showToast(`Failed to add stock lot: ${lotErr.message}`);
          return false;
        }
      }

      await refreshAll();
    } else {
      setProducts((prev) =>
        prev.map((p) =>
          p.id !== input.productId
            ? p
            : {
                ...p,
                readyStock: p.readyStock + qty,
                minReadyStock:
                  input.minReadyStock !== undefined ? input.minReadyStock : p.minReadyStock,
              },
        ),
      );
    }

    showToast(`Updated stock for ${prod.code} (+${qty} ${prod.unit})`);
    return true;
  };

  const addRawMaterial = async (input: {
    code: string;
    name: string;
    unit: RawMaterial['unit'];
    currentStock: number;
    latestRate: number;
    reorderLevel: number;
  }): Promise<RawMaterial | null> => {
    const cleanCode = input.code.trim().toUpperCase();
    const cleanName = input.name.trim();
    if (!cleanCode || !cleanName) return null;

    if (supabase) {
      const { data, error } = await supabase
        .from('raw_materials')
        .insert({
          code: cleanCode,
          name: cleanName,
          name_hi: '',
          unit: input.unit,
          current_stock: Math.max(0, Number(input.currentStock) || 0),
          latest_rate: Math.max(0, Number(input.latestRate) || 0),
          reorder_level: Math.max(0, Number(input.reorderLevel) || 0),
        })
        .select()
        .single();

      if (error || !data) {
        showToast(`Failed to add raw material: ${error?.message ?? 'Permission denied'}`);
        return null;
      }

      await refreshAll();
      showToast(`Raw material ${cleanCode} (${cleanName}) added`);
      return {
        id: data.id,
        code: data.code,
        name: data.name,
        nameHi: data.name_hi ?? '',
        unit: (data.unit as RawMaterial['unit']) ?? input.unit,
        currentStock: Number(data.current_stock ?? input.currentStock),
        latestRate: Number(data.latest_rate ?? input.latestRate),
        reorderLevel: Number(data.reorder_level ?? input.reorderLevel),
      };
    }

    const created: RawMaterial = {
      id: crypto.randomUUID(),
      code: cleanCode,
      name: cleanName,
      nameHi: '',
      unit: input.unit,
      currentStock: Math.max(0, Number(input.currentStock) || 0),
      latestRate: Math.max(0, Number(input.latestRate) || 0),
      reorderLevel: Math.max(0, Number(input.reorderLevel) || 0),
    };
    setRawMaterials((prev) => [...prev, created]);
    showToast(`Raw material ${cleanCode} (${cleanName}) added`);
    return created;
  };

  const upsertPartyRate = (
    partyId: string,
    productId: string,
    customRate: number,
    pkgPerUnit = 0,
    transportOrder = 0,
  ) => {
    setPartyRates((prev) => {
      const idx = prev.findIndex((r) => r.partyId === partyId && r.productId === productId);
      const next: PartyRate = {
        partyId,
        productId,
        customRate,
        packagingChargePerUnit: pkgPerUnit,
        transportChargePerOrder: transportOrder,
      };
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = next;
        return copy;
      }
      return [...prev, next];
    });
    if (supabase) {
      void supabase.from('party_rates').upsert({
        party_id: partyId,
        product_id: productId,
        custom_rate: customRate,
        packaging_charge_per_unit: pkgPerUnit,
        transport_charge_per_order: transportOrder,
      });
    }
    showToast('Rate card updated');
  };

  const applyFlatDiscount = (partyId: string, discountPct: number) => {
    products.forEach((p) => {
      const discounted = Math.max(1, Math.round(p.basePrice * (1 - discountPct / 100)));
      upsertPartyRate(partyId, p.id, discounted, 0, 0);
    });
    showToast(`Applied ${discountPct}% discount across ${products.length} SKUs`);
  };

  const createOrder = (input: CreateOrderInput): Order => {
    const tempId = crypto.randomUUID();
    const orderNo = `SO-${Math.floor(2150 + orders.length)}`;
    const trackingToken = Math.random().toString(36).slice(2, 10);

    const items = input.lines.map((line) => {
      const prod = getProduct(line.productId);
      const eff = getEffectiveRate(input.partyId, line.productId);
      return {
        productId: line.productId,
        qty: line.qty,
        unitRate: eff.rate,
        belowMoq: prod ? line.qty < prod.moq : false,
        isCustomRate: eff.isCustom,
      };
    });

    const moqFlag = items.some((i) => i.belowMoq);
    const itemsSubtotal = items.reduce((s, i) => s + i.qty * i.unitRate, 0);
    const taxableAmount =
      itemsSubtotal + input.packagingCharge + input.transportCharge + input.otherCharges;
    const gstAmount = Math.round(taxableAmount * 0.05);
    const totalAmount = taxableAmount + gstAmount;

    const newOrder: Order = {
      id: tempId,
      orderNo,
      partyId: input.partyId,
      stage: 0,
      via: input.via,
      trackingToken,
      moqFlag,
      neededBy: input.neededBy,
      notes: input.notes,
      items,
      packagingCharge: input.packagingCharge,
      transportCharge: input.transportCharge,
      otherCharges: input.otherCharges,
      taxableAmount,
      gstAmount,
      totalAmount,
      createdAt: 'Just now',
      events: [{ stage: 0, actorName: user.name, createdAt: 'Just now' }],
    };

    setOrders((prev) => [newOrder, ...prev]);

    if (supabase) {
      void (async () => {
        const { data } = await supabase
          .from('orders')
          .insert({
            id: tempId,
            order_no: orderNo,
            party_id: input.partyId,
            stage: 0,
            via: input.via,
            tracking_token: trackingToken,
            moq_flag: moqFlag,
            needed_by: input.neededBy,
            notes: input.notes ?? null,
            packaging_charge: input.packagingCharge,
            transport_charge: input.transportCharge,
            other_charges: input.otherCharges,
            taxable_amount: taxableAmount,
            gst_amount: gstAmount,
            total_amount: totalAmount,
          })
          .select()
          .single();

        if (data) {
          await supabase.from('order_items').insert(
            items.map((it) => ({
              order_id: data.id,
              product_id: it.productId,
              qty: it.qty,
              unit_rate: it.unitRate,
              below_moq: it.belowMoq,
              is_custom_rate: it.isCustomRate,
            })),
          );
          await refreshAll();
        }
      })();
    }

    void logAccess(`Created order ${orderNo}${moqFlag ? ' (Below MOQ)' : ''}`);
    showToast(`Order ${orderNo} created`);
    return newOrder;
  };

  const advanceOrderStage = async (orderId: string): Promise<boolean> => {
    const target = orders.find((o) => o.id === orderId);
    if (!target || target.stage >= 4) return false;
    const nextStage = (target.stage + 1) as OrderStage;

    if (nextStage === 3 && !getOrderInvoice(orderId)) {
      const party = getParty(target.partyId);
      const pref = (party?.dispatchPreference ?? '').toLowerCase();
      const mode = pref.includes('bus') ? 'Bus' : pref.includes('train') ? 'Train' : 'Local';
      dispatchOrder({
        orderId,
        mode,
        operatorName: 'Direct Dispatch',
        vehicleNo: 'N/A',
        roomTempHours: 4,
        actorName: user.name,
      });
    }

    if (supabase) {
      const { data, error } = await supabase
        .from('orders')
        .update({ stage: nextStage })
        .eq('id', orderId)
        .select('id, stage')
        .single();
      if (error || !data) {
        showToast(`Failed to update order stage: ${error?.message ?? 'Permission denied'}`);
        return false;
      }
    }
    setOrders((prev) =>
      prev.map((o) =>
        o.id !== orderId
          ? o
          : {
              ...o,
              stage: nextStage,
              events: [...o.events, { stage: nextStage, actorName: user.name, createdAt: 'Just now' }],
            },
      ),
    );
    if (nextStage === 1 || nextStage === 2) {
      const stageMsg =
        nextStage === 1
          ? `Order ${target.orderNo} is Confirmed! We are preparing your batch. Track live: ${window.location.origin}/t/${target.trackingToken}`
          : `Order ${target.orderNo} is Packed and ready for dispatch! Track live: ${window.location.origin}/t/${target.trackingToken}`;
      sendWhatsappReply(target.partyId, stageMsg);
    }
    showToast(`Order moved to ${STAGE_LABELS[nextStage]}`);
    return true;
  };

  const getRecipeCost = (productId: string) => {
    const prod = getProduct(productId);
    const recipe = getRecipeForProduct(productId);
    if (!prod || !recipe) {
      return { materialCost: 0, overhead: 0, totalCost: 0, grossMarginPct: 0 };
    }
    const materialCost = recipe.items.reduce((sum, item) => {
      const rm = getRawMaterial(item.rawMaterialId);
      return sum + (rm ? rm.latestRate * item.qtyPerUnit : 0);
    }, 0);
    const totalCost = materialCost + recipe.overheadPerUnit;
    const grossMarginPct =
      prod.basePrice > 0 ? ((prod.basePrice - totalCost) / prod.basePrice) * 100 : 0;
    return {
      materialCost: Math.round(materialCost * 100) / 100,
      overhead: recipe.overheadPerUnit,
      totalCost: Math.round(totalCost * 100) / 100,
      grossMarginPct: Math.round(grossMarginPct * 10) / 10,
    };
  };

  const getDailyTarget = (productId: string) => {
    const prod = getProduct(productId);
    if (!prod) return { openDemand: 0, readyStock: 0, minReadyStock: 0, target: 0 };
    const openDemand = orders
      .filter((o) => o.stage < 3)
      .reduce((sum, o) => {
        const line = o.items.find((i) => i.productId === productId);
        return sum + (line ? line.qty : 0);
      }, 0);
    return {
      openDemand,
      readyStock: prod.readyStock,
      minReadyStock: prod.minReadyStock,
      target: Math.max(0, prod.minReadyStock + openDemand - prod.readyStock),
    };
  };

  const enterProduction = (input: EnterProductionInput): ProductionEntry | null => {
    const prod = getProduct(input.productId);
    if (!prod || input.qtyProduced <= 0) return null;
    const actor = input.actorName || user.name;
    const lotCode = `${prod.code}-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${String(productionEntries.length + 1).padStart(2, '0')}`;
    const entry: ProductionEntry = {
      id: crypto.randomUUID(),
      productId: prod.id,
      qtyProduced: input.qtyProduced,
      qtyRejected: Math.max(0, input.qtyRejected ?? 0),
      lotCode,
      enteredBy: actor,
      enteredAt: 'Just now',
      dayOffset: 0,
    };
    setProductionEntries((prev) => [entry, ...prev]);
    setProducts((prev) =>
      prev.map((p) => (p.id === prod.id ? { ...p, readyStock: p.readyStock + input.qtyProduced } : p)),
    );
    if (supabase) {
      void (async () => {
        await supabase.rpc('enter_production', {
          p_product_id: prod.id,
          p_qty_produced: input.qtyProduced,
          p_qty_rejected: Math.max(0, input.qtyRejected ?? 0),
          p_actor_name: actor,
        });
        await refreshAll();
      })();
    }
    showToast(`+${input.qtyProduced} ${prod.unit} ${prod.name} logged`);
    return entry;
  };

  const createRecipeForProduct = async (
    productId: string,
    overheadPerUnit = 8,
  ): Promise<Recipe | null> => {
    const existing = getRecipeForProduct(productId);
    if (existing) return existing;

    if (supabase) {
      const { data, error } = await supabase
        .from('recipes')
        .insert({
          product_id: productId,
          version: 1,
          overhead_per_unit: Math.max(0, overheadPerUnit),
          is_active: true,
        })
        .select()
        .single();

      if (error || !data) {
        showToast(`Failed to create recipe: ${error?.message ?? 'Permission denied'}`);
        return null;
      }

      const created: Recipe = {
        id: data.id,
        productId: data.product_id,
        version: Number(data.version ?? 1),
        overheadPerUnit: Number(data.overhead_per_unit ?? overheadPerUnit),
        items: [],
      };
      setRecipes((prev) => [...prev, created]);
      showToast('BOM recipe created');
      return created;
    }

    const created: Recipe = {
      id: crypto.randomUUID(),
      productId,
      version: 1,
      overheadPerUnit: Math.max(0, overheadPerUnit),
      items: [],
    };
    setRecipes((prev) => [...prev, created]);
    showToast('BOM recipe created');
    return created;
  };

  const addRecipeItem = async (
    recipeId: string,
    rawMaterialId: string,
    qtyPerUnit: number,
  ): Promise<boolean> => {
    const qty = Math.max(0.001, Number(qtyPerUnit) || 0);
    if (!recipeId || !rawMaterialId || qty <= 0) return false;

    if (supabase) {
      const { error } = await supabase.from('recipe_items').upsert(
        {
          recipe_id: recipeId,
          raw_material_id: rawMaterialId,
          qty_per_unit: qty,
        },
        { onConflict: 'recipe_id,raw_material_id' },
      );
      if (error) {
        showToast(`Failed to add ingredient: ${error.message}`);
        return false;
      }
    }

    setRecipes((prev) =>
      prev.map((r) => {
        if (r.id !== recipeId) return r;
        const exists = r.items.some((it) => it.rawMaterialId === rawMaterialId);
        return {
          ...r,
          items: exists
            ? r.items.map((it) =>
                it.rawMaterialId === rawMaterialId ? { ...it, qtyPerUnit: qty } : it,
              )
            : [...r.items, { rawMaterialId, qtyPerUnit: qty }],
        };
      }),
    );
    showToast('Ingredient saved to BOM');
    return true;
  };

  const removeRecipeItem = async (recipeId: string, rawMaterialId: string): Promise<boolean> => {
    if (supabase) {
      const { error } = await supabase
        .from('recipe_items')
        .delete()
        .eq('recipe_id', recipeId)
        .eq('raw_material_id', rawMaterialId);
      if (error) {
        showToast(`Failed to remove ingredient: ${error.message}`);
        return false;
      }
    }

    setRecipes((prev) =>
      prev.map((r) =>
        r.id !== recipeId
          ? r
          : { ...r, items: r.items.filter((it) => it.rawMaterialId !== rawMaterialId) },
      ),
    );
    showToast('Ingredient removed');
    return true;
  };

  const updateRecipeItem = (recipeId: string, rawMaterialId: string, qtyPerUnit: number) => {
    setRecipes((prev) =>
      prev.map((r) =>
        r.id !== recipeId
          ? r
          : {
              ...r,
              items: r.items.map((it) =>
                it.rawMaterialId === rawMaterialId
                  ? { ...it, qtyPerUnit: Math.max(0, qtyPerUnit) }
                  : it,
              ),
            },
      ),
    );
    if (supabase) {
      void supabase
        .from('recipe_items')
        .update({ qty_per_unit: Math.max(0, qtyPerUnit) })
        .eq('recipe_id', recipeId)
        .eq('raw_material_id', rawMaterialId);
    }
  };

  const updateRecipeOverhead = (recipeId: string, overheadPerUnit: number) => {
    setRecipes((prev) =>
      prev.map((r) =>
        r.id === recipeId ? { ...r, overheadPerUnit: Math.max(0, overheadPerUnit) } : r,
      ),
    );
    if (supabase) {
      void supabase
        .from('recipes')
        .update({ overhead_per_unit: Math.max(0, overheadPerUnit) })
        .eq('id', recipeId);
    }
  };

  const logFreezerTemp = (input: LogFreezerInput) => {
    const actor = input.actorName || user.name;
    setFreezerLogs((prev) => [
      {
        id: crypto.randomUUID(),
        unitName: input.unitName,
        tempC: input.tempC,
        loggedBy: actor,
        notes: input.notes,
        loggedAt: 'Just now',
      },
      ...prev,
    ]);
    if (supabase) {
      void supabase.from('freezer_logs').insert({
        unit_name: input.unitName,
        temp_c: input.tempC,
        logged_by: user.id || null,
        notes: input.notes ?? null,
      });
    }
    showToast(`${input.unitName}: ${input.tempC}°C logged`);
  };

  const packOrder = (input: PackOrderInput) => {
    const actor = input.actorName || user.name;
    setOrders((prev) =>
      prev.map((o) =>
        o.id !== input.orderId
          ? o
          : {
              ...o,
              stage: 2,
              dispatch: {
                mode: o.dispatch?.mode ?? 'Local',
                operatorName: o.dispatch?.operatorName ?? 'Packing Desk',
                vehicleNo: o.dispatch?.vehicleNo ?? 'Pending',
                boxesCount: input.boxesCount,
                gelPacksCount: input.gelPacksCount,
              },
            },
      ),
    );
    if (supabase) {
      void (async () => {
        await supabase.rpc('pack_order_with_lots', {
          p_order_id: input.orderId,
          p_lot_allocations: input.lotAllocations.map((a) => ({
            lot_id: a.lotId,
            product_id: a.productId,
            qty: a.qty,
          })),
          p_boxes_count: input.boxesCount,
          p_gel_packs_count: input.gelPacksCount,
          p_actor_name: actor,
        });
        await refreshAll();
      })();
    }
    showToast('Order packed with FIFO lots');
  };

  const dispatchOrder = (input: DispatchOrderInput): Invoice | null => {
    const order = orders.find((o) => o.id === input.orderId);
    if (!order) return null;
    const party = getParty(order.partyId);
    const actor = input.actorName || user.name;
    const isInterstate = party?.city === 'Delhi';
    const itemsSubtotal = Math.max(
      0,
      order.taxableAmount - order.packagingCharge - order.transportCharge - order.otherCharges,
    );
    const taxableValue =
      itemsSubtotal + order.packagingCharge + order.transportCharge + order.otherCharges;
    const gstTotal = Math.round(taxableValue * 0.05);
    const cgstAmount = isInterstate ? 0 : Math.round((gstTotal / 2) * 100) / 100;
    const sgstAmount = isInterstate ? 0 : Math.round((gstTotal - cgstAmount) * 100) / 100;

    const newInvoice: Invoice = {
      id: crypto.randomUUID(),
      invoiceNo: `EKM-26-${order.orderNo.slice(-4)}`,
      orderId: order.id,
      partyId: order.partyId,
      placeOfSupply: party?.city ?? 'Lucknow',
      isInterstate,
      itemsSubtotal,
      packagingCharge: order.packagingCharge,
      transportCharge: order.transportCharge,
      otherCharges: order.otherCharges,
      taxableValue,
      cgstAmount,
      sgstAmount,
      igstAmount: isInterstate ? gstTotal : 0,
      totalAmount: taxableValue + gstTotal,
      paidAmount: 0,
      status: 'unpaid',
      issuedAt: 'Just now',
      lotCodes: [],
    };
    setInvoices((prev) => [newInvoice, ...prev]);

    if (supabase) {
      void (async () => {
        const { error } = await supabase.rpc('dispatch_order', {
          p_order_id: input.orderId,
          p_mode: input.mode,
          p_operator_name: input.operatorName,
          p_vehicle_no: input.vehicleNo,
          p_lr_no: input.lrReceiptNo ?? null,
          p_eta_text: input.etaText ?? null,
          p_room_temp_hours: input.roomTempHours ?? 4,
          p_actor_name: actor,
        });
        if (error) {
          showToast(`Dispatch/Invoice error: ${error.message}`);
        }
        await refreshAll();
      })();
    }
    showToast(`Dispatched ${order.orderNo}`);
    return newInvoice;
  };

  const recordPurchaseBill = async (input: RecordPurchaseBillInput): Promise<PurchaseBill | null> => {
    const totalAmount = input.items.reduce((sum, it) => sum + it.qty * it.unitRate, 0);
    const bill: PurchaseBill = {
      id: crypto.randomUUID(),
      billNo: input.billNo,
      supplierName: input.supplierName,
      paymentMode: input.paymentMode,
      isPaid: input.isPaid,
      fileName: input.fileName,
      totalAmount,
      billDate: new Date().toISOString().slice(0, 10),
      items: input.items,
    };
    if (supabase) {
      const { error } = await supabase.rpc('record_purchase_bill', {
        p_bill_no: input.billNo,
        p_supplier_name: input.supplierName,
        p_payment_mode: input.paymentMode,
        p_is_paid: input.isPaid,
        p_items: input.items.map((i) => ({
          raw_material_id: i.rawMaterialId,
          qty: i.qty,
          unit_rate: i.unitRate,
        })),
        p_bill_file_path: input.fileName ?? null,
      });
      if (error) {
        showToast(`Failed to save bill: ${error.message}`);
        return null;
      }
      await refreshAll();
    } else {
      setPurchaseBills((prev) => [bill, ...prev]);
    }
    showToast(`Bill ${bill.billNo} saved`);
    return bill;
  };

  const markBillPaid = (billId: string) => {
    setPurchaseBills((prev) => prev.map((b) => (b.id === billId ? { ...b, isPaid: true } : b)));
    if (supabase) {
      void supabase.from('purchase_bills').update({ is_paid: true }).eq('id', billId);
    }
    showToast('Bill marked paid');
  };

  const submitStockAudit = (counts: Record<string, number>): StockAuditEntry => {
    const items: StockAuditItem[] = rawMaterials.map((rm) => {
      const physicalQty = counts[rm.id] !== undefined ? counts[rm.id] : rm.currentStock;
      const varianceQty = Math.round((physicalQty - rm.currentStock) * 100) / 100;
      const varianceValue = Math.round(varianceQty * rm.latestRate * 100) / 100;
      return { rawMaterialId: rm.id, systemQty: rm.currentStock, physicalQty, varianceQty, varianceValue };
    });
    const totalVarianceValue = items.reduce((s, it) => s + it.varianceValue, 0);
    const entry: StockAuditEntry = {
      id: crypto.randomUUID(),
      auditedBy: user.name,
      auditedAt: 'Just now',
      totalVarianceValue,
      items: items.filter((i) => i.varianceQty !== 0),
    };
    setStockAudits((prev) => [entry, ...prev]);
    if (supabase) {
      void (async () => {
        const { data: aud } = await supabase
          .from('stock_audits')
          .insert({
            audit_no: `AUD-${Date.now()}`,
            audited_by: user.id || null,
            total_variance_value: totalVarianceValue,
          })
          .select()
          .single();
        if (aud && entry.items.length > 0) {
          await supabase.from('stock_audit_items').insert(
            entry.items.map((it) => ({
              audit_id: aud.id,
              raw_material_id: it.rawMaterialId,
              system_qty: it.systemQty,
              physical_qty: it.physicalQty,
              variance_qty: it.varianceQty,
              variance_value: it.varianceValue,
            })),
          );
          for (const it of items) {
            await supabase
              .from('raw_materials')
              .update({ current_stock: Math.max(0, it.physicalQty) })
              .eq('id', it.rawMaterialId);
          }
          await refreshAll();
        }
      })();
    }
    showToast('Store stock audit saved');
    return entry;
  };

  const recordPayment = (input: RecordPaymentInput) => {
    const inv = invoices.find((i) => i.id === input.invoiceId);
    if (!inv || input.amount <= 0) return;
    const nextPaid = Math.min(inv.totalAmount, inv.paidAmount + input.amount);
    const nextStatus: Invoice['status'] =
      nextPaid >= inv.totalAmount ? 'paid' : nextPaid > 0 ? 'partial' : 'unpaid';

    setPayments((prev) => [
      {
        id: crypto.randomUUID(),
        invoiceId: inv.id,
        partyId: inv.partyId,
        amount: input.amount,
        mode: input.mode,
        referenceNo: input.referenceNo,
        screenshotName: input.screenshotName,
        paidAt: 'Just now',
      },
      ...prev,
    ]);
    setInvoices((prev) =>
      prev.map((i) => (i.id === inv.id ? { ...i, paidAmount: nextPaid, status: nextStatus } : i)),
    );
    if (supabase) {
      void (async () => {
        await supabase.from('payments').insert({
          invoice_id: inv.id,
          party_id: inv.partyId,
          amount: input.amount,
          mode: input.mode,
          reference_no: input.referenceNo ?? null,
          screenshot_path: input.screenshotName ?? null,
        });
        await supabase
          .from('invoices')
          .update({ paid_amount: nextPaid, status: nextStatus })
          .eq('id', inv.id);
      })();
    }
    showToast(`Payment recorded for ${inv.invoiceNo}`);
  };

  const addExpense = async (input: AddExpenseInput): Promise<boolean> => {
    const id = crypto.randomUUID();
    if (supabase) {
      const { error } = await supabase.from('expenses').insert({
        id,
        head: input.category,
        category: input.category,
        description: input.description,
        amount: input.amount,
        mode: input.mode,
      });
      if (error) {
        showToast(`Failed to log expense: ${error.message}`);
        return false;
      }
    }
    setExpenses((prev) => [
      { id, ...input, incurredAt: new Date().toISOString().slice(0, 10) },
      ...prev,
    ]);
    showToast(`Expense ₹${input.amount} logged`);
    return true;
  };

  const simulateIncomingMessage = async (partyId: string, body: string): Promise<boolean> => {
    const trimmed = body.trim();
    if (!trimmed) return false;
    const lower = trimmed.toLowerCase();
    const isComplaint =
      lower.includes('melt') ||
      lower.includes('thaw') ||
      lower.includes('damage') ||
      lower.includes('kharab') ||
      lower.includes('short') ||
      lower.includes('missing') ||
      lower.includes('less') ||
      lower.includes('kam') ||
      lower.includes('broken') ||
      lower.includes('leak') ||
      lower.includes('wrong') ||
      lower.includes('complaint') ||
      lower.includes('issue') ||
      lower.includes('spoiled');
    const isStatus = lower.includes('status') || lower.includes('track') || lower.includes('kahan');
    const intent: WhatsappMessage['intent'] = isComplaint
      ? 'complaint'
      : isStatus
        ? 'status'
        : /\d+/.test(lower)
          ? 'order'
          : 'general';

    if (supabase) {
      const { data: msg, error } = await supabase
        .from('whatsapp_messages')
        .insert({ party_id: partyId, direction: 'in', body: trimmed, intent })
        .select()
        .single();
      if (error || !msg) {
        showToast(`Simulation failed: ${error?.message ?? 'Permission denied'}`);
        return false;
      }
      if (intent === 'complaint') {
        await supabase.from('complaints').insert({
          complaint_no: `CMP-${Math.floor(100 + complaints.length)}`,
          party_id: partyId,
          complaint_type: 'Customer Quality / Transit Issue',
          category: 'Customer Quality / Transit Issue',
          description: trimmed,
          severity: 'high',
          status: 'open',
          assigned_to: user.name,
        });
      } else if (intent === 'order' && products[0]) {
        await supabase.from('ai_order_drafts').insert({
          message_id: msg.id,
          party_id: partyId,
          parsed_items: [{ productId: products[0].id, qty: 20 }],
          confidence: 0.9,
          moq_flag: false,
          status: 'pending',
        });
      }
      await refreshAll();
    } else {
      setWaMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          partyId,
          direction: 'in',
          body: trimmed,
          intent,
          createdAt: 'Just now',
        },
      ]);
    }
    showToast(
      intent === 'complaint'
        ? 'Complaint detected by AI & logged to Complaints'
        : intent === 'order'
          ? 'Order parsed into AI Order Drafts'
          : 'Incoming message processed',
    );
    return true;
  };

  const sendWhatsappReply = (partyId: string, body: string) => {
    const trimmed = body.trim();
    if (!trimmed) return;
    setWaMessages((prev) => [
      ...prev,
      { id: crypto.randomUUID(), partyId, direction: 'out', body: trimmed, intent: 'general', createdAt: 'Just now' },
    ]);
    if (supabase) {
      void supabase.from('whatsapp_messages').insert({
        party_id: partyId,
        direction: 'out',
        body: trimmed,
        intent: 'general',
      });
    }
    showToast('WhatsApp reply sent');
  };

  const convertAiDraftToOrder = (draftId: string): Order | null => {
    const draft = aiDrafts.find((d) => d.id === draftId);
    if (!draft || draft.status !== 'pending') return null;
    const created = createOrder({
      partyId: draft.partyId,
      via: 'WhatsApp (AI)',
      neededBy: 'Tomorrow',
      packagingCharge: 120,
      transportCharge: 150,
      otherCharges: 0,
      lines: draft.items,
    });
    setAiDrafts((prev) =>
      prev.map((d) => (d.id === draftId ? { ...d, status: 'converted', convertedOrderId: created.id } : d)),
    );
    if (supabase) {
      void supabase
        .from('ai_order_drafts')
        .update({ status: 'converted', converted_order_id: created.id })
        .eq('id', draftId);
    }
    return created;
  };

  const dismissAiDraft = (draftId: string) => {
    setAiDrafts((prev) => prev.map((d) => (d.id === draftId ? { ...d, status: 'dismissed' } : d)));
    if (supabase) {
      void supabase.from('ai_order_drafts').update({ status: 'dismissed' }).eq('id', draftId);
    }
    showToast('AI draft dismissed');
  };

  const updateComplaintStatus = (id: string, status: Complaint['status'], resolutionNote?: string) => {
    setComplaints((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status, resolutionNote: resolutionNote ?? c.resolutionNote } : c)),
    );
    if (supabase) {
      void supabase
        .from('complaints')
        .update({ status, resolution_note: resolutionNote ?? null })
        .eq('id', id);
    }
    showToast(`Complaint updated to ${status}`);
  };

  const getPartyRadarStatus = (partyId: string) => {
    const party = getParty(partyId);
    const cadenceDays = party?.usualCadenceDays ?? 7;
    const partyOrders = orders.filter((o) => o.partyId === partyId);
    const daysSinceLast = partyOrders.length > 0 ? 0 : cadenceDays + 1;
    const status: 'on_track' | 'due' | 'late' | 'risk' =
      daysSinceLast >= cadenceDays * 2
        ? 'risk'
        : daysSinceLast > cadenceDays
          ? 'late'
          : daysSinceLast >= cadenceDays - 1
            ? 'due'
            : 'on_track';
    return { status, daysSinceLast, cadenceDays };
  };

  const sendReorderReminder = (partyId: string) => {
    const party = getParty(partyId);
    if (!party) return;
    sendWhatsappReply(
      partyId,
      `Namaste ${party.contactName}, checking in from Ekam Kunafa House — ready for your next ${party.city} restock?`,
    );
  };

  const addLead = async (input: {
    name: string;
    businessType: string;
    city: string;
    area: string;
    contactName: string;
    phone: string;
    source: string;
  }): Promise<boolean> => {
    const tempId = crypto.randomUUID();
    if (supabase) {
      const { error } = await supabase.from('leads').insert({
        id: tempId,
        name: input.name,
        business_type: input.businessType,
        city: input.city,
        area: input.area || '-',
        contact_name: input.contactName,
        phone: input.phone,
        source: input.source,
        stage: 'new',
        owner_name: user.name,
      });
      if (error) {
        showToast(`Failed to add lead: ${error.message}`);
        return false;
      }
    }
    setLeads((prev) => [
      {
        id: tempId,
        ...input,
        stage: 'new',
        ownerName: user.name,
        nextFollowup: 'Tomorrow',
        sampleQtySent: 0,
      },
      ...prev,
    ]);
    showToast(`Lead "${input.name}" added`);
    return true;
  };

  const advanceLeadStage = (leadId: string, stage: LeadStage) => {
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, stage } : l)));
    if (supabase) {
      void supabase.from('leads').update({ stage }).eq('id', leadId);
    }
    showToast(`Lead moved to ${stage.replace('_', ' ')}`);
  };

  const convertLeadToParty = async (leadId: string): Promise<Party | null> => {
    const lead = leads.find((l) => l.id === leadId);
    if (!lead || lead.convertedPartyId) return null;
    const party = await addParty({
      name: lead.name,
      businessType: lead.businessType,
      city: lead.city,
      area: lead.area,
      contactName: lead.contactName,
      phone: lead.phone,
      creditDays: 7,
      usualCadenceDays: 7,
      dispatchPreference: lead.city === 'Lucknow' ? 'Local delivery' : `Bus - ${lead.city}`,
    });
    if (!party) return null;
    setLeads((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, stage: 'won', convertedPartyId: party.id } : l)),
    );
    if (supabase) {
      void supabase
        .from('leads')
        .update({ stage: 'won', converted_party_id: party.id })
        .eq('id', leadId);
    }
    return party;
  };

  const toggleEscalationRule = (ruleId: string) => {
    const target = escalationRules.find((r) => r.id === ruleId);
    if (!target) return;
    setEscalationRules((prev) =>
      prev.map((r) => (r.id === ruleId ? { ...r, isActive: !r.isActive } : r)),
    );
    if (supabase) {
      void supabase
        .from('escalation_rules')
        .update({ is_active: !target.isActive })
        .eq('id', ruleId);
    }
  };

  const updateEscalationStatus = (id: string, status: EscalationInstance['status']) => {
    setEscalations((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
    if (supabase) {
      void supabase.from('escalation_instances').update({ status }).eq('id', id);
    }
  };

  const askEkamQuery = (question: string): string => {
    const q = question.toLowerCase();
    if (q.includes('revenue') || q.includes('sales') || q.includes('kitna')) {
      const total = orders.reduce((s, o) => s + o.totalAmount, 0);
      return `Total order value across ${orders.length} orders is ₹${total.toLocaleString('en-IN')} (incl. GST).`;
    }
    if (q.includes('stock') || q.includes('low')) {
      const lowSkus = products.filter((p) => p.readyStock < p.minReadyStock);
      const lowRms = rawMaterials.filter((rm) => rm.currentStock <= rm.reorderLevel);
      return `Low Ready Stock SKUs (${lowSkus.length}): ${lowSkus.map((p) => p.name).join(', ') || 'None'}. Low Raw Materials (${lowRms.length}): ${lowRms.map((r) => r.name).join(', ') || 'None'}.`;
    }
    if (q.includes('complaint') || q.includes('issue')) {
      const open = complaints.filter((c) => c.status !== 'resolved');
      return `${open.length} open complaints.`;
    }
    if (q.includes('due') || q.includes('payment') || q.includes('unpaid')) {
      const due = invoices.reduce((s, i) => s + Math.max(0, i.totalAmount - i.paidAmount), 0);
      return `Total unpaid receivables across ${invoices.length} invoices is ₹${due.toLocaleString('en-IN')}.`;
    }
    return `Live Supabase snapshot: ${parties.length} parties, ${orders.length} orders, ${products.length} SKUs, ${complaints.filter((c) => c.status !== 'resolved').length} open complaints.`;
  };

  return (
    <ErpContext.Provider
      value={{
        isLoadingData,
        refreshAll,
        products,
        parties,
        visibleParties,
        partyRates,
        orders,
        visibleOrders,
        rawMaterials,
        recipes,
        lots,
        productionEntries,
        freezerLogs,
        invoices,
        visibleInvoices,
        purchaseBills,
        stockAudits,
        payments,
        expenses,
        visibleMessages,
        visibleDrafts,
        visibleComplaints,
        visibleLeads,
        escalationRules,
        escalations,
        getProduct,
        getParty,
        getRawMaterial,
        getInvoice,
        getOrderInvoice,
        getRecipeForProduct,
        getRecipeCost,
        getDailyTarget,
        getPartyDisplayName,
        getEffectiveRate,
        addParty,
        addProduct,
        restockProduct,
        addRawMaterial,
        upsertPartyRate,
        applyFlatDiscount,
        createOrder,
        advanceOrderStage,
        getOrderByToken,
        enterProduction,
        createRecipeForProduct,
        addRecipeItem,
        removeRecipeItem,
        updateRecipeItem,
        updateRecipeOverhead,
        logFreezerTemp,
        packOrder,
        dispatchOrder,
        recordPurchaseBill,
        markBillPaid,
        submitStockAudit,
        recordPayment,
        addExpense,
        simulateIncomingMessage,
        sendWhatsappReply,
        convertAiDraftToOrder,
        dismissAiDraft,
        updateComplaintStatus,
        getPartyRadarStatus,
        sendReorderReminder,
        addLead,
        advanceLeadStage,
        convertLeadToParty,
        toggleEscalationRule,
        updateEscalationStatus,
        askEkamQuery,
        toastMessage,
        showToast,
      }}
    >
      {children}
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[var(--ink)] px-4 py-2.5 text-[13px] font-medium text-[var(--bg)] shadow-xl">
          ✓ {toastMessage}
        </div>
      )}
    </ErpContext.Provider>
  );
};

export function useErp(): ErpStoreValue {
  const ctx = useContext(ErpContext);
  if (!ctx) throw new Error('useErp must be used inside ErpProvider');
  return ctx;
}
