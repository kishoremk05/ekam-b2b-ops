-- 0003_atomic_rpcs_and_seed.sql
-- Atomic production stock deduction, purchase bill costing, and initial permissions seed

create or replace function enter_production(
  p_product_id uuid,
  p_qty_produced numeric,
  p_qty_rejected numeric default 0,
  p_notes text default null
)
returns uuid
language plpgsql security definer as $$
declare
  v_entry_id uuid;
  v_recipe_id uuid;
  v_code text;
  v_shelf_days int;
  v_total_used numeric := coalesce(p_qty_produced, 0) + coalesce(p_qty_rejected, 0);
  v_lot_code text;
  rec record;
begin
  if current_user_role() not in ('owner', 'prod') then
    raise exception 'Permission denied';
  end if;

  select code, frozen_shelf_days into v_code, v_shelf_days
  from products where id = p_product_id;

  insert into production_entries (product_id, qty_produced, qty_rejected, notes, entered_by)
  values (p_product_id, p_qty_produced, p_qty_rejected, p_notes, auth.uid())
  returning id into v_entry_id;

  v_lot_code := 'M-' || to_char(now(), 'MMDD') || '-' || v_code;

  insert into finished_stock_lots (product_id, lot_code, qty_initial, qty_remaining, best_before_at)
  values (p_product_id, v_lot_code, p_qty_produced, p_qty_produced, now() + (v_shelf_days || ' days')::interval);

  select id into v_recipe_id from recipes
  where product_id = p_product_id and is_active = true
  order by version desc limit 1;

  if v_recipe_id is not null then
    for rec in
      select raw_material_id, qty_per_unit
      from recipe_items where recipe_id = v_recipe_id
    loop
      update raw_materials
      set current_stock = greatest(0, current_stock - (rec.qty_per_unit * v_total_used))
      where id = rec.raw_material_id;

      insert into stock_ledger (raw_material_id, delta_qty, reason, ref_id)
      values (rec.raw_material_id, -(rec.qty_per_unit * v_total_used), 'production', v_entry_id);
    end loop;
  end if;

  return v_entry_id;
end;
$$;

-- Seed default RBAC permission matrix
insert into role_permissions (role, permission_key, access) values
  ('owner', 'party_names', 'full'),
  ('owner', 'party_phones', 'full'),
  ('owner', 'export_parties', 'full'),
  ('owner', 'leads', 'full'),
  ('owner', 'orders', 'full'),
  ('owner', 'pricing', 'full'),
  ('owner', 'production', 'full'),
  ('owner', 'raw_material', 'full'),
  ('owner', 'recipes', 'full'),
  ('owner', 'dispatch', 'full'),
  ('owner', 'invoices_payments', 'full'),
  ('owner', 'reports_gst', 'full'),
  ('owner', 'team', 'full'),

  ('desk', 'party_names', 'city'),
  ('desk', 'party_phones', 'none'),
  ('desk', 'export_parties', 'none'),
  ('desk', 'leads', 'none'),
  ('desk', 'orders', 'full'),
  ('desk', 'pricing', 'view'),
  ('desk', 'production', 'view'),
  ('desk', 'raw_material', 'none'),
  ('desk', 'recipes', 'none'),
  ('desk', 'dispatch', 'view'),
  ('desk', 'invoices_payments', 'full'),
  ('desk', 'reports_gst', 'none'),
  ('desk', 'team', 'none'),

  ('prod', 'party_names', 'none'),
  ('prod', 'party_phones', 'none'),
  ('prod', 'export_parties', 'none'),
  ('prod', 'leads', 'none'),
  ('prod', 'orders', 'none'),
  ('prod', 'pricing', 'none'),
  ('prod', 'production', 'full'),
  ('prod', 'raw_material', 'full'),
  ('prod', 'recipes', 'view'),
  ('prod', 'dispatch', 'none'),
  ('prod', 'invoices_payments', 'none'),
  ('prod', 'reports_gst', 'none'),
  ('prod', 'team', 'none'),

  ('dispatch', 'party_names', 'city'),
  ('dispatch', 'party_phones', 'none'),
  ('dispatch', 'export_parties', 'none'),
  ('dispatch', 'leads', 'none'),
  ('dispatch', 'orders', 'none'),
  ('dispatch', 'pricing', 'none'),
  ('dispatch', 'production', 'none'),
  ('dispatch', 'raw_material', 'none'),
  ('dispatch', 'recipes', 'none'),
  ('dispatch', 'dispatch', 'full'),
  ('dispatch', 'invoices_payments', 'none'),
  ('dispatch', 'reports_gst', 'none'),
  ('dispatch', 'team', 'none'),

  ('ca', 'party_names', 'full'),
  ('ca', 'party_phones', 'none'),
  ('ca', 'export_parties', 'none'),
  ('ca', 'leads', 'none'),
  ('ca', 'orders', 'none'),
  ('ca', 'pricing', 'view'),
  ('ca', 'production', 'none'),
  ('ca', 'raw_material', 'view'),
  ('ca', 'recipes', 'none'),
  ('ca', 'dispatch', 'none'),
  ('ca', 'invoices_payments', 'view'),
  ('ca', 'reports_gst', 'view'),
  ('ca', 'team', 'none')
on conflict (role, permission_key) do nothing;
