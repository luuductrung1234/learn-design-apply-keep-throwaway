// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
import { test, expect, until, noSidewaysScroll, musicState, allowBoards } from './fixtures.mjs';
import { cell, labels, setBoard, move, myTurnAgain, gameOver } from './raft.mjs';

const RED_CAPTAIN = 38, BLUE_CAPTAIN = 10;

test.beforeEach(async ({ page }) => {
  await allowBoards(page);
  await page.goto('/shaken-raft-v1/');
});

test('opens with the board, the rules and no sideways scrolling', async ({ page }) => {
  await expect(page.locator('#grid button')).toHaveCount(49);
  await expect(page.locator('#men .man')).toHaveCount(14);
  await expect(cell(page, RED_CAPTAIN)).toHaveAttribute('aria-label', 'Hàng 6, cột 4: Thuyền trưởng đỏ');
  await expect(cell(page, BLUE_CAPTAIN)).toHaveAttribute('aria-label', 'Hàng 2, cột 4: Thuyền trưởng xanh');
  await expect(page.locator('#say')).toHaveText(/Đến lượt bạn/);
  await expect(page.locator('#seaT')).toHaveText('Biển êm: một phía đủ 5 vạch là bè trượt.');
  await expect(page.locator('#kinds h3')).toHaveText(['Thuyền trưởng', 'Trâu', 'Vịt']);
  await expect(page.locator('#undo')).toBeDisabled();
  await noSidewaysScroll(page);
});

test('selects only red pieces and shows where each can go', async ({ page }) => {
  await cell(page, 35).click(); // a duck runs straight, up to three cells; one cell below it is free
  await expect(page.locator('#grid .go')).toHaveCount(4);
  for (const to of [28, 21, 14, 42]) await expect(cell(page, to)).toHaveAttribute('aria-label', /đi được/);
  await expect(page.locator('#say')).toHaveText(/Vịt, nặng 1/);
  await cell(page, 35).click();
  await expect(page.locator('#grid .go')).toHaveCount(0);
  await cell(page, BLUE_CAPTAIN).click();
  await expect(page.locator('#grid .sel, #grid .go')).toHaveCount(0);
});

test('plays a move, lets the machine answer, then takes both back', async ({ page }) => {
  const before = await labels(page);
  await move(page, 35, 28);
  await expect(page.locator('#say')).toHaveText(/Bạn đi Vịt/);
  await myTurnAgain(page);
  await expect(page.locator('#say')).toHaveText(/Máy đi/);
  expect(await labels(page)).not.toEqual(before);
  await page.locator('#undo').click();
  expect(await labels(page)).toEqual(before);
  await expect(page.locator('#say')).toHaveText('Đã quay lại. Đến lượt bạn.');
  await expect(page.locator('#undo')).toBeDisabled();
});

test('leans the raft and slides everyone when a side fills up', async ({ page }) => {
  // The raft leans four marks down; one more step down with a duck tips it.
  await setBoard(page, { 0: 3, [RED_CAPTAIN]: 1, [BLUE_CAPTAIN]: -1, 44: -3 }, { ns: 4 });
  await expect(page.locator('#pD i.on')).toHaveCount(4);
  await cell(page, 0).click();
  await expect(cell(page, 7)).toHaveClass(/slip/);
  await cell(page, 7).click();
  await until(page, async () => (await page.locator('#say').textContent()).includes('Bè trượt xuống phía bạn! Rơi xuống biển: 1 quân xanh.'), 'the raft slides');
  await myTurnAgain(page);
});

test('warns about a move that drops your own captain', async ({ page }) => {
  await setBoard(page, { [RED_CAPTAIN]: 1, [BLUE_CAPTAIN]: -1 }, { ns: 4 });
  await cell(page, RED_CAPTAIN).click();
  await expect(cell(page, 45)).toHaveClass(/doom/);
});

test('gets rougher as the game goes on', async ({ page }) => {
  await setBoard(page, { [RED_CAPTAIN]: 1, [BLUE_CAPTAIN]: -1 }, { n: 8 });
  await expect(page.locator('#seaT')).toHaveText('Biển động: một phía đủ 4 vạch là bè trượt.');
  await setBoard(page, { [RED_CAPTAIN]: 1, [BLUE_CAPTAIN]: -1 }, { n: 16 });
  await expect(page.locator('#seaT')).toHaveText('Bão lớn: một phía đủ 3 vạch là bè trượt.');
});

test('wins by taking the captain, counts it, and undo takes the win back', async ({ page }) => {
  await setBoard(page, { 17: 2, [RED_CAPTAIN]: 1, [BLUE_CAPTAIN]: -1, 7: -3 });
  await move(page, 17, BLUE_CAPTAIN);
  await gameOver(page);
  await expect(page.locator('#endT')).toHaveText('Bạn thắng!');
  await expect(page.locator('#endP')).toHaveText('Thuyền trưởng xanh đã bị ăn sau 1 nước.');
  await expect(page.locator('#stat')).toHaveText('Bạn thắng 1, máy thắng 0, hòa 0.');
  await page.locator('#undo').click();
  await expect(page.locator('#end')).toBeHidden();
  await expect(page.locator('#stat')).toBeEmpty();
});

test('loses when the machine takes your captain', async ({ page }) => {
  await setBoard(page, { 42: 3, 24: 1, 3: -1, 17: -2 });
  await move(page, 42, 35);
  await gameOver(page);
  await expect(page.locator('#endT')).toHaveText('Máy thắng');
  await page.locator('#again').click();
  await expect(page.locator('#end')).toBeHidden();
});

test('draws after forty quiet moves', async ({ page }) => {
  await setBoard(page, { 42: 3, [RED_CAPTAIN]: 1, [BLUE_CAPTAIN]: -1 }, { quiet: 39 });
  await move(page, 42, 35);
  await gameOver(page);
  await expect(page.locator('#endT')).toHaveText('Hòa');
});

test('moves around the board with the arrow keys', async ({ page }) => {
  await cell(page, RED_CAPTAIN).focus();
  for (const [key, index] of [['ArrowUp', 31], ['ArrowLeft', 30], ['ArrowDown', 37], ['ArrowRight', 38]]) {
    await page.keyboard.press(key);
    await expect(cell(page, index)).toBeFocused();
  }
});

test('remembers the level and the music switch', async ({ page }) => {
  await page.locator('#lv2').click();
  await expect(page.locator('#say')).toHaveText('Máy chơi ở mức Khó.');
  await page.locator('#open').click();
  await expect(page.locator('#music')).toBeChecked();
  await expect.poll(() => musicState(page)).toBe('running');
  await page.locator('#music').uncheck();
  await until(page, async () => (await musicState(page)) === 'suspended', 'the music stops');
  await page.getByRole('button', { name: 'Xong' }).click();
  await page.reload();
  await expect(page.locator('#lv2')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#open').click();
  await expect(page.locator('#music')).not.toBeChecked();
});
