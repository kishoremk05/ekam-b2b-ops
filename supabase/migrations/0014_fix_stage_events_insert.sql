-- 0014_fix_stage_events_insert.sql
-- Fixes driver_scan_dispatch & driver_mark_delivered to match order_stage_events(order_id, stage, actor_id).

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

    insert into public.order_stage_events (order_id, stage)
    values (v_order.id, 3);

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

  insert into public.order_stage_events (order_id, stage)
  values (v_order_id, 4);

  update public.dispatch_locations
  set is_active = false
  where order_id = v_order_id and is_active = true;

  return jsonb_build_object('ok', true, 'order_id', v_order_id, 'stage', 4);
end;
$$;

grant execute on function public.driver_mark_delivered(text, text) to anon, authenticated;
