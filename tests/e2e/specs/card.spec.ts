import { test, expect } from '@playwright/test';
import { expectHeader, trackPageErrors } from '../support';

// The home page sends you to a random submission card.
test('home redirects to a submission card', async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto('/');
  await expect(page).toHaveURL(/\/s\/[^/]+$/);

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/I know H\.T\.M\.L/i);
  // The submission title, in braces, linking to its own page.
  const title = page.locator('main article p a').first();
  await expect(title).toHaveText(/^\s*\{.+\}\s*$/);
  await expect(title).toHaveAttribute('href', page.url());

  // The card image actually loads.
  const img = page.locator('main figure img').first();
  await expect(img).toBeVisible();
  expect(await img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);

  // Voting controls.
  await expect(page.locator('.upvote-upvote')).toHaveCount(1);
  await expect(page.locator('.upvote-downvote')).toHaveCount(1);
  await expect(page.locator('.upvote-tally').first()).toHaveText(/^\s*-?\d+\s*$/);

  await expectHeader(page);
  expect(errors).toEqual([]);
});

test('"Give me another" loads another card', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Give me another' }).click();
  await expect(page).toHaveURL(/\/s\/[^/]+$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/I know H\.T\.M\.L/i);
});
