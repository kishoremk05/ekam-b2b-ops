-- Seed 6 Role-Based Test Users for Ekam B2B Operations ERP
-- Password for all test accounts: Test@1234

do $$
declare
  v_users jsonb := '[
    {"email":"owner@ekam.test","name":"Manmeet (Owner)","role":"owner","cities":null,"color":"#D9771E"},
    {"email":"desk@ekam.test","name":"Rohit (Order Desk)","role":"desk","cities":["Lucknow","Kanpur","Varanasi"],"color":"#0F7C73"},
    {"email":"prod@ekam.test","name":"Imran (Production)","role":"prod","cities":null,"color":"#5B8A2B"},
    {"email":"dispatch@ekam.test","name":"Sonu (Dispatch)","role":"dispatch","cities":["Lucknow","Kanpur"],"color":"#B7791F"},
    {"email":"sales@ekam.test","name":"Sales Partner","role":"sales","cities":null,"color":"#3949AB"},
    {"email":"ca@ekam.test","name":"Accountant (CA)","role":"ca","cities":null,"color":"#6D4C41"}
  ]'::jsonb;
  v_u jsonb;
  v_uid uuid;
  v_cities text[];
begin
  for v_u in select * from jsonb_array_elements(v_users)
  loop
    select id into v_uid from auth.users where email = v_u->>'email';

    if v_uid is null then
      v_uid := gen_random_uuid();

      insert into auth.users (
        instance_id,
        id,
        aud,
        role,
        email,
        encrypted_password,
        email_confirmed_at,
        raw_app_meta_data,
        raw_user_meta_data,
        created_at,
        updated_at,
        confirmation_token,
        email_change,
        email_change_token_new,
        recovery_token
      ) values (
        '00000000-0000-0000-0000-000000000000',
        v_uid,
        'authenticated',
        'authenticated',
        v_u->>'email',
        extensions.crypt('Test@1234', extensions.gen_salt('bf')),
        now(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        jsonb_build_object(
          'name', v_u->>'name',
          'role', v_u->>'role',
          'allowed_cities', v_u->'cities',
          'avatar_color', v_u->>'color'
        ),
        now(),
        now(),
        '',
        '',
        '',
        ''
      );

      insert into auth.identities (
        id,
        user_id,
        provider_id,
        identity_data,
        provider,
        last_sign_in_at,
        created_at,
        updated_at
      ) values (
        gen_random_uuid(),
        v_uid,
        v_uid::text,
        jsonb_build_object('sub', v_uid::text, 'email', v_u->>'email'),
        'email',
        now(),
        now(),
        now()
      );
    end if;

    if jsonb_typeof(v_u->'cities') = 'array' then
      select array_agg(elem) into v_cities
      from jsonb_array_elements_text(v_u->'cities') as elem;
    else
      v_cities := null;
    end if;

    insert into public.profiles (id, name, role, title, location, allowed_cities, avatar_color, is_active)
    values (
      v_uid,
      v_u->>'name',
      (v_u->>'role')::public.app_role,
      initcap(v_u->>'role') || ' Staff',
      'Office / Unit',
      v_cities,
      v_u->>'color',
      true
    )
    on conflict (id) do update
    set name = excluded.name,
        role = excluded.role,
        allowed_cities = excluded.allowed_cities,
        avatar_color = excluded.avatar_color;
  end loop;
end;
$$;
