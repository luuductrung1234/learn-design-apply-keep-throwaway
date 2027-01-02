// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Luật chơi và AI. Không phụ thuộc giao diện, chạy được cả trong Node.
// Quân: 1 Thuyền trưởng, 2 Trâu, 3 Vịt, 4 Cua. Chỉ trong Đại Chiến: 5 Khỉ, 6 Hải âu, 7 Cá kiếm, 8 Rùa.
// Số dương = đỏ (phía dưới), số âm = xanh (phía trên). Bàn thường 7x7, bàn Đại Chiến 9x9.
const N = 7, QUIET = 40, WEIGHT = [0, 2, 3, 1, 2, 1, 1, 1, 3], VALUE = [0, 1000, 5, 4, 5, 4, 4, 4.5, 5];
const sizeOf = b => b.length === 81 ? 9 : 7;
const DIRS = [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
const ROCK = 1, HOLE = 2;
const STANDARD = { reach: 3, start: 5, crab: false, shuffle: true, superstorm: true, breaks: true, map: '0'.repeat(14) };
// Đại Chiến: luật cố định để giữ cân bằng, không theo Cài đặt hay mod.
// calm: số nước khai cuộc (tính cả hai bên) mà bè không nghiêng. Số lẻ: đỏ đi thêm một nước, xanh làm bè nghiêng trước.
// start, steady, late: số vạch để bè trượt. Các số này chọn bằng máy tự đấu, xem tests/balance.js.
const BATTLE = { battle: true, reach: 3, calm: 21, start: 5, steady: 4, late: 2, quiet: 50, crab: false, shuffle: false, superstorm: false, breaks: false, map: '0'.repeat(14) };
// Hàng sau sát mép bè, rồi đến hàng trước. Thuyền trưởng đứng hàng trước, không ở rìa.
const BACK = [8, 6, 7, 2, 3, 2, 7, 6, 8], FRONT = [3, 5, 3, 3, 1, 3, 3, 5, 3];
const calmLeft = g => g.r.battle ? Math.max(0, g.r.calm - g.n) : 0;

// Bè vỡ dần: từ nước BREAK_FROM, cứ BREAK_EVERY nước thì các ô đang nứt vỡ ra và vài ô khác bắt đầu nứt.
// Ô nào có nhiều quân đi qua thì dễ nứt hơn: mỗi lần đi qua cộng thêm WEAR vào phần cơ bản là 1.
const BREAK_FROM = 25, BREAK_EVERY = 5, WEAR = 1;
const batch = n => 2 + Math.floor((n - BREAK_FROM) / BREAK_EVERY); // đợt sau nứt nhiều ô hơn đợt trước

// Thứ tự xét quân khi trượt: quân ở phía trước xét trước, để quân sau biết phía trước đã trống chưa.
const ORDER = {};
for (const S of [7, 9]) for (const [dr, dc] of DIRS) ORDER[S + ':' + dr + ',' + dc] = Array.from({ length: S * S }, (_, i) => i)
  .sort((a, b) => ((b / S | 0) * dr + b % S * dc) - ((a / S | 0) * dr + a % S * dc));

// Số vạch cần để bè trượt, sau khi đã đi n nước.
function limitAt(n, r = STANDARD) {
  if (r.battle) { const after = n - r.calm; return after < 12 ? r.start : after < 48 ? r.steady : r.late; }
  return r.superstorm && n >= 32 ? 2 : Math.max(3, r.start - Math.floor(n / 8));
}
// map có 14 ký tự cho hàng 3 và hàng 4; hàng 5 tự đối xứng với hàng 3 để hai bên công bằng.
function blocksOf(map) {
  const out = Array(N * N).fill(0);
  [...map].forEach((ch, k) => { const v = +ch, c = k % N; if (k < N) out[2 * N + c] = out[4 * N + c] = v; else out[3 * N + c] = v; });
  return out;
}
function newGame(rules = STANDARD) {
  if (rules.battle) {
    const b = Array(81).fill(0);
    for (let c = 0; c < 9; c++) { b[c] = -BACK[c]; b[9 + c] = -FRONT[c]; b[63 + c] = FRONT[c]; b[72 + c] = BACK[c]; }
    return { b, ns: 0, ew: 0, turn: 1, quiet: 0, n: 0, over: null, r: { ...rules }, x: Array(81).fill(0), wear: Array(81).fill(0), crack: [], seed: 0 };
  }
  const row = rules.crab ? [4, 2, 3, 1, 3, 2, 4] : [3, 2, 3, 1, 3, 2, 3], b = Array(N * N).fill(0);
  if (rules.shuffle) for (let i = N - 1; i; i--) { const j = Math.floor(Math.random() * (i + 1)); [row[i], row[j]] = [row[j], row[i]]; }
  row.forEach((t, c) => { b[N + c] = -t; b[5 * N + c] = t; });
  // ns < 0: nghiêng lên trên; ew < 0: nghiêng sang trái
  return { b, ns: 0, ew: 0, turn: 1, quiet: 0, n: 0, over: null, r: { ...rules }, x: blocksOf(rules.map),
    wear: Array(N * N).fill(0), crack: [], seed: Math.floor(Math.random() * 2 ** 31) };
}
function reachOf(t, d, r) { // quân t đi được bao xa theo hướng thứ d
  if (t === 3) return d < 4 ? r.reach : 0;
  if (t === 4) return d === 2 || d === 3 ? 3 : d < 2 ? 1 : 0;
  return 1;
}
const ORTHO = [0, 1, 2, 3], DIAG = [4, 5, 6, 7];
const LEAPS = [[-2,-1],[-2,1],[2,-1],[2,1],[-1,-2],[-1,2],[1,-2],[1,2]];
// Một quân nhìn ra bàn cờ: các cách đi bên dưới dùng chung add và ray để ghi nước đi vào out.
function lookout(g, i) {
  const p = g.b[i], S = sizeOf(g.b), r = Math.floor(i / S), c = i % S, out = [];
  const inside = (y, x) => y >= 0 && x >= 0 && y < S && x < S;
  // Thêm một nước nếu ô đến hợp lệ. Trả về true nếu ô trống, để quân đi xa được tiếp.
  const add = (y, x, dr, dc) => {
    const to = y * S + x;
    if (!inside(y, x) || g.x[to]) return false;
    const q = g.b[to];
    if (q * p > 0) return false;
    out.push({ from: i, to, dr, dc, cap: q });
    return !q;
  };
  const ray = (d, far) => { const [dr, dc] = DIRS[d]; for (let k = 1; k <= far; k++) if (!add(r + dr * k, c + dc * k, dr, dc)) break; };
  return { g, i, p, S, r, c, out, inside, add, ray };
}
// Đại Chiến: Trâu đi thẳng vào quân địch thì húc nó lùi một ô, xuống biển nếu đang ở mép.
function shove(a, [dr, dc]) {
  const { g, i, p, S } = a, y = a.r + dr, x = a.c + dc, to = y * S + x;
  if (!a.inside(y, x)) return;
  const q = g.b[to];
  if (q * p >= 0) { a.add(y, x, dr, dc); return; }
  if (!a.inside(y + dr, x + dc)) { if (!calmLeft(g)) a.out.push({ from: i, to, dr, dc, cap: q, push: -1 }); return; }
  const back = to + dr * S + dc;
  if (!g.b[back] && !g.x[back]) a.out.push({ from: i, to, dr, dc, cap: 0, push: back });
}
const BATTLE_MOVES = {
  2: a => { for (const d of ORTHO) shove(a, DIRS[d]); for (const d of DIAG) a.ray(d, 1); },
  5: a => { // Khỉ đi thẳng một ô, hoặc nhảy qua quân kề bên
    for (const d of ORTHO) a.ray(d, 1);
    for (const [dr, dc] of DIRS) if (a.inside(a.r + dr, a.c + dc) && a.g.b[(a.r + dr) * a.S + a.c + dc]) a.add(a.r + 2 * dr, a.c + 2 * dc, dr, dc);
  },
  6: a => { for (const [y, x] of LEAPS) a.add(a.r + y, a.c + x, Math.sign(y), Math.sign(x)); },
  7: a => { for (const d of DIAG) a.ray(d, 3); },
  8: a => { for (const d of ORTHO) a.ray(d, 1); } };
function movesFrom(g, i) {
  const a = lookout(g, i), t = Math.abs(a.p);
  if (!a.p) return a.out;
  if (g.r.battle && BATTLE_MOVES[t]) BATTLE_MOVES[t](a);
  else for (let d = 0; d < 8; d++) a.ray(d, reachOf(t, d, g.r));
  return a.out;
}
function allMoves(g) {
  const out = [];
  for (let i = 0; i < g.b.length; i++) if (g.b[i] * g.turn > 0) out.push(...movesFrom(g, i));
  return out;
}
// Quân không trượt: Cua, và trong Đại Chiến là Rùa cùng các quân bên mình đứng kề cạnh nó.
function heldBy(b, S) {
  const held = new Set();
  for (let i = 0; i < b.length; i++) {
    const t = Math.abs(b[i]);
    if (t === 4) held.add(i);
    if (t !== 8) continue;
    held.add(i);
    const r = i / S | 0, c = i % S;
    for (const d of ORTHO) { const y = r + DIRS[d][0], x = c + DIRS[d][1]; if (y >= 0 && x >= 0 && y < S && x < S && b[y * S + x] * b[i] > 0) held.add(y * S + x); }
  }
  return held;
}
// path: [ô cũ, hàng mới, cột mới, có rơi không] cho từng quân
function slideAll(b, x, dr, dc) {
  const S = sizeOf(b), next = Array(b.length).fill(0), path = [], fell = [], held = heldBy(b, S);
  for (const i of held) next[i] = b[i];
  for (const i of ORDER[S + ':' + dr + ',' + dc]) {
    const p = b[i]; if (!p) continue;
    const r = i / S | 0, c = i % S, y = r + dr, z = c + dc, to = y * S + z, off = y < 0 || z < 0 || y >= S || z >= S;
    if (held.has(i) || (!off && (x[to] === ROCK || next[to]))) { next[i] = p; path.push([i, r, c, false]); continue; }
    if (off || x[to] === HOLE) { fell.push(i); path.push([i, y, z, true]); continue; }
    next[to] = p; path.push([i, y, z, false]);
  }
  return { b: next, path, fell };
}
// Một cặp phía đủ vạch thì mọi quân trượt về phía đó.
function tilt(b, x, ns, ew, lim) {
  let dr = 0, dc = 0;
  if (Math.abs(ns) >= lim) { dr = Math.sign(ns); ns = 0; }
  if (Math.abs(ew) >= lim) { dc = Math.sign(ew); ew = 0; }
  if (!dr && !dc) return { b, ns, ew, slide: null };
  const s = slideAll(b, x, dr, dc);
  return { b: s.b, ns, ew, slide: { dr, dc, fell: s.fell, path: s.path, before: b } };
}
// Đợt vỡ: ô đang nứt thành lỗ, quân đứng trên đó rơi xuống biển. Sửa thẳng x và b.
function breakCells(cells, x, b) {
  const fell = [];
  for (const i of cells) { x[i] = HOLE; if (b[i]) { fell.push([i, b[i]]); b[i] = 0; } }
  return { cells, fell };
}
// Có quân bị ăn hoặc bị rơi thì đếm lại từ đầu. Khai cuộc lặng sóng chưa đếm.
const quietAfter = (g, m, slide, broke) => calmLeft(g) || m.cap || (slide && slide.fell.length) || (broke && broke.fell.length) ? 0 : g.quiet + 1;
// Trạng thái sau nước đi, kèm những gì đã xảy ra để giao diện diễn lại.
function play(g, m) {
  let b = g.b.slice(), ns, ew, slide = null;
  const calm = calmLeft(g), w = calm ? 0 : WEIGHT[Math.abs(b[m.from])];
  const won = () => { const red = b.includes(1), blue = b.includes(-1); return red && blue ? null : red ? 1 : blue ? -1 : -g.turn; };
  if (m.push >= 0) b[m.push] = b[m.to]; // quân bị húc lùi một ô
  b[m.to] = b[m.from]; b[m.from] = 0;
  ns = g.ns + m.dr * w; ew = g.ew + m.dc * w;
  const peak = { ns, ew };
  let over = Math.abs(m.cap) === 1 ? won() : null;
  if (over === null && !calm) {
    ({ b, ns, ew, slide } = tilt(b, g.x, ns, ew, limitAt(g.n, g.r)));
    if (slide) over = won();
  }
  let x = g.x, crack = g.crack, broke = null;
  if (over === null && crack.length && (g.n + 1) % BREAK_EVERY === 0) {
    x = x.slice(); if (!slide) b = b.slice();
    broke = breakCells(crack, x, b);
    crack = []; over = won();
  }
  const quiet = quietAfter(g, m, slide, broke);
  if (over === null && quiet >= (g.r.quiet || QUIET)) over = 0;
  return { b, ns, ew, turn: -g.turn, quiet, n: g.n + 1, over, r: g.r, x, wear: g.wear, crack, seed: g.seed, slide, broke, peak };
}
function dice(seed) { // ngẫu nhiên có hạt giống, để Đi lại không làm đổi kết quả
  let t = seed + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
// Nước đi thật: như play, rồi cộng độ mòn và chọn ô nứt mới. AI chỉ dùng play nên không biết trước ô nào sẽ nứt.
function advance(g, m) {
  const nx = play(g, m);
  if (!g.r.breaks) return nx;
  const wear = g.wear.slice();
  for (let i = m.from; i !== m.to;) { i += m.dr * N + m.dc; wear[i]++; }
  if (nx.slide) for (const [i, y, x, fell] of nx.slide.path) if (!fell && y * N + x !== i) wear[y * N + x]++;
  nx.wear = wear;
  if (nx.over === null && nx.n >= BREAK_FROM && nx.n % BREAK_EVERY === 0) {
    const pool = nx.x.map((v, i) => i).filter(i => !nx.x[i]), out = [];
    for (let k = batch(nx.n); k && pool.length; k--) {
      let t = dice(g.seed + nx.n * 101 + k) * pool.reduce((a, i) => a + 1 + WEAR * wear[i], 0), j = 0;
      while (j < pool.length - 1 && (t -= 1 + WEAR * wear[pool[j]]) > 0) j++;
      out.push(pool.splice(j, 1)[0]);
    }
    nx.crack = out;
  }
  return nx;
}
// Đại Chiến: điểm vị trí theo khoảng cách tới mép, để máy biết rút quân khỏi rìa trong lúc khai cuộc.
const INLAND = [-1, 0, .45, .6, .65];
function score(g) {
  let s = 0;
  const S = sizeOf(g.b), battle = g.r.battle;
  for (let i = 0; i < g.b.length; i++) { const p = g.b[i]; if (!p) continue;
    const t = Math.abs(p), r = Math.floor(i / S), c = i % S, edge = Math.min(r, c, S - 1 - r, S - 1 - c);
    s += Math.sign(p) * (VALUE[t] + (battle ? INLAND[edge] * (t === 1 ? 3 : 1) : edge * (t === 1 ? .35 : .12))); }
  return s * g.turn;
}
// Tìm nước đi. budget giới hạn số thế cờ được xét, để máy yếu hay mạnh đều chơi ngang sức nhau.
let nodes = 0, budget = Infinity;
const history = new Float64Array(81 * 81);
const spend = () => { if (++nodes > budget) throw 'hết lượt nghĩ'; };
// Đại Chiến: xét tiếp các nước ăn quân, để máy không dừng giữa một cuộc đổi quân.
function settle(g, a, b, left) {
  const now = score(g);
  if (now >= b || !left) return now;
  spend();
  let best = Math.max(a, now);
  const takes = allMoves(g).filter(m => m.cap).sort((x, y) => VALUE[Math.abs(y.cap)] - VALUE[Math.abs(x.cap)]);
  for (const m of takes) {
    const nx = play(g, m);
    best = Math.max(best, nx.over === null ? -settle(nx, -b, -best, left - 1) : nx.over * g.turn * 5000);
    if (best >= b) break;
  }
  return best;
}
function search(g, depth, a, b) {
  if (g.over !== null) return g.over * g.turn * (5000 + depth);
  if (!depth) return g.r.battle ? settle(g, a, b, 4) : score(g);
  spend();
  const ms = allMoves(g);
  if (!ms.length) return -(5000 + depth); // hết nước đi là thua
  for (const m of ms) m.v = m.cap ? 1e9 + VALUE[Math.abs(m.cap)] : history[m.from * 81 + m.to];
  ms.sort((x, y) => y.v - x.v);
  for (const m of ms) {
    a = Math.max(a, -search(play(g, m), depth - 1, -b, -a));
    if (a >= b) { if (!m.cap) history[m.from * 81 + m.to] += depth * depth; break; }
  }
  return a;
}
// noise: độ ngẫu nhiên khi chọn; slip: tỉ lệ đi đại; budget: số thế cờ tối đa, nghĩ sâu dần đến khi hết.
const LEVELS = [
  { name: 'Tập chơi', depth: 1, noise: 4, slip: .4 },
  { name: 'Dễ', depth: 1, noise: 3, slip: 0 },
  { name: 'Vừa', depth: 2, noise: .5, slip: .12 },
  { name: 'Khó', depth: 3, noise: .3, slip: 0 },
  { name: 'Rất khó', depth: 4, noise: .3, slip: 0 },
  { name: 'Cao thủ', depth: 9, noise: .05, slip: 0, budget: 100000 }];
function* thinking(g, lv) { // yield giữa các nhánh để trang không bị đứng
  let ms = allMoves(g), pick = ms[0] || null;
  if (ms.length < 2) return pick;
  if (lv.slip && Math.random() < lv.slip) return ms[Math.floor(Math.random() * ms.length)];
  nodes = 0; history.fill(0);
  for (let d = lv.budget ? 2 : lv.depth; d <= lv.depth; d++) {
    let best = -1e9, top = null;
    try {
      for (const m of ms) {
        budget = lv.budget ? lv.budget / (g.r.battle ? 2 : 1) : Infinity; // bàn 9x9 xét mỗi thế lâu hơn
        const v = -search(play(g, m), d - 1, -1e9, -(best - lv.noise)) + Math.random() * lv.noise;
        m.s = v; if (v > best) { best = v; top = m; }
        if (d > 3) { const n = nodes; yield; nodes = n; }
      }
    } catch (e) { if (e !== 'hết lượt nghĩ') throw e; if (top) pick = top; break; }
    pick = top; if (Math.abs(best) > 4000) break;
    ms = [top, ...ms.filter(m => m !== top)];
  }
  budget = Infinity; return pick;
}
function choose(g, lv) { const it = thinking(g, lv); let r = it.next(); while (!r.done) r = it.next(); return r.value; }

// Câu đố: đỏ có chắc thắng trong k nước của mình không?
function holds(nx, k) { // sau khi đỏ vừa đi, mọi nước đáp của xanh đều dẫn đến đỏ thắng trong k nước
  if (nx.over !== null) return nx.over === 1;
  if (k < 1) return false;
  const rs = allMoves(nx);
  return rs.length > 0 && rs.every(r => { const g = play(nx, r); return g.over === 1 || (g.over === null && winIn(g, k)); });
}
function winIn(g, k) { return k > 0 && allMoves(g).some(m => holds(play(g, m), k - 1)); }
function winners(g, k) { return allMoves(g).filter(m => holds(play(g, m), k - 1)); }
// Nước đáp tốt nhất của xanh trong câu đố: thoát nếu thoát được, không thì cầm cự lâu nhất.
function defend(nx, k) {
  let best = null, long = -1;
  for (const r of allMoves(nx)) {
    const g = play(nx, r); if (g.over === 1) { if (long < 0) { best = r; long = 0; } continue; }
    let d = 1; while (d <= k && !winIn(g, d)) d++;
    if (g.over === -1) d = k + 2;
    if (d > long) { long = d; best = r; }
  }
  return best;
}
const LETTER = ' CTVX';
function readPuzzle(s) { // bàn|ns|ew|n|số nước|từ|đến
  const [text, ns, ew, n, k, from, to] = s.split('|'), b = [];
  for (const ch of text) { if (ch > '0' && ch <= '9') for (let i = 0; i < +ch; i++) b.push(0); else { const t = LETTER.indexOf(ch.toUpperCase()); b.push(ch === ch.toUpperCase() ? t : -t); } }
  const r = { ...STANDARD, shuffle: false, breaks: false };
  return { g: { b, ns: +ns, ew: +ew, turn: 1, quiet: 0, n: +n, over: null, r, x: blocksOf(r.map), wear: Array(N * N).fill(0), crack: [], seed: 0 }, k: +k, first: { from: +from, to: +to } };
}
function writePuzzle(g, k, m) {
  const text = g.b.map(p => p ? (p > 0 ? LETTER[p] : LETTER[-p].toLowerCase()) : '.').join('').replace(/\.{1,9}/g, x => x.length);
  return [text, g.ns, g.ew, g.n, k, m.from, m.to].join('|');
}

// Cho Node dùng khi kiểm tra; trình duyệt bỏ qua.
if (typeof module !== 'undefined') module.exports = { STANDARD, BATTLE, WEIGHT, VALUE, calmLeft, heldBy, newGame, movesFrom, allMoves, play, advance, choose, limitAt, LEVELS, holds, winIn, winners, defend, readPuzzle, writePuzzle };
