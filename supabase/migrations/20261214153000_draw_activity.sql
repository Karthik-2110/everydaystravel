begin;
alter table public.draw_seats drop constraint draw_seats_seat_id_check,
 add constraint draw_seats_seat_id_check check(seat_id between 1 and 700);
insert into public.draw_seats(seat_id) select generate_series(501,700);
alter table public.draw_invitations add column client_ref text unique,
 add column activity_key uuid unique not null default gen_random_uuid();
create table public.draw_test_archive (
 invitation_id uuid primary key, reservations jsonb not null, archived_at timestamptz default now()
);
create table public.draw_events (
 id bigint generated always as identity primary key,
 invitation_id uuid not null references public.draw_invitations(id),
 occurred_at timestamptz not null default clock_timestamp(),
 action text not null check(action in ('enter','coach','previous','next','select','remove','limit','random','reset','confirm','conflict','expired','terms','review','share','whatsapp','copy','instagram','facebook','x','sms')),
 target integer check(target between 1 and 700)
);
create index draw_events_by_client on public.draw_events(invitation_id,occurred_at);
alter table public.draw_events enable row level security;
alter table public.draw_test_archive enable row level security;
revoke all on public.draw_events,public.draw_test_archive from public,anon,authenticated;

-- Keep the existing RPC compatible with the previous build.
create function public.draw_session(secret text,code text,picks int[],finish boolean,refresh boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 result jsonb;
 i public.draw_invitations%rowtype;
begin
 result:=public.draw_play(secret,code,picks,finish);
 if result ? 'error' then return result; end if;
 select * into strict i from public.draw_invitations where token_hash=encode(sha256(convert_to(code,'UTF8')),'hex');
 if i.client_ref is null then return result; end if;
 if not refresh and picks is null then
   insert into public.draw_events(invitation_id,action) values(i.id,'enter');
 end if;
 if result->>'problem' in ('conflict','expired') then
   insert into public.draw_events(invitation_id,action) values(i.id,result->>'problem');
 end if;
 return result || jsonb_build_object('activity',i.activity_key);
end $$;
create function public.draw_click(secret text,activity uuid,event_name text,item integer)
returns void language plpgsql security definer set search_path='' as $$
declare who uuid;
begin
 if encode(sha256(convert_to(secret,'UTF8')),'hex') is distinct from '2ee441bcb13bbbe8b59a763eedceacc1689d898763ba88eb2c7575d52254ef48'
 or event_name in ('enter','conflict','expired') then raise exception 'unauthorized'; end if;
 select id into who from public.draw_invitations where activity_key=activity and client_ref is not null and closes_at>now();
 if who is null then return; end if;
 if (select count(*) from public.draw_events where invitation_id=who and occurred_at>now()-interval '1 minute')<180 then
   insert into public.draw_events(invitation_id,action,target) values(who,event_name,item);
 end if;
end $$;
revoke all on function public.draw_session(text,text,int[],boolean,boolean), public.draw_click(text,uuid,text,integer) from public,authenticated;
grant execute on function public.draw_session(text,text,int[],boolean,boolean),public.draw_click(text,uuid,text,integer) to anon;

create view public.draw_client_insights with (security_invoker=true) as
select i.client_ref,i.client_name,i.spend_2026_pence/100.0 spend_gbp,i.allowance,
 i.closes_at>now() active,i.confirmation_email is not null has_email,i.receipt_sent_at,
 s.confirmed_at,s.seats,s.held,e.*
from public.draw_invitations i
cross join lateral (select max(confirmed_at) confirmed_at,
 array_agg(seat_id order by seat_id) filter(where reserved_by=i.id) seats,
 count(*) filter(where held_by=i.id and i.hold_until>now()) held
 from public.draw_seats where reserved_by=i.id or held_by=i.id) s
cross join lateral (select min(occurred_at) first_seen,max(occurred_at) last_seen,
 count(*) filter(where action='enter') visits,
 count(*) filter(where action='select') seat_clicks,
 count(*) filter(where action='random') random_clicks,
 count(*) filter(where action='confirm') confirmation_attempts,
 count(*) filter(where action='review') review_clicks,
 count(*) filter(where action='share') share_opens,
 array_agg(action order by occurred_at) filter(where action in ('whatsapp','copy','x','instagram','facebook','sms')) share_choices
 from public.draw_events where invitation_id=i.id) e
where i.client_ref is not null;
create view public.draw_overview with (security_invoker=true) as
select count(*) clients,sum(allowance) allocated,count(*) filter(where active) active_clients,
 count(first_seen) visited,count(*) filter(where held>0) holding,count(confirmed_at) confirmed,
 coalesce(sum(cardinality(seats)),0) confirmed_seats,count(receipt_sent_at) receipts_accepted,
 count(*) filter(where review_clicks>0) clicked_review,count(*) filter(where share_opens>0) opened_share,
 count(share_choices) chose_share_channel from public.draw_client_insights;
revoke all on public.draw_overview,public.draw_client_insights from public,anon,authenticated;
commit;
