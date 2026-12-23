import type { Session } from '@supabase/supabase-js';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { clearSessionCookies } from './jomId';
import { clearQueryCache } from './query';
import { supabase } from './supabase';

type AuthCtx = {
  session: Session | null;
  loading: boolean;
  isAnonymous: boolean;
  email: string | null;
  signIn: (email: string, password: string) => Promise<string | null>;
  /** Returns an error, or "notice:confirm" when the email must be confirmed first. */
  signUp: (email: string, password: string, fullName: string) => Promise<string | null>;
  /** Anonymous sign-in, so anyone can try the app without an account. */
  signInDemo: () => Promise<string | null>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const userId = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (alive) setSession(data.session);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoading(false);
      });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      // Never show one account's (or a guest's) data to the next.
      const id = s?.user.id ?? null;
      if (userId.current !== undefined && userId.current !== id) clearQueryCache();
      userId.current = id;
      setSession(s);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    return error ? error.message : null;
  }, []);

  const signUp = useCallback(async (email: string, password: string, fullName: string) => {
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { full_name: fullName.trim() } } });
    if (error) return error.message;
    return data.session ? null : 'notice:confirm';
  }, []);

  const signInDemo = useCallback(async () => {
    const { error } = await supabase.auth.signInAnonymously();
    return error ? error.message : null;
  }, []);

  const signOut = useCallback(async () => {
    // The cookie is shared by every Jom app and only cleared once the server answers, so a slow or
    // failed request must not leave this browser signed in.
    await Promise.race([supabase.auth.signOut().catch(() => {}), new Promise((resolve) => setTimeout(resolve, 3000))]);
    clearSessionCookies();
    setSession(null);
  }, []);

  const value = useMemo<AuthCtx>(
    () => ({
      session,
      loading,
      isAnonymous: Boolean(session?.user?.is_anonymous),
      email: session?.user?.email ?? null,
      signIn,
      signUp,
      signInDemo,
      signOut,
    }),
    [session, loading, signIn, signUp, signInDemo, signOut],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth outside AuthProvider');
  return v;
}
