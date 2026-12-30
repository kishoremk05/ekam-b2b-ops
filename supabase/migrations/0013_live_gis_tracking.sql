-- 0013_live_gis_tracking.sql
-- Adds Zomato-style Live GIS tracking (dispatch_locations + Realtime),
-- Driver QR scan dispatch & delivery RPCs, and Customer delivery acknowledgment.

-- 1. Optional destination coordinates on parties & delivery acknowledgment on orders
alter table public.parties
  add column if not exists lat double precision,
  add column if not exists lng double precision;

alter table public.orders
  add column if not exists delivery_ack_status text not null default 'pending'
    check (delivery_ack_status in ('pending', 'received', 'disputed')),
  add column if not exists delivery_ack_at timestamptz,
  add column if not exists delivery_ack_note text;

-- 2. Live GPS pings table
create table if not exists public.dispatch_locations (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  tracking_token text not null,
  lat double precision not null,
  lng double precision not null,
  speed_kmh numeric(6,2),
  heading numeric(6,2),
  is_active boolean not null default true,
  recorded_at timestamptz not null default now()
);

create index if not exists idx_dispatch_locations_token_time
  on public.dispatch_locations (tracking_token, recorded_at desc);

alter table public.dispatch_locations enable row level security;

drop policy if exists "Public read dispatch locations by token" on public.dispatch_locations;
create policy "Public read dispatch locations by token"
  on public.dispatch_locations for select to anon, authenticated
  using (true);

grant select on public.dispatch_locations to anon, authenticated;

-- Enable Supabase Realtime on dispatch_locations
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'dispatch_locations'
  ) then
    alter publication supabase_realtime add table public.dispatch_locations;
  end if;
end $$;

-- 3. Driver pushes live GPS coordinate (or ends trip)
create or replace function public.push_dispatch_location(
  p_token text,
  p_lat double precision,
  p_lng double precision,
  p_speed numeric default null,
  p_heading numeric default null,
  p_is_active boolean default true
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
begin
  select id into v_order_id
  from public.orders
  where tracking_token = trim(p_token)
  limit 1;

  if v_order_id is null then
    raise exception 'Order not found for tracking token';
  end if;

  insert into public.dispatch_locations (
    order_id, tracking_token, lat, lng, speed_kmh, heading, is_active
  )
  values (
    v_order_id, trim(p_token), p_lat, p_lng, p_speed, p_heading, coalesce(p_is_active, true)
  );

  return jsonb_build_object(
    'ok', true,
    'order_id', v_order_id,
    'is_active', coalesce(p_is_active, true)
  );
end;
$$;

grant execute on function public.push_dispatch_location(text, double precision, double precision, numeric, numeric, boolean) to anon, authenticated;

-- 4. Driver scans box QR (token or order_no) -> auto-dispatches if < 3 & returns summary
create or replace function public.driver_scan_dispatch(
  p_token_or_order text,
  p_driver_name text default 'Driver'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clean text := trim(coalesce(p_token_or_order, ''));
  v_order record;
begin
  -- Support full URL pasted/scanned like https://.../d/<token> or /t/<token>
  if position('/d/' in v_clean) > 0 then
    v_clean := split_part(v_clean, '/d/', 2);
  elsif position('/t/' in v_clean) > 0 then
    v_clean := split_part(v_clean, '/t/', 2);
  end if;
  v_clean := split_part(split_part(v_clean, '?', 1), '#', 1);

  select
    o.id,
    o.order_no,
    o.stage,
    o.tracking_token,
    o.needed_by,
    p.name as party_name,
    p.city as party_city,
    p.area as party_area,
    p.lat as party_lat,
    p.lng as party_lng
  into v_order
  from public.orders o
  join public.parties p on p.id = o.party_id
  where o.tracking_token = v_clean
     or upper(o.order_no) = upper(v_clean)
  limit 1;

  if v_order is null then
    return null;
  end if;

  if v_order.stage < 3 then
    update public.orders
    set stage = 3
    where id = v_order.id;

    insert into public.order_stage_events (order_id, stage, actor_name)
    values (v_order.id, 3, coalesce(nullif(trim(p_driver_name), ''), 'Driver QR Scan'));

    v_order.stage := 3;
  end if;

  return jsonb_build_object(
    'id', v_order.id,
    'order_no', v_order.order_no,
    'stage', v_order.stage,
    'tracking_token', v_order.tracking_token,
    'needed_by', v_order.needed_by,
    'party_name', v_order.party_name,
    'party_city', v_order.party_city,
    'party_area', v_order.party_area,
    'party_lat', v_order.party_lat,
    'party_lng', v_order.party_lng
  );
end;
$$;

grant execute on function public.driver_scan_dispatch(text, text) to anon, authenticated;

-- 5. Driver marks order delivered & stops active GPS
create or replace function public.driver_mark_delivered(
  p_token text,
  p_driver_name text default 'Driver'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
begin
  select id into v_order_id
  from public.orders
  where tracking_token = trim(p_token)
  limit 1;

  if v_order_id is null then
    raise exception 'Order not found';
  end if;

  update public.orders
  set stage = 4
  where id = v_order_id;

  insert into public.order_stage_events (order_id, stage, actor_name)
  values (v_order_id, 4, coalesce(nullif(trim(p_driver_name), ''), 'Driver'));

  update public.dispatch_locations
  set is_active = false
  where order_id = v_order_id and is_active = true;

  return jsonb_build_object('ok', true, 'order_id', v_order_id, 'stage', 4);
end;
$$;

grant execute on function public.driver_mark_delivered(text, text) to anon, authenticated;

-- 6. Customer delivery acknowledgment ("Yes, Received" or "Not Received / Issue")
create or replace function public.acknowledge_order_delivery(
  p_token text,
  p_received boolean,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order record;
  v_status text;
  v_clean_note text := nullif(trim(coalesce(p_note, '')), '');
begin
  select id, order_no, party_id
  into v_order
  from public.orders
  where tracking_token = trim(p_token)
  limit 1;

  if v_order is null then
    raise exception 'Order not found';
  end if;

  v_status := case when p_received then 'received' else 'disputed' end;

  update public.orders
  set delivery_ack_status = v_status,
      delivery_ack_at = now(),
      delivery_ack_note = v_clean_note
  where id = v_order.id;

  if not p_received then
    insert into public.complaints (
      complaint_no,
      party_id,
      order_id,
      complaint_type,
      category,
      description,
      severity,
      status,
      assigned_to
    )
    values (
      'CMP-DEL-' || to_char(now(), 'HH24MISS'),
      v_order.party_id,
      v_order.id,
      'Delivery Acknowledgment Issue',
      'Delivery Not Received / Issue',
      coalesce(v_clean_note, 'Customer reported order ' || v_order.order_no || ' not received or has an issue.'),
      'high',
      'open',
      'Owner'
    );
  end if;

  return jsonb_build_object(
    'ok', true,
    'delivery_ack_status', v_status,
    'delivery_ack_at', now()
  );
end;
$$;

grant execute on function public.acknowledge_order_delivery(text, boolean, text) to anon, authenticated;

-- 7. Update public tracker RPC to include latest_location, party coords & ack status
create or replace function public.get_order_by_tracking_token(p_token text)
returns jsonb
language plpgsql stable security definer
set search_path = public
as $$
declare
  v_order record;
  v_items jsonb;
  v_events jsonb;
  v_dispatch jsonb;
  v_latest_loc jsonb;
begin
  select
    o.id,
    o.order_no,
    o.stage,
    o.needed_by,
    o.packaging_charge,
    o.transport_charge,
    o.other_charges,
    o.gst_amount,
    o.total_amount,
    o.created_at,
    o.delivery_ack_status,
    o.delivery_ack_at,
    o.delivery_ack_note,
    p.name as party_name,
    p.city as party_city,
    p.area as party_area,
    p.contact_name,
    p.lat as party_lat,
    p.lng as party_lng
  into v_order
  from orders o
  join parties p on p.id = o.party_id
  where o.tracking_token = p_token
  limit 1;

  if v_order is null then
    return null;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'product_name', pr.name,
    'unit', pr.unit,
    'pack_size', pr.pack_size,
    'qty', oi.qty,
    'unit_rate', oi.unit_rate
  )), '[]'::jsonb)
  into v_items
  from order_items oi
  join products pr on pr.id = oi.product_id
  where oi.order_id = v_order.id;

  select coalesce(jsonb_agg(jsonb_build_object(
    'stage', ose.stage,
    'created_at', ose.created_at
  ) order by ose.stage asc, ose.created_at asc), '[]'::jsonb)
  into v_events
  from order_stage_events ose
  where ose.order_id = v_order.id;

  select to_jsonb(d) - 'dispatched_by'
  into v_dispatch
  from dispatches d
  where d.order_id = v_order.id
  order by d.dispatched_at desc
  limit 1;

  select jsonb_build_object(
    'lat', dl.lat,
    'lng', dl.lng,
    'speed_kmh', dl.speed_kmh,
    'heading', dl.heading,
    'is_active', dl.is_active,
    'recorded_at', dl.recorded_at
  )
  into v_latest_loc
  from dispatch_locations dl
  where dl.tracking_token = p_token
  order by dl.recorded_at desc
  limit 1;

  return jsonb_build_object(
    'id', v_order.id,
    'order_no', v_order.order_no,
    'stage', v_order.stage,
    'needed_by', v_order.needed_by,
    'party_name', v_order.party_name,
    'party_city', v_order.party_city,
    'party_area', v_order.party_area,
    'party_lat', v_order.party_lat,
    'party_lng', v_order.party_lng,
    'contact_name', v_order.contact_name,
    'total_amount', v_order.total_amount,
    'delivery_ack_status', v_order.delivery_ack_status,
    'delivery_ack_at', v_order.delivery_ack_at,
    'delivery_ack_note', v_order.delivery_ack_note,
    'items', v_items,
    'events', v_events,
    'dispatch', v_dispatch,
    'latest_location', v_latest_loc
  );
end;
$$;

grant execute on function public.get_order_by_tracking_token(text) to anon, authenticated;

notify pgrst, 'reload schema';
