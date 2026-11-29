-- HISTORICAL RUNBOOK. Superseded on 29 November 2026.
-- Do not rerun this file. Its earlier policy layout was replaced by
-- supabase/migrations/20261129093000_consolidate_rls_policy_access.sql.
-- Keep this file only as a record of the earlier hardening operation.

-- Owner access is controlled by a server-managed Auth app_metadata claim.
create or replace function public.is_portfolio_owner()
returns boolean
language sql
stable
set search_path = ''
as $function$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'portfolio_owner', false);
$function$;
revoke all on function public.is_portfolio_owner() from public;
grant execute on function public.is_portfolio_owner() to authenticated;

-- Applied to Supabase project cslsyziwxpnmgbatebda on 2026-11-23.
-- Remove legacy permissive policies that allowed any authenticated user to access admin records/storage.
drop policy if exists "Owner reads inquiries" on public.inquiries;
drop policy if exists "Owner updates inquiries" on public.inquiries;
drop policy if exists "Owner deletes inquiries" on public.inquiries;
drop policy if exists "Admin uploads portfolio PDFs" on storage.objects;
drop policy if exists "Admin updates portfolio PDFs" on storage.objects;
drop policy if exists "Admin deletes portfolio PDFs" on storage.objects;
drop policy if exists "Admin uploads portfolio images" on storage.objects;
drop policy if exists "Admin updates portfolio images" on storage.objects;
drop policy if exists "Admin deletes portfolio images" on storage.objects;

-- Restore explicit owner-only permissive policies. Existing restrictive policies remain as defense in depth.
drop policy if exists "Portfolio owner manages inquiries" on public.inquiries;
create policy "Portfolio owner manages inquiries" on public.inquiries
for all to authenticated
using ((select public.is_portfolio_owner()))
with check ((select public.is_portfolio_owner()));

drop policy if exists "Portfolio owner manages portfolio storage" on storage.objects;
create policy "Portfolio owner manages portfolio storage" on storage.objects
for all to authenticated
using (
  bucket_id in ('portfolio-documents', 'portfolio-assets')
  and (select public.is_portfolio_owner())
)
with check (
  bucket_id in ('portfolio-documents', 'portfolio-assets')
  and (select public.is_portfolio_owner())
);
