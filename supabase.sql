-- Run once in the Supabase SQL Editor.
-- Visitors can INSERT a consented connection event. Only explicitly listed admins can SELECT.

create table public.wallet_connections (
  id uuid primary key default gen_random_uuid(),
  wallet_address text not null check (wallet_address ~ '^0x[a-fA-F0-9]{40}$'),
  chain_id text not null check (chain_id ~ '^eip155:[0-9]+$'),
  connection_method text not null check (connection_method in ('injected', 'walletconnect')),
  connected_at timestamptz not null default now(),
  consented_at timestamptz not null
);

create index wallet_connections_connected_at_idx
  on public.wallet_connections (connected_at desc);
create index wallet_connections_address_idx
  on public.wallet_connections (lower(wallet_address));

create table public.wallet_dashboard_admins (
  email text primary key check (email = lower(email)),
  added_at timestamptz not null default now()
);

alter table public.wallet_connections enable row level security;
alter table public.wallet_dashboard_admins enable row level security;

revoke all on public.wallet_connections from anon, authenticated;
revoke all on public.wallet_dashboard_admins from anon, authenticated;
grant insert on public.wallet_connections to anon, authenticated;
grant select on public.wallet_connections to authenticated;
grant select on public.wallet_dashboard_admins to authenticated;

create policy "Visitors can insert consented wallet events"
  on public.wallet_connections for insert to anon, authenticated
  with check (
    wallet_address ~ '^0x[a-fA-F0-9]{40}$'
    and chain_id ~ '^eip155:[0-9]+$'
    and connection_method in ('injected', 'walletconnect')
    and consented_at is not null
  );

create policy "Admins can read their own allowlist entry"
  on public.wallet_dashboard_admins for select to authenticated
  using (email = lower(auth.jwt() ->> 'email'));

create policy "Approved admins can read wallet events"
  on public.wallet_connections for select to authenticated
  using (
    exists (
      select 1 from public.wallet_dashboard_admins as admins
      where admins.email = lower(auth.jwt() ->> 'email')
    )
  );
