import { expect, test as base, type Page } from '@playwright/test';
import { hasTestCredentials, login, seen } from './login';

/** Every page renders without a thrown error, at laptop and phone width, against the live quiz server. */
const test = base.extend<{ clean: void }>({
  clean: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await use();
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

// The quiz server sleeps when idle, so the first data can take a while.
const SLOW = { timeout: 45_000 };
test.setTimeout(120_000);

const heading = (page: Page, name: string | RegExp) => page.getByRole('heading', { name }).filter({ visible: true }).first();
const noSidewaysScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

const PUBLIC: [string, string | RegExp][] = [
  ['/', 'Learn a little every day'],
  ['/about', 'Learn a little every day'],
  ['/auth', 'Sign in'],
  ['/login', 'Sign in'],
  ['/privacy', 'Privacy Policy'],
  ['/terms', 'Terms of Service'],
  ['/api-docs', 'Authenticating (planned)'],
  ['/dashboard', 'Courses'],
  ['/leaderboard', 'Leaderboard'],
  ['/leaderboard/schools', 'Leaderboard'],
  ['/career-guidance', 'Career guidance'],
  ['/career-guidance/contribute', 'Suggest a career'],
  ['/education-pathway', 'Education pathway'],
  ['/rewards', 'Rewards'],
  ['/settings', 'Settings'],
  ['/settings/general', 'General'],
  ['/settings/account', 'Account'],
  ['/settings/app', 'App'],
  ['/more', 'More'],
];

for (const width of [1280, 375]) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 800 } });
    for (const [path, title] of PUBLIC) {
      test(`${path} renders for guests`, async ({ page }) => {
        await page.goto(path);
        await expect(heading(page, title)).toBeVisible();
        await noSidewaysScroll(page);
      });
    }
  });
}

for (const path of ['/profile', '/admin', '/admin/users', '/quiz/sains/abc/create']) {
  test(`${path} sends guests to sign in`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(`/auth?redirect=${encodeURIComponent(path)}`);
    await expect(heading(page, 'Sign in')).toBeVisible();
  });
}

test('a guest can open a course, a topic and a random quiz', async ({ page }) => {
  await page.goto('/dashboard');
  await seen(page, 'course').first().click(SLOW);
  await expect(page).toHaveURL(/\/quiz\/.+\/chapters$/);
  await seen(page, 'chapter').first().click(SLOW);
  await seen(page, 'topic').first().click();
  await expect(heading(page, 'Quizzes')).toBeVisible(SLOW);
  await page.reload();
  await expect(heading(page, 'Quizzes')).toBeVisible(SLOW);

  await page.goto('/dashboard');
  await page.getByRole('button', { name: 'Random quiz' }).first().click(SLOW);
  await expect(page).toHaveURL(/\/play\//, SLOW);
  await page.getByRole('button', { name: 'Start quiz' }).click(SLOW);
  await seen(page, 'option').first().click();
  await page.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(page.getByText(/^(Correct!|Not quite|Answer saved)$/)).toBeVisible(SLOW);
  await page.getByRole('button', { name: 'Leave quiz' }).click();
  await page.getByRole('button', { name: 'Leave', exact: true }).click();
  await expect(page).not.toHaveURL(/\/play\//);
});

test('career and pathway details open', async ({ page }) => {
  await page.goto('/career-guidance');
  await seen(page, 'career').first().click();
  await expect(heading(page, 'Must learn')).toBeVisible();
  await page.goto('/education-pathway');
  await seen(page, 'pathway').first().click();
  await expect(heading(page, /^Pre-University/)).toBeVisible();
});

test('language and theme can be switched', async ({ page }) => {
  await page.goto('/settings/general');
  await page.getByRole('button', { name: 'Bahasa Melayu' }).click();
  await expect(heading(page, 'Umum')).toBeVisible();
  await page.getByRole('button', { name: 'Gelap' }).click();
  await page.reload();
  await expect(heading(page, 'Umum')).toBeVisible();
});

test.describe('signed in', () => {
  test.skip(!hasTestCredentials(), 'E2E_TEST_EMAIL/E2E_TEST_PASSWORD not set');
  test.beforeEach(({ page }) => login(page));

  test('the dashboard and profile load, and admin stays closed', async ({ page }) => {
    await expect(heading(page, 'Courses')).toBeVisible();
    await page.goto('/profile');
    await expect(page.getByText('Total XP').filter({ visible: true })).toBeVisible(SLOW);
    await page.goto('/admin');
    await expect(heading(page, 'No access')).toBeVisible(SLOW);
  });
});
