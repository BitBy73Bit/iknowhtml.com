import { randomUUID } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import { IS_PROD, MAILPIT, craft, sql, trackPageErrors } from '../support';

// The submit form saves a disabled Submissions entry through Guest Entries, after
// the submissions-checker plugin has verified the hCaptcha. A Triggers rule then
// emails the admin. Locally that email goes to Mailpit (config/app.php).
//
// hCaptcha: .env must hold hCaptcha's test keys (see tests/e2e/README.md). The
// server then accepts hCaptcha's published test token, so the test puts that in
// the form instead of solving the widget.
const HCAPTCHA_TEST_SITE_KEY = '10000000-ffff-ffff-ffff-000000000001';
const HCAPTCHA_TEST_TOKEN = '10000000-aaaa-bbbb-cccc-000000000001';

test.skip(IS_PROD, 'Creates entries: local DDEV copy only');

async function passCaptcha(page: Page): Promise<void> {
  const siteKey = await page.locator('.h-captcha').getAttribute('data-sitekey');
  expect(siteKey, 'set HCAPTCHA_SITE_KEY/HCAPTCHA_SECRET_KEY in .env to the test keys').toBe(HCAPTCHA_TEST_SITE_KEY);
  // The widget adds the response field once its script loads; add it ourselves if
  // it hasn't, so a slow third-party script can't fail the test.
  await page.waitForSelector('[name="h-captcha-response"]', { state: 'attached', timeout: 15_000 }).catch(() => null);
  await page.locator('form').evaluate((form, token) => {
    let field = form.querySelector<HTMLTextAreaElement>('[name="h-captcha-response"]');
    if (!field) {
      field = document.createElement('textarea');
      field.name = 'h-captcha-response';
      field.hidden = true;
      form.appendChild(field);
    }
    field.value = token;
  }, HCAPTCHA_TEST_TOKEN);
}

function entryByTitle(title: string): { id: number; enabled: number } | null {
  const row = sql(`select el.id, el.enabled from elements el join elements_sites es on es.elementId = el.id where es.title = '${title}' and el.dateDeleted is null and el.draftId is null and el.revisionId is null limit 1`);
  if (!row) return null;
  const [id, enabled] = row.split('\t').map(Number);
  return { id, enabled };
}

const created: string[] = [];
test.afterAll(() => {
  for (const title of created) {
    const entry = entryByTitle(title);
    if (entry) craft('elements/delete', String(entry.id), '--hard');
  }
});

test('a submission is saved for review and the admin is emailed', async ({ page }) => {
  const errors = trackPageErrors(page);
  const title = `E2E TEST ${randomUUID().slice(0, 8)}`;
  created.push(title);
  const startedAt = Date.now();

  await page.goto('/submit');
  await page.getByLabel('I Know H.T.M.L').fill(title);
  await page.getByLabel(/Wordplay tag line/).fill('Written by the end-to-end tests');
  await page.getByLabel(/Your name/).fill('E2E Tester');
  await page.getByLabel(/Email/).fill('e2e@example.test');
  await passCaptcha(page);
  await page.getByRole('button', { name: 'Submit' }).click();

  await expect(page).toHaveURL(/\/submit\/success$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("That's a good 'un");

  // Saved, but not published until reviewed.
  const entry = entryByTitle(title);
  expect(entry, 'entry saved').not.toBeNull();
  expect(entry!.enabled).toBe(0);

  // The admin notification, caught by Mailpit.
  craft('queue/run');
  await expect.poll(async () => {
    const { messages = [] } = await (await fetch(`${MAILPIT}/api/v1/messages?limit=20`)).json();
    return messages.filter((m: { Created: string }) => Date.parse(m.Created) >= startedAt - 2_000).length;
  }, { timeout: 20_000, message: 'admin notification in Mailpit' }).toBeGreaterThan(0);

  expect(errors).toEqual([]);
});

test('without a captcha the submission is refused', async ({ page }) => {
  const title = `E2E TEST ${randomUUID().slice(0, 8)}`;
  created.push(title);

  await page.goto('/submit');
  await page.getByLabel('I Know H.T.M.L').fill(title);
  await page.getByRole('button', { name: 'Submit' }).click();

  await expect(page).toHaveURL(/\/submit$/);
  await expect(page.getByText('Invalid captcha response. Please try again.')).toBeVisible();
  // What was typed is kept.
  await expect(page.getByLabel('I Know H.T.M.L')).toHaveValue(title);
  expect(entryByTitle(title)).toBeNull();
});
