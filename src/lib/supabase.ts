import AsyncStorage from '@react-native-async-storage/async-storage';
import { createBrowserClient } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import { fetchWithTimeout } from './fetchTimeout';
import { clearLegacyHostCookies, jomCookieOptions } from './jomId';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const isConfigured = Boolean(url && anonKey);

// Static web export renders once in Node where there is no window or storage.
const isServer = Platform.OS === 'web' && typeof window === 'undefined';

const isWeb = Platform.OS === 'web' && !isServer;

if (isWeb) clearLegacyHostCookies();

/**
 * Web uses cookies, like the other Jom apps (same @supabase/ssr client, same cookie names), so a
 * Jom ID login on any *.taufikhamid.com app signs you in here too. Android and iOS have no shared
 * cookie jar and keep their session in AsyncStorage.
 */
export const supabase: SupabaseClient<any, 'edubridge'> = isWeb
  ? (createBrowserClient<any, 'edubridge'>(url || 'http://localhost', anonKey || 'missing', {
      cookieOptions: jomCookieOptions(window.location.hostname, window.location.protocol === 'https:'),
      auth: { detectSessionInUrl: false },
      global: { fetch: fetchWithTimeout },
      db: { schema: 'edubridge' },
    }) as unknown as SupabaseClient<any, 'edubridge'>)
  : createClient<any, 'edubridge'>(url || 'http://localhost', anonKey || 'missing', {
      auth: {
        storage: isServer ? undefined : AsyncStorage,
        persistSession: !isServer,
        autoRefreshToken: !isServer,
        detectSessionInUrl: false,
      },
      global: { fetch: fetchWithTimeout },
      db: { schema: 'edubridge' },
    });

export const PORTFOLIO_URL = 'https://taufikhamid.com';
