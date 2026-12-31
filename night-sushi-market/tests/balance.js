// Cho máy tự đấu để kiểm tra cân bằng: node tests/balance.js [số ván] [phần] [seed đầu]
// Phần: 2 (hai người), 3 (ba người), level (khó đấu dễ). Bỏ trống thì chạy hết. Có thể chạy các phần cùng lúc.
const assert = require('node:assert/strict'), D = require('../public/data.js'), E = require('../public/engine.js'), AI = require('../public/ai.js');
const games = Number(process.argv[2]) || 500, part = process.argv[3] || 'all', first = Number(process.argv[4]) || 1, pct = x => (100 * x).toFixed(1) + '%';
let slow = 0, passes = 0;
function match(levels, seed) {
  let s = E.newGame(levels.length, seed); const rnd = E.dice(seed ^ 0x5bd1e995), full = [...s.supply];
  while (!s.over) {
    const t = performance.now(), m = AI.choose(s, levels[s.turn], rnd); slow = Math.max(slow, performance.now() - t); if (m.type === 'pass') passes++; s = E.applyMove(s, m).state;
    full.forEach((n, i) => { assert.ok(s.supply[i] >= 0 && s.players.every(p => p.tok[i] >= 0)); assert.equal(s.supply[i] + E.sum(s.players.map(p => p.tok[i])), n); });
    assert.ok(s.players.every(p => E.sum(p.tok) <= D.RULES.tokens && p.held.length <= D.RULES.hold)); if (s.round > 150) return null;
  }
  return s;
}
for (const count of [2, 3]) {
  if (part !== 'all' && part !== String(count)) continue;
  const seat = Array(count).fill(0), rounds = [], bought = D.DISHES.map(() => [0, 0]), from = [0, 0, 0]; let stuck = 0, guests = 0, early = 0; const stuckSeeds = [];
  for (let i = 0; i < games; i++) {
    const s = match(Array(count).fill('hard'), first + i); if (!s) { stuck++; stuckSeeds.push(first + i); continue; }
    if (s.stuck) early++; const w = E.winners(s); w.forEach(x => { seat[x] += 1 / w.length; }); rounds.push(s.round);
    s.players.forEach((p, k) => { guests += p.visitors.length; p.dishes.forEach(d => { bought[d][0]++; from[D.DISHES[d].counter]++; if (w.includes(k)) bought[d][1] += 1 / w.length; }); });
  }
  rounds.sort((a, b) => a - b); const at = q => rounds[Math.floor(q * (rounds.length - 1))], done = rounds.length;
  console.log(`\n${count} người, máy khó tự đấu, ${games} ván: không kết thúc ${stuck}${stuck ? ` (seed ${stuckSeeds.join(', ')})` : ''}`);
  console.log(`  thắng theo chỗ ngồi: ${seat.map(x => pct(x / done)).join(' / ')} (công bằng là ${pct(1 / count)})`);
  console.log(`  chợ đóng cửa sớm vì hết nước đi: ${early}`);
  console.log(`  số lượt mỗi người: 10% ${at(.1)}, giữa ${at(.5)}, 90% ${at(.9)}`);
  console.log(`  mỗi người một ván: món theo quầy ${from.map(x => (x / done / count).toFixed(1)).join(' / ')}, khách ${(guests / done / count).toFixed(2)}`);
  for (let r = 0; r < D.DISHES.length / 5; r++) { const b = bought.slice(r * 5, r * 5 + 5); console.log(`  công thức ${r + 1} (${D.DISHES[r * 5].pts} điểm): nấu ${(E.sum(b.map(x => x[0])) / done / 5).toFixed(2)} lần mỗi ván, người nấu thắng ${b.map(x => x[0] ? pct(x[1] / x[0]) : '-').join(' ')}`); }
}
if (part === 'all' || part === 'level') { let hard = 0, lost = 0; for (let i = 0; i < games; i++) { const me = i % 2, s = match(me ? ['easy', 'hard'] : ['hard', 'easy'], 1e6 + i); if (!s) { lost++; continue; } const w = E.winners(s); if (w.includes(me)) hard += 1 / w.length; }
console.log(`\nMáy khó thắng máy dễ: ${pct(hard / (games - lost))}, không kết thúc ${lost}`); }
console.log(`Số lần phải bỏ lượt: ${passes}`);
console.log(`Lượt nghĩ lâu nhất: ${slow.toFixed(0)} ms`);
