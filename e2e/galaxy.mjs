// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Helpers for the card game: a chosen match instead of a random one.
/* global makeCard, newCode, newGame */
import { expect, until } from './fixtures.mjs';

export const handCard = (page, index) => page.locator(`[data-hand="0,${index}"]`);
export const unit = (page, id) => page.locator(`#arena [data-unit="${id}"]`);

export async function openGalaxy(page, { guide = false } = {}) {
  // The guide opens on the first visit only. Most tests are not about it.
  if (!guide) await page.addInitScript(() => localStorage.setItem('thienha-guide', '1'));
  await page.goto('/unfound-galaxy/');
}

/**
 * Replaces the match with a plain one and reopens the page, which continues it.
 * hand and field: one list per side, of card fields to change. A field card may also set the unit's hits.
 */
export async function setMatch(page, { hand = [[], []], field = [[], []], hp = [40, 40], power = [9, 9], mode = 'ai' }) {
  await page.evaluate((want) => {
    const card = (change = {}) => ({ ...makeCard(newCode()), els: [0], cost: 1, atk: 3, def: 3, keys: [], fx: [], need: null, ...change });
    const game = newGame(() => card());
    let id = 100;
    const unit = (p, { hits = 1, ...change }) => {
      const made = card(change);
      return { id: ++id, p, card: made, atk: made.atk, def: made.def, max: made.def, keys: [...made.keys], hits, ice: 0, mute: false };
    };
    Object.assign(game, {
      phase: 'main', turn: 0, turns: [3, 3], offer: [], hp: want.hp, power: want.power,
      hand: want.hand.map((cards) => cards.map(card)),
      field: want.field.map((units, p) => units.map((change) => unit(p, change))),
    });
    const kept = { ...game, make: undefined, log: undefined };
    localStorage.setItem('thienha', JSON.stringify({ mode: want.mode, level: 1, stat: { w: 0, l: 0 }, museum: [], made: 0, music: true, game: kept, lines: [] }));
  }, { hand, field, hp, power, mode });
  await page.reload();
  await expect(page.locator('#offer')).toBeHidden();
}

/** Takes the two cards of an offer. */
export async function pickTwo(page) {
  await page.locator('[data-offer="0"]').click();
  await until(page, async () => (await page.locator('#offer .top').textContent()).includes('chọn thêm 1 lá'), 'the first card is taken');
  await page.locator('[data-offer="0"]').click();
  await until(page, () => page.locator('#offer').isHidden(), 'the offer closes');
}

export const canAct = (page) => until(page, () => page.locator('#done').isEnabled(), 'the player can act');
