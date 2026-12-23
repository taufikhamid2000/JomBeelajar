import { useAuth } from './auth';
import { derivePermissions } from './permissions';
import { unwrap, useQuery } from './query';
import { supabase } from './supabase';

/** What the signed-in person may do. Only decides what to show: the API and RLS enforce it. */
export function usePermissions() {
  const { session, isAnonymous } = useAuth();
  const id = isAnonymous ? undefined : session?.user.id;
  return useQuery(id ? `role:${id}` : null, async () => {
    const [role, profile] = await Promise.all([
      supabase.from('user_roles').select('role').eq('user_id', id).limit(1).then(unwrap),
      supabase.from('user_profiles').select('school_role').eq('id', id).limit(1).then(unwrap),
    ]);
    return derivePermissions(role[0]?.role, profile[0]?.school_role);
  });
}
