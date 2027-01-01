// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Kiểm tra luật Đại Chiến: node tests/battle.js
const assert = require('node:assert');
const { BATTLE, STANDARD, newGame, movesFrom, play, limitAt, heldBy } = require('../public/engine.js');

const at = (r, c) => r * 9 + c;
// Bàn trống, đã qua khai cuộc, với các quân cho trước: [[hàng, cột, quân]].
function board(pieces, n = BATTLE.calm) {
  const g = newGame(BATTLE);
  g.b = Array(81).fill(0); g.n = n;
  for (const [r, c, p] of pieces) g.b[at(r, c)] = p;
  return g;
}
const find = (g, from, to) => movesFrom(g, from).find(m => m.to === to);
const targets = (g, from) => movesFrom(g, from).map(m => m.to).sort((a, b) => a - b);
const tests = {};

tests['xếp quân: hai bên đối xứng, mỗi bên 18 quân, Thuyền trưởng không ở rìa'] = () => {
  const { b } = newGame(BATTLE);
  assert.strictEqual(b.length, 81);
  for (let c = 0; c < 9; c++) for (let r = 0; r < 2; r++) assert.strictEqual(b[at(r, c)], -b[at(8 - r, c)]);
  assert.strictEqual(b.filter(p => p > 0).length, 18);
  assert.strictEqual(b.indexOf(1), at(7, 4));
};
tests['bàn thường không đổi'] = () => assert.strictEqual(newGame(STANDARD).b.length, 49);
tests['khai cuộc lặng sóng: bè không nghiêng'] = () => {
  const g = newGame(BATTLE), nx = play(g, find(g, at(7, 0), at(6, 0)));
  assert.deepStrictEqual([nx.ns, nx.ew, nx.slide, nx.quiet], [0, 0, null, 0]);
};
tests['sau khai cuộc: bè nghiêng theo trọng lượng quân'] = () => {
  const g = board([[4, 4, 8], [8, 0, 1], [0, 0, -1]]);
  assert.strictEqual(play(g, find(g, at(4, 4), at(3, 4))).ns, -3);
};
tests['Trâu húc quân địch lùi một ô'] = () => {
  const g = board([[4, 4, 2], [3, 4, -3], [8, 0, 1], [0, 0, -1]]), m = find(g, at(4, 4), at(3, 4));
  assert.strictEqual(m.push, at(2, 4));
  const nx = play(g, m);
  assert.deepStrictEqual([nx.b[at(3, 4)], nx.b[at(2, 4)], nx.b[at(4, 4)]], [2, -3, 0]);
};
tests['Trâu không húc được khi sau lưng quân địch có quân'] = () => {
  const g = board([[4, 4, 2], [3, 4, -3], [2, 4, -3]]);
  assert.strictEqual(find(g, at(4, 4), at(3, 4)), undefined);
};
tests['Trâu đi chéo thì ăn'] = () => {
  const g = board([[4, 4, 2], [3, 3, -3]]), m = find(g, at(4, 4), at(3, 3));
  assert.deepStrictEqual([m.cap, m.push], [-3, undefined]);
};
tests['húc Thuyền trưởng xuống biển thì thắng, nhưng không được trong khai cuộc'] = () => {
  const pieces = [[1, 4, 2], [0, 4, -1], [8, 4, 1]], g = board(pieces);
  assert.strictEqual(play(g, find(g, at(1, 4), at(0, 4))).over, 1);
  assert.strictEqual(find(board(pieces, 0), at(1, 4), at(0, 4)), undefined);
};
tests['Khỉ đi thẳng một ô hoặc nhảy qua quân kề bên'] = () => {
  const g = board([[4, 4, 5], [3, 3, -3]]);
  assert.deepStrictEqual(targets(g, at(4, 4)), [at(2, 2), at(3, 4), at(4, 3), at(4, 5), at(5, 4)]);
};
tests['Hải âu nhảy như quân mã và nghiêng cả hai hướng'] = () => {
  const g = board([[4, 4, 6], [8, 0, 1], [0, 0, -1]]), nx = play(g, find(g, at(4, 4), at(2, 5)));
  assert.deepStrictEqual([nx.ns, nx.ew], [-1, 1]);
};
tests['Rùa không trượt và giữ quân mình kề cạnh'] = () => {
  const g = board([[4, 4, 8], [4, 5, 3], [4, 3, -3], [5, 5, 3]]);
  assert.deepStrictEqual([...heldBy(g.b, 9)].sort((a, b) => a - b), [at(4, 4), at(4, 5)]);
};
tests['biển mạnh dần tính từ lúc hết khai cuộc'] = () => {
  const after = n => limitAt(BATTLE.calm + n, BATTLE);
  assert.deepStrictEqual([limitAt(0, BATTLE), after(0), after(11), after(12), after(47), after(48)], [5, 5, 5, 4, 4, 2]);
};

let failed = 0;
for (const [name, run] of Object.entries(tests)) {
  try { run(); } catch (e) { failed++; console.log(`HỎNG: ${name}\n${e.message}`); }
}
console.log(failed ? `${failed} bài hỏng.` : `Cả ${Object.keys(tests).length} bài đều đúng.`);
process.exit(failed ? 1 : 0);
