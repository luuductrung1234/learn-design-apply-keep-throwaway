// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Giao diện và lượt chơi. Mọi luật nằm ở engine.js, ở đây chỉ hiển thị và nhận thao tác.
(function () {
  const D = SushiData, E = SushiEngine, AI = SushiAI, Art = SushiArt, Fx = SushiFx, Scene = SushiScene, Tips = SushiTips, { sum } = E, W = D.WASABI, R = D.RULES;
  const $ = id => document.getElementById(id), KEY = 'night-sushi-market:', SAVE = 2, SYM = ['●', '▲', '■'], zero = n => Array(n).fill(0);
  const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), img = (url, cls = '') => `<img src="${url}" alt="" class="${cls}">`, icon = i => img(Art.ingredient(i));
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(KEY + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch { /* trình duyệt chặn lưu thì vẫn chơi được */ } }, del(k) { try { localStorage.removeItem(KEY + k); } catch { /* như trên */ } } };

  let S = null, meta = null, view = 0, actor = 0, sel = null, locked = true, run = 0, skip = null, note = '', aim = null, dropped = null;
  const setup = { mode: 'pve', count: 2, names: ['Quán Bạn', 'Quán 2', 'Quán 3'], levels: ['easy', 'easy'], ...store.get('setup') };
  const prefs = { music: true, sound: false, still: matchMedia('(prefers-reduced-motion: reduce)').matches, ...store.get('prefs') };
  const usePrefs = () => { GameMusic.set(prefs.music); Fx.sound = prefs.sound; Fx.still = Scene.still = prefs.still; document.body.classList.toggle('still', prefs.still); store.set('prefs', prefs); };
  const wait = ms => new Promise(done => { const t = setTimeout(end, ms); function end() { clearTimeout(t); skip = null; done(); } skip = end; });
  const rect = q => { const e = document.querySelector(q); return e ? e.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 }; };
  let toastTimer; function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => e.classList.remove('on'), 2200); }
  const show = id => { ['title', 'game', 'result'].forEach(x => { $(x).hidden = x !== id; }); Scene.playing = id === 'game'; Tips.hide(); };
  const nameOf = i => esc(meta.seats[i].name), costs = (list, p) => list.map((n, i) => n ? `<span class="cost ${p && p.tok[i] < n ? 'lack' : ''}">${icon(i)}${n}</span>` : '').join('');

  /* ---------- Nước đi đang chọn ---------- */
  function over() { // số nguyên liệu phải trả lại
    if (!sel) return 0; const have = sum(S.players[S.turn].tok);
    return Math.max(0, sel.type === 'collect' ? have + sum(sel.take) - R.tokens : sel.type === 'dish' && sel.act === 'hold' ? have + (S.supply[W] ? 1 : 0) - R.tokens : 0);
  }
  const received = () => !sel ? zero(6) : sel.type === 'collect' ? [...sel.take, 0] : zero(6).map((_, i) => +(i === W && sel.act === 'hold' && S.supply[W] > 0));
  function anyBack(n) { const got = received(); return S.players[S.turn].tok.map((t, i) => { const k = Math.min(n, t + got[i]); n -= k; return k; }); } // tạm, để kiểm tra nước đi; người chơi chọn thật trong hộp thoại
  const picked = () => !sel ? null : sel.type === 'held' ? S.players[S.turn].held[sel.i] : sel.type === 'dish' ? { id: S.market[sel.col][sel.row], row: sel.row } : null;
  function payment() { const t = picked(), p = S.players[S.turn]; if (!t || !E.canBuy(p, t.id, t.row)) return null; const pay = E.autoPay(p, t.id, t.row); sel.swap.forEach((n, i) => { pay[i] -= n; pay[W] += n; }); return pay; }
  function move() {
    if (sel.type === 'pass') return { type: 'pass' }; const v = sel.visitor === undefined ? {} : { visitor: sel.visitor }, back = anyBack(over());
    if (sel.type === 'collect') return { type: 'collect', take: sel.take, back, ...v };
    if (sel.type === 'dish' && sel.act === 'hold') return { type: 'hold', col: sel.col, row: sel.row, back, ...v };
    const pay = payment(), at = sel.type === 'held' ? { from: 'held', i: sel.i } : { from: 'market', col: sel.col, row: sel.row }; return { type: 'buy', ...at, ...(pay ? { pay } : {}), ...v };
  }
  function status() {
    if (locked) return { why: 'Chưa tới lượt bạn.' }; if (!sel) return { why: 'Hãy lấy nguyên liệu hoặc chọn một món.' };
    const m = move(), why = E.problem(S, m); if (why) return { why }; const v = E.visitorsAfter(S, m); return v.length > 1 && !v.includes(sel.visitor) ? { why: 'Hãy chọn một vị khách.', guests: v } : { m, guests: v.length > 1 ? v : null };
  }

  /* ---------- Vẽ bàn chơi ---------- */
  function dishCard(id, row, col) {
    const d = D.DISHES[id], p = S.players[view], price = E.priceFor(p, id, row), can = E.canBuy(p, id, row), on = sel && sel.type === 'dish' && sel.col === col && sel.row === row;
    const drop = dropped && dropped.col === col && row <= dropped.row, aimed = aim && aim.col === col && aim.row === row;
    return `<button class="dish lv${d.counter} ${can ? 'can' : ''} ${on ? 'sel' : ''} ${drop ? 'drop' : ''} ${aimed ? 'aim' : ''}" data-act="dish:${col}:${row}" data-tip="dish:${col}:${row}" aria-label="${d.name}, ${d.pts} điểm${can ? ', đủ nguyên liệu để nấu' : ''}" aria-pressed="${!!on}">${img(Art.dish(id), 'art')}<span class="pts">${d.pts || ''}</span>${img(Art.ingredient(d.gives), 'gives')}<span class="price">${d.cost.map((n, i) => n ? `<span class="cost ${price[i] > p.tok[i] ? 'lack' : price[i] < n ? 'cut' : ''}">${icon(i)}${price[i]}</span>` : '').join('')}</span></button>`;
  }
  function wants(v) { // những món khách cần: theo nguyên liệu được quen tay, hoặc theo cấp (ô vuông cùng màu với cấp)
    const p = S.players[view], g = D.VISITORS[v], have = c => p.dishes.filter(d => D.DISHES[d].counter === c).length, item = (n, got, mark) => n ? `<span class="${got >= n ? 'met' : ''}">${mark}${n}</span>` : '';
    const list = [...g.ing.map((n, i) => item(n, p.bonus[i], icon(i))), ...g.counter.map((n, c) => item(n, have(c), `<i class="sq c${c}"></i>`))].filter(Boolean); return `<span class="needs" style="--k:${Math.min(3, list.length)}">${list.join('')}</span>`;
  }
  function oppsHtml(pvp) {
    return S.players.map((p, i) => i === view && !pvp ? '' : `<button class="opp seat${i} ${i === actor ? 'on' : ''}" data-player="${i}" data-act="opp:${i}" data-tip="opp:${i}"><span class="line"><b><i>${SYM[i]}</i> ${nameOf(i)}</b><span class="stat"><em>★${p.pts}</em> ▯${p.held.length}</span></span><span class="more">${p.tok.map((n, k) => `<span><span class="qty ${n ? '' : 'zero'}">${icon(k)}${n}</span>${p.bonus[k] ? `<em>+${p.bonus[k]}</em>` : ''}</span>`).join('')}</span></button>`).join('');
  }
  function guestsHtml() {
    const help = Tips.help ? '<div class="note help">Trợ giúp đang bật: chạm để xem giải thích, chạm ? để tắt.</div>' : note ? `<div class="note" role="status">${note}</div>` : '';
    return S.visitors.map(v => `<button class="guest" data-guest="${v}" data-act="guest:${v}" data-tip="guest:${v}" aria-label="Khách ${D.VISITORS[v].name}">
      <span class="face">${img(Art.visitor(v))}<b>★${R.visitorPoints}</b></span>${wants(v)}</button>`).join('') + help;
  }
  function marketHtml() {
    let m = '<span></span>' + D.COUNTERS.map((c, i) => `<div class="counter c${i}" tabindex="0" data-tip="counter:${i}">${c.name} <span>${S.decks[i].length}</span></div>`).join('');
    for (let row = 0; row < 3; row++) { m += `<div class="rowtag" tabindex="0" data-tip="row:${row}">${row ? '−' + row : ''}</div>`; for (let col = 0; col < 3; col++) { const id = S.market[col][row]; m += id === null ? '<div class="hole">Hết món</div>' : dishCard(id, row, col); } }
    return m;
  }
  function supplyHtml(take) {
    return S.supply.map((n, i) => { const t = take[i] || 0; return `<button class="ing ${t ? 'sel' : ''} ${n && i < 5 ? '' : 'off'}" data-sup="${i}" data-act="ing:${i}" data-tip="ing:${i}" aria-label="${D.ING[i].name}, chợ còn ${n - t}">${icon(i)}<b>${n - t}</b>${t ? `<span class="plus">+${t}</span>` : ''}</button>`; }).join('');
  }

  /* Bảng dưới đáy: chọn khách, xem món đang chọn, hoặc xem quán mình */
  const guestsBody = guests => `<p class="ask">Có ${guests.length} khách muốn ghé. Chọn một người:</p><div class="who">${guests.map(v => `<button data-act="visitor:${v}" aria-pressed="${sel.visitor === v}">${img(Art.visitor(v))}${D.VISITORS[v].name}</button>`).join('')}</div>`;
  function pickLine(t, pay, me) { // dòng nói phải nộp gì, hoặc giữ được gì
    if (sel.type === 'held' || sel.act === 'buy') return pay ? `Nộp: ${costs(pay) || 'không cần gì'}` : `Còn thiếu: ${costs(E.missing(me, t.id, t.row))}`;
    if (me.held.length >= R.hold) return `Đã giữ đủ ${R.hold} giấy phép.`;
    return `Giữ giấy phép${S.supply[W] ? ' và nhận 1 wasabi' : '. Chợ đã hết wasabi'}.${over() ? ` Sau đó trả lại ${over()} nguyên liệu.` : ''}`;
  }
  function swapButtons(t, pay, me) { // đổi nguyên liệu sang wasabi khi nấu
    const buying = sel.type === 'held' || sel.act === 'buy'; if (!buying || !pay || !me.tok[W]) return '';
    return E.autoPay(me, t.id, t.row).map((n, i) => i < 5 && n ? `<button data-act="swap:${i}" data-tip="swap" aria-pressed="${sel.swap[i] > 0}" aria-label="Nộp wasabi thay cho ${D.ING[i].name}">${icon(i)}→${icon(W)}</button>` : '').join('');
  }
  function modeButtons(pay, full) {
    if (sel.type !== 'dish') return '';
    return `<button data-act="mode:buy" data-tip="buy" aria-pressed="${sel.act === 'buy'}" class="${pay ? '' : 'faded'}">Nấu</button><button data-act="mode:hold" data-tip="hold" aria-pressed="${sel.act === 'hold'}" class="${full ? 'faded' : ''}">Giữ</button>`;
  }
  function pickBody(t, me) {
    const d = D.DISHES[t.id], pay = payment();
    return `<div class="pick">${img(Art.dish(t.id))}<div><h3>${d.name}</h3><p class="list-line">★${d.pts} · quen tay ${D.ING[d.gives].name}. <span style="display:inline-flex;vertical-align:middle;gap:4px">${pickLine(t, pay, me)}</span></p></div><div class="acts">${modeButtons(pay, me.held.length >= R.hold)}${swapButtons(t, pay, me)}</div></div>`;
  }
  const carried = (me, take) => sum(me.tok) + sum(take); // số nguyên liệu nếu xác nhận
  function hasCells(me) {
    const got = received();
    return `<div class="has">${me.tok.map((n, i) => `<div class="cell" tabindex="0" data-tip="has:${i}">${icon(i)}<b>${n + got[i]}</b>${i < 5 && me.bonus[i] ? `<small>+${me.bonus[i]}</small>` : ''}${got[i] ? `<span class="plus">+${got[i]}</span>` : ''}</div>`).join('')}</div>`;
  }
  function heldSlot(me, i) {
    const h = me.held[i]; if (!h) return '<div class="heldcard none" tabindex="0" data-tip="slot">Ô giấy phép</div>';
    const d = D.DISHES[h.id];
    return `<button class="heldcard lv${d.counter} ${E.canBuy(me, h.id, h.row) ? 'can' : ''}" data-act="held:${i}" data-tip="held:${i}" aria-label="Giấy phép đang giữ: ${d.name}">${img(Art.dish(h.id))}★${d.pts}</button>`;
  }
  function ownBody(me, take, pvp) {
    const ask = () => `<p class="ask"><i>${SYM[view]}</i> Lượt của ${nameOf(view)}${S.last ? ' · Vòng cuối!' : ''}${sum(take) ? ` · ${carried(me, take)}/${R.tokens} nguyên liệu` : ''}</p>`;
    return `${pvp ? ask() : hasCells(me)}<div class="holds">${[0, 1, 2].map(i => heldSlot(me, i)).join('')}</div>`;
  }
  function panelBody(st, me, take, pvp) {
    if (st.guests) return { body: guestsBody(st.guests), solo: 'solo' };
    const t = picked(); if (t) return { body: pickBody(t, me), solo: 'solo' };
    return { body: ownBody(me, take, pvp), solo: pvp ? 'solo' : '' };
  }
  function confirmWord() {
    if (!sel) return 'Xác nhận';
    if (sel.type === 'collect') return `Lấy ${sum(sel.take)}`;
    if (sel.type === 'pass') return 'Bỏ lượt';
    return sel.type === 'dish' && sel.act === 'hold' ? 'Giữ giấy phép' : 'Nấu món';
  }
  function headHtml(me, take) {
    return `<div class="head"><i>${SYM[view]}</i><span class="name">${nameOf(view)}</span><span class="score" tabindex="0" data-tip="score">★${me.pts}/${R.target}</span>${S.last ? '<span>Vòng cuối!</span>' : ''}<span class="count" tabindex="0" data-tip="count">${carried(me, take)}/${R.tokens}</span></div>`;
  }
  function renderPanel(st, take, pvp) {
    const me = S.players[view], { body, solo } = panelBody(st, me, take, pvp);
    $('panel').className = `seat${view}`; if (pvp) delete $('panel').dataset.player; else $('panel').dataset.player = view;
    $('panel').innerHTML = `${pvp ? '' : headHtml(me, take)}<div class="body ${solo}">${body}</div><div class="go"><button class="btn soft" data-act="undo" data-tip="undo" aria-disabled="${!sel || locked}">Bỏ chọn</button>${pvp ? '' : `<button class="btn soft mine" data-act="opp:${view}" data-tip="mine">Thực đơn <b>${me.dishes.length}</b></button>`}<button class="btn" data-act="confirm" data-tip="confirm" aria-disabled="${!st.m}">${confirmWord()}</button></div>`;
  }
  const focusedAct = () => document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.act : null;
  function refocus(act) { // vẽ lại xong thì đưa tiêu điểm về nút cũ
    const e = act && document.querySelector(`#game [data-act="${act}"]`);
    if (e) { Tips.muted = true; e.focus({ preventScroll: true }); Tips.muted = false; }
  }
  function render() {
    const focus = focusedAct(); Tips.hide();
    const pvp = meta.mode === 'pvp'; $('game').className = pvp ? `pvp n${S.players.length}` : ''; // chơi cùng bạn: mọi quán có ô giống hệt nhau và đứng yên một chỗ
    const st = status(); $('game').setAttribute('aria-busy', locked);
    $('opps').innerHTML = oppsHtml(pvp);
    $('guests').innerHTML = guestsHtml();
    $('market').innerHTML = marketHtml(); const take = sel && sel.type === 'collect' ? sel.take : zero(5);
    $('supply').innerHTML = supplyHtml(take);
    renderPanel(st, take, pvp);
    refocus(focus);
  }

  /* ---------- Lời giải thích ---------- */
  const FIXED_TIPS = {
    help: '<b>Trợ giúp</b>Bật lên rồi chạm vào bất cứ thứ gì để xem giải thích.', menu: '<b>Menu</b>Luật chơi, nhạc nền, âm thanh, chuyển động và ván mới.', slot: `<b>Ô giấy phép</b>Giữ trước tối đa ${R.hold} giấy phép để quán khác không giành mất. Mỗi lần giữ nhận 1 wasabi nếu chợ còn.`,
    buy: '<b>Nấu</b>Nộp đủ nguyên liệu để được cấp phép nấu món. Món vào thực đơn, cho điểm và giúp bếp quen tay.', hold: '<b>Giữ</b>Giữ trước giấy phép món này cho quán bạn, khóa mức bớt của hàng hiện tại, và nhận 1 wasabi nếu còn. Nấu sau khi đủ nguyên liệu.', swap: '<b>Đổi sang wasabi</b>Nộp wasabi thay cho nguyên liệu này, để dành nguyên liệu lại.', mine: '<b>Thực đơn của quán</b>Xem các món quán đã được cấp phép nấu, giấy phép đang giữ và khách đã ghé.', undo: '<b>Bỏ chọn</b>Xóa lựa chọn hiện tại. Lượt đã xác nhận thì không lấy lại được.' };
  const cooked = (p, c) => p.dishes.filter(d => D.DISHES[d].counter === c).length;
  function dishTip(me, t, held) {
    if (!t || t.id === null) return '';
    const d = D.DISHES[t.id], miss = E.missing(me, t.id, t.row), lack = Math.max(0, sum(miss) - me.tok[W]);
    const short = () => `Còn thiếu: ${costs(miss)}${me.tok[W] ? `(đã có ${me.tok[W]} wasabi bù vào)` : ''}`;
    return `<b>${d.name}</b>★${d.pts} điểm. Nấu xong, bếp quen tay: các món sau cần ít hơn 1 ${D.ING[d.gives].name}.<br>Công thức gốc: ${costs(d.cost)}<br>Quán bạn cần: ${costs(E.priceFor(me, t.id, t.row)) || 'không cần gì'}<br>${lack ? short() : '<strong>Đủ nguyên liệu để xin giấy phép!</strong>'}${held ? `<br>Đã khóa mức bớt ${t.row} ${D.ING[d.main].name} của hàng.` : ''}`;
  }
  // Lời giải thích cần tới ván đang chơi. me là quán đang xem.
  const LIVE_TIPS = {
    ing: (me, a) => +a === W ? `<b>Wasabi</b>Thay được cho mọi nguyên liệu. Chỉ nhận khi giữ giấy phép. Chợ còn ${S.supply[W]}.` : `<b>${D.ING[a].name}</b>Chợ còn ${S.supply[a]}. Quán có ${me.tok[a]}, bếp quen tay bớt ${me.bonus[a]}.<br>Mỗi lượt lấy tối đa ${R.take} loại khác nhau, mỗi loại 1 cái, hoặc chỉ lấy ${R.alike} cái cùng loại nếu chợ còn ít nhất ${R.alikeFrom}.`,
    has: (me, a) => +a === W ? `<b>Wasabi: ${me.tok[W]}</b>Mỗi cái thay cho một nguyên liệu bất kỳ.` : `<b>${D.ING[a].name}: ${me.tok[a]}</b>Bếp quen tay: mỗi món nấu sau này cần ít hơn ${me.bonus[a]} ${D.ING[a].name}.`,
    dish: (me, a, b) => dishTip(me, { id: S.market[a][b], row: +b }, false),
    held: (me, a) => dishTip(me, me.held[a], true),
    row: (me, a) => +a ? `<b>Bớt ${a}</b>Món ở hàng này bớt ${a} nguyên liệu chính. Món càng trượt xuống thấp càng dễ xin giấy phép.` : '<b>Hàng mới</b>Món vừa ra, cần đủ nguyên liệu. Khi món bên dưới rời đi, món này trượt xuống và cần ít hơn.',
    counter: (me, a) => `<b>${D.COUNTERS[a].name}</b>${['Món dễ nấu, chủ yếu để bếp quen tay.', 'Món tầm trung, 1 đến 3 điểm.', 'Món khó nấu, 4 đến 5 điểm.'][a]} Còn ${S.decks[a].length} món chưa ra.`,
    guest(me, a) { const v = D.VISITORS[a]; return `<b>${v.name}: ★${R.visitorPoints}</b>Ghé quán đầu tiên đã nấu đủ các món này (quán bạn có / cần):<br>${[...v.ing.map((n, i) => n ? `${Math.min(n, me.bonus[i])}/${n} món quen tay ${D.ING[i].name}` : ''), ...v.counter.map((n, c) => n ? `${Math.min(n, cooked(me, c))}/${n} món ${D.COUNTERS[c].name}` : '')].filter(Boolean).join('<br>')}`; },
    opp(me, a) { const p = S.players[a]; return `<b>${nameOf(a)}</b>★${p.pts} điểm, đang giữ ${p.held.length} giấy phép (▯).<br>Nguyên liệu (${sum(p.tok)}/${R.tokens}): ${costs(p.tok) || 'chưa có'}<br>Bếp quen tay, bớt mãi mãi: ${costs(p.bonus) || 'chưa có'}<br>Chạm để xem chi tiết.`; },
    count: me => `<b>Nguyên liệu: ${sum(me.tok)}/${R.tokens}</b>Cuối lượt chỉ được có tối đa ${R.tokens}, tính cả wasabi. Nếu dư, bạn chọn cái để trả lại.`,
    score: me => `<b>${me.pts} điểm</b>Quán nào đạt ${R.target} điểm thì cả bàn chơi nốt vòng đó, rồi so điểm.`,
    confirm() { const st = status(); return `<b>${st.m ? 'Sẵn sàng' : 'Chưa xác nhận được'}</b>${st.why || 'Bấm để hoàn tất lượt. Sau đó không lấy lại được.'}`; },
  };
  function tipText(key) {
    const [k, a, b] = key.split(':');
    if (Object.hasOwn(FIXED_TIPS, k)) return FIXED_TIPS[k];
    if (!S || !Object.hasOwn(LIVE_TIPS, k)) return '';
    return LIVE_TIPS[k](S.players[view], a, b);
  }

  /* ---------- Lượt chơi ---------- */
  const human = i => !meta.seats[i].ai, viewer = () => meta.mode === 'pvp' ? S.turn : meta.seats.findIndex(x => !x.ai);
  const save = () => store.set('save', { v: SAVE, S, meta });
  async function turn(id) {
    if (id !== run) return; if (S.over) return finish(); locked = true; sel = null; aim = null; dropped = null; actor = S.turn; view = viewer(); render();
    const b = $('banner'); b.className = `seat${actor}`; b.innerHTML = `<div>${SYM[actor]} ${meta.mode === 'pve' && human(actor) ? 'Tới lượt bạn!' : `Lượt của ${nameOf(actor)}`}${S.last ? '<small>Vòng cuối cùng</small>' : ''}</div>`; b.hidden = false; Fx.chime(actor); await wait(human(actor) ? 950 : 600); b.hidden = true; if (id !== run) return;
    if (actor === view) { $('panel').classList.remove('fresh'); void $('panel').offsetWidth; $('panel').classList.add('fresh'); }
    if (!human(actor)) { const m = AI.choose(S, meta.seats[actor].ai); note = `${SYM[actor]} ${tell(m)}`; if (m.col !== undefined) aim = { col: m.col, row: m.row }; render(); await wait(900); if (id !== run) return; return play(m, id); }
    locked = false; if (E.legalMoves(S)[0].type === 'pass') { sel = { type: 'pass' }; toast(`${meta.seats[actor].name} không còn nước đi nào. Hãy bỏ lượt.`); } render();
  }
  function tell(m) {
    const p = S.players[S.turn], who = nameOf(S.turn); if (m.type === 'collect') return `${who} lấy ${m.take.map((n, i) => n ? `${n} ${D.ING[i].name}` : '').filter(Boolean).join(', ')}`;
    if (m.type === 'pass') return `${who} bỏ lượt`; const id = m.from === 'held' ? p.held[m.i].id : S.market[m.col][m.row]; return `${who} ${m.type === 'buy' ? 'được phép nấu' : 'giữ giấy phép'} ${D.DISHES[id].name}`;
  }
  // Nhận nguyên liệu vượt giới hạn: cho bay về quán trước, rồi buộc chọn đủ số cái trả lại mới đi tiếp.
  async function settle(m, need) {
    const id = run, got = received(), tok = S.players[S.turn].tok.map((n, i) => n + got[i]); locked = true; render();
    const home = rect(`[data-player="${S.turn}"]`); got.forEach((n, i) => { if (n) Fx.fly(rect(`[data-sup="${i}"]`), home, Art.ingredient(i), n, Art.PAL[i][0]); });
    await wait(750); if (id !== run) return;
    const back = await askBack(tok, need); if (id === run) play({ ...m, back }, id, true);
  }
  function askBack(tok, need) {
    return new Promise(done => {
      const d = $('give'), back = zero(6); let sent = false;
      d.innerHTML = `<h2>Trả lại ${need} nguyên liệu</h2><p>Bạn đang có ${sum(tok)}, tối đa ${R.tokens}. Chọn ${need} cái bất kỳ để trả về chợ.</p><div class="has">${tok.map((n, i) => `<button class="cell" data-give="${i}" data-always>${icon(i)}<b></b><span class="plus" hidden></span></button>`).join('')}</div><button class="btn" data-done data-always></button>`;
      const cells = [...d.querySelectorAll('[data-give]')], ok = d.querySelector('[data-done]');
      const paint = () => {
        cells.forEach((c, i) => { c.classList.toggle('sel', !!back[i]); c.disabled = !tok[i]; c.setAttribute('aria-label', `${D.ING[i].name}: giữ ${tok[i] - back[i]}, trả ${back[i]}`); c.querySelector('b').textContent = tok[i] - back[i]; const p = c.querySelector('.plus'); p.textContent = `−${back[i]}`; p.hidden = !back[i]; });
        ok.textContent = `Trả lại (${sum(back)}/${need})`; ok.setAttribute('aria-disabled', sum(back) !== need);
      };
      d.onclick = e => {
        const c = e.target.closest('[data-give]');
        if (c) { const i = +c.dataset.give; if (sum(back) < need && back[i] < tok[i]) back[i]++; else back[i] = 0; paint(); } // chạm thêm khi đã đủ thì bỏ chọn loại đó
        else if (e.target.closest('[data-done]') && sum(back) === need) { sent = true; d.close(); done(back); }
      };
      d.oncancel = e => e.preventDefault(); d.onclose = () => { if (!sent && !d.open) d.showModal(); }; // không đóng được bằng phím Esc
      paint(); d.showModal();
    });
  }
  async function play(m, id = run, got = false) { // got: nguyên liệu nhận đã bay về trong settle()
    locked = true; const who = S.turn, spot = m.col !== undefined ? rect(`[data-act="dish:${m.col}:${m.row}"]`) : m.from === 'held' ? rect(who === view ? `[data-act="held:${m.i}"]` : `[data-player="${who}"]`) : null;
    if (human(who)) note = ''; const seen = Object.fromEntries(S.visitors.map(v => [v, rect(`[data-guest="${v}"]`)])), { state, events } = E.applyMove(S, m); S = state; sel = null; aim = null; const slide = events.find(e => e.type === 'slide'); dropped = slide ? { col: slide.col, row: slide.row } : null; save(); render(); dropped = null;
    const home = rect(`[data-player="${who}"]`), shop = i => rect(`[data-sup="${i}"]`), send = (list, out) => list.forEach((n, i) => { if (n) Fx.fly(out ? home : shop(i), out ? shop(i) : home, Art.ingredient(i), n, Art.PAL[i][0]); });
    for (const e of events) {
      if (e.type === 'collect') { if (!got) send(e.take); send(e.back, true); }
      if (e.type === 'hold') { Fx.fly(spot, home, Art.dish(e.id), 1); if (e.wasabi && !got) Fx.fly(shop(W), home, Art.ingredient(W), 1, Art.PAL[W][0]); send(e.back, true); }
      if (e.type === 'buy') { send(e.pay, true); Fx.steam(spot); Fx.burst(spot, '#ffd23f', 18); stamp(spot); Fx.fly(spot, home, Art.dish(e.id), 1); }
    }
    await wait(750); if (id !== run) return;
    for (const e of events) {
      if (e.type === 'visitor') { note = `${D.VISITORS[e.id].name} ghé ${nameOf(who)}: +${R.visitorPoints} điểm`; render(); Fx.fly(seen[e.id], home, Art.visitor(e.id), 1); Fx.fireworks(3); Fx.cheer(); await wait(1500); }
      if (e.type === 'last') { toast(`${meta.seats[who].name} đã đạt ${R.target} điểm. Đây là vòng cuối!`); await wait(1200); } if (id !== run) return;
    }
    return turn(id);
  }
  function stamp(r) { // con dấu đỏ đóng xuống khi món được cấp phép
    const e = document.createElement('div'); e.className = 'stamp'; e.textContent = 'Cấp phép!'; e.style.left = Math.max(70, Math.min(innerWidth - 70, r.left + r.width / 2)) + 'px'; e.style.top = r.top + r.height / 2 + 'px'; document.body.append(e); setTimeout(() => e.remove(), 750);
  }
  function finish() {
    store.del('save'); note = ''; $('toast').classList.remove('on'); const win = E.winners(S), order = S.players.map((p, i) => i).sort((a, b) => win.includes(b) - win.includes(a) || S.players[b].pts - S.players[a].pts);
    $('result').innerHTML = `<h1>${win.length > 1 ? 'Đồng hạng!' : `${nameOf(win[0])} thắng!`}</h1><div class="card">${S.stuck ? '<p class="ask">Không quán nào còn nước đi, nên chợ đóng cửa sớm.</p>' : ''}${order.map(i => { const p = S.players[i], g = p.visitors.length * R.visitorPoints; return `<div class="rank seat${i} ${win.includes(i) ? 'win' : ''}"><i>${SYM[i]}</i><b>${nameOf(i)}</b><strong>★${p.pts}</strong><small>${p.pts - g} điểm từ ${p.dishes.length} món, ${g} điểm từ ${p.visitors.length} khách</small></div>`; }).join('')}<p style="margin:0;font-size:13px">Bằng điểm thì quán nấu ít món hơn thắng, rồi tới quán có nhiều khách hơn.</p><button class="btn" data-act="again">Chơi lại</button><button class="btn soft" data-act="home">Về màn đầu</button></div>`;
    show('result'); Fx.fireworks(12); Fx.cheer();
  }
  const nick = i => setup.mode === 'pvp' && i === 0 && setup.names[0] === 'Quán Bạn' ? 'Quán 1' : setup.names[i]; // chơi cùng bạn thì không ai là "Bạn"
  function begin() {
    store.set('setup', setup); const clean = (t, d) => (t || '').trim().slice(0, 14) || d; let seats;
    if (setup.mode === 'pvp') seats = Array.from({ length: setup.count }, (_, i) => ({ name: clean(nick(i), `Quán ${i + 1}`), ai: null }));
    else { seats = Array.from({ length: setup.count - 1 }, (_, i) => ({ name: `Quán Máy ${i + 1}`, ai: setup.levels[i] })); seats.splice(Math.floor(Math.random() * setup.count), 0, { name: clean(setup.names[0], 'Quán Bạn'), ai: null }); }
    meta = { mode: setup.mode, seats }; S = E.newGame(setup.count, crypto.getRandomValues(new Uint32Array(1))[0]); note = ''; run++; show('game'); save(); turn(run);
  }
  function resume() {
    try { const s = store.get('save'); if (s.v !== SAVE || s.meta.seats.length !== s.S.players.length || !s.meta.seats.some(x => !x.ai)) throw 0; s.meta.seats.forEach(x => { if (typeof x.name !== 'string' || (x.ai && !AI.LEVELS[x.ai])) throw 0; }); if (!s.S.over) E.legalMoves(s.S); S = s.S; meta = s.meta; note = ''; run++; show('game'); turn(run); }
    catch { store.del('save'); S = null; title(); toast('Ván đã lưu bị hỏng nên không mở lại được.'); }
  }

  /* ---------- Màn mở đầu và hộp thoại ---------- */
  function title() {
    run++; Tips.help = false; const seg = (key, list) => `<div class="seg">${list.map(([v, t]) => `<button data-act="set:${key}:${v}" aria-pressed="${String(key.startsWith('level') ? setup.levels[key[5]] : setup[key]) === String(v)}">${t}</button>`).join('')}</div>`, row = (i, mid, end = '') => `<div class="seatrow seat${i}"><i>${SYM[i]}</i>${mid}${end}</div>`, input = (i, l) => `<input data-name="${i}" maxlength="14" value="${esc(nick(i))}" aria-label="${l}">`;
    $('title').innerHTML = `<div class="showcase">${[17, 71, 14].map(i => img(Art.dish(i))).join('')}</div><h1>Chợ Sushi Đêm</h1><p>Tranh nguyên liệu, giành giấy phép, nấu món đãi khách. Quán nào đạt ${R.target} điểm trước?</p><div class="card">${(store.get('save') || {}).v === SAVE ? '<button class="btn" data-act="resume">Chơi tiếp ván trước</button>' : ''}${seg('mode', [['pve', 'Đấu với máy'], ['pvp', 'Chơi cùng bạn']])}${seg('count', [[2, '2 người'], [3, '3 người']])}${setup.mode === 'pvp' ? Array.from({ length: setup.count }, (_, i) => row(i, input(i, `Tên quán ${i + 1}`))).join('') : row(0, input(0, 'Tên quán của bạn')) + Array.from({ length: setup.count - 1 }, (_, i) => row(i + 1, `<span>Quán Máy ${i + 1}</span>`, seg('level' + i, [['easy', 'Dễ'], ['hard', 'Khó']]))).join('')}<button class="btn" data-act="start">Mở chợ</button><div class="links"><button class="btn soft" data-act="rules">Luật chơi</button><button class="btn soft" data-act="menu">Cài đặt</button></div></div>`; show('title');
  }
  const openDialog = html => { const d = $('dlg'); d.innerHTML = html + '<button class="btn" data-act="close" data-always>Đóng</button>'; if (!d.open) d.showModal(); d.scrollTop = 0; };
  const RULES_PAGE = `<h2>Luật chơi</h2><p>Mỗi người là chủ một quán sushi. Các quán tranh nhau nguyên liệu để được cấp phép nấu từng món. Món đã nấu cho điểm và giúp bếp quen tay, nên những món sau cần ít nguyên liệu hơn. Khi có quán đạt ${R.target} điểm, cả bàn chơi nốt vòng đó rồi so điểm.</p><h3>Mỗi lượt làm một việc</h3><p><b>Lấy nguyên liệu:</b> tối đa ${R.take} loại khác nhau, mỗi loại 1 cái, hoặc chỉ lấy ${R.alike} cái cùng loại, khi chợ còn ít nhất ${R.alikeFrom} cái loại đó.</p><p><b>Giữ giấy phép:</b> giữ trước giấy phép của một món để quán khác không giành mất, và nhận 1 wasabi nếu chợ còn. Giữ tối đa ${R.hold} giấy phép.</p><p><b>Nấu món:</b> nộp đủ nguyên liệu để được cấp phép. Món có thể ở chợ hoặc trong các giấy phép đang giữ.</p><h3>Món trượt xuống thì cần ít hơn</h3><p>Khi một món rời chợ, các món phía trên trượt xuống. Hàng giữa bớt 1, hàng dưới bớt 2 nguyên liệu chính. Giữ giấy phép thì khóa luôn mức bớt đó.</p><h3>Bếp quen tay và wasabi</h3><p>Mỗi món đã nấu giúp các món sau cần ít hơn 1 nguyên liệu, in ở góc trên bên phải. Wasabi thay được cho mọi nguyên liệu.</p><h3>Số nguyên liệu ở chợ</h3><p>2 quán: mỗi loại ${R.supply[2]} cái. 3 quán: mỗi loại ${R.supply[3]} cái. Luôn có ${R.wasabi} wasabi.</p><h3>Giới hạn ${R.tokens} nguyên liệu</h3><p>Nếu dư, bạn phải chọn đủ số cái dư để trả về chợ, loại nào cũng được, kể cả wasabi hay loại vừa lấy.</p><h3>Khách ghé chợ</h3><p>Khách tự ghé quán đầu tiên có đủ thực đơn họ thích, cho ${R.visitorPoints} điểm. Biểu tượng nhỏ cạnh khách là số món đã nấu mà họ cần: hình nguyên liệu là món quen tay loại đó, ô vuông là món thuộc cấp cùng màu (xanh lá: Sơ Cấp, vàng: Trung Cấp, xanh dương: Cao Cấp). Số màu xanh là quán bạn đã đủ. Mỗi lượt tối đa một khách. Giấy phép đang giữ không tính.</p><h3>Hết nước đi</h3><p>Quán không còn nước đi nào thì phải bỏ lượt. Nếu mọi quán đều phải bỏ lượt liên tiếp, chợ đóng cửa sớm và quán nhiều điểm nhất thắng.</p><h3>Bằng điểm</h3><p>Quán nấu ít món hơn thắng, rồi tới quán có nhiều khách hơn. Vẫn bằng thì đồng hạng.</p><h3>Xem lại quán của bạn</h3><p>Bấm nút Thực đơn để xem các món đã nấu, giấy phép đang giữ và khách đã ghé. Chạm vào quán khác để xem quán đó. Khi chơi cùng bạn, mọi quán có ô giống nhau: chạm vào ô của quán nào để xem quán đó, kể cả quán mình. Trên ô của mỗi quán, số trắng là nguyên liệu đang có, số xanh là phần bếp quen tay được bớt mãi mãi.</p><h3>Xem giải thích</h3><p>Rê chuột, nhấn giữ trên màn hình cảm ứng, hoặc bật nút ? rồi chạm.</p>`;
  function menu() { openDialog(`<h2>Cài đặt</h2><label class="switch"><input type="checkbox" data-pref="music" ${prefs.music ? 'checked' : ''}> Nhạc nền</label><label class="switch"><input type="checkbox" data-pref="sound" ${prefs.sound ? 'checked' : ''}> Hiệu ứng âm thanh</label><label class="switch"><input type="checkbox" data-pref="still" ${prefs.still ? 'checked' : ''}> Giảm chuyển động</label>${$('game').hidden ? '' : '<button class="btn soft" data-act="rules" data-always>Luật chơi</button><button class="btn soft" data-act="home" data-always>Lưu và về màn đầu</button>'}`); }
  function shop(i) { // xem một quán bất kỳ, kể cả quán của mình
    const p = S.players[i], list = (ids, none) => ids.length ? `<div class="list">${ids.map(d => `<span class="lv${D.DISHES[d].counter}">${img(Art.dish(d))}${D.DISHES[d].name} ★${D.DISHES[d].pts}<i class="saves">−1${icon(D.DISHES[d].gives)}</i></span>`).join('')}</div>` : `<p>${none}</p>`; openDialog(`<h2>${SYM[i]} ${nameOf(i)}: ★${p.pts}</h2><h3>Thực đơn của quán (${p.dishes.length})</h3>${list(p.dishes, 'Chưa nấu món nào.')}<h3>Nguyên liệu và bếp quen tay</h3><div class="has">${p.tok.map((n, k) => `<div class="cell">${icon(k)}<b>${n}</b>${k < 5 ? `<small>+${p.bonus[k]}</small>` : ''}</div>`).join('')}</div><h3>Giấy phép đang giữ</h3>${list(p.held.map(h => h.id), 'Chưa giữ giấy phép nào.')}<h3>Khách đã ghé</h3>${p.visitors.length ? `<div class="list">${p.visitors.map(v => `<span>${img(Art.visitor(v))}${D.VISITORS[v].name}</span>`).join('')}</div>` : '<p>Chưa có khách.</p>'}`); }

  /* ---------- Thao tác ---------- */
  const pick = o => { sel = { swap: zero(5), ...o }; };
  const PLAY = {
    ing(i) {
      if (i === W) return toast('Wasabi chỉ nhận được khi giữ giấy phép.'); if (!sel || sel.type !== 'collect') pick({ type: 'collect', take: zero(5) }); const t = sel.take;
      const alone = sum(t) === t[i]; // đang chỉ chọn loại này thì chạm lần nữa để lấy một cặp
      if (t[i]) {
        const more = alone && t[i] < R.alike, ok = more && E.inStock(S, t.map((n, k) => k === i ? n + 1 : n)); t[i] = ok ? t[i] + 1 : 0;
        if (more && !ok) toast(`Chợ phải còn ít nhất ${R.alikeFrom} cái thì mới được lấy ${R.alike} cái cùng loại.`);
      }
      else if (!S.supply[i]) toast('Chợ đã hết nguyên liệu này.'); else if (t.some(n => n > 1)) toast(`Đã lấy ${R.alike} cái cùng loại thì không lấy thêm loại khác.`);
      else if (sum(t) >= R.take) toast(`Mỗi lượt chỉ lấy tối đa ${R.take} nguyên liệu.`); else t[i]++;
      delete sel.visitor; if (!sum(t)) sel = null;
    },
    dish(col, row) { if (sel && sel.type === 'dish' && sel.col === col && sel.row === row) { sel = null; return; } const p = S.players[S.turn], full = p.held.length >= R.hold;
      pick({ type: 'dish', col, row, act: full || E.canBuy(p, S.market[col][row], row) ? 'buy' : 'hold' }); },
    held(i) { pick({ type: 'held', i }); }, mode(act) { sel.act = act; delete sel.visitor; }, visitor(v) { sel.visitor = v; }, undo() { sel = E.legalMoves(S)[0].type === 'pass' ? { type: 'pass' } : null; },
    swap(i) { const p = S.players[S.turn], pay = payment(); if (pay[i] > 0 && pay[W] < p.tok[W]) sel.swap[i]++; else if (sel.swap[i]) sel.swap[i] = 0; else toast('Không đủ wasabi để đổi thêm.'); },
    confirm() { const st = status(); if (!st.m) return toast(st.why); if (over()) settle(st.m, over()); else play(st.m); return true; },
  };
  const ANY = {
    start: begin, resume, rules: () => openDialog(RULES_PAGE), menu, close: () => $('dlg').close(), again: begin, home: () => { $('dlg').close(); title(); }, opp: shop, guest: v => Tips.show(document.querySelector(`[data-guest="${v}"]`)),
    help: () => { Tips.help = !Tips.help; document.querySelector('[data-act=help]').setAttribute('aria-pressed', Tips.help); render(); },
    set: (k, v) => { if (k === 'count') setup.count = +v; else if (String(k).startsWith('level')) setup.levels[k[5]] = v; else setup[k] = v; title(); },
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b || !ANY[b.dataset.act.split(':')[0]]) { if (skip && !$('game').hidden && locked) { skip(); return; } }
    if (!b) return; const [k, ...a] = b.dataset.act.split(':'), args = a.map(x => /^\d+$/.test(x) ? +x : x);
    if (ANY[k]) return ANY[k](...args); if (locked || !PLAY[k]) return; if (PLAY[k](...args) !== true) render();
  });
  document.addEventListener('input', e => { const t = e.target; if (t.dataset.name) setup.names[t.dataset.name] = t.value; if (t.dataset.pref) { prefs[t.dataset.pref] = t.checked; usePrefs(); } });

  document.querySelector('link[rel=icon]').href = Art.ingredient(1); Scene.init($('scene'), $('shouts')); Fx.init($('fx')); Tips.init($('tip'), tipText); usePrefs(); title();
})();
