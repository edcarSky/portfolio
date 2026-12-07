-- Private recommendation intake; only published, owner-approved text is copied into public.testimonials.
create table if not exists public.recommendation_submissions (
  id uuid primary key default gen_random_uuid(),
  submitted_at timestamptz not null default now(),
  submitter_user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 2 and 120),
  category text not null check (category in ('personal','professional','portfolio')),
  message text not null check (char_length(btrim(message)) between 20 and 1500),
  provider text not null check (provider in ('google','facebook','linkedin_oidc','twitter')),
  device_summary text check (device_summary is null or char_length(device_summary) <= 180),
  publication_consent boolean not null check (publication_consent = true),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reviewed_at timestamptz,
  published_testimonial_id uuid references public.testimonials(id)
);
create index if not exists recommendation_submissions_status_time_idx
  on public.recommendation_submissions (status, submitted_at desc);
create index if not exists recommendation_submissions_author_time_idx
  on public.recommendation_submissions (submitter_user_id, submitted_at desc);
alter table public.recommendation_submissions enable row level security;
revoke all on public.recommendation_submissions from public, anon, authenticated;
grant usage on schema public to authenticated;
grant select on public.recommendation_submissions to authenticated;
grant insert (submitter_user_id, display_name, category, message, provider, device_summary, publication_consent)
  on public.recommendation_submissions to authenticated;
drop policy if exists "Submit social authenticated recommendation" on public.recommendation_submissions;
create policy "Submit social authenticated recommendation" on public.recommendation_submissions
  for insert to authenticated
  with check (
    submitter_user_id = (select auth.uid())
    and provider = (select auth.jwt() -> 'app_metadata' ->> 'provider')
    and provider in ('google','facebook','linkedin_oidc','twitter')
    and publication_consent = true
    and status = 'pending'
  );
drop policy if exists "Read own recommendation or owner moderation queue" on public.recommendation_submissions;
create policy "Read own recommendation or owner moderation queue" on public.recommendation_submissions
  for select to authenticated using (
    submitter_user_id = (select auth.uid()) or (select public.is_portfolio_owner())
  );
create or replace function public.moderate_portfolio_recommendation(p_id uuid, p_approve boolean)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  item public.recommendation_submissions%rowtype;
  published_id uuid;
begin
  if auth.uid() is null or not public.is_portfolio_owner() then
    raise exception 'Not authorized to moderate recommendations' using errcode = '42501';
  end if;
  select * into item from public.recommendation_submissions
    where id = p_id and status = 'pending' for update;
  if not found then
    raise exception 'Recommendation not found or already reviewed' using errcode = 'P0002';
  end if;
  if p_approve then
    if not item.publication_consent then
      raise exception 'Publication consent required' using errcode='23514';
    end if;
    insert into public.testimonials
      (display_name, affiliation, message, status, publication_consent)
    values (
      item.display_name,
      case item.category
        when 'personal' then 'Personal recommendation'
        when 'professional' then 'Professional work recommendation'
        else 'Portfolio feedback'
      end,
      item.message,
      'approved',
      true
    ) returning id into published_id;
  end if;
  update public.recommendation_submissions
    set status = case when p_approve then 'approved' else 'rejected' end,
        reviewed_at = now(),
        published_testimonial_id = published_id
    where id = p_id;
  return published_id;
end;
$$;
revoke all on function public.moderate_portfolio_recommendation(uuid, boolean) from public, anon;
grant execute on function public.moderate_portfolio_recommendation(uuid, boolean) to authenticated;
