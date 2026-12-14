begin;
select pg_advisory_xact_lock(12500501);
-- Raise open_seats in steps of 50 to release more coaches without redeploying.
alter table public.draw_signal add column open_seats integer not null default 500
 check(open_seats between 50 and 700 and open_seats%50=0);
do $$
declare
 f text:=pg_get_functiondef('public.draw_play(text,text,integer[],boolean)'::regprocedure);
begin
 if exists(select from public.draw_seats s join public.draw_invitations i on i.id=s.held_by
   where seat_id>500 and i.hold_until>now()) then raise exception 'Active hold above 500'; end if;
 f:=replace(f,'if cardinality(picks)>i.allowance','if exists(select from unnest(picks) n where n>released) or cardinality(picks)>i.allowance');
 f:=replace(f,'problem text;', 'problem text; released integer;');
 f:=replace(f,'t:=clock_timestamp();','t:=clock_timestamp(); select open_seats into strict released from public.draw_signal where id=1;');
 f:=replace(f,'''name'',i.client_name','''openSeats'',released,''name'',i.client_name');
 f:=replace(f,'filter(where coalesce(reserved_by,held_by)<>i.id)','filter(where seat_id>released or coalesce(reserved_by,held_by)<>i.id)');
 if f not like '%n>released%' or f not like '%openSeats%' or f not like '%seat_id>released%' or f not like '%into strict released%' then raise exception 'Unexpected draw_play'; end if;
 execute f;
end $$;
update public.draw_signal set changed_at=now() where id=1;
commit;
