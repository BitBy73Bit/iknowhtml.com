import { test, expect } from '@playwright/test';
import { IS_PROD, tally } from '../support';

// Votes are anonymous (Upvote's requireLogin is off), one per visitor, and can't
// be taken back. Each test runs in a fresh browser, so it's a new visitor.
test.skip(IS_PROD, 'Writes votes: local DDEV copy only');

test('upvoting adds one to the tally, and it sticks', async ({ page }) => {
  await page.goto('/');
  const before = await tally(page);
  await page.locator('.upvote-upvote').click();
  await expect.poll(() => tally(page)).toBe(before + 1);

  await page.reload();
  expect(await tally(page)).toBe(before + 1);
});

test('downvoting takes one off the tally', async ({ page }) => {
  await page.goto('/');
  const before = await tally(page);
  await page.locator('.upvote-downvote').click();
  await expect.poll(() => tally(page)).toBe(before - 1);
});
