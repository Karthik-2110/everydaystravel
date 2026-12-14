-- Applied to the empty draw before importing the private 2026 revenue summary.
-- Do not infer historical spend from seat counts or commit customer data.
begin;
alter table public.draw_invitations
  add column if not exists spend_2026_pence integer not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.draw_invitations'::regclass
      and conname = 'draw_full_thousands'
  ) then
    alter table public.draw_invitations
      add constraint draw_full_thousands check (
        spend_2026_pence >= 100000 and allowance = spend_2026_pence / 100000
      );
  end if;
end $$;
commit;
