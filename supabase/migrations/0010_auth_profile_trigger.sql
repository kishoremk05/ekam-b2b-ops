-- 0010_auth_profile_trigger.sql
-- Automatic profile creation on Supabase Auth signup + RBAC policies for live mutations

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
  if (new.raw_user_meta_data ? 'role') and
     (new.raw_user_meta_data->>'role') in ('owner', 'desk', 'prod', 'dispatch', 'sales', 'ca') then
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

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Ensure authenticated users can read profiles & role_permissions, and insert access_logs
drop policy if exists "Authenticated read profiles" on public.profiles;
create policy "Authenticated read profiles"
  on public.profiles for select to authenticated using (true);

drop policy if exists "Owner or self update profiles" on public.profiles;
create policy "Owner or self update profiles"
  on public.profiles for update to authenticated
  using (auth.uid() = id or public.current_user_role() = 'owner');

drop policy if exists "Authenticated read role_permissions" on public.role_permissions;
create policy "Authenticated read role_permissions"
  on public.role_permissions for select to authenticated using (true);

drop policy if exists "Owner manage role_permissions" on public.role_permissions;
create policy "Owner manage role_permissions"
  on public.role_permissions for all to authenticated
  using (public.current_user_role() = 'owner')
  with check (public.current_user_role() = 'owner');

drop policy if exists "Authenticated insert access_logs" on public.access_logs;
create policy "Authenticated insert access_logs"
  on public.access_logs for insert to authenticated
  with check (auth.uid() = user_id or user_id is null);

drop policy if exists "Owner read access_logs" on public.access_logs;
create policy "Owner read access_logs"
  on public.access_logs for select to authenticated
  using (public.current_user_role() = 'owner' or auth.uid() = user_id);

-- Allow authorized office/sales/kitchen mutations on operational tables
drop policy if exists "Authenticated write parties" on public.parties;
create policy "Authenticated write parties"
  on public.parties for all to authenticated
  using (public.current_user_role() in ('owner', 'desk', 'sales'))
  with check (public.current_user_role() in ('owner', 'desk', 'sales'));

drop policy if exists "Authenticated write parties_private" on public.parties_private;
create policy "Authenticated write parties_private"
  on public.parties_private for all to authenticated
  using (public.current_user_role() in ('owner', 'desk', 'sales'))
  with check (public.current_user_role() in ('owner', 'desk', 'sales'));

drop policy if exists "Authenticated write party_rates" on public.party_rates;
create policy "Authenticated write party_rates"
  on public.party_rates for all to authenticated
  using (public.current_user_role() in ('owner', 'desk'))
  with check (public.current_user_role() in ('owner', 'desk'));

drop policy if exists "Authenticated write orders" on public.orders;
create policy "Authenticated write orders"
  on public.orders for all to authenticated
  using (public.current_user_role() in ('owner', 'desk', 'sales', 'prod', 'dispatch'))
  with check (public.current_user_role() in ('owner', 'desk', 'sales', 'prod', 'dispatch'));

drop policy if exists "Authenticated write order_items" on public.order_items;
create policy "Authenticated write order_items"
  on public.order_items for all to authenticated
  using (public.current_user_role() in ('owner', 'desk', 'sales'))
  with check (public.current_user_role() in ('owner', 'desk', 'sales'));

drop policy if exists "Authenticated write freezer_logs" on public.freezer_logs;
create policy "Authenticated write freezer_logs"
  on public.freezer_logs for insert to authenticated
  with check (public.current_user_role() in ('owner', 'prod', 'dispatch'));

drop policy if exists "Authenticated write leads" on public.leads;
create policy "Authenticated write leads"
  on public.leads for all to authenticated
  using (public.current_user_role() in ('owner', 'desk', 'sales'))
  with check (public.current_user_role() in ('owner', 'desk', 'sales'));

drop policy if exists "Authenticated write complaints" on public.complaints;
create policy "Authenticated write complaints"
  on public.complaints for all to authenticated
  using (public.current_user_role() in ('owner', 'desk', 'sales', 'dispatch'))
  with check (public.current_user_role() in ('owner', 'desk', 'sales', 'dispatch'));

drop policy if exists "Authenticated write whatsapp_messages" on public.whatsapp_messages;
create policy "Authenticated write whatsapp_messages"
  on public.whatsapp_messages for all to authenticated
  using (public.current_user_role() in ('owner', 'desk', 'sales'))
  with check (public.current_user_role() in ('owner', 'desk', 'sales'));

drop policy if exists "Authenticated write ai_order_drafts" on public.ai_order_drafts;
create policy "Authenticated write ai_order_drafts"
  on public.ai_order_drafts for all to authenticated
  using (public.current_user_role() in ('owner', 'desk', 'sales'))
  with check (public.current_user_role() in ('owner', 'desk', 'sales'));

drop policy if exists "Authenticated write payments" on public.payments;
create policy "Authenticated write payments"
  on public.payments for all to authenticated
  using (public.current_user_role() in ('owner', 'desk', 'ca'))
  with check (public.current_user_role() in ('owner', 'desk', 'ca'));

drop policy if exists "Authenticated write expenses" on public.expenses;
create policy "Authenticated write expenses"
  on public.expenses for all to authenticated
  using (public.current_user_role() in ('owner', 'ca'))
  with check (public.current_user_role() in ('owner', 'ca'));

drop policy if exists "Authenticated write escalations" on public.escalation_instances;
create policy "Authenticated write escalations"
  on public.escalation_instances for all to authenticated
  using (true)
  with check (true);
