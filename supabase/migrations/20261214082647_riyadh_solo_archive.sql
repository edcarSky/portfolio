alter table public.riyadh_memories
  add column solo_reviewed boolean not null default false,
  add column archive_copy boolean not null default false,
  add constraint riyadh_public_solo_only check (not published or solo_reviewed);
create table public.riyadh_archive (
 id uuid primary key references public.riyadh_memories(id) on delete cascade,
 webp text not null check(length(webp) between 1 and 150000)
);
alter table public.riyadh_archive enable row level security;
revoke all on public.riyadh_archive from public, anon, authenticated;
grant select on public.riyadh_archive to anon,authenticated;
create policy "Read released archive photos or owner previews" on public.riyadh_archive for select to anon, authenticated using (
 exists(select 1 from public.riyadh_memories m where m.id=riyadh_archive.id and m.archive_copy)
);