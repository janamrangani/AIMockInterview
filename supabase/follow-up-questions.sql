-- Keeps what Ash asked after each answer, for the review page. Safe to run more than once.
alter table answers add column if not exists follow_up_question text;
