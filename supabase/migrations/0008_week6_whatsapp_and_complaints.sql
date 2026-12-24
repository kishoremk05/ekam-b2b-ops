-- Week 6: Shared WhatsApp Desk, AI Order Drafts & Complaints Management

create table if not exists public.whatsapp_messages (
  id uuid primary key default gen_random_uuid(),
  party_id uuid not null references public.parties(id) on delete cascade,
  direction text not null check (direction in ('in', 'out')),
  body text not null,
  intent text not null default 'general' check (intent in ('order', 'complaint', 'status', 'general')),
  media_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_order_drafts (
  id uuid primary key default gen_random_uuid(),
  message_id uuid references public.whatsapp_messages(id) on delete set null,
  party_id uuid not null references public.parties(id) on delete cascade,
  parsed_items jsonb not null default '[]'::jsonb,
  confidence numeric not null default 0.9,
  moq_flag boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'converted', 'dismissed')),
  converted_order_id uuid references public.orders(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  complaint_no text not null unique,
  party_id uuid not null references public.parties(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  lot_code text,
  route_info text,
  category text not null,
  description text not null,
  severity text not null default 'medium' check (severity in ('high', 'medium', 'low')),
  status text not null default 'open' check (status in ('open', 'investigating', 'resolved')),
  assigned_to text not null default 'Owner',
  sla_due_at timestamptz not null default (now() + interval '2 hours'),
  resolution_note text,
  created_at timestamptz not null default now()
);

alter table public.whatsapp_messages enable row level security;
alter table public.ai_order_drafts enable row level security;
alter table public.complaints enable row level security;

create policy "Office and sales read whatsapp_messages"
  on public.whatsapp_messages for select to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('owner', 'desk', 'sales')
    )
  );

create policy "Office and sales read ai_order_drafts"
  on public.ai_order_drafts for select to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('owner', 'desk', 'sales')
    )
  );

create policy "Office and sales read complaints"
  on public.complaints for select to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('owner', 'desk', 'sales', 'dispatch')
    )
  );
