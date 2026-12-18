import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, type Page } from '@playwright/test';
import { IS_PROD } from './playwright.config';

export const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const MAILPIT = process.env.MAILPIT_URL ?? 'http://iknowhtml.com.ddev.site:8025';

export { IS_PROD };

/** Collects uncaught JS errors on the page; assert it's empty at the end of a test. */
export function trackPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

/** The header every page shares. */
export async function expectHeader(page: Page): Promise<void> {
  const nav = page.locator('header nav');
  for (const [name, href] of [
    ['Why?', '/why'],
    ['Leaderboard', '/leaderboard'],
    ['Stickers', '/products/sticker-pack-of-10'],
    ['Submit', '/submit'],
  ]) {
    await expect(nav.getByRole('link', { name, exact: true })).toHaveAttribute('href', href);
  }
}

/** Runs SQL in the local DDEV database. */
export function sql(query: string): string {
  return execFileSync('ddev', ['mysql', '-N', '-e', query], { cwd: PROJECT_ROOT, encoding: 'utf8' }).trim();
}

/** Runs a Craft console command in DDEV. */
export function craft(...args: string[]): string {
  return execFileSync('ddev', ['exec', 'php', 'craft', ...args], { cwd: PROJECT_ROOT, encoding: 'utf8' });
}

/**
 * The tally next to a submission's vote buttons, as a number. Upvote fills it in
 * with JS after the page loads (preload), so wait until it's a number.
 */
export async function tally(page: Page): Promise<number> {
  const el = page.locator('.upvote-tally').first();
  await expect(el).toHaveText(/^\s*-?\d+\s*$/);
  return Number((await el.innerText()).trim());
}
