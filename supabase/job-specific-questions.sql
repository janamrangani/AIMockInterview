-- Technical questions and job descriptions. Safe to run more than once.

-- 1. Room for the job description an Interview Pack user pastes in.
alter table sessions add column if not exists job_description text;

-- 2. Add the "coding" type. Until now "technical" meant coding, so relabel the old
--    questions, but only the first time: later "technical" ones are the new kind.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'questions'::regclass
      and conname = 'questions_type_check'
      and pg_get_constraintdef(oid) like '%coding%'
  ) then
    alter table questions drop constraint if exists questions_type_check;
    update questions set type = 'coding' where type = 'technical';
    alter table questions add constraint questions_type_check
      check (type in ('behavioral', 'technical', 'coding'));
  end if;
end $$;
