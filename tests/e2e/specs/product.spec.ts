import { test, expect } from '@playwright/test';
import { expectHeader, trackPageErrors } from '../support';

// The sticker pack is a Stripe product with an embedded payment link. The test
// stops short of Stripe: it checks the page and that the buy link is there.
test('sticker pack page shows the product and its Stripe payment link', async ({ page }) => {
  const errors = trackPageErrors(page);
  const response = await page.goto('/products/sticker-pack-of-10');
  expect(response?.status()).toBe(200);

  await expect(page.getByRole('heading', { level: 1 })).not.toBeEmpty();
  await expect(
    page.locator('a[href*="stripe.com"], stripe-buy-button, iframe[src*="stripe.com"], script[src*="stripe.com"]').first(),
    'a Stripe payment link or button',
  ).toBeAttached();

  // Gallery images load.
  for (const img of await page.locator('main figure img').all()) {
    expect(await img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  }

  await expectHeader(page);
  expect(errors).toEqual([]);
});
