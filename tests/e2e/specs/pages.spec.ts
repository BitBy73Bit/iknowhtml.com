import { test, expect } from '@playwright/test';
import { expectHeader, trackPageErrors } from '../support';

// Every page in the header loads, has its heading and the shared header.
const PAGES = [
  { path: '/why', heading: 'What the!?..' },
  { path: '/leaderboard', heading: 'Leaderboard' },
  { path: '/submit', heading: 'Submissions' },
  { path: '/submit/success', heading: "That's a good 'un" },
];

for (const { path, heading } of PAGES) {
  test(`${path} loads`, async ({ page }) => {
    const errors = trackPageErrors(page);
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    await expectHeader(page);
    expect(errors).toEqual([]);
  });
}

test('header links go to their pages', async ({ page }) => {
  await page.goto('/why');
  await page.locator('header nav').getByRole('link', { name: 'Leaderboard', exact: true }).click();
  await expect(page).toHaveURL(/\/leaderboard$/);
  await page.locator('header nav').getByRole('link', { name: 'Submit', exact: true }).click();
  await expect(page).toHaveURL(/\/submit$/);
});

test('an unknown URL is a 404', async ({ page }) => {
  const response = await page.goto('/this-page-does-not-exist');
  expect(response?.status()).toBe(404);
});
