-- How long each spoken answer was, for the speaking feedback. Empty for typed answers.
-- Safe to run more than once.
alter table answers add column if not exists spoken_seconds int;
alter table answers add column if not exists spoken_words int;
