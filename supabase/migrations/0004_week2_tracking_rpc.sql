-- 0004_week2_tracking_rpc.sql
-- Public token-scoped customer tracking RPC & atomic order creation RPC

create or replace function get_order_by_tracking_token(p_token text)
returns jsonb
language plpgsql stable security definer as $$
declare
  v_order record;
  v_items jsonb;
  v_events jsonb;
  v_dispatch jsonb;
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
    p.name as party_name,
    p.city as party_city,
    p.contact_name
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
  where d.order_id = v_order.id;

  return jsonb_build_object(
    'order_no', v_order.order_no,
    'stage', v_order.stage,
    'needed_by', v_order.needed_by,
    'packaging_charge', v_order.packaging_charge,
    'transport_charge', v_order.transport_charge,
    'other_charges', v_order.other_charges,
    'gst_amount', v_order.gst_amount,
    'total_amount', v_order.total_amount,
    'created_at', v_order.created_at,
    'party_name', v_order.party_name,
    'party_city', v_order.party_city,
    'contact_name', v_order.contact_name,
    'items', v_items,
    'events', v_events,
    'dispatch', v_dispatch
  );
end;
$$;

grant execute on function get_order_by_tracking_token(text) to anon, authenticated;

create or replace function create_order_with_items(
  p_party_id uuid,
  p_via text,
  p_needed_by text,
  p_notes text,
  p_packaging_charge numeric,
  p_transport_charge numeric,
  p_other_charges numeric,
  p_items jsonb -- [{ "product_id": uuid, "qty": numeric }]
)
returns uuid
language plpgsql security definer as $$
declare
  v_order_id uuid;
  v_order_no text;
  v_taxable numeric := 0;
  v_gst numeric := 0;
  v_moq_flag boolean := false;
  v_item jsonb;
  v_prod record;
  v_rate numeric;
  v_qty numeric;
  v_below_moq boolean;
begin
  if current_user_role() not in ('owner', 'desk') then
    raise exception 'Permission denied';
  end if;

  v_order_no := 'SO-' || (2150 + floor(random() * 7000)::int);

  insert into orders (
    order_no, party_id, stage, via, needed_by, notes,
    packaging_charge, transport_charge, other_charges, created_by
  )
  values (
    v_order_no, p_party_id, 1, coalesce(p_via, 'Call'), p_needed_by, p_notes,
    coalesce(p_packaging_charge, 0), coalesce(p_transport_charge, 0), coalesce(p_other_charges, 0), auth.uid()
  )
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item->>'qty')::numeric;
    select id, base_price, moq, gst_rate into v_prod
    from products where id = (v_item->>'product_id')::uuid;

    select coalesce(
      (select custom_rate from party_rates where party_id = p_party_id and product_id = v_prod.id),
      v_prod.base_price
    ) into v_rate;

    v_below_moq := v_qty < v_prod.moq;
    if v_below_moq then
      v_moq_flag := true;
    end if;

    insert into order_items (order_id, product_id, qty, unit_rate, below_moq)
    values (v_order_id, v_prod.id, v_qty, v_rate, v_below_moq);

    v_taxable := v_taxable + (v_qty * v_rate);
    v_gst := v_gst + round((v_qty * v_rate) * v_prod.gst_rate / 100.0, 2);
  end loop;

  -- Add GST on segregated charges at 5% default
  v_gst := v_gst + round((coalesce(p_packaging_charge, 0) + coalesce(p_transport_charge, 0) + coalesce(p_other_charges, 0)) * 0.05, 2);

  update orders
  set
    moq_flag = v_moq_flag,
    taxable_amount = v_taxable,
    gst_amount = v_gst,
    total_amount = v_taxable + coalesce(p_packaging_charge, 0) + coalesce(p_transport_charge, 0) + coalesce(p_other_charges, 0) + v_gst
  where id = v_order_id;

  insert into order_stage_events (order_id, stage, actor_id) values (v_order_id, 0, auth.uid());
  insert into order_stage_events (order_id, stage, actor_id) values (v_order_id, 1, auth.uid());

  return v_order_id;
end;
$$;
