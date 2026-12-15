-- Only the existing server-assigned portfolio owner role can change public content.
create table public.portfolio_edits (
 page text not null check(length(page) between 1 and 80),
 target text not null check(length(target) between 1 and 300),
 value text not null check(length(value) between 1 and 12000),
 primary key(page,target)
);
alter table public.portfolio_edits enable row level security;
revoke all on public.portfolio_edits from public,anon,authenticated;
grant select on public.portfolio_edits to anon,authenticated;
grant insert,update,delete on public.portfolio_edits to authenticated;
create policy "Read published page edits" on public.portfolio_edits for select to anon,authenticated using(true);
create policy "Owner edits portfolio" on public.portfolio_edits for all to authenticated
 using((select public.is_portfolio_owner())) with check((select public.is_portfolio_owner()));

-- Private bytes have no public URL. The authenticated RPC commits the message and files together.
create table public.portfolio_files (
 id uuid primary key default gen_random_uuid(),
 inquiry uuid not null references public.inquiries(id) on delete cascade,
 sender uuid not null,
 channel text not null check(channel in ('chat','inquiry')),
 filename text not null check(length(filename) between 1 and 140),
 mime text not null, payload bytea not null,
 submitted timestamptz not null default now()
);
create index portfolio_files_inquiry on public.portfolio_files(inquiry);
create index portfolio_files_rate on public.portfolio_files(sender,submitted);
alter table public.portfolio_files enable row level security;
revoke all on public.portfolio_files from public,anon,authenticated;
grant select(id,inquiry,channel,filename,mime,submitted) on public.portfolio_files to authenticated;
create policy "Private file metadata for owner" on public.portfolio_files for select to authenticated using((select public.is_portfolio_owner()));

create function public.read_portfolio_file(file_id uuid) returns text language sql stable security definer set search_path='' as $$
 select encode(payload,'base64') from public.portfolio_files where id=file_id and public.is_portfolio_owner()
$$;
create function public.send_portfolio_files(details jsonb,files jsonb,origin text,request_id uuid)
 returns uuid language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid(); verified text; entry jsonb; raw bytea; total integer:=0; typ text;
begin
 select email into verified from auth.users where id=actor and email_confirmed_at is not null and not coalesce(is_anonymous,false);
 if verified is null or actor is null then raise exception 'Verified email required'; end if;
 if origin is null or origin not in ('chat','inquiry') or request_id is null or
 (details->>'consent') is distinct from 'true' or coalesce(length(trim(details->>'message')),0) not between 1 and 3000 or
 coalesce(jsonb_array_length(files),0) not between 1 and 3 then raise exception 'Invalid submission'; end if;
 perform pg_advisory_xact_lock(hashtext(actor::text));
 if exists(select 1 from public.portfolio_files where sender=actor and inquiry=request_id) then return request_id; end if;
 if (select count(*) from public.portfolio_files where sender=actor and submitted>now()-interval '24 hours')+jsonb_array_length(files)>30 and not public.is_portfolio_owner() then raise exception 'Daily file allowance reached';end if;
 insert into public.inquiries(id,full_name,email,company,affiliation,phone,inquiry_type,message,consent)
 values(request_id,coalesce(nullif(trim(details->>'full_name'),''),'Verified visitor'),verified,details->>'company',details->>'affiliation',details->>'phone',
 case when origin='chat' then 'AI chat attachment' else details->>'inquiry_type' end,trim(details->>'message'),true);
 for entry in select * from jsonb_array_elements(files) loop
  raw:=decode(entry->>'data','base64'); total:=total+octet_length(raw); typ:=entry->>'type';
  if raw is null or total>5242880 or not coalesce(case typ
    when 'image/jpeg' then substring(raw from 1 for 3)=decode('ffd8ff','hex')
    when 'image/png' then substring(raw from 1 for 8)=decode('89504e470d0a1a0a','hex')
    when 'image/webp' then substring(raw from 1 for 4)=convert_to('RIFF','UTF8') and substring(raw from 9 for 4)=convert_to('WEBP','UTF8')
    when 'application/pdf' then substring(raw from 1 for 5)=convert_to('%PDF-','UTF8') else false end,false)
    then raise exception 'Invalid file or size';end if;
  insert into public.portfolio_files(inquiry,sender,channel,filename,mime,payload)
    values(request_id,actor,origin,left(regexp_replace(entry->>'name','[^[:alnum:]_. -]','_','g'),140),typ,raw);
 end loop;
 return request_id;
end $$;
revoke all on function public.send_portfolio_files(jsonb,jsonb,text,uuid),public.read_portfolio_file(uuid) from public,anon;
grant execute on function public.send_portfolio_files(jsonb,jsonb,text,uuid),public.read_portfolio_file(uuid) to authenticated;
