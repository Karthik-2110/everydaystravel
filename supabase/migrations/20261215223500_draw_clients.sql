begin;
create or replace function public.draw_client_report(secret text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if encode(sha256(convert_to(secret,'UTF8')),'hex') is distinct from '2ee441bcb13bbbe8b59a763eedceacc1689d898763ba88eb2c7575d52254ef48' then raise exception 'unauthorized'; end if;
 return (select coalesce(jsonb_agg(jsonb_build_object(
 'ref',c.client_ref,'name',c.client_name,'active',c.active,'allocated',c.allowance,
 'seats',coalesce(c.seats,'{}'),'held',c.held,'last',c.last_seen,
 'actions',coalesce((select jsonb_object_agg(action,n) from
 (select action,count(*) n from public.draw_events where invitation_id=i.id group by action) a),'{}')
 ) order by c.client_ref),'[]')
 from public.draw_client_insights c join public.draw_invitations i using(client_ref));
end $$;
revoke all on function public.draw_client_report(text) from public,authenticated;
grant execute on function public.draw_client_report(text) to anon;
commit;
