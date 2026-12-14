begin;
-- Populate confirmation_email from the verified booking contact for direct invitations.
alter table public.draw_invitations
  add column confirmation_email text,
  add column receipt_sent_at timestamptz;

-- Keep recipient data out of draw_play, whose response goes to the browser.
create function public.draw_receipt(secret text, code text, delivered uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  i public.draw_invitations%rowtype;
  recipient text;
  seats integer[];
begin
  if encode(sha256(convert_to(secret,'UTF8')),'hex') is distinct from '2ee441bcb13bbbe8b59a763eedceacc1689d898763ba88eb2c7575d52254ef48' then
    raise exception 'unauthorized';
  end if;
  select * into i from public.draw_invitations
    where token_hash=encode(sha256(convert_to(code,'UTF8')),'hex') and receipt_sent_at is null;
  if not found then return '{}'::jsonb; end if;
  select array_agg(seat_id::integer order by seat_id) into seats from public.draw_seats
    where reserved_by=i.id and confirmed_at is not null;
  if coalesce(cardinality(seats),0) <> i.allowance then return '{}'::jsonb; end if;
  if delivered is not null then
    update public.draw_invitations set receipt_sent_at=now()
      where id=i.id and id=delivered and receipt_sent_at is null;
    return jsonb_build_object('recorded',found);
  end if;
  recipient := nullif(trim(i.confirmation_email),'');
  if recipient is null then
    select min(lower(trim(email))) into recipient from public.draw_code_requests
      where invitation_id=i.id and status='approved'
      having count(distinct lower(trim(email)))=1;
  end if;
  if recipient is null then return '{"error":"missing_contact"}'::jsonb; end if;
  return jsonb_build_object('id',i.id,'email',recipient,'name',i.client_name,'seats',seats);
end $$;
revoke all on function public.draw_receipt(text,text,uuid) from public,authenticated;
grant execute on function public.draw_receipt(text,text,uuid) to anon;
commit;
