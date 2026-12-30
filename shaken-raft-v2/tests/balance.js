// Cho máy tự đấu để kiểm tra độ cân bằng: node tests/balance.js [số ván] [mã mod]
// Ví dụ: node tests/balance.js 200 CB1-134-01000100020200
const { STANDARD, newGame, advance, choose, LEVELS } = require('../public/engine.js');
const games = Number(process.argv[2]) || 100, q = /^CB1-([01])([234])([456])-([012]{14})$/.exec(process.argv[3] || '');
if (process.argv[3] && !q) { console.error('Mã mod chưa đúng.'); process.exit(1); }
const rules = q ? { ...STANDARD, crab: q[1] === '1', reach: +q[2], start: +q[3], map: q[4] } : STANDARD;
LEVELS.forEach((lv, k) => {
  if (k === LEVELS.length - 1 && games > 20) return; // Cao thủ nghĩ lâu, chỉ chạy khi số ván ít
  let first = 0, second = 0, draw = 0, moves = 0;
  for (let i = 0; i < games; i++) {
    let g = newGame(rules);
    while (g.over === null) { const m = choose(g, lv); if (!m) { g.over = -g.turn; break; } g = advance(g, m); }
    g.over > 0 ? first++ : g.over < 0 ? second++ : draw++;
    moves += g.n;
  }
  console.log(`${lv.name}: đi trước thắng ${first}, đi sau thắng ${second}, hòa ${draw}, trung bình ${(moves / games).toFixed(0)} nước`);
});
