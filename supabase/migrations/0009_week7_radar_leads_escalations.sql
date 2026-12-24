-- Week 7: Reorder Radar, Leads Pipeline & Escalation Matrix

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  business_type text not null,
  city text not null,
  area text not null default '-',
  contact_name text not null,
  phone text not null,
  source text not null default 'Instagram',
  stage text not null default 'new' check (stage in ('new', 'contacted', 'sample_sent', 'trial', 'won', 'lost')),
  owner_name text not null,
  next_followup_at date,
  sample_qty_sent int not null default 0,
  converted_party_id uuid references public.parties(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.escalation_rules (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  trigger_type text not null,
  sla_minutes int not null default 120,
  notify_role text not null default 'owner',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.escalation_instances (
  id uuid primary key default gen_random_uuid(),
  rule_id uuid references public.escalation_rules(id) on delete set null,
  entity_ref text not null,
  title text not null,
  severity text not null default 'medium' check (severity in ('high', 'medium', 'low')),
  assigned_to text not null,
  status text not null default 'open' check (status in ('open', 'acknowledged', 'resolved')),
  triggered_at timestamptz not null default now()
);

alter table public.leads enable row level security;
alter table public.escalation_rules enable row level security;
alter table public.escalation_instances enable row level security;

create policy "Sales and office read leads"
  on public.leads for select to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('owner', 'desk', 'sales')
    )
  );

create policy "Authenticated read escalations"
  on public.escalation_instances for select to authenticated using (true);
