// Cho máy tự đấu để kiểm tra độ cân bằng: node tests/balance.js [số ván] [mã mod]
// Ví dụ: node tests/balance.js 200 CB1-134-01000100020200
// Đại Chiến: node tests/balance.js 100 daichien (chậm: mỗi ván ở 4 nước mất khoảng 10 giây)
const { STANDARD, BATTLE, newGame, advance, choose, LEVELS } = require('../public/engine.js');
const games = Number(process.argv[2]) || 100, battle = process.argv[3] === 'daichien', q = /^CB1-([01])([234])([456])-([012]{14})$/.exec(process.argv[3] || '');
if (process.argv[3] && !q && !battle) { console.error('Mã mod chưa đúng.'); process.exit(1); }
const mod = q ? { ...STANDARD, crab: q[1] === '1', reach: +q[2], start: +q[3], map: q[4] } : STANDARD, rules = battle ? BATTLE : mod;
// Số liệu của Đại Chiến được chọn với máy không đi đại, nghĩ 2, 3 và 4 nước.
const players = battle ? [2, 3, 4].map(depth => ({ name: `Nghĩ ${depth} nước`, depth, noise: .25, slip: 0 })) : LEVELS;
players.forEach(lv => {
  if (lv.budget && games > 20) return; // Cao thủ nghĩ lâu, chỉ chạy khi số ván ít
  let first = 0, second = 0, draw = 0, moves = 0;
  for (let i = 0; i < games; i++) {
    let g = newGame(rules);
    while (g.over === null) { const m = choose(g, lv); if (!m) { g.over = -g.turn; break; } g = advance(g, m); }
    g.over > 0 ? first++ : g.over < 0 ? second++ : draw++;
    moves += g.n;
  }
  console.log(`${lv.name}: đi trước thắng ${first}, đi sau thắng ${second}, hòa ${draw}, trung bình ${(moves / games).toFixed(0)} nước`);
});
