-- Run this SQL in your Supabase SQL Editor
create table if not exists public.farm_accounts (
    sync_key text primary key,
    license_key text,
    username text not null default 'Unknown',
    user_id bigint,
    place_id bigint default 127888232241302,
    mode text default 'SecretHunt',
    sub_mode text default 'Infinity',
    stage_name text default '',
    difficulty text default '',
    level integer default 0,
    target_level integer default 55,
    gems bigint default 0,
    wave integer default 0,
    status text default 'Idle',
    phase text default 'in_progress',
    has_secret boolean default false,
    secret_notified boolean default false,
    secret_units jsonb default '[]'::jsonb,
    mythic_units jsonb default '[]'::jsonb,
    team jsonb default '[]'::jsonb,
    logs jsonb default '[]'::jsonb,
    snapshot_b64 text,
    updated_at timestamptz not null default now()
);

alter table public.farm_accounts add column if not exists license_key text;
alter table public.farm_accounts add column if not exists sub_mode text default 'Infinity';
alter table public.farm_accounts add column if not exists stage_name text default '';
alter table public.farm_accounts add column if not exists difficulty text default '';
alter table public.farm_accounts add column if not exists secret_notified boolean default false;

create index if not exists idx_farm_accounts_updated_at on public.farm_accounts (updated_at desc);
create index if not exists idx_farm_accounts_license_key on public.farm_accounts (license_key);

create table if not exists public.license_keys (
    key_code text primary key,
    tier text not null default 'normal',
    max_devices integer not null default 10,
    active boolean not null default true,
    created_by text,
    note text default '',
    webhook_url text default '',
    discord_user_id text default '',
    created_at timestamptz not null default now()
);

create table if not exists public.license_devices (
    license_key text not null references public.license_keys(key_code) on delete cascade,
    user_id bigint not null,
    username text default '',
    last_seen timestamptz not null default now(),
    primary key (license_key, user_id)
);

alter table public.farm_accounts enable row level security;
alter table public.license_keys enable row level security;
alter table public.license_devices enable row level security;

grant usage on schema public to postgres, anon, authenticated, service_role;
grant all privileges on table public.farm_accounts to postgres, service_role;
grant all privileges on table public.license_keys to postgres, service_role;
grant all privileges on table public.license_devices to postgres, service_role;
