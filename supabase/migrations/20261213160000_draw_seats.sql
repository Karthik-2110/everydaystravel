create table public.draw_seats (
  seat_id smallint primary key check (seat_id between 1 and 500),
  coach smallint generated always as ((seat_id - 1) / 50 + 1) stored,
  seat_number smallint generated always as ((seat_id - 1) % 50 + 1) stored,
  reserved_by uuid,
  confirmed_at timestamptz,
  check ((reserved_by is null) = (confirmed_at is null))
);
create table public.draw_invitations (
  id uuid primary key default gen_random_uuid(),
  token_hash text unique not null check (token_hash ~ '^[a-f0-9]{64}$'),
  allowance smallint not null check (allowance between 1 and 500),
  closes_at timestamptz not null
);
alter table public.draw_seats add foreign key (reserved_by) references public.draw_invitations(id);
alter table public.draw_seats enable row level security;
alter table public.draw_invitations enable row level security;
revoke all on public.draw_seats, public.draw_invitations from public, anon, authenticated;
insert into public.draw_seats(seat_id) select generate_series(1,500);

create function public.draw_entry(invite_code text, requested integer[] default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  invite public.draw_invitations%rowtype;
  conflict boolean := false;
begin
  select * into invite from public.draw_invitations
    where token_hash = encode(sha256(convert_to(invite_code, 'UTF8')), 'hex') for update;
  if not found then return jsonb_build_object('error','invalid'); end if;
  if not exists (select 1 from public.draw_seats where reserved_by = invite.id) then
    if invite.closes_at <= clock_timestamp() then return jsonb_build_object('error','closed'); end if;
    if requested is not null then
      if cardinality(requested) <> invite.allowance then return jsonb_build_object('error','invalid'); end if;
      perform seat_id from public.draw_seats where seat_id = any(requested) order by seat_id for update;
      if (select count(*) from public.draw_seats where seat_id = any(requested) and reserved_by is null) = invite.allowance then
        update public.draw_seats set reserved_by = invite.id, confirmed_at = now() where seat_id = any(requested);
      else
        conflict := true;
      end if;
    end if;
  end if;
  return (select jsonb_build_object('capacity',count(*),'allowance',invite.allowance,'conflict',conflict,
    'mine',coalesce(jsonb_agg(seat_id order by seat_id) filter(where reserved_by = invite.id),'[]'::jsonb),
    'taken',coalesce(jsonb_agg(seat_id order by seat_id) filter(where reserved_by <> invite.id),'[]'::jsonb))
    from public.draw_seats);
end;
$$;
revoke all on function public.draw_entry(text,integer[]) from public, anon, authenticated;
grant execute on function public.draw_entry(text,integer[]) to service_role;
