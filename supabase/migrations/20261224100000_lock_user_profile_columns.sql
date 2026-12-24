-- People may edit their own user_profiles row, but the policy covers every column, so anyone signed in
-- could give themselves XP, or school_role 'teacher' / 'admin' and with it moderation rights.
--
-- This trigger limits the browser roles (anon, authenticated) to their name, photo and school. The quiz
-- server, the service role and the SQL editor use other roles and are not affected. Existing rows are
-- not changed.
--
-- Undo: drop trigger lock_user_profile_columns on edubridge.user_profiles;
--       drop function edubridge.lock_user_profile_columns();

-- Security invoker on purpose: current_user has to be the role that made the request.
create or replace function edubridge.lock_user_profile_columns()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;

  -- A new profile always starts from zero, whatever was sent.
  if tg_op = 'INSERT' then
    new.xp := 0;
    new.level := 1;
    new.streak := 0;
    new.daily_xp := 0;
    new.weekly_xp := 0;
    new.last_quiz_date := null;
    new.is_disabled := false;
    new.school_role := null;
    return new;
  end if;

  if (new.xp, new.level, new.streak, new.daily_xp, new.weekly_xp, new.last_quiz_date, new.is_disabled, new.school_role)
     is distinct from
     (old.xp, old.level, old.streak, old.daily_xp, old.weekly_xp, old.last_quiz_date, old.is_disabled, old.school_role)
  then
    raise exception 'XP, level, streak, account status and school role cannot be changed here' using errcode = '42501';
  end if;

  -- Teachers moderate their own school, so switching school would hand them another one.
  if old.school_role in ('teacher', 'admin') and new.school_id is distinct from old.school_id then
    raise exception 'School staff cannot change their own school' using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists lock_user_profile_columns on edubridge.user_profiles;
create trigger lock_user_profile_columns
  before insert or update on edubridge.user_profiles
  for each row execute function edubridge.lock_user_profile_columns();
