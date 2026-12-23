import { defineConfig, devices } from '@playwright/test';

/**
 * Renders the exported app in a browser: run `npx expo export -p web` first. CI does this in
 * .github/workflows/e2e.yml. E2E_BASE_URL points it at a deployment instead.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: 'list',
  use: { baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000', trace: 'on-first-retry', locale: 'en-MY' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: process.env.E2E_BASE_URL ? undefined : { command: 'npx tsx e2e/serve.ts', url: 'http://localhost:3000', reuseExistingServer: false },
});
