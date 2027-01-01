// Kiểm tra luật chơi: node tests/rules.js
const assert = require('node:assert/strict'), D = require('../public/data.js'), E = require('../public/engine.js');
let n = 0; const test = (name, fn) => { try { fn(); n++; } catch (e) { console.error(`HỎNG: ${name}\n${e.stack}`); process.exitCode = 1; } };
const go = (s, m) => E.applyMove(s, m).state, fresh = (c = 2) => E.newGame(c, 7), none = [0, 0, 0, 0, 0, 0];

test('dữ liệu: 90 món (40, 30, 20), tên không trùng, nguyên liệu chính ít nhất 2', () => {
  assert.deepEqual([0, 1, 2].map(c => D.DISHES.filter(d => d.counter === c).length), [40, 30, 20]); assert.ok(D.DISHES.every(d => d.name)); assert.equal(new Set(D.DISHES.map(d => d.name)).size, 90); assert.ok(D.DISHES.every(d => d.cost[d.main] >= 2));
});
test('số nguyên liệu theo số người: 25 và 30, tính cả 5 wasabi', () => { assert.deepEqual(E.newGame(2, 1).supply, [4, 4, 4, 4, 4, 5]); assert.deepEqual(E.newGame(3, 1).supply, [5, 5, 5, 5, 5, 5]); });
test('cùng seed cho cùng ván', () => assert.deepEqual(E.newGame(3, 42), E.newGame(3, 42)));
test('lấy nguyên liệu: hợp lệ và không hợp lệ', () => {
  const s = fresh(); assert.equal(E.problem(s, { type: 'collect', take: [2, 0, 0, 0, 0] }), null); assert.equal(E.problem(s, { type: 'collect', take: [1, 1, 1, 0, 0] }), null);
  assert.ok(E.TAKES.every(t => !E.problem(s, { type: 'collect', take: t })));
  for (const take of [[3, 0, 0, 0, 0], [2, 2, 0, 0, 0], [2, 1, 0, 0, 0], [0, 1, 0, 0, 2], [1, 1, 1, 1, 0], none.slice(1), [-1, 1, 1, 0, 0]]) assert.ok(E.problem(s, { type: 'collect', take }), String(take));
  s.supply[0] = 1; assert.ok(E.problem(s, { type: 'collect', take: [2, 0, 0, 0, 0] }));
});
test('lấy một cặp chỉ khi chợ còn ít nhất 4', () => {
  const two = [2, 0, 0, 0, 0], one = [1, 0, 0, 0, 0], pairs = s => E.legalMoves(s).some(m => m.type === 'collect' && m.take[0] === 2);
  for (const c of [2, 3]) for (const [left, ok] of [[5, true], [4, true], [3, false], [2, false]]) { const s = fresh(c); s.supply[0] = left; assert.equal(!E.problem(s, { type: 'collect', take: two }), ok); assert.equal(pairs(s), ok); assert.equal(E.problem(s, { type: 'collect', take: one }), null); }
  let s = go(fresh(2), { type: 'collect', take: two }); assert.ok(E.problem(s, { type: 'collect', take: two })); s = go(fresh(3), { type: 'collect', take: one }); assert.equal(E.problem(s, { type: 'collect', take: two }), null);
});
test('giới hạn 10 và trả lại', () => {
  const s = fresh(); s.players[0].tok = [3, 3, 3, 0, 0, 0]; const take = [0, 0, 0, 1, 1];
  assert.ok(E.problem(s, { type: 'collect', take })); assert.ok(E.problem(s, { type: 'collect', take, back: [2, 0, 0, 0, 0, 0] }));
  assert.deepEqual(go(s, { type: 'collect', take, back: [1, 0, 0, 0, 0, 0] }).players[0].tok, [2, 3, 3, 1, 1, 0]);
});
test('trả lại loại nào cũng được, kể cả loại vừa lấy và wasabi', () => {
  const s = fresh(); s.players[0].tok = [3, 3, 3, 0, 0, 1]; const take = [0, 0, 0, 1, 1];
  assert.deepEqual(go(s, { type: 'collect', take, back: [0, 0, 0, 1, 1, 0] }).players[0].tok, [3, 3, 3, 0, 0, 1]);
  assert.deepEqual(go(s, { type: 'collect', take, back: [0, 0, 0, 1, 0, 1] }).players[0].tok, [3, 3, 3, 0, 1, 0]);
  assert.deepEqual(go(s, { type: 'hold', col: 0, row: 0, back: [0, 0, 0, 0, 0, 1] }).players[0].tok, [3, 3, 3, 0, 0, 1]);
});
test('giữ món: nhận wasabi, tối đa 3, hết wasabi vẫn giữ được', () => {
  let s = fresh(); const id = s.market[0][2]; const g = go(s, { type: 'hold', col: 0, row: 2 });
  assert.deepEqual(g.players[0].held, [{ id, row: 2 }]); assert.equal(g.players[0].tok[5], 1); assert.equal(g.supply[5], 4);
  s = fresh(); s.supply[5] = 0; assert.equal(go(s, { type: 'hold', col: 0, row: 0 }).players[0].tok[5], 0);
  s.players[0].held = [1, 2, 3].map(x => ({ id: x, row: 0 })); assert.ok(E.problem(s, { type: 'hold', col: 0, row: 0 }));
});
test('món trượt xuống và món mới vào hàng trên', () => {
  const s = fresh(), [a, b] = s.market[1], next = s.decks[1].at(-1), g = go(s, { type: 'hold', col: 1, row: 2 }); assert.deepEqual(g.market[1], [next, a, b]);
  s.decks[1] = []; assert.deepEqual(go(s, { type: 'hold', col: 1, row: 1 }).market[1], [null, a, s.market[1][2]]);
});
test('giá theo hàng, giảm giá, và giá món đang giữ', () => {
  const s = fresh(), p = s.players[0], d = D.DISHES[0], at = r => E.priceFor(p, 0, r)[d.main];
  assert.equal(at(0) - at(1), 1); assert.equal(at(0) - at(2), 2); p.bonus[d.main] = 1; assert.equal(at(0), d.cost[d.main] - 1); p.bonus = [9, 9, 9, 9, 9]; assert.equal(E.sum(E.priceFor(p, 0, 0)), 0);
  p.held = [{ id: 0, row: 2 }]; s.visitors = []; const g = go(s, { type: 'buy', from: 'held', i: 0 }); assert.deepEqual(g.players[0].dishes, [0]); assert.equal(g.players[0].held.length, 0);
});
test('trả bằng wasabi, tự động và tự chọn', () => {
  const s = fresh(), p = s.players[0], d = D.DISHES[0]; p.held = [{ id: 0, row: 0 }]; p.tok = [...d.cost, 0]; p.tok[d.main]--; assert.ok(E.problem(s, { type: 'buy', from: 'held', i: 0 }));
  p.tok[5] = 1; assert.equal(E.sum(go(s, { type: 'buy', from: 'held', i: 0 }).players[0].tok), 0);
  p.tok[d.main]++; const pay = [...d.cost, 1]; pay[d.main]--; const g = go(s, { type: 'buy', from: 'held', i: 0, pay }); assert.equal(g.players[0].tok[5], 0); assert.equal(g.players[0].tok[d.main], 1);
});
test('một khách tự ghé, nhiều khách phải chọn', () => {
  const s = fresh(), take = [1, 1, 1, 0, 0]; s.players[0].bonus = [3, 3, 3, 3, 3]; s.visitors = [0]; let g = go(s, { type: 'collect', take }); assert.equal(g.players[0].pts, 3); assert.deepEqual(g.visitors, []);
  s.visitors = [0, 1]; assert.throws(() => go(s, { type: 'collect', take })); g = go(s, { type: 'collect', take, visitor: 1 }); assert.deepEqual(g.visitors, [0]); assert.deepEqual(g.players[0].visitors, [1]);
});
test('bỏ lượt chỉ khi hết nước đi', () => {
  const s = fresh(); assert.ok(E.problem(s, { type: 'pass' })); s.supply = [...none]; s.market = s.market.map(() => [null, null, null]); assert.deepEqual(E.legalMoves(s), [{ type: 'pass' }]); assert.equal(go(s, { type: 'pass' }).turn, 1);
});
test('mọi quán đều phải bỏ lượt thì chợ đóng cửa sớm', () => {
  for (const c of [2, 3]) { let s = fresh(c); s.supply = [...none]; s.market = s.market.map(() => [null, null, null]); s.players[1].pts = 5; for (let i = 0; i < c; i++) { assert.ok(!s.over); s = go(s, { type: 'pass' }); } assert.ok(s.over && s.stuck); assert.deepEqual(E.winners(s), [1]); }
  let s = fresh(); s.idle = 1; s = go(s, { type: 'collect', take: [1, 0, 0, 0, 0] }); assert.equal(s.idle, 0); assert.ok(!s.over);
});
test('đủ 20 điểm thì chơi hết vòng', () => {
  let s = fresh(3); s.players[0].pts = 20; const m = { type: 'collect', take: [1, 1, 1, 0, 0] }; s = go(s, m); assert.ok(s.last && !s.over); s = go(s, m); assert.ok(!s.over); s = go(s, m); assert.ok(s.over); assert.deepEqual(E.legalMoves(s), []);
});
test('phân định khi bằng điểm', () => {
  const s = fresh(); s.players.forEach(p => { p.pts = 21; p.dishes = [1, 2]; }); assert.deepEqual(E.winners(s), [0, 1]); s.players[1].visitors = [1]; assert.deepEqual(E.winners(s), [1]); s.players[0].dishes = [1]; assert.deepEqual(E.winners(s), [0]);
});
test('mọi nước trong legalMoves đều đi được và không sửa ván cũ', () => {
  const rnd = E.dice(3); let s = fresh(3); for (let i = 0; i < 40 && !s.over; i++) { const before = JSON.stringify(s), list = E.legalMoves(s); list.forEach(m => E.applyMove(s, m)); assert.equal(JSON.stringify(s), before); s = go(s, list[Math.floor(rnd() * list.length)]); }
});
console.log(`${n} bài kiểm tra luật đã đạt.`);
