-- Two gaps. Anyone, signed in or not, could read answers.is_correct. And people could update every column
-- of a quiz they made, or insert one already verified, and so earn XP from a quiz nobody had checked.
--
-- The quiz server connects as postgres, so these rules don't apply to it: playing, checking, creating
-- and editing quizzes, and the staff review screens, all go through it. Admins keep their direct access,
-- and people can still delete a quiz they made. No rows are changed.
--
-- Deploy the app version that reads /api/quiz/<id>/author on the staff review screens first.
--
-- Undo:
--   grant select, insert, update, delete on edubridge.answers to anon;
--   grant insert, update, delete on edubridge.quizzes to anon;
--   grant update on edubridge.quizzes to authenticated;
--   create policy "Allow public read access to answers" on edubridge.answers for select using (true);
--   create policy quiz_creators_can_update on edubridge.quizzes
--     for update using (created_by = (auth.uid())::text);
--   drop policy quizzes_insert_admin on edubridge.quizzes;
--   create policy quizzes_insert_own_or_admin on edubridge.quizzes for insert to authenticated
--     with check ((coalesce((select auth.jwt() ->> 'is_anonymous'), 'false') = 'false'
--       and created_by = (select auth.uid())::text) or (select edubridge.is_current_user_admin()));

-- Admins still read answers through answers_admin_write.
drop policy if exists "Allow public read access to answers" on edubridge.answers;
revoke select, insert, update, delete on edubridge.answers from anon;

drop policy if exists quiz_creators_can_update on edubridge.quizzes;
drop policy if exists quizzes_insert_own_or_admin on edubridge.quizzes;
drop policy if exists quizzes_insert_admin on edubridge.quizzes;
create policy quizzes_insert_admin on edubridge.quizzes for insert to authenticated
  with check ((select edubridge.is_current_user_admin()));
revoke insert, update, delete on edubridge.quizzes from anon;
revoke update on edubridge.quizzes from authenticated;
