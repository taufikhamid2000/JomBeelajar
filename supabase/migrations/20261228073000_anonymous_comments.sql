-- Anonymous comments must not say who wrote them.
--
-- Deploy the app version that calls my_comment_ids() first: older versions read user_id and would stop
-- showing comments until reloaded.
--
-- Undo (names already removed can't be restored):
--   drop trigger anonymous_comment on edubridge.career_comments;
--   drop trigger anonymous_comment on edubridge.pathway_comments;
--   drop function edubridge.strip_anonymous_author();
--   drop function edubridge.my_comment_ids();
--   grant select on edubridge.career_comments, edubridge.pathway_comments to anon, authenticated;

begin;

-- 1. The database drops the name too, whatever the app sends.
create or replace function edubridge.strip_anonymous_author() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.is_anonymous then new.author_name := 'Anonymous'; end if;
  return new;
end $$;
revoke all on function edubridge.strip_anonymous_author() from public, anon, authenticated;

drop trigger if exists anonymous_comment on edubridge.career_comments;
create trigger anonymous_comment before insert or update on edubridge.career_comments
  for each row execute function edubridge.strip_anonymous_author();
drop trigger if exists anonymous_comment on edubridge.pathway_comments;
create trigger anonymous_comment before insert or update on edubridge.pathway_comments
  for each row execute function edubridge.strip_anonymous_author();

-- 2. Remove the names already saved.
update edubridge.career_comments set author_name = 'Anonymous' where is_anonymous and author_name <> 'Anonymous';
update edubridge.pathway_comments set author_name = 'Anonymous' where is_anonymous and author_name <> 'Anonymous';

-- 3. Nobody can read which account wrote a comment. People still find their own through this function.
create or replace function edubridge.my_comment_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select id from edubridge.career_comments where user_id = (select auth.uid())
  union all
  select id from edubridge.pathway_comments where user_id = (select auth.uid())
$$;
revoke all on function edubridge.my_comment_ids() from public, anon, authenticated;
grant execute on function edubridge.my_comment_ids() to authenticated;

revoke select on edubridge.career_comments, edubridge.pathway_comments from anon, authenticated;
grant select (id, career_id, author_name, comment, is_anonymous, created_at, updated_at)
  on edubridge.career_comments to anon, authenticated;
grant select (id, pathway_id, author_name, comment, is_anonymous, created_at, updated_at)
  on edubridge.pathway_comments to anon, authenticated;

commit;

notify pgrst, 'reload schema';
