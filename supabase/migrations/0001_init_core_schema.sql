-- 0001_init_core_schema.sql
-- Core schema for Client Bros / Ekam B2B Operations ERP

create extension if not exists "pgcrypto";

create type app_role as enum ('owner', 'desk', 'prod', 'dispatch', 'sales', 'ca');
create type access_level as enum ('none', 'view', 'city', 'full');

-- 1. TEAM & ACCESS
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  role app_role not null default 'desk',
  title text,
  location text,
  phone text,
  pin_hash text,
  allowed_cities text[], -- NULL = all cities
  avatar_color text default '#D9771E',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table role_permissions (
  role app_role not null,
  permission_key text not null,
  access access_level not null default 'none',
  primary key (role, permission_key)
);

create table access_logs (
  id bigserial primary key,
  user_id uuid references profiles(id),
  action text not null,
  target_type text,
  target_id text,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 2. PARTIES, PRICING & LEADS
create table parties (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  business_type text not null,
  city text not null,
  area text,
  contact_name text not null,
  credit_days int not null default 7,
  usual_cadence_days int not null default 7,
  dispatch_preference text not null default 'Local delivery',
  source text default 'Walk-in',
  brought_by uuid references profiles(id),
  managed_by uuid references profiles(id),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table parties_private (
  party_id uuid primary key references parties(id) on delete cascade,
  phone_e164 text not null,
  gstin text,
  billing_address text
);

create table products (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  name_hi text,
  unit text not null default 'pc',
  pack_size text,
  hsn_code text default '1905',
  gst_rate numeric(5,2) not null default 5.00,
  base_price numeric(12,2) not null,
  min_ready_stock numeric(12,2) not null default 0,
  moq numeric(12,2) not null default 1,
  batch_size numeric(12,2) not null default 100,
  overhead_per_unit numeric(12,2) not null default 0,
  frozen_shelf_days int not null default 60,
  room_temp_hours int not null default 70,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table party_rates (
  party_id uuid not null references parties(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  custom_rate numeric(12,2) not null,
  packaging_charge_per_unit numeric(12,2) not null default 0,
  transport_charge_per_order numeric(12,2) not null default 0,
  updated_at timestamptz not null default now(),
  primary key (party_id, product_id)
);

-- 3. RAW MATERIALS & RECIPES
create table suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  city text,
  created_at timestamptz not null default now()
);

create table raw_materials (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  category text not null default 'Base',
  unit text not null default 'kg',
  current_stock numeric(14,3) not null default 0,
  latest_rate numeric(12,2) not null default 0,
  reorder_level numeric(14,3) not null default 0,
  default_supplier_id uuid references suppliers(id),
  created_at timestamptz not null default now()
);

create table recipes (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  version int not null default 1,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table recipe_items (
  recipe_id uuid not null references recipes(id) on delete cascade,
  raw_material_id uuid not null references raw_materials(id) on delete restrict,
  qty_per_unit numeric(14,5) not null,
  primary key (recipe_id, raw_material_id)
);

-- 4. PRODUCTION & FINISHED STOCK
create table production_entries (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id),
  qty_produced numeric(12,2) not null,
  qty_rejected numeric(12,2) not null default 0,
  notes text,
  entered_by uuid references profiles(id),
  entered_at timestamptz not null default now()
);

create table finished_stock_lots (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id),
  lot_code text not null,
  qty_initial numeric(12,2) not null,
  qty_remaining numeric(12,2) not null,
  made_at timestamptz not null default now(),
  best_before_at timestamptz not null
);

create table freezer_logs (
  id uuid primary key default gen_random_uuid(),
  unit_name text not null,
  temp_c numeric(5,2) not null,
  logged_by uuid references profiles(id),
  logged_at timestamptz not null default now()
);

-- 5. PURCHASES & STORE AUDITS
create table purchase_bills (
  id uuid primary key default gen_random_uuid(),
  entry_no text unique not null,
  supplier_id uuid references suppliers(id),
  bill_no text,
  payment_mode text not null default 'Credit',
  is_paid boolean not null default false,
  bill_file_path text,
  total_amount numeric(14,2) not null default 0,
  bill_date date not null default current_date,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table purchase_bill_items (
  id uuid primary key default gen_random_uuid(),
  bill_id uuid not null references purchase_bills(id) on delete cascade,
  raw_material_id uuid not null references raw_materials(id),
  qty numeric(14,3) not null,
  rate numeric(12,2) not null
);

create table stock_audits (
  id uuid primary key default gen_random_uuid(),
  audit_no text unique not null,
  audited_by uuid references profiles(id),
  total_variance_value numeric(14,2) not null default 0,
  audited_at timestamptz not null default now()
);

create table stock_audit_items (
  id uuid primary key default gen_random_uuid(),
  audit_id uuid not null references stock_audits(id) on delete cascade,
  raw_material_id uuid not null references raw_materials(id),
  system_qty numeric(14,3) not null,
  physical_qty numeric(14,3) not null,
  variance_qty numeric(14,3) not null,
  variance_value numeric(14,2) not null
);

create table stock_ledger (
  id bigserial primary key,
  raw_material_id uuid not null references raw_materials(id),
  delta_qty numeric(14,3) not null,
  reason text not null, -- 'production' | 'purchase' | 'audit_adjustment'
  ref_id uuid,
  created_at timestamptz not null default now()
);

-- 6. ORDERS, DISPATCH & INVOICES
-- stage: 0=Received, 1=Confirmed, 2=Packed, 3=Dispatched, 4=Delivered
create table orders (
  id uuid primary key default gen_random_uuid(),
  order_no text unique not null,
  party_id uuid not null references parties(id),
  stage smallint not null default 0 check (stage between 0 and 4),
  via text not null default 'WhatsApp',
  tracking_token text unique not null default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12),
  moq_flag boolean not null default false,
  needed_by text,
  notes text,
  taxable_amount numeric(14,2) not null default 0,
  packaging_charge numeric(12,2) not null default 0,
  transport_charge numeric(12,2) not null default 0,
  other_charges numeric(12,2) not null default 0,
  gst_amount numeric(14,2) not null default 0,
  total_amount numeric(14,2) not null default 0,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid not null references products(id),
  qty numeric(12,2) not null,
  unit_rate numeric(12,2) not null,
  below_moq boolean not null default false,
  lot_id uuid references finished_stock_lots(id)
);

create table order_stage_events (
  id bigserial primary key,
  order_id uuid not null references orders(id) on delete cascade,
  stage smallint not null,
  actor_id uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table dispatches (
  order_id uuid primary key references orders(id) on delete cascade,
  mode text not null, -- 'Local' | 'Bus' | 'Train' | 'Own vehicle'
  operator_name text,
  vehicle_no text,
  lr_receipt_no text,
  boxes_count int default 0,
  gel_packs_count int default 0,
  photo_path text,
  dispatched_by uuid references profiles(id),
  dispatched_at timestamptz not null default now(),
  eta_at timestamptz
);

create table invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_no text unique not null,
  order_id uuid unique not null references orders(id),
  taxable_amount numeric(14,2) not null,
  packaging_charge numeric(12,2) not null default 0,
  transport_charge numeric(12,2) not null default 0,
  other_charges numeric(12,2) not null default 0,
  cgst_amount numeric(14,2) not null default 0,
  sgst_amount numeric(14,2) not null default 0,
  igst_amount numeric(14,2) not null default 0,
  total_amount numeric(14,2) not null,
  is_paid boolean not null default false,
  pdf_path text,
  issued_at timestamptz not null default now()
);

-- 7. PAYMENTS, EXPENSES, LEADS, COMPLAINTS, WHATSAPP & ESCALATIONS
create table payments (
  id uuid primary key default gen_random_uuid(),
  party_id uuid not null references parties(id),
  amount numeric(14,2) not null,
  mode text not null default 'UPI',
  reference text,
  screenshot_path text,
  received_at timestamptz not null default now(),
  recorded_by uuid references profiles(id)
);

create table expenses (
  id uuid primary key default gen_random_uuid(),
  head text not null,
  amount numeric(14,2) not null,
  mode text not null default 'Cash',
  paid_to text,
  receipt_path text,
  expense_date date not null default current_date,
  created_by uuid references profiles(id)
);

create table leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text not null,
  area text,
  business_type text,
  source text,
  stage text not null default 'New',
  contact_name text,
  expected_size text,
  next_followup text,
  owner_id uuid references profiles(id),
  converted_party_id uuid references parties(id),
  created_at timestamptz not null default now()
);

create table complaints (
  id uuid primary key default gen_random_uuid(),
  complaint_no text unique not null,
  party_id uuid not null references parties(id),
  order_id uuid references orders(id),
  complaint_type text not null,
  status text not null default 'Open',
  owner_id uuid references profiles(id),
  notes text,
  photo_path text,
  resolution text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table whatsapp_messages (
  id uuid primary key default gen_random_uuid(),
  party_id uuid references parties(id),
  direction text not null check (direction in ('in', 'out', 'ai')),
  body text not null,
  media_path text,
  ai_intent text,
  created_at timestamptz not null default now()
);

create table ai_order_drafts (
  id uuid primary key default gen_random_uuid(),
  party_id uuid not null references parties(id),
  message_id uuid references whatsapp_messages(id),
  parsed_items jsonb not null,
  needed_by text,
  status text not null default 'pending', -- 'pending' | 'confirmed' | 'rejected'
  created_at timestamptz not null default now()
);

create table escalation_rules (
  id uuid primary key default gen_random_uuid(),
  area text not null,
  title text not null,
  delay_minutes int not null,
  max_reminders int not null default 2,
  target_role app_role not null,
  escalate_to_role app_role not null default 'owner',
  is_active boolean not null default true
);

create table escalation_instances (
  id uuid primary key default gen_random_uuid(),
  rule_id uuid not null references escalation_rules(id),
  ref_type text not null,
  ref_id text not null,
  level int not null default 1,
  status text not null default 'open',
  last_sent_at timestamptz not null default now()
);
