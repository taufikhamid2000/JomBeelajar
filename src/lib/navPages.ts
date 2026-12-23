import type { IconName } from '@/components/ui';

/**
 * Pages in sidebar order. Ids double as keys into the `nav` strings. `tab`: on the phone's bottom
 * bar. `main`: listed with the tabs in the sidebar, and under More on phones. `staff`: only for
 * people who moderate. `external`: opens in a new tab.
 */
export type NavId = 'learn' | 'leaderboard' | 'career' | 'pathway' | 'rewards' | 'profile' | 'admin' | 'settings' | 'about' | 'research' | 'privacy' | 'terms' | 'apiDocs';
export type NavPage = { id: NavId; href: string; icon: IconName; tab?: boolean; main?: boolean; staff?: boolean; external?: boolean };

export const NAV_PAGES: NavPage[] = [
  { id: 'learn', href: '/dashboard', icon: 'book-outline', tab: true },
  { id: 'leaderboard', href: '/leaderboard', icon: 'trophy-outline', tab: true },
  { id: 'career', href: '/career-guidance', icon: 'compass-outline', tab: true },
  { id: 'profile', href: '/profile', icon: 'person-outline', tab: true },
  { id: 'pathway', href: '/education-pathway', icon: 'school-outline', main: true },
  { id: 'rewards', href: '/rewards', icon: 'gift-outline', main: true },
  { id: 'admin', href: '/admin', icon: 'shield-checkmark-outline', main: true, staff: true },
  { id: 'settings', href: '/settings', icon: 'settings-outline', main: true },
  { id: 'about', href: '/about', icon: 'information-circle-outline' },
  { id: 'research', href: '/docs/JomBeelajar%20Research.pdf', icon: 'document-text-outline', external: true },
  { id: 'privacy', href: '/privacy', icon: 'lock-closed-outline' },
  { id: 'terms', href: '/terms', icon: 'reader-outline' },
  { id: 'apiDocs', href: '/api-docs', icon: 'code-slash-outline' },
];

/** Pages listed on the More tab. */
export const MORE_PAGES = NAV_PAGES.filter((p) => !p.tab);

/** The longest matching href wins. Quizzes belong to Learn, and schools to the leaderboard. */
export function activePage(path: string): NavPage | undefined {
  const p = path.replace(/^\/quiz\//, '/dashboard/').replace(/^\/schools\//, '/leaderboard/');
  return NAV_PAGES.filter((n) => p === n.href || p.startsWith(`${n.href}/`)).sort((a, b) => b.href.length - a.href.length)[0];
}
