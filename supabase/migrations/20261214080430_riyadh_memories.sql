create table public.riyadh_memories (
 id uuid primary key default gen_random_uuid(), caption text not null default '', 
 tags text[] not null default '{}', taken text not null default '', place text not null default '',
 company text not null default '', position text not null default '',
 published boolean not null default false, created_at timestamptz default now() not null
);
create table public.riyadh_imports (
 id uuid primary key references public.riyadh_memories on delete cascade,
 fingerprint text unique not null, filename text, google_time text, source text, imported_at timestamptz default now()
);
alter table public.riyadh_memories enable row level security;
alter table public.riyadh_imports enable row level security;
revoke all on public.riyadh_memories,public.riyadh_imports from anon, authenticated;
grant select on public.riyadh_memories to anon;
grant select,insert,update,delete on public.riyadh_memories,public.riyadh_imports to authenticated;
create policy "published memories" on public.riyadh_memories for select to anon,authenticated using (published);
create policy "manage memories" on public.riyadh_memories for all to authenticated using ((select public.is_portfolio_owner())) with check ((select public.is_portfolio_owner()));
create policy "manage import records" on public.riyadh_imports for all to authenticated using ((select public.is_portfolio_owner())) with check ((select public.is_portfolio_owner()));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values ('riyadh-memories','riyadh-memories',false,8388608,array['image/webp']);
create policy "manage memory files" on storage.objects for all to authenticated
 using (bucket_id='riyadh-memories' and (select public.is_portfolio_owner()))
 with check (bucket_id='riyadh-memories' and (select public.is_portfolio_owner()));
create policy "read published memories" on storage.objects for select to anon,authenticated
 using (bucket_id='riyadh-memories' and exists(select 1 from public.riyadh_memories m where m.published and name in (m.id::text||'/thumb.webp',m.id::text||'/photo.webp')));