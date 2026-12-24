-- Week 3: Recipes, Atomic Production Entry, FIFO Ready Stock Lots & Freezer Logs

create table if not exists public.raw_materials (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  name_hi text not null default '',
  unit text not null,
  current_stock numeric not null default 0,
  latest_rate numeric not null default 0,
  reorder_level numeric not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  version int not null default 1,
  overhead_per_unit numeric not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.recipe_items (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  raw_material_id uuid not null references public.raw_materials(id) on delete restrict,
  qty_per_unit numeric not null check (qty_per_unit >= 0)
);

create table if not exists public.finished_stock_lots (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  lot_code text not null unique,
  qty_initial numeric not null,
  qty_remaining numeric not null,
  made_at timestamptz not null default now(),
  best_before_at timestamptz not null
);

create table if not exists public.production_entries (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  qty_produced numeric not null check (qty_produced > 0),
  qty_rejected numeric not null default 0 check (qty_rejected >= 0),
  lot_code text not null,
  entered_by text not null,
  entered_at timestamptz not null default now()
);

create table if not exists public.freezer_logs (
  id uuid primary key default gen_random_uuid(),
  unit_name text not null,
  temp_c numeric not null,
  logged_by text not null,
  notes text,
  logged_at timestamptz not null default now()
);

create table if not exists public.stock_ledger (
  id uuid primary key default gen_random_uuid(),
  raw_material_id uuid not null references public.raw_materials(id) on delete cascade,
  delta_qty numeric not null,
  reason text not null,
  ref_id text,
  created_at timestamptz not null default now()
);

alter table public.raw_materials enable row level security;
alter table public.recipes enable row level security;
alter table public.recipe_items enable row level security;
alter table public.finished_stock_lots enable row level security;
alter table public.production_entries enable row level security;
alter table public.freezer_logs enable row level security;
alter table public.stock_ledger enable row level security;

create policy "Authenticated read kitchen tables"
  on public.raw_materials for select to authenticated using (true);
create policy "Authenticated read recipes"
  on public.recipes for select to authenticated using (true);
create policy "Authenticated read recipe_items"
  on public.recipe_items for select to authenticated using (true);
create policy "Authenticated read lots"
  on public.finished_stock_lots for select to authenticated using (true);
create policy "Authenticated read production"
  on public.production_entries for select to authenticated using (true);
create policy "Authenticated read freezer_logs"
  on public.freezer_logs for select to authenticated using (true);

-- Atomic Production RPC: creates lot, updates ready_stock, deducts raw materials via active recipe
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

  insert into public.production_entries (product_id, qty_produced, qty_rejected, lot_code, entered_by)
  values (p_product_id, p_qty_produced, coalesce(p_qty_rejected, 0), v_lot_code, p_actor_name);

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

      insert into public.stock_ledger (raw_material_id, delta_qty, reason, ref_id)
      values (v_item.raw_material_id, -(v_item.qty_per_unit * v_total_consumed), 'production', v_lot_code);
    end loop;
  end if;

  return jsonb_build_object('lot_code', v_lot_code, 'qty_produced', p_qty_produced);
end;
$$;
