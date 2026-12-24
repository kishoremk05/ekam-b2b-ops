-- Week 4: Packing with FIFO Lots, Dispatch Tracking & GST Invoicing

create table if not exists public.dispatches (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  mode text not null check (mode in ('Local', 'Bus', 'Train', 'Own vehicle')),
  operator_name text not null,
  vehicle_no text not null,
  lr_receipt_no text,
  boxes_count int not null default 1,
  gel_packs_count int not null default 0,
  room_temp_hours_est numeric not null default 4,
  photo_path text,
  eta_text text,
  dispatched_by text not null,
  dispatched_at timestamptz not null default now()
);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_no text not null unique,
  order_id uuid not null unique references public.orders(id) on delete cascade,
  party_id uuid not null references public.parties(id) on delete restrict,
  place_of_supply text not null,
  is_interstate boolean not null default false,
  items_subtotal numeric not null default 0,
  packaging_charge numeric not null default 0,
  transport_charge numeric not null default 0,
  other_charges numeric not null default 0,
  taxable_value numeric not null default 0,
  cgst_amount numeric not null default 0,
  sgst_amount numeric not null default 0,
  igst_amount numeric not null default 0,
  total_amount numeric not null default 0,
  paid_amount numeric not null default 0,
  status text not null default 'unpaid' check (status in ('unpaid', 'partial', 'paid')),
  issued_at timestamptz not null default now()
);

alter table public.dispatches enable row level security;
alter table public.invoices enable row level security;

create policy "Authenticated read dispatches"
  on public.dispatches for select to authenticated using (true);

create policy "Finance roles read invoices"
  on public.invoices for select to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('owner', 'desk', 'sales', 'ca')
    )
  );

-- Atomic Pack RPC: deducts FIFO lots + ready_stock and advances order stage to 2 (Packed)
create or replace function public.pack_order_with_lots(
  p_order_id uuid,
  p_lot_allocations jsonb, -- [{"lot_id": "...", "product_id": "...", "qty": 40}]
  p_boxes_count int default 1,
  p_gel_packs_count int default 4,
  p_actor_name text default 'Floor Staff'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_alloc jsonb;
  v_lot_id uuid;
  v_prod_id uuid;
  v_qty numeric;
begin
  for v_alloc in select * from jsonb_array_elements(p_lot_allocations)
  loop
    v_lot_id := (v_alloc->>'lot_id')::uuid;
    v_prod_id := (v_alloc->>'product_id')::uuid;
    v_qty := (v_alloc->>'qty')::numeric;

    update public.finished_stock_lots
    set qty_remaining = greatest(0, qty_remaining - v_qty)
    where id = v_lot_id;

    update public.products
    set ready_stock = greatest(0, ready_stock - v_qty)
    where id = v_prod_id;
  end loop;

  update public.orders
  set stage = 2
  where id = p_order_id;

  return jsonb_build_object(
    'order_id', p_order_id,
    'stage', 2,
    'boxes_count', p_boxes_count,
    'gel_packs_count', p_gel_packs_count,
    'actor', p_actor_name
  );
end;
$$;

-- Atomic Dispatch + Auto-Invoice RPC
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
    p_room_temp_hours, p_eta_text, p_actor_name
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
    taxable_value, cgst_amount, sgst_amount, igst_amount, total_amount
  )
  values (
    v_inv_no, p_order_id, v_order.party_id, v_party.city, v_interstate,
    greatest(0, v_order.taxable_value - v_order.packaging_charge - v_order.transport_charge - v_order.other_charges),
    v_order.packaging_charge, v_order.transport_charge, v_order.other_charges,
    v_order.taxable_value, v_cgst, v_sgst, v_igst, v_order.total_amount
  )
  on conflict (order_id) do nothing;

  return jsonb_build_object('order_id', p_order_id, 'invoice_no', v_inv_no, 'stage', 3);
end;
$$;
