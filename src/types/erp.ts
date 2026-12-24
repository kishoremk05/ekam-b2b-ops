export type AppRole = 'owner' | 'desk' | 'prod' | 'dispatch' | 'sales' | 'ca';

export type AccessLevel = 'none' | 'view' | 'city' | 'full';

export type PermissionKey =
  | 'party_names'
  | 'party_phones'
  | 'export_parties'
  | 'leads'
  | 'orders'
  | 'pricing'
  | 'production'
  | 'raw_material'
  | 'recipes'
  | 'dispatch'
  | 'invoices_payments'
  | 'reports_gst'
  | 'team';

export interface UserProfile {
  id: string;
  name: string;
  role: AppRole;
  title: string;
  location: string;
  phone?: string;
  allowedCities: string[] | null; // null = all cities
  avatarColor: string;
  isActive: boolean;
}

export interface PermissionMeta {
  key: PermissionKey;
  label: string;
  description: string;
}

export interface AccessLogEntry {
  id: string;
  userId: string;
  userName: string;
  action: string;
  blocked?: boolean;
  createdAt: string;
}

/* ---- Week 2 Domain Models ---- */

export interface Product {
  id: string;
  code: string;
  name: string;
  unit: 'pc' | 'tray' | 'kg';
  packSize: string;
  basePrice: number;
  moq: number;
  minReadyStock: number;
  readyStock: number;
  gstRate: number;
}

export interface PartyRate {
  partyId: string;
  productId: string;
  customRate: number;
  packagingChargePerUnit: number;
  transportChargePerOrder: number;
}

export interface Party {
  id: string;
  code: string;
  name: string;
  businessType: string;
  city: string;
  area: string;
  contactName: string;
  phone: string;
  creditDays: number;
  usualCadenceDays: number;
  dispatchPreference: string;
  source: string;
  broughtByName: string;
  since: string;
}

export type OrderStage = 0 | 1 | 2 | 3 | 4; // 0=Received, 1=Confirmed, 2=Packed, 3=Dispatched, 4=Delivered

export interface OrderItem {
  productId: string;
  qty: number;
  unitRate: number;
  belowMoq: boolean;
  isCustomRate: boolean;
}

export interface OrderStageEvent {
  stage: OrderStage;
  actorName: string;
  createdAt: string;
}

export interface DispatchInfo {
  mode: 'Local' | 'Bus' | 'Train' | 'Own vehicle';
  operatorName: string;
  vehicleNo: string;
  lrReceiptNo?: string;
  boxesCount?: number;
  gelPacksCount?: number;
  etaText?: string;
}

export interface Order {
  id: string;
  orderNo: string;
  partyId: string;
  stage: OrderStage;
  via: 'WhatsApp' | 'WhatsApp (AI)' | 'Call' | 'Walk-in';
  trackingToken: string;
  moqFlag: boolean;
  neededBy: string;
  notes?: string;
  items: OrderItem[];
  packagingCharge: number;
  transportCharge: number;
  otherCharges: number;
  taxableAmount: number;
  gstAmount: number;
  totalAmount: number;
  createdAt: string;
  events: OrderStageEvent[];
  dispatch?: DispatchInfo;
}

/* ---- Week 3 Kitchen, Production & Floor Models ---- */

export interface RawMaterial {
  id: string;
  code: string;
  name: string;
  nameHi: string;
  unit: 'kg' | 'L' | 'pc';
  currentStock: number;
  latestRate: number;
  reorderLevel: number;
}

export interface RecipeItem {
  rawMaterialId: string;
  qtyPerUnit: number; // in raw material's unit
}

export interface Recipe {
  id: string;
  productId: string;
  version: number;
  overheadPerUnit: number;
  items: RecipeItem[];
}

export interface ProductionEntry {
  id: string;
  productId: string;
  qtyProduced: number;
  qtyRejected: number;
  lotCode: string;
  enteredBy: string;
  enteredAt: string;
  dayOffset: number; // 0 = Today, 1 = Yesterday, etc.
}

export interface FinishedStockLot {
  id: string;
  productId: string;
  lotCode: string;
  qtyInitial: number;
  qtyRemaining: number;
  madeAt: string;
  bestBeforeAt: string;
  daysUntilExpiry: number;
}

export interface FreezerLog {
  id: string;
  unitName: string;
  tempC: number;
  loggedBy: string;
  notes?: string;
  loggedAt: string;
}

/* ---- Week 4 Dispatch & GST Invoice Models ---- */

export interface Invoice {
  id: string;
  invoiceNo: string;
  orderId: string;
  partyId: string;
  placeOfSupply: string;
  isInterstate: boolean;
  itemsSubtotal: number;
  packagingCharge: number;
  transportCharge: number;
  otherCharges: number;
  taxableValue: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalAmount: number;
  paidAmount: number;
  status: 'unpaid' | 'partial' | 'paid';
  issuedAt: string;
  lotCodes: string[];
}

/* ---- Week 5 Purchases, Store Audit & Finance Models ---- */

export interface PurchaseBillItem {
  rawMaterialId: string;
  qty: number;
  unitRate: number;
}

export interface PurchaseBill {
  id: string;
  billNo: string;
  supplierName: string;
  paymentMode: 'Cash' | 'UPI' | 'Credit';
  isPaid: boolean;
  fileName?: string;
  totalAmount: number;
  billDate: string;
  items: PurchaseBillItem[];
}

export interface StockAuditItem {
  rawMaterialId: string;
  systemQty: number;
  physicalQty: number;
  varianceQty: number;
  varianceValue: number;
}

export interface StockAuditEntry {
  id: string;
  auditedBy: string;
  auditedAt: string;
  totalVarianceValue: number;
  items: StockAuditItem[];
}

export interface PaymentRecord {
  id: string;
  invoiceId: string;
  partyId: string;
  amount: number;
  mode: 'UPI' | 'NEFT/RTGS' | 'Cash' | 'Cheque';
  referenceNo?: string;
  screenshotName?: string;
  paidAt: string;
}

export interface ExpenseRecord {
  id: string;
  category: 'Fuel & Transport' | 'Kitchen Gas & Power' | 'Packaging' | 'Staff & Rent' | 'Misc';
  description: string;
  amount: number;
  mode: 'Cash' | 'UPI' | 'Bank';
  incurredAt: string;
}

/* ---- Week 6 WhatsApp Desk & Complaints Models ---- */

export interface WhatsappMessage {
  id: string;
  partyId: string;
  direction: 'in' | 'out';
  body: string;
  intent: 'order' | 'complaint' | 'status' | 'general';
  createdAt: string;
}

export interface AiOrderDraft {
  id: string;
  messageId: string;
  partyId: string;
  items: { productId: string; qty: number }[];
  confidence: number;
  moqFlag: boolean;
  status: 'pending' | 'converted' | 'dismissed';
  convertedOrderId?: string;
  createdAt: string;
}

export interface Complaint {
  id: string;
  complaintNo: string;
  partyId: string;
  orderId?: string;
  lotCode?: string;
  routeInfo?: string;
  category: string;
  description: string;
  severity: 'high' | 'medium' | 'low';
  status: 'open' | 'investigating' | 'resolved';
  assignedTo: string;
  slaRemainingMins: number;
  resolutionNote?: string;
  createdAt: string;
}

/* ---- Week 7 Reorder Radar, Leads & Escalations Models ---- */

export type LeadStage = 'new' | 'contacted' | 'sample_sent' | 'trial' | 'won' | 'lost';

export interface Lead {
  id: string;
  name: string;
  businessType: string;
  city: string;
  area: string;
  contactName: string;
  phone: string;
  source: string;
  stage: LeadStage;
  ownerName: string;
  nextFollowup: string;
  sampleQtySent: number;
  convertedPartyId?: string;
}

export interface EscalationRule {
  id: string;
  name: string;
  triggerType: string;
  slaMinutes: number;
  notifyRole: string;
  isActive: boolean;
}

export interface EscalationInstance {
  id: string;
  entityRef: string;
  title: string;
  severity: 'high' | 'medium' | 'low';
  assignedTo: string;
  status: 'open' | 'acknowledged' | 'resolved';
  triggeredAt: string;
}

