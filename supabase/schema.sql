-- Run this SQL in your Supabase SQL Editor
create table if not exists public.farm_accounts (
    sync_key text primary key,
    username text not null default 'Unknown',
    user_id bigint,
    place_id bigint default 127888232241302,
    mode text default 'SecretHunt',
    level integer default 0,
    target_level integer default 55,
    gems bigint default 0,
    wave integer default 0,
    status text default 'Idle',
    phase text default 'in_progress', -- 'in_progress' | 'completed' | 'failed'
    has_secret boolean default false,
    secret_units jsonb default '[]'::jsonb,
    mythic_units jsonb default '[]'::jsonb,
    team jsonb default '[]'::jsonb,
    logs jsonb default '[]'::jsonb,
    snapshot_b64 text,
    updated_at timestamptz not null default now()
);

create index if not exists idx_farm_accounts_updated_at on public.farm_accounts (updated_at desc);

-- Enable Row Level Security (only Service Role via Vercel API can read/write)
alter table public.farm_accounts enable row level security;
