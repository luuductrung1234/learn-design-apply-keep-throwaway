// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
import { test, expect, noSidewaysScroll } from './fixtures.mjs';

const APPS = [
  ['night-sushi-market', 'Chợ Sushi Đêm', '#title h1'],
  ['shaken-raft-v1', 'Chiếc Bè', '#grid button'],
  ['shaken-raft-v2', 'Chiếc Bè', '#grid button'],
  ['unfound-galaxy', 'Thiên Hà Độc Bản', '#hand0'],
];

test('lists every app with its title and description', async ({ page }) => {
  await page.goto('/');
  const cards = page.locator('#apps a');
  await expect(cards).toHaveCount(APPS.length);
  for (const [i, [folder, title]] of APPS.entries()) {
    await expect(cards.nth(i).locator('.folder')).toHaveText(folder);
    await expect(cards.nth(i).locator('h2')).toHaveText(title);
    await expect(cards.nth(i).locator('h2')).toHaveAttribute('lang', 'vi');
    await expect(cards.nth(i).locator('p')).not.toBeEmpty();
  }
  await expect(page.getByRole('status')).toBeEmpty();
  await noSidewaysScroll(page);
});

for (const [folder, title, ready] of APPS) {
  test(`the card of ${folder} opens the app`, async ({ page }) => {
    await page.goto('/');
    await page.locator('#apps a', { hasText: folder }).click();
    await expect(page).toHaveURL(new RegExp(`/${folder}/$`));
    await expect(page).toHaveTitle(title);
    await expect(page.locator(ready).first()).toBeAttached();
    await noSidewaysScroll(page);
  });
}

test('says so when the app list cannot be loaded', async ({ page }) => {
  page.expectedErrors.push(/JSON/);
  await page.route('**/apps.json', (route) => route.fulfill({ body: 'not json' }));
  await page.goto('/');
  await expect(page.getByRole('status')).toHaveText('Could not load the app list. Please reload the page.');
});
