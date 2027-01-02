// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Playing against the machine and against a friend, and everything that happens on the raft.
/* global readPuzzle, PUZZLES, allMoves, play */
import { test, expect, until, noSidewaysScroll, allowBoards } from './fixtures.mjs';
import { cell, labels, setBoard, move, myTurnAgain, gameOver } from './raft.mjs';

// Red moves up the screen. The captains stand in the middle column.
const RED = 38, BLUE = 10;
const pieces = (more = {}) => ({ [RED]: 1, [BLUE]: -1, ...more });
const twoPlayers = (page) => page.locator('#m-two').click();

test.beforeEach(async ({ page }) => {
  await allowBoards(page);
  await page.goto('/shaken-raft-v2/');
});

test('opens a game against the machine', async ({ page }) => {
  await expect(page.locator('#grid button')).toHaveCount(49);
  await expect(page.locator('#men .man')).toHaveCount(14);
  await expect(page.locator('#m-ai')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#lv button')).toHaveText(['Tập chơi', 'Dễ', 'Vừa', 'Khó', 'Rất khó', 'Cao thủ']);
  await expect(page.locator('#say')).toHaveText('Chạm vào một quân đỏ để bắt đầu.');
  await expect(page.locator('#kinds h3')).toHaveText(['Thuyền trưởng', 'Trâu', 'Vịt', 'Cua']);
  await expect(page.locator('#puzBar')).toBeHidden();
  await noSidewaysScroll(page);
});

test('plays a move, logs it, and takes it back', async ({ page }) => {
  await setBoard(page, pieces({ 35: 3, 7: -3 }));
  const before = await labels(page);
  await move(page, 35, 28);
  await expect(page.locator('#log li')).toContainText(['Bạn: Vịt đi lên']);
  await myTurnAgain(page);
  await expect(page.locator('#log li')).toHaveCount(2);
  await expect(page.locator('#side')).toBeHidden();
  await page.locator('#undo').click();
  expect(await labels(page)).toEqual(before);
  await expect(page.locator('#log li')).toHaveCount(0);
});

test('answers at every level', async ({ page }) => {
  for (const level of [0, 1, 2, 3, 4, 5]) {
    await page.locator(`#lv${level}`).click();
    await setBoard(page, pieces({ 35: 3, 7: -3 }));
    await move(page, 35, 28);
    await myTurnAgain(page);
    await expect(page.locator('#log li'), `level ${level}`).toHaveCount(2);
  }
});

test('can play the blue pieces, which sit at the bottom', async ({ page }) => {
  await page.locator('#side').click();
  await expect(page.locator('#side')).toHaveText('Đổi sang quân đỏ');
  await until(page, async () => (await page.locator('#say').textContent()) === 'Đến lượt bạn.' || (await page.locator('#say').textContent()) === 'Chạm vào một quân xanh để bắt đầu.', 'the machine opens');
  await expect(page.locator('#log li.r')).toHaveCount(1);
  const bottom = (await labels(page)).slice(35, 42);
  expect(bottom.filter((text) => text.includes('xanh')).length).toBeGreaterThan(4);
});

test('lets two players take turns', async ({ page }) => {
  await twoPlayers(page);
  await setBoard(page, pieces({ 35: 3, 7: -3 }));
  await move(page, 35, 28);
  await until(page, async () => (await page.locator('#say').textContent()) === 'Lượt quân xanh.', 'blue is to move');
  await move(page, 7, 14);
  await until(page, async () => (await page.locator('#say').textContent()) === 'Lượt quân đỏ.', 'red is to move');
  await expect(page.locator('#men')).toHaveClass(/two/);
  await expect(page.locator('#lv')).toBeHidden();
});

test('says which side won, and can show the final board', async ({ page }) => {
  await twoPlayers(page);
  await setBoard(page, pieces({ 17: 2 }));
  await move(page, 17, BLUE);
  await gameOver(page);
  await expect(page.locator('#endT')).toHaveText('Quân đỏ thắng!');
  await expect(page.locator('#endP')).toHaveText('Thuyền trưởng xanh đã bị ăn sau 1 nước.');
  await page.locator('#look').click();
  await expect(page.locator('#end')).toBeHidden();
  await expect(cell(page, BLUE)).toHaveAttribute('aria-label', /Trâu đỏ/);
});

test('counts wins and losses against the machine', async ({ page }) => {
  await setBoard(page, pieces({ 17: 2, 7: -3 }));
  await move(page, 17, BLUE);
  await gameOver(page);
  await expect(page.locator('#endT')).toHaveText('Bạn thắng!');
  await expect(page.locator('#stat')).toHaveText(/Bạn thắng 1, máy thắng 0/);
  await setBoard(page, { 42: 3, 24: 1, 3: -1, 17: -2 });
  await page.locator('#lv3').click();
  await move(page, 42, 35);
  await gameOver(page);
  await expect(page.locator('#endT')).toHaveText('Máy thắng');
  await expect(page.locator('#stat')).toHaveText(/Bạn thắng 1, máy thắng 1/);
});

test('ends when a side has no move, and after forty quiet moves', async ({ page }) => {
  await twoPlayers(page);
  const rocks = Array(49).fill(0);
  for (const i of [1, 7, 8]) rocks[i] = 1;
  await setBoard(page, { 0: -1, [RED]: 1, 35: 3 }, { x: rocks });
  await move(page, 35, 28);
  await gameOver(page);
  await expect(page.locator('#endP')).toHaveText('Quân xanh không còn nước nào để đi.');
  await setBoard(page, pieces({ 35: 3 }), { x: Array(49).fill(0), quiet: 39 });
  await move(page, 35, 28);
  await gameOver(page);
  await expect(page.locator('#endT')).toHaveText('Hòa');
});

test('slides the pieces and drops the ones at the edge', async ({ page }) => {
  await twoPlayers(page);
  await setBoard(page, pieces({ 0: 3, 44: -3 }), { ns: 4 });
  await cell(page, 0).click();
  await expect(cell(page, 7)).toHaveClass(/slip/);
  await cell(page, 7).click();
  await until(page, async () => (await page.locator('#log').textContent()).includes('Bè trượt xuống, rơi 1 quân xanh.'), 'the raft slides');
});

test('warns, cracks and breaks the raft late in the game', async ({ page }) => {
  await twoPlayers(page);
  await setBoard(page, pieces({ 35: 3, 7: -3 }), { n: 20 });
  await expect(page.locator('#brkT')).toHaveText('Còn 5 nước nữa bè bắt đầu nứt.');
  await setBoard(page, pieces({ 35: 3, 7: -3 }), { n: 24 });
  await move(page, 35, 28);
  await until(page, async () => (await page.locator('#brkT').textContent()).includes('ô đang nứt, sẽ vỡ sau 5 nước nữa.'), 'cells crack');
  await expect(page.locator('#blocks .crack').first()).toBeAttached();
  await setBoard(page, pieces({ 35: 3, 7: -3 }), { n: 29, crack: [24] });
  await cell(page, 24).click();
  await expect(page.locator('#say')).toHaveText('Ô này đang nứt, sẽ vỡ sau 1 nước nữa.');
  await move(page, 35, 28);
  await until(page, async () => (await page.locator('#log').textContent()).includes('Bè vỡ 1 ô'), 'the raft breaks');
  await expect(cell(page, 24)).toHaveAttribute('aria-label', /lỗ thủng/);
});

test('tells how much a quiet cell is worn', async ({ page }) => {
  await cell(page, 24).click();
  await expect(page.locator('#say')).toHaveText('Ô này chưa có quân nào đi qua, khó nứt nhất.');
});

test('gets rougher, up to the super storm', async ({ page }) => {
  for (const [n, text] of [[8, 'Biển động'], [16, 'Bão lớn'], [32, 'Siêu bão: một phía đủ 2 vạch']]) {
    await setBoard(page, pieces(), { n });
    await expect(page.locator('#seaT')).toContainText(text);
  }
});

test('continues the game after a reload', async ({ page }) => {
  await move(page, ...(await firstMove(page)));
  await myTurnAgain(page);
  const board = await labels(page);
  await page.reload();
  expect(await labels(page)).toEqual(board);
  await expect(page.locator('#log li')).toHaveCount(2);
});

/** Any legal opening move of the shuffled starting position. */
async function firstMove(page) {
  for (let from = 35; from < 42; from++) {
    await cell(page, from).click();
    const targets = await page.locator('#grid .go').evaluateAll((all) => all.map((b) => Number(b.id.slice(1))));
    await cell(page, from).click();
    if (targets.length) return [from, targets[0]];
  }
  throw new Error('no opening move');
}

test('moves around the board with the arrow keys', async ({ page }) => {
  await cell(page, RED).focus();
  await page.keyboard.press('ArrowUp');
  await expect(cell(page, 31)).toBeFocused();
});

/** Plays the winning line of the puzzle on the board, by asking for hints. */
async function solveByHints(page) {
  while (!(await page.locator('#end').isVisible())) {
    await page.locator('#hint').click(); // lights the piece to move
    await expect(page.locator('#say')).toContainText('Hãy thử đi');
    await page.locator('#hint').click(); // lights where it goes
    await expect(page.locator('#say')).toHaveText('Đi vào ô sáng này.');
    await page.locator('#grid .tip').click();
    // The prompt comes back once the machine has answered.
    await until(page, async () => (await page.locator('#end').isVisible()) || (await page.locator('#say').textContent()).includes('thắng trong'), 'the puzzle goes on');
  }
}

test('solves the puzzle of the day and keeps a streak', async ({ page }) => {
  await page.locator('#m-puz').click();
  await expect(page.locator('#say')).toHaveText(/Câu hôm nay: quân đỏ thắng trong \d nước\./);
  await solveByHints(page);
  await expect(page.locator('#endT')).toHaveText('Giải xong!');
  await expect(page.locator('#stat')).toHaveText('Chuỗi giải câu hôm nay: 1 ngày.');
  await page.locator('#again').click();
  await expect(page.locator('#say')).toHaveText(/Câu đố: quân đỏ thắng/);
});

test('lets you retry after a wrong puzzle move', async ({ page }) => {
  await page.locator('#m-puz').click();
  const wrong = await page.evaluate(() => {
    const now = new Date(), day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
    const puzzle = readPuzzle(PUZZLES[day % PUZZLES.length]);
    return allMoves(puzzle.g).find((m) => (m.from !== puzzle.first.from || m.to !== puzzle.first.to) && play(puzzle.g, m).over === null);
  });
  await move(page, wrong.from, wrong.to);
  await gameOver(page);
  await expect(page.locator('#endT')).toHaveText('Chưa đúng');
  await page.locator('#again').click();
  await expect(page.locator('#end')).toBeHidden();
  await page.locator('#random').click();
  await expect(page.locator('#say')).toHaveText(/Câu đố:/);
  await page.locator('#daily').click();
  await expect(page.locator('#say')).toHaveText(/Câu hôm nay:/);
  await expect(page.locator('#new')).toHaveText('Làm lại');
});
