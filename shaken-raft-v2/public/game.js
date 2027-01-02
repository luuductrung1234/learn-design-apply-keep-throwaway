// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Giao diện: vẽ bàn cờ, diễn nước đi, chế độ chơi, cài đặt, mod và câu đố.
{
const $ = id => document.getElementById(id), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));
const NAMES = ['', 'Thuyền trưởng', 'Trâu', 'Vịt', 'Cua', 'Khỉ', 'Hải âu', 'Cá kiếm', 'Rùa'], SIDES = { pU: 'trên', pD: 'dưới', pL: 'trái', pR: 'phải' };
const KEY = 'chiecbe';
let NAME = NAMES; // tên quân theo giao diện đang chọn, xem restyle()

/* ---------- Hình vẽ (quân cờ nằm trong themes.js) ---------- */
const art = (p, t = theme) => drawPiece(p, t);
const BLOCK = ['',
  `<svg viewBox="0 0 64 64"><ellipse cx="33" cy="52" rx="27" ry="8" fill="#0004"/><path d="M7 52q-1-14 9-20 1-16 15-23 13 4 16 19 11 6 10 24-24 8-50 0z" fill="var(--rock)"/><path d="M31 9q13 4 16 19 11 6 10 24-11 4-23 4 8-25-3-47z" fill="var(--rock2)"/><path d="M16 32q6-2 10 4M22 22q5-2 7-6" stroke="var(--rock-hi)" stroke-width="2.500" fill="none" stroke-linecap="round"/></svg>`,
  `<svg viewBox="0 0 64 64"><path d="M7 14l9-6 8 3 9-5 10 4 10-1 4 11 1 11-3 10 2 10-11 6-10-2-9 4-11-4-10 1-2-12 3-11-3-10z" fill="var(--hole-rim)"/><path d="M11 17l9-5 7 3 8-4 9 4 8-1 3 9v10l-3 9 1 7-9 4-9-2-8 3-9-3-8 1-1-10 3-9-3-9z" fill="var(--hole)"/><path d="M17 27q5-4 9 0t9 0 9 0M20 39q5-4 9 0t9 0 7-1" stroke="#a5e3dd" stroke-width="2.500" fill="none" stroke-linecap="round"/></svg>`];

/* ---------- Trạng thái ---------- */
let mode = 'ai', level = 2, stat = { w: 0, l: 0, d: 0 }, solved = { day: 0, streak: 0 }, set = { shuffle: true, superstorm: true, breaks: true, battle: false };
let mod = { reach: 3, start: 5, crab: false, map: '0'.repeat(14) }; // bản đang chỉnh
let live = { ...mod };                                                // bản đang chơi
let g, hist = [], last = null, log = [], puz = null, seen = false;
let theme = 'default', music = true;
let side = 1;                                                         // màu quân bạn cầm khi đấu máy
let sel = null, busy = false, gen = 0, men = [], tip = null;

const today = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const streak = () => solved.day >= today() - 1 ? solved.streak : 0;
const goodMod = m => m && [2, 3, 4].includes(m.reach) && [4, 5, 6].includes(m.start) && /^[012]{14}$/.test(m.map);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ v: 2, stat, level, mode, side, theme, music, solved, set, mod, live, game: { g, hist, last, log, puz } })); } catch {} };
const rules = () => set.battle ? BATTLE : { ...live, ...set }; // Đại Chiến có luật cố định
const me = () => mode === 'ai' ? side : 1; // câu đố luôn cầm quân đỏ
const who = p => mode === 'two' ? (p > 0 ? 'Đỏ' : 'Xanh') : p * me() > 0 ? 'Bạn' : 'Máy';

/* ---------- Vẽ ---------- */
let S = 0, btns = [], cells = [];                                     // S: cỡ bàn đang vẽ, 7 hoặc 9 (Đại Chiến)
$('lv').innerHTML = LEVELS.map((l, k) => `<button id="lv${k}">${l.name}</button>`).join('');
// Quân bạn cầm luôn ở phía dưới: khi bạn cầm quân xanh thì lật ngược các hàng. Cột giữ nguyên nên trái, phải không đổi.
// Chỉ phần vẽ bị lật, engine và ván đã lưu vẫn dùng toạ độ cũ. btns xếp theo màn hình, cells xếp theo engine.
const row = y => me() < 0 ? S - 1 - y : y, view = i => row(i / S | 0) * S + i % S;
const put = (e, y, x) => { e.style.transform = `translate(${x * 100}%,${row(y) * 100}%)`; };
const place = (e, i) => put(e, i / S | 0, i % S);
function board(size) { // dựng lại lưới khi đổi cỡ bàn
  if (size === S) return;
  S = size;
  $('grid').innerHTML = Array.from({ length: S * S }, (_, i) => `<button id="c${i}"${i % 2 ? ' class="dk"' : ''}></button>`).join('');
  $('grid').setAttribute('aria-label', `Bàn cờ ${S} nhân ${S}`);
  btns = [...$('grid').children];
  $('stage').style.setProperty('--n', S); $('stage').classList.toggle('big', S > 7);
}
const ABOUT = {
  classic: [[1, 'Đi một ô theo mọi hướng. Nặng 2. Mất quân này là thua.'], [2, 'Đi một ô theo mọi hướng. Nặng 3, làm bè chao mạnh nhất.'], [3, 'Đi thẳng tối đa ba ô, không đi chéo, không nhảy qua quân khác. Nặng 1.'], [4, 'Chỉ có trong mod. Đi ngang tối đa ba ô, hoặc lên xuống một ô. Nặng 2, không bao giờ bị trượt.']],
  battle: [[1, 'Đi một ô theo mọi hướng. Nặng 2. Mất quân này là thua.'], [2, 'Đi một ô. Đi chéo vào quân địch thì ăn. Đi thẳng vào thì húc nó lùi một ô, đang ở mép thì xuống biển. Nặng 3.'], [3, 'Đi thẳng tối đa ba ô, không nhảy qua quân khác. Nặng 1.'], [5, 'Đi thẳng một ô, hoặc nhảy qua một quân đứng kề theo hướng bất kỳ. Nặng 1.'], [6, 'Nhảy như quân mã và làm bè nghiêng cả hai hướng. Nặng 1.'], [7, 'Đi chéo tối đa ba ô, không nhảy qua quân khác. Nặng 1.'], [8, 'Đi thẳng một ô. Không bao giờ bị trượt, và giữ luôn quân mình đứng kề cạnh. Nặng 3.']] };
const kinds = () => { $('kinds').innerHTML = ABOUT[g && g.r.battle ? 'battle' : 'classic'].map(([t, s]) => `<div>${art(t)}<div><h3>${NAME[t]}</h3><p>${s}</p></div></div>`).join(''); };

const parts = v => ({ pU: Math.max(-v.ns * me(), 0), pD: Math.max(v.ns * me(), 0), pL: Math.max(-v.ew, 0), pR: Math.max(v.ew, 0) });
function lean(v, lim, pre) {
  const now = parts(v), then = pre && parts(pre);
  for (const id in SIDES) {
    $(id).innerHTML = Array.from({ length: lim }, (_, k) => `<i class="${k < now[id] && (!pre || k < then[id]) ? 'on' : pre && k < then[id] ? 'pre' : ''}"></i>`).join('');
    $(id).classList.toggle('full', !pre && now[id] >= lim);
  }
  if (!pre) $('raft').style.transform = `rotateX(${-v.ns * me() * 2.6}deg) rotateY(${v.ew * 2.6}deg)`;
}
function build() {
  board(sizeOf(g.b)); kinds();
  cells = btns.map((_, i) => btns[view(i)]);
  $('men').innerHTML = ''; men = Array(g.b.length).fill(null);
  g.b.forEach((p, i) => { if (!p) return; const e = document.createElement('div'); e.className = 'man'; e.dataset.p = p; e.innerHTML = art(p); place(e, i); $('men').append(e); men[i] = e; });
  floor(g);
}
// Mặt bè: đá, lỗ, vết mòn và ô đang nứt
const SCUFF = '<path d="M14 20l13 4M35 14l12 3" />', SCUFFS = [SCUFF, SCUFF + '<path d="M12 45l12-4M40 47l13-5"/>', SCUFF + '<path d="M12 45l12-4M40 47l13-5M9 32l9 1M46 31l10-2M27 54l9-3"/>'];
const CRACK = '<svg viewBox="0 0 64 64"><g fill="none" stroke-linejoin="round"><path d="M3 5l12 9 2 10 9 5 1 9-10 7-3 14M61 4L50 15l1 9-12 5-3 10 9 7 4 15M26 29l13 0M2 40l12 5M62 38l-12 3" stroke="var(--crack-hi)" stroke-width="6"/><path d="M3 5l12 9 2 10 9 5 1 9-10 7-3 14M61 4L50 15l1 9-12 5-3 10 9 7 4 15M26 29l13 0M2 40l12 5M62 38l-12 3" stroke="var(--crack)" stroke-width="3.500"/></g></svg>';
function floor(s) {
  $('blocks').innerHTML = '';
  for (let i = 0; i < s.b.length; i++) {
    const w = s.r.breaks && !s.x[i] ? s.wear[i] : 0, broken = s.crack.includes(i);
    const html = s.x[i] ? BLOCK[s.x[i]] : broken ? CRACK : w ? `<svg viewBox="0 0 64 64"><g stroke="var(--scuff)" stroke-width="3" stroke-linecap="round" opacity="${Math.min(.75, .3 + w * .06)}">${SCUFFS[w < 3 ? 0 : w < 6 ? 1 : 2]}</g></svg>` : '';
    if (!html) continue;
    const e = document.createElement('div'); e.className = `man${broken ? ' crack' : ''}`; e.innerHTML = html; place(e, i); $('blocks').append(e);
  }
}
const toBreak = s => 5 - s.n % 5; // còn mấy nước nữa đến đợt vỡ kế tiếp
const GROUND = ['trống', 'đá ngầm', 'lỗ thủng'];
const toggle = (el, classes) => { for (const [name, on] of Object.entries(classes)) el.classList.toggle(name, on); };
function cellLabel(i, m, nx) { // đọc cho trình đọc màn hình
  const p = g.b[i], has = p ? NAME[Math.abs(p)] + (p > 0 ? ' đỏ' : ' xanh') : GROUND[g.x[i]];
  const more = [g.crack.includes(i) && 'đang nứt', m && 'đi được', m && m.push !== undefined && 'sẽ húc quân địch', nx && nx.slide && 'bè sẽ trượt', nx && nx.over === -g.turn && 'đi vào là thua'];
  return `Hàng ${row(i / S | 0) + 1}, cột ${i % S + 1}: ${[has, ...more.filter(Boolean)].join(', ')}`;
}
function paintCell(c, i, ms) {
  const m = ms.find(m => m.to === i), nx = m && play(g, m);
  toggle(c, { last: !!last && (last.from === i || last.to === i), sel: sel === i, tip: tip === i, go: !!m, hit: !!(m && m.cap), shove: !!(m && m.push !== undefined), slip: !!(nx && nx.slide), doom: !!(nx && nx.over === -g.turn) });
  c.setAttribute('aria-label', cellLabel(i, m, nx));
}
const seaName = lim => lim > 4 ? 'Biển êm' : lim > 3 ? 'Biển động' : lim > 2 ? 'Bão lớn' : 'Siêu bão';
const seaText = lim => calmLeft(g) ? `Khai cuộc lặng sóng: còn ${calmLeft(g)} nước trước khi bè bắt đầu nghiêng.` : `${seaName(lim)}: một phía đủ ${lim} vạch là bè trượt.`;
function breakText() {
  if (!g.r.breaks || g.over !== null) return '';
  if (g.crack.length) return `${g.crack.length} ô đang nứt, sẽ vỡ sau ${toBreak(g)} nước nữa.`;
  return g.n >= 17 && g.n < 25 ? `Còn ${25 - g.n} nước nữa bè bắt đầu nứt.` : '';
}
function statText() {
  if (mode === 'puz') return streak() ? `Chuỗi giải câu hôm nay: ${streak()} ngày.` : '';
  return `Luật: ${g.r.battle ? 'Đại Chiến' : modName(live)}.${mode === 'ai' && stat.w + stat.l + stat.d ? ` Bạn thắng ${stat.w}, máy thắng ${stat.l}, hòa ${stat.d}.` : ''}`;
}
function paintControls() {
  for (const k of ['ai', 'two', 'puz']) $('m-' + k).setAttribute('aria-pressed', k === mode);
  LEVELS.forEach((_, k) => $('lv' + k).setAttribute('aria-pressed', k === level));
  $('lv').hidden = mode !== 'ai'; $('puzBar').hidden = mode !== 'puz';
  $('side').hidden = mode !== 'ai' || !!hist.length; // chỉ đổi được trước nước đi đầu tiên của bạn
  $('side').textContent = `Đổi sang quân ${side > 0 ? 'xanh' : 'đỏ'}`;
  $('new').textContent = mode === 'puz' ? 'Làm lại' : 'Ván mới';
  $('hint').disabled = busy || g.over !== null || !!(puz && puz.fail);
  $('undo').disabled = busy || !hist.length;
  $('stat').textContent = statText();
  $('end').hidden = seen || busy || (g.over === null && !(puz && puz.fail));
}
function paint() {
  const ms = sel === null ? [] : movesFrom(g, sel), lim = limitAt(g.n, g.r);
  $('grid').classList.toggle('blue', g.turn < 0); $('men').classList.toggle('two', mode === 'two');
  cells.forEach((c, i) => paintCell(c, i, ms));
  lean(g, lim);
  document.body.dataset.storm = Math.max(0, 5 - lim);
  $('seaT').textContent = seaText(lim);
  $('brkT').textContent = breakText();
  showLog();
  paintControls();
  save();
}
const say = t => { $('say').textContent = t; };
const prompt = () => { if (g.over !== null || (puz && puz.fail)) return say('');
  if (mode === 'puz') { const k = puz.k - hist.length; return say(`${puz.daily ? 'Câu hôm nay' : 'Câu đố'}: quân đỏ thắng trong ${k} nước.`); }
  say(mode === 'two' ? `Lượt quân ${g.turn > 0 ? 'đỏ' : 'xanh'}.` : hist.length ? 'Đến lượt bạn.' : `Chạm vào một quân ${me() > 0 ? 'đỏ' : 'xanh'} để bắt đầu.`); };
const toward = (dr, dc) => [dr * me() < 0 ? 'lên' : dr * me() > 0 ? 'xuống' : '', dc < 0 ? 'trái' : dc > 0 ? 'phải' : ''].filter(Boolean).join(' ');
const heading = m => m.dr && m.dc ? `chéo ${toward(m.dr, m.dc)}` : m.dr ? toward(m.dr, 0) : `sang ${toward(0, m.dc)}`;

// Đổi giao diện chỉ thay hình và màu, không dựng lại bàn cờ, nên đổi giữa lúc quân đang đi vẫn an toàn.
function restyle() {
  document.documentElement.dataset.theme = theme; NAME = THEMES[theme].names || NAMES; kinds();
  for (const e of $('men').children) e.innerHTML = art(+e.dataset.p);
}

/* ---------- Diễn một nước đi ---------- */
function pops(diff) { // số +3 hoặc −1 hiện ngay cạnh thước nghiêng
  for (const [id, d] of diff) { const e = document.createElement('div'); e.className = `pop ${id}${d < 0 ? ' minus' : ''}`; e.textContent = d > 0 ? `+${d}` : `−${-d}`; $('stage').append(e); setTimeout(() => e.remove(), 1700); }
}
const showLog = () => { $('log').innerHTML = log.map(l => `<li class="${l.p > 0 ? 'r' : 'b'}"><span>${l.t}</span></li>`).join(''); };
const fallen = f => { const r = f.filter(p => p > 0).length, b = f.length - r; return [r && `${r} quân đỏ`, b && `${b} quân xanh`].filter(Boolean).join(' và '); }; // f: các quân đã rơi
function moveLine(p, m, diff) {
  const tilted = diff.length ? `, <b>${diff.map(([k, d]) => `${SIDES[k]} ${d > 0 ? '+' : '−'}${Math.abs(d)}`).join(', ')}</b>` : '';
  const shoved = m.push === undefined ? '' : ` Húc ${NAME[Math.abs(g.b[m.to])]}${m.push < 0 ? ' xuống biển' : ''}.`;
  const taken = m.push === undefined && m.cap ? ` Ăn ${NAME[Math.abs(m.cap)]}.` : '';
  return { p, t: `${who(p)}: ${NAME[Math.abs(p)]} đi ${heading(m)}${tilted}.${shoved}${taken}` };
}
function movePieces(m) { // dời hình quân đi, và quân bị ăn hoặc bị húc
  const e = men[m.from], hit = men[m.to]; men[m.from] = null; men[m.to] = e; e.style.zIndex = 2; place(e, m.to);
  if (!hit) return;
  if (m.push === undefined) { hit.classList.add('gone'); return; }
  if (m.push < 0) { put(hit, (m.to / S | 0) + m.dr, m.to % S + m.dc); hit.classList.add('sink'); return; }
  men[m.push] = hit; place(hit, m.push);
}
function slideMen(s) {
  const old = men; men = Array(S * S).fill(null);
  for (const [i, y, x, fell] of s.path) { put(old[i], y, x); if (fell) old[i].classList.add('sink'); else men[y * S + x] = old[i]; }
}
function slideNote(s) {
  const f = s.fell.map(i => s.before[i]), to = [s.dr * me() < 0 ? 'lên' : s.dr * me() > 0 ? 'xuống' : '', s.dc < 0 ? 'sang trái' : s.dc > 0 ? 'sang phải' : ''].filter(Boolean).join(' và ');
  return ` Bè trượt ${to}, ${f.length ? `rơi ${fallen(f)}` : 'không ai rơi'}.`;
}
function breakRaft(nx) { // ô nứt vỡ ra, quân trên đó chìm
  for (const [i] of nx.broke.fell) { const e = men[i]; if (e) e.classList.add('sink'); men[i] = null; }
  floor({ ...nx, crack: [] }); $('raft').classList.add('jolt'); setTimeout(() => $('raft').classList.remove('jolt'), 450);
}
const breakNote = ({ cells, fell }) => ` Bè vỡ ${cells.length} ô${fell.length ? `, rơi ${fallen(fell.map(q => q[1]))}` : ''}.`;
// Ván kết thúc vì đâu: 'cap' Thuyền trưởng bị ăn, 'sea' rơi xuống biển, 'quiet' hòa.
const ending = (m, over) => over === null ? '' : over === 0 ? 'quiet' : Math.abs(m.cap) === 1 && m.push === undefined ? 'cap' : 'sea';
function settleMove(nx, m) { // nước đi diễn xong: nhận thế cờ mới
  g = nx; delete g.peak;
  g.how = ending(m, g.over); delete g.slide; delete g.broke;
  if (g.over === null && !allMoves(g).length) { g.over = -g.turn; g.how = 'stuck'; }
}
async function step(m) { // trả về false nếu ván đã đổi giữa chừng
  const id = gen, p = g.b[m.from], nx = advance(g, m), lim = limitAt(g.n, g.r), a = parts(g), z = parts(nx.peak);
  const diff = Object.keys(SIDES).map(k => [k, z[k] - a[k]]).filter(d => d[1]).sort((x, y) => x[1] - y[1]);
  sel = tip = null; last = m;
  movePieces(m);
  cells.forEach((c, i) => { c.classList.remove('go', 'hit', 'shove', 'slip', 'doom', 'sel', 'tip'); c.classList.toggle('last', i === m.from || i === m.to); });
  const line = moveLine(p, m, diff);
  log = [...log, line].slice(-2);
  showLog(); await wait(360); if (id !== gen) return false;
  lean(nx.peak, lim); pops(diff);
  await wait(nx.slide ? 800 : 650); if (id !== gen) return false;
  if (nx.slide) {
    slideMen(nx.slide); line.t += slideNote(nx.slide);
    last = null; showLog(); await wait(800); if (id !== gen) return false;
  }
  if (nx.broke) {
    breakRaft(nx); line.t += breakNote(nx.broke);
    showLog(); await wait(750); if (id !== gen) return false;
  }
  settleMove(nx, m);
  build(); return true;
}
function finishPuzzle(w) {
  if (w !== 1) { puz.fail = true; $('endT').textContent = 'Chưa đúng'; $('endP').textContent = w === -1 ? `Máy đã hạ ${NAME[1]} đỏ. Thử nước đầu khác nhé.` : 'Máy thoát được rồi. Thử nước khác nhé.'; $('again').textContent = 'Thử lại'; return; }
  let extra = '';
  if (puz.daily && solved.day !== puz.day && puz.day === today()) { solved = { day: puz.day, streak: solved.day === puz.day - 1 ? solved.streak + 1 : 1 }; }
  if (puz.daily) extra = ` Chuỗi hiện tại: ${streak()} ngày. Mai có câu mới.`;
  $('endT').textContent = 'Giải xong!'; $('endP').textContent = `${NAME[1]} xanh đã ${g.how === 'cap' ? 'bị ăn' : 'rơi xuống biển'}.${extra}`; $('again').textContent = 'Câu ngẫu nhiên';
}
function endReason(w) {
  const lost = w > 0 ? 'xanh' : 'đỏ';
  if (g.how === 'quiet') return `${g.r.quiet || QUIET} nước liền không có quân nào bị ăn hay bị rơi.`;
  if (g.how === 'stuck') return `Quân ${lost} không còn nước nào để đi.`;
  return `${NAME[1]} ${lost} đã ${g.how === 'cap' ? 'bị ăn' : 'rơi xuống biển'} sau ${g.n} nước.`;
}
function finish() {
  const w = g.over;
  if (mode === 'puz') return finishPuzzle(w);
  if (mode === 'ai') stat[w * side > 0 ? 'w' : w ? 'l' : 'd']++;
  $('endT').textContent = !w ? 'Hòa' : mode === 'two' ? `Quân ${w > 0 ? 'đỏ' : 'xanh'} thắng!` : w * me() > 0 ? 'Bạn thắng!' : 'Máy thắng';
  $('endP').textContent = endReason(w);
  $('again').textContent = 'Chơi ván mới';
}
async function think(id) { // nghĩ từng chút để trang không bị đứng
  const it = thinking(g, LEVELS[level]); let q = it.next(), t = performance.now();
  while (!q.done) { if (performance.now() - t > 30) { await wait(0); if (id !== gen) return null; t = performance.now(); } q = it.next(); }
  return q.value;
}
async function machine() {
  const id = gen; busy = true; paint(); say(mode === 'puz' ? 'Máy đang chống đỡ.' : 'Máy đang nghĩ.');
  await wait(550); if (id !== gen) return;
  const left = puz ? puz.k - hist.length : 0, m = mode === 'puz' ? defend(g, left) : await think(id);
  if (id !== gen) return;
  if (m && !await step(m)) return;
  busy = false;
  if (g.over !== null || (mode === 'puz' && !winIn(g, left))) { seen = false; finish(); }
  paint(); prompt();
}
async function mine(m) {
  hist.push({ g, last, log }); busy = true; $('undo').disabled = true; $('side').hidden = true;
  if (!await step(m)) return;
  busy = false; if (g.over !== null) { seen = false; finish(); }
  paint(); prompt();
  if (g.over === null && mode !== 'two') machine();
}
function tap(i) {
  if (busy || g.over !== null || (puz && puz.fail)) return;
  const m = sel !== null && movesFrom(g, sel).find(m => m.to === i);
  if (m) return mine(m);
  sel = g.b[i] * g.turn > 0 && sel !== i ? i : null; paint();
  if (sel === null) {
    if (g.b[i] || g.x[i] || !g.r.breaks) return prompt();
    const w = g.wear[i]; return say(g.crack.includes(i) ? `Ô này đang nứt, sẽ vỡ sau ${toBreak(g)} nước nữa.` : w ? `Ô này có ${w} lượt quân đi qua, dễ nứt gấp ${w + 1} lần ô mới.` : 'Ô này chưa có quân nào đi qua, khó nứt nhất.');
  }
  const t = Math.abs(g.b[i]), ms = movesFrom(g, i);
  say(!ms.length ? `${NAME[t]} đang bị kẹt, chọn quân khác.` : `${NAME[t]}, nặng ${WEIGHT[t]}.${ms.some(m => play(g, m).slide) ? ' Ô có dấu sóng sẽ làm bè trượt.' : ''}`);
}

/* ---------- Ván mới, câu đố, đi lại ---------- */
function reset(state) { gen++; g = state; hist = []; log = []; last = null; sel = tip = null; busy = seen = false; build(); paint(); prompt(); }
function puzzle(daily) {
  const day = today(), n = PUZZLES.length; let k = day % n;
  if (!daily) { const cur = puz ? puz.i : -1; do k = Math.floor(Math.random() * n); while (k === cur || k === day % n); }
  const q = readPuzzle(PUZZLES[k]); puz = { i: k, k: q.k, first: q.first, daily, day, fail: false }; reset(q.g);
}
function retry() { const q = readPuzzle(PUZZLES[puz.i]); puz.fail = false; reset(q.g); }
function fresh() { if (mode === 'puz') return puz ? retry() : puzzle(true); puz = null; reset(newGame(rules())); if (mode === 'ai' && side < 0) machine(); } // đỏ đi trước, nên máy mở màn
function undo() {
  if (busy || !hist.length) return;
  if (g.over !== null && mode === 'ai') { const k = g.over * side > 0 ? 'w' : g.over ? 'l' : 'd'; stat[k] = Math.max(0, stat[k] - 1); }
  const h = hist.pop(); gen++; g = h.g; last = h.last; log = h.log; sel = tip = null; seen = false; if (puz) puz.fail = false; build(); paint(); prompt();
}
function hint() {
  if (busy || g.over !== null) return;
  const m = hist.length ? winners(g, puz.k - hist.length)[0] : puz.first; if (!m) return;
  if (tip === m.from) { sel = m.from; tip = m.to; paint(); return say('Đi vào ô sáng này.'); }
  sel = null; tip = m.from; paint(); say(`Hãy thử đi ${NAME[Math.abs(g.b[m.from])]} đang sáng. Bấm Gợi ý lần nữa để xem ô đến.`);
}

/* ---------- Mod ---------- */
const flat = '0'.repeat(14), PRESETS = [
  ['Chuẩn', { reach: 3, start: 5, crab: false, map: flat }],
  ['Vịnh đá ngầm', { reach: 3, start: 5, crab: false, map: '01000100000000' }],
  ['Bè thủng', { reach: 3, start: 5, crab: false, map: '00000000200020' }],
  ['Cua bám bè', { reach: 3, start: 5, crab: true, map: flat }],
  ['Hỗn loạn', { reach: 3, start: 4, crab: true, map: '01000100020200' }]];
const toCode = m => `CB1-${m.crab ? 1 : 0}${m.reach}${m.start}-${m.map}`;
const modName = m => (PRESETS.find(p => toCode(p[1]) === toCode(m)) || ['Tự chỉnh'])[0];
function fromCode(s) {
  const q = /^CB1-([01])([234])([456])-([012]{14})$/i.exec(s.trim()); if (!q) return null;
  const m = { crab: q[1] === '1', reach: +q[2], start: +q[3], map: q[4] };
  return crowded(m.map) ? null : m;
}
const crowded = map => [map.slice(0, 7), map.slice(7)].some(r => r.replace(/0/g, '').length > 4);
$('presets').innerHTML = PRESETS.map((p, i) => `<button class="btn" id="preset${i}">${p[0]}</button>`).join('');
$('map').innerHTML = Array.from({ length: 21 }, (_, i) => `<button id="map${i}"></button>`).join('');
function paintMod(keepCode) {
  PRESETS.forEach((p, i) => $('preset' + i).setAttribute('aria-pressed', toCode(p[1]) === toCode(mod)));
  $('crab').checked = mod.crab;
  [2, 3, 4].forEach(k => $('reach' + k).setAttribute('aria-pressed', k === mod.reach)); [4, 5, 6].forEach(k => $('begin' + k).setAttribute('aria-pressed', k === mod.start));
  [...$('map').children].forEach((e, i) => { const v = +mod.map[i < 14 ? i : i - 14]; e.innerHTML = BLOCK[v]; e.setAttribute('aria-label', `Hàng ${(i / 7 | 0) + 3}, cột ${i % 7 + 1}: ${['trống', 'đá ngầm', 'lỗ thủng'][v]}`); });
  if (!keepCode) { $('code').value = toCode(mod); $('codeN').textContent = ''; }
  $('mapN').textContent = ''; save();
}
$('presets').onclick = e => { const b = e.target.closest('button'); if (b) { mod = { ...PRESETS[+b.id.slice(6)][1] }; paintMod(); } };
$('crab').onchange = e => { mod.crab = e.target.checked; paintMod(); };
$('reach').onclick = e => { const k = +e.target.id.slice(5); if (k) { mod.reach = k; paintMod(); } };
$('begin').onclick = e => { const k = +e.target.id.slice(5); if (k) { mod.start = k; paintMod(); } };
$('map').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const i = +b.id.slice(3), k = i < 14 ? i : i - 14, v = (+mod.map[k] + 1) % 3, map = mod.map.slice(0, k) + v + mod.map.slice(k + 1);
  if (crowded(map)) { $('mapN').textContent = 'Mỗi hàng chỉ đặt tối đa 4 vật cản, để còn đường đi.'; return; }
  mod.map = map; paintMod();
};
$('code').oninput = e => { const m = fromCode(e.target.value); $('codeN').textContent = m ? 'Mã hợp lệ.' : 'Mã chưa đúng. Mã có dạng CB1-035-00000000000000.'; if (m) { mod = m; paintMod(true); } };
$('copy').onclick = async () => { try { await navigator.clipboard.writeText(toCode(mod)); $('codeN').textContent = 'Đã sao chép mã mod.'; } catch { $('code').select(); $('codeN').textContent = 'Mã đã được chọn, hãy sao chép bằng tay.'; } };
$('use').onclick = () => { // mod chơi trên bàn thường, nên tắt Đại Chiến
  if (!fromCode($('code').value)) { $('codeN').textContent = 'Mã mod chưa đúng nên chưa thể bắt đầu.'; return; }
  live = { ...mod }; set.battle = false; if (mode === 'puz') mode = 'ai'; fresh(); $('mode').scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
};

/* ---------- Cài đặt ---------- */
const CLASSIC_ONLY = ['shuffle', 'superstorm', 'breaks'];
const lockRules = () => { for (const k of CLASSIC_ONLY) $(k).disabled = set.battle; };
$('open').onclick = () => { $('music').checked = music; for (const k of ['battle', ...CLASSIC_ONLY]) $(k).checked = set[k]; lockRules(); $('setN').textContent = ''; $('theme-' + theme).checked = true; $('set').showModal(); };
for (const k of ['battle', ...CLASSIC_ONLY]) $(k).onchange = e => {
  set[k] = e.target.checked; lockRules();
  if (mode !== 'puz' && !hist.length && !busy) { fresh(); $('setN').textContent = 'Đã áp dụng.'; }
  else { save(); $('setN').textContent = mode === 'puz' ? 'Áp dụng cho Đấu máy và Hai người. Câu đố luôn dùng bàn thường.' : 'Sẽ áp dụng từ ván mới.'; }
};

$('themes').innerHTML = Object.entries(THEMES).map(([k, t]) => `<label><input type="radio" name="theme" id="theme-${k}" value="${k}"><span class="swatch" data-theme="${k}">${art(1, k)}${art(-2, k)}</span>${t.name}</label>`).join('');
$('themes').onchange = e => { theme = e.target.value; restyle(); save(); $('setN').textContent = ''; };
$('music').onchange = e => { music = e.target.checked; GameMusic.set(music); save(); $('setN').textContent = ''; };

/* ---------- Thao tác ---------- */
$('grid').addEventListener('click', e => { const i = cells.indexOf(e.target.closest('button')); if (i >= 0) tap(i); });
const peek = e => { if (sel === null || busy) return; const i = cells.indexOf(e.target.closest('button')), m = movesFrom(g, sel).find(m => m.to === i); lean(g, limitAt(g.n, g.r), m ? play(g, m).peak : g); };
$('grid').addEventListener('pointerover', peek); $('grid').addEventListener('focusin', peek);
$('grid').addEventListener('keydown', e => { const d = { ArrowUp: -S, ArrowDown: S, ArrowLeft: -1, ArrowRight: 1 }[e.key], i = btns.indexOf(e.target); if (!d || i < 0) return; e.preventDefault(); if (Math.abs(d) === 1 && (i / S | 0) !== ((i + d) / S | 0)) return; btns[i + d]?.focus(); });
$('mode').onclick = e => { const k = e.target.id?.slice(2); if (!['ai', 'two', 'puz'].includes(k) || k === mode) return; mode = k; puz = null; fresh(); };
$('lv').onclick = e => { if (e.target.tagName !== 'BUTTON') return; level = +e.target.id.slice(2); paint(); };
$('new').onclick = fresh; $('undo').onclick = undo; $('hint').onclick = hint;
$('side').onclick = () => { if (mode !== 'ai' || hist.length) return; side = -side; fresh(); };
$('daily').onclick = () => puzzle(true); $('random').onclick = () => puzzle(false);
$('again').onclick = () => mode === 'puz' && !puz.fail ? puzzle(false) : fresh();
$('look').onclick = () => { seen = true; $('end').hidden = true; };

/* ---------- Mở trang: tiếp tục ván đang chơi nếu có ---------- */
let s = {}; try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch {}
if (Object.hasOwn(THEMES, s.theme)) theme = s.theme; restyle(); if (s.music === false) music = false; GameMusic.set(music);
if (s.stat) stat = s.stat; if (s.side === -1) side = -1; if (LEVELS[s.level]) level = s.v ? s.level : [1, 2, 4][s.level]; // bản cũ chỉ có 3 mức
 if (s.solved) solved = s.solved; if (s.set) set = { ...set, ...s.set };
if (goodMod(s.mod)) mod = s.mod; if (goodMod(s.live)) live = s.live; if (['ai', 'two', 'puz'].includes(s.mode)) mode = s.mode;
const old = s.game;
if (old && old.g && old.g.over === null && old.hist && old.hist.length && !(old.puz && (old.puz.fail || (old.puz.daily && old.puz.day !== today())))) {
  ({ g, hist, last, log, puz } = old);
  for (const t of [g, ...hist.map(h => h.g)]) if (!t.wear) { t.wear = Array(49).fill(0); t.crack = []; t.seed = 0; } // ván lưu từ bản cũ
  build(); paint(); prompt(); if (mode !== 'two' && g.turn !== me()) machine();
} else fresh();
paintMod();
}
