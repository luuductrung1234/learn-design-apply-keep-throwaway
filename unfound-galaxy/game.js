// Giao diện: bốc và giành lá, đánh bài, máy chơi, xưởng chế tạo và bảo tàng.
{
const phone = matchMedia('(max-width:619px)');
const $ = id => document.getElementById(id), KEYNAME = 'thienha', wait = ms => new Promise(r => setTimeout(r, ms));
const EC = ['#ff7d98', '#6cc4ff', '#ffe45c', '#5fe08c', '#c6d3e2']; // màu huy hiệu của năm hệ
const svg = d => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${d}</svg>`, sv = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const EI = [svg('<path d="M12 1q8 8 7 14a7 7 0 0 1-14 0q0-4 3-6 0 3 2 4 1-6 2-12z"/>'), sv('<path d="M12 2v20M3.500 7l17 10M20.500 7l-17 10"/>'), svg('<path d="M14 1L4 14h6l-2 9L20 9h-7z"/>'), svg('<path d="M21 3Q3 2 4 15q0 3 2 5Q9 12 15 9q-5 4-7 12 13 2 13-18z"/>'), sv('<path d="M12 12q2-3-1-3-4 1-3 5 2 5 7 3 6-3 4-9Q15 2 9 4 3 7 4 14"/>')];
const KI = { rush: sv('<path d="M4 5l7 7-7 7M12 5l7 7-7 7"/>'), guard: svg('<path d="M12 1l9 4v7q-1 8-9 11-8-3-9-11V5z"/>'), drain: svg('<path d="M12 1q8 10 8 15a8 7 0 0 1-16 0Q4 11 12 1z"/>'), shield: sv('<circle cx="12" cy="12" r="9"/><path d="M8 9q1-2 3-2"/>'), twin: svg('<path d="M4 22V5l3-4 3 4v17zM14 22V5l3-4 3 4v17z"/>'), acid: svg('<path d="M9 2h6v6l5 11q1 3-2 3H6q-3 0-2-3L9 8z"/>') };
const POWER = svg('<path d="M14 1L4 14h6l-2 9L20 9h-7z"/>');

/* ---------- Trạng thái và chống trùng ---------- */
let mode = 'ai', level = 1, stat = { w: 0, l: 0 }, museum = [], made = 0, music = true, g, sel = null, info = null, fusing = false, busy = false, gen = 0, log = [], peek = false, freshOffer = false;
let seen = new Set(), dirty = false;
try { const s = JSON.parse(localStorage.getItem(KEYNAME) || '{}'); if (s.stat) stat = s.stat; if (LEVELS[s.level]) level = s.level; if (s.mode === 'two') mode = 'two'; if (Array.isArray(s.museum)) museum = s.museum; made = s.made || 0; if (s.music === false) music = false; seen = new Set((localStorage.getItem(KEYNAME + '-seen') || '').split(' ').filter(Boolean)); } catch {}
function stamp(c) { const t = signature(c); let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < t.length; i++) { a = Math.imul(a ^ t.charCodeAt(i), 2654435761); b = Math.imul(b ^ t.charCodeAt(i), 1597334677); } return ((a >>> 0) * 2097152 + (b >>> 11)).toString(36); }
let dry = 0; // số lá liên tiếp chưa gặp Đột biến
function forge() { // tạo một lá ngay bây giờ. Nếu trùng chỉ số và hiệu ứng với lá từng thấy trên máy này thì tạo lại.
  let c, k, tries = 0; do { c = makeCard(newCode(), dry >= 14 ? 'mutant' : undefined); k = stamp(c); } while (seen.has(k) && ++tries < 200);
  if (c.rarity === 'mutant') { if (dry >= 14) c.code += '*'; dry = 0; } else dry++;
  c.no = made + 1; c.day = new Date().toLocaleDateString('vi'); seen.add(k); made++; dirty = true; if (seen.size > 20000) seen.delete(seen.values().next().value); return c;
}
function save() { // hàm make và hàng đợi diễn log thì không lưu
  try { const rest = { ...g, make: undefined, log: undefined }; localStorage.setItem(KEYNAME, JSON.stringify({ mode, level, stat, museum, made, music, game: rest, lines: log })); if (dirty) { localStorage.setItem(KEYNAME + '-seen', [...seen].join(' ')); dirty = false; } } catch {}
}
const who = p => mode === 'two' ? ['Bên Lục', 'Bên Lam'][p] : ['Bạn', 'Máy'][p], human = p => mode === 'two' || p === 0;

/* ---------- Vẽ lá ---------- */
const gains = R => R.fx ? fxText(R.fx) : [R.key && KEY[R.key][0], R.atk && `+${R.atk} công`, R.def && `+${R.def} thủ`].filter(Boolean).join(', ') + '.';
const tip = (t, b = '') => `data-tip="${(b ? `<b>${t}</b>${b}` : t).replace(/"/g, '&quot;')}"`; // chú thích hiện khi đưa chuột vào
const elIcon = e => `<span class="el" style="background:${EC[e]}" ${tip(`Hệ ${EL[e].name}`, 'Cùng hệ trên bàn thì cộng hưởng +1/+1. Ghép với hệ khác thì tạo phản ứng.')}>${EI[e]}</span>`;
const keyIcon = k => `<span class="k" ${tip(KEY[k][0], KEY[k][1].charAt(0).toUpperCase() + KEY[k][1].slice(1) + '.')}>${KI[k]}</span>`;
const pics = new WeakMap(), pic = (c, reveal) => { // tranh được vẽ một lần rồi nhớ lại
  if (!pics.has(c)) pics.set(c, `<img class="art" alt="" src="${pixelArt(c.look)}">`); return pics.get(c) + (reveal ? `<img class="art plan" alt="" src="${pixelArt(c.look, 'plan')}">` : ''); };
const shine = c => { const k = finishOf(c); return `<img class="art pulse" alt="" src="${pixelArt(c.look, 'pulse')}">${k ? `<img class="art twinkle" alt="" src="${sparkle(c.code, 8 + k * 5)}"><span class="foil f${k}"></span>` : ''}`; };
const NI = { cost: POWER, atk: svg('<path d="M21 2l-1 6-9 9-4-4 9-9zM5 13l6 6-2 1-2-2-4 4-2-2 4-4-2-2z"/>'), def: svg('<path d="M12 1l9 4v7q-1 8-9 11-8-3-9-11V5z"/>') }; // sấm sét là giá, kiếm là công, khiên là thủ
const TIPS = { cost: ['Giá', v => `Tốn ${v} năng lượng để xuất kích.`], atk: ['Công', v => `Gây ${v} sát thương mỗi khi bắn.`], def: ['Thủ', v => `Còn chịu được ${v} sát thương. Về 0 là nổ tung.`] };
const num = (k, v, cls = '', base) => `<span class="n ${k} ${cls}" ${tip(`${TIPS[k][0]}: ${v}`, TIPS[k][1](v) + (base !== undefined && base !== v ? ` Chỉ số gốc là ${base}.` : ''))}>${NI[k]}<i>${v}</i></span>`, STARS = { common: 1, rare: 2, epic: 3, mutant: 4 };
const trend = (v, base) => v > base ? 'up' : v < base ? 'dn' : '';
function mini(c, u, cls = '', extra = '') {
  const keys = u ? u.keys : c.keys;
  return `<button class="mini ${c.rarity} ${cls}" ${extra} aria-label="${c.name}, giá ${c.cost}, công ${u ? u.atk : c.atk}, thủ ${u ? u.def : c.def}">${pic(c)}${finishOf(c) ? `<span class="foil f${finishOf(c)}"></span>` : ''}${u ? '' : num('cost', c.cost)}<span class="els">${c.els.map(elIcon).join('')}</span><span class="ks">${keys.map(keyIcon).join('')}</span>${num('atk', u ? u.atk : c.atk, u ? trend(u.atk, c.atk) : '', c.atk)}${num('def', u ? u.def : c.def, u ? (u.def < u.max ? 'dn' : trend(u.def, c.def)) : '', c.def)}</button>`;
}
const was = (v, base) => v === base ? v : `${v} (gốc ${base})`;
// Thân chữ của lá: hàng nhãn, số liệu bằng lời, từ khóa và hiệu ứng.
function tagLine(c) {
  const fin = finishOf(c), edition = fin ? `<b class="fin" ${tip(`Ấn bản ${FINISH[fin][0]}`, 'Vẻ lấp lánh để sưu tầm, không làm lá mạnh hơn.')}>Ấn bản ${FINISH[fin][0]}</b>` : '';
  return `<span class="tag"><span class="stars" ${tip(`Độ hiếm: ${RARITY[c.rarity]}`, 'Từ 1 đến 4 sao: Thường, Hiếm, Sử thi, Đột biến.')}>${'★'.repeat(STARS[c.rarity])}</span> ${c.react ? `Phản ứng ${c.react}` : RARITY[c.rarity]}, hệ ${c.els.map(e => EL[e].name).join(' và ')}${edition}</span>`;
}
function wordLine(c, u) { return `<p class="words">Tốn ${c.cost} năng lượng, ${was(u ? u.atk : c.atk, c.atk)} công, ${was(u ? u.def : c.def, c.def)} thủ.</p>`; }
function keyLine(keys) { return keys.length ? `<p class="kw">${keys.map(k => `<span class="kt" ${tip(KEY[k][0], KEY[k][1].charAt(0).toUpperCase() + KEY[k][1].slice(1) + '.')}>${KEY[k][0]}</span>`).join(', ')}</p>` : ''; }
function fxLines(c, u, ready) { return u && u.mute ? '<p>Đã bị tắt tiếng.</p>' : c.fx.map(f => `<p>${fxText(f)}${ready ? ready(f) : ''}</p>`).join(''); }
function statNums(c, u) {
  if (!u) return num('atk', c.atk, '', c.atk) + num('def', c.def, '', c.def);
  return num('atk', u.atk, trend(u.atk, c.atk), c.atk) + num('def', u.def, u.def < u.max ? 'dn' : trend(u.def, c.def), c.def);
}
function big(c, o = {}) {
  const u = o.unit, tag = o.tag || 'div';
  const picture = `<span class="pic">${pic(c, o.cls === 'new')}${shine(c)}${num('cost', c.cost)}<span class="els">${c.els.map(elIcon).join('')}</span>${statNums(c, u)}</span>`;
  const hints = (o.hints || []).map(h => `<span class="sy" ${tip(h[0], h[1])}>${h[0]}</span>`).join('');
  const text = `<h3>${c.name}</h3>${tagLine(c)}${o.words ? wordLine(c, u) : ''}${hints}${c.need ? `<p class="need">${NEED[c.need][0]}.</p>` : ''}${keyLine(u ? u.keys : c.keys)}${fxLines(c, u, o.ready)}${o.more || ''}`;
  return `<${tag} class="card ${c.rarity} ${o.cls || ''}" ${o.attr || ''}>${picture}<div class="txt">${text}</div></${tag}>`;
}
function hintsFor(c, p) { // lá này kết hợp được với gì của bên p
  const out = []; if (g.field[p].some(u => u.card.els.some(e => c.els.includes(e)))) out.push(['Cộng hưởng +1/+1', 'Bạn đã có quân cùng hệ trên bàn. Ra quân này sẽ được +1 công và +1 thủ.']);
  const r = [...new Set(g.hand[p].map(h => reaction(h, c)))].slice(0, 2); if (r.length) out.push([`Ghép: ${r.map(R => R.name).join(', ')}`, 'Ghép với lá trên tay bạn: ' + r.map(R => `${R.name}: ${gains(R)}`).join(' ')]); return out;
}

/* ---------- Vẽ bàn ---------- */
// Quân mình đang chọn để bắn, khi đến lượt mình.
function pickedUnit(my) { return my && sel && sel.k === 'unit' ? g.field[g.turn].find(u => u.id === sel.id) : null; }
const myTurn = () => g.phase === 'main' && g.over === null && human(g.turn) && !busy;
const pad = (l, n) => l.concat(Array(Math.max(0, n - l.length)).fill('<div class="slot"></div>')).join('');
function renderShip(q, aims) {
  const on = (g.phase === 'pick' ? g.picker : g.turn) === q && g.over === null;
  $('ship' + q).className = `ship${on ? ' on' : ''}${q !== g.turn && aims.includes('ship') ? ' aim' : ''}`;
  $('ship' + q).innerHTML = `<b>${who(q)}</b><span class="hp" ${tip(`Máu tàu mẹ: ${Math.max(0, g.hp[q])}/${HP}`, 'Về 0 là thua trận.')}><i style="width:${Math.max(0, g.hp[q] / HP * 100)}%"></i><span>${Math.max(0, g.hp[q])}</span></span><span class="pw" ${tip(`Năng lượng: ${g.power[q]}`, 'Dùng để xuất kích. Đầy lại ở đầu lượt và tăng dần mỗi lượt.')}>${POWER}<i>${g.power[q]}</i></span>`;
}
function mixLabel(q, c) { // đang ghép: nhãn phản ứng trên lá thứ hai
  if (!fusing || !sel) return '';
  const R = reaction(g.hand[q][sel.i], c);
  return `<span class="mix" ${tip(R.name, gains(R))}>${R.name}</span>`;
}
function handCard(q, c, i, act) {
  const on = act && sel && sel.k === 'hand' && sel.i === i, mix = act && sel && sel.i !== i ? mixLabel(q, c) : '';
  return mini(c, null, `${on ? 'sel' : ''} ${act && !mix && canPlay(g, q, c) ? 'can' : ''}`, `data-hand="${q},${i}"`).replace('</button>', mix + '</button>');
}
function unitCard(q, u, { act, picked, aims }) {
  const cls = [picked === u && 'sel', aims.includes(u.id) && 'aim', act && targets(g, u).length && 'can', u.ice && 'ice', u.keys.includes('shield') && 'bub', q === g.turn && g.phase === 'main' && u.hits < 1 && 'tired'];
  return mini(u.card, u, cls.filter(Boolean).join(' '), `data-unit="${u.id}"`);
}
function renderSide(q, view) {
  const act = view.my && q === g.turn;
  renderShip(q, view.aims);
  $('hand' + q).innerHTML = pad(g.hand[q].map((c, i) => handCard(q, c, i, act)), HAND);
  $('field' + q).innerHTML = pad(g.field[q].map(u => unitCard(q, u, { ...view, act })), FIELD);
}
function renderEnd() {
  $('end').hidden = g.over === null; if (g.over === null) return;
  const won = mode === 'two' ? `${who(g.over)} thắng!` : g.over === 0 ? 'Bạn thắng!' : 'Máy thắng';
  const lost = mode === 'two' ? who(1 - g.over) : g.over === 0 ? 'máy' : 'bạn';
  $('endT').textContent = won; $('endP').textContent = `Tàu mẹ của ${lost} đã nổ sau ${Math.max(...g.turns)} lượt.`;
}
function statusText(picked, aims) { // dòng nhắc việc cần làm lúc này
  const p = g.turn;
  if (g.over !== null) return 'Trận đấu đã kết thúc.';
  if (g.phase === 'pick') return `${who(g.picker)} đang chọn lá.`;
  if (!human(p)) return 'Máy đang tính toán.';
  if (fusing) return 'Chạm lá thứ hai để ghép.';
  if (picked) return aims.length ? 'Chọn mục tiêu để bắn.' : 'Quân này chưa bắn được.';
  return `Lượt của ${mode === 'two' ? who(p) : 'bạn'}: ${g.power[p]} năng lượng.`;
}
function render() {
  const my = myTurn(), picked = pickedUnit(my), aims = picked ? targets(g, picked) : [];
  for (const q of [0, 1]) renderSide(q, { my, picked, aims });
  renderOffer(); renderInfo(); $('done').disabled = !my; $('done').hidden = g.over !== null;
  $('log').innerHTML = log.slice(-4).map(l => `<li class="p${l.p}">${l.t}</li>`).join('');
  $('m-ai').setAttribute('aria-pressed', mode === 'ai'); $('m-two').setAttribute('aria-pressed', mode === 'two'); $('lv').hidden = mode !== 'ai'; LEVELS.forEach((_, k) => $('lv' + k).setAttribute('aria-pressed', k === level));
  $('stat').textContent = mode === 'ai' && stat.w + stat.l ? `Bạn thắng ${stat.w}, máy thắng ${stat.l}.` : ''; $('labN').textContent = `Thiết bị này đã chế tạo ${made.toLocaleString('vi')} lá.`;
  renderEnd();
  $('say').textContent = statusText(picked, aims);
  save();
}
function renderOffer() {
  const box = $('offer'), p = g.picker; box.hidden = g.phase !== 'pick' || g.over !== null; if (box.hidden) return;
  box.className = peek ? 'peek' : '';
  box.innerHTML = `<div class="top"><span>${human(p) ? (g.offer.length > 2 ? `${who(p)} lấy 2 trong 3 lá. Chọn lá thứ nhất.` : `${who(p)} chọn thêm 1 lá. Lá còn lại bị hủy.`) : `Máy đang lấy 2 trong 3 lá.`}${g.hand[p].length >= HAND ? ' Tay đã đầy: lá được chọn sẽ bị hủy.' : g.offer.length > 2 && g.hand[p].length === HAND - 1 ? ' Tay chỉ còn 1 chỗ: lá thứ hai sẽ bị hủy.' : ''}</span><button class="btn" id="peek">${peek ? 'Xem lá' : 'Xem bàn'}</button></div><div class="three">${g.offer.map((c, i) => big(c, { tag: 'button', attr: `data-offer="${i}" style="--d:${i * .22}s"`, cls: freshOffer ? 'new' : '', hints: hintsFor(c, p) })).join('')}</div>`; freshOffer = false;
}
const FIRST_PICK = 'Hãy chọn một lá trên tay trước.';
const actBtn = (id, label, on, hover, main) => `<span ${tip(...hover)}><button class="btn ${main ? 'main' : ''}" id="${id}" ${on ? '' : 'disabled'}>${label}</button></span>`;
function shipButton(p, u) {
  const aim = targets(g, u).includes('ship');
  const text = aim ? `Gây ${u.atk} sát thương thẳng vào tàu mẹ địch.` : tauntOf(g, 1 - p).length && u.hits > 0 ? 'Phải bắn hạ quân Hộ vệ trước.' : 'Quân này chưa bắn được trong lượt này.';
  return actBtn('a-ship', 'Bắn tàu mẹ', aim, ['Bắn tàu mẹ', text], true);
}
function playButton(p, c, ok) {
  const text = !c ? FIRST_PICK : ok ? `Đưa quân ra bàn, tốn ${c.cost} năng lượng.` : 'Chưa được: ' + whyNot(p, c);
  return actBtn('a-play', c ? `Xuất kích (${c.cost})` : 'Xuất kích', ok, ['Xuất kích', text], true);
}
function fuseButton(p, c) {
  const few = g.hand[p].length < 2;
  const text = !c ? FIRST_PICK : g.fused ? 'Mỗi lượt chỉ được ghép một lần.' : few ? 'Cần có ít nhất hai lá trên tay.' : 'Gộp hai lá trên tay thành một lá mạnh hơn, thêm phản ứng của hai hệ.';
  return actBtn('a-fuse', fusing ? 'Thôi ghép' : 'Ghép', c && !g.fused && !few, ['Ghép', text]);
}
function burnButton(c) {
  const text = !c ? FIRST_PICK : g.burned ? 'Mỗi lượt chỉ được đốt một lá.' : 'Bỏ lá này để nhận 1 năng lượng.';
  return actBtn('a-burn', 'Đốt +1', c && !g.burned, ['Đốt', text]);
}
function renderActs() { // các nút hành động, luôn nằm cạnh bàn và không đổi chỗ
  const p = g.turn, my = myTurn(), c = my && sel && sel.k === 'hand' ? g.hand[p][sel.i] : null, u = pickedUnit(my), ok = c && canPlay(g, p, c);
  const first = u ? shipButton(p, u) : playButton(p, c, ok);
  const rest = u && phone.matches ? actBtn('a-read', 'Xem lá', true, ['Xem lá', 'Đọc chi tiết quân đang chọn.']) : fuseButton(p, c) + burnButton(c);
  $('acts').innerHTML = first + rest + (c && !ok ? `<p class="why">Chưa xuất kích được: ${whyNot(p, c)}</p>` : '');
  $('dock').classList.toggle('idle', !my);
}
function renderInfo() {
  renderActs(); const box = $('info'), p = g.turn; let c = null, u = null;
  if (sel && sel.k === 'hand') c = g.hand[p][sel.i];
  else if (sel && sel.k === 'unit') { u = [...g.field[0], ...g.field[1]].find(v => v.id === sel.id); c = u && u.card; } else if (sel && sel.k === 'look') c = g.hand[sel.q][sel.i];
  if (!c && $('sheet').open) $('sheet').close();
  if (!c) { box.innerHTML = '<p>Chạm một lá bất kỳ để đọc. Lá có quầng xanh lá là lá dùng được ngay.</p>'; info = null; return; } info = c;
  const own = u ? u.p : sel.k === 'look' ? sel.q : p;
  box.innerHTML = big(c, { unit: u, words: true, ready: f => f.c && g.over === null ? (conditionMet(f, own, c, u) ? '<span class="ok">Đang đủ điều kiện</span>' : '<span class="no">Chưa đủ điều kiện</span>') : '' }) + (c.token ? '' : `<div class="bar"><button class="btn" id="a-view">Ngắm lá</button><button class="btn" id="a-keep">${museum.some(m => m.code === c.code) ? 'Đã có trong bảo tàng' : 'Cất vào bảo tàng'}</button></div>`);
}
function whyNot(p, c) {
  if (g.power[p] < c.cost) return `thiếu ${c.cost - g.power[p]} năng lượng.`; if (g.field[p].length >= FIELD && !VICTIM[c.need]) return `bàn đã đủ ${FIELD} quân.`;
  return { behind: 'tàu mẹ của bạn chưa yếu hơn địch.', fewer: 'địch chưa có nhiều quân hơn bạn.', two: 'bạn cần có từ 2 quân trên bàn.', late: 'phải đợi đến lượt 5 của bạn.', first: 'lá này phải là lá đầu tiên trong lượt.', blood: 'tàu mẹ không đủ máu để trả.', blood4: 'tàu mẹ không đủ máu để trả.', blood7: 'tàu mẹ không đủ máu để trả.', offer: 'bạn chưa có quân nào để hy sinh.', top: 'bạn chưa có quân nào để hy sinh.', toss: 'bạn cần thêm một lá khác trên tay.', all: 'bạn cần thêm một lá khác trên tay.' }[c.need] || '';
}
function conditionMet(f, p, c, u) { // với lá còn trên tay thì xét như thể vừa được đưa ra bàn
  if (u) return holds(g, f.c, p, u, f.e); const h = copy(g); h.hand[p] = h.hand[p].slice(1); h.power[p] -= c.cost; h.played = p === g.turn ? g.played + 1 : 1; const v = { id: -1, p, card: c, atk: c.atk, def: c.def, max: c.def, keys: [], hits: 0 }; h.field[p].push(v); return holds(h, f.c, p, v, f.e);
}
function shelf() {
  $('musN').textContent = museum.length ? `Bạn đang giữ ${museum.length} lá. Ngoài đây ra, chúng không còn ở đâu khác.` : 'Chưa có lá nào. Trong trận đấu, chạm một lá rồi bấm "Cất vào bảo tàng".';
  $('museum').innerHTML = museum.map((c, i) => big(c, { more: `<button data-view="${i}">Ngắm lá</button><button data-drop="${i}">Bỏ lá này</button>` })).join('');
}

/* ---------- Diễn hành động: từng hiệu ứng một, theo đúng thứ tự xảy ra ---------- */
const nodeOf = id => id ? document.querySelector(`#arena [data-unit="${id}"]`) : null, replay = (el, cls, ms) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); };
const spot = el => { const a = $('arena').getBoundingClientRect(), b = el.getBoundingClientRect(); return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, w: b.width, h: b.height, W: a.width }; };
function pop(el, t, bad) { // dòng chữ nổi giữa lá
  if (!el) return; const s = spot(el), e = document.createElement('div'); e.className = `pop${bad ? ' bad' : ''}`; e.textContent = t; const key = el.dataset.unit || el.id, near = [...document.querySelectorAll('.pop')].filter(x => x.dataset.on === key).length; e.dataset.on = key;
  e.style.left = Math.max(60, Math.min(s.W - 60, s.x)) + 'px'; e.style.top = s.y + near * 30 + 'px'; $('arena').append(e); setTimeout(() => e.remove(), 1200);
}
function setNumber(el, k, v, base, worn) { // đổi số công hoặc thủ: số nảy lên, đổi màu, kèm mũi tên và mức chênh lệch
  const n = el.querySelector('.n.' + k), i = n && n.querySelector('i'); if (!n) return false; const d = v - +i.textContent; if (!d) return false;
  i.textContent = v; n.classList.remove('up', 'dn'); const t = worn ? 'dn' : trend(v, base); if (t) n.classList.add(t); replay(n, d > 0 ? 'rise' : 'fall', 900);
  const s = spot(n), e = document.createElement('div'); e.className = `delta ${d > 0 ? 'good' : 'bad'}`; e.textContent = `${d > 0 ? '▲+' : '▼−'}${Math.abs(d)}`; e.style.left = s.x + 'px'; e.style.top = s.y - s.h * .7 + 'px'; $('arena').append(e); setTimeout(() => e.remove(), 1300); return true;
}
function fly(from, to, bad) { // tia năng lượng bay từ lá phát hiệu ứng tới mục tiêu
  const a = spot(from), b = spot(to); for (let i = 0; i < 4; i++) { const e = document.createElement('div'); e.className = `orb${bad ? ' bad' : ''}`; $('arena').append(e); const x = (a.x + b.x) / 2 + (a.y === b.y ? 0 : 26), y = Math.min(a.y, b.y) + Math.abs(a.y - b.y) / 2 - (Math.abs(a.y - b.y) < 20 ? 60 : 0);
    e.animate([{ left: a.x + 'px', top: a.y + 'px', opacity: 0 }, { left: x + 'px', top: y + 'px', opacity: 1, offset: .5 }, { left: b.x + 'px', top: b.y + 'px', opacity: 1 }], { duration: 340, delay: i * 45, easing: 'ease-in', fill: 'both' }).onfinish = () => e.remove(); }
}
function announce(el, e) { // bảng nhỏ nói rõ hiệu ứng nào vừa chạy, gắn cạnh lá phát ra nó
  const box = document.createElement('div'), up = el.dataset.unit ? !!el.closest('#field1') : el.id === 'ship1' ? false : true; box.className = `callout${e.mutant ? ' big' : ''}`; box.style.setProperty('--c', EC[e.el]); const cut = e.text.indexOf(':'); box.innerHTML = `<span class="el" style="background:${EC[e.el]}">${EI[e.el]}</span><span><b>${e.text.slice(0, cut)}</b>${e.text.slice(cut + 2).replace(/^./, x => x.toUpperCase())}</span>`; $('arena').append(box);
  const s = spot(el), w = box.offsetWidth, h = box.offsetHeight, above = s.y - s.h / 2 - h - 10, below = s.y + s.h / 2 + 10, H = $('arena').clientHeight; // đặt về phía nhà mình để không che mục tiêu
  box.style.left = Math.max(4, Math.min(s.W - w - 4, s.x - w / 2)) + 'px'; box.style.top = ((up && above > 0) || below + h > H ? above : below) + 'px'; return box;
}
const STATUS_CLASS = { 'Đóng băng': 'ice', 'Khiên': 'bub', 'Dịch chuyển': 'warp' };
function applyPop(el, e) { // một quân đổi chỉ số hoặc trạng thái
  const u = [...g.field[0], ...g.field[1]].find(v => v.id === e.id), c = u ? u.card : null, a0 = c ? c.atk : e.atk, d0 = c ? c.def : e.max;
  const x = setNumber(el, 'atk', e.atk, a0), y = setNumber(el, 'def', e.def, d0, e.def < e.max);
  if (!(x || y) || !/^[+−]/.test(e.t)) pop(el, e.t, e.bad);
  if (e.bad) replay(el, 'struck', 420);
  if (Object.hasOwn(STATUS_CLASS, e.t)) el.classList.add(STATUS_CLASS[e.t]);
  if (e.t.startsWith('Khiên chặn')) el.classList.remove('bub');
}
const SHOW = { // mỗi loại sự kiện diễn một kiểu
  pop(e) { const el = nodeOf(e.id); if (el) applyPop(el, e); },
  boom(e) { nodeOf(e.id)?.classList.add('boom'); },
  land(e) { const box = $('field' + e.p), hole = box.querySelector('.slot') || box.querySelector('.boom,.warp'); if (hole && !nodeOf(e.id)) { const t = document.createElement('template'); t.innerHTML = mini(e.u.card, e.u, `spawn ${e.u.keys.includes('shield') ? 'bub' : ''}`, `data-unit="${e.u.id}"`); hole.replaceWith(t.content.firstChild); } },
  ship(e) { const s = $('ship' + e.p), v = Math.max(0, e.hp); if (e.n) pop(s, e.n > 0 ? `+${e.n} máu` : `−${-e.n} máu`, e.n < 0); s.querySelector('.hp i').style.width = v / HP * 100 + '%'; s.querySelector('.hp span').textContent = v; replay(s, e.n < 0 ? 'struck' : 'healed', 500); if (e.n <= -5) replay($('arena'), 'shake', 420); },
  power(e) { const s = $('ship' + e.p), i = s.querySelector('.pw i'); i.textContent = +i.textContent + e.n; replay(s.querySelector('.pw'), e.n > 0 ? 'rise' : 'fall', 900); if (e.n > 0) pop(s, `+${e.n} năng lượng`); },
  made(e) { pop($('ship' + e.p), '+1 lá'); },
  say(e, p) { if (!e.big) { log.push({ p, t: e.t + '.' }); pop($('ship' + p), e.t); } },
};
function apply(e, p) { SHOW[e.k]?.(e, p); } // áp một sự kiện lên màn hình
// Nơi tia năng lượng của một sự kiện bay tới.
function targetOf(e) { return e.k === 'pop' ? nodeOf(e.id) : ['ship', 'power', 'made'].includes(e.k) ? $('ship' + e.p) : null; }
function flyAll(from, rest) {
  let far = false;
  for (const e of rest) { const to = targetOf(e); if (to && to !== from) { fly(from, to, e.bad || (e.k === 'ship' && e.n < 0)); far = true; } }
  return far;
}
const pauseAfter = rest => rest.some(e => ['pop', 'ship', 'made', 'boom'].includes(e.k) || (e.k === 'power' && e.n > 0)) ? 900 : rest.some(e => e.k === 'land') ? 420 : 60;
function cast(head, source) { // làm sáng lá phát hiệu ứng và ghi vào nhật ký
  const from = nodeOf(head.id) || source || $('ship' + head.p);
  from.style.setProperty('--c', EC[head.el]); from.classList.add('cast');
  const box = announce(from, head); log.push({ p: head.p, t: `${head.name}: ${head.text}` });
  return { from, box };
}
async function toastBig(huge, pace) {
  $('toast').textContent = `Đột biến: ${huge.t}!`; $('toast').hidden = false; replay($('arena'), 'shake', 420); await wait(1300 * pace); $('toast').hidden = true;
}
async function playPart(part, { p, source, alive, pace }) { // trả về false nếu ván đã bị bỏ
  const head = part[0].k === 'fx' ? part[0] : null, rest = head ? part.slice(1) : part;
  const { from, box } = head ? cast(head, source) : { from: null, box: null };
  if (head) { await wait((rest.length ? 620 : 900) * pace); if (!alive()) return false; }
  const huge = rest.find(e => e.k === 'say' && e.big); if (huge) { box?.remove(); await toastBig(huge, pace); if (!alive()) return false; }
  if (from && flyAll(from, rest)) { await wait(400); if (!alive()) return false; }
  for (const e of rest) apply(e, p);
  await wait(pauseAfter(rest) * pace); from?.classList.remove('cast'); box?.remove(); return alive();
}
async function playEvents(ev, p, source, alive) {
  const parts = [[]]; for (const e of ev) e.k === 'fx' ? parts.push([e]) : parts[parts.length - 1].push(e); const pace = parts.length > 7 ? .55 : parts.length > 4 ? .75 : 1;
  for (const part of parts) if (part.length && !await playPart(part, { p, source, alive, pace })) return;
}
const ACTIONS = { deploy, burn, merge, strike, endTurn, pick };
function logAction(name, args, p) {
  if (name === 'deploy') log.push({ p, t: `Xuất kích ${g.hand[p][args[0]].name}.` });
  if (name === 'burn') log.push({ p, t: `Đốt ${g.hand[p][args[0]].name}.` });
  if (name === 'merge') log.push({ p, t: `Ghép thành phản ứng ${reaction(g.hand[p][args[0]], g.hand[p][args[1]]).name}.` });
}
async function lunge([from, to], p, alive) { // quân bắn lao về phía mục tiêu
  const a = nodeOf(from), b = to === 'ship' ? $('ship' + (1 - p)) : nodeOf(to), u = g.field[p].find(x => x.id === from);
  if (a && b) { const r = a.getBoundingClientRect(), q = b.getBoundingClientRect(); a.style.zIndex = 6; a.style.transform = `translate(${(q.left + q.width / 2 - r.left - r.width / 2) * .7}px,${(q.top + q.height / 2 - r.top - r.height / 2) * .7}px)`; await wait(210); a.style.transform = ''; if (!alive()) return false; }
  log.push({ p, t: `${u.card.name} bắn ${to === 'ship' ? 'tàu mẹ' : g.field[1 - p].find(x => x.id === to).card.name}.` });
  return true;
}
function settleTurn() { // sau khi diễn xong: gọn nhật ký, tính thắng thua
  log = log.slice(-12); busy = false;
  if (g.over !== null && !g.counted) { g.counted = true; if (mode === 'ai') stat[g.over === 0 ? 'w' : 'l']++; }
}
async function perform(name, ...args) { // chạy một hành động rồi diễn lại những gì đã xảy ra
  const id = gen, alive = () => id === gen; busy = true; $('done').disabled = true; for (const b of $('acts').querySelectorAll('button')) b.disabled = true; hideTip(); const p = g.turn, source = ['deploy', 'burn'].includes(name) ? document.querySelector(`[data-hand="${p},${args[0]}"]`) : null;
  if (name === 'strike' && !await lunge(args, p, alive)) return false;
  logAction(name, args, p);
  g.log = []; ACTIONS[name](g, ...args); const ev = g.log; g.log = null; sel = null; fusing = false; if (name === 'endTurn') freshOffer = true;
  if (name === 'pick' && ev.length) $('offer').hidden = true; source?.classList.add(name === 'burn' ? 'burnt' : 'gone');
  await playEvents(ev, p, source, alive); if (!alive()) return false;
  settleTurn();
  render(); if (name === 'merge') replay(document.querySelector(`[data-hand="${p},${args[0] - (args[1] < args[0])}"]`), 'spawn', 700); drive(); return true;
}

/* ---------- Chú thích khi đưa chuột vào, hoặc nhấn giữ trên điện thoại ---------- */
let tipTimer = 0; const bubble = $('tip');
function hideTip() { clearTimeout(tipTimer); try { bubble.hidePopover(); } catch {} bubble.style.display = ''; }
function tipFor(t) { // biểu tượng có chú thích riêng; còn lại thì đọc cả lá
  const own = t.closest('[data-tip]'); if (own) return [own, own.dataset.tip]; const m = t.closest('#arena .mini'); if (!m) return null; let c, u = null;
  if (m.dataset.unit) { u = [...g.field[0], ...g.field[1]].find(v => v.id === +m.dataset.unit); c = u && u.card; } else if (m.dataset.hand) { const [q, i] = m.dataset.hand.split(',').map(Number); c = g.hand[q][i]; } if (!c) return null;
  const state = u ? [u.ice && 'Đang bị đóng băng, chưa bắn được.', u.mute && 'Đã bị tắt tiếng, hiệu ứng không chạy.', !u.ice && u.p === g.turn && g.phase === 'main' && (u.hits < 1 ? 'Đã hết lượt bắn, đợi lượt sau.' : 'Sẵn sàng bắn.')].filter(Boolean) : [];
  return [m, `<b>${c.name}</b>${c.need && !u ? `${NEED[c.need][0]}. ` : ''}${c.fx.map(fxText).join(' ') || 'Không có hiệu ứng.'}${state.length ? `<em>${state.join(' ')}</em>` : ''}`];
}
function showTip(t) { const r = tipFor(t); if (!r) return hideTip(); bubble.innerHTML = r[1]; try { if (!bubble.matches(':popover-open')) bubble.showPopover(); } catch { bubble.style.display = 'block'; } const b = r[0].getBoundingClientRect(), w = bubble.offsetWidth, h = bubble.offsetHeight; bubble.style.left = Math.max(8, Math.min(innerWidth - w - 8, b.left + b.width / 2 - w / 2)) + 'px'; bubble.style.top = (b.top - h - 9 > 4 ? b.top - h - 9 : Math.min(innerHeight - h - 6, b.bottom + 9)) + 'px'; }
document.addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; clearTimeout(tipTimer); const t = e.target; if (!t.closest?.('[data-tip],#arena .mini')) return hideTip(); tipTimer = setTimeout(() => t.isConnected && !(busy && !t.closest('[data-tip]')) && showTip(t), t.closest('[data-tip]') ? 140 : 480); });
document.addEventListener('focusin', e => { if (e.target.matches?.(':focus-visible') && e.target.closest('[data-tip]')) showTip(e.target); }); document.addEventListener('focusout', hideTip); addEventListener('scroll', hideTip, true); addEventListener('keydown', e => e.key === 'Escape' && hideTip());
let held = false; document.addEventListener('pointerdown', e => { hideTip(); held = false; if (e.pointerType === 'touch') { const t = e.target; tipTimer = setTimeout(() => { held = true; showTip(t); }, 420); } }); document.addEventListener('pointerup', e => { if (e.pointerType === 'touch') { clearTimeout(tipTimer); if (held) setTimeout(hideTip, 1800); } }); document.addEventListener('pointercancel', () => clearTimeout(tipTimer));
document.addEventListener('click', e => { if (held) { held = false; e.preventDefault(); e.stopPropagation(); } }, true); document.addEventListener('contextmenu', e => { if (held) e.preventDefault(); });

async function drive() { // cho máy đi khi đến lượt máy
  if (g.over !== null || busy) return; const id = gen, p = g.phase === 'pick' ? g.picker : g.turn; if (human(p)) return; busy = true; render();
  if (g.phase === 'pick') { await wait(g.offer.length > 2 ? 2300 : 700); if (id !== gen) return; const i = draft(g, LEVELS[level]); peek = false; renderOffer(); document.querySelector(`[data-offer="${i}"]`)?.classList.add('taken'); log.push({ p, t: `Máy lấy ${g.offer[i].name}.` }); await wait(1000); if (id !== gen) return; return perform('pick', i); }
  await wait(650); if (id !== gen) return; const a = plan(g, LEVELS[level]); perform(...(a || ['endTurn']));
}
function start() { gen++; log = []; sel = null; fusing = busy = peek = false; $('toast').hidden = true; g = newGame(forge); g.log = null; freshOffer = true; render(); drive(); }

/* ---------- Thao tác ---------- */
$('lv').innerHTML = LEVELS.map((l, k) => `<button id="lv${k}" data-tip="${['Đôi khi đi bừa. Hợp cho trận đầu.', 'Chọn nước tốt trước mắt.', 'Tính cả chuỗi nước đi và đoán nước đáp trả của bạn.'][k]}">${l.name}</button>`).join('');
function clickOffer(i) {
  if (busy || !human(g.picker)) return;
  log.push({ p: g.picker, t: `${who(g.picker)} lấy ${g.offer[i].name}.` }); peek = false; perform('pick', i);
}
function clickUnit(id, my, aims) {
  const p = g.turn;
  if (aims.includes(id)) return perform('strike', sel.id, id);
  fusing = false; sel = sel && sel.id === id ? null : { k: 'unit', id }; busy ? renderInfo() : render();
  const v = my && sel && g.field[p].find(x => x.id === id);
  if (phone.matches && sel && !(v && targets(g, v).length)) openSheet(); // quân sẵn sàng bắn thì ngắm luôn, không mở hộp thoại
}
function clickHand([q, i], my) {
  if (my && q === g.turn) {
    if (fusing && sel.i !== i) return perform('merge', sel.i, i);
    fusing = false; sel = !phone.matches && sel && sel.k === 'hand' && sel.i === i ? null : { k: 'hand', i };
  } else sel = { k: 'look', q, i };
  busy ? renderInfo() : render(); if (phone.matches && sel) openSheet();
}
$('arena').onclick = e => {
  const b = e.target.closest('button,.ship'); if (!b) return;
  if (b.id === 'peek') { peek = !peek; return renderOffer(); } if (b.id === 'again') return start();
  if (b.dataset.offer !== undefined) return clickOffer(+b.dataset.offer);
  const my = myTurn(), u = pickedUnit(my), aims = u ? targets(g, u) : [];
  if (b.classList.contains('ship')) { if (b.id === 'ship' + (1 - g.turn) && aims.includes('ship')) perform('strike', u.id, 'ship'); return; }
  if (b.dataset.unit) return clickUnit(+b.dataset.unit, my, aims);
  if (b.dataset.hand) clickHand(b.dataset.hand.split(',').map(Number), my);
};
/* ---------- Điện thoại: chi tiết lá mở thành hộp thoại, kèm luôn các nút hành động ---------- */
function place() { // trên điện thoại, khung chi tiết nằm trong hộp thoại; trên màn hình rộng, nó nằm ở cột phải
  if (phone.matches) $('sheet').append($('info')); else { if ($('sheet').open) $('sheet').close(); document.querySelector('.side').prepend($('info')); }
}
function openSheet() { if ($('sheet').open) return; if (sel && sel.k === 'hand') $('sheet').append($('acts')); $('sheet').showModal(); $('info').scrollTop = 0; }
$('sheet').addEventListener('close', () => { if ($('acts').parentNode === $('sheet')) $('say').after($('acts')); });
$('sheet').onclick = e => { if (e.target === $('sheet')) $('sheet').close(); }; $('sheetX').onclick = () => $('sheet').close(); phone.addEventListener('change', () => { place(); render(); });

/* ---------- Ngắm lá: nghiêng theo con trỏ như thẻ sưu tầm thật ---------- */
function view(c) {
  $('stand').innerHTML = big(c); $('viewN').textContent = `${c.no ? `Lá số ${c.no.toLocaleString('vi')} của thiết bị này${c.day ? `, ra đời ngày ${c.day}` : ''}. ` : c.fused ? 'Lá ghép. ' : ''}Ấn bản ${FINISH[finishOf(c)][0]}. Mã ${c.code}`;
  lean3d(.5, .5); $('view').showModal();
}
function lean3d(x, y) { const s = $('stand').style; s.setProperty('--ry', `${(x - .5) * 26}deg`); s.setProperty('--rx', `${(.5 - y) * 22}deg`); s.setProperty('--mx', `${x * 100}%`); s.setProperty('--my', `${y * 100}%`); }
$('stand').onpointermove = e => { const b = $('stand').getBoundingClientRect(); lean3d(Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)), Math.max(0, Math.min(1, (e.clientY - b.top) / b.height))); }; $('stand').onpointerleave = () => lean3d(.5, .5);
$('view').onclick = e => { if (e.target === $('view')) $('view').close(); };
$('gallery').addEventListener('click', e => { const k = e.target.dataset.view; if (k !== undefined) view(shown[+k]); }); $('museum').addEventListener('click', e => { const k = e.target.dataset.view; if (k !== undefined) view(museum[+k]); });

/* ---------- Hướng dẫn đọc lá ---------- */
const SAMPLE = { code: 'MAUX-MAUX-MAUX', name: 'Hộ pháp Thành Đồng Trút Đạn', els: [1], rarity: 'epic', cost: 4, atk: 3, def: 5, keys: ['guard'], need: 'blood', fx: [{ t: 'play', c: null, a: 'dmg', x: 'es', n: 2 }], look: { plan: 'mech', hue: 208, hue2: 160, tone: .7, size: .95, head: 5, wing: 2, scene: 'spiral', parts: ['plate', 'cannon'], spiky: false, seed: 2026 } };
$('sample').innerHTML = big(SAMPLE);
$('legend').innerHTML = [
  [num('cost', 4), 'Giá', 'Số năng lượng phải trả để đưa lá ra bàn. Năng lượng của bạn nằm bên phải thanh máu.'],
  [num('atk', 3), 'Công', 'Sát thương gây ra mỗi khi quân này bắn.'],
  [num('def', 5), 'Thủ', 'Lượng máu của quân này. Về 0 là nổ tung. Số màu đỏ nghĩa là đang bị thương.'],
  [elIcon(1), 'Hệ', 'Dùng để cộng hưởng và ghép phản ứng. Có năm hệ, mỗi hệ một màu.'],
  [`<span class="ico">${KI.guard}</span>`, 'Từ khóa', 'Khả năng luôn có. Ví dụ Hộ vệ: địch phải bắn quân này trước.'],
  ['<span class="red">Chữ đỏ</span>', 'Cái giá phải trả', 'Việc phải làm thêm khi ra quân. Mọi lá từ giá 5 đều có, từ giá 7 thì rất đắt.'],
  ['<span class="blk">Chữ đen</span>', 'Hiệu ứng', 'Trước dấu hai chấm là lúc nào xảy ra, sau dấu hai chấm là điều xảy ra.'],
  ['<span class="stars">★★★</span>', 'Độ hiếm', 'Từ 1 đến 4 sao: Thường, Hiếm, Sử thi, Đột biến. Màu viền cũng đổi theo.']].map(([i, t, s]) => `<li><span class="sym">${i}</span><span><b>${t}</b>${s}</span></li>`).join('');
$('states').innerHTML = [['can', 'Quầng xanh lá', 'Dùng được ngay lúc này'], ['tired', 'Tối màu', 'Phải đợi lượt sau mới bắn được'], ['aim', 'Quầng đỏ', 'Có thể bắn mục tiêu này'], ['bub', 'Vòng tròn', 'Đang có Khiên, chặn đòn đầu tiên'], ['ice', 'Phủ băng', 'Bị đóng băng, mất một lượt bắn']].map(([k, t, s]) => `<li>${mini(SAMPLE, { atk: 3, def: 5, max: 5, keys: ['guard'] }, k).replace('<button', '<span').replace('</button>', '</span>')}<b>${t}</b><span>${s}.</span></li>`).join('');
const guide = () => { $('guide').showModal(); $('guide').scrollTop = 0; }; $('help').onclick = $('help2').onclick = guide;
$('guide').addEventListener('close', () => { try { localStorage.setItem(KEYNAME + '-guide', '1'); } catch {} });

/* ---------- Cài đặt ---------- */
$('open').onclick = () => { $('music').checked = music; $('set').showModal(); };
$('music').onchange = e => { music = e.target.checked; GameMusic.set(music); save(); };
GameMusic.set(music);

$('info').onclick = e => { const id = e.target.id; if (id === 'a-view') return info && view(info); if (id === 'a-keep') { if (info && !museum.some(m => m.code === info.code)) { museum.unshift(info); museum = museum.slice(0, 60); shelf(); save(); renderInfo(); } return; } };
$('acts').onclick = e => { const id = e.target.id; if (busy || !sel || !id.startsWith('a-')) return; if (id === 'a-read') return openSheet(); if ($('sheet').open) $('sheet').close(); if (id === 'a-play') perform('deploy', sel.i); if (id === 'a-burn') perform('burn', sel.i); if (id === 'a-ship') perform('strike', sel.id, 'ship'); if (id === 'a-fuse') { fusing = !fusing; render(); } };
$('done').onclick = () => { if (!busy && g.phase === 'main' && human(g.turn)) perform('endTurn'); };
$('new').onclick = start; $('mode').onclick = e => { const k = e.target.id?.slice(2); if ((k === 'ai' || k === 'two') && k !== mode) { mode = k; start(); } };
$('lv').onclick = e => { if (e.target.tagName === 'BUTTON') { level = +e.target.id.slice(2); if (!busy) render(); else save(); LEVELS.forEach((_, k) => $('lv' + k).setAttribute('aria-pressed', k === level)); } };
let shown = []; const show = list => { shown = list; $('gallery').innerHTML = list.map((c, i) => big(c, { cls: 'new', attr: `style="--d:${i * .15}s"`, more: `<button data-view="${i}">Ngắm lá</button><button data-keep="${i}">Cất vào bảo tàng</button>` })).join(''); $('labN').textContent = `Thiết bị này đã chế tạo ${made.toLocaleString('vi')} lá.`; save(); };
$('print').onclick = () => show(Array.from({ length: 6 }, forge));
$('load').onclick = () => { const v = $('code').value.trim().toUpperCase(); if (!/^[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}\*?$/.test(v)) { $('labN').textContent = 'Mã chưa đúng. Mã có 12 ký tự, chia ba nhóm. Lá ghép không dựng lại được từ mã.'; return; } const c = makeCard(v.replace('*', ''), v.endsWith('*') ? 'mutant' : undefined); c.code = v; show([c]); };
$('gallery').onclick = e => { const k = e.target.dataset.keep; if (k !== undefined) { const c = shown[+k]; if (!museum.some(m => m.code === c.code)) museum.unshift(c); museum = museum.slice(0, 60); e.target.textContent = 'Đã cất'; shelf(); save(); } };
$('museum').onclick = e => { const k = e.target.dataset.drop; if (k !== undefined) { museum.splice(+k, 1); shelf(); save(); } };
$('react').innerHTML = Object.entries(REACT).map(([k, R]) => `<li><span class="pair">${[...k].map(e => elIcon(+e)).join('')}</span><span><b>${R.name}</b>${gains(R)}</span></li>`).join('');
$('keys').innerHTML = Object.entries(KEY).map(([k, v]) => `<li><span class="ico">${KI[k]}</span><span><b>${v[0]}</b>${v[1].charAt(0).toUpperCase() + v[1].slice(1)}.</span></li>`).join('');

document.querySelector('header').style.backgroundImage = `url(${galaxy(300, 30, 1)})`; document.querySelector('main').style.backgroundImage = `url(${galaxy(260, 190, .62, 'nen')})`;

place();

/* ---------- Mở trang: chơi tiếp trận đang dở ---------- */
let old = null; try { const s = JSON.parse(localStorage.getItem(KEYNAME) || '{}'); if (s.game && s.game.over === null) { old = s.game; log = s.lines || []; } } catch {}
if (old) { g = old; g.make = forge; g.log = null; unitId = 1 + Math.max(0, ...g.field.flat().map(u => u.id)); render(); drive(); } else start();
shelf(); try { if (!localStorage.getItem(KEYNAME + '-guide')) guide(); } catch {}
$('fleet').innerHTML = [6, 7, 8].map(() => { let c; do c = makeCard(); while (c.cost < 4 || c.look.plan === 'lord'); return `<img alt="" src="${pixelArt(c.look, 'cut')}">`; }).join(''); // đội hình trên đầu trang cũng mới mỗi lần mở
}
