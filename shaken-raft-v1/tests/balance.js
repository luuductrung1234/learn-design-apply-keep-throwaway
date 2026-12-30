// Cho máy tự đấu để kiểm tra độ cân bằng: node tests/balance.js [số ván]
const { newGame, play, choose, LEVELS } = require('../public/engine.js');
const games = Number(process.argv[2]) || 100;
['Dễ', 'Vừa', 'Khó'].forEach((name, k) => {
  let first = 0, second = 0, draw = 0, moves = 0;
  for (let i = 0; i < games; i++) {
    let g = newGame();
    while (g.over === null) g = play(g, choose(g, ...LEVELS[k]));
    g.over > 0 ? first++ : g.over < 0 ? second++ : draw++;
    moves += g.n;
  }
  console.log(`${name}: đi trước thắng ${first}, đi sau thắng ${second}, hòa ${draw}, trung bình ${(moves / games).toFixed(0)} nước`);
});
