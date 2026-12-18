import { defineConfig, devices } from '@playwright/test';

export const BASE_URL = process.env.BASE_URL ?? 'http://iknowhtml.com.ddev.site:33000';
export const IS_PROD = ['iknowhtml.com', 'www.iknowhtml.com'].includes(new URL(BASE_URL).hostname);

// Voting and submitting write to the database, so the suite is for the local
// DDEV copy. Against production only the read-only specs run, and only when
// asked for explicitly.
if (IS_PROD && process.env.E2E_ALLOW_PROD !== '1') {
  throw new Error(`Refusing to run against production (${BASE_URL}). Set E2E_ALLOW_PROD=1 for the read-only checks.`);
}

export default defineConfig({
  testDir: './specs',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  reporter: [['list']],
  use: {
    baseURL: BASE_URL,
    ignoreHTTPSErrors: true,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
});
