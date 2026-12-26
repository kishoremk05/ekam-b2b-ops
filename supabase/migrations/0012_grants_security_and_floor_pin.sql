-- 0012_grants_security_and_floor_pin.sql
-- Fixes DEF-01 (PostgreSQL GRANTs + PostgREST schema cache reload),
--       DEF-02 (Harden handle_new_user against self-signup as 'owner'),
--       DEF-03 (Server-side hashed Floor App PIN verification).

-- ============================================================================
-- 1. DEF-01: Explicit Schema, Table, Sequence, View & Function GRANTs
-- ============================================================================
grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

-- Masked / floor views
grant select on public.parties_safe, public.orders_floor_view to authenticated;

-- Public customer order tracking RPC
grant execute on function public.get_order_by_tracking_token(text) to anon, authenticated;

-- Default privileges for future objects
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant usage, select on sequences to authenticated;
alter default privileges in schema public
  grant execute on functions to authenticated;

-- ============================================================================
-- 2. DEF-02: Harden handle_new_user() — never allow 'owner' on self-signup
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role public.app_role := 'desk';
  v_name text;
  v_cities text[] := null;
begin
  -- Only non-privileged staff roles are allowed via public self-signup.
  -- Owner accounts must be provisioned/promoted by an existing Owner or Admin.
  if (new.raw_user_meta_data ? 'role') and
     (new.raw_user_meta_data->>'role') in ('desk', 'prod', 'dispatch', 'sales', 'ca') then
    v_role := (new.raw_user_meta_data->>'role')::public.app_role;
  end if;

  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'name'), ''),
    split_part(coalesce(new.email, 'User'), '@', 1)
  );

  if (new.raw_user_meta_data ? 'allowed_cities') and jsonb_typeof(new.raw_user_meta_data->'allowed_cities') = 'array' then
    select array_agg(elem) into v_cities
    from jsonb_array_elements_text(new.raw_user_meta_data->'allowed_cities') as elem;
  end if;

  insert into public.profiles (id, name, role, title, location, allowed_cities, avatar_color, is_active)
  values (
    new.id,
    v_name,
    v_role,
    coalesce(nullif(new.raw_user_meta_data->>'title', ''), initcap(v_role::text) || ' Staff'),
    coalesce(nullif(new.raw_user_meta_data->>'location', ''), 'Office'),
    v_cities,
    coalesce(nullif(new.raw_user_meta_data->>'avatar_color', ''), '#D9771E'),
    true
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

-- ============================================================================
-- 3. DEF-03: Server-side Floor App PIN table + verify_floor_pin RPC
-- ============================================================================
create table if not exists public.floor_staff (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role_hi text not null,
  role_en text not null,
  pin_hash text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.floor_staff enable row level security;

-- Lock down direct table access so pin_hash is never exposed to clients
revoke all on public.floor_staff from anon, authenticated;

-- Seed initial floor staff if table is empty (PINs hashed with bcrypt via pgcrypto)
insert into public.floor_staff (name, role_hi, role_en, pin_hash)
select v.name, v.role_hi, v.role_en, extensions.crypt(v.pin, extensions.gen_salt('bf'))
from (
  values
    ('Ramesh', 'किचन लीड', 'Kitchen Lead', '1234'),
    ('Sonu', 'पैकिंग व फ़्रीज़र', 'Packing & Freezer', '5678')
) as v(name, role_hi, role_en, pin)
where not exists (select 1 from public.floor_staff);

create or replace function public.verify_floor_pin(p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_staff record;
begin
  if p_pin is null or length(trim(p_pin)) < 4 then
    return null;
  end if;

  select id, name, role_hi, role_en
  into v_staff
  from public.floor_staff
  where is_active = true
    and pin_hash = extensions.crypt(trim(p_pin), pin_hash)
  limit 1;

  if v_staff.id is null then
    return null;
  end if;

  return jsonb_build_object(
    'id', v_staff.id,
    'name', v_staff.name,
    'roleHi', v_staff.role_hi,
    'roleEn', v_staff.role_en
  );
end;
$$;

grant execute on function public.verify_floor_pin(text) to anon, authenticated;

-- Reload PostgREST schema cache so new/updated tables and RPCs are immediately visible
notify pgrst, 'reload schema';
