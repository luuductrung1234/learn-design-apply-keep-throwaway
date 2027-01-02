// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Reading, forging and collecting cards, and the settings.
import { test, expect, until, noSidewaysScroll, musicState } from './fixtures.mjs';
import { openGalaxy, setMatch, pickTwo, handCard } from './galaxy.mjs';

test('reads a card, admires it and keeps it in the museum', async ({ page, isMobile }) => {
  await openGalaxy(page);
  await setMatch(page, { hand: [[{ name: 'Lá Thử Nghiệm' }], []] });
  await handCard(page, 0).click();
  await expect(page.locator('#info h3')).toHaveText('Lá Thử Nghiệm');
  await expect(page.locator('#sheet')).toBeVisible({ visible: isMobile }); // phones open a dialog
  await page.locator('#a-view').click();
  await expect(page.locator('#view')).toBeVisible();
  await expect(page.locator('#viewN')).toContainText('Mã ');
  await page.locator('#view').getByRole('button', { name: 'Đóng' }).click();
  await page.locator('#a-keep').click();
  await expect(page.locator('#a-keep')).toHaveText('Đã có trong bảo tàng');
  await expect(page.locator('#museum .card')).toHaveCount(1);
});

test('forges new cards and keeps one', async ({ page }) => {
  await openGalaxy(page);
  await page.locator('#print').click();
  await expect(page.locator('#gallery .card')).toHaveCount(6);
  await expect(page.locator('#labN')).toContainText('đã chế tạo');
  await page.locator('#gallery [data-keep="0"]').click();
  await expect(page.locator('#gallery [data-keep="0"]')).toHaveText('Đã cất');
  await expect(page.locator('#museum .card')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('#musN')).toContainText('1 lá');
  await page.locator('#museum [data-view="0"]').click();
  await expect(page.locator('#view')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.locator('#museum [data-drop="0"]').click();
  await expect(page.locator('#museum .card')).toHaveCount(0);
  await expect(page.locator('#musN')).toContainText('Chưa có lá nào.');
  await noSidewaysScroll(page);
});

test('rebuilds the same card from its code', async ({ page }) => {
  await openGalaxy(page);
  await page.locator('#code').fill('K7Q2-9XMA-4BTR');
  await page.locator('#load').click();
  await expect(page.locator('#gallery .card')).toHaveCount(1);
  const name = await page.locator('#gallery h3').textContent();
  await page.reload();
  await page.locator('#code').fill('k7q2-9xma-4btr');
  await page.locator('#load').click();
  await expect(page.locator('#gallery h3')).toHaveText(name);
  await page.locator('#code').fill('nope');
  await page.locator('#load').click();
  await expect(page.locator('#labN')).toContainText('Mã chưa đúng.');
});

test('turns the music off and remembers it', async ({ page }) => {
  await openGalaxy(page);
  await pickTwo(page);
  await expect.poll(() => musicState(page)).toBe('running');
  await page.locator('#open').click();
  await page.locator('#music').uncheck();
  await until(page, async () => (await musicState(page)) === 'suspended', 'the music stops');
  await page.getByRole('button', { name: 'Xong' }).click();
  await page.reload();
  await page.locator('#open').click();
  await expect(page.locator('#music')).not.toBeChecked();
});
