begin;

-- Keep the existing counts for older dashboards. Return only seat numbers for
-- holds and reservations outside draw_client_insights, never invitation details.
create or replace function public.draw_dashboard() returns jsonb
language sql stable security definer set search_path = '' as $$
  with seats as (
    select s.coach, s.seat_id, s.reserved_by is not null as booked,
           s.reserved_by is not null and i.client_ref is null as other,
           s.reserved_by is null and h.hold_until > now() as held
    from public.draw_seats s
    left join public.draw_invitations i on i.id = s.reserved_by
    left join public.draw_invitations h on h.id = s.held_by
    where s.seat_id <= (select open_seats from public.draw_signal where id = 1)
  ), coaches as (
    select coach, count(*) filter (where booked) as booked, count(*) filter (where held) as held,
           coalesce(array_agg(seat_id order by seat_id) filter (where other), '{}') as other_seats,
           coalesce(array_agg(seat_id order by seat_id) filter (where held), '{}') as held_seats
    from seats group by coach
  )
  select to_jsonb(o) || jsonb_build_object(
    'pending', (select count(*) from public.draw_code_requests where status = 'pending'),
    'email', (select count(*) from public.draw_followups where stage in ('Started','Not started') and confirmation_email is not null),
    'unvisited', (select count(*) from public.draw_followups where stage = 'Not started'),
    'started', (select count(*) from public.draw_followups where stage = 'Started'),
    'inactive', (select count(*) from public.draw_followups where stage = 'Inactive'),
    'coaches', (select jsonb_agg(to_jsonb(c) order by c.coach) from coaches c)
  ) from public.draw_overview o;
$$;

revoke all on function public.draw_dashboard() from public, authenticated;
grant execute on function public.draw_dashboard() to anon;
commit;
