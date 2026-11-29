-- EdcarSky Portfolio v3 Supabase schema
-- Run in Supabase SQL Editor. Create a Supabase project first.
-- Never expose the service_role key in frontend code.

create extension if not exists pgcrypto;

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  full_name text not null check (char_length(full_name) <= 120),
  company text check (char_length(company) <= 160),
  affiliation text check (char_length(affiliation) <= 120),
  email text not null check (char_length(email) <= 254),
  phone text check (char_length(phone) <= 40),
  inquiry_type text not null,
  message text not null check (char_length(message) <= 3000),
  consent boolean not null default false,
  status text not null default 'new' check (status in ('new','reviewed','replied','archived'))
);

create table if not exists public.public_documents (
  id uuid primary key default gen_random_uuid(),
  document_type text not null check (document_type in ('cv','cover_letter')),
  display_name text not null,
  storage_path text not null,
  public_url text not null,
  is_published boolean not null default false,
  updated_at timestamptz not null default now()
);

create unique index if not exists public_documents_one_published_per_type on public.public_documents(document_type) where is_published = true;

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid references public.inquiries(id) on delete set null,
  created_at timestamptz not null default now(),
  display_name text not null,
  affiliation text,
  company text,
  message text not null check (char_length(message) <= 1500),
  status text not null default 'pending' check (status in ('pending','approved','hidden')),
  publication_consent boolean not null default false
);

alter table public.inquiries enable row level security;
alter table public.public_documents enable row level security;
create index if not exists testimonials_inquiry_id_idx on public.testimonials(inquiry_id);
create index if not exists cv_profiles_original_document_id_idx on public.cv_profiles(original_document_id);
create index if not exists cv_versions_profile_id_idx on public.cv_versions(profile_id);

alter table public.testimonials enable row level security;

-- Server-enforced owner role. The claim must be set in Auth app_metadata by an administrator.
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

-- Visitors may submit only consented inquiries. The owner alone may read/manage them.
create policy "Visitors submit inquiries" on public.inquiries
for insert to anon, authenticated
with check (consent = true);
create policy "Portfolio owner reads inquiries" on public.inquiries
for select to authenticated using ((select public.is_portfolio_owner()));
create policy "Portfolio owner updates inquiries" on public.inquiries
for update to authenticated using ((select public.is_portfolio_owner())) with check ((select public.is_portfolio_owner()));
create policy "Portfolio owner deletes inquiries" on public.inquiries
for delete to authenticated using ((select public.is_portfolio_owner()));

-- Document metadata is available only to authenticated visitors for published records.
-- Anonymous users cannot enumerate CV metadata or storage paths.
create policy "Published visitors and owner read documents" on public.public_documents
for select to authenticated using ((select public.is_portfolio_owner()) or (is_published = true and (select public.has_supported_social_provider())));
create policy "Portfolio owner inserts documents" on public.public_documents
for insert to authenticated with check ((select public.is_portfolio_owner()));
create policy "Portfolio owner updates documents" on public.public_documents
for update to authenticated using ((select public.is_portfolio_owner())) with check ((select public.is_portfolio_owner()));
create policy "Portfolio owner deletes documents" on public.public_documents
for delete to authenticated using ((select public.is_portfolio_owner()));

-- Public can read approved testimonials only. Owner manages all moderation.
create policy "Public reads approved testimonials" on public.testimonials
for select to anon using (status = 'approved' and publication_consent = true);
create policy "Owner manages testimonials" on public.testimonials
for all to authenticated using ((select public.is_portfolio_owner())) with check ((select public.is_portfolio_owner()));

-- Private portfolio document bucket. Visitors require authentication and may read
-- only published records. The owner role is checked through app_metadata.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio-documents','portfolio-documents',false,15728640,array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 15728640, allowed_mime_types = array['application/pdf'];

create policy "Admin uploads portfolio PDFs" on storage.objects
for insert to authenticated with check (bucket_id = 'portfolio-documents');
create policy "Admin updates portfolio PDFs" on storage.objects
for update to authenticated using (bucket_id = 'portfolio-documents') with check (bucket_id = 'portfolio-documents');
create policy "Admin deletes portfolio PDFs" on storage.objects
for delete to authenticated using (bucket_id = 'portfolio-documents');

create policy "Authenticated visitors read published portfolio documents" on storage.objects
for select to authenticated
using (
  bucket_id = 'portfolio-documents'
  and exists (
    select 1 from public.public_documents d
    where d.storage_path = objects.name and d.is_published = true
  )
);
create policy "Owner reads all portfolio documents" on storage.objects
for select to authenticated
using (bucket_id = 'portfolio-documents' and (select public.is_portfolio_owner()));

-- Set app_metadata.role = "portfolio_owner" for the owner's Auth user through
-- the Supabase Auth Admin API. Do not use user_metadata for authorization.


-- Public profile photo setting, managed by the authenticated owner.
create table if not exists public.site_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
create policy "Public reads profile photo setting" on public.site_settings
for select to anon using (key = 'profile_photo');
create policy "Owner manages site settings" on public.site_settings
for all to authenticated using ((select public.is_portfolio_owner())) with check ((select public.is_portfolio_owner()));

-- Public image bucket for the owner-managed profile photo.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio-assets','portfolio-assets',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
create policy "Admin uploads portfolio images" on storage.objects
for insert to authenticated with check (bucket_id='portfolio-assets');
create policy "Admin updates portfolio images" on storage.objects
for update to authenticated using (bucket_id='portfolio-assets') with check (bucket_id='portfolio-assets');
create policy "Admin deletes portfolio images" on storage.objects
for delete to authenticated using (bucket_id='portfolio-assets');

-- Restrict owner-only records and storage to the portfolio owner.
-- Keep public reads limited to published documents and consented approved testimonials.
create policy "Portfolio owner only inquiries select"
on public.inquiries as restrictive for select to authenticated
using ((select public.is_portfolio_owner()));

create policy "Portfolio owner only inquiries update"
on public.inquiries as restrictive for update to authenticated
using ((select public.is_portfolio_owner()))
with check ((select public.is_portfolio_owner()));

create policy "Portfolio owner only inquiries delete"
on public.inquiries as restrictive for delete to authenticated
using ((select public.is_portfolio_owner()));

create policy "Portfolio owner only documents select"
on public.public_documents as restrictive for select to authenticated
using ((select public.is_portfolio_owner()) or (is_published = true and (select public.has_supported_social_provider())));

create policy "Portfolio owner only documents insert"
on public.public_documents as restrictive for insert to authenticated
with check ((select public.is_portfolio_owner()));

create policy "Portfolio owner only documents update"
on public.public_documents as restrictive for update to authenticated
using ((select public.is_portfolio_owner()))
with check ((select public.is_portfolio_owner()));

create policy "Portfolio owner only documents delete"
on public.public_documents as restrictive for delete to authenticated
using ((select public.is_portfolio_owner()));

create policy "Portfolio owner only testimonials select"
on public.testimonials as restrictive for select to authenticated
using ((status = 'approved' and publication_consent = true) or (select public.is_portfolio_owner()));

create policy "Portfolio owner only testimonials insert"
on public.testimonials as restrictive for insert to authenticated
with check ((select public.is_portfolio_owner()));

create policy "Portfolio owner only testimonials update"
on public.testimonials as restrictive for update to authenticated
using ((select public.is_portfolio_owner()))
with check ((select public.is_portfolio_owner()));

create policy "Portfolio owner only testimonials delete"
on public.testimonials as restrictive for delete to authenticated
using ((select public.is_portfolio_owner()));

create policy "Portfolio owner only site settings select"
on public.site_settings as restrictive for select to authenticated
using (key = 'profile_photo' or (select public.is_portfolio_owner()));

create policy "Portfolio owner only site settings insert"
on public.site_settings as restrictive for insert to authenticated
with check ((select public.is_portfolio_owner()));

create policy "Portfolio owner only site settings update"
on public.site_settings as restrictive for update to authenticated
using ((select public.is_portfolio_owner()))
with check ((select public.is_portfolio_owner()));

create policy "Portfolio owner only site settings delete"
on public.site_settings as restrictive for delete to authenticated
using ((select public.is_portfolio_owner()));

drop policy if exists "Portfolio owner only portfolio storage" on storage.objects;
create policy "Portfolio owner only portfolio storage insert" on storage.objects as restrictive
for insert to authenticated
with check (bucket_id not in ('portfolio-documents','portfolio-assets') or (select public.is_portfolio_owner()));
create policy "Portfolio owner only portfolio storage update" on storage.objects as restrictive
for update to authenticated
using (bucket_id not in ('portfolio-documents','portfolio-assets') or (select public.is_portfolio_owner()))
with check (bucket_id not in ('portfolio-documents','portfolio-assets') or (select public.is_portfolio_owner()));
create policy "Portfolio owner only portfolio storage delete" on storage.objects as restrictive
for delete to authenticated
using (bucket_id not in ('portfolio-documents','portfolio-assets') or (select public.is_portfolio_owner()));