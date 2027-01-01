// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Máy chơi. Chỉ nhìn những gì người chơi thấy: chồng món úp được thay bằng chồng rỗng trước khi tính.
(function (root) {
  const node = typeof module !== 'undefined', D = node ? require('./data.js') : root.SushiData, E = node ? require('./engine.js') : root.SushiEngine;
  const { WASABI, RULES, DISHES, VISITORS } = D, { sum } = E;
  const LEVELS = { easy: { noise: 2.2, visitors: 0, rivals: 0 }, hard: { noise: 0, visitors: 1, rivals: .25 } };
  const view = s => ({ ...s, decks: s.decks.map(() => []) });

  const growth = s => Math.max(.1, 1 - Math.max(...s.players.map(p => p.pts)) / RULES.target); // giảm giá càng về cuối càng ít giá trị
  function visitorHope(p, id) {
    const v = VISITORS[id], have = [0, 0, 0]; p.dishes.forEach(d => have[DISHES[d].counter]++);
    const left = Math.max(sum(v.ing.map((n, i) => Math.max(0, n - p.bonus[i]))), sum(v.counter.map((n, c) => Math.max(0, n - have[c]))));
    return RULES.visitorPoints * Math.pow(.55, left);
  }
  function worth(s, p, grow) { // giá trị thế đang có của một người. grow tính từ trước nước đi, để việc ghi điểm không tự làm giảm giá trị
    const goals = [], look = (id, row, sure) => {
      const miss = E.missing(p, id, row), short = Math.max(0, sum(miss) - p.tok[WASABI]), turns = Math.max(Math.ceil(short / 3), Math.ceil((Math.max(...miss) - p.tok[WASABI]) / 2), 0);
      goals.push((DISHES[id].pts + 1.3 * grow) * Math.pow(.72, turns) * Math.pow(.97, short) * sure);
    };
    s.market.forEach(col => col.forEach((id, row) => { if (id !== null) look(id, row, .85); })); p.held.forEach(h => look(h.id, h.row, 1)); goals.sort((a, b) => b - a);
    return p.pts + (p.pts >= RULES.target ? 50 : 0) + sum(p.bonus.map(n => Math.min(n, 5))) * 1.3 * grow + .6 * ((goals[0] || 0) + .5 * (goals[1] || 0) + .25 * (goals[2] || 0)) + .03 * sum(p.tok) + .12 * p.tok[WASABI] - .15 * p.held.length;
  }
  function nearest(s, p) { // số nguyên liệu còn thiếu cho món gần nấu được nhất
    let best = 99; const look = (id, row) => { best = Math.min(best, Math.max(0, sum(E.missing(p, id, row)) - p.tok[WASABI])); };
    s.market.forEach(col => col.forEach((id, row) => { if (id !== null) look(id, row); })); p.held.forEach(h => look(h.id, h.row)); return best;
  }
  function score(s, m, me, lv, grow) {
    const g = E.applyMove(s, m).state, p = g.players[me]; let v = worth(g, p, grow) - .3 * sum(m.back || []); // đổi qua đổi lại nguyên liệu thì tốn lượt
    const rush = Math.max(0, s.quiet - 5 * s.players.length) * .3; // lâu không ai nấu thì sốt ruột: dồn vào món gần nhất rồi nấu, để ván không lặp mãi
    if (rush) v += m.type === 'buy' ? 3 * rush : -rush * nearest(g, p);
    if (lv.visitors) v += lv.visitors * sum(g.visitors.map(id => visitorHope(p, id)));
    if (lv.rivals) g.players.forEach((q, i) => { if (i === me) return; let best = 0; g.market.forEach(col => col.forEach((id, row) => { if (id !== null && E.canBuy(q, id, row)) best = Math.max(best, DISHES[id].pts + 1); })); v -= lv.rivals * best; });
    return v;
  }
  function giveBack(s, tok, banned) { // trả lại từng cái một, luôn bỏ cái ít cần nhất. banned: máy không trả lại loại vừa lấy, vì vậy là phí lượt
    const p = { ...s.players[s.turn], tok: [...tok] }, back = Array(6).fill(0), grow = growth(s);
    while (sum(p.tok) > RULES.tokens) {
      let best = -1, top = -Infinity; for (let i = 0; i < 6; i++) if (p.tok[i] && !(banned && banned[i])) { p.tok[i]--; const v = worth(s, p, grow); p.tok[i]++; if (v > top) { top = v; best = i; } }
      if (best < 0) return null; p.tok[best]--; back[best]++;
    }
    return back;
  }
  function options(s) {
    const p = s.players[s.turn], out = [], takes = E.TAKES.filter(t => E.inStock(s, t)), most = Math.max(0, ...takes.map(sum));
    for (const take of takes) if (sum(take) === most || take.includes(RULES.alike) || sum(p.tok) > 7) { const back = giveBack(s, p.tok.map((n, i) => n + (take[i] || 0)), take); if (back) out.push({ type: 'collect', take, back }); }
    s.market.forEach((col, c) => col.forEach((id, row) => { if (id === null) return;
      if (E.canBuy(p, id, row)) out.push({ type: 'buy', from: 'market', col: c, row });
      if (p.held.length < RULES.hold) { const tok = [...p.tok]; if (s.supply[WASABI]) tok[WASABI]++; out.push({ type: 'hold', col: c, row, back: giveBack(s, tok) }); }
    }));
    p.held.forEach((h, i) => { if (E.canBuy(p, h.id, h.row)) out.push({ type: 'buy', from: 'held', i }); });
    return out.flatMap(m => { const v = E.visitorsAfter(s, m); return v.length > 1 ? v.map(visitor => ({ ...m, visitor })) : [m]; });
  }
  function choose(state, level, rnd = Math.random) {
    const s = view(state), lv = LEVELS[level], grow = growth(s); let best = null, top = -Infinity;
    for (const m of options(s)) { const v = score(s, m, s.turn, lv, grow) + lv.noise * rnd(); if (v > top) { top = v; best = m; } }
    return best || E.legalMoves(s)[0];
  }

  const api = { LEVELS, choose };
  root.SushiAI = api;
  if (node) module.exports = api;
})(globalThis);
