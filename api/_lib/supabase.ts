import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { supabaseAnonKey, supabaseUrl } from './http.js';

let client: SupabaseClient<any, 'edubridge'> | undefined;

/** Anonymous client for public reads under RLS. */
export const supabase = new Proxy({} as SupabaseClient<any, 'edubridge'>, {
  get(_target, prop) {
    client ??= createClient<any, 'edubridge'>(supabaseUrl(), supabaseAnonKey(), {
      db: { schema: 'edubridge' },
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
      global: { headers: { 'X-Client-Info': 'edubridge-webapp' } },
    });
    const value = client[prop as keyof typeof client] as unknown;
    return typeof value === 'function' ? value.bind(client) : value;
  },
});
