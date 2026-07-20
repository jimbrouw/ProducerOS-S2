-- ProducerOS YouTube Analyzer managed-storage draft.
-- NOT APPLIED: apply this only to the dedicated ProducerOS Supabase project
-- after the project ID, Auth model, retention window, and deployment target
-- are confirmed. Never run this against an unrelated Supabase project.

create table if not exists public.youtube_connections (
  owner_user_id uuid primary key references auth.users(id) on delete cascade,
  channel_id text not null,
  channel_title text not null,
  scopes text[] not null,
  refresh_token_ciphertext text not null,
  access_token_ciphertext text,
  access_token_expires_at timestamptz,
  connected_at timestamptz not null default now(),
  refreshed_at timestamptz not null default now(),
  disconnected_at timestamptz,
  retention_expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.youtube_workspace_records (
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  record_type text not null check (record_type in ('source', 'video', 'analysis', 'draft', 'reach-job', 'transcript')),
  record_id text not null,
  channel_id text,
  payload jsonb not null,
  retention_expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (owner_user_id, record_type, record_id)
);

create table if not exists public.youtube_audit_events (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  channel_id text,
  action text not null,
  note text not null,
  occurred_at timestamptz not null default now(),
  retention_expires_at timestamptz not null
);

create index if not exists youtube_records_owner_channel_idx
  on public.youtube_workspace_records (owner_user_id, channel_id, updated_at desc);
create index if not exists youtube_records_retention_idx
  on public.youtube_workspace_records (retention_expires_at);
create index if not exists youtube_audit_owner_time_idx
  on public.youtube_audit_events (owner_user_id, occurred_at desc);
create index if not exists youtube_audit_retention_idx
  on public.youtube_audit_events (retention_expires_at);

alter table public.youtube_connections enable row level security;
alter table public.youtube_workspace_records enable row level security;
alter table public.youtube_audit_events enable row level security;

create policy "youtube connections owner access"
  on public.youtube_connections for all to authenticated
  using ((select auth.uid()) = owner_user_id)
  with check ((select auth.uid()) = owner_user_id);

create policy "youtube workspace owner access"
  on public.youtube_workspace_records for all to authenticated
  using ((select auth.uid()) = owner_user_id)
  with check ((select auth.uid()) = owner_user_id);

create policy "youtube audit owner access"
  on public.youtube_audit_events for all to authenticated
  using ((select auth.uid()) = owner_user_id)
  with check ((select auth.uid()) = owner_user_id);

revoke all on public.youtube_connections from anon;
revoke all on public.youtube_workspace_records from anon;
revoke all on public.youtube_audit_events from anon;
