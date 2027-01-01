// Luật đấu và máy. Bên 0 (dưới, đi trước) và bên 1 (trên).
const HP = 40, HAND = 4, FIELD = 4, MAXPOWER = 9, STORM = 12; // từ lượt STORM của mỗi bên, bão mặt trời bào mòn tàu mẹ
const LATE = { hp: 0, card: 0, power: [1, 1, 1] }; // bù cho bên đi sau: thêm 1 năng lượng trong 3 lượt đầu
let unitId = 1;
const roll = g => { g.s = g.s + 0x6D2B79F5 | 0; let t = Math.imul(g.s ^ g.s >>> 15, 1 | g.s); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const note = (g, e) => { if (g.log) g.log.push(e); }; // ghi lại sự kiện để giao diện diễn lần lượt
const now = v => ({ atk: v.atk, def: Math.max(0, v.def), max: v.max }); // chỉ số ngay lúc sự kiện xảy ra
const BLANK = { code: '????', look: { parts: [], seed: 1 }, els: [0], name: 'Lá chưa biết', cost: 3, atk: 3, def: 3, keys: [], fx: [], need: null, rarity: 'common', blank: true }; // máy không được biết trước lá sẽ chế tạo
const fresh = g => g.dream ? BLANK : g.make();

function newGame(make = () => makeCard()) {
  const g = { hp: [HP, HP + LATE.hp], power: [0, 0], turns: [0, 0], hand: [[], []], field: [[], []], turn: 0, phase: '', offer: [], over: null, s: Math.floor(Math.random() * 2 ** 31), played: 0, burned: false, fused: false, extra: [0, 0], log: [], make };
  g.make = make; for (const p of [0, 1]) while (g.hand[p].length < 2 + (p ? LATE.card : 0)) g.hand[p].push(make());
  beginTurn(g); return g;
}
const copy = g => ({ ...g, hp: [...g.hp], power: [...g.power], turns: [...g.turns], hand: [[...g.hand[0]], [...g.hand[1]]], field: g.field.map(f => f.map(u => ({ ...u, keys: [...u.keys] }))), offer: [...g.offer], extra: [...g.extra], log: null });
const dream = g => { const c = copy(g); c.dream = true; c.s = Math.floor(Math.random() * 2 ** 31); return c; };
const has = (u, k) => u.keys.includes(k), force = u => u.atk + u.def;
const tauntOf = (g, p) => g.field[p].filter(u => has(u, 'guard'));

/* ---------- Hiệu ứng ---------- */
const isEl = (u, e) => u.card.els.includes(e);
function holds(g, c, p, u, e) {
  const f = g.field, o = 1 - p;
  switch (c) { case 'behind': return g.hp[p] < g.hp[o]; case 'ahead': return g.hp[p] > g.hp[o]; case 'three': return f[p].length >= 3; case 'alone': return f[p].length === 1; case 'fewer': return f[o].length > f[p].length;
    case 'empty': return g.hand[p].length <= 1; case 'full': return g.hand[p].length >= 3; case 'spent': return g.power[p] === 0; case 'late': return g.turns[p] >= 6; case 'low': return g.hp[p] <= 10; case 'strong': return u && u.atk >= 5; case 'first': return g.played <= 1; case 'kin': return f[p].some(v => v !== u && isEl(v, e)); case 'foekin': return f[o].some(v => isEl(v, e)); case 'rich': return g.hand[o].length > g.hand[p].length; }
  return true;
}
function aim(g, x, p, u, e) { // danh sách mục tiêu
  const mine = g.field[p].filter(v => v !== u && v.def > 0), foes = g.field[1 - p].filter(v => v.def > 0), top = l => l.length ? [l.reduce((a, b) => force(b) > force(a) ? b : a)] : [], any = l => l.length ? [l[Math.floor(roll(g) * l.length)]] : [];
  switch (x) { case 'es': return top(foes); case 'ew': return foes.length ? [foes.reduce((a, b) => force(b) < force(a) ? b : a)] : []; case 'er': return any(foes); case 'ea': return foes; case 'as': return top(mine); case 'ar': return any(mine); case 'aa': return mine; case 'ak': return mine.filter(v => isEl(v, e)); case 'ek': return foes.filter(v => isEl(v, e)); case 'self': return u && u.def > 0 ? [u] : []; case 'all': return [...mine, ...foes, ...(u && u.def > 0 ? [u] : [])]; }
  return [];
}
function hurtShip(g, p, n) { g.hp[p] -= n; note(g, { k: 'ship', p, n: -n, hp: g.hp[p] }); if (g.hp[p] <= 0 && g.over === null) g.over = 1 - p; }
function healShip(g, p, n) { const v = Math.min(n, HP - g.hp[p]); if (v > 0) { g.hp[p] += v; note(g, { k: 'ship', p, n: v, hp: g.hp[p] }); } }
function hit(g, v, n) { // trả về sát thương thật
  if (n <= 0 || v.def <= 0) return 0;
  if (has(v, 'shield')) { v.keys = v.keys.filter(k => k !== 'shield'); note(g, { k: 'pop', id: v.id, t: 'Khiên chặn đòn!', ...now(v) }); return 0; }
  v.def -= n; note(g, { k: 'pop', id: v.id, t: '−' + n, bad: 1, ...now(v) }); if (v.def > 0) v.sore = true; return n;
}
const say = (g, v, t, bad) => note(g, { k: 'pop', id: v.id, t, bad, ...now(v) });
const room = (g, p) => FIELD - g.field[p].length - (g.keep === p ? 1 : 0); // keep: bên đang giữ chỗ cho quân vừa trả giá bằng hy sinh
function land(g, p, card, extra = {}) { // đưa một quân vào bàn
  if (room(g, p) < 1) return null;
  const u = { id: unitId++, p, card, atk: card.atk, def: card.def, max: card.def, keys: [...card.keys], hits: card.keys.includes('rush') ? (card.keys.includes('twin') ? 2 : 1) : 0, ice: 0, mute: false, ...extra }; g.field[p].push(u); note(g, { k: 'land', id: u.id, p, u: { ...u, keys: [...u.keys] } }); return u;
}
const DRONE = n => ({ name: `Drone ${n}/${n}`, els: [2], cost: n, atk: n, def: n, keys: [], fx: [], need: null, rarity: 'common', token: true, look: { plan: 'drone', hue: 175, hue2: 20, tone: .5, size: .8, head: 0, wing: 3, scene: 'planet', parts: [], spiky: false, seed: n } });
const DUCK = { name: 'Vịt Vũ Trụ', els: [3], cost: 0, atk: 1, def: 1, keys: [], fx: [], need: null, rarity: 'common', token: true, look: { plan: 'duck', hue: 48, hue2: 200, tone: .9, size: .9, head: 0, wing: 0, scene: 'moons', parts: [], spiky: false, seed: 7 } };

// Hiệu ứng tác động lên cả một bên.
const ON_SIDE = {
  power(g, p, n) { g.power[p] += n; note(g, { k: 'power', p, n }); },
  draw(g, p, n) { for (let i = 0; i < n; i++) if (g.hand[p].length < HAND) { g.hand[p].push(fresh(g)); note(g, { k: 'made', p }); } },
  drone(g, p, n) { land(g, p, DRONE(n)); },
  jam(g, p) { const h = g.hand[1 - p]; if (h.length) { const c = h.reduce((a, b) => b.cost > a.cost ? b : a); h.splice(h.indexOf(c), 1); note(g, { k: 'say', t: `Hủy ${c.name}` }); } },
};
const grant = (g, v, { a }) => { if (!has(v, a)) v.keys.push(a); say(g, v, KEY[a][0]); };
// Hiệu ứng tác động lên từng mục tiêu v. u là quân phát hiệu ứng.
const ON_TARGET = {
  dmg: (g, v, { n }) => hit(g, v, n),
  heal(g, v, { n }) { const w = Math.min(n, v.max - v.def); if (w > 0) { v.def += w; say(g, v, '+' + w); } },
  atk(g, v, { n }) { v.atk += n; say(g, v, `+${n} công`); },
  def(g, v, { n }) { v.def += n; v.max += n; say(g, v, `+${n} thủ`); },
  grow(g, v, { n }) { v.atk += n; v.def += n; v.max += n; say(g, v, `+${n}/+${n}`); },
  weak(g, v, { n }) { v.atk = Math.max(0, v.atk - n); say(g, v, `−${n} công`, 1); },
  steal(g, v, { n, u }) { const w = Math.min(n, v.atk); v.atk -= w; say(g, v, `−${w} công`, 1); if (w && u && u.def > 0) { u.atk += w; say(g, u, `+${w} công`); } },
  freeze(g, v) { v.ice = 2; say(g, v, 'Đóng băng', 1); },
  kill(g, v) { v.def = 0; say(g, v, 'Phá hủy', 1); },
  back(g, v) { const l = g.field[v.p]; l.splice(l.indexOf(v), 1); if (!v.card.token && g.hand[v.p].length < HAND) g.hand[v.p].push(v.card); say(g, v, 'Dịch chuyển', 1); },
  shield(g, v) { if (!has(v, 'shield')) v.keys.push('shield'); say(g, v, 'Khiên'); },
  hush(g, v) { v.mute = true; v.keys = []; say(g, v, 'Tắt tiếng', 1); },
  again(g, v) { v.hits++; say(g, v, 'Đánh nữa!'); },
  turn(g, v) { const w = v.atk; v.atk = v.def; v.def = v.max = w; say(g, v, 'Tráo'); },
  guard: grant,
  drain: grant,
};
function act(g, f, p, u) {
  const o = 1 - p, n = f.n || 1;
  if (f.m) return mutate(g, f.m, p, u);
  if (f.a === 'dmg' && 'ehboth'.includes(f.x)) { hurtShip(g, o, n); if (f.x === 'both' && g.over === null) hurtShip(g, p, n); return; }
  if (f.a === 'heal' && 'mhboth'.includes(f.x)) { healShip(g, p, n); if (f.x === 'both') healShip(g, o, n); return; }
  if (Object.hasOwn(ON_SIDE, f.a)) return ON_SIDE[f.a](g, p, n);
  for (const v of aim(g, f.x, p, u, f.e)) ON_TARGET[f.a]?.(g, v, { a: f.a, n, u });
}
const everyUnit = g => [...g.field[0], ...g.field[1]];
// Hiệu ứng phá luật của lá Đột biến. top là quân địch mạnh nhất.
const MUTATIONS = {
  swap(g) { g.hp.reverse(); for (const q of [0, 1]) note(g, { k: 'ship', p: q, n: 0, hp: g.hp[q] }); },
  nova(g, { u }) { for (const v of everyUnit(g)) if (v !== u) { v.def = 0; say(g, v, 'Phá hủy', 1); } },
  raid(g, { p, o }) { const h = g.hand[o]; if (h.length) { const c = h.reduce((a, b) => b.cost > a.cost ? b : a); h.splice(h.indexOf(c), 1); if (g.hand[p].length < HAND) g.hand[p].push(c); } },
  flip(g) { for (const v of everyUnit(g)) if (v.def > 0) { const w = v.atk; v.atk = v.def; v.def = v.max = w; say(g, v, 'Tráo'); } },
  warp(g, { p }) { g.extra[p]++; }, // dùng khi bên p kết thúc lượt kế tiếp
  double(g, { p, u }) { for (const v of g.field[p]) if (v !== u && v.def > 0) { v.atk *= 2; v.def *= 2; v.max = v.def; say(g, v, '×2'); } },
  duck(g, { top }) { if (top) { Object.assign(top, { card: DUCK, atk: 1, def: 1, max: 1, keys: [], mute: false }); say(g, top, 'Quạc!', 1); } },
  traitor(g, { p, o, foes }) { if (!foes.length || g.field[p].filter(v => v.def > 0).length >= FIELD - (g.keep === p ? 1 : 0)) return; const v = foes.reduce((a, b) => force(b) < force(a) ? b : a); g.field[o].splice(g.field[o].indexOf(v), 1); v.p = p; v.hits = 0; g.field[p].push(v); say(g, v, 'Đổi phe!'); },
  twinself(g, { p, u }) { if (u) land(g, p, u.card, { atk: u.atk, def: Math.max(1, u.def), max: u.max }); },
  halve(g) { for (const q of [0, 1]) { const w = Math.ceil(g.hp[q] / 2); note(g, { k: 'ship', p: q, n: w - g.hp[q], hp: w }); g.hp[q] = w; } },
  mirror(g, { u, top }) { if (top && u) { u.atk = top.atk; u.def = u.max = top.def; say(g, u, 'Sao chép'); } },
  flood(g, { p, o }) { for (const q of [p, o]) while (g.hand[q].length < HAND) g.hand[q].push(fresh(g)); },
};
function mutate(g, m, p, u) {
  const o = 1 - p, foes = g.field[o].filter(v => v.def > 0), top = foes.length ? foes.reduce((a, b) => force(b) > force(a) ? b : a) : null;
  note(g, { k: 'say', t: MUTANT[m][0], big: 1 });
  MUTATIONS[m]?.(g, { p, o, u, foes, top });
}
function fire(g, t, p, u, els) { // kích hoạt hiệu ứng loại t của quân u
  if (!u || u.mute || g.over !== null || g.chain > 60) return;
  for (const f of u.card.fx) if (f.t === t && (t !== 'kin' || els.includes(f.e)) && holds(g, f.c, p, u, f.e)) { g.chain = (g.chain || 0) + 1; note(g, { k: 'fx', id: u.id, p, name: u.card.name, el: u.card.els[0], text: fxText(f), mutant: !!f.m }); act(g, f, p, u); }
}
const everyone = (g, t, p, but) => { for (const u of [...g.field[p]]) if (u !== but && u.def > 0) fire(g, t, p, u); };
function settle(g) { // dọn quân đã nổ, chạy hiệu ứng khi trúng đòn và khi nổ
  for (let i = 0; i < 20 && g.over === null; i++) {
    const sore = [...g.field[0], ...g.field[1]].filter(u => u.sore && u.def > 0); for (const u of sore) { u.sore = false; fire(g, 'hurt', u.p, u); }
    const dead = [...g.field[0], ...g.field[1]].filter(u => u.def <= 0); if (!dead.length && !sore.length) break;
    for (const u of dead) { const l = g.field[u.p]; if (!l.includes(u)) continue; l.splice(l.indexOf(u), 1); note(g, { k: 'boom', id: u.id }); }
    for (const u of dead) { fire(g, 'death', u.p, u); everyone(g, 'loss', u.p, u); }
  }
}

/* ---------- Lượt đi ---------- */
function beginTurn(g) {
  const p = g.turn; g.turns[p]++; g.power[p] = Math.min(MAXPOWER, g.turns[p] + 1) + (p && LATE.power[g.turns[p] - 1] || 0); g.played = 0; g.burned = g.fused = false; g.chain = 0;
  if (g.turns[p] >= STORM) { note(g, { k: 'say', t: 'Bão mặt trời' }); hurtShip(g, p, g.turns[p] - STORM + 1); }
  for (const u of g.field[p]) { u.hits = has(u, 'twin') ? 2 : 1; if (u.ice) { u.ice--; u.hits = u.ice ? 0 : u.hits; } }
  if (g.over !== null) return;
  everyone(g, 'start', p); settle(g); if (g.over !== null) return;
  g.phase = 'pick'; g.picker = p; g.offer = g.dream ? [] : [g.make(), g.make(), g.make()];
}
function pick(g, i) { // người đi lấy 2 trong 3 lá, lá cuối bị hủy
  const p = g.picker, c = g.offer.splice(i, 1)[0]; g.chain = 0;
  if (g.hand[p].length < HAND) g.hand[p].push(c); else note(g, { k: 'say', t: 'Tay đã đầy, lá bị hủy' });
  everyone(g, 'pick', p); settle(g); if (g.over !== null) return;
  if (g.offer.length < 2) { g.offer = []; g.phase = 'main'; }
}
const VICTIM = { offer: (a, b) => force(b) < force(a) ? b : a, top: (a, b) => force(b) > force(a) ? b : a }; // giá hy sinh: quân yếu nhất hoặc mạnh nhất
function canPlay(g, p, c) {
  if (g.power[p] < c.cost || (g.field[p].length >= FIELD && !VICTIM[c.need])) return false;
  switch (c.need) { case 'behind': return g.hp[p] < g.hp[1 - p]; case 'fewer': return g.field[1 - p].length > g.field[p].length; case 'two': return g.field[p].length >= 2; case 'late': return g.turns[p] >= 5; case 'first': return g.played === 0; case 'blood': return g.hp[p] > 2; case 'blood4': return g.hp[p] > 4; case 'blood7': return g.hp[p] > 7; case 'offer': case 'top': return g.field[p].length > 0; case 'toss': case 'all': return g.hand[p].length > 1; }
  return true;
}
function deploy(g, i) {
  const p = g.turn, c = g.hand[p].splice(i, 1)[0]; g.power[p] -= c.cost; g.played++; g.chain = 0; if (c.cost) note(g, { k: 'power', p, n: -c.cost });
  if (c.need === 'blood') hurtShip(g, p, 2); if (c.need === 'blood4') hurtShip(g, p, 4); if (c.need === 'blood7') hurtShip(g, p, 7);
  if (VICTIM[c.need]) { const v = g.field[p].reduce(VICTIM[c.need]); v.def = 0; say(g, v, 'Hy sinh', 1); g.keep = p; settle(g); g.keep = null; }
  if (c.need === 'toss') { const h = g.hand[p], x = h.splice(h.indexOf(h.reduce((a, b) => b.cost < a.cost ? b : a)), 1)[0]; note(g, { k: 'say', t: `Hủy ${x.name}` }); }
  if (c.need === 'all') { note(g, { k: 'say', t: `Hủy ${g.hand[p].length} lá trên tay` }); g.hand[p] = []; }
  const u = land(g, p, c); if (u && g.field[p].some(v => v !== u && u.card.els.some(e => isEl(v, e)))) { const pal = g.field[p].find(v => v !== u && u.card.els.some(e => isEl(v, e))); note(g, { k: 'fx', id: pal.id, p, name: pal.card.name, el: pal.card.els.find(e => isEl(u, e)), text: `Cộng hưởng cùng hệ ${EL[pal.card.els.find(e => isEl(u, e))].name}: +1 công và +1 thủ cho ${u.card.name}.`, reso: true }); u.atk++; u.def++; u.max++; say(g, u, '+1/+1'); } // cùng hệ thì cộng hưởng
  fire(g, 'play', p, u); everyone(g, 'ally', p, u); for (const v of [...g.field[p]]) if (v !== u) fire(g, 'kin', p, v, c.els); everyone(g, 'foe', 1 - p); settle(g);
}
function burn(g, i) { const p = g.turn, c = g.hand[p].splice(i, 1)[0]; g.burned = true; g.power[p]++; g.chain = 0; note(g, { k: 'power', p, n: 1 }); fire(g, 'burn', p, { id: 0, p, card: c, atk: c.atk, def: 0, keys: [] }); settle(g); }
function merge(g, i, j) { const h = g.hand[g.turn], a = h[i], b = h[j]; h[i] = fuse(a, b); h.splice(j, 1); g.fused = true; }
function targets(g, u) { if (u.hits < 1 || u.ice || u.atk < 1) return []; const o = 1 - u.p, t = tauntOf(g, o); return t.length ? t.map(v => v.id) : [...g.field[o].map(v => v.id), 'ship']; }
function strike(g, id, to) {
  const p = g.turn, o = 1 - p, u = g.field[p].find(x => x.id === id); u.hits--; g.chain = 0; fire(g, 'attack', p, u); settle(g); if (g.over !== null || u.def <= 0 || !g.field[p].includes(u)) return;
  if (to === 'ship') { hurtShip(g, o, u.atk); if (has(u, 'drain')) healShip(g, p, u.atk); }
  else { const v = g.field[o].find(x => x.id === to); if (!v) return; const back = v.atk, a = hit(g, v, u.atk), b = hit(g, u, back); if (a && has(u, 'acid')) v.def = 0; if (b && has(v, 'acid')) u.def = 0; if (a && has(u, 'drain')) healShip(g, p, a); if (b && has(v, 'drain')) healShip(g, o, b); if (v.def <= 0) fire(g, 'kill', p, u); }
  settle(g);
}
function endTurn(g) {
  const p = g.turn; g.chain = 0; everyone(g, 'end', p); settle(g); if (g.over !== null) return;
  if (g.extra[p]) g.extra[p]--; else g.turn = 1 - p; beginTurn(g);
}

/* ---------- Máy ---------- */
const LEVELS = [{ name: 'Tân binh', slip: .45, noise: 4, width: 1, wise: 0 }, { name: 'Phi công', slip: 0, noise: 1.2, width: 1, wise: 0 }, { name: 'Đô đốc', slip: 0, noise: .1, width: 6, wise: 1 }];
const LASTING = { attack: 1, hurt: .6, kill: .7, start: 1.2, end: 1.4, ally: 1, kin: 1, loss: .6, foe: .9, pick: .9, death: .7, play: 0, burn: 0 };
const unitWorth = u => { let v = u.atk * 1.05 + u.def * .95 + (u.atk < 1 ? -.5 : 0); for (const k of u.keys) v += KEY[k][2] * (k === 'twin' ? .4 * u.atk : k === 'acid' ? 1.2 : .8); if (!u.mute) for (const f of u.card.fx) v += LASTING[f.t] * Math.min(5, fxValue(f)) * .8; return u.ice ? v - u.atk * .5 : v; };
function judge(g, p) {
  if (g.over !== null) return g.over === p ? 1e4 : -1e4;
  const o = 1 - p, ship = h => h + 7 * Math.log(h + 1) , army = q => g.field[q].reduce((s, u) => s + unitWorth(u), 0), threat = q => g.field[q].reduce((s, u) => s + (u.ice ? 0 : u.atk * (has(u, 'twin') ? 2 : 1)), 0), hand = q => g.hand[q].reduce((s, c) => s + 1.4 + Math.min(c.cost, 7) * .28, 0);
  let v = .75 * (ship(g.hp[p]) - ship(g.hp[o])) + 1.25 * (army(p) - army(o)) + hand(p) - hand(o);
  if (!tauntOf(g, p).length && threat(o) >= g.hp[p]) v -= 25; if (!tauntOf(g, o).length && threat(p) >= g.hp[o]) v += 8;
  return v + 9 * (g.extra[p] - g.extra[o]);
}
function options(g) {
  const p = g.turn, out = []; g.hand[p].forEach((c, i) => { if (canPlay(g, p, c)) out.push(['deploy', i]); if (!g.burned) out.push(['burn', i]); });
  if (!g.fused) for (let i = 0; i < g.hand[p].length; i++) for (let j = 0; j < g.hand[p].length; j++) if (i !== j) out.push(['merge', i, j]);
  for (const u of g.field[p]) for (const t of targets(g, u)) out.push(['strike', u.id, t]); return out;
}
const run = (g, a) => ({ deploy, burn, merge, strike })[a[0]](g, a[1], a[2]);
const lite = (o, w) => w ? o : o.filter(a => a[0] !== 'merge');
function greedy(g, limit = 12) { // chơi nhanh một lượt trong tưởng tượng
  for (let i = 0; i < limit && g.over === null; i++) { const p = g.turn; let best = null, v = judge(g, p) + .05; for (const a of lite(options(g), 0)) { if (a[0] === 'burn') continue; const h = copy(g); run(h, a); const w = judge(h, p); if (w > v) { v = w; best = h; } } if (!best) break; g = best; } return g;
}
function reply(g, p) { const h = copy(g); h.make = () => BLANK; endTurn(h); if (h.over !== null) return judge(h, p); if (h.turn === p) return judge(h, p) + 9; h.phase = 'main'; return judge(greedy(h, 8), p); }
function plan(g, lv) { // chọn hành động kế tiếp, null là kết thúc lượt
  const p = g.turn, all = options(g); if (!all.length) return null;
  if (lv.slip && Math.random() < lv.slip) { const some = all.filter(a => a[0] === 'deploy' || a[0] === 'strike'); return some.length ? some[Math.floor(Math.random() * some.length)] : null; }
  if (!lv.wise) { let best = null, v = judge(g, p) + .05; for (const a of lite(all, 0)) { const h = dream(g); run(h, a); let w = judge(h, p); if (a[0] === 'burn') w = Math.max(w - 1, ...h.hand[p].map((c, i) => { if (!canPlay(h, p, c)) return -1e9; const k = copy(h); deploy(k, i); return judge(k, p); })); w += (Math.random() - .5) * lv.noise; if (w > v) { v = w; best = a; } } return best; }
  let beam = [{ g: dream(g), first: null, v: judge(g, p) }]; const ends = [beam[0]]; // tìm chuỗi hành động tốt nhất, rồi thử nước đáp trả của địch
  for (let d = 0; d < 7 && beam.length; d++) {
    const next = []; for (const b of beam) for (const a of options(b.g)) { const h = copy(b.g); run(h, a); next.push({ g: h, first: b.first || a, v: judge(h, p) + (a[0] === 'burn' ? .8 : 0) }); if (h.over === p) return b.first || a; }
    next.sort((x, y) => y.v - x.v); beam = next.slice(0, lv.width); ends.push(...beam);
  }
  ends.sort((x, y) => y.v - x.v); let best = null, v = -1e9; for (const e of ends.slice(0, 9)) { const w = reply(e.g, p) + .15 * e.v + Math.random() * lv.noise; if (w > v) { v = w; best = e; } }
  return best.first;
}
function cardWorth(g, p, c) { // lá này đáng giá bao nhiêu với bên p lúc này
  if (g.hand[p].length >= HAND) return 0; const h = dream(g); h.turn = p; h.phase = 'main'; h.power[p] = Math.min(MAXPOWER, g.turns[p] + (p === g.turn ? 1 : 2)); h.played = 0; h.hand[p] = [c, ...h.hand[p]]; const base = judge(h, p); let v = -Math.max(0, c.cost - h.power[p]) * .9 + 1;
  if (canPlay(h, p, c)) { deploy(h, 0); v += Math.max(-1, judge(h, p) - base); } else v += Math.min(5, points(c.cost) * .45); return v;
}
function draft(g, lv) {
  const p = g.picker, n = g.offer.length; if (lv.slip && Math.random() < lv.slip) return Math.floor(Math.random() * n);
  const v = g.offer.map(c => cardWorth(g, p, c) + (Math.random() - .5) * lv.noise); return v.indexOf(Math.max(...v));
}
