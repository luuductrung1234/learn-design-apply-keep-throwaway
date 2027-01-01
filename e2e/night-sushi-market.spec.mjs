// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Every kind of turn.
import { test, expect, until, noSidewaysScroll } from './fixtures.mjs';
import { act, supply, myTurn, confirm, start, setGame } from './sushi.mjs';

const FULL = [{ id: 40, row: 0 }, { id: 41, row: 0 }, { id: 42, row: 0 }];

test.beforeEach(async ({ page }) => {
  await page.goto('/night-sushi-market/');
});

test('takes three different ingredients, then the machine moves', async ({ page }) => {
  await start(page);
  await expect(page.locator('#market .dish')).toHaveCount(9);
  await expect(page.locator('#guests .guest')).toHaveCount(3);
  await noSidewaysScroll(page);
  for (const i of [0, 1, 2]) await supply(page, i).click();
  await expect(act(page, 'confirm')).toHaveText('Lấy 3');
  await supply(page, 3).click();
  await expect(page.locator('#toast')).toContainText('tối đa 3 nguyên liệu');
  await confirm(page);
  await myTurn(page);
  await expect(page.locator('#panel .count')).toHaveText('3/10');
  await expect(page.locator('#guests .note')).toContainText('Quán Máy 1');
});

test('takes a pair, and refuses what the market rules forbid', async ({ page }) => {
  await start(page);
  await supply(page, 5).click();
  await expect(page.locator('#toast')).toContainText('Wasabi chỉ nhận được khi giữ giấy phép.');
  await supply(page, 0).click();
  await supply(page, 0).click();
  await expect(act(page, 'confirm')).toHaveText('Lấy 2');
  await supply(page, 1).click();
  await expect(page.locator('#toast')).toContainText('không lấy thêm loại khác');
  await act(page, 'undo').click();
  await expect(act(page, 'confirm')).toHaveAttribute('aria-disabled', 'true');
  // The button only looks disabled: pressing it says what is missing.
  await act(page, 'confirm').click({ force: true });
  await expect(page.locator('#toast')).toContainText('Hãy lấy nguyên liệu hoặc chọn một món.');
});

test('keeps a licence and gets a wasabi', async ({ page }) => {
  await start(page);
  await act(page, 'dish:0:0').click();
  await act(page, 'mode:hold').click();
  await expect(act(page, 'confirm')).toHaveText('Giữ giấy phép');
  await confirm(page);
  await myTurn(page);
  await expect(page.locator('#panel .heldcard.lv0')).toHaveCount(1);
  await expect(page.locator('#panel .count')).toHaveText('1/10');
});

test('cooks a dish from the market, paying with wasabi if wanted', async ({ page }) => {
  await setGame(page, { you: { tok: [8, 8, 8, 8, 8, 5] } });
  await act(page, 'dish:0:2').click();
  await act(page, 'mode:buy').click();
  const swap = page.locator('#panel [data-act^="swap:"]').first();
  await swap.click();
  await expect(swap).toHaveAttribute('aria-pressed', 'true');
  await expect(act(page, 'confirm')).toHaveText('Nấu món');
  await confirm(page);
  await myTurn(page);
  await expect(page.locator('#panel [data-act="opp:0"] b')).toHaveText('1');
});

test('cooks a dish it had kept', async ({ page }) => {
  await setGame(page, { you: { tok: [8, 8, 8, 8, 8, 0], held: [{ id: 0, row: 0 }] } });
  await act(page, 'held:0').click();
  await confirm(page);
  await myTurn(page);
  await expect(page.locator('#panel .heldcard.none')).toHaveCount(3);
  await expect(page.locator('#panel [data-act="opp:0"] b')).toHaveText('1');
});

test('makes you give back what is over the limit', async ({ page }) => {
  await setGame(page, { you: { tok: [9, 0, 0, 0, 0, 0] } });
  await supply(page, 1).click();
  await supply(page, 2).click();
  await confirm(page);
  const give = page.locator('#give');
  await until(page, () => give.isVisible(), 'the dialog asks');
  await expect(give.locator('h2')).toHaveText('Trả lại 1 nguyên liệu');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(give).toBeVisible();
  await expect(give.locator('[data-done]')).toHaveAttribute('aria-disabled', 'true');
  await give.locator('[data-give="0"]').click();
  await give.locator('[data-done]').click();
  await myTurn(page);
  await expect(page.locator('#panel .count')).toHaveText('10/10');
});

test('welcomes a visitor when the menu is complete', async ({ page }) => {
  await setGame(page, { you: { bonus: [9, 9, 9, 9, 9] }, guests: 1 });
  await supply(page, 0).click();
  await confirm(page);
  await myTurn(page);
  await expect(page.locator('#panel .score')).toHaveText('★3/20');
  await expect(page.locator('#guests .guest')).toHaveCount(0);
});

test('lets you choose between two visitors', async ({ page }) => {
  await setGame(page, { you: { bonus: [9, 9, 9, 9, 9] }, guests: 2 });
  await supply(page, 0).click();
  await expect(page.locator('#panel .ask')).toContainText('Có 2 khách muốn ghé.');
  await page.locator('#panel [data-act^="visitor:"]').nth(1).click();
  await confirm(page);
  await myTurn(page);
  await expect(page.locator('#panel .score')).toHaveText('★3/20');
});

test('plays a last round at twenty points and shows the winner', async ({ page }) => {
  await setGame(page, { you: { tok: [8, 8, 8, 8, 8, 5], pts: 19 }, points: 1 });
  await act(page, 'dish:0:0').click();
  await confirm(page);
  await until(page, () => page.locator('#result').isVisible(), 'the market closes');
  await expect(page.locator('#result h1')).toHaveText('Quán Thử thắng!');
  await expect(page.locator('#result .rank')).toHaveCount(2);
  await page.locator('#result [data-act="home"]').click();
  await expect(page.locator('#title h1')).toHaveText('Chợ Sushi Đêm');
  await expect(page.locator('[data-act="resume"]')).toHaveCount(0);
});

test('passes when nothing can be done, and closes when nobody can', async ({ page }) => {
  const stuck = { held: FULL, tok: [0, 0, 0, 0, 0, 0] };
  await setGame(page, { you: stuck, them: stuck, supply: [0, 0, 0, 0, 0, 0] });
  await expect(page.locator('#toast')).toContainText('không còn nước đi nào');
  await expect(act(page, 'confirm')).toHaveText('Bỏ lượt');
  await confirm(page);
  await until(page, () => page.locator('#result').isVisible(), 'the market closes');
  await expect(page.locator('#result .ask')).toContainText('chợ đóng cửa sớm');
  await page.locator('#result [data-act="again"]').click();
  await myTurn(page);
  await expect(page.locator('#market .dish')).toHaveCount(9);
});
