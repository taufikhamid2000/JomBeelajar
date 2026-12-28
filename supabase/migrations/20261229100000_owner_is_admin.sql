-- The service owner of the Jom apps (jomid.owners, kept in Jom ID) is an admin here. The only admin row belonged to an
-- account that no longer exists, so nobody could open the staff area. Idempotent.
insert into edubridge.user_roles (user_id, role)
select o.user_id, 'admin' from jomid.owners o
on conflict (user_id) do update set role = 'admin', updated_at = now();

-- For Jom ID's Admin page: quizzes nobody has reviewed yet. Undo: drop function if exists edubridge.jomid_waiting_jombeelajar();
create or replace function edubridge.jomid_waiting_jombeelajar() returns integer
language sql stable security invoker set search_path = '' as $$
  select count(*)::int from edubridge.quizzes q where not coalesce(q.verified, false) and coalesce(btrim(q.verification_feedback), '') = ''
$$;
revoke all on function edubridge.jomid_waiting_jombeelajar() from public, anon, authenticated, service_role;
