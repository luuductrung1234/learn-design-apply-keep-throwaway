// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Giao diện: vẽ bàn cờ, diễn nước đi, chế độ chơi, cài đặt, mod và câu đố.
{
const $ = id => document.getElementById(id), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));
const NAME = ['', 'Thuyền trưởng', 'Trâu', 'Vịt', 'Cua'], SIDES = { pU: 'trên', pD: 'dưới', pL: 'trái', pR: 'phải' };
const KEY = 'chiecbe';

/* ---------- Hình vẽ ---------- */
const FIG = ['',
  `<path d="M17 47q2-13 15-13t15 13q-7 6-15 6t-15-6z" fill="#fff3da"/><circle cx="32" cy="30" r="10" fill="#f3c08e"/><path d="M32 40a10 10 0 0 0 10-10h-5q0 6-5 10z" fill="#d99a64"/><path d="M10 27Q24 18 32 6q8 12 22 21-22 7-44 0z" fill="#f4dc92"/><path d="M32 6q8 12 22 21-10 3-18 3.400 1-14-4-24.400z" fill="#cfa548"/><circle cx="28.500" cy="33" r="1.500" fill="#222"/><circle cx="35.500" cy="33" r="1.500" fill="#222"/><path d="M28 36.500q4 3 8 0" stroke="#7a3418" stroke-width="1.600" fill="none"/>`,
  `<path d="M24 25Q8 27 7 11q7 9 18 7zM40 25q16 2 17-14-7 9-18 7z" fill="#fbeecb" stroke="#8a7650"/><path d="M20 26l-9 4 9 3zM44 26l9 4-9 3z" fill="#4a5058"/><path d="M20 22q12-8 24 0 1 12-4 22-8 8-16 0-5-10-4-22z" fill="#6d757f"/><path d="M32 18q6 0 12 4 1 12-4 22-4 4-8 4z" fill="#555c66"/><ellipse cx="32" cy="43" rx="9.500" ry="6.500" fill="#c9b3a6"/><circle cx="28.500" cy="43" r="1.700" fill="#3a2a26"/><circle cx="35.500" cy="43" r="1.700" fill="#3a2a26"/><circle cx="26" cy="30" r="2.300" fill="#fff"/><circle cx="38" cy="30" r="2.300" fill="#fff"/><circle cx="26" cy="30.500" r="1.300"/><circle cx="38" cy="30.500" r="1.300"/>`,
  `<path d="M10 34q6 3 12-1 3-4 9-4h6q10 2 10 10 0 11-16 11-17 0-21-16z" fill="#fff"/><path d="M12 40q14 6 34 3-3 7-15 7-13 0-19-10z" fill="#cfd9d8"/><path d="M20 36q9-3 15 1-4 8-15-1z" fill="#dfe8e6" stroke="#a9b8b6"/><path d="M36 32q-3-6-1-11h13q2 8-3 14z" fill="#fff"/><circle cx="41" cy="19" r="9" fill="#fff"/><path d="M48 17q9 0 10 4-5 3-11 1z" fill="#ff9d1c"/><circle cx="43.500" cy="17" r="1.800"/>`,
  `<path d="M16 38l-7 4M17 43l-6 6M48 38l7 4M47 43l6 6M22 47l-4 6M42 47l4 6" stroke="#ffb35c" stroke-width="3.500" stroke-linecap="round"/><path d="M18 31q-9-3-8-12M46 31q9-3 8-12" stroke="#ffb35c" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M10 21q-7-8 1-14 0 5 3 6 1-4 5-4 2 9-9 12zM54 21q7-8-1-14 0 5-3 6-1-4-5-4-2 9 9 12z" fill="#ffc37a"/><ellipse cx="32" cy="38" rx="17" ry="12" fill="#ffb35c"/><path d="M15 38a17 12 0 0 0 34 0q-17 9-34 0z" fill="#e58a35"/><path d="M27 28v-7M37 28v-7" stroke="#ffb35c" stroke-width="3"/><circle cx="27" cy="20" r="4" fill="#fff"/><circle cx="37" cy="20" r="4" fill="#fff"/><circle cx="27.500" cy="20.500" r="1.900"/><circle cx="36.500" cy="20.500" r="1.900"/><path d="M27 37q5 4 10 0" stroke="#7a3418" stroke-width="1.800" fill="none"/>`];
const art = p => {
  const t = Math.abs(p), a = p > 0 ? 'var(--red)' : 'var(--blue)', d = p > 0 ? 'var(--red2)' : 'var(--blue2)', w = WEIGHT[t];
  const dots = Array.from({ length: w }, (_, k) => `<circle cx="${32 + (k - (w - 1) / 2) * 7}" cy="57" r="2.500" fill="#ffd23f"/>`).join('');
  return `<svg viewBox="0 0 64 64"><ellipse cx="33" cy="36" rx="29" ry="27" fill="#0004"/><circle cx="32" cy="33" r="29" fill="${d}"/><circle cx="32" cy="32" r="26" fill="${a}"/><circle cx="32" cy="32" r="26" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.500" stroke-dasharray="4 3"/>${FIG[t]}${dots}</svg>`;
};
const BLOCK = ['',
  `<svg viewBox="0 0 64 64"><ellipse cx="33" cy="52" rx="27" ry="8" fill="#0004"/><path d="M7 52q-1-14 9-20 1-16 15-23 13 4 16 19 11 6 10 24-24 8-50 0z" fill="#5f8f87"/><path d="M31 9q13 4 16 19 11 6 10 24-11 4-23 4 8-25-3-47z" fill="#34635f"/><path d="M16 32q6-2 10 4M22 22q5-2 7-6" stroke="#a9cdc2" stroke-width="2.500" fill="none" stroke-linecap="round"/></svg>`,
  `<svg viewBox="0 0 64 64"><path d="M7 14l9-6 8 3 9-5 10 4 10-1 4 11 1 11-3 10 2 10-11 6-10-2-9 4-11-4-10 1-2-12 3-11-3-10z" fill="#6b4314"/><path d="M11 17l9-5 7 3 8-4 9 4 8-1 3 9v10l-3 9 1 7-9 4-9-2-8 3-9-3-8 1-1-10 3-9-3-9z" fill="#0a5b68"/><path d="M17 27q5-4 9 0t9 0 9 0M20 39q5-4 9 0t9 0 7-1" stroke="#a5e3dd" stroke-width="2.500" fill="none" stroke-linecap="round"/></svg>`];

/* ---------- Trạng thái ---------- */
let mode = 'ai', level = 2, stat = { w: 0, l: 0, d: 0 }, solved = { day: 0, streak: 0 }, set = { shuffle: true, superstorm: true, breaks: true };
let mod = { reach: 3, start: 5, crab: false, map: '0'.repeat(14) }; // bản đang chỉnh
let live = { ...mod };                                                // bản đang chơi
let g, hist = [], last = null, log = [], puz = null, seen = false;
let side = 1;                                                         // màu quân bạn cầm khi đấu máy
let sel = null, busy = false, gen = 0, men = [], tip = null;

const today = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const streak = () => solved.day >= today() - 1 ? solved.streak : 0;
const goodMod = m => m && [2, 3, 4].includes(m.reach) && [4, 5, 6].includes(m.start) && /^[012]{14}$/.test(m.map);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ v: 2, stat, level, mode, side, solved, set, mod, live, game: { g, hist, last, log, puz } })); } catch {} };
const rules = () => ({ ...live, ...set });
const me = () => mode === 'ai' ? side : 1; // câu đố luôn cầm quân đỏ
const who = p => mode === 'two' ? (p > 0 ? 'Đỏ' : 'Xanh') : p * me() > 0 ? 'Bạn' : 'Máy';

/* ---------- Vẽ ---------- */
$('grid').innerHTML = Array.from({ length: 49 }, (_, i) => `<button id="c${i}"${i % 2 ? ' class="dk"' : ''}></button>`).join('');
$('lv').innerHTML = LEVELS.map((l, k) => `<button id="lv${k}">${l.name}</button>`).join('');
const cells = [...$('grid').children], put = (e, y, x) => { e.style.transform = `translate(${x * 100}%,${y * 100}%)`; };
$('kinds').innerHTML = [[1, 'Đi một ô theo mọi hướng. Nặng 2. Mất quân này là thua.'], [2, 'Đi một ô theo mọi hướng. Nặng 3, làm bè chao mạnh nhất.'], [3, 'Đi thẳng tối đa ba ô, không đi chéo, không nhảy qua quân khác. Nặng 1.'], [4, 'Chỉ có trong mod. Đi ngang tối đa ba ô, hoặc lên xuống một ô. Nặng 2, không bao giờ bị trượt.']].map(([t, s]) => `<div>${art(t)}<div><h3>${NAME[t]}</h3><p>${s}</p></div></div>`).join('');

const parts = v => ({ pU: Math.max(-v.ns, 0), pD: Math.max(v.ns, 0), pL: Math.max(-v.ew, 0), pR: Math.max(v.ew, 0) });
function lean(v, lim, pre) {
  const now = parts(v), then = pre && parts(pre);
  for (const id in SIDES) {
    $(id).innerHTML = Array.from({ length: lim }, (_, k) => `<i class="${k < now[id] && (!pre || k < then[id]) ? 'on' : pre && k < then[id] ? 'pre' : ''}"></i>`).join('');
    $(id).classList.toggle('full', !pre && now[id] >= lim);
  }
  if (!pre) $('raft').style.transform = `rotateX(${-v.ns * 2.6}deg) rotateY(${v.ew * 2.6}deg)`;
}
function build() {
  $('men').innerHTML = ''; men = Array(49).fill(null);
  g.b.forEach((p, i) => { if (!p) return; const e = document.createElement('div'); e.className = 'man'; e.innerHTML = art(p); put(e, i / 7 | 0, i % 7); $('men').append(e); men[i] = e; });
  floor(g);
}
// Mặt bè: đá, lỗ, vết mòn và ô đang nứt
const SCUFF = '<path d="M14 20l13 4M35 14l12 3" />', SCUFFS = [SCUFF, SCUFF + '<path d="M12 45l12-4M40 47l13-5"/>', SCUFF + '<path d="M12 45l12-4M40 47l13-5M9 32l9 1M46 31l10-2M27 54l9-3"/>'];
const CRACK = '<svg viewBox="0 0 64 64"><g fill="none" stroke-linejoin="round"><path d="M3 5l12 9 2 10 9 5 1 9-10 7-3 14M61 4L50 15l1 9-12 5-3 10 9 7 4 15M26 29l13 0M2 40l12 5M62 38l-12 3" stroke="#fff3d0" stroke-width="6"/><path d="M3 5l12 9 2 10 9 5 1 9-10 7-3 14M61 4L50 15l1 9-12 5-3 10 9 7 4 15M26 29l13 0M2 40l12 5M62 38l-12 3" stroke="#3b1d08" stroke-width="3.500"/></g></svg>';
function floor(s) {
  $('blocks').innerHTML = '';
  for (let i = 0; i < 49; i++) {
    const w = s.r.breaks && !s.x[i] ? s.wear[i] : 0, broken = s.crack.includes(i);
    const html = s.x[i] ? BLOCK[s.x[i]] : broken ? CRACK : w ? `<svg viewBox="0 0 64 64"><g stroke="#5b3410" stroke-width="3" stroke-linecap="round" opacity="${Math.min(.75, .3 + w * .06)}">${SCUFFS[w < 3 ? 0 : w < 6 ? 1 : 2]}</g></svg>` : '';
    if (!html) continue;
    const e = document.createElement('div'); e.className = `man${broken ? ' crack' : ''}`; e.innerHTML = html; put(e, i / 7 | 0, i % 7); $('blocks').append(e);
  }
}
const toBreak = s => 5 - s.n % 5; // còn mấy nước nữa đến đợt vỡ kế tiếp
function paint() {
  const ms = sel === null ? [] : movesFrom(g, sel), lim = limitAt(g.n, g.r);
  $('grid').classList.toggle('blue', g.turn < 0);
  cells.forEach((c, i) => {
    const m = ms.find(m => m.to === i), nx = m && play(g, m), p = g.b[i];
    c.classList.toggle('last', !!last && (last.from === i || last.to === i)); c.classList.toggle('sel', sel === i); c.classList.toggle('tip', tip === i);
    c.classList.toggle('go', !!m); c.classList.toggle('hit', !!(m && m.cap));
    c.classList.toggle('slip', !!(nx && nx.slide)); c.classList.toggle('doom', !!(nx && nx.over === -g.turn));
    c.setAttribute('aria-label', `Hàng ${(i / 7 | 0) + 1}, cột ${i % 7 + 1}: ${p ? NAME[Math.abs(p)] + (p > 0 ? ' đỏ' : ' xanh') : ['trống', 'đá ngầm', 'lỗ thủng'][g.x[i]]}${g.crack.includes(i) ? ', đang nứt' : ''}${m ? ', đi được' : ''}${nx && nx.slide ? ', bè sẽ trượt' : ''}${nx && nx.over === -g.turn ? ', đi vào là thua' : ''}`);
  });
  lean(g, lim);
  document.body.dataset.storm = Math.max(0, 5 - lim);
  $('seaT').textContent = `${lim > 4 ? 'Biển êm' : lim > 3 ? 'Biển động' : lim > 2 ? 'Bão lớn' : 'Siêu bão'}: một phía đủ ${lim} vạch là bè trượt.`;
  $('brkT').textContent = !g.r.breaks || g.over !== null ? '' : g.crack.length ? `${g.crack.length} ô đang nứt, sẽ vỡ sau ${toBreak(g)} nước nữa.` : g.n >= 17 && g.n < 25 ? `Còn ${25 - g.n} nước nữa bè bắt đầu nứt.` : '';
  $('log').innerHTML = log.map(l => `<li class="${l.p > 0 ? 'r' : 'b'}"><span>${l.t}</span></li>`).join('');
  for (const k of ['ai', 'two', 'puz']) $('m-' + k).setAttribute('aria-pressed', k === mode);
  LEVELS.forEach((_, k) => $('lv' + k).setAttribute('aria-pressed', k === level));
  $('lv').hidden = mode !== 'ai'; $('puzBar').hidden = mode !== 'puz';
  $('side').hidden = mode !== 'ai' || !!hist.length; // chỉ đổi được trước nước đi đầu tiên của bạn
  $('side').textContent = `Đổi sang quân ${side > 0 ? 'xanh' : 'đỏ'}`;
  $('new').textContent = mode === 'puz' ? 'Làm lại' : 'Ván mới';
  $('hint').disabled = busy || g.over !== null || !!(puz && puz.fail);
  $('undo').disabled = busy || !hist.length;
  $('stat').textContent = mode === 'puz' ? (streak() ? `Chuỗi giải câu hôm nay: ${streak()} ngày.` : '')
    : `Luật: ${modName(live)}.${mode === 'ai' && stat.w + stat.l + stat.d ? ` Bạn thắng ${stat.w}, máy thắng ${stat.l}, hòa ${stat.d}.` : ''}`;
  $('end').hidden = seen || busy || (g.over === null && !(puz && puz.fail));
  save();
}
const say = t => { $('say').textContent = t; };
const prompt = () => { if (g.over !== null || (puz && puz.fail)) return say('');
  if (mode === 'puz') { const k = puz.k - hist.length; return say(`${puz.daily ? 'Câu hôm nay' : 'Câu đố'}: quân đỏ thắng trong ${k} nước.`); }
  say(mode === 'two' ? `Lượt quân ${g.turn > 0 ? 'đỏ' : 'xanh'}.` : hist.length ? 'Đến lượt bạn.' : `Chạm vào một quân ${me() > 0 ? 'đỏ' : 'xanh'} để bắt đầu.`); };
const toward = (dr, dc) => [dr < 0 ? 'lên' : dr > 0 ? 'xuống' : '', dc < 0 ? 'trái' : dc > 0 ? 'phải' : ''].filter(Boolean).join(' ');
const heading = m => m.dr && m.dc ? `chéo ${toward(m.dr, m.dc)}` : m.dr ? toward(m.dr, 0) : `sang ${toward(0, m.dc)}`;

/* ---------- Diễn một nước đi ---------- */
function pops(diff) { // số +3 hoặc −1 hiện ngay cạnh thước nghiêng
  for (const [id, d] of diff) { const e = document.createElement('div'); e.className = `pop ${id}${d < 0 ? ' minus' : ''}`; e.textContent = d > 0 ? `+${d}` : `−${-d}`; $('stage').append(e); setTimeout(() => e.remove(), 1700); }
}
async function step(m) { // trả về false nếu ván đã đổi giữa chừng
  const id = gen, p = g.b[m.from], nx = advance(g, m), lim = limitAt(g.n, g.r), a = parts(g), z = parts(nx.peak);
  const diff = Object.keys(SIDES).map(k => [k, z[k] - a[k]]).filter(d => d[1]).sort((x, y) => x[1] - y[1]);
  sel = tip = null; last = m;
  const e = men[m.from], hit = men[m.to]; men[m.from] = null; men[m.to] = e; e.style.zIndex = 2; put(e, m.to / 7 | 0, m.to % 7);
  if (hit) hit.classList.add('gone');
  cells.forEach((c, i) => { c.classList.remove('go', 'hit', 'slip', 'doom', 'sel', 'tip'); c.classList.toggle('last', i === m.from || i === m.to); });
  const line = { p, t: `${who(p)}: ${NAME[Math.abs(p)]} đi ${heading(m)}, <b>${diff.map(([k, d]) => `${SIDES[k]} ${d > 0 ? '+' : '−'}${Math.abs(d)}`).join(', ')}</b>.${m.cap ? ` Ăn ${NAME[Math.abs(m.cap)]}.` : ''}` };
  log = [...log, line].slice(-2);
  const show = () => { $('log').innerHTML = log.map(l => `<li class="${l.p > 0 ? 'r' : 'b'}"><span>${l.t}</span></li>`).join(''); };
  show(); await wait(360); if (id !== gen) return false;
  lean(nx.peak, lim); pops(diff);
  await wait(nx.slide ? 800 : 650); if (id !== gen) return false;
  if (nx.slide) {
    const s = nx.slide, old = men; men = Array(49).fill(null);
    for (const [i, y, x, fell] of s.path) { put(old[i], y, x); if (fell) old[i].classList.add('sink'); else men[y * 7 + x] = old[i]; }
    const f = s.fell.map(i => s.before[i]), r = f.filter(p => p > 0).length, b = f.length - r, to = [s.dr < 0 ? 'lên' : s.dr > 0 ? 'xuống' : '', s.dc < 0 ? 'sang trái' : s.dc > 0 ? 'sang phải' : ''].filter(Boolean).join(' và ');
    line.t += ` Bè trượt ${to}, ${f.length ? `rơi ${[r && `${r} quân đỏ`, b && `${b} quân xanh`].filter(Boolean).join(' và ')}` : 'không ai rơi'}.`;
    last = null; show(); await wait(800); if (id !== gen) return false;
  }
  if (nx.broke) {
    const f = nx.broke.fell; for (const [i] of f) { const e = men[i]; if (e) e.classList.add('sink'); men[i] = null; }
    floor({ ...nx, crack: [] }); $('raft').classList.add('jolt'); setTimeout(() => $('raft').classList.remove('jolt'), 450);
    const r = f.filter(q => q[1] > 0).length, b = f.length - r;
    line.t += ` Bè vỡ ${nx.broke.cells.length} ô${f.length ? `, rơi ${[r && `${r} quân đỏ`, b && `${b} quân xanh`].filter(Boolean).join(' và ')}` : ''}.`;
    show(); await wait(750); if (id !== gen) return false;
  }
  g = nx; delete g.peak;
  g.how = g.over === null ? '' : g.over === 0 ? 'quiet' : m.cap && Math.abs(m.cap) === 1 ? 'cap' : 'sea'; delete g.slide; delete g.broke;
  if (g.over === null && !allMoves(g).length) { g.over = -g.turn; g.how = 'stuck'; }
  build(); return true;
}
function finish() {
  const n = g.n, w = g.over, lost = w > 0 ? 'xanh' : 'đỏ';
  if (mode === 'puz') {
    if (w === 1) {
      let extra = '';
      if (puz.daily && solved.day !== puz.day && puz.day === today()) { solved = { day: puz.day, streak: solved.day === puz.day - 1 ? solved.streak + 1 : 1 }; }
      if (puz.daily) extra = ` Chuỗi hiện tại: ${streak()} ngày. Mai có câu mới.`;
      $('endT').textContent = 'Giải xong!'; $('endP').textContent = `Thuyền trưởng xanh đã ${g.how === 'cap' ? 'bị ăn' : 'rơi xuống biển'}.${extra}`; $('again').textContent = 'Câu ngẫu nhiên';
    } else { puz.fail = true; $('endT').textContent = 'Chưa đúng'; $('endP').textContent = w === -1 ? 'Máy đã hạ Thuyền trưởng đỏ. Thử nước đầu khác nhé.' : 'Máy thoát được rồi. Thử nước khác nhé.'; $('again').textContent = 'Thử lại'; }
    return;
  }
  if (mode === 'ai') stat[w * side > 0 ? 'w' : w ? 'l' : 'd']++;
  $('endT').textContent = !w ? 'Hòa' : mode === 'two' ? `Quân ${w > 0 ? 'đỏ' : 'xanh'} thắng!` : w * me() > 0 ? 'Bạn thắng!' : 'Máy thắng';
  $('endP').textContent = g.how === 'quiet' ? '40 nước liền không có quân nào bị ăn hay bị rơi.' : g.how === 'stuck' ? `Quân ${lost} không còn nước nào để đi.` : `Thuyền trưởng ${lost} đã ${g.how === 'cap' ? 'bị ăn' : 'rơi xuống biển'} sau ${n} nước.`;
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
$('use').onclick = () => {
  if (!fromCode($('code').value)) { $('codeN').textContent = 'Mã mod chưa đúng nên chưa thể bắt đầu.'; return; }
  live = { ...mod }; if (mode === 'puz') mode = 'ai'; fresh(); $('mode').scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
};

/* ---------- Cài đặt ---------- */
$('open').onclick = () => { $('shuffle').checked = set.shuffle; $('superstorm').checked = set.superstorm; $('breaks').checked = set.breaks; $('setN').textContent = ''; $('set').showModal(); };
for (const k of ['shuffle', 'superstorm', 'breaks']) $(k).onchange = e => {
  set[k] = e.target.checked;
  if (mode !== 'puz' && !hist.length && !busy) { fresh(); $('setN').textContent = 'Đã áp dụng.'; }
  else { save(); $('setN').textContent = 'Sẽ áp dụng từ ván mới.'; }
};

/* ---------- Thao tác ---------- */
$('grid').addEventListener('click', e => { const i = cells.indexOf(e.target.closest('button')); if (i >= 0) tap(i); });
const peek = e => { if (sel === null || busy) return; const i = cells.indexOf(e.target.closest('button')), m = movesFrom(g, sel).find(m => m.to === i); lean(g, limitAt(g.n, g.r), m ? play(g, m).peak : g); };
$('grid').addEventListener('pointerover', peek); $('grid').addEventListener('focusin', peek);
$('grid').addEventListener('keydown', e => { const d = { ArrowUp: -7, ArrowDown: 7, ArrowLeft: -1, ArrowRight: 1 }[e.key], i = cells.indexOf(e.target); if (!d || i < 0) return; e.preventDefault(); if (Math.abs(d) === 1 && (i / 7 | 0) !== ((i + d) / 7 | 0)) return; cells[i + d]?.focus(); });
$('mode').onclick = e => { const k = e.target.id?.slice(2); if (!['ai', 'two', 'puz'].includes(k) || k === mode) return; mode = k; puz = null; fresh(); };
$('lv').onclick = e => { if (e.target.tagName !== 'BUTTON') return; level = +e.target.id.slice(2); paint(); };
$('new').onclick = fresh; $('undo').onclick = undo; $('hint').onclick = hint;
$('side').onclick = () => { if (mode !== 'ai' || hist.length) return; side = -side; fresh(); };
$('daily').onclick = () => puzzle(true); $('random').onclick = () => puzzle(false);
$('again').onclick = () => mode === 'puz' && !puz.fail ? puzzle(false) : fresh();
$('look').onclick = () => { seen = true; $('end').hidden = true; };

/* ---------- Mở trang: tiếp tục ván đang chơi nếu có ---------- */
let s = {}; try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch {}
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
