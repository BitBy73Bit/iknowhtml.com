import { test, expect } from '@playwright/test';

test('lists submissions ranked by votes', async ({ page }) => {
  await page.goto('/leaderboard');
  const items = page.locator('main ol > li');
  expect(await items.count()).toBeGreaterThan(0);

  // Upvote preloads the tallies with JS after the page loads; wait for all of them.
  await expect.poll(async () =>
    (await page.locator('main ol .upvote-tally').allInnerTexts()).every((t) => /^-?\d+$/.test(t.trim())),
  ).toBe(true);

  // Each row: "#<rank> <title link> {<tally>}", ranks in order, tallies never rising.
  const rows = await items.allInnerTexts();
  const tallies = rows.map((row, i) => {
    const m = row.trim().match(/^#(\d+)\s+.+\{(-?\d+)\}$/s);
    expect(m, `row ${i + 1}: "${row}"`).not.toBeNull();
    expect(Number(m![1])).toBe(i + 1);
    return Number(m![2]);
  });
  for (let i = 1; i < tallies.length; i++) {
    expect(tallies[i], `rank ${i + 1} has no more votes than rank ${i}`).toBeLessThanOrEqual(tallies[i - 1]);
  }
});

test('a leaderboard entry opens its card', async ({ page }) => {
  await page.goto('/leaderboard');
  const first = page.locator('main ol > li a').first();
  const title = (await first.innerText()).trim();
  await first.click();
  await expect(page).toHaveURL(/\/s\/[^/]+$/);
  await expect(page.locator('main article p a').first()).toHaveText(`{${title}}`);
});
