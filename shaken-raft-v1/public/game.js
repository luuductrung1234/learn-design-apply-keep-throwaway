// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
{
const $ = id => document.getElementById(id), NAME = ['', 'Thuyền trưởng', 'Trâu', 'Vịt'], still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, still ? ms / 2 : ms));
const art = p => {
  const t = Math.abs(p), a = p > 0 ? 'var(--red)' : 'var(--blue)', d = p > 0 ? 'var(--red2)' : 'var(--blue2)';
  const fig = ['',
    `<path d="M17 47q2-13 15-13t15 13q-7 6-15 6t-15-6z" fill="#fff3da"/><circle cx="32" cy="30" r="10" fill="#f3c08e"/><path d="M32 40a10 10 0 0 0 10-10h-5q0 6-5 10z" fill="#d99a64"/><path d="M10 27Q24 18 32 6q8 12 22 21-22 7-44 0z" fill="#f4dc92"/><path d="M32 6q8 12 22 21-10 3-18 3.400 1-14-4-24.400z" fill="#cfa548"/><circle cx="28.500" cy="33" r="1.500" fill="#222"/><circle cx="35.500" cy="33" r="1.500" fill="#222"/><path d="M28 36.500q4 3 8 0" stroke="#7a3418" stroke-width="1.600" fill="none"/>`,
    `<path d="M24 25Q8 27 7 11q7 9 18 7zM40 25q16 2 17-14-7 9-18 7z" fill="#fbeecb" stroke="#8a7650" stroke-width="1"/><path d="M20 26l-9 4 9 3zM44 26l9 4-9 3z" fill="#4a5058"/><path d="M20 22q12-8 24 0 1 12-4 22-8 8-16 0-5-10-4-22z" fill="#6d757f"/><path d="M32 18q6 0 12 4 1 12-4 22-4 4-8 4z" fill="#555c66"/><ellipse cx="32" cy="43" rx="9.500" ry="6.500" fill="#c9b3a6"/><circle cx="28.500" cy="43" r="1.700" fill="#3a2a26"/><circle cx="35.500" cy="43" r="1.700" fill="#3a2a26"/><circle cx="26" cy="30" r="2.300" fill="#fff"/><circle cx="38" cy="30" r="2.300" fill="#fff"/><circle cx="26" cy="30.500" r="1.300"/><circle cx="38" cy="30.500" r="1.300"/>`,
    `<path d="M10 34q6 3 12-1 3-4 9-4h6q10 2 10 10 0 11-16 11-17 0-21-16z" fill="#fff"/><path d="M12 40q14 6 34 3-3 7-15 7-13 0-19-10z" fill="#cfd9d8"/><path d="M20 36q9-3 15 1-4 8-15-1z" fill="#dfe8e6" stroke="#a9b8b6" stroke-width="1"/><path d="M36 32q-3-6-1-11h13q2 8-3 14z" fill="#fff"/><circle cx="41" cy="19" r="9" fill="#fff"/><path d="M48 17q9 0 10 4-5 3-11 1z" fill="#ff9d1c"/><circle cx="43.500" cy="17" r="1.800"/>`][t];
  const dots = Array.from({ length: WEIGHT[t] }, (_, k) => `<circle cx="${32 + (k - (WEIGHT[t] - 1) / 2) * 7}" cy="57" r="2.500" fill="#ffd23f"/>`).join('');
  return `<svg viewBox="0 0 64 64"><ellipse cx="33" cy="36" rx="29" ry="27" fill="#0004"/><circle cx="32" cy="33" r="29" fill="${d}"/><circle cx="32" cy="32" r="26" fill="${a}"/><circle cx="32" cy="32" r="26" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.500" stroke-dasharray="4 3"/>${fig}${dots}</svg>`;
};
let g, hist, level = 1, sel = null, busy = false, gen = 0, last = null, men = [], stat = { w: 0, l: 0, d: 0 }, music = true;
try { const s = JSON.parse(localStorage.getItem('chiecbe-v1') || '{}'); if (s.stat) stat = s.stat; if (LEVELS[s.level]) level = s.level; if (s.music === false) music = false; } catch {}
const save = () => { try { localStorage.setItem('chiecbe-v1', JSON.stringify({ stat, level, music })); } catch {} };

$('grid').innerHTML = Array.from({ length: 49 }, (_, i) => `<button id="c${i}"${i % 2 ? ' class="dk"' : ''}></button>`).join('');
$('kinds').innerHTML = [[1, 'Đi một ô theo mọi hướng. Nặng 2. Mất quân này là thua.'], [2, 'Đi một ô theo mọi hướng. Nặng 3, làm bè chao mạnh nhất.'], [3, 'Đi thẳng tối đa ba ô, không đi chéo, không nhảy qua quân khác. Nặng 1.']].map(([t, s]) => `<div>${art(t)}<div style="display:block"><h3>${NAME[t]}</h3><p>${s}</p></div></div>`).join('');
const cells = [...$('grid').children], put = (e, y, x) => { e.style.transform = `translate(${x * 100}%,${y * 100}%)`; };

function lean(ns, ew, lim, pre) {
  [['pU', -ns, pre && -pre.ns], ['pD', ns, pre && pre.ns], ['pL', -ew, pre && -pre.ew], ['pR', ew, pre && pre.ew]].forEach(([id, v, q]) => {
    $(id).innerHTML = Array.from({ length: lim }, (_, k) => `<i class="${k < v && (!pre || k < q) ? 'on' : pre && k < q ? 'pre' : ''}"></i>`).join('');
    $(id).classList.toggle('full', !pre && v >= lim);
  });
  if (!pre) $('raft').style.transform = `rotateX(${-ns * 2.6}deg) rotateY(${ew * 2.6}deg)`;
}
function build() { // place every piece from the board
  $('men').innerHTML = ''; men = Array(49).fill(null);
  g.b.forEach((p, i) => { if (!p) return; const e = document.createElement('div'); e.className = 'man'; e.innerHTML = art(p); put(e, i / 7 | 0, i % 7); $('men').append(e); men[i] = e; });
}
function paint() {
  const ms = sel === null ? [] : movesFrom(g, sel), lim = limitAt(g.n);
  cells.forEach((c, i) => {
    const m = ms.find(m => m.to === i), nx = m && play(g, m), p = g.b[i];
    c.classList.toggle('last', !!last && (last.from === i || last.to === i)); c.classList.toggle('sel', sel === i);
    c.classList.toggle('go', !!m); c.classList.toggle('hit', !!(m && m.cap));
    c.classList.toggle('slip', !!(nx && nx.slide)); c.classList.toggle('doom', !!(nx && nx.over === -1));
    c.setAttribute('aria-label', `Hàng ${(i / 7 | 0) + 1}, cột ${i % 7 + 1}: ${p ? NAME[Math.abs(p)] + (p > 0 ? ' đỏ' : ' xanh') : 'trống'}${m ? ', đi được' : ''}${nx && nx.slide ? ', bè sẽ trượt' : ''}`);
  });
  lean(g.ns, g.ew, lim);
  document.body.dataset.storm = 5 - lim;
  $('seaT').textContent = `${['Biển êm', 'Biển động', 'Bão lớn'][5 - lim]}: một phía đủ ${lim} vạch là bè trượt.`;
  $('undo').disabled = busy || !hist.length;
  [0, 1, 2].forEach(k => $('lv' + k).setAttribute('aria-pressed', k === level));
  $('stat').textContent = stat.w + stat.l + stat.d ? `Bạn thắng ${stat.w}, máy thắng ${stat.l}, hòa ${stat.d}.` : '';
  $('end').hidden = g.over === null || busy;
}
const say = t => { $('say').textContent = t; };
const toward = s => [s.dr < 0 ? 'lên phía máy' : s.dr > 0 ? 'xuống phía bạn' : '', s.dc < 0 ? 'sang trái' : s.dc > 0 ? 'sang phải' : ''].filter(Boolean).join(' và ');

// Dòng chữ sau khi bè trượt.
function slideText(t, s) {
  const f = s.fell.map(i => s.before[i]), r = f.filter(p => p > 0).length, b = f.length - r;
  return `${t} Bè trượt ${toward(s)}! ${f.length ? `Rơi xuống biển: ${[r && `${r} quân đỏ`, b && `${b} quân xanh`].filter(Boolean).join(', ')}.` : 'Không quân nào rơi.'}`;
}
function slideMen(s) {
  const old = men; men = Array(49).fill(null);
  old.forEach((e, i) => { if (!e) return; const y = (i / 7 | 0) + s.dr, x = i % 7 + s.dc; put(e, y, x); if (s.fell.includes(i)) e.classList.add('sink'); else men[y * 7 + x] = e; });
}
function showEnd(m) { // ván vừa kết thúc: ghi tỉ số và nói lý do
  stat[g.over > 0 ? 'w' : g.over < 0 ? 'l' : 'd']++; save();
  const cap = Math.abs(m.cap) === 1, captain = g.over > 0 ? 'xanh' : 'đỏ';
  $('endT').textContent = g.over > 0 ? 'Bạn thắng!' : g.over < 0 ? 'Máy thắng' : 'Hòa';
  $('endP').textContent = g.over === 0 ? '40 nước liền không có quân nào bị ăn hay bị rơi.' : cap ? `Thuyền trưởng ${captain} đã bị ăn sau ${g.n} nước.` : `Thuyền trưởng ${captain} đã rơi xuống biển sau ${g.n} nước.`;
}
async function step(m) { // animate one move; false if a new game started meanwhile
  const id = gen, p = g.b[m.from], nx = play(g, m), lim = limitAt(g.n), who = p > 0 ? 'Bạn' : 'Máy';
  sel = null; last = m;
  const e = men[m.from], hit = men[m.to]; men[m.from] = null; men[m.to] = e; e.style.zIndex = 2; put(e, m.to / 7 | 0, m.to % 7);
  if (hit) hit.classList.add('gone');
  cells.forEach((c, i) => { c.classList.remove('go', 'hit', 'slip', 'doom', 'sel'); c.classList.toggle('last', i === m.from || i === m.to); });
  const t = `${who} đi ${NAME[Math.abs(p)]}${m.cap ? `, ăn ${NAME[Math.abs(m.cap)]}` : ''}.`; say(t);
  await wait(340); if (id !== gen) return false;
  lean(nx.peak.ns, nx.peak.ew, lim);
  await wait(nx.slide ? 520 : 200); if (id !== gen) return false;
  if (nx.slide) {
    slideMen(nx.slide); say(slideText(t, nx.slide));
    last = null;
    await wait(780); if (id !== gen) return false;
  }
  g = nx;
  if (g.over !== null) showEnd(m);
  build(); return true;
}
async function machine() {
  const id = gen; busy = true; paint(); await wait(350); if (id !== gen) return;
  const m = choose(g, ...LEVELS[level]);
  if (m && !await step(m)) return;
  busy = false; paint();
}
async function mine(m) {
  hist.push({ g, last }); busy = true; $('undo').disabled = true;
  if (!await step(m)) return;
  busy = false; paint(); if (g.over === null) machine();
}
function tap(i) {
  if (busy || g.over !== null) return;
  const m = sel !== null && movesFrom(g, sel).find(m => m.to === i);
  if (m) return mine(m);
  sel = g.b[i] > 0 && sel !== i ? i : null; paint();
  if (sel !== null) { const t = g.b[i], slip = movesFrom(g, i).some(m => play(g, m).slide); say(`${NAME[t]}, nặng ${WEIGHT[t]}. Chọn ô có dấu đỏ để đi.${slip ? ' Ô có dấu sóng sẽ làm bè trượt.' : ''}`); }
}
function fresh() { gen++; g = newGame(); hist = []; sel = last = null; busy = false; build(); paint(); say('Đến lượt bạn. Chạm vào một quân đỏ để bắt đầu.'); }
function undo() { if (busy || !hist.length) return; const h = hist.pop(); gen++; if (g.over !== null) { stat[g.over > 0 ? 'w' : g.over < 0 ? 'l' : 'd']--; save(); } g = h.g; last = h.last; sel = null; build(); paint(); say('Đã quay lại. Đến lượt bạn.'); }

$('grid').addEventListener('click', e => { const i = cells.indexOf(e.target.closest('button')); if (i >= 0) tap(i); });
const peek = e => { if (sel === null || busy) return; const i = cells.indexOf(e.target.closest('button')), m = movesFrom(g, sel).find(m => m.to === i); lean(g.ns, g.ew, limitAt(g.n), m ? play(g, m).peak : { ns: g.ns, ew: g.ew }); };
$('grid').addEventListener('pointerover', peek); $('grid').addEventListener('focusin', peek);
$('grid').addEventListener('keydown', e => { const d = { ArrowUp: -7, ArrowDown: 7, ArrowLeft: -1, ArrowRight: 1 }[e.key], i = cells.indexOf(e.target); if (!d || i < 0) return; e.preventDefault(); if (Math.abs(d) === 1 && (i / 7 | 0) !== ((i + d) / 7 | 0)) return; cells[i + d]?.focus(); });
$('new').onclick = $('again').onclick = fresh; $('undo').onclick = undo;
$('lv').onclick = e => { const k = +e.target.id?.slice(2); if (e.target.tagName === 'BUTTON') { level = k; save(); paint(); say(`Máy chơi ở mức ${e.target.textContent}.`); } };

$('open').onclick = () => { $('music').checked = music; $('set').showModal(); };
$('music').onchange = e => { music = e.target.checked; GameMusic.set(music); save(); };

GameMusic.set(music); fresh();
}
