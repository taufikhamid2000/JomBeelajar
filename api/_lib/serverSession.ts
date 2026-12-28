import { sessionClient } from './http.js';

/**
 * Reads the Supabase session from request cookies (server-side only) and
 * returns the access token to call the database as that person.
 *
 * AUTHORIZATION NOTE: this only proves the caller is authenticated. Roles are
 * enforced by the edubridge.api_* functions. Routes that use the admin key
 * (admin/users, admin/make-admin, admin/quizzes/verify,
 * admin/migrations) must use requireAdmin() from './requireAdmin.js'.
 */
export async function getSessionToken(): Promise<string | null> {
  const supabaseServer = await sessionClient();

  // Verify the JWT with Supabase Auth before trusting the cookie session.
  const {
    data: { user },
  } = await supabaseServer.auth.getUser();
  if (!user) return null;

  const {
    data: { session },
  } = await supabaseServer.auth.getSession();

  return session?.access_token ?? null;
}
