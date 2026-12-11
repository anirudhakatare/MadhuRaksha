-- MadhuRaksha, Step 3 part 1: profiles + saved risk results with Row Level Security.
-- Safe to run more than once. Paste into Supabase > SQL Editor > New query > Run.

-- 1. Tables ---------------------------------------------------------------
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text,
  created_at timestamptz not null default now()
);

create table if not exists public.risk_results (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  inputs     jsonb not null,
  risk_pct   integer not null check (risk_pct between 0 and 100)
);

create index if not exists risk_results_user_created_idx
  on public.risk_results (user_id, created_at desc);

-- 2. Row Level Security: nobody sees anything unless a policy allows it ----
alter table public.profiles     enable row level security;
alter table public.risk_results enable row level security;

drop policy if exists "profiles: read own"   on public.profiles;
drop policy if exists "profiles: insert own" on public.profiles;
drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: read own"   on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "profiles: insert own" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles: update own" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "results: read own"   on public.risk_results;
drop policy if exists "results: insert own" on public.risk_results;
drop policy if exists "results: delete own" on public.risk_results;
create policy "results: read own"   on public.risk_results for select to authenticated using ((select auth.uid()) = user_id);
create policy "results: insert own" on public.risk_results for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "results: delete own" on public.risk_results for delete to authenticated using ((select auth.uid()) = user_id);

-- 3. Permissions (needed because "grant access to new tables automatically" is off)
grant usage on schema public to authenticated;
grant select, insert, update on public.profiles     to authenticated;
grant select, insert, delete on public.risk_results to authenticated;

-- 4. Create a profile row automatically for every new account ---------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 5. Profiles for accounts that already exist (created before this script) ---
insert into public.profiles (id, full_name)
select id, raw_user_meta_data ->> 'full_name' from auth.users
on conflict (id) do nothing;
