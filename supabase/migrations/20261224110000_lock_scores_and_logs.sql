-- Signed-in people could add quiz attempts with any score, write their own topic progress, edit
-- achievements they had earned, and anyone at all could write to the system log.
--
-- Only the quiz server writes these tables. It connects as postgres, which these rules don't apply to,
-- and no browser or api/ code writes them. So the write policies for ordinary people go. What people
-- and admins can read, and what admins could already change, stays the same. No rows are changed.
--
-- Undo:
--   grant insert, update, delete on edubridge.quiz_attempts, edubridge.user_topic_progress,
--     edubridge.achievements, edubridge.system_logs to anon;
--   grant insert, update, delete on edubridge.user_topic_progress, edubridge.achievements to authenticated;
--   grant insert, update on edubridge.system_logs to authenticated;
--   create policy "Users can insert their own quiz attempts" on edubridge.quiz_attempts
--     for insert with check (auth.uid() = user_id);
--   create policy "User progress is insertable by owner" on edubridge.user_topic_progress
--     for insert with check (auth.uid() = user_id);
--   create policy "User progress is updatable by owner" on edubridge.user_topic_progress
--     for update using (auth.uid() = user_id);
--   create policy "Users can update own achievements" on edubridge.achievements
--     for update using (auth.uid() = user_id);
--   create policy "Allow insert logs" on edubridge.system_logs for insert with check (true);

drop policy if exists "Users can insert their own quiz attempts" on edubridge.quiz_attempts;
drop policy if exists "User progress is insertable by owner" on edubridge.user_topic_progress;
drop policy if exists "User progress is updatable by owner" on edubridge.user_topic_progress;
drop policy if exists "Users can update own achievements" on edubridge.achievements;
drop policy if exists "Allow insert logs" on edubridge.system_logs;

-- Second lock, so a policy added by mistake later doesn't reopen this. Signed-in people keep the
-- quiz_attempts grants and the system_logs delete grant, because the admin policies need them.
revoke insert, update, delete on edubridge.quiz_attempts, edubridge.user_topic_progress,
  edubridge.achievements, edubridge.system_logs from anon;
revoke insert, update, delete on edubridge.user_topic_progress, edubridge.achievements from authenticated;
revoke insert, update on edubridge.system_logs from authenticated;
