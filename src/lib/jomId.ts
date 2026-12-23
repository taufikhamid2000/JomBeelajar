/**
 * Jom ID (shared login across *.taufikhamid.com): cookie options and portal links.
 *
 * Same behaviour as the other Jom apps' `cookie-options.ts` and `jom-id.ts`. Differences from the
 * Next.js copies: this is an Expo app, so there is no Vercel env flag. "Shared" is decided by the
 * host alone, which is equivalent because a browser rejects a `.taufikhamid.com` cookie on any
 * other host (localhost, previews, *.vercel.app), and those fall back to host-only cookies.
 * Per-app value: nothing here, the return origin comes from `window.location`.
 */

/** Parent domain every Jom app lives under. The leading dot means this domain and all subdomains. */
export const JOM_ID_COOKIE_DOMAIN = '.taufikhamid.com';
export const JOM_ID_PORTAL = 'https://jomid.taufikhamid.com';

/** Where you land after Jom ID sends you back. */
export const DEFAULT_POST_LOGIN_PATH = '/dashboard';

/** True when the session cookie for this host should live on `.taufikhamid.com`. */
export function isJomSharedCookieHost(host?: string | null): boolean {
  const h = (host ?? '').split(':')[0].toLowerCase();
  return h === 'taufikhamid.com' || h.endsWith('.taufikhamid.com');
}

export type JomCookieOptions = { domain?: string; path: string; sameSite: 'lax'; secure: boolean };

/** Cookie options for the Supabase browser client. `https` marks host-only cookies Secure when served over https. */
export function jomCookieOptions(host?: string | null, https = false): JomCookieOptions {
  return isJomSharedCookieHost(host)
    ? { domain: JOM_ID_COOKIE_DOMAIN, path: '/', sameSite: 'lax', secure: true }
    : { path: '/', sameSite: 'lax', secure: https };
}

/** Only same-origin relative paths, so a redirect parameter cannot become an open redirect. */
export function safePostLoginPath(redirect?: string | null): string {
  if (!redirect || !redirect.startsWith('/') || redirect.startsWith('//')) return DEFAULT_POST_LOGIN_PATH;
  // Browsers treat "\\" like "/" and strip control characters, so "/\\evil.com" would leave the site.
  return /[\\\u0000-\u0020\u007f]/.test(redirect) ? DEFAULT_POST_LOGIN_PATH : redirect;
}

/** "Continue with Jom ID": the portal signs you in, then sends you back to `origin + path`. */
export const jomIdContinueHref = (origin: string, redirect?: string | null) =>
  `${JOM_ID_PORTAL}/continue?next=${encodeURIComponent(origin + safePostLoginPath(redirect))}`;

export const jomIdSignupHref = (origin: string, redirect?: string | null) =>
  `${JOM_ID_PORTAL}/signup?next=${encodeURIComponent(origin + safePostLoginPath(redirect))}`;

export const JOM_ID_FORGOT_URL = `${JOM_ID_PORTAL}/forgot-password`;
export const JOM_ID_PROFILE_URL = `${JOM_ID_PORTAL}/profile`;

/**
 * Once per browser: expire host-only `sb-*` cookies from before Jom ID, which would shadow the
 * shared one. Without a Domain attribute this never touches the `.taufikhamid.com` cookie.
 */
export function clearLegacyHostCookies(): void {
  if (!isJomSharedCookieHost(window.location.hostname) || /(?:^|; )jomid-shared=1/.test(document.cookie)) return;
  for (const pair of document.cookie.split('; ')) {
    const name = pair.split('=')[0];
    if (name.startsWith('sb-')) document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax; Secure`;
  }
  document.cookie = 'jomid-shared=1; Max-Age=31536000; Path=/; SameSite=Lax; Secure';
}

/** Expires this browser's session cookies with the attributes they were written with. */
export function clearSessionCookies(): void {
  if (typeof document === 'undefined') return;
  const { domain, path } = jomCookieOptions(window.location.hostname);
  for (const pair of document.cookie.split('; ')) {
    const name = pair.split('=')[0];
    if (name.startsWith('sb-')) document.cookie = `${name}=; Max-Age=0; Path=${path}${domain ? `; Domain=${domain}` : ''}`;
  }
}
