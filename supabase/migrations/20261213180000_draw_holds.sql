begin;
alter table public.draw_invitations add column client_name text, add column hold_until timestamptz;
alter table public.draw_seats add column held_by uuid references public.draw_invitations, add check (held_by is null or reserved_by is null);
create table public.draw_signal (id int primary key, changed_at timestamptz);
insert into public.draw_signal values (1,now());
alter table public.draw_signal enable row level security;
revoke all on public.draw_signal from public,anon,authenticated;
grant select on public.draw_signal to anon;
create policy observe on public.draw_signal for select to anon using (true);
alter publication supabase_realtime add table public.draw_signal;
revoke execute on function public.draw_entry(text,integer[]) from service_role;
create function public.draw_play(secret text, code text, picks int[], finish boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 i public.draw_invitations%rowtype;
 t timestamptz;
 problem text;
 owned int[];
begin
 if encode(sha256(convert_to(secret,'UTF8')),'hex') is distinct from '2ee441bcb13bbbe8b59a763eedceacc1689d898763ba88eb2c7575d52254ef48' then raise exception 'unauthorized'; end if;
 perform pg_advisory_xact_lock(12500501);
 t:=clock_timestamp();
 select * into i from public.draw_invitations where token_hash=encode(sha256(convert_to(code,'UTF8')),'hex');
 if not found then return '{"error":"invalid"}'; end if;
 update public.draw_seats set held_by=null where held_by in (select id from public.draw_invitations where hold_until<=t);
 if found then update public.draw_signal set changed_at=t; end if;
 select array_agg(seat_id order by seat_id) into owned from public.draw_seats where held_by=i.id;
 if not exists(select from public.draw_seats where reserved_by=i.id) then
  if i.closes_at<=t then return '{"error":"closed"}'; end if;
  if picks is not null then
   if cardinality(picks)>i.allowance or (select count(*) from public.draw_seats where seat_id=any(picks) and reserved_by is null and (held_by is null or held_by=i.id))<>cardinality(picks) then problem:='conflict';
   elsif finish then
    if cardinality(picks)<>i.allowance or owned is distinct from picks then problem:='expired';
    else
     update public.draw_seats set held_by=null,reserved_by=i.id,confirmed_at=t where held_by=i.id;
     i.hold_until:=null;
    end if;
   else
    if cardinality(picks)=0 then i.hold_until:=null;
    elsif owned is null then i.hold_until:=least(i.closes_at,t+interval '10 minutes'); end if;
    update public.draw_seats set held_by=null where held_by=i.id;
    update public.draw_seats set held_by=i.id where seat_id=any(picks);
   end if;
   if problem is null then
    update public.draw_invitations set hold_until=i.hold_until where id=i.id;
    update public.draw_signal set changed_at=t;
   end if;
  end if;
 end if;
 return (select jsonb_build_object('name',i.client_name,'allowance',i.allowance,'problem',problem,
 'remaining',greatest(0,ceil(extract(epoch from i.hold_until-t))),
 'held',coalesce(array_agg(seat_id order by seat_id) filter(where held_by=i.id),'{}'),
 'mine',coalesce(array_agg(seat_id order by seat_id) filter(where reserved_by=i.id),'{}'),
 'taken',coalesce(array_agg(seat_id) filter(where coalesce(reserved_by,held_by)<>i.id),'{}')) from public.draw_seats);
end;
$$;
revoke all on function public.draw_play(text,text,int[],boolean) from public,authenticated;
grant execute on function public.draw_play(text,text,int[],boolean) to anon;
commit;
