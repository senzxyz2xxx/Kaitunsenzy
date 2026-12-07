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
    power bigint default 0,
    initial_gems bigint default 0,
    gems_per_hour bigint default 0,
    red_stars integer default 0,
    guild_name text default '',
    team_up text default '',
    updated_at timestamptz not null default now()
);

alter table public.farm_accounts add column if not exists power bigint default 0;
alter table public.farm_accounts add column if not exists initial_gems bigint default 0;
alter table public.farm_accounts add column if not exists gems_per_hour bigint default 0;
alter table public.farm_accounts add column if not exists red_stars integer default 0;
alter table public.farm_accounts add column if not exists guild_name text default '';
alter table public.farm_accounts add column if not exists team_up text default '';
alter table public.farm_accounts add column if not exists gear jsonb;

create index if not exists idx_farm_accounts_updated_at on public.farm_accounts (updated_at desc);
create index if not exists idx_farm_accounts_license_key on public.farm_accounts (license_key);

create table if not exists public.license_keys (
    key_code text primary key,
    tier text not null default 'normal',
    max_devices integer not null default 10,
    max_hwids integer not null default 1,
    active boolean not null default true,
    hwid text,
    hwids jsonb not null default '[]'::jsonb,
    hwid_lock boolean not null default true,
    created_by text,
    note text default '',
    webhook_url text default '',
    discord_user_id text default '',
    created_at timestamptz not null default now()
);

alter table public.license_keys add column if not exists hwid text;
alter table public.license_keys add column if not exists hwid_lock boolean not null default true;

create table if not exists public.license_devices (
    license_key text not null references public.license_keys(key_code) on delete cascade,
    user_id bigint not null,
    username text default '',
    last_seen timestamptz not null default now(),
    primary key (license_key, user_id)
);

create table if not exists public.user_webhooks (
    discord_id text primary key,
    webhook_url text default '',
    discord_user_id text default '',
    sync_keys jsonb default '[]'::jsonb,
    updated_at timestamptz not null default now()
);

alter table public.farm_accounts enable row level security;
alter table public.license_keys enable row level security;
alter table public.license_devices enable row level security;
alter table public.user_webhooks enable row level security;

grant usage on schema public to postgres, anon, authenticated, service_role;
grant all privileges on table public.farm_accounts to postgres, service_role;
grant all privileges on table public.license_keys to postgres, service_role;
grant all privileges on table public.license_devices to postgres, service_role;
grant all privileges on table public.user_webhooks to postgres, service_role;

-- Shared script configs (share code + live sync for all screens on one license key)
create table if not exists public.shared_configs (
    code text primary key,
    license_key text,
    data jsonb not null,
    created_at timestamptz not null default now()
);
create table if not exists public.license_configs (
    license_key text primary key references public.license_keys(key_code) on delete cascade,
    data jsonb not null,
    rev bigint not null default 0,
    updated_at timestamptz not null default now()
);
alter table public.shared_configs enable row level security;
alter table public.license_configs enable row level security;
grant all privileges on table public.shared_configs to postgres, service_role;
grant all privileges on table public.license_configs to postgres, service_role;
