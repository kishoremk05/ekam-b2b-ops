-- Week 5: Purchase Bills, Store Variance Audits, Payments & Operating Expenses

create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text not null default 'Lucknow',
  phone text,
  gstin text,
  created_at timestamptz not null default now()
);

create table if not exists public.purchase_bills (
  id uuid primary key default gen_random_uuid(),
  bill_no text not null,
  supplier_name text not null,
  payment_mode text not null check (payment_mode in ('Cash', 'UPI', 'Credit')),
  is_paid boolean not null default true,
  bill_file_path text,
  total_amount numeric not null default 0,
  bill_date date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.purchase_bill_items (
  id uuid primary key default gen_random_uuid(),
  bill_id uuid not null references public.purchase_bills(id) on delete cascade,
  raw_material_id uuid not null references public.raw_materials(id) on delete restrict,
  qty numeric not null check (qty > 0),
  unit_rate numeric not null check (unit_rate >= 0),
  line_total numeric not null
);

create table if not exists public.stock_audits (
  id uuid primary key default gen_random_uuid(),
  audited_by text not null,
  total_variance_value numeric not null default 0,
  audited_at timestamptz not null default now()
);

create table if not exists public.stock_audit_items (
  id uuid primary key default gen_random_uuid(),
  audit_id uuid not null references public.stock_audits(id) on delete cascade,
  raw_material_id uuid not null references public.raw_materials(id) on delete restrict,
  system_qty numeric not null,
  physical_qty numeric not null,
  variance_qty numeric not null,
  variance_value numeric not null
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  party_id uuid not null references public.parties(id) on delete restrict,
  amount numeric not null check (amount > 0),
  mode text not null check (mode in ('UPI', 'NEFT/RTGS', 'Cash', 'Cheque')),
  reference_no text,
  screenshot_path text,
  paid_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  description text not null,
  amount numeric not null check (amount > 0),
  mode text not null check (mode in ('Cash', 'UPI', 'Bank')),
  incurred_at date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.suppliers enable row level security;
alter table public.purchase_bills enable row level security;
alter table public.purchase_bill_items enable row level security;
alter table public.stock_audits enable row level security;
alter table public.stock_audit_items enable row level security;
alter table public.payments enable row level security;
alter table public.expenses enable row level security;

create policy "Finance and owner read purchase_bills"
  on public.purchase_bills for select to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('owner', 'desk', 'ca')
    )
  );

create policy "Finance and owner read payments"
  on public.payments for select to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('owner', 'desk', 'sales', 'ca')
    )
  );

create policy "Finance and owner read expenses"
  on public.expenses for select to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('owner', 'ca')
    )
  );

-- Atomic Purchase Bill RPC: increments RM stock, updates latest_rate, logs stock_ledger
create or replace function public.record_purchase_bill(
  p_bill_no text,
  p_supplier_name text,
  p_payment_mode text,
  p_is_paid boolean,
  p_items jsonb, -- [{"raw_material_id": "...", "qty": 25, "unit_rate": 265}]
  p_bill_file_path text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_bill_id uuid;
  v_total numeric := 0;
  v_item jsonb;
  v_rm_id uuid;
  v_qty numeric;
  v_rate numeric;
begin
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_total := v_total + ((v_item->>'qty')::numeric * (v_item->>'unit_rate')::numeric);
  end loop;

  insert into public.purchase_bills (
    bill_no, supplier_name, payment_mode, is_paid, bill_file_path, total_amount
  )
  values (
    p_bill_no, p_supplier_name, p_payment_mode, p_is_paid, p_bill_file_path, v_total
  )
  returning id into v_bill_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_rm_id := (v_item->>'raw_material_id')::uuid;
    v_qty := (v_item->>'qty')::numeric;
    v_rate := (v_item->>'unit_rate')::numeric;

    insert into public.purchase_bill_items (bill_id, raw_material_id, qty, unit_rate, line_total)
    values (v_bill_id, v_rm_id, v_qty, v_rate, v_qty * v_rate);

    update public.raw_materials
    set current_stock = current_stock + v_qty,
        latest_rate = v_rate
    where id = v_rm_id;

    insert into public.stock_ledger (raw_material_id, delta_qty, reason, ref_id)
    values (v_rm_id, v_qty, 'purchase', p_bill_no);
  end loop;

  return jsonb_build_object('bill_id', v_bill_id, 'total_amount', v_total);
end;
$$;
