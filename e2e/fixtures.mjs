// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// What every UI test gets: repeatable randomness, no outside requests, a fast clock,
// and a failure when the page logs an error.
import { test as base, expect } from '@playwright/test';

export { expect };

// Runs in the page before its scripts: the same random numbers on every run,
// and a list of the audio contexts the page creates.
function prepare() {
  let seed = 20260101;
  const next = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  Math.random = next;
  crypto.getRandomValues = (array) => {
    for (let i = 0; i < array.length; i++) array[i] = Math.floor(next() * 2 ** 32);
    return array;
  };
  const Real = window.AudioContext;
  window.__audio = [];
  window.AudioContext = class extends Real {
    constructor(options) {
      super(options);
      window.__audio.push(this);
    }
  };
}

export const test = base.extend({
  page: async ({ page }, use) => {
    const errors = [];
    // A test that provokes an error on purpose pushes a pattern for it here.
    page.expectedErrors = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
    // Web fonts are the only outside requests. Tests must not depend on the network.
    await page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (route) => route.fulfill({ contentType: 'text/css', body: '' }));
    await page.addInitScript(prepare);
    // Timers still run by themselves. The clock only lets a test skip over animations.
    await page.clock.install();
    await use(page);
    const unexpected = errors.filter((text) => !page.expectedErrors.some((pattern) => pattern.test(text)));
    expect(unexpected, 'errors logged by the page').toEqual([]);
  },
});

/** Skips ahead in page time until check() is true. */
export async function until(page, check, message) {
  await expect.poll(async () => {
    await page.clock.runFor(700);
    return check();
  }, { message, timeout: 20_000, intervals: [20] }).toBeTruthy();
}

export const noSidewaysScroll = async (page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

export const musicState = (page) => page.evaluate(() => window.__audio.map((context) => context.state).join());

/**
 * Lets a test choose the board of a raft game: window.__board, when set, replaces the
 * opening position that engine.js returns from newGame().
 */
export const allowBoards = (page) =>
  page.route('**/engine.js', async (route) => {
    const response = await route.fetch();
    const patch = `
;{ const real = newGame; newGame = (...args) => {
  const game = real(...args), want = window.__board;
  if (!want) return game;
  const b = Array(game.b.length).fill(0); // 49 cells, or 81 in the Grand Battle of shaken-raft-v2
  for (const [i, piece] of Object.entries(want.pieces)) b[i] = piece;
  return Object.assign(game, { ns: 0, ew: 0, turn: 1, quiet: 0, n: 0 }, want.state, { b });
}; }`;
    await route.fulfill({ response, body: (await response.text()) + patch });
  });
