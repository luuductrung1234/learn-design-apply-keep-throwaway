// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Luật chơi. Không đụng tới giao diện, chạy được cả trong Node. Cùng seed và cùng nước đi luôn cho cùng một ván.
(function (root) {
  const { WASABI, RULES, DISHES, VISITORS } = typeof module !== 'undefined' ? require('./data.js') : root.SushiData;
  const sum = a => a.reduce((x, y) => x + y, 0), zeros = n => Array(n).fill(0);

  function dice(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function shuffle(list, rnd) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // market[cột][hàng]: hàng 0 ở trên (đủ giá), hàng 1 bớt 1, hàng 2 bớt 2 nguyên liệu chính.
  function newGame(count, seed) {
    if (count !== 2 && count !== 3) throw new Error('Chỉ chơi 2 hoặc 3 người.');
    const rnd = dice(seed), decks = [0, 1, 2].map(c => shuffle(DISHES.filter(d => d.counter === c).map(d => d.id), rnd));
    return {
      seed, turn: 0, round: 1, quiet: 0, // quiet: số lượt liên tiếp chưa ai nấu món
      last: false, over: false,
      supply: [...zeros(5).map(() => RULES.supply[count]), RULES.wasabi],
      market: decks.map(d => [d.pop(), d.pop(), d.pop()]), decks,
      visitors: shuffle(VISITORS.map(v => v.id), rnd).slice(0, RULES.show[count]),
      players: Array.from({ length: count }, () => ({ tok: zeros(6), bonus: zeros(5), dishes: [], held: [], visitors: [], pts: 0 })),
    };
  }
  const clone = s => ({ ...s, supply: [...s.supply], market: s.market.map(c => [...c]), decks: s.decks.map(d => [...d]), visitors: [...s.visitors],
    players: s.players.map(p => ({ tok: [...p.tok], bonus: [...p.bonus], dishes: [...p.dishes], held: p.held.map(h => ({ ...h })), visitors: [...p.visitors], pts: p.pts })) });

  // Giá thật với một người chơi, sau khi trừ theo hàng và trừ phần giảm giá của họ.
  function priceFor(p, id, row) { const d = DISHES[id]; return d.cost.map((n, i) => Math.max(0, n - (i === d.main ? row : 0) - p.bonus[i])); }
  function missing(p, id, row) { return priceFor(p, id, row).map((n, i) => Math.max(0, n - p.tok[i])); }
  const canBuy = (p, id, row) => sum(missing(p, id, row)) <= p.tok[WASABI];
  function autoPay(p, id, row) { const need = priceFor(p, id, row), pay = need.map((n, i) => Math.min(n, p.tok[i])); return [...pay, sum(need) - sum(pay)]; }

  // Món mà nước đi nhắm tới: { id, row }.
  function target(s, m) {
    if (m.from === 'held') { const h = s.players[s.turn].held[m.i]; return h || null; }
    const id = s.market[m.col] && s.market[m.col][m.row]; return id === null || id === undefined ? null : { id, row: m.row };
  }
  const whole = (a, n) => Array.isArray(a) && a.length === n && a.every(x => Number.isInteger(x) && x >= 0);

  // Mỗi lượt lấy các loại khác nhau, hoặc chỉ một cặp cùng loại. Không được lấy một cặp kèm loại khác.
  const mixedPair = take => take.some(n => n > 1) && take.filter(n => n).length > 1;

  // Chợ có đủ cho lần lấy này không. Lấy một cặp cùng loại thì chợ phải còn ít nhất RULES.alikeFrom cái loại đó.
  const inStock = (s, take) => take.every((n, i) => n <= s.supply[i] && (n < 2 || s.supply[i] >= RULES.alikeFrom));

  // Lý do không được trả lại back khi đang có tok, hoặc null.
  function backProblem(tok, back) {
    const extra = Math.max(0, sum(tok) - RULES.tokens);
    if (sum(back) !== extra) return extra ? `Cần trả lại đúng ${extra} nguyên liệu.` : 'Chưa vượt giới hạn nên không cần trả lại.';
    return back.some((n, i) => n > tok[i]) ? 'Không đủ nguyên liệu để trả lại.' : null;
  }

  function takeProblem(s, take) {
    if (!whole(take, 5) || !sum(take)) return 'Hãy chọn ít nhất 1 nguyên liệu.';
    if (sum(take) > RULES.take) return `Chỉ lấy tối đa ${RULES.take} nguyên liệu.`;
    if (take.some(n => n > RULES.alike)) return `Chỉ lấy tối đa ${RULES.alike} nguyên liệu giống nhau.`;
    if (mixedPair(take)) return `Đã lấy ${RULES.alike} cái cùng loại thì không lấy thêm loại khác.`;
    if (take.some((n, i) => n > s.supply[i])) return 'Chợ không còn đủ nguyên liệu này.';
    if (!inStock(s, take)) return `Chợ phải còn ít nhất ${RULES.alikeFrom} cái thì mới được lấy ${RULES.alike} cái cùng loại.`;
    return null;
  }

  function buyProblem(s, p, m, back) {
    const t = target(s, m); if (!t) return 'Không có món ở ô này.';
    if (sum(back)) return 'Nấu món thì không cần trả lại nguyên liệu.';
    if (!canBuy(p, t.id, t.row)) return 'Chưa đủ nguyên liệu để được cấp phép.';
    if (!m.pay) return null;
    const need = priceFor(p, t.id, t.row);
    if (!whole(m.pay, 6) || m.pay.some((n, i) => n > p.tok[i] || (i < 5 && n > need[i])) || sum(m.pay) !== sum(need)) return 'Nguyên liệu nộp chưa đúng.';
    return null;
  }

  // Lý do riêng của từng loại nước đi.
  const PROBLEMS = {
    collect: (s, p, m, back) => takeProblem(s, m.take) || backProblem(p.tok.map((n, i) => n + (m.take[i] || 0)), back),
    hold(s, p, m, back) {
      if (m.from === 'held' || !target(s, m)) return 'Không có món ở ô này.';
      if (p.held.length >= RULES.hold) return `Chỉ giữ tối đa ${RULES.hold} giấy phép.`;
      return backProblem(p.tok.map((n, i) => n + (i === WASABI && s.supply[WASABI] ? 1 : 0)), back);
    },
    buy: buyProblem,
    pass: s => actions(s).length ? 'Vẫn còn nước đi khác.' : null,
  };

  // Trả về lý do không hợp lệ, hoặc null nếu đi được.
  function problem(s, m) {
    if (s.over) return 'Ván đã kết thúc.';
    const p = s.players[s.turn], back = m.back || zeros(6);
    if (!whole(back, 6)) return 'Số nguyên liệu trả lại chưa đúng.';
    return Object.hasOwn(PROBLEMS, m.type) ? PROBLEMS[m.type](s, p, m, back) : 'Nước đi không hợp lệ.';
  }

  const meets = (p, id) => { const v = VISITORS[id]; return v.ing.every((n, i) => p.bonus[i] >= n) && v.counter.every((n, c) => !n || p.dishes.filter(d => DISHES[d].counter === c).length >= n); };

  // Phần chung của mọi nước đi, chưa xét khách ghé.
  function act(s, m) {
    const g = clone(s), p = g.players[g.turn], events = [];
    const giveBack = () => (m.back || []).forEach((n, i) => { p.tok[i] -= n; g.supply[i] += n; });
    const leave = () => { // món rời chợ: các món phía trên trượt xuống, món mới vào hàng trên cùng
      const col = g.market[m.col]; for (let r = m.row; r > 0; r--) col[r] = col[r - 1];
      col[0] = g.decks[m.col].length ? g.decks[m.col].pop() : null; events.push({ type: 'slide', col: m.col, row: m.row, dealt: col[0] });
    };
    if (m.type === 'collect') {
      m.take.forEach((n, i) => { p.tok[i] += n; g.supply[i] -= n; }); giveBack(); events.push({ type: 'collect', take: m.take, back: m.back || zeros(6) });
    } else if (m.type === 'hold') {
      const t = target(g, m), got = g.supply[WASABI] > 0; p.held.push({ ...t }); if (got) { p.tok[WASABI]++; g.supply[WASABI]--; }
      giveBack(); events.push({ type: 'hold', id: t.id, wasabi: got, back: m.back || zeros(6) }); leave();
    } else if (m.type === 'buy') {
      const t = target(g, m), d = DISHES[t.id], pay = m.pay || autoPay(p, t.id, t.row);
      pay.forEach((n, i) => { p.tok[i] -= n; g.supply[i] += n; }); p.dishes.push(t.id); p.bonus[d.gives]++; p.pts += d.pts;
      events.push({ type: 'buy', id: t.id, pay, from: m.from || 'market' }); if (m.from === 'held') p.held.splice(m.i, 1); else leave();
    } else events.push({ type: 'pass' });
    return { g, p, events };
  }
  function visitorsAfter(s, m) { const { g, p } = act(s, m); return g.visitors.filter(v => meets(p, v)); }

  // Trả về { state, events }. Không sửa ván cũ. Nhiều khách cùng đủ điều kiện thì m.visitor phải là khách được chọn.
  function applyMove(s, m) {
    const why = problem(s, m); if (why) throw new Error(why);
    const { g, p, events } = act(s, m), ready = g.visitors.filter(v => meets(p, v));
    if (ready.length) {
      const v = ready.length === 1 ? ready[0] : m.visitor; if (!ready.includes(v)) throw new Error('Hãy chọn một vị khách.');
      g.visitors = g.visitors.filter(x => x !== v); p.visitors.push(v); p.pts += RULES.visitorPoints; events.push({ type: 'visitor', id: v });
    }
    g.quiet = m.type === 'buy' ? 0 : s.quiet + 1; g.idle = m.type === 'pass' ? (s.idle || 0) + 1 : 0; // idle: số lượt bỏ liên tiếp
    if (p.pts >= RULES.target && !g.last) { g.last = true; events.push({ type: 'last' }); }
    g.turn = (g.turn + 1) % g.players.length;
    if (g.turn === 0) { if (g.last) { g.over = true; events.push({ type: 'over', winners: winners(g) }); } else g.round++; }
    if (!g.over && g.idle >= g.players.length) { g.over = g.stuck = true; events.push({ type: 'over', winners: winners(g) }); } // không quán nào còn nước đi: chợ đóng cửa sớm
    return { state: g, events };
  }
  function winners(s) { // điểm cao nhất, rồi ít món hơn, rồi nhiều khách hơn, rồi đồng hạng
    const key = p => [p.pts, -p.dishes.length, p.visitors.length], cmp = (a, b) => { const x = key(a), y = key(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return y[i] - x[i]; return 0; };
    const best = [...s.players].sort(cmp)[0]; return s.players.map((p, i) => cmp(p, best) === 0 ? i : -1).filter(i => i >= 0);
  }

  const TAKES = []; (function build(i, left, take) { if (i === 5) { if (sum(take) && !mixedPair(take)) TAKES.push(take); return; } for (let n = 0; n <= Math.min(RULES.alike, left); n++) build(i + 1, left - n, [...take, n]); })(0, RULES.take, []);
  function backs(tok, extra) { const out = []; (function go(i, left, b) { if (i === 6) { if (!left) out.push(b); return; } for (let n = 0; n <= Math.min(left, tok[i]); n++) go(i + 1, left - n, [...b, n]); })(0, extra, []); return out; }
  function actions(s) { // mọi nước đi, trừ bỏ lượt
    const p = s.players[s.turn], out = []; if (s.over) return out;
    for (const take of TAKES) if (inStock(s, take)) { const tok = p.tok.map((n, i) => n + (take[i] || 0)); for (const back of backs(tok, Math.max(0, sum(tok) - RULES.tokens))) out.push({ type: 'collect', take, back }); }
    s.market.forEach((col, c) => col.forEach((id, row) => { if (id === null) return;
      if (canBuy(p, id, row)) out.push({ type: 'buy', from: 'market', col: c, row });
      if (p.held.length < RULES.hold) { const tok = [...p.tok]; if (s.supply[WASABI]) tok[WASABI]++; for (const back of backs(tok, Math.max(0, sum(tok) - RULES.tokens))) out.push({ type: 'hold', col: c, row, back }); }
    }));
    p.held.forEach((h, i) => { if (canBuy(p, h.id, h.row)) out.push({ type: 'buy', from: 'held', i }); });
    return out;
  }
  function legalMoves(s) {
    if (s.over) return []; const list = actions(s); if (!list.length) list.push({ type: 'pass' });
    return list.flatMap(m => { const v = visitorsAfter(s, m); return v.length > 1 ? v.map(visitor => ({ ...m, visitor })) : [m]; });
  }

  const api = { dice, newGame, priceFor, missing, canBuy, autoPay, problem, visitorsAfter, applyMove, legalMoves, winners, meets, inStock, TAKES, sum };
  root.SushiEngine = api;
  if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
