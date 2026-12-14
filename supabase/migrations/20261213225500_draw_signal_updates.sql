-- The Data API's safe-update policy requires scoped writes, even for a singleton.
do $migration$
declare
  definition text := pg_get_functiondef('public.draw_play(text,text,integer[],boolean)'::regprocedure);
begin
  definition := regexp_replace(definition,
    'update public[.]draw_signal set changed_at=t;',
    'update public.draw_signal set changed_at=t where id=1;', 'gi');
  if position('update public.draw_signal set changed_at=t where id=1;' in definition) = 0 then
    raise exception 'Unexpected draw function definition';
  end if;
  execute definition;
end $migration$;
