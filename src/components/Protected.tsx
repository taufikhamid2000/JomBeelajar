import { Redirect, usePathname } from 'expo-router';
import React from 'react';
import { useAuth } from '@/lib/auth';

/** Screens that need an account. Guests sign in first, then come back here. */
export function Protected({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  const path = usePathname();
  if (!session) return <Redirect href={`/auth?redirect=${encodeURIComponent(path)}` as never} />;
  return <>{children}</>;
}
