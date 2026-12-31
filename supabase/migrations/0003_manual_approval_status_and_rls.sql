-- 2027 Personal & Friends Tracker — Manual Approval Status ('pending' / 'approved' / 'rejected') & RLS
-- Run this in Supabase Dashboard -> SQL Editor after 0001 and 0002.

-- 1. Migrate existing status values to 'pending' / 'approved' / 'rejected'
alter table public.profiles drop constraint if exists profiles_status_check;

update public.profiles
set status = case
  when status = 'active' then 'approved'
  when status = 'blocked' then 'rejected'
  else status
end
where status in ('active', 'blocked');

alter table public.profiles
  add constraint profiles_status_check
  check (status in ('pending', 'approved', 'rejected'));

-- 2. Ensure ALL new confirmed users default to status = 'pending' (manual admin approval required)
create or replace function public.handle_confirmed_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  normalized_email text;
  display_name text;
begin
  normalized_email := lower(trim(coalesce(new.email, '')));
  if normalized_email = '' then
    return new;
  end if;

  display_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(normalized_email, '@', 1)
  );

  insert into public.profiles (id, email, name, role, status, created_at, last_active_at)
  values (
    new.id,
    normalized_email,
    display_name,
    'member',
    'pending',
    now(),
    now()
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

-- 3. Helper function checking whether the current user is approved (or admin)
create or replace function public.is_approved()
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
      and (status = 'approved' or role = 'admin')
  );
$$;

-- 4. Enforce approved-only access in RLS on all tracker tables
drop policy if exists "habits_owner_all" on public.habits;
create policy "habits_owner_all"
on public.habits for all
to authenticated
using (auth.uid() = user_id and public.is_approved())
with check (auth.uid() = user_id and public.is_approved());

drop policy if exists "daily_logs_owner_all" on public.daily_logs;
create policy "daily_logs_owner_all"
on public.daily_logs for all
to authenticated
using (auth.uid() = user_id and public.is_approved())
with check (auth.uid() = user_id and public.is_approved());

drop policy if exists "goals_owner_all" on public.goals;
create policy "goals_owner_all"
on public.goals for all
to authenticated
using (auth.uid() = user_id and public.is_approved())
with check (auth.uid() = user_id and public.is_approved());

drop policy if exists "achievements_owner_all" on public.achievements;
create policy "achievements_owner_all"
on public.achievements for all
to authenticated
using (auth.uid() = user_id and public.is_approved())
with check (auth.uid() = user_id and public.is_approved());

-- Also ensure admin promotion snippet uses 'approved':
-- update public.profiles set role = 'admin', status = 'approved' where lower(email) = '17askk@gmail.com';
