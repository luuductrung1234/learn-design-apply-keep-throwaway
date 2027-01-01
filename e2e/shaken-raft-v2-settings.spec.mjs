// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Settings, themes and the rule editor (mods).
import { test, expect, until, noSidewaysScroll, musicState } from './fixtures.mjs';
import { cell, labels } from './raft.mjs';

test.beforeEach(async ({ page }) => {
  await page.goto('/shaken-raft-v2/');
});

test('changes the theme and keeps it', async ({ page }) => {
  await page.locator('#open').click();
  for (const theme of ['light', 'dark', 'roman']) {
    await page.locator(`#theme-${theme}`).check();
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  }
  await expect(page.locator('#kinds h3')).toHaveText(['Đô đốc', 'Lính khiên', 'Lính thương', 'Tay chèo']);
  await page.locator('#close').click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'roman');
});

test('applies the rule switches now or from the next game', async ({ page }) => {
  await page.locator('#open').click();
  for (const name of ['shuffle', 'superstorm', 'breaks']) {
    await page.locator(`#${name}`).uncheck();
    await expect(page.locator('#setN')).toHaveText('Đã áp dụng.');
  }
  await page.locator('#close').click();
  await expect(page.locator('#grid button').nth(38)).toHaveAttribute('aria-label', /Thuyền trưởng đỏ/); // no shuffle
  await cell(page, 35).click();
  await page.locator('#grid .go').first().click();
  await until(page, () => page.locator('#undo').isEnabled(), 'the machine replies');
  await page.locator('#open').click();
  await page.locator('#shuffle').check();
  await expect(page.locator('#setN')).toHaveText('Sẽ áp dụng từ ván mới.');
  await page.reload();
  await page.locator('#open').click();
  await expect(page.locator('#shuffle')).toBeChecked();
  await expect(page.locator('#breaks')).not.toBeChecked();
});

test('turns the music off and on', async ({ page }) => {
  await page.locator('#open').click();
  await expect.poll(() => musicState(page)).toBe('running');
  await page.locator('#music').uncheck();
  await until(page, async () => (await musicState(page)) === 'suspended', 'the music stops');
  await page.locator('#music').check();
  await until(page, async () => (await musicState(page)) === 'running', 'the music starts again');
});

test('picks a preset and plays with it', async ({ page }) => {
  await expect(page.locator('#presets button')).toHaveText(['Chuẩn', 'Vịnh đá ngầm', 'Bè thủng', 'Cua bám bè', 'Hỗn loạn']);
  await page.getByRole('button', { name: 'Cua bám bè' }).click();
  await expect(page.locator('#code')).toHaveValue('CB1-135-00000000000000');
  await expect(page.locator('#crab')).toBeChecked();
  await page.locator('#use').click();
  await expect(page.locator('#stat')).toHaveText('Luật: Cua bám bè.');
  expect((await labels(page)).filter((text) => text.includes('Cua'))).toHaveLength(4);
  await noSidewaysScroll(page);
});

test('edits the rules by hand', async ({ page }) => {
  await page.locator('#reach4').click();
  await page.locator('#begin6').click();
  await page.locator('#crab').check();
  await page.locator('#map0').click();
  await expect(page.locator('#map0')).toHaveAttribute('aria-label', 'Hàng 3, cột 1: đá ngầm');
  await expect(page.locator('#map14')).toHaveAttribute('aria-label', 'Hàng 5, cột 1: đá ngầm');
  await page.locator('#map1').click();
  await page.locator('#map1').click();
  await expect(page.locator('#map1')).toHaveAttribute('aria-label', /lỗ thủng/);
  await expect(page.locator('#code')).toHaveValue('CB1-146-12000000000000');
  for (const i of [2, 3, 4]) await page.locator(`#map${i}`).click();
  await expect(page.locator('#mapN')).toContainText('tối đa 4 vật cản');
  await page.locator('#use').click();
  await expect(page.locator('#stat')).toHaveText('Luật: Tự chỉnh.');
  await expect(page.locator('#seaT')).toContainText('6 vạch');
});

test('shares rules as a code', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.locator('#code').fill('CB1-nonsense');
  await expect(page.locator('#codeN')).toContainText('Mã chưa đúng.');
  await page.locator('#use').click();
  await expect(page.locator('#codeN')).toHaveText('Mã mod chưa đúng nên chưa thể bắt đầu.');
  await page.locator('#code').fill('CB1-024-00000000000000');
  await expect(page.locator('#codeN')).toHaveText('Mã hợp lệ.');
  await expect(page.locator('#reach2')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#copy').click();
  await expect(page.locator('#codeN')).toHaveText('Đã sao chép mã mod.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('CB1-024-00000000000000');
});
