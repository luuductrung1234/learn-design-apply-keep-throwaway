// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Helpers shared by the two raft games.
import { expect, until } from './fixtures.mjs';

export const cell = (page, index) => page.locator(`#c${index}`);

export const labels = (page) => page.locator('#grid button').evaluateAll((all) => all.map((b) => b.getAttribute('aria-label')));

/** Starts a new game on a chosen board. pieces: { cell: piece }, positive is red. */
export async function setBoard(page, pieces, state = {}) {
  await page.evaluate((want) => (window.__board = want), { pieces, state });
  await page.locator('#new').click();
}

export async function move(page, from, to) {
  await cell(page, from).click();
  await expect(cell(page, to)).toHaveClass(/\bgo\b/);
  await cell(page, to).click();
}

export const myTurnAgain = (page) => until(page, () => page.locator('#undo').isEnabled(), 'the machine replies');
export const gameOver = (page) => until(page, () => page.locator('#end').isVisible(), 'the game ends');
