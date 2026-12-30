// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Pieces: 1 captain, 2 buffalo (heavy), 3 duck (runner). Positive = player (bottom), negative = machine (top).
const N = 7, REACH = 3, QUIET = 40, WEIGHT = [0, 2, 3, 1], VALUE = [0, 1000, 5, 4];
const DIRS = [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
const limitAt = n => Math.max(3, 5 - Math.floor(n / 8)); // the storm: fewer marks needed as the game goes on

function newGame() {
  const b = Array(N * N).fill(0);
  [3, 2, 3, 1, 3, 2, 3].forEach((t, c) => { b[N + c] = -t; b[5 * N + c] = t; });
  return { b, ns: 0, ew: 0, turn: 1, quiet: 0, n: 0, over: null }; // ns < 0 leans to the top, ew < 0 leans left
}
function movesFrom(g, i) {
  const p = g.b[i], duck = Math.abs(p) === 3, r = Math.floor(i / N), c = i % N, out = [];
  if (!p) return out;
  for (let d = 0; d < (duck ? 4 : 8); d++) {
    const [dr, dc] = DIRS[d];
    for (let k = 1; k <= (duck ? REACH : 1); k++) {
      const y = r + dr * k, x = c + dc * k;
      if (y < 0 || x < 0 || y >= N || x >= N) break;
      const q = g.b[y * N + x];
      if (q * p > 0) break;
      out.push({ from: i, to: y * N + x, dr, dc, cap: q });
      if (q) break;
    }
  }
  return out;
}
function allMoves(g) {
  const out = [];
  for (let i = 0; i < N * N; i++) if (g.b[i] * g.turn > 0) out.push(...movesFrom(g, i));
  return out;
}
function play(g, m) { // next state, plus what happened so the page can animate it
  let b = g.b.slice(), ns = g.ns, ew = g.ew, slide = null;
  const w = WEIGHT[Math.abs(b[m.from])], lim = limitAt(g.n);
  const won = () => { const me = b.includes(1), ai = b.includes(-1); return me && ai ? null : me ? 1 : ai ? -1 : -g.turn; };
  b[m.to] = b[m.from]; b[m.from] = 0;
  ns += m.dr * w; ew += m.dc * w;
  const peak = { ns, ew };
  let over = won();
  if (over === null) {
    let dr = 0, dc = 0;
    if (Math.abs(ns) >= lim) { dr = Math.sign(ns); ns = 0; }
    if (Math.abs(ew) >= lim) { dc = Math.sign(ew); ew = 0; }
    if (dr || dc) {
      const next = Array(N * N).fill(0), fell = [];
      b.forEach((p, i) => { if (!p) return;
        const y = Math.floor(i / N) + dr, x = i % N + dc;
        if (y < 0 || x < 0 || y >= N || x >= N) fell.push(i); else next[y * N + x] = p; });
      slide = { dr, dc, fell, before: b }; b = next; over = won();
    }
  }
  const quiet = m.cap || (slide && slide.fell.length) ? 0 : g.quiet + 1;
  if (over === null && quiet >= QUIET) over = 0;
  return { b, ns, ew, turn: -g.turn, quiet, n: g.n + 1, over, slide, peak };
}
function score(g) {
  let s = 0;
  for (let i = 0; i < N * N; i++) { const p = g.b[i]; if (!p) continue;
    const t = Math.abs(p), r = Math.floor(i / N), c = i % N, edge = Math.min(r, c, N - 1 - r, N - 1 - c);
    s += Math.sign(p) * (VALUE[t] + edge * (t === 1 ? .35 : .12)); }
  return s * g.turn;
}
function search(g, depth, a, b) {
  if (g.over !== null) return g.over * g.turn * (5000 + depth);
  if (!depth) return score(g);
  const ms = allMoves(g).sort((x, y) => VALUE[Math.abs(y.cap)] - VALUE[Math.abs(x.cap)]);
  if (!ms.length) return 0;
  for (const m of ms) { a = Math.max(a, -search(play(g, m), depth - 1, -b, -a)); if (a >= b) break; }
  return a;
}
function choose(g, depth, noise) {
  let best = -1e9, pick = null;
  for (const m of allMoves(g)) {
    const v = -search(play(g, m), depth - 1, -1e9, -(best - noise)) + Math.random() * noise;
    if (v > best) { best = v; pick = m; }
  }
  return pick;
}
const LEVELS = [[1, 3], [2, .5], [4, .3]]; // search depth, randomness

// Lets Node load the rules for tests; ignored by the browser.
if (typeof module !== 'undefined') module.exports = { newGame, movesFrom, allMoves, play, choose, limitAt, LEVELS };
