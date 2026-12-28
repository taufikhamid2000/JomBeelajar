-- Everything the quiz server (JomBeelajar-API, on Render) did, as functions, so the app needs only the database.
-- The rules are the server's: who may see, edit and review a quiz, and what an attempt is worth.
-- Errors carry the HTTP status as PT4xx, which PostgREST turns into that response. Safe to run again.

-- ---- Who is asking (called only by the functions below) ----

create or replace function edubridge.bj_fail(p_status int, p_message text) returns void
language plpgsql set search_path = '' as $$
begin
  raise exception using errcode = 'PT' || p_status, message = p_message;
end $$;

create or replace function edubridge.bj_uid() returns uuid
language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null then perform edubridge.bj_fail(401, 'Sign in first'); end if;
  return auth.uid();
end $$;

create or replace function edubridge.bj_is_platform() returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from edubridge.user_roles where user_id = auth.uid() and role in ('admin', 'moderator'))
      or exists (select 1 from edubridge.user_profiles where id = auth.uid() and school_role = 'admin')
$$;

create or replace function edubridge.bj_is_admin() returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from edubridge.user_roles where user_id = auth.uid() and role = 'admin')
      or exists (select 1 from edubridge.user_profiles where id = auth.uid() and school_role = 'admin')
$$;

create or replace function edubridge.bj_is_moderator() returns boolean
language sql stable set search_path = '' as $$
  select edubridge.bj_is_platform()
      or exists (select 1 from edubridge.user_profiles where id = auth.uid() and school_role = 'teacher')
$$;

-- Moderators and admins: anyone. Teachers: themselves and people in their own school.
create or replace function edubridge.bj_can_moderate(p_person text) returns boolean
language sql stable set search_path = '' as $$
  select edubridge.bj_is_platform() or (
    edubridge.bj_is_moderator() and (
      p_person = auth.uid()::text
      or exists (
        select 1 from edubridge.user_profiles me
        join edubridge.user_profiles them on them.school_id = me.school_id
        where me.id = auth.uid() and them.id::text = p_person)))
$$;

create or replace function edubridge.bj_can_manage(p_creator text) returns boolean
language sql stable set search_path = '' as $$
  select coalesce(p_creator = auth.uid()::text, false) or edubridge.bj_can_moderate(p_creator)
$$;

-- Guests play public, verified quizzes; signed-in people any public one; its maker and reviewers always.
create or replace function edubridge.bj_can_play(q edubridge.quizzes) returns boolean
language sql stable set search_path = '' as $$
  select case when auth.uid() is null then q.is_public and coalesce(q.verified, false)
              else q.is_public or edubridge.bj_can_manage(q.created_by) end
$$;

create or replace function edubridge.bj_need(p_role text) returns uuid
language plpgsql stable set search_path = '' as $$
declare me uuid := edubridge.bj_uid();
begin
  if not (case p_role when 'admin' then edubridge.bj_is_admin()
                     when 'platform' then edubridge.bj_is_platform()
                     else edubridge.bj_is_moderator() end) then
    perform edubridge.bj_fail(403, 'Not allowed');
  end if;
  return me;
end $$;

-- The quiz, if the caller may edit it.
create or replace function edubridge.bj_own_quiz(p_quiz uuid) returns edubridge.quizzes
language plpgsql stable set search_path = '' as $$
declare q edubridge.quizzes;
begin
  perform edubridge.bj_uid();
  select * into q from edubridge.quizzes where id = p_quiz;
  if q.id is null then perform edubridge.bj_fail(404, 'Not found'); end if;
  if not edubridge.bj_can_manage(q.created_by) then perform edubridge.bj_fail(403, 'Not allowed'); end if;
  return q;
end $$;

-- The quiz a question or an answer belongs to ('quizzes', 'questions' or 'answers').
create or replace function edubridge.bj_quiz_of(p_entity text, p_id uuid) returns uuid
language plpgsql stable set search_path = '' as $$
declare r uuid;
begin
  if p_entity = 'quizzes' then select id into r from edubridge.quizzes where id = p_id;
  elsif p_entity = 'questions' then select quiz_id into r from edubridge.questions where id = p_id;
  elsif p_entity = 'answers' then
    select q.quiz_id into r from edubridge.answers a join edubridge.questions q on q.id = a.question_id where a.id = p_id;
  end if;
  if r is null then perform edubridge.bj_fail(404, 'Not found'); end if;
  return r;
end $$;

create or replace function edubridge.bj_text(p_value text, p_max int, p_name text) returns text
language plpgsql immutable set search_path = '' as $$
begin
  if length(p_value) > p_max then perform edubridge.bj_fail(400, p_name || ' is longer than ' || p_max || ' characters'); end if;
  return p_value;
end $$;

-- A quiz as JSON. With the key only for the people who may edit it.
create or replace function edubridge.bj_quiz_json(q edubridge.quizzes, p_key boolean) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', q.id, 'topicId', q.topic_id, 'name', q.name, 'verified', coalesce(q.verified, false),
    'timeLimit', q.time_limit, 'difficulty', q.difficulty, 'isPublic', q.is_public,
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'text', x.text, 'type', x.type, 'orderIndex', x.order_index,
        'options', coalesce((
          select jsonb_agg(jsonb_build_object('id', a.id, 'text', a.text, 'orderIndex', a.order_index)
            || case when p_key then jsonb_build_object('isCorrect', a.is_correct) else '{}' end order by a.order_index, a.id)
          from edubridge.answers a where a.question_id = x.id), '[]')) order by x.order_index, x.id)
      from edubridge.questions x where x.quiz_id = q.id), '[]'))
$$;

create or replace function edubridge.bj_add_question(p_quiz uuid, p_data jsonb) returns uuid
language plpgsql set search_path = '' as $$
declare r uuid;
begin
  if jsonb_array_length(coalesce(p_data->'answers', '[]')) not between 1 and 10 then
    perform edubridge.bj_fail(400, 'A question needs 1-10 answers');
  end if;
  insert into edubridge.questions (id, quiz_id, text, type, order_index)
  values (coalesce((p_data->>'id')::uuid, gen_random_uuid()), p_quiz,
          edubridge.bj_text(p_data->>'text', 2000, 'Question'), p_data->>'type', coalesce((p_data->>'orderIndex')::int, 0))
  returning id into r;
  insert into edubridge.answers (id, question_id, text, is_correct, order_index)
  select gen_random_uuid(), r, edubridge.bj_text(a->>'text', 500, 'Answer'),
         coalesce((a->>'isCorrect')::boolean, false), coalesce((a->>'orderIndex')::int, 0)
  from jsonb_array_elements(p_data->'answers') a;
  return r;
end $$;

-- ---- Playing ----

create or replace function edubridge.api_quiz(p_quiz uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare q edubridge.quizzes;
begin
  select * into q from edubridge.quizzes where id = p_quiz;
  if q.id is null or not edubridge.bj_can_play(q) then perform edubridge.bj_fail(404, 'Not found'); end if;
  return edubridge.bj_quiz_json(q, false);
end $$;

-- Feedback on one answered question. Records nothing.
create or replace function edubridge.api_check_answer(p_quiz uuid, p_question uuid, p_selected uuid[]) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare q edubridge.quizzes; v_right uuid[];
begin
  select z.* into q from edubridge.quizzes z join edubridge.questions x on x.quiz_id = z.id
  where z.id = p_quiz and x.id = p_question;
  if q.id is null or not edubridge.bj_can_play(q) then perform edubridge.bj_fail(404, 'Not found'); end if;
  select coalesce(array_agg(id order by order_index, id), '{}') into v_right
  from edubridge.answers where question_id = p_question and is_correct;
  return jsonb_build_object(
    'isCorrect', cardinality(v_right) > 0 and v_right <@ coalesce(p_selected, '{}') and coalesce(p_selected, '{}') <@ v_right,
    'correctOptionIds', to_jsonb(v_right), 'explanation', null);
end $$;

-- Scores an attempt here, never in the app. The same id again returns what was recorded and changes nothing.
-- search_path names the schema because the school statistics trigger on quiz_attempts relies on it.
create or replace function edubridge.api_submit_attempt(p_quiz uuid, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = edubridge, pg_temp as $$
declare
  me uuid := edubridge.bj_uid();
  q edubridge.quizzes; v_saved edubridge.quiz_attempts;
  v_id uuid := coalesce((p_data->>'id')::uuid, gen_random_uuid());
  v_questions jsonb; v_total int; v_correct int; v_score int; v_verified boolean; v_status text; v_xp boolean := false;
begin
  select * into q from edubridge.quizzes where id = p_quiz;
  if q.id is null or not edubridge.bj_can_play(q) then perform edubridge.bj_fail(404, 'Not found'); end if;

  -- One attempt at a time for each person, so two copies of one attempt can't both count.
  perform pg_advisory_xact_lock(hashtextextended('edubridge.attempt:' || me, 0));

  with picked as (
    select distinct on (a->>'questionId') a->>'questionId' question, coalesce(a->'selectedAnswerIds', '[]') chosen
    from jsonb_array_elements(coalesce(p_data->'answers', '[]')) with ordinality t(a, n)
    order by a->>'questionId', n desc
  ), marked as (
    select x.id, x.order_index,
      coalesce((select array_agg(a.id::text order by a.order_index, a.id) from edubridge.answers a
                where a.question_id = x.id and a.is_correct), '{}') as key,
      coalesce((select array_agg(c) from picked p, jsonb_array_elements_text(p.chosen) c
                where p.question = x.id::text), '{}') as chosen
    from edubridge.questions x where x.quiz_id = p_quiz
  ), scored as (
    select *, cardinality(key) > 0 and key <@ chosen and chosen <@ key as ok from marked
  )
  select count(*), count(*) filter (where ok), coalesce(jsonb_agg(jsonb_build_object(
    'questionId', id, 'correct', ok, 'correctAnswerIds', to_jsonb(key)) order by order_index, id), '[]')
  into v_total, v_correct, v_questions from scored;

  select * into v_saved from edubridge.quiz_attempts where id = v_id;
  if v_saved.id is not null then
    if v_saved.user_id <> me or v_saved.quiz_id <> p_quiz then perform edubridge.bj_fail(409, 'Already used'); end if;
    return jsonb_build_object('attemptId', v_id, 'score', v_saved.score, 'correctAnswers', v_saved.correct_answers,
      'totalQuestions', v_saved.total_questions, 'maxScore', 100,
      'xpAwarded', coalesce(v_saved.is_verified_quiz, false) and v_saved.score >= 70, 'questions', v_questions);
  end if;

  if (select count(*) from edubridge.quiz_attempts where user_id = me and created_at > now() - interval '10 minutes') >= 30 then
    perform edubridge.bj_fail(429, 'Too many attempts. Wait a few minutes.');
  end if;

  v_score := case when v_total = 0 then 0 else round(v_correct * 100.0 / v_total) end;
  v_verified := coalesce(q.verified, false);

  insert into edubridge.quiz_attempts (id, quiz_id, user_id, score, completed, quiz_title, topic, subject, time_taken,
                                       max_score, correct_answers, total_questions, is_verified_quiz)
  select v_id, q.id, me, v_score, true, q.name, t.name, s.name, (p_data->>'timeTaken')::int, 100, v_correct, v_total, v_verified
  from (select 1) one
  left join edubridge.topics t on t.id = q.topic_id
  left join edubridge.chapters c on c.id = t.chapter_id
  left join edubridge.subjects s on s.id = c.subject_id;

  -- Only verified quizzes count towards progress and XP.
  if v_verified then
    v_status := case when v_score >= 70 then 'completed' else 'in_progress' end;
    update edubridge.user_topic_progress set status = v_status, last_attempted_at = now(), score = v_score,
      attempts = coalesce(attempts, 0) + 1, updated_at = now()
    where id = (select id from edubridge.user_topic_progress where user_id = me and topic_id = q.topic_id limit 1);
    if not found then
      insert into edubridge.user_topic_progress (user_id, topic_id, status, last_attempted_at, score, attempts)
      values (me, q.topic_id, v_status, now(), v_score, 1);
    end if;
    if v_score >= 70 then
      update edubridge.user_profiles set xp = xp + 50, daily_xp = daily_xp + 50, weekly_xp = weekly_xp + 50,
        level = 1 + (xp + 50) / 100, last_quiz_date = now(), updated_at = now()
      where id = me;
      v_xp := found;
    end if;
  end if;

  return jsonb_build_object('attemptId', v_id, 'score', v_score, 'correctAnswers', v_correct, 'totalQuestions', v_total,
    'maxScore', 100, 'xpAwarded', v_xp, 'questions', v_questions);
end $$;

-- ---- Making a quiz ----

create or replace function edubridge.api_quiz_author(p_quiz uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select edubridge.bj_quiz_json(edubridge.bj_own_quiz(p_quiz), true)
$$;

create or replace function edubridge.api_create_quiz(p_data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := edubridge.bj_uid(); q edubridge.quizzes; v_id uuid := coalesce((p_data->>'id')::uuid, gen_random_uuid()); x jsonb;
begin
  if jsonb_array_length(coalesce(p_data->'questions', '[]')) not between 1 and 100 then
    perform edubridge.bj_fail(400, 'A quiz needs 1-100 questions');
  end if;
  if coalesce(p_data->>'name', '') = '' then perform edubridge.bj_fail(400, 'Name is required'); end if;

  insert into edubridge.quizzes (id, topic_id, name, time_limit, difficulty, is_public, created_by, verified)
  values (v_id, (p_data->>'topicId')::uuid, edubridge.bj_text(p_data->>'name', 200, 'Name'),
          coalesce((p_data->>'timeLimit')::int, 900), p_data->>'difficulty',
          coalesce((p_data->>'isPublic')::boolean, true), me::text, false)
  on conflict (id) do nothing returning * into q;

  if q.id is null then
    -- The same id again means the reply to the first one was lost: that quiz is the answer.
    select * into q from edubridge.quizzes where id = v_id;
    if q.created_by is distinct from me::text then perform edubridge.bj_fail(409, 'Already used'); end if;
  else
    for x in select value from jsonb_array_elements(p_data->'questions') loop
      perform edubridge.bj_add_question(v_id, x - 'id');
    end loop;
  end if;
  return jsonb_build_object('id', q.id, 'topicId', q.topic_id, 'name', q.name, 'verified', coalesce(q.verified, false),
    'questionCount', (select count(*) from edubridge.questions where quiz_id = q.id),
    'difficulty', q.difficulty, 'isPublic', q.is_public);
end $$;

-- Name, difficulty, time limit and visibility. Doesn't undo a verification.
create or replace function edubridge.api_update_quiz(p_quiz uuid, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform edubridge.bj_own_quiz(p_quiz);
  if p_data->>'name' = '' then perform edubridge.bj_fail(400, 'Name is required'); end if;
  update edubridge.quizzes set
    name = coalesce(edubridge.bj_text(p_data->>'name', 200, 'Name'), name),
    difficulty = coalesce(p_data->>'difficulty', difficulty),
    time_limit = coalesce((p_data->>'timeLimit')::int, time_limit),
    is_public = coalesce((p_data->>'isPublic')::boolean, is_public)
  where id = p_quiz;
  return jsonb_build_object('id', p_quiz);
end $$;

-- Any change to a question or an answer sends the quiz back for review.
create or replace function edubridge.api_create_question(p_quiz uuid, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := coalesce((p_data->>'id')::uuid, gen_random_uuid()); v_quiz uuid;
begin
  perform edubridge.bj_own_quiz(p_quiz);
  -- Copies of one question wait for each other here.
  perform 1 from edubridge.quizzes where id = p_quiz for update;
  select quiz_id into v_quiz from edubridge.questions where id = v_id;
  if v_quiz is null then
    perform edubridge.bj_add_question(p_quiz, p_data || jsonb_build_object('id', v_id));
    update edubridge.quizzes set verified = false where id = p_quiz;
  elsif v_quiz <> p_quiz then
    perform edubridge.bj_fail(409, 'Already used');
  end if;
  return jsonb_build_object('id', v_id);
end $$;

create or replace function edubridge.api_update_question(p_question uuid, p_data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v_quiz uuid;
begin
  perform edubridge.bj_uid();
  v_quiz := edubridge.bj_quiz_of('questions', p_question);
  perform edubridge.bj_own_quiz(v_quiz);
  update edubridge.questions set
    text = coalesce(edubridge.bj_text(p_data->>'text', 2000, 'Question'), text),
    type = coalesce(p_data->>'type', type),
    order_index = coalesce((p_data->>'orderIndex')::int, order_index), updated_at = now()
  where id = p_question;
  update edubridge.quizzes set verified = false where id = v_quiz;
end $$;

create or replace function edubridge.api_delete_question(p_question uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_quiz uuid;
begin
  perform edubridge.bj_uid();
  v_quiz := edubridge.bj_quiz_of('questions', p_question);
  perform edubridge.bj_own_quiz(v_quiz);
  delete from edubridge.answers where question_id = p_question;
  delete from edubridge.questions where id = p_question;
  update edubridge.quizzes set verified = false where id = v_quiz;
end $$;

create or replace function edubridge.api_create_answer(p_question uuid, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_quiz uuid; v_id uuid;
begin
  perform edubridge.bj_uid();
  v_quiz := edubridge.bj_quiz_of('questions', p_question);
  perform edubridge.bj_own_quiz(v_quiz);
  insert into edubridge.answers (question_id, text, is_correct, order_index)
  values (p_question, edubridge.bj_text(p_data->>'text', 500, 'Answer'),
          coalesce((p_data->>'isCorrect')::boolean, false), coalesce((p_data->>'orderIndex')::int, 0))
  returning id into v_id;
  update edubridge.quizzes set verified = false where id = v_quiz;
  return jsonb_build_object('id', v_id);
end $$;

create or replace function edubridge.api_update_answer(p_answer uuid, p_data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v_quiz uuid;
begin
  perform edubridge.bj_uid();
  v_quiz := edubridge.bj_quiz_of('answers', p_answer);
  perform edubridge.bj_own_quiz(v_quiz);
  update edubridge.answers set
    text = coalesce(edubridge.bj_text(p_data->>'text', 500, 'Answer'), text),
    is_correct = coalesce((p_data->>'isCorrect')::boolean, is_correct),
    order_index = coalesce((p_data->>'orderIndex')::int, order_index), updated_at = now()
  where id = p_answer;
  update edubridge.quizzes set verified = false where id = v_quiz;
end $$;

create or replace function edubridge.api_delete_answer(p_answer uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_quiz uuid;
begin
  perform edubridge.bj_uid();
  v_quiz := edubridge.bj_quiz_of('answers', p_answer);
  perform edubridge.bj_own_quiz(v_quiz);
  delete from edubridge.answers where id = p_answer;
  update edubridge.quizzes set verified = false where id = v_quiz;
end $$;

-- ---- Reviewing ----

create or replace function edubridge.api_verify_quiz(p_quiz uuid, p_verified boolean, p_feedback text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := edubridge.bj_need('moderator'); q edubridge.quizzes;
begin
  select * into q from edubridge.quizzes where id = p_quiz;
  if q.id is null then perform edubridge.bj_fail(404, 'Not found'); end if;
  if not edubridge.bj_can_moderate(q.created_by) then perform edubridge.bj_fail(403, 'Not allowed'); end if;
  update edubridge.quizzes set verified = p_verified, verified_by = me, verified_at = now(), verification_feedback = p_feedback
  where id = p_quiz;
  insert into edubridge.quiz_verification_log (quiz_id, admin_user_id, action, reason)
  values (p_quiz, me, case when p_verified then 'verified' else 'unverified' end, p_feedback);
end $$;

create or replace function edubridge.api_verification_log(p_quiz uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform edubridge.bj_own_quiz(p_quiz);
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'adminUserId', admin_user_id, 'action', action,
    'reason', reason, 'createdAt', created_at) order by created_at desc)
    from edubridge.quiz_verification_log where quiz_id = p_quiz), '[]');
end $$;

-- Comments on a quiz, a question or an answer: one table each, same columns.
create or replace view edubridge.bj_audit_comments with (security_invoker = true) as
  select 'quizzes'::text entity, quiz_id entity_id, id, admin_user_id, comment_text, comment_type, is_resolved, created_at, updated_at from edubridge.quiz_audit_comments
  union all select 'questions', question_id, id, admin_user_id, comment_text, comment_type, is_resolved, created_at, updated_at from edubridge.question_audit_comments
  union all select 'answers', answer_id, id, admin_user_id, comment_text, comment_type, is_resolved, created_at, updated_at from edubridge.answer_audit_comments;
revoke all on edubridge.bj_audit_comments from public, anon, authenticated;

create or replace function edubridge.api_audit_comments(p_entity text, p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform edubridge.bj_uid();
  perform edubridge.bj_own_quiz(edubridge.bj_quiz_of(p_entity, p_id));
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'adminUserId', admin_user_id, 'commentText', comment_text,
    'commentType', comment_type, 'isResolved', is_resolved, 'createdAt', created_at, 'updatedAt', updated_at) order by created_at)
    from edubridge.bj_audit_comments where entity = p_entity and entity_id = p_id), '[]');
end $$;

create or replace function edubridge.api_add_audit_comment(p_entity text, p_id uuid, p_text text, p_type text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := edubridge.bj_need('moderator'); v_creator text; v_id uuid;
begin
  select created_by into v_creator from edubridge.quizzes where id = edubridge.bj_quiz_of(p_entity, p_id);
  if not edubridge.bj_can_moderate(v_creator) then perform edubridge.bj_fail(403, 'Not allowed'); end if;
  if p_entity = 'quizzes' then
    insert into edubridge.quiz_audit_comments (quiz_id, admin_user_id, comment_text, comment_type) values (p_id, me, p_text, p_type) returning id into v_id;
  elsif p_entity = 'questions' then
    insert into edubridge.question_audit_comments (question_id, admin_user_id, comment_text, comment_type) values (p_id, me, p_text, p_type) returning id into v_id;
  else
    insert into edubridge.answer_audit_comments (answer_id, admin_user_id, comment_text, comment_type) values (p_id, me, p_text, p_type) returning id into v_id;
  end if;
  return jsonb_build_object('id', v_id, 'adminUserId', me, 'commentText', p_text, 'commentType', p_type,
    'isResolved', false, 'createdAt', now(), 'updatedAt', now());
end $$;

create or replace function edubridge.api_resolve_audit_comment(p_entity text, p_id uuid, p_comment uuid, p_resolved boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_creator text; v_found boolean;
begin
  perform edubridge.bj_need('moderator');
  select created_by into v_creator from edubridge.quizzes where id = edubridge.bj_quiz_of(p_entity, p_id);
  if not edubridge.bj_can_moderate(v_creator) then perform edubridge.bj_fail(403, 'Not allowed'); end if;
  if p_entity = 'quizzes' then
    update edubridge.quiz_audit_comments set is_resolved = p_resolved, updated_at = now() where id = p_comment and quiz_id = p_id;
  elsif p_entity = 'questions' then
    update edubridge.question_audit_comments set is_resolved = p_resolved, updated_at = now() where id = p_comment and question_id = p_id;
  else
    update edubridge.answer_audit_comments set is_resolved = p_resolved, updated_at = now() where id = p_comment and answer_id = p_id;
  end if;
  v_found := found;
  if not v_found then perform edubridge.bj_fail(404, 'Not found'); end if;
  return jsonb_build_object('id', p_comment);
end $$;

-- Unresolved comments for each quiz, counting those on its questions and answers.
create or replace function edubridge.bj_open_comments(p_entity text) returns table (quiz_id uuid, open bigint)
language sql stable set search_path = '' as $$
  select coalesce(q.quiz_id, c.entity_id), count(*)
  from edubridge.bj_audit_comments c
  left join edubridge.answers a on c.entity = 'answers' and a.id = c.entity_id
  left join edubridge.questions q on q.id = case c.entity when 'answers' then a.question_id when 'questions' then c.entity_id end
  where not c.is_resolved and (p_entity is null or c.entity = p_entity)
  group by 1
$$;

create or replace function edubridge.api_audit_summary() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_today timestamptz := date_trunc('day', now() at time zone 'utc') at time zone 'utc';
begin
  perform edubridge.bj_need('moderator');
  return (
    with mine as (select id, verified from edubridge.quizzes where edubridge.bj_can_manage(created_by)),
         log as (select l.action from edubridge.quiz_verification_log l join mine on mine.id = l.quiz_id where l.created_at >= v_today)
    select jsonb_build_object(
      'unresolvedQuizComments', (select coalesce(sum(open), 0) from edubridge.bj_open_comments('quizzes') o join mine on mine.id = o.quiz_id),
      'unresolvedQuestionComments', (select coalesce(sum(open), 0) from edubridge.bj_open_comments('questions') o join mine on mine.id = o.quiz_id),
      'unresolvedAnswerComments', (select coalesce(sum(open), 0) from edubridge.bj_open_comments('answers') o join mine on mine.id = o.quiz_id),
      'verifiedToday', (select count(*) from log where action = 'verified'),
      'unverifiedToday', (select count(*) from log where action = 'unverified'),
      'rejectedToday', (select count(*) from log where action = 'rejected'),
      'unverifiedQuizCount', (select count(*) from mine where verified is not true)));
end $$;

create or replace function edubridge.api_unverified_quizzes() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform edubridge.bj_need('moderator');
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', q.id, 'name', q.name, 'topicId', q.topic_id, 'topicName', t.name, 'chapterId', c.id, 'chapterName', c.name,
      'subjectId', s.id, 'subjectName', s.name, 'createdAt', q.created_at,
      'unresolvedCommentCount', coalesce(o.open, 0)) order by q.created_at)
    from edubridge.quizzes q
    left join edubridge.topics t on t.id = q.topic_id
    left join edubridge.chapters c on c.id = t.chapter_id
    left join edubridge.subjects s on s.id = c.subject_id
    left join edubridge.bj_open_comments(null) o on o.quiz_id = q.id
    where q.verified is not true and edubridge.bj_can_manage(q.created_by)), '[]');
end $$;

-- ---- Subjects, chapters, topics, schools and the badge list ----

create or replace function edubridge.api_content_tree() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform edubridge.bj_need('moderator');
  return coalesce((
    with t as (
      select t.chapter_id, count(z.id) n, t.order_index, t.id, jsonb_build_object('id', t.id, 'name', t.name,
        'orderIndex', t.order_index, 'createdAt', t.created_at, 'quizCount', count(z.id)) j
      from edubridge.topics t left join edubridge.quizzes z on z.topic_id = t.id group by t.id
    ), c as (
      select c.subject_id, coalesce(sum(t.n), 0) n, c.order_index, c.id, jsonb_build_object('id', c.id, 'name', c.name, 'form', c.form,
        'orderIndex', c.order_index, 'description', c.description, 'quizCount', coalesce(sum(t.n), 0),
        'topics', coalesce(jsonb_agg(t.j order by t.order_index, t.id) filter (where t.id is not null), '[]')) j
      from edubridge.chapters c left join t on t.chapter_id = c.id group by c.id
    ), s as (
      select s.category_priority, s.order_index, s.name, jsonb_build_object('id', s.id, 'name', s.name, 'slug', s.slug,
        'description', s.description, 'isDisabled', s.is_disabled, 'quizCount', coalesce(sum(c.n), 0),
        'chapters', coalesce(jsonb_agg(c.j order by c.order_index, c.id) filter (where c.id is not null), '[]')) j
      from edubridge.subjects s left join c on c.subject_id = s.id group by s.id
    )
    select jsonb_agg(j order by coalesce(category_priority, 999), coalesce(order_index, 0), name) from s), '[]');
end $$;

-- p_kind: subjects, chapters, topics, achievements (moderators) or schools (admins). No p_id adds a row.
-- When changing a row, a field left out or null stays as it is.
create or replace function edubridge.api_save_content(p_kind text, p_id uuid, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := coalesce(p_id, gen_random_uuid()); d jsonb := p_data; n int;
begin
  perform edubridge.bj_need(case when p_kind = 'schools' then 'admin' else 'platform' end);
  if p_kind = 'subjects' then
    if p_id is null then
      insert into edubridge.subjects (id, name, slug, description, icon, order_index, category, category_priority)
      values (v_id, d->>'name', d->>'slug', d->>'description', d->>'icon', (d->>'orderIndex')::int, d->>'category', (d->>'categoryPriority')::int);
    else
      update edubridge.subjects set name = coalesce(d->>'name', name), slug = coalesce(d->>'slug', slug),
        description = coalesce(d->>'description', description), icon = coalesce(d->>'icon', icon),
        order_index = coalesce((d->>'orderIndex')::int, order_index), category = coalesce(d->>'category', category),
        category_priority = coalesce((d->>'categoryPriority')::int, category_priority),
        is_disabled = coalesce((d->>'isDisabled')::boolean, is_disabled), updated_at = now() where id = p_id;
    end if;
  elsif p_kind = 'chapters' then
    if p_id is null then
      insert into edubridge.chapters (id, subject_id, name, form, order_index, description)
      values (v_id, (d->>'subjectId')::uuid, d->>'name', (d->>'form')::int, coalesce((d->>'orderIndex')::int, 0), d->>'description');
    else
      update edubridge.chapters set name = coalesce(d->>'name', name), form = coalesce((d->>'form')::int, form),
        order_index = coalesce((d->>'orderIndex')::int, order_index),
        description = coalesce(d->>'description', description), updated_at = now() where id = p_id;
    end if;
  elsif p_kind = 'topics' then
    if p_id is null then
      insert into edubridge.topics (id, chapter_id, name, description, difficulty_level, time_estimate_minutes, order_index)
      values (v_id, (d->>'chapterId')::uuid, d->>'name', d->>'description', (d->>'difficultyLevel')::int,
              (d->>'timeEstimateMinutes')::int, coalesce((d->>'orderIndex')::int, 0));
    else
      update edubridge.topics set name = coalesce(d->>'name', name), description = coalesce(d->>'description', description),
        difficulty_level = coalesce((d->>'difficultyLevel')::int, difficulty_level),
        time_estimate_minutes = coalesce((d->>'timeEstimateMinutes')::int, time_estimate_minutes),
        order_index = coalesce((d->>'orderIndex')::int, order_index), updated_at = now() where id = p_id;
    end if;
  elsif p_kind = 'achievements' then
    if p_id is null then
      insert into edubridge.achievement_catalog (id, achievement_type, title, description, icon, max_progress)
      values (v_id, d->>'achievementType', d->>'title', d->>'description', d->>'icon', (d->>'maxProgress')::int);
    else
      update edubridge.achievement_catalog set achievement_type = coalesce(d->>'achievementType', achievement_type),
        title = coalesce(d->>'title', title), description = coalesce(d->>'description', description),
        icon = coalesce(d->>'icon', icon), max_progress = coalesce((d->>'maxProgress')::int, max_progress),
        updated_at = now() where id = p_id;
    end if;
  elsif p_kind = 'schools' then
    if p_id is null then
      insert into edubridge.schools (id, name, type, code, district, state, address, website, phone, principal_name, total_students)
      values (v_id, d->>'name', d->>'type', d->>'code', d->>'district', d->>'state', d->>'address', d->>'website',
              d->>'phone', d->>'principalName', (d->>'totalStudents')::int);
    else
      update edubridge.schools set name = coalesce(d->>'name', name), type = coalesce(d->>'type', type),
        code = coalesce(d->>'code', code), district = coalesce(d->>'district', district), state = coalesce(d->>'state', state),
        address = coalesce(d->>'address', address), website = coalesce(d->>'website', website), phone = coalesce(d->>'phone', phone),
        principal_name = coalesce(d->>'principalName', principal_name),
        total_students = coalesce((d->>'totalStudents')::int, total_students), updated_at = now() where id = p_id;
    end if;
  else
    perform edubridge.bj_fail(400, 'Unknown kind');
  end if;
  get diagnostics n = row_count;
  if n = 0 then perform edubridge.bj_fail(404, 'Not found'); end if;
  return jsonb_build_object('id', v_id) || case when p_id is null then d - 'id' else '{}' end;
end $$;

-- Refuses to delete a subject, chapter or topic that still has something under it.
create or replace function edubridge.api_delete_content(p_kind text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare n int; v_found boolean;
begin
  perform edubridge.bj_need(case when p_kind = 'schools' then 'admin' else 'platform' end);
  if p_kind = 'subjects' then
    select count(*) into n from edubridge.chapters where subject_id = p_id;
    if n > 0 then perform edubridge.bj_fail(409, format('Subject has %s chapter(s). Delete or move them first.', n)); end if;
    delete from edubridge.subjects where id = p_id;
  elsif p_kind = 'chapters' then
    select count(*) into n from edubridge.topics where chapter_id = p_id;
    if n > 0 then perform edubridge.bj_fail(409, format('Chapter has %s topic(s). Delete or move them first.', n)); end if;
    delete from edubridge.chapters where id = p_id;
  elsif p_kind = 'topics' then
    select count(*) into n from edubridge.quizzes where topic_id = p_id;
    if n > 0 then perform edubridge.bj_fail(409, format('Topic has %s quiz(zes). Delete or move them first.', n)); end if;
    delete from edubridge.topics where id = p_id;
  elsif p_kind = 'achievements' then delete from edubridge.achievement_catalog where id = p_id;
  elsif p_kind = 'schools' then delete from edubridge.schools where id = p_id;
  else perform edubridge.bj_fail(400, 'Unknown kind');
  end if;
  v_found := found;
  if not v_found then perform edubridge.bj_fail(404, 'Not found'); end if;
end $$;

-- ---- People ----

create or replace function edubridge.bj_is_visible(p edubridge.user_profiles) returns boolean
language sql immutable set search_path = '' as $$
  select not p.is_disabled and (coalesce(p.is_school_visible, false) or p.school_id is null
    or (p.school_role is not null and p.school_role <> 'student'))
$$;

create or replace function edubridge.api_leaderboard(p_weekly boolean default false, p_limit int default 20) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('userId', id, 'displayName', display_name, 'avatarUrl', avatar_url,
    'xp', xp, 'level', level, 'weeklyXp', weekly_xp) order by points desc, id), '[]')
  from (select p.*, case when p_weekly then p.weekly_xp else p.xp end points from edubridge.user_profiles p
        where edubridge.bj_is_visible(p) order by points desc, id limit least(greatest(p_limit, 1), 100)) top
$$;

create or replace function edubridge.api_me() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := edubridge.bj_uid(); p edubridge.user_profiles;
begin
  select * into p from edubridge.user_profiles where id = me;
  if p.id is null then perform edubridge.bj_fail(404, 'Not found'); end if;
  return jsonb_build_object('id', p.id, 'displayName', p.display_name, 'avatarUrl', p.avatar_url, 'xp', p.xp, 'level', p.level,
    'streak', p.streak, 'schoolRole', p.school_role,
    'platformRole', coalesce((select role from edubridge.user_roles where user_id = me), 'user'));
end $$;

create or replace function edubridge.api_update_me(p_data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := edubridge.bj_uid(); v_avatar text := p_data->>'avatarUrl'; v_found boolean;
begin
  if v_avatar <> '' and v_avatar !~* '^https?://[^/[:space:]]+' then
    perform edubridge.bj_fail(400, 'AvatarUrl must be an http(s) URL.');
  end if;
  update edubridge.user_profiles set
    display_name = coalesce(edubridge.bj_text(p_data->>'displayName', 60, 'Name'), display_name),
    avatar_url = coalesce(edubridge.bj_text(v_avatar, 500, 'Avatar link'), avatar_url), updated_at = now()
  where id = me;
  v_found := found;
  if not v_found then perform edubridge.bj_fail(404, 'Not found'); end if;
  return jsonb_build_object('id', me);
end $$;

create or replace function edubridge.api_my_progress() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('topicId', topic_id, 'status', status, 'score', score, 'attempts', attempts,
    'lastAttemptedAt', last_attempted_at)), '[]')
  from edubridge.user_topic_progress where user_id = edubridge.bj_uid()
$$;

-- A topic is completed by passing a verified quiz in it. Only topics with a verified quiz count.
create or replace function edubridge.api_my_progress_summary() returns jsonb
language sql stable security definer set search_path = '' as $$
  with mine as (
    select distinct on (topic_id) topic_id, status, last_attempted_at from edubridge.user_topic_progress
    where user_id = edubridge.bj_uid() order by topic_id, last_attempted_at desc nulls last
  ), t as (
    select t.id, t.name, s.id subject_id, s.slug, s.name subject, s.order_index, m.topic_id is not null tried,
           m.status, m.last_attempted_at
    from edubridge.topics t
    join edubridge.chapters c on c.id = t.chapter_id
    join edubridge.subjects s on s.id = c.subject_id and not s.is_disabled
    left join mine m on m.topic_id = t.id
    where exists (select 1 from edubridge.quizzes q where q.topic_id = t.id and q.verified)
  ), s as (
    select subject_id, slug, subject, order_index, count(*) total, count(*) filter (where tried) tried,
           count(*) filter (where status = 'completed') done, max(last_attempted_at) last_at
    from t group by 1, 2, 3, 4
  )
  select jsonb_build_object(
    'subjects', coalesce((select jsonb_agg(jsonb_build_object('subjectId', subject_id, 'slug', slug, 'name', subject,
      'topicsTotal', total, 'topicsAttempted', tried, 'topicsCompleted', done, 'percent', round(done * 100.0 / total),
      'lastAttemptAt', last_at) order by order_index nulls last, subject) from s), '[]'),
    'last', (select jsonb_build_object('subjectId', subject_id, 'subjectSlug', slug, 'subjectName', subject,
      'topicId', id, 'topicName', name, 'attemptedAt', last_attempted_at)
      from t where last_attempted_at is not null order by last_attempted_at desc limit 1))
$$;

create or replace function edubridge.api_my_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := edubridge.bj_uid(); s edubridge.mv_user_dashboard_stats;
begin
  select * into s from edubridge.mv_user_dashboard_stats where user_id = me;
  return jsonb_build_object('completedQuizzes', coalesce(s.completed_quizzes, 0), 'averageScore', coalesce(s.average_score, 0),
    'activeDays', coalesce(s.active_days, 0), 'weeklyQuizzes', coalesce(s.weekly_quizzes, 0),
    'weeklyAverageScore', coalesce(s.weekly_average_score, 0), 'lastQuizDate', s.last_quiz_date);
end $$;

create or replace function edubridge.api_my_attempts() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'quizId', quiz_id, 'quizTitle', quiz_title, 'topic', topic,
    'subject', subject, 'score', score, 'correctAnswers', correct_answers, 'totalQuestions', total_questions,
    'createdAt', created_at) order by created_at desc), '[]')
  from edubridge.quiz_attempts where user_id = edubridge.bj_uid()
$$;

-- No p_user: the caller's own. Someone who is hidden or disabled shows none, except to themselves and their moderators.
create or replace function edubridge.api_achievements(p_user uuid default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_user uuid := coalesce(p_user, edubridge.bj_uid());
begin
  if v_user is distinct from auth.uid()
     and not exists (select 1 from edubridge.user_profiles p where p.id = v_user and edubridge.bj_is_visible(p))
     and not coalesce(edubridge.bj_can_moderate(v_user::text), false) then
    return '[]';
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'achievementType', achievement_type, 'title', title,
    'description', description, 'icon', icon, 'earnedAt', earned_at, 'progress', progress, 'maxProgress', max_progress)
    order by earned_at desc) from edubridge.achievements where user_id = v_user), '[]');
end $$;

-- From the badge list (achievementId), copying its text as it is now, or a one-off with its own text.
create or replace function edubridge.api_award_achievement(p_user uuid, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c edubridge.achievement_catalog; a edubridge.achievements;
begin
  perform edubridge.bj_need('moderator');
  if not edubridge.bj_can_moderate(p_user::text) then perform edubridge.bj_fail(403, 'Not allowed'); end if;
  if p_data->>'achievementId' is not null then
    select * into c from edubridge.achievement_catalog where id = (p_data->>'achievementId')::uuid;
    if c.id is null then perform edubridge.bj_fail(400, 'achievementId does not match any catalog entry.'); end if;
  else
    c.achievement_type := p_data->>'achievementType'; c.title := p_data->>'title';
    c.description := p_data->>'description'; c.icon := p_data->>'icon';
    if c.achievement_type is null or c.title is null or c.description is null or c.icon is null then
      perform edubridge.bj_fail(400, 'achievementType, title, description, and icon are required when achievementId is omitted.');
    end if;
  end if;
  insert into edubridge.achievements (user_id, achievement_id, achievement_type, title, description, icon, progress, max_progress)
  values (p_user, c.id, c.achievement_type, c.title, c.description, c.icon, (p_data->>'progress')::int,
          coalesce((p_data->>'maxProgress')::int, c.max_progress))
  returning * into a;
  return jsonb_build_object('id', a.id, 'achievementType', a.achievement_type, 'title', a.title, 'description', a.description,
    'icon', a.icon, 'earnedAt', a.earned_at, 'progress', a.progress, 'maxProgress', a.max_progress);
end $$;

-- ---- Who may call what ----

do $$
declare f record;
begin
  for f in select p.oid::regprocedure sig, p.proname from pg_proc p
           where p.pronamespace = 'edubridge'::regnamespace and (p.proname like 'api\_%' or p.proname like 'bj\_%') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname like 'api\_%' then execute format('grant execute on function %s to authenticated', f.sig); end if;
    if f.proname in ('api_quiz', 'api_check_answer', 'api_leaderboard', 'api_achievements') then
      execute format('grant execute on function %s to anon', f.sig);
    end if;
  end loop;
end $$;

notify pgrst, 'reload schema';

-- To undo: drop view edubridge.bj_audit_comments cascade, then every edubridge function named api_* or bj_*.
-- No table or row is changed. The app needs these functions, so put its old version back first.
