-- Run this once in your Supabase project: SQL Editor -> New Query -> Run

create table if not exists public.guests (
  id uuid primary key default gen_random_uuid(),
  token text unique not null,
  name text not null,
  status text not null default 'pending' check (status in ('pending', 'yes', 'no')),
  message text not null default '',
  expires_at date,
  responded_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists guests_token_idx on public.guests (token);
create index if not exists guests_responded_at_idx on public.guests (responded_at desc);

-- Lock down direct public access; all reads/writes go through Vercel /api/* with Service Role key
alter table public.guests enable row level security;
