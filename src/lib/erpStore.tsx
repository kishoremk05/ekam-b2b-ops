import React, { createContext, useContext, useMemo, useState } from 'react';
import { useAuth } from '../app/AuthContext';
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

const INITIAL_PRODUCTS: Product[] = [
  { id: 'P1', code: 'CHS', name: 'Classic Cheese Kunafa', unit: 'pc', packSize: '120 g, single tray', basePrice: 62, moq: 30, minReadyStock: 1000, readyStock: 840, gstRate: 5 },
  { id: 'P2', code: 'PST', name: 'Pistachio Kunafa', unit: 'pc', packSize: '120 g, single tray', basePrice: 78, moq: 30, minReadyStock: 1000, readyStock: 1260, gstRate: 5 },
  { id: 'P3', code: 'NUT', name: 'Nutella Kunafa', unit: 'pc', packSize: '120 g, single tray', basePrice: 72, moq: 20, minReadyStock: 500, readyStock: 210, gstRate: 5 },
  { id: 'P4', code: 'CUP', name: 'Kunafa Cups (mini)', unit: 'pc', packSize: '60 g cup with lid', basePrice: 38, moq: 50, minReadyStock: 500, readyStock: 620, gstRate: 5 },
  { id: 'P5', code: 'TRY', name: 'Party Tray 10"', unit: 'tray', packSize: 'Serves 12, 1.4 kg', basePrice: 690, moq: 10, minReadyStock: 40, readyStock: 22, gstRate: 5 },
  { id: 'P6', code: 'KTF', name: 'Kataifi Dough (frozen)', unit: 'kg', packSize: '1 kg pack', basePrice: 240, moq: 10, minReadyStock: 150, readyStock: 180, gstRate: 5 },
  { id: 'P7', code: 'DCF', name: 'Dubai Chocolate Filling', unit: 'kg', packSize: '1 kg tub', basePrice: 1150, moq: 5, minReadyStock: 60, readyStock: 64, gstRate: 5 },
  { id: 'P8', code: 'ROL', name: 'Kunafa Rolls', unit: 'pc', packSize: '80 g roll', basePrice: 46, moq: 40, minReadyStock: 500, readyStock: 540, gstRate: 5 },
];

const INITIAL_PARTIES: Party[] = [
  { id: 'C01', code: 'C01', name: 'Shahi Darbar Restaurant', businessType: 'Restaurant', city: 'Lucknow', area: 'Aminabad', contactName: 'Faizan bhai', phone: '+91 98390 41127', creditDays: 7, usualCadenceDays: 1, dispatchPreference: 'Local delivery', source: 'Walk-in', broughtByName: 'Manmeet', since: 'Mar 2025' },
  { id: 'C02', code: 'C02', name: 'The Baklava Lounge', businessType: 'Dessert cafe', city: 'Lucknow', area: 'Gomti Nagar', contactName: 'Ayesha Khan', phone: '+91 99199 22340', creditDays: 7, usualCadenceDays: 1, dispatchPreference: 'Local delivery', source: 'Instagram', broughtByName: 'Sales Partner', since: 'Jun 2025' },
  { id: 'C03', code: 'C03', name: 'Royal Sweets & Bakers', businessType: 'Sweet shop', city: 'Lucknow', area: 'Indira Nagar', contactName: 'Mr. Sachdeva', phone: '+91 94150 77812', creditDays: 15, usualCadenceDays: 1, dispatchPreference: 'Local delivery', source: 'Referral', broughtByName: 'Manmeet', since: 'Jan 2025' },
  { id: 'C06', code: 'C06', name: 'Arabian Delight Cafe', businessType: 'Cafe', city: 'Kanpur', area: 'Swaroop Nagar', contactName: 'Zubair', phone: '+91 93350 61208', creditDays: 15, usualCadenceDays: 7, dispatchPreference: 'Bus - Kanpur Volvo, Alambagh', source: 'Referral', broughtByName: 'Sales Partner', since: 'Apr 2025' },
  { id: 'C07', code: 'C07', name: 'Awadh Frozen Foods', businessType: 'Distributor', city: 'Kanpur', area: 'Kalpi Road', contactName: 'Rakesh Gupta', phone: '+91 98391 20044', creditDays: 21, usualCadenceDays: 7, dispatchPreference: 'Own vehicle (Kanpur run)', source: 'Trade fair', broughtByName: 'Sales Partner', since: 'Feb 2025' },
  { id: 'C09', code: 'C09', name: 'Ghat View Cafe', businessType: 'Cafe', city: 'Varanasi', area: 'Assi Ghat', contactName: 'Ankit Rai', phone: '+91 79852 10093', creditDays: 15, usualCadenceDays: 15, dispatchPreference: 'Train - Varuna Express', source: 'Instagram', broughtByName: 'Sales Partner', since: 'May 2025' },
  { id: 'C11', code: 'C11', name: 'Hotel Saket Grand', businessType: 'Hotel', city: 'Ayodhya', area: 'Civil Lines', contactName: 'Banquet Manager', phone: '+91 90051 22318', creditDays: 30, usualCadenceDays: 30, dispatchPreference: 'Bus - Ayodhya AC', source: 'IndiaMART', broughtByName: 'Sales Partner', since: 'Oct 2025' },
  { id: 'C12', code: 'C12', name: 'Zaitoon Desserts', businessType: 'Dessert cafe', city: 'Delhi', area: 'Lajpat Nagar', contactName: 'Mehak', phone: '+91 98110 90876', creditDays: 15, usualCadenceDays: 15, dispatchPreference: 'Train - Lucknow Mail (12229)', source: 'Instagram', broughtByName: 'Sales Partner', since: 'Aug 2025' },
];

const INITIAL_RATES: PartyRate[] = [
  { partyId: 'C07', productId: 'P1', customRate: 58, packagingChargePerUnit: 2, transportChargePerOrder: 450 },
  { partyId: 'C07', productId: 'P2', customRate: 73, packagingChargePerUnit: 2, transportChargePerOrder: 450 },
  { partyId: 'C07', productId: 'P4', customRate: 35, packagingChargePerUnit: 1, transportChargePerOrder: 450 },
  { partyId: 'C12', productId: 'P2', customRate: 75, packagingChargePerUnit: 3, transportChargePerOrder: 650 },
];

const INITIAL_ORDERS: Order[] = [
  {
    id: 'o1',
    orderNo: 'SO-2149',
    partyId: 'C01',
    stage: 2,
    via: 'WhatsApp',
    trackingToken: 'sd2149',
    moqFlag: false,
    neededBy: 'Today 5:00 pm',
    items: [
      { productId: 'P1', qty: 40, unitRate: 62, belowMoq: false, isCustomRate: false },
      { productId: 'P2', qty: 30, unitRate: 78, belowMoq: false, isCustomRate: false },
    ],
    packagingCharge: 120,
    transportCharge: 150,
    otherCharges: 0,
    taxableAmount: 4820,
    gstAmount: 255,
    totalAmount: 5345,
    createdAt: 'Today, 7:18 am',
    events: [
      { stage: 0, actorName: 'WhatsApp AI', createdAt: 'Today, 7:18 am' },
      { stage: 1, actorName: 'Rohit', createdAt: 'Today, 7:35 am' },
      { stage: 2, actorName: 'Sonu', createdAt: 'Today, 9:50 am' },
    ],
  },
  {
    id: 'o2',
    orderNo: 'SO-2148',
    partyId: 'C02',
    stage: 1,
    via: 'WhatsApp (AI)',
    trackingToken: 'bl2148',
    moqFlag: true,
    neededBy: 'Today 6:00 pm',
    notes: 'Urgent café restock — below MOQ on Nutella',
    items: [
      { productId: 'P2', qty: 50, unitRate: 78, belowMoq: false, isCustomRate: false },
      { productId: 'P3', qty: 15, unitRate: 72, belowMoq: true, isCustomRate: false },
    ],
    packagingCharge: 100,
    transportCharge: 120,
    otherCharges: 0,
    taxableAmount: 4980,
    gstAmount: 260,
    totalAmount: 5460,
    createdAt: 'Today, 7:55 am',
    events: [
      { stage: 0, actorName: 'WhatsApp AI', createdAt: 'Today, 7:55 am' },
      { stage: 1, actorName: 'Rohit', createdAt: 'Today, 8:01 am' },
    ],
  },
  {
    id: 'o3',
    orderNo: 'SO-2147',
    partyId: 'C07',
    stage: 1,
    via: 'Call',
    trackingToken: 'af2147',
    moqFlag: false,
    neededBy: 'Tomorrow 6:00 am',
    notes: 'Kanpur run tomorrow 6 am',
    items: [
      { productId: 'P1', qty: 400, unitRate: 58, belowMoq: false, isCustomRate: true },
      { productId: 'P2', qty: 300, unitRate: 73, belowMoq: false, isCustomRate: true },
      { productId: 'P4', qty: 300, unitRate: 35, belowMoq: false, isCustomRate: true },
    ],
    packagingCharge: 1700,
    transportCharge: 450,
    otherCharges: 0,
    taxableAmount: 55600,
    gstAmount: 2888,
    totalAmount: 60638,
    createdAt: 'Yesterday, 7:30 pm',
    events: [
      { stage: 0, actorName: 'Rohit', createdAt: 'Yesterday, 7:30 pm' },
      { stage: 1, actorName: 'Manmeet', createdAt: 'Yesterday, 7:45 pm' },
    ],
  },
  {
    id: 'o4',
    orderNo: 'SO-2146',
    partyId: 'C11',
    stage: 1,
    via: 'WhatsApp',
    trackingToken: 'hs2146',
    moqFlag: false,
    neededBy: '5 Dec evening',
    notes: 'Wedding on 6 Dec — 24 trays needed (22 ready)',
    items: [
      { productId: 'P5', qty: 24, unitRate: 690, belowMoq: false, isCustomRate: false },
      { productId: 'P2', qty: 150, unitRate: 78, belowMoq: false, isCustomRate: false },
    ],
    packagingCharge: 450,
    transportCharge: 600,
    otherCharges: 0,
    taxableAmount: 28260,
    gstAmount: 1466,
    totalAmount: 30776,
    createdAt: 'Yesterday, 12:30 pm',
    events: [
      { stage: 0, actorName: 'Rohit', createdAt: 'Yesterday, 12:30 pm' },
      { stage: 1, actorName: 'Rohit', createdAt: 'Yesterday, 12:55 pm' },
    ],
  },
  {
    id: 'o5',
    orderNo: 'SO-2145',
    partyId: 'C09',
    stage: 0,
    via: 'WhatsApp',
    trackingToken: 'gv2145',
    moqFlag: false,
    neededBy: 'Tomorrow',
    items: [
      { productId: 'P2', qty: 180, unitRate: 78, belowMoq: false, isCustomRate: false },
      { productId: 'P7', qty: 4, unitRate: 1150, belowMoq: true, isCustomRate: false },
    ],
    packagingCharge: 350,
    transportCharge: 500,
    otherCharges: 0,
    taxableAmount: 18640,
    gstAmount: 975,
    totalAmount: 20465,
    createdAt: 'Today, 9:40 am',
    events: [{ stage: 0, actorName: 'WhatsApp AI', createdAt: 'Today, 9:40 am' }],
  },
  {
    id: 'o6',
    orderNo: 'SO-2144',
    partyId: 'C12',
    stage: 3,
    via: 'WhatsApp',
    trackingToken: 'ZD418',
    moqFlag: false,
    neededBy: 'Today morning',
    items: [
      { productId: 'P2', qty: 300, unitRate: 75, belowMoq: false, isCustomRate: true },
      { productId: 'P7', qty: 10, unitRate: 1150, belowMoq: false, isCustomRate: false },
    ],
    packagingCharge: 900,
    transportCharge: 650,
    otherCharges: 0,
    taxableAmount: 34000,
    gstAmount: 1778,
    totalAmount: 37328,
    createdAt: 'Yesterday, 8:30 am',
    events: [
      { stage: 0, actorName: 'Rohit', createdAt: 'Yesterday, 8:30 am' },
      { stage: 1, actorName: 'Rohit', createdAt: 'Yesterday, 8:50 am' },
      { stage: 2, actorName: 'Sonu', createdAt: 'Yesterday, 4:00 pm' },
      { stage: 3, actorName: 'Sonu', createdAt: 'Yesterday, 10:00 pm' },
    ],
    dispatch: {
      mode: 'Train',
      operatorName: 'Lucknow Mail (12229)',
      vehicleNo: 'Parcel van, coach SLR-2',
      lrReceiptNo: 'PR 418823',
      boxesCount: 3,
      gelPacksCount: 12,
      etaText: 'Today, 9:45 am',
    },
  },
];

const INITIAL_RAW_MATERIALS: RawMaterial[] = [
  { id: 'RM1', code: 'KAT', name: 'Kataifi Pastry Shreds', nameHi: 'कताइफी सेवइयां', unit: 'kg', currentStock: 145, latestRate: 260, reorderLevel: 40 },
  { id: 'RM2', code: 'CHE', name: 'Akawi / Mozzarella Kunafa Cheese', nameHi: 'कुनाफा चीज़', unit: 'kg', currentStock: 92, latestRate: 440, reorderLevel: 30 },
  { id: 'RM3', code: 'PST', name: 'Iranian Pistachio Kernel', nameHi: 'पिस्ता गिरी', unit: 'kg', currentStock: 24, latestRate: 1680, reorderLevel: 10 },
  { id: 'RM4', code: 'GHE', name: 'Pure Clarified Butter (Ghee)', nameHi: 'शुद्ध देसी घी', unit: 'L', currentStock: 48, latestRate: 620, reorderLevel: 15 },
  { id: 'RM5', code: 'NUT', name: 'Hazelnut Cocoa Spread', nameHi: 'हेज़लनट चॉकलेट स्प्रेड', unit: 'kg', currentStock: 34, latestRate: 780, reorderLevel: 12 },
  { id: 'RM6', code: 'SYR', name: 'Rose & Blossom Sugar Syrup', nameHi: 'गुलाब चाशनी', unit: 'L', currentStock: 68, latestRate: 95, reorderLevel: 20 },
  { id: 'RM7', code: 'TRY', name: 'Foil / Cup Packaging Unit', nameHi: 'फॉइल ट्रे / कप', unit: 'pc', currentStock: 2400, latestRate: 4.5, reorderLevel: 600 },
];

const INITIAL_RECIPES: Recipe[] = [
  {
    id: 'R1',
    productId: 'P1',
    version: 2,
    overheadPerUnit: 8,
    items: [
      { rawMaterialId: 'RM1', qtyPerUnit: 0.055 },
      { rawMaterialId: 'RM2', qtyPerUnit: 0.045 },
      { rawMaterialId: 'RM4', qtyPerUnit: 0.012 },
      { rawMaterialId: 'RM6', qtyPerUnit: 0.015 },
      { rawMaterialId: 'RM7', qtyPerUnit: 1 },
    ],
  },
  {
    id: 'R2',
    productId: 'P2',
    version: 2,
    overheadPerUnit: 9,
    items: [
      { rawMaterialId: 'RM1', qtyPerUnit: 0.055 },
      { rawMaterialId: 'RM2', qtyPerUnit: 0.035 },
      { rawMaterialId: 'RM3', qtyPerUnit: 0.014 },
      { rawMaterialId: 'RM4', qtyPerUnit: 0.012 },
      { rawMaterialId: 'RM7', qtyPerUnit: 1 },
    ],
  },
  {
    id: 'R3',
    productId: 'P3',
    version: 1,
    overheadPerUnit: 8.5,
    items: [
      { rawMaterialId: 'RM1', qtyPerUnit: 0.055 },
      { rawMaterialId: 'RM5', qtyPerUnit: 0.038 },
      { rawMaterialId: 'RM4', qtyPerUnit: 0.01 },
      { rawMaterialId: 'RM7', qtyPerUnit: 1 },
    ],
  },
  {
    id: 'R4',
    productId: 'P4',
    version: 1,
    overheadPerUnit: 5,
    items: [
      { rawMaterialId: 'RM1', qtyPerUnit: 0.028 },
      { rawMaterialId: 'RM2', qtyPerUnit: 0.02 },
      { rawMaterialId: 'RM4', qtyPerUnit: 0.006 },
      { rawMaterialId: 'RM7', qtyPerUnit: 1 },
    ],
  },
  {
    id: 'R5',
    productId: 'P5',
    version: 1,
    overheadPerUnit: 45,
    items: [
      { rawMaterialId: 'RM1', qtyPerUnit: 0.65 },
      { rawMaterialId: 'RM2', qtyPerUnit: 0.45 },
      { rawMaterialId: 'RM3', qtyPerUnit: 0.08 },
      { rawMaterialId: 'RM4', qtyPerUnit: 0.14 },
      { rawMaterialId: 'RM7', qtyPerUnit: 1 },
    ],
  },
  {
    id: 'R6',
    productId: 'P6',
    version: 1,
    overheadPerUnit: 18,
    items: [
      { rawMaterialId: 'RM1', qtyPerUnit: 1.0 },
      { rawMaterialId: 'RM7', qtyPerUnit: 1 },
    ],
  },
  {
    id: 'R7',
    productId: 'P7',
    version: 1,
    overheadPerUnit: 35,
    items: [
      { rawMaterialId: 'RM1', qtyPerUnit: 0.35 },
      { rawMaterialId: 'RM3', qtyPerUnit: 0.32 },
      { rawMaterialId: 'RM5', qtyPerUnit: 0.35 },
      { rawMaterialId: 'RM7', qtyPerUnit: 1 },
    ],
  },
  {
    id: 'R8',
    productId: 'P8',
    version: 1,
    overheadPerUnit: 6,
    items: [
      { rawMaterialId: 'RM1', qtyPerUnit: 0.04 },
      { rawMaterialId: 'RM2', qtyPerUnit: 0.025 },
      { rawMaterialId: 'RM4', qtyPerUnit: 0.008 },
      { rawMaterialId: 'RM7', qtyPerUnit: 1 },
    ],
  },
];

const INITIAL_LOTS: FinishedStockLot[] = [
  { id: 'L1', productId: 'P1', lotCode: 'CHS-261221-01', qtyInitial: 500, qtyRemaining: 340, madeAt: '21 Dec 2026', bestBeforeAt: '04 Feb 2027', daysUntilExpiry: 42 },
  { id: 'L2', productId: 'P1', lotCode: 'CHS-261223-02', qtyInitial: 500, qtyRemaining: 500, madeAt: '23 Dec 2026', bestBeforeAt: '06 Feb 2027', daysUntilExpiry: 44 },
  { id: 'L3', productId: 'P2', lotCode: 'PST-261222-01', qtyInitial: 800, qtyRemaining: 620, madeAt: '22 Dec 2026', bestBeforeAt: '05 Feb 2027', daysUntilExpiry: 43 },
  { id: 'L4', productId: 'P2', lotCode: 'PST-261224-01', qtyInitial: 640, qtyRemaining: 640, madeAt: '24 Dec 2026', bestBeforeAt: '07 Feb 2027', daysUntilExpiry: 45 },
  { id: 'L5', productId: 'P3', lotCode: 'NUT-261115-01', qtyInitial: 300, qtyRemaining: 210, madeAt: '15 Nov 2026', bestBeforeAt: '30 Dec 2026', daysUntilExpiry: 6 },
  { id: 'L6', productId: 'P5', lotCode: 'TRY-261223-01', qtyInitial: 30, qtyRemaining: 22, madeAt: '23 Dec 2026', bestBeforeAt: '06 Feb 2027', daysUntilExpiry: 44 },
];

const INITIAL_PRODUCTION: ProductionEntry[] = [
  { id: 'PE1', productId: 'P2', qtyProduced: 640, qtyRejected: 6, lotCode: 'PST-261224-01', enteredBy: 'Ramesh', enteredAt: 'Today, 8:40 am', dayOffset: 0 },
  { id: 'PE2', productId: 'P1', qtyProduced: 500, qtyRejected: 4, lotCode: 'CHS-261223-02', enteredBy: 'Ramesh', enteredAt: 'Yesterday, 4:15 pm', dayOffset: 1 },
  { id: 'PE3', productId: 'P5', qtyProduced: 30, qtyRejected: 1, lotCode: 'TRY-261223-01', enteredBy: 'Sonu', enteredAt: 'Yesterday, 2:10 pm', dayOffset: 1 },
  { id: 'PE4', productId: 'P2', qtyProduced: 800, qtyRejected: 8, lotCode: 'PST-261222-01', enteredBy: 'Ramesh', enteredAt: '22 Dec, 5:00 pm', dayOffset: 2 },
  { id: 'PE5', productId: 'P1', qtyProduced: 500, qtyRejected: 5, lotCode: 'CHS-261221-01', enteredBy: 'Ramesh', enteredAt: '21 Dec, 3:45 pm', dayOffset: 3 },
  { id: 'PE6', productId: 'P4', qtyProduced: 450, qtyRejected: 3, lotCode: 'CUP-261220-01', enteredBy: 'Sonu', enteredAt: '20 Dec, 4:20 pm', dayOffset: 4 },
  { id: 'PE7', productId: 'P8', qtyProduced: 400, qtyRejected: 4, lotCode: 'ROL-261219-01', enteredBy: 'Ramesh', enteredAt: '19 Dec, 3:10 pm', dayOffset: 5 },
];

const INITIAL_FREEZER_LOGS: FreezerLog[] = [
  { id: 'FL1', unitName: 'Deep Freezer A (-18°C)', tempC: -18.4, loggedBy: 'Ramesh', loggedAt: 'Today, 8:00 am' },
  { id: 'FL2', unitName: 'Blast Chiller (-24°C)', tempC: -24.1, loggedBy: 'Ramesh', loggedAt: 'Today, 8:05 am' },
  { id: 'FL3', unitName: 'Dispatch Holding (-18°C)', tempC: -17.6, loggedBy: 'Imran', loggedAt: 'Today, 9:15 am' },
  { id: 'FL4', unitName: 'Deep Freezer A (-18°C)', tempC: -18.2, loggedBy: 'Sonu', loggedAt: 'Yesterday, 6:00 pm' },
];

const INITIAL_INVOICES: Invoice[] = [
  {
    id: 'INV1',
    invoiceNo: 'EKM-26-1223-2144',
    orderId: 'o6',
    partyId: 'C12',
    placeOfSupply: 'Delhi',
    isInterstate: true,
    itemsSubtotal: 34000,
    packagingCharge: 900,
    transportCharge: 650,
    otherCharges: 0,
    taxableValue: 35550,
    cgstAmount: 0,
    sgstAmount: 0,
    igstAmount: 1778,
    totalAmount: 37328,
    paidAmount: 0,
    status: 'unpaid',
    issuedAt: 'Yesterday, 10:00 pm',
    lotCodes: ['PST-261222-01'],
  },
];

const INITIAL_PURCHASE_BILLS: PurchaseBill[] = [
  {
    id: 'PB1',
    billNo: 'SUP-8841',
    supplierName: 'Awadh Dairy & Ghee Traders',
    paymentMode: 'UPI',
    isPaid: true,
    fileName: 'bill_8841.pdf',
    totalAmount: 37280,
    billDate: '22 Dec 2026',
    items: [
      { rawMaterialId: 'RM2', qty: 40, unitRate: 440 },
      { rawMaterialId: 'RM4', qty: 32, unitRate: 615 },
    ],
  },
  {
    id: 'PB2',
    billNo: 'DRY-3092',
    supplierName: 'Kesar Dry Fruits Wholesale',
    paymentMode: 'Credit',
    isPaid: false,
    fileName: 'kesar_3092.jpg',
    totalAmount: 25200,
    billDate: '23 Dec 2026',
    items: [{ rawMaterialId: 'RM3', qty: 15, unitRate: 1680 }],
  },
];

const INITIAL_AUDITS: StockAuditEntry[] = [
  {
    id: 'AUD1',
    auditedBy: 'Manmeet',
    auditedAt: '21 Dec 2026',
    totalVarianceValue: -1570,
    items: [
      { rawMaterialId: 'RM1', systemQty: 150, physicalQty: 147, varianceQty: -3, varianceValue: -780 },
      { rawMaterialId: 'RM4', systemQty: 50, physicalQty: 49, varianceQty: -1, varianceValue: -620 },
      { rawMaterialId: 'RM2', systemQty: 92, physicalQty: 91.6, varianceQty: -0.4, varianceValue: -170 },
    ],
  },
];

const INITIAL_PAYMENTS: PaymentRecord[] = [
  {
    id: 'PAY1',
    invoiceId: 'INV1',
    partyId: 'C12',
    amount: 15000,
    mode: 'UPI',
    referenceNo: 'UTR4359012281',
    paidAt: 'Today, 11:20 am',
  },
];

const INITIAL_EXPENSES: ExpenseRecord[] = [
  { id: 'EXP1', category: 'Kitchen Gas & Power', description: 'Commercial LPG cylinders (x4)', amount: 7400, mode: 'UPI', incurredAt: '23 Dec 2026' },
  { id: 'EXP2', category: 'Fuel & Transport', description: 'Lucknow local delivery van fuel', amount: 2800, mode: 'Cash', incurredAt: '23 Dec 2026' },
  { id: 'EXP3', category: 'Packaging', description: 'Thermocol boxes & gel-pack refill', amount: 6200, mode: 'Bank', incurredAt: '22 Dec 2026' },
  { id: 'EXP4', category: 'Staff & Rent', description: 'Central kitchen electricity & water', amount: 9500, mode: 'Bank', incurredAt: '20 Dec 2026' },
];

const INITIAL_WA_MESSAGES: WhatsappMessage[] = [
  { id: 'WM1', partyId: 'C02', direction: 'in', body: 'Assalamualaikum bhai, aaj sham 6 baje tak 50 pistachio kunafa aur 15 nutella kunafa bhej dena.', intent: 'order', createdAt: 'Today, 7:54 am' },
  { id: 'WM2', partyId: 'C02', direction: 'out', body: 'Order SO-2148 confirmed! Track live: /t/bl2148', intent: 'status', createdAt: 'Today, 8:01 am' },
  { id: 'WM3', partyId: 'C06', direction: 'in', body: 'Bhai kal 40 cheese kunafa aur 20 nutella kunafa Kanpur Volvo se bhej dijiye.', intent: 'order', createdAt: 'Today, 10:12 am' },
  { id: 'WM4', partyId: 'C12', direction: 'in', body: 'Lucknow Mail train parcel pahunch gaya, 1 box me thoda thaw lag raha hai.', intent: 'complaint', createdAt: 'Today, 10:35 am' },
];

const INITIAL_AI_DRAFTS: AiOrderDraft[] = [
  {
    id: 'AID1',
    messageId: 'WM3',
    partyId: 'C06',
    items: [
      { productId: 'P1', qty: 40 },
      { productId: 'P3', qty: 20 },
    ],
    confidence: 0.94,
    moqFlag: false,
    status: 'pending',
    createdAt: 'Today, 10:12 am',
  },
];

const INITIAL_COMPLAINTS: Complaint[] = [
  {
    id: 'CMP1',
    complaintNo: 'CMP-104',
    partyId: 'C12',
    orderId: 'o6',
    lotCode: 'PST-261222-01',
    routeInfo: 'Train - Lucknow Mail (12229)',
    category: 'Temperature / Thawing',
    description: '1 thermocol box arrived slightly thawed near coach door; party requested check.',
    severity: 'high',
    status: 'open',
    assignedTo: 'Manmeet',
    slaRemainingMins: 85,
    createdAt: 'Today, 10:35 am',
  },
  {
    id: 'CMP2',
    complaintNo: 'CMP-103',
    partyId: 'C06',
    orderId: 'o3',
    lotCode: 'CHS-261221-01',
    routeInfo: 'Bus - Kanpur Volvo, Alambagh',
    category: 'Short Quantity',
    description: '2 cups crushed in top tray during bus unloading.',
    severity: 'medium',
    status: 'resolved',
    assignedTo: 'Rohit',
    slaRemainingMins: 0,
    resolutionNote: 'Issued 2-unit credit adjustment on next order.',
    createdAt: 'Yesterday, 6:20 pm',
  },
];

const INITIAL_LEADS: Lead[] = [
  { id: 'LD1', name: 'Saffron & Syrup Lounge', businessType: 'Dessert cafe', city: 'Lucknow', area: 'Hazratganj', contactName: 'Kabir', phone: '+91 98390 11223', source: 'Instagram', stage: 'sample_sent', ownerName: 'Sales Partner', nextFollowup: 'Tomorrow', sampleQtySent: 6 },
  { id: 'LD2', name: 'Kanpur Bakehouse', businessType: 'Bakery', city: 'Kanpur', area: 'Kakadeo', contactName: 'Neha', phone: '+91 99180 44556', source: 'IndiaMART', stage: 'trial', ownerName: 'Sales Partner', nextFollowup: 'Today 4:00 pm', sampleQtySent: 10 },
  { id: 'LD3', name: 'Kashi Heritage Sweets', businessType: 'Sweet shop', city: 'Varanasi', area: 'Lanka', contactName: 'Saurabh', phone: '+91 94152 88990', source: 'Referral', stage: 'contacted', ownerName: 'Manmeet', nextFollowup: '26 Dec 2026', sampleQtySent: 0 },
  { id: 'LD4', name: 'Nawab Courtyard Hotel', businessType: 'Hotel', city: 'Lucknow', area: 'Gomti Nagar', contactName: 'Chef Tariq', phone: '+91 97930 66778', source: 'Walk-in', stage: 'new', ownerName: 'Manmeet', nextFollowup: 'Today 6:00 pm', sampleQtySent: 0 },
];

const INITIAL_ESCALATION_RULES: EscalationRule[] = [
  { id: 'ER1', name: 'Complaint 2-Hour SLA Breach', triggerType: 'complaint_sla', slaMinutes: 120, notifyRole: 'Owner', isActive: true },
  { id: 'ER2', name: 'Below-MOQ Order Approval', triggerType: 'moq_override', slaMinutes: 30, notifyRole: 'Sales Desk', isActive: true },
  { id: 'ER3', name: 'Raw Material Below Reorder Level', triggerType: 'low_rm_stock', slaMinutes: 240, notifyRole: 'Owner', isActive: true },
  { id: 'ER4', name: 'Customer Cadence Overdue (Late / At Risk)', triggerType: 'radar_overdue', slaMinutes: 1440, notifyRole: 'Sales Rep', isActive: true },
];

const INITIAL_ESCALATIONS: EscalationInstance[] = [
  { id: 'ESC1', entityRef: 'CMP-104', title: 'High-severity thawing complaint open for Zaitoon Desserts (85m SLA left)', severity: 'high', assignedTo: 'Manmeet', status: 'open', triggeredAt: 'Today, 10:40 am' },
  { id: 'ESC2', entityRef: 'SO-2148', title: 'Below-MOQ order on Nutella Kunafa (15 pc vs 20 MOQ)', severity: 'medium', assignedTo: 'Rohit', status: 'acknowledged', triggeredAt: 'Today, 8:05 am' },
  { id: 'ESC3', entityRef: 'C03 / C09', title: 'Royal Sweets & Ghat View Cafe overdue vs. usual reorder cadence', severity: 'low', assignedTo: 'Sales Partner', status: 'open', triggeredAt: 'Today, 9:00 am' },
];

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
  addParty: (input: AddPartyInput) => Party;
  upsertPartyRate: (partyId: string, productId: string, customRate: number, pkgPerUnit?: number, transportOrder?: number) => void;
  applyFlatDiscount: (partyId: string, discountPct: number) => void;
  createOrder: (input: CreateOrderInput) => Order;
  advanceOrderStage: (orderId: string) => void;
  getOrderByToken: (token: string) => Order | undefined;
  enterProduction: (input: EnterProductionInput) => ProductionEntry | null;
  updateRecipeItem: (recipeId: string, rawMaterialId: string, qtyPerUnit: number) => void;
  updateRecipeOverhead: (recipeId: string, overheadPerUnit: number) => void;
  logFreezerTemp: (input: LogFreezerInput) => void;
  packOrder: (input: PackOrderInput) => void;
  dispatchOrder: (input: DispatchOrderInput) => Invoice | null;
  recordPurchaseBill: (input: RecordPurchaseBillInput) => PurchaseBill;
  markBillPaid: (billId: string) => void;
  submitStockAudit: (counts: Record<string, number>) => StockAuditEntry;
  recordPayment: (input: RecordPaymentInput) => void;
  addExpense: (input: AddExpenseInput) => void;
  simulateIncomingMessage: (partyId: string, body: string) => void;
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
  addLead: (input: { name: string; businessType: string; city: string; area: string; contactName: string; phone: string; source: string }) => void;
  advanceLeadStage: (leadId: string, stage: LeadStage) => void;
  convertLeadToParty: (leadId: string) => Party | null;
  toggleEscalationRule: (ruleId: string) => void;
  updateEscalationStatus: (id: string, status: EscalationInstance['status']) => void;
  askEkamQuery: (question: string) => string;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const ErpContext = createContext<ErpStoreValue | null>(null);

export const ErpProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, can, logAccess } = useAuth();
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [parties, setParties] = useState<Party[]>(INITIAL_PARTIES);
  const [partyRates, setPartyRates] = useState<PartyRate[]>(INITIAL_RATES);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [rawMaterials, setRawMaterials] = useState<RawMaterial[]>(INITIAL_RAW_MATERIALS);
  const [recipes, setRecipes] = useState<Recipe[]>(INITIAL_RECIPES);
  const [lots, setLots] = useState<FinishedStockLot[]>(INITIAL_LOTS);
  const [productionEntries, setProductionEntries] = useState<ProductionEntry[]>(INITIAL_PRODUCTION);
  const [freezerLogs, setFreezerLogs] = useState<FreezerLog[]>(INITIAL_FREEZER_LOGS);
  const [invoices, setInvoices] = useState<Invoice[]>(INITIAL_INVOICES);
  const [purchaseBills, setPurchaseBills] = useState<PurchaseBill[]>(INITIAL_PURCHASE_BILLS);
  const [stockAudits, setStockAudits] = useState<StockAuditEntry[]>(INITIAL_AUDITS);
  const [payments, setPayments] = useState<PaymentRecord[]>(INITIAL_PAYMENTS);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>(INITIAL_EXPENSES);
  const [waMessages, setWaMessages] = useState<WhatsappMessage[]>(INITIAL_WA_MESSAGES);
  const [aiDrafts, setAiDrafts] = useState<AiOrderDraft[]>(INITIAL_AI_DRAFTS);
  const [complaints, setComplaints] = useState<Complaint[]>(INITIAL_COMPLAINTS);
  const [leads, setLeads] = useState<Lead[]>(INITIAL_LEADS);
  const [escalationRules, setEscalationRules] = useState<EscalationRule[]>(INITIAL_ESCALATION_RULES);
  const [escalations, setEscalations] = useState<EscalationInstance[]>(INITIAL_ESCALATIONS);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage((cur) => (cur === msg ? null : cur)), 3400);
  };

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

  const addParty = (input: AddPartyInput): Party => {
    const idx = parties.length + 13;
    const id = `C${idx}`;
    const newParty: Party = {
      id,
      code: id,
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
      since: 'Dec 2026',
    };
    setParties((prev) => [newParty, ...prev]);

    if (input.customRates) {
      const newRates: PartyRate[] = [];
      Object.entries(input.customRates).forEach(([productId, rate]) => {
        const prod = getProduct(productId);
        if (prod && rate > 0 && rate !== prod.basePrice) {
          newRates.push({
            partyId: id,
            productId,
            customRate: rate,
            packagingChargePerUnit: 0,
            transportChargePerOrder: 0,
          });
        }
      });
      if (newRates.length) {
        setPartyRates((prev) => [...prev, ...newRates]);
      }
    }
    logAccess(`Created party ${newParty.name} (${newParty.city})`);
    showToast(`${newParty.name} added`);
    return newParty;
  };

  const upsertPartyRate = (
    partyId: string,
    productId: string,
    customRate: number,
    pkgPerUnit = 0,
    transportOrder = 0
  ) => {
    setPartyRates((prev) => {
      const filtered = prev.filter((r) => !(r.partyId === partyId && r.productId === productId));
      return [
        ...filtered,
        {
          partyId,
          productId,
          customRate,
          packagingChargePerUnit: pkgPerUnit,
          transportChargePerOrder: transportOrder,
        },
      ];
    });
    logAccess(`Updated custom rate for ${partyId} / ${productId} to ₹${customRate}`);
  };

  const applyFlatDiscount = (partyId: string, discountPct: number) => {
    setPartyRates((prev) => {
      const others = prev.filter((r) => r.partyId !== partyId);
      const next = products.map((p) => ({
        partyId,
        productId: p.id,
        customRate: Math.round(p.basePrice * (1 - discountPct / 100)),
        packagingChargePerUnit: 0,
        transportChargePerOrder: 0,
      }));
      return [...others, ...next];
    });
    logAccess(`Applied ${discountPct}% flat discount to party ${partyId}`);
    showToast(`Applied ${discountPct}% discount across all products`);
  };

  const createOrder = (input: CreateOrderInput): Order => {
    const items = input.lines
      .filter((l) => l.qty > 0)
      .map((l) => {
        const prod = getProduct(l.productId)!;
        const eff = getEffectiveRate(input.partyId, l.productId);
        return {
          productId: l.productId,
          qty: l.qty,
          unitRate: eff.rate,
          belowMoq: l.qty < prod.moq,
          isCustomRate: eff.isCustom,
        };
      });

    const moqFlag = items.some((i) => i.belowMoq);
    const taxableAmount = items.reduce((s, i) => s + i.qty * i.unitRate, 0);
    const chargesTotal = input.packagingCharge + input.transportCharge + input.otherCharges;
    const gstAmount = Math.round((taxableAmount + chargesTotal) * 0.05);
    const totalAmount = taxableAmount + chargesTotal + gstAmount;
    const numSuffix = 2150 + orders.length;
    const orderNo = `SO-${numSuffix}`;
    const token = `KH${numSuffix}`;

    const newOrder: Order = {
      id: `o-${Date.now()}`,
      orderNo,
      partyId: input.partyId,
      stage: 1,
      via: input.via,
      trackingToken: token,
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
      events: [
        { stage: 0, actorName: user.name, createdAt: 'Just now' },
        { stage: 1, actorName: user.name, createdAt: 'Just now' },
      ],
    };

    setOrders((prev) => [newOrder, ...prev]);
    logAccess(
      `Created order ${orderNo}${moqFlag ? ' (BELOW MOQ)' : ''}`
    );
    showToast(
      moqFlag
        ? `${orderNo} created with MOQ alert flagged for Owner`
        : `${orderNo} created and confirmed`
    );
    return newOrder;
  };

  const advanceOrderStage = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId || o.stage >= 4) return o;
        const nextStage = (o.stage + 1) as OrderStage;
        const party = getParty(o.partyId);
        const dispatch =
          nextStage === 3 && !o.dispatch
            ? {
                mode: party?.dispatchPreference.startsWith('Train')
                  ? ('Train' as const)
                  : party?.dispatchPreference.startsWith('Bus')
                    ? ('Bus' as const)
                    : ('Local' as const),
                operatorName: party?.dispatchPreference ?? 'Local delivery',
                vehicleNo: 'UP32 XX 4471',
                lrReceiptNo: `LR-${Math.floor(100000 + Math.random() * 899999)}`,
                boxesCount: 2,
                gelPacksCount: 8,
                etaText: 'Expected today evening',
              }
            : o.dispatch;
        return {
          ...o,
          stage: nextStage,
          dispatch,
          events: [
            ...o.events,
            { stage: nextStage, actorName: user.name, createdAt: 'Just now' },
          ],
        };
      })
    );
    showToast('Order stage updated & WhatsApp notification queued');
  };

  const getOrderByToken = (token: string) =>
    orders.find((o) => o.trackingToken.toLowerCase() === token.toLowerCase());

  const getRawMaterial = (id: string) => rawMaterials.find((rm) => rm.id === id);

  const getRecipeForProduct = (productId: string) =>
    recipes.find((r) => r.productId === productId);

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
    if (!prod) {
      return { openDemand: 0, readyStock: 0, minReadyStock: 0, target: 0 };
    }
    const openDemand = orders
      .filter((o) => o.stage < 3)
      .reduce((sum, o) => {
        const line = o.items.find((i) => i.productId === productId);
        return sum + (line ? line.qty : 0);
      }, 0);
    const target = Math.max(0, prod.minReadyStock + openDemand - prod.readyStock);
    return {
      openDemand,
      readyStock: prod.readyStock,
      minReadyStock: prod.minReadyStock,
      target,
    };
  };

  const enterProduction = (input: EnterProductionInput): ProductionEntry | null => {
    const prod = getProduct(input.productId);
    if (!prod || input.qtyProduced <= 0) return null;
    const qtyRejected = Math.max(0, input.qtyRejected ?? 0);
    const actor = input.actorName || user.name;
    const lotCode = `${prod.code}-261224-${String(productionEntries.length + 1).padStart(2, '0')}`;

    const entry: ProductionEntry = {
      id: `PE${Date.now()}`,
      productId: prod.id,
      qtyProduced: input.qtyProduced,
      qtyRejected,
      lotCode,
      enteredBy: actor,
      enteredAt: 'Just now',
      dayOffset: 0,
    };

    const newLot: FinishedStockLot = {
      id: `L${Date.now()}`,
      productId: prod.id,
      lotCode,
      qtyInitial: input.qtyProduced,
      qtyRemaining: input.qtyProduced,
      madeAt: 'Today',
      bestBeforeAt: '07 Feb 2027',
      daysUntilExpiry: 45,
    };

    setProductionEntries((prev) => [entry, ...prev]);
    setLots((prev) => [newLot, ...prev]);
    setProducts((prev) =>
      prev.map((p) =>
        p.id === prod.id ? { ...p, readyStock: p.readyStock + input.qtyProduced } : p,
      ),
    );

    const recipe = getRecipeForProduct(prod.id);
    if (recipe) {
      const totalConsumed = input.qtyProduced + qtyRejected;
      setRawMaterials((prev) =>
        prev.map((rm) => {
          const item = recipe.items.find((i) => i.rawMaterialId === rm.id);
          if (!item) return rm;
          const nextStock = Math.max(0, Math.round((rm.currentStock - item.qtyPerUnit * totalConsumed) * 100) / 100);
          return { ...rm, currentStock: nextStock };
        }),
      );
    }

    logAccess(`Logged production ${input.qtyProduced} ${prod.unit} ${prod.code} (${lotCode})`);
    showToast(`+${input.qtyProduced} ${prod.unit} ${prod.name} added (${lotCode})`);
    return entry;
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
  };

  const updateRecipeOverhead = (recipeId: string, overheadPerUnit: number) => {
    setRecipes((prev) =>
      prev.map((r) =>
        r.id === recipeId ? { ...r, overheadPerUnit: Math.max(0, overheadPerUnit) } : r,
      ),
    );
  };

  const logFreezerTemp = (input: LogFreezerInput) => {
    const entry: FreezerLog = {
      id: `FL${Date.now()}`,
      unitName: input.unitName,
      tempC: input.tempC,
      loggedBy: input.actorName || user.name,
      notes: input.notes,
      loggedAt: 'Just now',
    };
    setFreezerLogs((prev) => [entry, ...prev]);
    if (input.tempC > -15) {
      showToast(`Alert: ${input.unitName} logged at ${input.tempC}°C (above -15°C threshold)`);
    } else {
      showToast(`${input.unitName}: ${input.tempC}°C logged`);
    }
  };

  const getInvoice = (id: string) => invoices.find((inv) => inv.id === id);
  const getOrderInvoice = (orderId: string) => invoices.find((inv) => inv.orderId === orderId);

  const packOrder = (input: PackOrderInput) => {
    const actor = input.actorName || user.name;
    if (input.lotAllocations.length > 0) {
      setLots((prev) =>
        prev.map((lot) => {
          const alloc = input.lotAllocations.find((a) => a.lotId === lot.id);
          if (!alloc) return lot;
          return { ...lot, qtyRemaining: Math.max(0, lot.qtyRemaining - alloc.qty) };
        }),
      );
      setProducts((prev) =>
        prev.map((prod) => {
          const totalUsed = input.lotAllocations
            .filter((a) => a.productId === prod.id)
            .reduce((s, a) => s + a.qty, 0);
          if (!totalUsed) return prod;
          return { ...prod, readyStock: Math.max(0, prod.readyStock - totalUsed) };
        }),
      );
    }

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
              events: [
                ...o.events,
                { stage: 2, actorName: actor, createdAt: 'Just now' },
              ],
            },
      ),
    );
    logAccess(`Packed order ${input.orderId} (${input.boxesCount} boxes, ${input.gelPacksCount} gel packs)`);
    showToast(`Order packed (${input.boxesCount} boxes, ${input.gelPacksCount} gel packs)`);
  };

  const dispatchOrder = (input: DispatchOrderInput): Invoice | null => {
    const order = orders.find((o) => o.id === input.orderId);
    if (!order) return null;
    const party = getParty(order.partyId);
    const actor = input.actorName || user.name;

    setOrders((prev) =>
      prev.map((o) =>
        o.id !== order.id
          ? o
          : {
              ...o,
              stage: 3,
              dispatch: {
                mode: input.mode,
                operatorName: input.operatorName,
                vehicleNo: input.vehicleNo,
                lrReceiptNo: input.lrReceiptNo,
                boxesCount: o.dispatch?.boxesCount ?? 2,
                gelPacksCount: o.dispatch?.gelPacksCount ?? 8,
                etaText: input.etaText || 'Expected today',
              },
              events: [
                ...o.events,
                { stage: 3, actorName: actor, createdAt: 'Just now' },
              ],
            },
      ),
    );

    const existing = invoices.find((inv) => inv.orderId === order.id);
    if (existing) {
      showToast(`Dispatched ${order.orderNo} via ${input.mode}`);
      return existing;
    }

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
    const igstAmount = isInterstate ? gstTotal : 0;

    const newInvoice: Invoice = {
      id: `INV${Date.now()}`,
      invoiceNo: `EKM-26-1224-${order.orderNo.slice(-4)}`,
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
      igstAmount,
      totalAmount: taxableValue + gstTotal,
      paidAmount: 0,
      status: 'unpaid',
      issuedAt: 'Just now',
      lotCodes: order.items.map((it) => {
        const lot = lots.find((l) => l.productId === it.productId && l.qtyRemaining > 0);
        return lot?.lotCode ?? `${it.productId}-FIFO`;
      }),
    };

    setInvoices((prev) => [newInvoice, ...prev]);
    logAccess(`Dispatched ${order.orderNo} & issued ${newInvoice.invoiceNo}`);
    showToast(`Dispatched ${order.orderNo} & generated ${newInvoice.invoiceNo}`);
    return newInvoice;
  };

  const recordPurchaseBill = (input: RecordPurchaseBillInput): PurchaseBill => {
    const totalAmount = input.items.reduce((sum, it) => sum + it.qty * it.unitRate, 0);
    const bill: PurchaseBill = {
      id: `PB${Date.now()}`,
      billNo: input.billNo,
      supplierName: input.supplierName,
      paymentMode: input.paymentMode,
      isPaid: input.isPaid,
      fileName: input.fileName,
      totalAmount: Math.round(totalAmount * 100) / 100,
      billDate: 'Today',
      items: input.items,
    };
    setPurchaseBills((prev) => [bill, ...prev]);
    setRawMaterials((prev) =>
      prev.map((rm) => {
        const line = input.items.find((i) => i.rawMaterialId === rm.id);
        if (!line) return rm;
        return {
          ...rm,
          currentStock: Math.round((rm.currentStock + line.qty) * 100) / 100,
          latestRate: line.unitRate,
        };
      }),
    );
    logAccess(`Recorded purchase bill ${bill.billNo} (${bill.supplierName})`);
    showToast(`Bill ${bill.billNo} saved — RM stock & recipe rates updated`);
    return bill;
  };

  const markBillPaid = (billId: string) => {
    setPurchaseBills((prev) => prev.map((b) => (b.id === billId ? { ...b, isPaid: true } : b)));
    showToast('Supplier bill marked as paid');
  };

  const submitStockAudit = (counts: Record<string, number>): StockAuditEntry => {
    const items: StockAuditItem[] = rawMaterials.map((rm) => {
      const physicalQty = counts[rm.id] !== undefined ? counts[rm.id] : rm.currentStock;
      const varianceQty = Math.round((physicalQty - rm.currentStock) * 100) / 100;
      const varianceValue = Math.round(varianceQty * rm.latestRate * 100) / 100;
      return {
        rawMaterialId: rm.id,
        systemQty: rm.currentStock,
        physicalQty,
        varianceQty,
        varianceValue,
      };
    });

    const totalVarianceValue = Math.round(
      items.reduce((sum, it) => sum + it.varianceValue, 0) * 100,
    ) / 100;

    const entry: StockAuditEntry = {
      id: `AUD${Date.now()}`,
      auditedBy: user.name,
      auditedAt: 'Just now',
      totalVarianceValue,
      items: items.filter((i) => i.varianceQty !== 0),
    };

    setStockAudits((prev) => [entry, ...prev]);
    setRawMaterials((prev) =>
      prev.map((rm) => ({
        ...rm,
        currentStock: counts[rm.id] !== undefined ? Math.max(0, counts[rm.id]) : rm.currentStock,
      })),
    );
    logAccess(`Submitted store stock audit (variance ₹${totalVarianceValue})`);
    showToast('Store stock audit saved & reconciled');
    return entry;
  };

  const recordPayment = (input: RecordPaymentInput) => {
    const inv = invoices.find((i) => i.id === input.invoiceId);
    if (!inv || input.amount <= 0) return;

    const pay: PaymentRecord = {
      id: `PAY${Date.now()}`,
      invoiceId: inv.id,
      partyId: inv.partyId,
      amount: input.amount,
      mode: input.mode,
      referenceNo: input.referenceNo,
      screenshotName: input.screenshotName,
      paidAt: 'Just now',
    };
    setPayments((prev) => [pay, ...prev]);
    setInvoices((prev) =>
      prev.map((i) => {
        if (i.id !== inv.id) return i;
        const nextPaid = Math.min(i.totalAmount, i.paidAmount + input.amount);
        const status: Invoice['status'] =
          nextPaid >= i.totalAmount ? 'paid' : nextPaid > 0 ? 'partial' : 'unpaid';
        return { ...i, paidAmount: nextPaid, status };
      }),
    );
    logAccess(`Recorded payment ₹${input.amount} against ${inv.invoiceNo}`);
    showToast(`Payment recorded for ${inv.invoiceNo}`);
  };

  const addExpense = (input: AddExpenseInput) => {
    const exp: ExpenseRecord = {
      id: `EXP${Date.now()}`,
      category: input.category,
      description: input.description,
      amount: input.amount,
      mode: input.mode,
      incurredAt: 'Today',
    };
    setExpenses((prev) => [exp, ...prev]);
    logAccess(`Added expense: ${input.category} ₹${input.amount}`);
    showToast(`Expense ₹${input.amount} logged`);
  };

  const simulateIncomingMessage = (partyId: string, body: string) => {
    const trimmed = body.trim();
    if (!trimmed) return;
    const lower = trimmed.toLowerCase();
    const isComplaint =
      lower.includes('melt') ||
      lower.includes('thaw') ||
      lower.includes('damage') ||
      lower.includes('kharab') ||
      lower.includes('short');
    const isStatus =
      lower.includes('status') || lower.includes('track') || lower.includes('kahan');

    const skuPatterns: { productId: string; keywords: string[] }[] = [
      { productId: 'P1', keywords: ['cheese', 'classic'] },
      { productId: 'P2', keywords: ['pistachio', 'pista'] },
      { productId: 'P3', keywords: ['nutella', 'hazelnut'] },
      { productId: 'P4', keywords: ['cup', 'mini'] },
      { productId: 'P5', keywords: ['tray', 'party'] },
      { productId: 'P6', keywords: ['kataifi', 'dough'] },
      { productId: 'P7', keywords: ['dubai', 'filling'] },
      { productId: 'P8', keywords: ['roll'] },
    ];

    const parsedItems: { productId: string; qty: number }[] = [];
    for (const sku of skuPatterns) {
      for (const kw of sku.keywords) {
        const re = new RegExp(`(\\d+)\\s*(?:pc|pcs|tray|trays|kg)?\\s*${kw}`, 'i');
        const m = lower.match(re);
        if (m) {
          parsedItems.push({ productId: sku.productId, qty: Number(m[1]) });
          break;
        }
      }
    }

    const intent: WhatsappMessage['intent'] = isComplaint
      ? 'complaint'
      : isStatus
        ? 'status'
        : parsedItems.length > 0
          ? 'order'
          : 'general';

    const msgId = `WM${Date.now()}`;
    const msg: WhatsappMessage = {
      id: msgId,
      partyId,
      direction: 'in',
      body: trimmed,
      intent,
      createdAt: 'Just now',
    };
    setWaMessages((prev) => [...prev, msg]);

    if (intent === 'order' && parsedItems.length > 0) {
      const moqFlag = parsedItems.some((it) => {
        const prod = getProduct(it.productId);
        return prod ? it.qty < prod.moq : false;
      });
      const draft: AiOrderDraft = {
        id: `AID${Date.now()}`,
        messageId: msgId,
        partyId,
        items: parsedItems,
        confidence: 0.92,
        moqFlag,
        status: 'pending',
        createdAt: 'Just now',
      };
      setAiDrafts((prev) => [draft, ...prev]);
      showToast('AI Order Draft created from WhatsApp message');
    } else if (intent === 'complaint') {
      const latestOrder = orders.find((o) => o.partyId === partyId);
      const party = getParty(partyId);
      const cmp: Complaint = {
        id: `CMP${Date.now()}`,
        complaintNo: `CMP-${Math.floor(105 + complaints.length)}`,
        partyId,
        orderId: latestOrder?.id,
        lotCode: lots.find((l) => l.qtyRemaining > 0)?.lotCode,
        routeInfo: party?.dispatchPreference,
        category: 'Customer Quality / Transit Issue',
        description: trimmed,
        severity: 'high',
        status: 'open',
        assignedTo: 'Owner',
        slaRemainingMins: 120,
        createdAt: 'Just now',
      };
      setComplaints((prev) => [cmp, ...prev]);
      showToast(`Auto-created complaint ${cmp.complaintNo} (2h SLA)`);
    } else if (intent === 'status') {
      const latestOrder = orders.find((o) => o.partyId === partyId);
      if (latestOrder) {
        setWaMessages((prev) => [
          ...prev,
          {
            id: `WM${Date.now() + 1}`,
            partyId,
            direction: 'out',
            body: `Auto-reply: Your order ${latestOrder.orderNo} is currently "${STAGE_LABELS[latestOrder.stage]}". Live tracker: /t/${latestOrder.trackingToken}`,
            intent: 'status',
            createdAt: 'Just now',
          },
        ]);
        showToast(`Auto-replied with tracker /t/${latestOrder.trackingToken}`);
      }
    }
  };

  const sendWhatsappReply = (partyId: string, body: string) => {
    const trimmed = body.trim();
    if (!trimmed) return;
    setWaMessages((prev) => [
      ...prev,
      {
        id: `WM${Date.now()}`,
        partyId,
        direction: 'out',
        body: trimmed,
        intent: 'general',
        createdAt: 'Just now',
      },
    ]);
    showToast('WhatsApp reply sent via server (number masked)');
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
      prev.map((d) =>
        d.id === draftId ? { ...d, status: 'converted', convertedOrderId: created.id } : d,
      ),
    );
    return created;
  };

  const dismissAiDraft = (draftId: string) => {
    setAiDrafts((prev) =>
      prev.map((d) => (d.id === draftId ? { ...d, status: 'dismissed' } : d)),
    );
    showToast('AI draft dismissed');
  };

  const updateComplaintStatus = (
    id: string,
    status: Complaint['status'],
    resolutionNote?: string,
  ) => {
    setComplaints((prev) =>
      prev.map((c) =>
        c.id !== id
          ? c
          : {
              ...c,
              status,
              slaRemainingMins: status === 'resolved' ? 0 : c.slaRemainingMins,
              resolutionNote: resolutionNote ?? c.resolutionNote,
            },
      ),
    );
    showToast(`Complaint updated to ${status}`);
  };

  const getPartyRadarStatus = (partyId: string) => {
    const party = getParty(partyId);
    const cadenceDays = party?.usualCadenceDays ?? 7;
    const partyOrders = orders.filter((o) => o.partyId === partyId);
    const seedDaysMap: Record<string, number> = {
      C01: 0,
      C02: 0,
      C03: 3,
      C06: 6,
      C07: 4,
      C09: 19,
      C11: 35,
      C12: 1,
    };
    const daysSinceLast =
      partyOrders.some((o) => o.createdAt.startsWith('Just') || o.createdAt.startsWith('Today'))
        ? 0
        : (seedDaysMap[partyId] ?? cadenceDays);

    const status: 'on_track' | 'due' | 'late' | 'risk' =
      daysSinceLast >= cadenceDays * 2
        ? 'risk'
        : daysSinceLast > cadenceDays
          ? 'late'
          : daysSinceLast === cadenceDays || daysSinceLast >= cadenceDays - 1
            ? 'due'
            : 'on_track';

    return { status, daysSinceLast, cadenceDays };
  };

  const sendReorderReminder = (partyId: string) => {
    const party = getParty(partyId);
    if (!party) return;
    sendWhatsappReply(
      partyId,
      `Namaste ${party.contactName}, checking in from Ekam Kunafa House — ready for your next ${party.city} restock? Reply with quantities anytime!`,
    );
    showToast(`Reorder reminder sent to ${getPartyDisplayName(party)}`);
  };

  const addLead = (input: {
    name: string;
    businessType: string;
    city: string;
    area: string;
    contactName: string;
    phone: string;
    source: string;
  }) => {
    const newLead: Lead = {
      id: `LD${Date.now()}`,
      ...input,
      stage: 'new',
      ownerName: user.name,
      nextFollowup: 'Tomorrow',
      sampleQtySent: 0,
    };
    setLeads((prev) => [newLead, ...prev]);
    showToast(`Lead "${newLead.name}" added`);
  };

  const advanceLeadStage = (leadId: string, stage: LeadStage) => {
    setLeads((prev) =>
      prev.map((l) => {
        if (l.id !== leadId) return l;
        const sampleQtySent =
          stage === 'sample_sent' && l.sampleQtySent === 0 ? 6 : l.sampleQtySent;
        return { ...l, stage, sampleQtySent };
      }),
    );
    if (stage === 'sample_sent') {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === 'P1' ? { ...p, readyStock: Math.max(0, p.readyStock - 6) } : p,
        ),
      );
      showToast('Sample sent (6 pcs deducted from Ready Stock)');
    } else {
      showToast(`Lead moved to ${stage.replace('_', ' ')}`);
    }
  };

  const convertLeadToParty = (leadId: string): Party | null => {
    const lead = leads.find((l) => l.id === leadId);
    if (!lead || lead.convertedPartyId) return null;
    const party = addParty({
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
    setLeads((prev) =>
      prev.map((l) =>
        l.id === leadId ? { ...l, stage: 'won', convertedPartyId: party.id } : l,
      ),
    );
    return party;
  };

  const toggleEscalationRule = (ruleId: string) => {
    setEscalationRules((prev) =>
      prev.map((r) => (r.id === ruleId ? { ...r, isActive: !r.isActive } : r)),
    );
    showToast('Escalation rule updated');
  };

  const updateEscalationStatus = (id: string, status: EscalationInstance['status']) => {
    setEscalations((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
    showToast(`Escalation marked ${status}`);
  };

  const askEkamQuery = (question: string): string => {
    const q = question.toLowerCase();
    if (q.includes('revenue') || q.includes('sales') || q.includes('kitna') || q.includes('bikri')) {
      const total = orders.reduce((s, o) => s + o.totalAmount, 0);
      return `Total active order value across ${orders.length} orders is ₹${total.toLocaleString('en-IN')} (incl. GST).`;
    }
    if (q.includes('stock') || q.includes('low') || q.includes('kam') || q.includes('short')) {
      const lowSkus = products.filter((p) => p.readyStock < p.minReadyStock);
      const lowRms = rawMaterials.filter((rm) => rm.currentStock <= rm.reorderLevel);
      return `Low Ready Stock SKUs (${lowSkus.length}): ${lowSkus.map((p) => `${p.name} (${p.readyStock}/${p.minReadyStock})`).join(', ') || 'None'}. Low Raw Materials (${lowRms.length}): ${lowRms.map((r) => r.name).join(', ') || 'None'}.`;
    }
    if (q.includes('complaint') || q.includes('issue') || q.includes('shikayat')) {
      const open = complaints.filter((c) => c.status !== 'resolved');
      return `There are ${open.length} open complaints: ${open.map((c) => `${c.complaintNo} (${c.category})`).join(', ') || 'All resolved!'}.`;
    }
    if (q.includes('due') || q.includes('payment') || q.includes('unpaid') || q.includes('udhar')) {
      const due = invoices.reduce((s, i) => s + Math.max(0, i.totalAmount - i.paidAmount), 0);
      return `Total unpaid receivables across ${invoices.length} invoices is ₹${due.toLocaleString('en-IN')}.`;
    }
    if (q.includes('moq')) {
      const moqOrders = orders.filter((o) => o.moqFlag);
      return `${moqOrders.length} orders currently have a below-MOQ flag: ${moqOrders.map((o) => o.orderNo).join(', ') || 'None'}.`;
    }
    return `Live snapshot: ${orders.length} orders (₹${orders.reduce((s, o) => s + o.totalAmount, 0).toLocaleString('en-IN')}), ${complaints.filter((c) => c.status !== 'resolved').length} open complaints, and ${escalations.filter((e) => e.status === 'open').length} open escalations. Ask about sales, low stock, MOQ, dues, or complaints!`;
  };

  return (
    <ErpContext.Provider
      value={{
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
        upsertPartyRate,
        applyFlatDiscount,
        createOrder,
        advanceOrderStage,
        getOrderByToken,
        enterProduction,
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
