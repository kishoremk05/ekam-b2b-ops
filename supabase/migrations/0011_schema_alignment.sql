-- 0011_schema_alignment.sql
-- Aligns 0001_init_core_schema.sql tables with all Week 2-7 frontend & RPC columns,
-- fixes RPC column/type mismatches, and ensures complete RLS read/write access.

-- 1. Raw Materials & Recipes
alter table public.raw_materials
  add column if not exists code text,
  add column if not exists name_hi text not null default '';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'raw_materials_code_key'
  ) then
    alter table public.raw_materials add constraint raw_materials_code_key unique (code);
  end if;
end $$;

alter table public.recipes
  add column if not exists overhead_per_unit numeric not null default 0;

-- 2. Production & Freezer Logs
alter table public.production_entries
  add column if not exists lot_code text;

alter table public.freezer_logs
  add column if not exists notes text;

-- 3. Order Items & Invoices
alter table public.order_items
  add column if not exists is_custom_rate boolean not null default false;

alter table public.invoices
  add column if not exists party_id uuid references public.parties(id),
  add column if not exists place_of_supply text not null default 'Lucknow',
  add column if not exists is_interstate boolean not null default false,
  add column if not exists items_subtotal numeric not null default 0,
  add column if not exists taxable_value numeric not null default 0,
  add column if not exists paid_amount numeric not null default 0,
  add column if not exists status text not null default 'unpaid';

alter table public.dispatches
  add column if not exists room_temp_hours_est numeric not null default 4,
  add column if not exists eta_text text;

-- 4. Purchase Bills & Items
alter table public.purchase_bills
  add column if not exists supplier_name text not null default '';

alter table public.purchase_bill_items
  add column if not exists unit_rate numeric not null default 0,
  add column if not exists line_total numeric not null default 0;

-- 5. Payments & Expenses
alter table public.payments
  add column if not exists invoice_id uuid references public.invoices(id) on delete set null,
  add column if not exists reference_no text,
  add column if not exists paid_at timestamptz not null default now();

alter table public.expenses
  add column if not exists category text,
  add column if not exists description text,
  add column if not exists incurred_at date not null default current_date,
  add column if not exists created_at timestamptz not null default now();

-- 6. Leads & Complaints
alter table public.leads
  add column if not exists phone text not null default '',
  add column if not exists owner_name text not null default '',
  add column if not exists next_followup_at date,
  add column if not exists sample_qty_sent int not null default 0;

alter table public.complaints
  add column if not exists lot_code text,
  add column if not exists route_info text,
  add column if not exists category text,
  add column if not exists description text,
  add column if not exists severity text not null default 'medium',
  add column if not exists assigned_to text not null default 'Owner',
  add column if not exists sla_due_at timestamptz not null default (now() + interval '2 hours'),
  add column if not exists resolution_note text;

-- 7. WhatsApp, AI Drafts & Escalations
alter table public.whatsapp_messages
  add column if not exists intent text not null default 'general';

alter table public.ai_order_drafts
  add column if not exists confidence numeric not null default 0.9,
  add column if not exists moq_flag boolean not null default false,
  add column if not exists converted_order_id uuid references public.orders(id) on delete set null;

alter table public.escalation_rules
  add column if not exists name text,
  add column if not exists trigger_type text,
  add column if not exists sla_minutes int not null default 120,
  add column if not exists notify_role text not null default 'owner';

alter table public.escalation_instances
  add column if not exists entity_ref text,
  add column if not exists title text,
  add column if not exists severity text not null default 'medium',
  add column if not exists assigned_to text not null default 'Owner',
  add column if not exists triggered_at timestamptz not null default now();

-- 8. Fix enter_production RPC (entered_by is uuid)
drop function if exists public.enter_production(uuid, numeric, numeric, text);

create or replace function public.enter_production(
  p_product_id uuid,
  p_qty_produced numeric,
  p_qty_rejected numeric default 0,
  p_actor_name text default 'Floor Staff'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_recipe_id uuid;
  v_prod_code text;
  v_lot_code text;
  v_total_consumed numeric := p_qty_produced + coalesce(p_qty_rejected, 0);
  v_item record;
begin
  select code into v_prod_code from public.products where id = p_product_id for update;
  if v_prod_code is null then
    raise exception 'Product not found';
  end if;

  select id into v_recipe_id
  from public.recipes
  where product_id = p_product_id and is_active = true
  order by version desc
  limit 1;

  v_lot_code := v_prod_code || '-' || to_char(now(), 'YYMMDD-HH24MI');

  insert into public.finished_stock_lots (product_id, lot_code, qty_initial, qty_remaining, made_at, best_before_at)
  values (p_product_id, v_lot_code, p_qty_produced, p_qty_produced, now(), now() + interval '45 days');

  insert into public.production_entries (product_id, qty_produced, qty_rejected, lot_code, notes, entered_by)
  values (p_product_id, p_qty_produced, coalesce(p_qty_rejected, 0), v_lot_code, p_actor_name, auth.uid());

  update public.products
  set ready_stock = ready_stock + p_qty_produced
  where id = p_product_id;

  if v_recipe_id is not null then
    for v_item in
      select raw_material_id, qty_per_unit
      from public.recipe_items
      where recipe_id = v_recipe_id
    loop
      update public.raw_materials
      set current_stock = current_stock - (v_item.qty_per_unit * v_total_consumed)
      where id = v_item.raw_material_id;

      insert into public.stock_ledger (raw_material_id, delta_qty, reason)
      values (v_item.raw_material_id, -(v_item.qty_per_unit * v_total_consumed), 'production');
    end loop;
  end if;

  return jsonb_build_object('lot_code', v_lot_code, 'qty_produced', p_qty_produced);
end;
$$;

-- 9. Fix dispatch_order RPC (orders uses taxable_amount, invoices requires taxable_amount)
create or replace function public.dispatch_order(
  p_order_id uuid,
  p_mode text,
  p_operator_name text,
  p_vehicle_no text,
  p_lr_no text default null,
  p_eta_text text default null,
  p_room_temp_hours numeric default 4,
  p_actor_name text default 'Dispatch Lead'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order record;
  v_party record;
  v_interstate boolean;
  v_inv_no text;
  v_cgst numeric := 0;
  v_sgst numeric := 0;
  v_igst numeric := 0;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if v_order is null then
    raise exception 'Order not found';
  end if;

  select * into v_party from public.parties where id = v_order.party_id;
  v_interstate := (v_party.city = 'Delhi');

  insert into public.dispatches (
    order_id, mode, operator_name, vehicle_no, lr_receipt_no,
    room_temp_hours_est, eta_text, dispatched_by
  )
  values (
    p_order_id, p_mode, p_operator_name, p_vehicle_no, p_lr_no,
    p_room_temp_hours, p_eta_text, auth.uid()
  )
  on conflict (order_id) do update
  set mode = excluded.mode,
      operator_name = excluded.operator_name,
      vehicle_no = excluded.vehicle_no,
      lr_receipt_no = excluded.lr_receipt_no,
      room_temp_hours_est = excluded.room_temp_hours_est,
      eta_text = excluded.eta_text;

  update public.orders set stage = 3 where id = p_order_id;

  if v_interstate then
    v_igst := v_order.gst_amount;
  else
    v_cgst := round(v_order.gst_amount / 2.0, 2);
    v_sgst := v_order.gst_amount - v_cgst;
  end if;

  v_inv_no := 'EKM-26-' || to_char(now(), 'MMDD') || '-' || right(v_order.order_no, 4);

  insert into public.invoices (
    invoice_no, order_id, party_id, place_of_supply, is_interstate,
    items_subtotal, packaging_charge, transport_charge, other_charges,
    taxable_amount, taxable_value, cgst_amount, sgst_amount, igst_amount, total_amount
  )
  values (
    v_inv_no, p_order_id, v_order.party_id, v_party.city, v_interstate,
    greatest(0, v_order.taxable_amount - v_order.packaging_charge - v_order.transport_charge - v_order.other_charges),
    v_order.packaging_charge, v_order.transport_charge, v_order.other_charges,
    v_order.taxable_amount, v_order.taxable_amount, v_cgst, v_sgst, v_igst, v_order.total_amount
  )
  on conflict (order_id) do nothing;

  return jsonb_build_object('order_id', p_order_id, 'invoice_no', v_inv_no, 'stage', 3);
end;
$$;

-- 10. Fix record_purchase_bill RPC (entry_no + rate columns)
create or replace function public.record_purchase_bill(
  p_bill_no text,
  p_supplier_name text,
  p_payment_mode text,
  p_is_paid boolean,
  p_items jsonb,
  p_bill_file_path text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_bill_id uuid;
  v_entry_no text := 'PB-' || to_char(now(), 'YYMMDD-HH24MISS');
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
    entry_no, bill_no, supplier_name, payment_mode, is_paid, bill_file_path, total_amount, created_by
  )
  values (
    v_entry_no, p_bill_no, p_supplier_name, p_payment_mode, p_is_paid, p_bill_file_path, v_total, auth.uid()
  )
  returning id into v_bill_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_rm_id := (v_item->>'raw_material_id')::uuid;
    v_qty := (v_item->>'qty')::numeric;
    v_rate := (v_item->>'unit_rate')::numeric;

    insert into public.purchase_bill_items (bill_id, raw_material_id, qty, rate, unit_rate, line_total)
    values (v_bill_id, v_rm_id, v_qty, v_rate, v_rate, v_qty * v_rate);

    update public.raw_materials
    set current_stock = current_stock + v_qty,
        latest_rate = v_rate
    where id = v_rm_id;

    insert into public.stock_ledger (raw_material_id, delta_qty, reason)
    values (v_rm_id, v_qty, 'purchase');
  end loop;

  return jsonb_build_object('bill_id', v_bill_id, 'entry_no', v_entry_no, 'total_amount', v_total);
end;
$$;

-- 11. Ensure complete RLS write policies for recipes, stock_audits, escalation_rules, purchase_bills
drop policy if exists "Authenticated write recipes" on public.recipes;
create policy "Authenticated write recipes"
  on public.recipes for all to authenticated
  using (public.current_user_role() in ('owner', 'prod'))
  with check (public.current_user_role() in ('owner', 'prod'));

drop policy if exists "Authenticated write recipe_items" on public.recipe_items;
create policy "Authenticated write recipe_items"
  on public.recipe_items for all to authenticated
  using (public.current_user_role() in ('owner', 'prod'))
  with check (public.current_user_role() in ('owner', 'prod'));

drop policy if exists "Authenticated write stock_audits" on public.stock_audits;
create policy "Authenticated write stock_audits"
  on public.stock_audits for all to authenticated
  using (public.current_user_role() in ('owner', 'desk', 'ca'))
  with check (public.current_user_role() in ('owner', 'desk', 'ca'));

drop policy if exists "Authenticated write stock_audit_items" on public.stock_audit_items;
create policy "Authenticated write stock_audit_items"
  on public.stock_audit_items for all to authenticated
  using (public.current_user_role() in ('owner', 'desk', 'ca'))
  with check (public.current_user_role() in ('owner', 'desk', 'ca'));

drop policy if exists "Authenticated write escalation_rules" on public.escalation_rules;
create policy "Authenticated write escalation_rules"
  on public.escalation_rules for all to authenticated
  using (public.current_user_role() = 'owner')
  with check (public.current_user_role() = 'owner');

drop policy if exists "Authenticated read escalation_rules" on public.escalation_rules;
create policy "Authenticated read escalation_rules"
  on public.escalation_rules for select to authenticated using (true);

drop policy if exists "Authenticated write purchase_bills" on public.purchase_bills;
create policy "Authenticated write purchase_bills"
  on public.purchase_bills for all to authenticated
  using (public.current_user_role() in ('owner', 'desk', 'ca'))
  with check (public.current_user_role() in ('owner', 'desk', 'ca'));
