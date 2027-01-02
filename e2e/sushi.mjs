// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Helpers for the sushi game: a chosen position instead of a dealt one.
/* global SushiData, SushiEngine */
import { expect, until } from './fixtures.mjs';

export const act = (page, name) => page.locator(`#game [data-act="${name}"]`);
export const supply = (page, i) => page.locator(`#supply [data-sup="${i}"]`);
export const myTurn = (page) => until(page, async () => (await page.locator('#game[aria-busy="false"]').count()) === 1 && page.locator('#banner').isHidden(), 'the player can move');

export const confirm = (page) => act(page, 'confirm').click();

/** From the title screen: starts a game with the current setup. */
export async function start(page) {
  await page.locator('[data-act="start"]').click();
  await myTurn(page);
}

/**
 * Saves a game against one machine and continues it. you: fields of your stall.
 * supply: what the market has. points: your first dish is worth this. guests: how many
 * visitors wait who can be won with kitchen bonuses alone. them: fields of the machine's stall.
 */
export async function setGame(page, { you = {}, them = {}, supply: stock, points, guests = 0 }) {
  await page.evaluate((want) => {
    const state = SushiEngine.newGame(2, 7);
    Object.assign(state.players[0], want.you);
    Object.assign(state.players[1], want.them);
    if (want.stock) state.supply = want.stock;
    if (want.points !== undefined) state.market[0][0] = SushiData.DISHES.findIndex((d) => d.counter === 0 && d.pts === want.points);
    const plain = SushiData.VISITORS.map((v, id) => ({ v, id })).filter(({ v }) => !v.counter.some(Boolean));
    state.visitors = plain.slice(0, want.guests).map(({ id }) => id);
    const meta = { mode: 'pve', seats: [{ name: 'Quán Thử', ai: null }, { name: 'Quán Máy 1', ai: 'easy' }] };
    localStorage.setItem('night-sushi-market:save', JSON.stringify({ v: 2, S: state, meta }));
  }, { you, them, stock, points, guests });
  await page.reload();
  await page.locator('[data-act="resume"]').click();
  await myTurn(page);
  await expect(page.locator('#game')).toBeVisible();
}
