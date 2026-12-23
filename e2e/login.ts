import type { Page } from '@playwright/test';

/**
 * A dedicated test account, never committed: E2E_TEST_EMAIL and E2E_TEST_PASSWORD are GitHub
 * Actions secrets. Signed-in tests skip themselves when they are not set.
 */
export const hasTestCredentials = () => Boolean(process.env.E2E_TEST_EMAIL && process.env.E2E_TEST_PASSWORD);

export async function login(page: Page) {
  await page.goto('/auth');
  await page.getByLabel('Email', { exact: true }).fill(process.env.E2E_TEST_EMAIL!);
  await page.getByLabel('Password', { exact: true }).fill(process.env.E2E_TEST_PASSWORD!);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL((url) => url.pathname === '/dashboard');
}

/** Screens stay mounted behind the one on show, marked inert, so skip those. */
export const seen = (page: Page, testId: string) => page.locator(`[data-testid="${testId}"]:not([inert] *)`);
