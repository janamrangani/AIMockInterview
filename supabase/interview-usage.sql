-- Interview limits that survive deleting an interview. Safe to run more than once.

-- 1. One row per interview that got a question. session_id has no foreign key on purpose:
--    the row must stay when the interview is deleted.
create table if not exists interview_usage (
  session_id uuid primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  started_at timestamptz not null default now()
);

create index if not exists idx_interview_usage_user on interview_usage(user_id, started_at desc);

-- Only the server may read or write it.
alter table interview_usage enable row level security;
revoke all on interview_usage from anon, authenticated;
grant select, insert on interview_usage to service_role;

-- 2. Count an interview when it gets its first question, not when it is opened.
drop trigger if exists on_session_created on sessions;
create or replace function record_interview_usage()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.interview_usage (session_id, user_id)
  select s.id, s.user_id from public.sessions s where s.id = new.session_id
  on conflict (session_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_question_created on questions;
create trigger on_question_created
  after insert on questions
  for each row execute function record_interview_usage();

-- 3. Count the interviews that already exist, and give back the ones that never got a question.
insert into interview_usage (session_id, user_id, started_at)
select s.id, s.user_id, coalesce(s.started_at, now()) from sessions s
where exists (select 1 from questions q where q.session_id = s.id)
on conflict (session_id) do nothing;

delete from interview_usage u using sessions s
where s.id = u.session_id
  and not exists (select 1 from questions q where q.session_id = s.id);

-- 4. Interviews are created, finished and deleted through the app's server only.
drop policy if exists "Users can insert own sessions" on sessions;
drop policy if exists "Users can update own sessions" on sessions;
drop policy if exists "Users can delete own sessions" on sessions;
revoke insert, update, delete, truncate on sessions from anon, authenticated;

-- 5. Anyone may read the company list, but only the server may change it.
alter table companies enable row level security;
drop policy if exists "Anyone can view companies" on companies;
create policy "Anyone can view companies" on companies for select using (true);
revoke insert, update, delete, truncate on companies from anon, authenticated;

-- 6. Waitlist emails are private.
alter table waitlist enable row level security;
revoke all on waitlist from anon, authenticated;
