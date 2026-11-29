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

drop policy if exists "Public reads published documents" on public.public_documents;
create policy "Public reads published documents" on public.public_documents for select to anon using (is_published = true);
drop policy if exists "Owner manages documents" on public.public_documents;
create policy "Owner manages documents" on public.public_documents for all to authenticated
using ((select public.is_portfolio_owner()))
with check ((select public.is_portfolio_owner()));
drop policy if exists "Public reads approved testimonials" on public.testimonials;
create policy "Public reads approved testimonials" on public.testimonials for select to anon using (status = 'approved' and publication_consent = true);
drop policy if exists "Owner manages testimonials" on public.testimonials;
create policy "Owner manages testimonials" on public.testimonials for all to authenticated
using ((select public.is_portfolio_owner()))
with check ((select public.is_portfolio_owner()));
drop policy if exists "Public reads profile photo setting" on public.site_settings;
create policy "Public reads profile photo setting" on public.site_settings for select to anon using (key = 'profile_photo');
drop policy if exists "Owner manages site settings" on public.site_settings;
create policy "Owner manages site settings" on public.site_settings for all to authenticated
using ((select public.is_portfolio_owner()))
with check ((select public.is_portfolio_owner()));
