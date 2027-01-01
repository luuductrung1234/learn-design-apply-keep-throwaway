// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Playing a match.
import { test, expect, until, noSidewaysScroll } from './fixtures.mjs';
import { openGalaxy, setMatch, pickTwo, canAct, handCard, unit } from './galaxy.mjs';

test('teaches how to read a card on the first visit only', async ({ page }) => {
  await openGalaxy(page, { guide: true });
  await expect(page.locator('#guide')).toBeVisible();
  await expect(page.locator('#legend li')).toHaveCount(8);
  await expect(page.locator('#states li')).toHaveCount(5);
  await page.getByRole('button', { name: 'Đã hiểu, vào trận' }).click();
  await page.reload();
  await expect(page.locator('#offer')).toBeVisible();
  await expect(page.locator('#guide')).toBeHidden();
  await page.locator('#help').click();
  await expect(page.locator('#guide')).toBeVisible();
});

test('opens a match with three new cards to pick from', async ({ page }) => {
  await openGalaxy(page);
  await expect(page.locator('#offer [data-offer]')).toHaveCount(3);
  await expect(page.locator('#hand0 .mini')).toHaveCount(2);
  await expect(page.locator('#hand1 .mini')).toHaveCount(2);
  await expect(page.locator('#say')).toHaveText('Bạn đang chọn lá.');
  await expect(page.locator('#react li')).not.toHaveCount(0);
  await expect(page.locator('#keys li')).not.toHaveCount(0);
  await expect(page.locator('#fleet img')).toHaveCount(3);
  await noSidewaysScroll(page);
});

test('can look at the board before picking, then takes two cards', async ({ page }) => {
  await openGalaxy(page);
  await page.locator('#peek').click();
  await expect(page.locator('#offer')).toHaveClass('peek');
  await page.locator('#peek').click();
  await expect(page.locator('#offer')).not.toHaveClass('peek');
  await pickTwo(page);
  await expect(page.locator('#hand0 .mini')).toHaveCount(4);
  await expect(page.locator('#done')).toBeEnabled();
});

for (const [level, name] of [[0, 'Tân binh'], [1, 'Phi công'], [2, 'Đô đốc']]) {
  test(`the machine takes its turn as ${name}`, async ({ page }) => {
    await openGalaxy(page);
    await page.locator(`#lv${level}`).click();
    await expect(page.locator(`#lv${level}`)).toHaveText(name);
    await pickTwo(page);
    await page.locator('#done').click();
    await until(page, async () => (await page.locator('#offer').isVisible()) && (await page.locator('#offer .top').textContent()).includes('Bạn lấy 2 trong 3'), 'it is the player\'s turn again');
    await expect(page.locator('#log')).not.toBeEmpty();
  });
}

test('deploys a card and burns another', async ({ page }) => {
  await openGalaxy(page);
  await setMatch(page, { hand: [[{ cost: 2 }, {}, {}], [{}]], power: [5, 5] });
  await handCard(page, 0).click();
  await page.locator('#a-play').click();
  await canAct(page);
  await expect(page.locator('#field0 .mini')).toHaveCount(1);
  await expect(page.locator('#ship0 .pw i')).toHaveText('3');
  await handCard(page, 0).click();
  await page.locator('#a-burn').click();
  await canAct(page);
  await expect(page.locator('#hand0 .mini')).toHaveCount(1);
  await expect(page.locator('#ship0 .pw i')).toHaveText('4');
  await handCard(page, 0).click();
  await expect(page.locator('#a-burn')).toBeDisabled(); // once a turn
});

test('fuses two cards into one', async ({ page }) => {
  await openGalaxy(page);
  await setMatch(page, { hand: [[{ els: [0] }, { els: [1] }], []] });
  await handCard(page, 0).click();
  await page.locator('#a-fuse').click();
  await expect(page.locator('#say')).toHaveText('Chạm lá thứ hai để ghép.');
  await expect(handCard(page, 1).locator('.mix')).not.toBeEmpty();
  await handCard(page, 1).click();
  await canAct(page);
  await expect(page.locator('#hand0 .mini')).toHaveCount(1);
  await expect(page.locator('#log')).toContainText('Ghép thành phản ứng');
});

test('says why a card cannot be deployed', async ({ page }) => {
  await openGalaxy(page);
  await setMatch(page, { hand: [[{ cost: 5 }], []], power: [2, 2] });
  await handCard(page, 0).click();
  await expect(page.locator('#a-play')).toBeDisabled();
  await expect(page.locator('#acts .why')).toHaveText('Chưa xuất kích được: thiếu 3 năng lượng.');
});

test('makes units fight, guards first', async ({ page }) => {
  await openGalaxy(page);
  await setMatch(page, { field: [[{ atk: 3, def: 5 }], [{ atk: 1, def: 3, keys: ['guard'] }, {}]] });
  await unit(page, 101).click();
  await expect(page.locator('#arena .mini.aim')).toHaveCount(1); // only the guard
  await unit(page, 102).click();
  await canAct(page);
  await expect(page.locator('#field1 .mini')).toHaveCount(1);
  await expect(unit(page, 101).locator('.n.def i')).toHaveText('4');
});

test('wins by destroying the enemy ship, and starts again', async ({ page }) => {
  await openGalaxy(page);
  await setMatch(page, { field: [[{ atk: 5 }], []], hp: [40, 4] });
  await unit(page, 101).click();
  await expect(page.locator('#a-ship')).toBeEnabled();
  await page.locator('#a-ship').click();
  await until(page, () => page.locator('#end').isVisible(), 'the match ends');
  await expect(page.locator('#endT')).toHaveText('Bạn thắng!');
  await expect(page.locator('#stat')).toHaveText('Bạn thắng 1, máy thắng 0.');
  await page.locator('#again').click();
  await expect(page.locator('#end')).toBeHidden();
  await expect(page.locator('#offer [data-offer]')).toHaveCount(3);
});

test('loses when the machine destroys your ship', async ({ page }) => {
  await openGalaxy(page);
  await setMatch(page, { field: [[], [{ atk: 9, def: 9 }]], hp: [3, 40] });
  await page.locator('#done').click();
  await until(page, () => page.locator('#end').isVisible(), 'the match ends');
  await expect(page.locator('#endT')).toHaveText('Máy thắng');
});

test('lets two players share the screen', async ({ page }) => {
  await openGalaxy(page);
  await page.locator('#m-two').click();
  await expect(page.locator('#lv')).toBeHidden();
  await expect(page.locator('#offer .top')).toContainText('Bên Lục lấy 2 trong 3');
  await pickTwo(page);
  await page.locator('#done').click();
  await until(page, async () => (await page.locator('#offer').isVisible()) && (await page.locator('#offer .top').textContent()).includes('Bên Lam'), 'the second player picks');
});

test('continues the match after a reload, and can drop it', async ({ page }) => {
  await openGalaxy(page);
  await pickTwo(page);
  const names = () => page.locator('#hand0 .mini').evaluateAll((all) => all.map((b) => b.getAttribute('aria-label')));
  const hand = await names();
  await page.reload();
  expect(await names()).toEqual(hand);
  await page.locator('#new').click();
  await expect(page.locator('#hand0 .mini')).toHaveCount(2);
});

test('explains what the pointer rests on', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a mouse only; phones use a long press');
  await openGalaxy(page);
  await pickTwo(page);
  await page.locator('#ship0 .hp').hover();
  await until(page, () => page.locator('#tip').isVisible(), 'the explanation shows');
  await expect(page.locator('#tip')).toContainText('Máu tàu mẹ: 40/40');
});
