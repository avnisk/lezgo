-- 2027 Personal & Friends Tracker — Auto-create pending/active profiles on email confirmation
-- Run this in Supabase Dashboard -> SQL Editor after 0001_initial_schema.sql.

create or replace function public.handle_confirmed_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  normalized_email text;
  display_name text;
  initial_status text;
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

  if exists (
    select 1
    from public.allowlist
    where lower(email) = normalized_email
  ) then
    initial_status := 'active';
  else
    initial_status := 'pending';
  end if;

  insert into public.profiles (id, email, name, role, status, created_at, last_active_at)
  values (
    new.id,
    normalized_email,
    display_name,
    'member',
    initial_status,
    now(),
    now()
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_confirmed_insert on auth.users;
create trigger on_auth_user_confirmed_insert
after insert on auth.users
for each row
when (new.email_confirmed_at is not null)
execute function public.handle_confirmed_user();

drop trigger if exists on_auth_user_confirmed_update on auth.users;
create trigger on_auth_user_confirmed_update
after update of email_confirmed_at on auth.users
for each row
when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
execute function public.handle_confirmed_user();

-- Backfill any already-confirmed auth.users missing from public.profiles
insert into public.profiles (id, email, name, role, status, created_at, last_active_at)
select
  u.id,
  lower(trim(u.email)),
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(u.raw_user_meta_data ->> 'name'), ''),
    split_part(lower(trim(u.email)), '@', 1)
  ),
  'member',
  case
    when exists (
      select 1 from public.allowlist a where lower(a.email) = lower(trim(u.email))
    ) then 'active'
    else 'pending'
  end,
  coalesce(u.email_confirmed_at, u.created_at, now()),
  now()
from auth.users u
where u.email_confirmed_at is not null
  and u.email is not null
  and not exists (
    select 1 from public.profiles p where p.id = u.id
  )
on conflict (id) do nothing;
