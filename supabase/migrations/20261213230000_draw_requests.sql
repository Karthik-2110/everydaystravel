begin;
alter table public.draw_invitations add constraint draw_2026_cutoff check (closes_at <= timestamptz '2027-01-01 00:00:00+00');
create table public.draw_code_requests (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 email text not null,
 full_name text not null,
 organisation text,
 source text not null,
 reference text,
 status text not null default 'pending' check(status in ('pending','approved','declined')),
 invitation_id uuid references public.draw_invitations(id),
 decided_at timestamptz,
 notified_at timestamptz,
 check ((status = 'approved') = (invitation_id is not null))
);
alter table public.draw_code_requests enable row level security;
revoke all on public.draw_code_requests from public,anon,authenticated;
create unique index draw_pending_email on public.draw_code_requests(email) where status='pending';
create function public.draw_request(secret text, op text, payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 r public.draw_code_requests%rowtype;
 i public.draw_invitations%rowtype;
 addr text := lower(trim(payload->>'email'));
begin
 if encode(sha256(convert_to(secret,'UTF8')),'hex') is distinct from '2ee441bcb13bbbe8b59a763eedceacc1689d898763ba88eb2c7575d52254ef48' then raise exception 'unauthorized'; end if;
 if op='submit' then
  perform pg_advisory_xact_lock(hashtext(addr));
  select * into r from public.draw_code_requests where email=addr and status='pending';
  if not found then
   if exists(select from public.draw_code_requests where email=addr and created_at>now()-interval '1 hour') then return '{"error":"recent"}'; end if;
   insert into public.draw_code_requests(email,full_name,organisation,source,reference)
   values(addr,payload->>'name',payload->>'organisation',payload->>'source',payload->>'reference') returning * into r;
  elsif r.created_at < now()-interval '23 hours' then return '{"error":"pending"}';
  end if;
 else
  select * into r from public.draw_code_requests where id=(payload->>'id')::uuid for update;
  if not found then return '{"error":"unknown"}'; end if;
  if op='notify' and r.status<>'pending' then
   update public.draw_code_requests set notified_at=now() where id=r.id;
   return '{"ok":true}';
  elsif op in ('approved','declined') then
   if r.notified_at is not null or (r.status<>'pending' and r.status<>op) then return '{"error":"decided"}'; end if;
   if op='approved' then
    select * into i from public.draw_invitations where token_hash=encode(sha256(convert_to(payload->>'code','UTF8')),'hex')
     and closes_at>now() and spend_2026_pence>=100000 and allowance=spend_2026_pence/100000;
    if not found or (r.invitation_id is not null and r.invitation_id<>i.id) then return '{"error":"ineligible"}'; end if;
   end if;
   update public.draw_code_requests set status=op,invitation_id=i.id,decided_at=coalesce(decided_at,now()) where id=r.id returning * into r;
  elsif op<>'view' then raise exception 'invalid operation';
  end if;
 end if;
 return to_jsonb(r)-'invitation_id';
end $$;
revoke all on function public.draw_request(text,text,jsonb) from public,authenticated;
grant execute on function public.draw_request(text,text,jsonb) to anon;
commit;
