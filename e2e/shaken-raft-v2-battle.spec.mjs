// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Đại Chiến: the opt-in 9x9 mode. Turning it on, its pieces, the calm opening and the raft.
import { test, expect, until, noSidewaysScroll, allowBoards } from './fixtures.mjs';
import { cell, labels, setBoard, move, myTurnAgain, gameOver } from './raft.mjs';

// Cell numbers on the 9x9 board: row * 9 + column, red at the bottom.
const at = (row, column) => row * 9 + column;
const RED = at(7, 4), BLUE = at(1, 4);
const PIECE = { captain: 1, buffalo: 2, duck: 3, monkey: 5, gull: 6, swordfish: 7, turtle: 8 };
const captains = (more = {}) => ({ [RED]: PIECE.captain, [BLUE]: -PIECE.captain, ...more });
const AFTER_CALM = { n: 30 };

async function setSwitch(page, name, on) {
  await page.locator('#open').click();
  await page.locator(`#${name}`).setChecked(on);
  const note = await page.locator('#setN').textContent();
  await page.locator('#close').click();
  return note;
}
const twoPlayers = (page) => page.locator('#m-two').click();
const says = (page, text) => until(page, async () => (await page.locator('#say').textContent()) === text, text);
const label = (page, index, pattern) => expect(cell(page, index)).toHaveAttribute('aria-label', pattern);

/** The cells the piece on `from` may go to. */
async function targets(page, from) {
  await cell(page, from).click();
  const found = await page.locator('#grid .go').evaluateAll((all) => all.map((b) => Number(b.id.slice(1))));
  await cell(page, from).click();
  return found.sort((a, b) => a - b);
}

/** Any legal move of the red front row. */
async function openingMove(page) {
  for (let from = at(7, 0); from <= at(7, 8); from++) {
    const [to] = await targets(page, from);
    if (to !== undefined) return [from, to];
  }
  throw new Error('no opening move');
}

test.beforeEach(async ({ page }) => {
  await allowBoards(page);
  await page.goto('/shaken-raft-v2/');
});

test.describe('turning it on', () => {
  test('is off until the player switches it on', async ({ page }) => {
    await expect(page.locator('#grid button')).toHaveCount(49);
    await page.locator('#open').click();
    await expect(page.locator('#battle')).not.toBeChecked();
    for (const name of ['shuffle', 'superstorm', 'breaks']) await expect(page.locator(`#${name}`)).toBeEnabled();
  });

  test('deals two rows of eighteen pieces on a 9x9 raft', async ({ page }) => {
    expect(await setSwitch(page, 'battle', true)).toBe('Đã áp dụng.');
    await expect(page.locator('#grid')).toHaveAttribute('aria-label', 'Bàn cờ 9 nhân 9');
    await expect(page.locator('#grid button')).toHaveCount(81);
    await expect(page.locator('#men .man')).toHaveCount(36);
    await label(page, RED, /Thuyền trưởng đỏ/);
    await label(page, BLUE, /Thuyền trưởng xanh/);
    await label(page, at(8, 0), /Rùa đỏ/);
    await expect(page.locator('#stat')).toHaveText('Luật: Đại Chiến.');
    await expect(page.locator('#seaT')).toHaveText('Khai cuộc lặng sóng: còn 21 nước trước khi bè bắt đầu nghiêng.');
    await expect(page.locator('#kinds h3')).toHaveText(['Thuyền trưởng', 'Trâu', 'Vịt', 'Khỉ', 'Hải âu', 'Cá kiếm', 'Rùa']);
    await noSidewaysScroll(page);
    await page.locator('#open').click();
    for (const name of ['shuffle', 'superstorm', 'breaks']) await expect(page.locator(`#${name}`)).toBeDisabled();
  });

  test('is remembered, and can be switched off again', async ({ page }) => {
    await setSwitch(page, 'battle', true);
    await page.reload();
    await expect(page.locator('#grid button')).toHaveCount(81);
    await setSwitch(page, 'battle', false);
    await expect(page.locator('#grid button')).toHaveCount(49);
    await expect(page.locator('#men .man')).toHaveCount(14);
    await expect(page.locator('#stat')).toHaveText('Luật: Chuẩn.');
  });

  test('waits for the next game when one is under way', async ({ page }) => {
    await twoPlayers(page);
    await setBoard(page, { 38: 1, 10: -1, 35: 3, 7: -3 });
    await move(page, 35, 28);
    await says(page, 'Lượt quân xanh.');
    expect(await setSwitch(page, 'battle', true)).toBe('Sẽ áp dụng từ ván mới.');
    await expect(page.locator('#grid button')).toHaveCount(49);
    await page.evaluate(() => (window.__board = null));
    await page.locator('#new').click();
    await expect(page.locator('#grid button')).toHaveCount(81);
  });

  test('leaves the puzzles on the small raft', async ({ page }) => {
    await page.locator('#m-puz').click();
    expect(await setSwitch(page, 'battle', true)).toBe('Áp dụng cho Đấu máy và Hai người. Câu đố luôn dùng bàn thường.');
    await expect(page.locator('#grid button')).toHaveCount(49);
    await page.locator('#m-two').click();
    await expect(page.locator('#grid button')).toHaveCount(81);
  });

  test('is switched off by playing with a mod', async ({ page }) => {
    await setSwitch(page, 'battle', true);
    await page.locator('#use').click();
    await expect(page.locator('#grid button')).toHaveCount(49);
    await page.locator('#open').click();
    await expect(page.locator('#battle')).not.toBeChecked();
  });

  test('names the new pieces after the theme', async ({ page }) => {
    await setSwitch(page, 'battle', true);
    await page.locator('#open').click();
    await page.locator('#theme-roman').check();
    await expect(page.locator('#kinds h3')).toHaveText(['Đô đốc', 'Lính khiên', 'Lính thương', 'Lính đổ bộ', 'Kỵ binh', 'Cung thủ', 'Mai rùa']);
  });
});

test.describe('playing', () => {
  test.beforeEach(async ({ page }) => {
    await setSwitch(page, 'battle', true);
  });

  test('plays against the machine from the opening, and takes the move back', async ({ page }) => {
    const before = await labels(page);
    await move(page, ...(await openingMove(page)));
    await myTurnAgain(page);
    await expect(page.locator('#log li')).toHaveCount(2);
    await expect(page.locator('#seaT')).toContainText('còn 19 nước');
    await expect(page.locator('#log b')).toHaveCount(0); // the raft does not lean yet
    await expect(page.locator('.pips i.on')).toHaveCount(0);
    await page.locator('#undo').click();
    expect(await labels(page)).toEqual(before);
    await expect(page.locator('#seaT')).toContainText('còn 21 nước');
  });

  test('answers at every level', async ({ page }) => {
    for (const level of [0, 1, 2, 3, 4, 5]) {
      await page.locator(`#lv${level}`).click();
      await setBoard(page, captains({ [at(6, 0)]: PIECE.duck, [at(2, 0)]: -PIECE.duck }), AFTER_CALM);
      await move(page, at(6, 0), at(5, 0));
      await myTurnAgain(page);
      await expect(page.locator('#log li'), `level ${level}`).toHaveCount(2);
    }
  });

  test('lets the player take the blue pieces at the bottom', async ({ page }) => {
    await page.locator('#side').click();
    await until(page, async () => (await page.locator('#log li.r').count()) === 1, 'the machine opens');
    const bottom = (await labels(page)).slice(at(8, 0));
    expect(bottom.filter((text) => text.includes('xanh')).length).toBeGreaterThan(6);
  });

  test('continues the game after a reload', async ({ page }) => {
    await move(page, ...(await openingMove(page)));
    await myTurnAgain(page);
    const board = await labels(page);
    await page.reload();
    expect(await labels(page)).toEqual(board);
  });

  test('moves around the board with the arrow keys', async ({ page }) => {
    await cell(page, RED).focus();
    await page.keyboard.press('ArrowUp');
    await expect(cell(page, at(6, 4))).toBeFocused();
  });
});

/** Two players on the 9x9 raft, so the test moves both sides. */
async function twoOnBigRaft(page) {
  await setSwitch(page, 'battle', true);
  await twoPlayers(page);
}

test.describe('the pieces', () => {
  test.beforeEach(({ page }) => twoOnBigRaft(page));

  test('moves each new piece its own way', async ({ page }) => {
    const middle = at(4, 4);
    await setBoard(page, captains({ [middle]: PIECE.monkey, [at(3, 3)]: -PIECE.duck }));
    expect(await targets(page, middle), 'monkey: a step, or a leap over a neighbour').toEqual([at(2, 2), at(3, 4), at(4, 3), at(4, 5), at(5, 4)]);
    await setBoard(page, captains({ [middle]: PIECE.gull }));
    expect(await targets(page, middle), 'gull: like a knight').toEqual([at(2, 3), at(2, 5), at(3, 2), at(3, 6), at(5, 2), at(5, 6), at(6, 3), at(6, 5)]);
    await setBoard(page, captains({ [middle]: PIECE.swordfish }));
    const diagonals = [1, 2, 3].flatMap((k) => [at(4 - k, 4 - k), at(4 - k, 4 + k), at(4 + k, 4 - k), at(4 + k, 4 + k)]);
    expect(await targets(page, middle), 'swordfish: up to three diagonally').toEqual(diagonals.sort((a, b) => a - b));
    await setBoard(page, captains({ [middle]: PIECE.turtle }));
    expect(await targets(page, middle), 'turtle: one step straight').toEqual([at(3, 4), at(4, 3), at(4, 5), at(5, 4)]);
  });

  test('tilts the raft both ways when a gull leaps', async ({ page }) => {
    await setBoard(page, captains({ [at(4, 4)]: PIECE.gull }), AFTER_CALM);
    await move(page, at(4, 4), at(2, 5));
    await says(page, 'Lượt quân xanh.');
    await expect(page.locator('#log li')).toHaveText(['Đỏ: Hải âu đi chéo lên phải, trên +1, phải +1.']);
  });

  test('lets the buffalo shove an enemy back one cell', async ({ page }) => {
    const from = at(5, 4), enemy = at(4, 4), behind = at(3, 4);
    await setBoard(page, captains({ [from]: PIECE.buffalo, [enemy]: -PIECE.duck }), AFTER_CALM);
    await cell(page, from).click();
    await expect(cell(page, enemy)).toHaveClass(/\bshove\b/);
    await label(page, enemy, /sẽ húc quân địch/);
    await cell(page, enemy).click();
    await says(page, 'Lượt quân xanh.');
    await expect(page.locator('#log li')).toContainText(['Húc Vịt.']);
    await label(page, enemy, /Trâu đỏ/);
    await label(page, behind, /Vịt xanh/);
    await expect(page.locator('#men .man')).toHaveCount(4);
  });

  test('cannot shove a piece that has another behind it', async ({ page }) => {
    await setBoard(page, captains({ [at(5, 4)]: PIECE.buffalo, [at(4, 4)]: -PIECE.duck, [at(3, 4)]: -PIECE.duck }));
    expect(await targets(page, at(5, 4))).not.toContain(at(4, 4));
  });

  test('wins by shoving the captain into the sea, but not during the calm opening', async ({ page }) => {
    const edge = at(0, 2), buffalo = at(1, 2), pieces = { [RED]: PIECE.captain, [edge]: -PIECE.captain, [buffalo]: PIECE.buffalo };
    await setBoard(page, pieces);
    expect(await targets(page, buffalo)).not.toContain(edge);
    await setBoard(page, pieces, AFTER_CALM);
    await move(page, buffalo, edge);
    await gameOver(page);
    await expect(page.locator('#log li')).toContainText(['Húc Thuyền trưởng xuống biển.']);
    await expect(page.locator('#endT')).toHaveText('Quân đỏ thắng!');
    await expect(page.locator('#endP')).toHaveText('Thuyền trưởng xanh đã rơi xuống biển sau 31 nước.');
  });

});

test.describe('the raft', () => {
  test.beforeEach(({ page }) => twoOnBigRaft(page));

  test('starts to lean when the calm opening ends', async ({ page }) => {
    await setBoard(page, captains({ [at(6, 0)]: PIECE.duck, [at(2, 0)]: -PIECE.duck }), { n: 20 });
    await expect(page.locator('#seaT')).toContainText('còn 1 nước');
    await move(page, at(6, 0), at(5, 0));
    await says(page, 'Lượt quân xanh.');
    await expect(page.locator('.pips i.on')).toHaveCount(0);
    await expect(page.locator('#seaT')).toHaveText('Biển êm: một phía đủ 5 vạch là bè trượt.');
    await move(page, at(2, 0), at(3, 0));
    await says(page, 'Lượt quân đỏ.');
    await expect(page.locator('.pips i.on')).toHaveCount(1);
  });

  test('gets rougher after the opening, on its own schedule', async ({ page }) => {
    for (const [n, text] of [[32, 'đủ 5 vạch'], [33, 'đủ 4 vạch'], [69, 'Siêu bão: một phía đủ 2 vạch']]) {
      await setBoard(page, captains(), { n });
      await expect(page.locator('#seaT'), `ply ${n}`).toContainText(text);
    }
  });

  test('holds the turtle and the friends beside it when the raft slides', async ({ page }) => {
    const turtle = at(4, 4), friend = at(4, 5), foe = at(4, 3), overboard = at(0, 8), mover = at(6, 8);
    const pieces = captains({ [turtle]: PIECE.turtle, [friend]: PIECE.duck, [foe]: -PIECE.duck, [overboard]: -PIECE.duck, [mover]: PIECE.duck });
    await setBoard(page, pieces, { ...AFTER_CALM, ns: -4 });
    await move(page, mover, at(5, 8));
    await until(page, async () => (await page.locator('#log').textContent()).includes('Bè trượt lên, rơi 1 quân xanh.'), 'the raft slides');
    await says(page, 'Lượt quân xanh.');
    await label(page, turtle, /Rùa đỏ/);
    await label(page, friend, /Vịt đỏ/);
    await label(page, at(3, 3), /Vịt xanh/); // an enemy is not held
    await label(page, at(4, 8), /Vịt đỏ/);
  });

  test('is a draw after fifty moves without a loss', async ({ page }) => {
    await setBoard(page, captains({ [at(6, 0)]: PIECE.duck }), { ...AFTER_CALM, quiet: 49 });
    await move(page, at(6, 0), at(5, 0));
    await gameOver(page);
    await expect(page.locator('#endT')).toHaveText('Hòa');
    await expect(page.locator('#endP')).toHaveText('50 nước liền không có quân nào bị ăn hay bị rơi.');
  });
});
