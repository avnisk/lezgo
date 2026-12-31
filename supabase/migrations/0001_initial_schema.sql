-- 2027 Personal & Friends Tracker — Initial Supabase Schema & RLS
-- Run this in Supabase Dashboard -> SQL Editor.

-- 1. Allowlist (invited emails)
create table if not exists public.allowlist (
  email text primary key,
  created_at timestamptz not null default now()
);

-- 2. User Profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  name text not null default '',
  role text not null default 'member' check (role in ('member', 'admin')),
  status text not null default 'pending' check (status in ('pending', 'active', 'blocked')),
  preferred_theme text check (preferred_theme in ('light-minimal', 'dark-focus')),
  created_at timestamptz not null default now(),
  last_active_at timestamptz not null default now()
);

-- 3. Habits (private per user)
create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  target_per_week integer not null default 5 check (target_per_week between 1 and 7),
  color text not null default '#4f46e5',
  icon text not null default '✓',
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

-- 4. Daily Logs (private per user, one row per user + YYYY-MM-DD)
create table if not exists public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date text not null,
  completed_habit_ids text[] not null default '{}',
  sleep_hours numeric(4,2),
  bedtime text,
  wake_time text,
  sleep_quality integer check (sleep_quality between 1 and 5),
  screen_time_minutes integer check (screen_time_minutes >= 0),
  screen_time_category jsonb,
  mood integer check (mood between 1 and 5),
  mood_tags text[],
  good_thing text,
  updated_at timestamptz not null default now(),
  unique (user_id, date)
);

-- 5. Goals (private per user)
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  category text not null default 'General',
  current_value numeric not null default 0,
  target_value numeric not null default 1,
  unit text not null default 'units',
  deadline text not null default '2027-12-31',
  created_at timestamptz not null default now()
);

-- 6. Achievements (private per user)
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  date text not null,
  category text not null default 'Win',
  description text not null default '',
  badge text,
  created_at timestamptz not null default now()
);

-- 7. App Settings (singleton id = 1, readable by authenticated users, writable by admins)
create table if not exists public.app_settings (
  id integer primary key default 1 check (id = 1),
  announcement text default '',
  default_theme text not null default 'light-minimal' check (default_theme in ('light-minimal', 'dark-focus')),
  default_sleep_hours numeric(4,2) not null default 7.5,
  maintenance_mode boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.app_settings (id) values (1) on conflict (id) do nothing;

-- 8. Daily Quotes Templates
create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  author text not null default 'Unknown',
  category text not null default 'general',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 9. Starter Packs Templates
create table if not exists public.starter_packs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  habits jsonb not null default '[]'::jsonb,
  goals jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Helper Functions (SECURITY DEFINER with fixed search_path)
-- ============================================================================

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

create or replace function public.is_email_allowlisted(check_email text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.allowlist
    where lower(email) = lower(trim(check_email))
  );
$$;

revoke all on function public.is_email_allowlisted(text) from public;
grant execute on function public.is_email_allowlisted(text) to authenticated;

-- Prevent non-admins from escalating their own role or status on profile updates
create or replace function public.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    if new.role is distinct from old.role then
      raise exception 'Only admins can change role';
    end if;
    if new.status is distinct from old.status then
      raise exception 'Only admins can change status';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_profile_update on public.profiles;
create trigger trg_guard_profile_update
before update on public.profiles
for each row execute function public.guard_profile_update();

-- ============================================================================
-- Row-Level Security (RLS)
-- ============================================================================

alter table public.allowlist enable row level security;
alter table public.profiles enable row level security;
alter table public.habits enable row level security;
alter table public.daily_logs enable row level security;
alter table public.goals enable row level security;
alter table public.achievements enable row level security;
alter table public.app_settings enable row level security;
alter table public.quotes enable row level security;
alter table public.starter_packs enable row level security;

-- allowlist: authenticated users can check only their own email; admins have full access
create policy "allowlist_select_own_or_admin"
on public.allowlist for select
to authenticated
using (
  public.is_admin()
  or lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
);

create policy "allowlist_admin_insert"
on public.allowlist for insert
to authenticated
with check (public.is_admin());

create policy "allowlist_admin_update"
on public.allowlist for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "allowlist_admin_delete"
on public.allowlist for delete
to authenticated
using (public.is_admin());

-- profiles: users read/insert/update own profile; admins can read and update all profiles
create policy "profiles_select_own_or_admin"
on public.profiles for select
to authenticated
using (auth.uid() = id or public.is_admin());

create policy "profiles_insert_own"
on public.profiles for insert
to authenticated
with check (
  auth.uid() = id
  and role = 'member'
  and status = 'pending'
);

create policy "profiles_update_own_or_admin"
on public.profiles for update
to authenticated
using (auth.uid() = id or public.is_admin())
with check (auth.uid() = id or public.is_admin());

-- habits: strict owner-only
create policy "habits_owner_all"
on public.habits for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

-- daily_logs: strict owner-only
create policy "daily_logs_owner_all"
on public.daily_logs for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

-- goals: strict owner-only
create policy "goals_owner_all"
on public.goals for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

-- achievements: strict owner-only
create policy "achievements_owner_all"
on public.achievements for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

-- app_settings: authenticated read, admin write
create policy "app_settings_select_auth"
on public.app_settings for select
to authenticated
using (true);

create policy "app_settings_admin_update"
on public.app_settings for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- quotes: authenticated read, admin write
create policy "quotes_select_auth"
on public.quotes for select
to authenticated
using (true);

create policy "quotes_admin_all"
on public.quotes for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- starter_packs: authenticated read, admin write
create policy "starter_packs_select_auth"
on public.starter_packs for select
to authenticated
using (true);

create policy "starter_packs_admin_all"
on public.starter_packs for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ============================================================================
-- Seed & Admin Promotion Snippet (Run after 17askk@gmail.com signs in once)
-- ============================================================================
-- 1) Add 17askk@gmail.com to the allowlist (can be run immediately):
-- insert into public.allowlist (email)
-- values ('17askk@gmail.com')
-- on conflict (email) do nothing;
--
-- 2) Promote 17askk@gmail.com to admin after their first sign-in creates their profile:
-- update public.profiles
-- set role = 'admin', status = 'active'
-- where lower(email) = '17askk@gmail.com';
