-- MadhuRaksha, Step 6a: search inside your own reports.
-- Run after documents.sql and step4.sql. Safe to run more than once.

create table if not exists public.document_chunks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  document_id uuid not null references public.documents (id) on delete cascade,
  chunk_index integer not null,
  content     text not null,
  tsv         tsvector generated always as (to_tsvector('english', content)) stored,
  created_at  timestamptz not null default now(),
  unique (document_id, chunk_index)
);

create index if not exists document_chunks_tsv_idx on public.document_chunks using gin (tsv);
create index if not exists document_chunks_user_idx on public.document_chunks (user_id);

alter table public.document_chunks enable row level security;

drop policy if exists "chunks: read own"   on public.document_chunks;
drop policy if exists "chunks: insert own" on public.document_chunks;
drop policy if exists "chunks: delete own" on public.document_chunks;

create policy "chunks: read own" on public.document_chunks for select to authenticated
  using ((select auth.uid()) = user_id);

-- A passage can only be added to a document the same user owns.
create policy "chunks: insert own" on public.document_chunks for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.documents d where d.id = document_id and d.user_id = (select auth.uid()))
  );

create policy "chunks: delete own" on public.document_chunks for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, delete on public.document_chunks to authenticated;

-- Search. SECURITY INVOKER means the caller's own row rules apply, so nobody can search anyone else's text.
create or replace function public.search_my_chunks(q text, max_results integer default 8)
returns table (chunk_id uuid, document_id uuid, file_name text, chunk_index integer, content text, rank real)
language sql
stable
security invoker
set search_path = ''
as $$
  select c.id, c.document_id, d.file_name, c.chunk_index, c.content,
         ts_rank_cd(c.tsv, websearch_to_tsquery('english', q))
  from public.document_chunks c
  join public.documents d on d.id = c.document_id
  where c.tsv @@ websearch_to_tsquery('english', q)
  order by 6 desc, d.created_at desc
  limit least(greatest(max_results, 1), 20);
$$;

revoke execute on function public.search_my_chunks(text, integer) from public, anon;
grant  execute on function public.search_my_chunks(text, integer) to authenticated;
