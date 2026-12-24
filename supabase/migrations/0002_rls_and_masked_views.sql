-- 0002_rls_and_masked_views.sql
-- Row-Level Security (city filtering, role isolation, phone masking)

create or replace function current_user_role()
returns app_role
language sql stable security definer as $$
  select role from profiles where id = auth.uid();
$$;

create or replace function current_user_cities()
returns text[]
language sql stable security definer as $$
  select allowed_cities from profiles where id = auth.uid();
$$;

-- Enable RLS
alter table profiles enable row level security;
alter table role_permissions enable row level security;
alter table access_logs enable row level security;
alter table parties enable row level security;
alter table parties_private enable row level security;
alter table products enable row level security;
alter table party_rates enable row level security;
alter table suppliers enable row level security;
alter table raw_materials enable row level security;
alter table recipes enable row level security;
alter table recipe_items enable row level security;
alter table production_entries enable row level security;
alter table finished_stock_lots enable row level security;
alter table freezer_logs enable row level security;
alter table purchase_bills enable row level security;
alter table purchase_bill_items enable row level security;
alter table stock_audits enable row level security;
alter table stock_audit_items enable row level security;
alter table stock_ledger enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table order_stage_events enable row level security;
alter table dispatches enable row level security;
alter table invoices enable row level security;
alter table payments enable row level security;
alter table expenses enable row level security;
alter table leads enable row level security;
alter table complaints enable row level security;
alter table whatsapp_messages enable row level security;
alter table ai_order_drafts enable row level security;
alter table escalation_rules enable row level security;
alter table escalation_instances enable row level security;

-- Profiles: users can read own profile; owners can read/manage all
create policy "profiles_self_read" on profiles
  for select using (id = auth.uid() or current_user_role() = 'owner');

create policy "profiles_owner_all" on profiles
  for all using (current_user_role() = 'owner');

-- Role permissions: readable by authenticated users, editable by owner
create policy "perms_read" on role_permissions
  for select using (auth.uid() is not null);
create policy "perms_owner_write" on role_permissions
  for all using (current_user_role() = 'owner');

-- Access logs: insertable by authenticated, readable by owner
create policy "access_logs_insert" on access_logs
  for insert with check (auth.uid() is not null);
create policy "access_logs_owner_read" on access_logs
  for select using (current_user_role() = 'owner');

-- Parties: owner, desk, sales, ca can read with city-wise filtering
create policy "parties_city_read" on parties
  for select using (
    current_user_role() in ('owner', 'desk', 'sales', 'ca')
    and (current_user_cities() is null or city = any(current_user_cities()))
  );
create policy "parties_owner_write" on parties
  for all using (current_user_role() = 'owner');

-- Parties private (phone numbers, GSTIN): OWNER ONLY
create policy "parties_private_owner_only" on parties_private
  for all using (current_user_role() = 'owner');

-- Masked view for non-owners (phone numbers masked server-side)
create or replace view parties_safe as
select
  p.id,
  p.code,
  p.name,
  p.business_type,
  p.city,
  p.area,
  p.contact_name,
  p.credit_days,
  p.usual_cadence_days,
  p.dispatch_preference,
  p.source,
  p.brought_by,
  p.managed_by,
  p.is_active,
  p.created_at,
  case
    when current_user_role() = 'owner' then pp.phone_e164
    else left(pp.phone_e164, 6) || '••• ••' || right(pp.phone_e164, 3)
  end as masked_phone
from parties p
left join parties_private pp on pp.party_id = p.id
where current_user_role() in ('owner', 'desk', 'sales', 'ca')
  and (current_user_cities() is null or p.city = any(current_user_cities()));

-- Products & recipes: readable by all authenticated, editable by owner
create policy "products_read" on products
  for select using (auth.uid() is not null);
create policy "products_owner_write" on products
  for all using (current_user_role() = 'owner');

create policy "party_rates_read" on party_rates
  for select using (current_user_role() in ('owner', 'desk', 'ca'));
create policy "party_rates_owner_write" on party_rates
  for all using (current_user_role() = 'owner');

-- Orders: city-wise filtering for owner/desk/ca; floor view for prod/dispatch
create policy "orders_office_read" on orders
  for select using (
    current_user_role() in ('owner', 'desk', 'ca')
    and exists (
      select 1 from parties p
      where p.id = orders.party_id
        and (current_user_cities() is null or p.city = any(current_user_cities()))
    )
  );

create policy "orders_desk_owner_write" on orders
  for all using (current_user_role() in ('owner', 'desk'));

create or replace view orders_floor_view as
select
  o.id,
  o.order_no,
  p.city,
  split_part(p.name, ' ', 1) || ' ' || left(split_part(p.name, ' ', 2), 1) || '.' as floor_party_label,
  o.stage,
  o.needed_by,
  o.notes,
  p.dispatch_preference,
  o.created_at
from orders o
join parties p on p.id = o.party_id
where current_user_role() in ('owner', 'desk', 'prod', 'dispatch')
  and (current_user_cities() is null or p.city = any(current_user_cities()));

-- Production & inventory policies
create policy "raw_materials_read" on raw_materials
  for select using (current_user_role() in ('owner', 'prod', 'ca'));
create policy "raw_materials_write" on raw_materials
  for all using (current_user_role() in ('owner', 'prod'));

create policy "production_read_write" on production_entries
  for all using (current_user_role() in ('owner', 'prod'));

create policy "lots_read" on finished_stock_lots
  for select using (current_user_role() in ('owner', 'desk', 'prod', 'dispatch'));

create policy "invoices_read" on invoices
  for select using (current_user_role() in ('owner', 'desk', 'ca'));
create policy "invoices_write" on invoices
  for all using (current_user_role() in ('owner', 'desk'));
