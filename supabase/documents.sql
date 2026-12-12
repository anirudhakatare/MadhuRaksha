-- MadhuRaksha, Step 3 part 2: private document uploads.
-- Safe to run more than once. Paste into Supabase > SQL Editor > New query > Run.

-- 1. A private storage bucket (10 MB limit, PDF and images only) ------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('reports', 'reports', false, 10485760,
        array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 2. Storage rules: files live in a folder named after the user's id --------
--    Example path: 3f2a.../9b1c....pdf  -> only user 3f2a... can touch it.
drop policy if exists "reports: read own"   on storage.objects;
drop policy if exists "reports: upload own" on storage.objects;
drop policy if exists "reports: delete own" on storage.objects;

create policy "reports: read own" on storage.objects for select to authenticated
  using (bucket_id = 'reports' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "reports: upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'reports' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "reports: delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'reports' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 3. A table that lists each user's documents --------------------------------
create table if not exists public.documents (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  file_name    text not null,
  storage_path text not null unique,
  mime_type    text,
  size_bytes   bigint,
  status       text not null default 'uploaded',   -- later: 'processing', 'done'
  extracted    jsonb,                              -- later: values read from the report
  created_at   timestamptz not null default now()
);
create index if not exists documents_user_created_idx on public.documents (user_id, created_at desc);

alter table public.documents enable row level security;

drop policy if exists "documents: read own"   on public.documents;
drop policy if exists "documents: insert own" on public.documents;
drop policy if exists "documents: delete own" on public.documents;
create policy "documents: read own"   on public.documents for select to authenticated using ((select auth.uid()) = user_id);
create policy "documents: insert own" on public.documents for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "documents: delete own" on public.documents for delete to authenticated using ((select auth.uid()) = user_id);

grant select, insert, delete on public.documents to authenticated;
