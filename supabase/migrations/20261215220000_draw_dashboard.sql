begin;
create or replace view public.draw_followups with (security_invoker=true) as
select c.client_ref,c.client_name,case when not c.active then 'Inactive' when c.held>0 then 'Holding' when c.first_seen is null then 'Not started' else 'Started' end as stage,i.confirmation_email,c.allowance,c.last_seen
from public.draw_client_insights c join public.draw_invitations i using(client_ref) where c.confirmed_at is null;
revoke all on public.draw_followups from public,anon,authenticated;
create or replace function public.draw_dashboard() returns jsonb language sql stable security definer set search_path='' as $$
select to_jsonb(o) || jsonb_build_object(
'pending',(select count(*) from public.draw_code_requests where status='pending'),
'email',(select count(*) from public.draw_followups where stage in ('Started','Not started') and confirmation_email is not null),
'unvisited',(select count(*) from public.draw_followups where stage='Not started'),
'started',(select count(*) from public.draw_followups where stage='Started'),
'inactive',(select count(*) from public.draw_followups where stage='Inactive'),
'coaches',(select jsonb_agg(to_jsonb(t) order by t.coach) from (
select s.coach,count(*) filter(where s.reserved_by is not null) booked,count(*) filter(where s.reserved_by is null and h.hold_until>now()) held
from public.draw_seats s left join public.draw_invitations h on s.held_by=h.id where s.seat_id<=(select open_seats from public.draw_signal where id=1) group by s.coach) t)) from public.draw_overview o;
$$;
revoke all on function public.draw_dashboard() from public,authenticated;
grant execute on function public.draw_dashboard() to anon;
commit;
