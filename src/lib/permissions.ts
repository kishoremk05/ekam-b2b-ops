import type { AccessLevel, AppRole, PermissionKey, PermissionMeta } from '../types/erp';

export const ROLES_META: Record<AppRole, { name: string; desc: string }> = {
  owner: {
    name: 'Owner',
    desc: 'Sees and manages everything across all cities, pricing, and team.',
  },
  desk: {
    name: 'Order Desk',
    desc: 'Takes orders, sends WhatsApp updates, makes GST invoices. Party phone numbers are masked.',
  },
  prod: {
    name: 'Production',
    desc: 'Enters daily production, views raw material stock and recipes. Sees order codes & cities only.',
  },
  dispatch: {
    name: 'Packing & Dispatch',
    desc: 'Packs and dispatches today’s orders by city/route. Prices and phone numbers are hidden.',
  },
  sales: {
    name: 'Sales / Leads',
    desc: 'Manages new party leads, samples, and handovers. Cannot export full party list.',
  },
  ca: {
    name: 'Accountant (CA)',
    desc: 'Read-only access to invoices, payments, expenses, P&L, and GST reports.',
  },
};

export const PERMISSION_LIST: PermissionMeta[] = [
  { key: 'party_names', label: 'Party names', description: 'View full business names vs. city-only labels' },
  { key: 'party_phones', label: 'Party phone numbers', description: 'See unmasked WhatsApp/mobile numbers' },
  { key: 'export_parties', label: 'Export party list', description: 'Download customer master to Excel/CSV' },
  { key: 'leads', label: 'Leads pipeline', description: 'Manage new prospects & sample dispatches' },
  { key: 'orders', label: 'Take & confirm orders', description: 'Create orders and confirm AI WhatsApp drafts' },
  { key: 'pricing', label: 'Prices & special rates', description: 'View or edit per-customer rate cards & MOQ' },
  { key: 'production', label: 'Production & targets', description: 'Enter produced quantities and view targets' },
  { key: 'raw_material', label: 'Raw material & audit', description: 'Store stock, weekly counts, and wastage reports' },
  { key: 'recipes', label: 'Recipes & unit cost', description: 'BOM ingredients, real-time cost, and margins' },
  { key: 'dispatch', label: 'Pack & dispatch', description: 'Assign bus/train/local vehicle & LR receipt' },
  { key: 'invoices_payments', label: 'Invoices & payments', description: 'Generate GST invoices and record receipts' },
  { key: 'reports_gst', label: 'Sales, P&L & GST', description: 'Monthly P&L, salesperson reports, GSTR-1' },
  { key: 'team', label: 'Team & access', description: 'Manage staff roles, city filters, and audit logs' },
];

export const DEFAULT_MATRIX: Record<AppRole, Record<PermissionKey, AccessLevel>> = {
  owner: {
    party_names: 'full', party_phones: 'full', export_parties: 'full', leads: 'full',
    orders: 'full', pricing: 'full', production: 'full', raw_material: 'full',
    recipes: 'full', dispatch: 'full', invoices_payments: 'full', reports_gst: 'full', team: 'full',
  },
  desk: {
    party_names: 'city', party_phones: 'none', export_parties: 'none', leads: 'none',
    orders: 'full', pricing: 'view', production: 'view', raw_material: 'none',
    recipes: 'none', dispatch: 'view', invoices_payments: 'full', reports_gst: 'none', team: 'none',
  },
  prod: {
    party_names: 'none', party_phones: 'none', export_parties: 'none', leads: 'none',
    orders: 'none', pricing: 'none', production: 'full', raw_material: 'full',
    recipes: 'view', dispatch: 'none', invoices_payments: 'none', reports_gst: 'none', team: 'none',
  },
  dispatch: {
    party_names: 'city', party_phones: 'none', export_parties: 'none', leads: 'none',
    orders: 'none', pricing: 'none', production: 'none', raw_material: 'none',
    recipes: 'none', dispatch: 'full', invoices_payments: 'none', reports_gst: 'none', team: 'none',
  },
  sales: {
    party_names: 'city', party_phones: 'none', export_parties: 'none', leads: 'full',
    orders: 'view', pricing: 'view', production: 'none', raw_material: 'none',
    recipes: 'none', dispatch: 'none', invoices_payments: 'none', reports_gst: 'none', team: 'none',
  },
  ca: {
    party_names: 'full', party_phones: 'none', export_parties: 'none', leads: 'none',
    orders: 'none', pricing: 'view', production: 'none', raw_material: 'view',
    recipes: 'none', dispatch: 'none', invoices_payments: 'view', reports_gst: 'view', team: 'none',
  },
};

export function maskPhone(phone: string, role: AppRole): string {
  if (role === 'owner') return phone;
  const digits = phone.replace(/\s+/g, '');
  if (digits.length < 6) return '••••••';
  return `${digits.slice(0, 5)}••• ••${digits.slice(-3)}`;
}
