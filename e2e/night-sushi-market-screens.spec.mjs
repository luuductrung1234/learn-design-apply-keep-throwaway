// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// The title screen, the other modes, dialogs, help, settings and saved games.
import { test, expect, until, noSidewaysScroll, musicState } from './fixtures.mjs';
import { act, supply, myTurn, confirm, start } from './sushi.mjs';

const choose = (page, name, text) => page.locator(`#title [data-act^="set:${name}:"]`, { hasText: text }).first();

test.beforeEach(async ({ page }) => {
  await page.goto('/night-sushi-market/');
});

test('sets up the table and remembers it', async ({ page }) => {
  await expect(page.locator('#title h1')).toHaveText('Chợ Sushi Đêm');
  await choose(page, 'count', '3 người').click();
  await page.locator('[data-act="set:level1:hard"]').click();
  await page.locator('[data-name="0"]').fill('Quán Mèo');
  await noSidewaysScroll(page);
  await start(page);
  await expect(page.locator('#opps .opp')).toHaveCount(2);
  await expect(page.locator('#guests .guest')).toHaveCount(4);
  await expect(page.locator('#panel .name')).toHaveText('Quán Mèo');
  await page.reload();
  await expect(page.locator('[data-act="set:count:3"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-act="set:level1:hard"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-name="0"]')).toHaveValue('Quán Mèo');
});

for (const count of [2, 3]) {
  test(`lets ${count} friends take turns`, async ({ page }) => {
    await choose(page, 'mode', 'Chơi cùng bạn').click();
    await choose(page, 'count', `${count} người`).click();
    await page.locator('[data-name="1"]').fill('Bạn Hai');
    await start(page);
    await expect(page.locator('#game')).toHaveClass(new RegExp(`pvp n${count}`));
    await expect(page.locator('#panel .ask')).toContainText('Lượt của Quán 1');
    await supply(page, 0).click();
    await confirm(page);
    await until(page, async () => (await page.locator('#panel .ask').textContent()).includes('Bạn Hai'), 'the second friend moves');
  });
}

test('shows the rules', async ({ page }) => {
  await page.locator('[data-act="rules"]').click();
  await expect(page.locator('#dlg h2')).toHaveText('Luật chơi');
  await page.locator('#dlg [data-act="close"]').click();
  await expect(page.locator('#dlg')).toBeHidden();
});

test('keeps the settings', async ({ page }) => {
  await page.locator('#title [data-act="menu"]').click();
  await expect.poll(() => musicState(page)).toBe('running');
  await page.locator('[data-pref="music"]').uncheck();
  await until(page, async () => (await musicState(page)) === 'suspended', 'the music stops');
  await page.locator('[data-pref="sound"]').check();
  await page.locator('[data-pref="still"]').uncheck();
  await expect(page.locator('body')).not.toHaveClass(/still/);
  await page.reload();
  await page.locator('#title [data-act="menu"]').click();
  await expect(page.locator('[data-pref="music"]')).not.toBeChecked();
  await expect(page.locator('[data-pref="sound"]')).toBeChecked();
  await expect(page.locator('[data-pref="still"]')).not.toBeChecked();
});

test('plays a turn with sound and full motion', async ({ page }) => {
  await page.locator('#title [data-act="menu"]').click();
  await page.locator('[data-pref="sound"]').check();
  await page.locator('[data-pref="still"]').uncheck();
  await page.locator('#dlg [data-act="close"]').click();
  await start(page);
  await act(page, 'dish:0:0').click();
  await act(page, 'mode:hold').click();
  await confirm(page);
  await myTurn(page);
  await expect(page.locator('#panel .heldcard.lv0')).toHaveCount(1);
});

test('saves the game when leaving for the title screen', async ({ page }) => {
  await start(page);
  await supply(page, 0).click();
  await confirm(page);
  await myTurn(page);
  await act(page, 'menu').click();
  await page.locator('#dlg [data-act="home"]').click();
  await page.reload();
  await page.locator('[data-act="resume"]').click();
  await myTurn(page);
  await expect(page.locator('#panel .count')).toHaveText('1/10');
});

test('drops a saved game that is broken', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('night-sushi-market:save', JSON.stringify({ v: 2, S: {}, meta: {} })));
  await page.reload();
  await page.locator('[data-act="resume"]').click();
  await expect(page.locator('#toast')).toContainText('Ván đã lưu bị hỏng');
  await expect(page.locator('[data-act="resume"]')).toHaveCount(0);
});

test('opens any stall', async ({ page }) => {
  await start(page);
  await page.locator('#panel [data-act="opp:0"]').click();
  await expect(page.locator('#dlg h2')).toContainText('Quán Bạn');
  await page.locator('#dlg [data-act="close"]').click();
  await page.locator('#opps .opp').click();
  await expect(page.locator('#dlg h2')).toContainText('Quán Máy 1');
  await expect(page.locator('#dlg')).toContainText('Chưa nấu món nào.');
});

test('explains things in help mode instead of acting', async ({ page }) => {
  await start(page);
  await act(page, 'help').click();
  await expect(page.locator('#guests .help')).toBeVisible();
  await act(page, 'dish:0:0').click();
  await expect(page.locator('#tip')).toContainText('điểm');
  await expect(act(page, 'dish:0:0')).toHaveAttribute('aria-pressed', 'false');
  await supply(page, 0).click();
  await expect(page.locator('#tip')).toContainText('Chợ còn');
  await act(page, 'help').click();
  await act(page, 'dish:0:0').click();
  await expect(act(page, 'dish:0:0')).toHaveAttribute('aria-pressed', 'true');
});

test('explains what the pointer rests on', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a mouse only; phones use help mode or a long press');
  await start(page);
  await supply(page, 0).hover();
  await until(page, () => page.locator('#tip').isVisible(), 'the explanation shows');
});
