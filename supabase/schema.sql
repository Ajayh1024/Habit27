-- HABIT27 private cloud data. Run this once in Supabase SQL Editor.
create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  workspace_name text not null default 'Personal workspace',
  hobby_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Remove the old administrator-sharing metadata while preserving profile values.
alter table public.user_profiles drop column if exists share_with_admin;
alter table public.user_profiles drop column if exists consent_updated_at;

create table if not exists public.user_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_profiles enable row level security;
alter table public.user_data enable row level security;

revoke all on table public.user_profiles from anon, authenticated;
revoke all on table public.user_data from anon, authenticated;
grant select, insert, update on table public.user_profiles to authenticated;
grant select, insert, update, delete on table public.user_data to authenticated;

drop policy if exists "Users can read their own profile" on public.user_profiles;
create policy "Users can read their own profile"
  on public.user_profiles for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own profile" on public.user_profiles;
create policy "Users can create their own profile"
  on public.user_profiles for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own profile" on public.user_profiles;
create policy "Users can update their own profile"
  on public.user_profiles for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can read their own tracker data" on public.user_data;
create policy "Users can read their own tracker data"
  on public.user_data for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own tracker data" on public.user_data;
create policy "Users can create their own tracker data"
  on public.user_data for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own tracker data" on public.user_data;
create policy "Users can update their own tracker data"
  on public.user_data for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own tracker data" on public.user_data;
create policy "Users can delete their own tracker data"
  on public.user_data for delete to authenticated
  using ((select auth.uid()) = user_id);

create or replace function public.create_habit27_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_profiles (user_id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''))
  on conflict (user_id) do nothing;
  return new;
end;
$$;

revoke all on function public.create_habit27_profile() from public, anon, authenticated;

drop trigger if exists create_habit27_profile_after_signup on auth.users;
create trigger create_habit27_profile_after_signup
  after insert on auth.users
  for each row execute procedure public.create_habit27_profile();

-- Optional (recommended for instant ~1s multi-device sync):
-- Enable Supabase Realtime on public.user_data. Even without this,
-- HABIT27 automatically pulls updates every 15s and on app focus/return.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'user_data'
     ) then
    alter publication supabase_realtime add table public.user_data;
  end if;
end $$;

-- Private Web Push subscriptions for closed-tab notifications (RLS scoped to owner)
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null default '',
  auth text not null default '',
  timezone text not null default 'UTC',
  updated_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;
revoke all on table public.push_subscriptions from anon, authenticated;
grant select, insert, update, delete on table public.push_subscriptions to authenticated;

drop policy if exists "Users manage their own push subscriptions" on public.push_subscriptions;
create policy "Users manage their own push subscriptions"
  on public.push_subscriptions for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
