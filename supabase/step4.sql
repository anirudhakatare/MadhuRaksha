-- MadhuRaksha, Step 4a: let a user mark their own document as read and store what was found.
-- Safe to run more than once. Run after documents.sql.
grant update on public.documents to authenticated;

drop policy if exists "documents: update own" on public.documents;
create policy "documents: update own" on public.documents for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
