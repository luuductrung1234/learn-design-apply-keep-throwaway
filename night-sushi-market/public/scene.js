// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Cảnh nền: chợ đêm bên bãi biển. Sóng xô vào bờ, đèn lồng đung đưa, khách đi dưới mái che, chủ quán vẫy tay mời.
// Vẽ bằng mã lên một canvas nhỏ rồi phóng to theo số nguyên. Chỉ để ngắm, không đụng tới ván chơi.
(function (root) {
  const FPS = 12, INK = '#2b1730', ROOF = 84, GAP = 40, STEP = ROOF + GAP; // bề ngang một mái che và khoảng trống nhìn ra biển
  const LAMP = ['#ff6b57', '#ffb347', '#3ec9b4'], CLOTH = [['#e2504a', '#a8323f'], ['#2fa596', '#1f6f70'], ['#e8932f', '#b0602a']], CREAM = ['#fbe9cc', '#cdb0a4'];
  let view, ctx, bubbles, W = 0, H = 0, S = 4, G = 0, Z = 0, far, mid, near, roofs = [], stalls = [], crowd = [], now = 0, last = 0, still = true, playing = false, nextCall = 2;

  /* ---------- Bút vẽ ---------- */
  const layer = (w, h, paint) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); paint(pen(c.getContext('2d')), c); return c; };
  const pen = x => {
    const box = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(Math.round(px), Math.round(py), w, h); };
    const oval = (cx, cy, rx, ry, col) => { for (let j = Math.floor(cy - ry); j <= cy + ry; j++) for (let i = Math.floor(cx - rx); i <= cx + rx; i++) if (((i - cx) / rx) ** 2 + ((j - cy) / ry) ** 2 <= 1) { const c = typeof col === 'function' ? col(i, j) : col; if (c) box(i, j, 1, 1, c); } };
    return { x, box, oval };
  };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], grain = (i, j) => (BAYER[(j & 3) * 4 + (i & 3)] + .5) / 16; // chấm xen kẽ để chuyển màu kiểu pixel
  const ramp = (list, k, i, j) => list[Math.max(0, Math.min(list.length - 1, Math.floor(k * (list.length - 1) + grain(i, j))))];
  const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const outline = (c, { x, box }) => { const { width: w, height: h } = c, d = x.getImageData(0, 0, w, h).data, on = (i, j) => i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4 + 3] > 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!on(i, j) && (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1))) box(i, j, 1, 1, INK); };

  /* ---------- Hình nhỏ ---------- */
  const lamp = (r, col) => layer(r * 2 + 3, r * 2 + 6, ({ box, oval }) => { const m = r + 1; oval(m, m + 2, r + .4, r + .4, i => Math.abs(i - m) < 1 ? '#fff3c4' : Math.abs(i - m) < r * .6 ? '#ffd98a' : col); for (let j = 3; j < r * 2 + 2; j += 3) box(m - r + 1, j + 1, r * 2 - 1, 1, col); box(m - 1, 0, 3, 2, INK); box(m - 1, r * 2 + 3, 3, 1, INK); box(m, r * 2 + 4, 1, 2, '#ffd23f'); });
  const glow = (r, col, power) => layer(r * 2, r * 2, ({ x, box }) => { for (let j = 0; j < r * 2; j++) for (let i = 0; i < r * 2; i++) { const k = 1 - Math.hypot(i - r + .5, j - r + .5) / r; if (k > 0) { x.globalAlpha = Math.round(k * k * 6 + grain(i, j) - .5) / 6 * power; box(i, j, 1, 1, col); } } });
  const LAMPS = LAMP.map(c => lamp(4, c)), BULBS = LAMP.map(c => lamp(3, c)), HALO = glow(20, '#ff9c4a', .5), SMALL = glow(12, '#ffb55c', .4);

  // Khách: da, tóc, áo, quần hoặc váy, kiểu đầu, đồ cầm tay, trẻ em.
  const GUEST = [['#f0c49c', '#3a2233', '#ff8a7a', '#38406e', 'long', 'cup'], ['#d9a273', '#241a2c', '#4fb7c9', '#2d2a4a', 'short', ''], ['#eebb90', '#6a3b2c', '#ffd23f', '#7a4f8f', 'bun', 'skewer'], ['#c58b60', '#2b1f33', '#e8e2f2', '#4a5a86', 'cap', 'bag'], ['#e8b48c', '#d9dbe6', '#8a6bb8', '#3b2f4c', 'non', 'bag'], ['#f3cba5', '#4a2b3f', '#6cc48d', '#c65a78', 'long', ''], ['#b97f56', '#1f1a26', '#ff9d4c', '#33406b', 'short', 'skewer'], ['#f0c49c', '#a34a2c', '#7db8f0', '#e0d3e6', 'bun', 'cup'], ['#efc7a2', '#3a2233', '#ff6b57', '#355c8a', 'cap', 'lamp', 1], ['#d9a273', '#2b1f33', '#a8dc5a', '#5a3a6e', 'bun', 'lamp', 1]];
  function legs(box, { open, f, hip, low }) {
    if (!open) { box(9, hip, 5, 32 - hip, low); box(9, 31, 6, 1, '#fff1d6'); return; }
    box(7, hip, 3, 32 - hip, f ? low : INK); box(13, hip, 3, 32 - hip, f ? INK : low); box(7, 31, 4, 1, '#fff1d6'); box(13, 31, 4, 1, '#fff1d6');
  }
  const HAIR = { // kiểu đầu
    short() {},
    long: ({ box }, { y, hair }) => box(7, y + 3, 3, 9, hair),
    bun: ({ box }, { y, hair }) => box(7, y - 3, 5, 3, hair),
    cap: ({ box }, { y, top }) => { box(8, y - 1, 8, 3, top); box(15, y + 1, 4, 1, top); },
    non: ({ box }, { y }) => { for (let j = 0; j < 5; j++) box(11 - j * 1.6, y - 3 + j, 2 + Math.round(j * 3.2), 1, j === 4 ? '#c99b52' : '#f1d78a'); }, // nón lá
  };
  const ITEMS = { // đồ cầm tay
    bag: ({ box }, neck) => { box(6, neck + 4, 4, 5, '#c9743a'); box(7, neck + 2, 1, 2, '#c9743a'); },
    cup: ({ box }, neck) => { box(18, neck - 2, 3, 4, '#eaf6f4'); box(19, neck - 4, 1, 2, '#ff6b57'); },
    skewer: ({ box }, neck) => { box(18, neck - 6, 1, 8, '#e8c9a0'); box(17, neck - 6, 3, 2, '#ff9fb0'); box(17, neck - 3, 3, 2, '#8a4a2c'); },
    lamp: ({ box, oval }, neck) => { box(18, neck - 3, 1, 4, '#c9946a'); oval(19, neck + 3, 2, 2, '#ffd98a'); },
  };
  function arms(box, { f, item, neck, tall, top, skin }) {
    if (item && item !== 'bag') { box(14, neck + 2, 4, 2, top); box(17, neck + 1, 2, 2, skin); return; }
    const arm = [14, 11, 8, 11][f]; box(arm, neck + 1, 2, tall - 4, '#0003'); box(arm, neck + tall - 3, 2, 2, skin);
  }
  function guest([skin, hair, top, low, style, item, kid], f) { // f: 0 và 2 là bước, 1 và 3 là khép chân
    return layer(24, 34, (g, c) => {
      const { box, oval } = g, leg = kid ? 4 : 7, tall = kid ? 6 : 9, open = f % 2 === 0, hip = 32 - leg + (open ? 1 : 0), neck = hip - tall, y = neck - 8, dress = style === 'long' || style === 'bun';
      legs(box, { open, f, hip, low });
      box(8, neck, 8, tall, top); box(8, neck, 2, tall, '#0002'); if (dress) { box(8, hip - 3, 8, 3, low); box(7, hip - 1, 10, 2, low); }
      oval(11.5, y + 4, 4.6, 4.4, skin); box(8, y, 8, 3, hair); box(7, y + 1, 3, 5, hair); box(14, y + 4, 1, 2, INK); box(13, y + 6, 2, 1, '#e88a7a');
      HAIR[style](g, { y, hair, top });
      arms(box, { f, item, neck, tall, top, skin });
      ITEMS[item]?.(g, neck);
      outline(c, g);
    });
  }
  const GUESTS = GUEST.map(l => [0, 1, 2, 3].map(f => guest(l, f)));

  // Chủ quán đứng sau quầy: 0 đứng nghỉ, 1 và 2 là hai nhịp vẫy tay.
  const KEEPER = [['#f0c49c', '#2b1f33', '#31508f', '#fff1d6'], ['#d9a273', '#241a2c', '#a8323f', '#ffd23f'], ['#eebb90', '#5a3226', '#2f7a50', '#ff8a7a'], ['#c58b60', '#d9dbe6', '#4a5a86', '#e2504a'], ['#f3cba5', '#3a2233', '#7a4f8f', '#a8dc5a'], ['#e8b48c', '#1f1a26', '#c9743a', '#7db8f0']];
  const KEEPERS = KEEPER.map(([skin, hair, top, band]) => [0, 1, 2].map(f => layer(26, 28, (g, c) => {
    const { box, oval } = g; box(7, 16, 12, 11, top); box(9, 18, 8, 9, '#fff1d6'); oval(12.5, 10, 5, 5.2, skin); box(8, 4, 10, 4, hair); box(7, 6, 2, 5, hair); box(17, 6, 2, 5, hair); box(7, 7, 12, 2, band);
    box(10, 11, 1, 2, INK); box(15, 11, 1, 2, INK); box(9, 13, 1, 1, '#e88a7a'); box(16, 13, 1, 1, '#e88a7a'); if (f) box(12, 13, 2, 2, '#8f2f3f'); else box(12, 14, 2, 1, '#8f2f3f');
    box(5, 17, 3, 7, top); if (f) { box(18, 14, 3, 5, top); box(f === 1 ? 19 : 21, 9, 3, 6, top); box(f === 1 ? 19 : 22, 6, 3, 3, skin); } else box(18, 17, 3, 7, top); outline(c, g);
  })));
  const CALLS = [['Sushi tươi đây!', 'Mời ghé quán em!'], ['Đồ nướng nóng hổi!', 'Thơm lắm, thử đi!'], ['Trà đá mát lạnh đây!', 'Khát không, ghé uống!'], ['Cá mới lên bờ đây!', 'Tôm cá tươi rói!'], ['Canh nóng đây!', 'Vào ngồi cho ấm!'], ['Bánh mochi đây!', 'Mua hai tặng một!']];

  // Đồ bày trên quầy, theo từng loại quán. (x, y) là góc trái mặt quầy.
  const GOODS = [
    ({ box }, x, y) => { for (let i = 0; i < 5; i++) { box(x + 3 + i * 7, y - 2, 5, 2, '#fff8ea'); box(x + 3 + i * 7, y - 4, 5, 2, ['#ff8a4c', '#ff7d8f', '#ffd23f'][i % 3]); } },
    ({ box }, x, y) => { box(x + 3, y - 3, 32, 3, '#3a2a38'); for (let i = 0; i < 10; i++) box(x + 4 + i * 3, y - 1, 2, 1, i % 2 ? '#ff6b3a' : '#ffb347'); for (let i = 0; i < 7; i++) { box(x + 5 + i * 4, y - 6, 1, 3, '#e8c9a0'); box(x + 4 + i * 4, y - 5, 3, 2, i % 2 ? '#c9743a' : '#ff9fb0'); } },
    ({ box }, x, y) => { for (let i = 0; i < 6; i++) { box(x + 3 + i * 6, y - 6, 4, 6, ['#ff9fb0', '#a8dc5a', '#ffd23f', '#7db8f0'][i % 4]); box(x + 3 + i * 6, y - 6, 4, 1, '#ffffff'); box(x + 5 + i * 6, y - 9, 1, 3, '#fff1d6'); } },
    ({ box }, x, y) => { box(x + 2, y - 2, 34, 2, '#cfeaf5'); for (let i = 0; i < 12; i++) box(x + 2 + i * 3, y - 3, 2, 1, '#eaf9ff'); for (let i = 0; i < 4; i++) { const c = ['#7db8f0', '#ff8a7a'][i % 2]; box(x + 5 + i * 8, y - 5, 5, 2, c); box(x + 10 + i * 8, y - 6, 1, 4, c); box(x + 5 + i * 8, y - 5, 1, 1, INK); } },
    ({ box }, x, y) => { box(x + 4, y - 7, 12, 7, '#6d6a85'); box(x + 3, y - 8, 14, 2, '#a5a3bd'); for (let i = 0; i < 3; i++) { box(x + 20 + i * 6, y - 3, 5, 3, '#e2504a'); box(x + 20 + i * 6, y - 4, 5, 1, '#fff1d6'); } },
    ({ oval }, x, y) => { for (let i = 0; i < 6; i++) oval(x + 5 + i * 6, y - 2, 2.4, 2.2, ['#ff9fb0', '#fff8ea', '#a8dc5a'][i % 3]); for (let i = 0; i < 3; i++) oval(x + 11 + i * 6, y - 5, 2.4, 2.2, ['#fff8ea', '#a8dc5a', '#ff9fb0'][i]); },
  ];

  /* ---------- Dựng cảnh theo cỡ màn hình ---------- */
  function build() {
    S = Math.max(2, Math.round(innerHeight / 200)); W = Math.ceil(innerWidth / S); H = Math.ceil(innerHeight / S); view.width = W; view.height = H; view.style.width = W * S + 'px'; view.style.height = H * S + 'px'; ctx = view.getContext('2d');
    // Khi chơi trên màn hình ngang, bảng dưới đáy che 160px, nên nâng cả khu chợ lên phía trên nó.
    const lift = playing && matchMedia('(min-width:900px) and (min-height:600px) and (orientation:landscape)').matches ? Math.round(160 / S) - 7 : 0;
    G = H - 42 - lift; Z = G - 98;
    const first = Math.round(W / 2 - ROOF / 2) - Math.ceil((W / 2 + ROOF) / STEP) * STEP; roofs = []; stalls = [];
    for (let x = first, i = 0; x < W + GAP; x += STEP, i++) { roofs.push({ x, hue: i % 3 }); for (const k of [0, 1]) stalls.push({ x: x + 3 + k * 40, kind: (i * 2 + k) % 6, until: 0 }); }
    far = layer(W, H, paintFar); mid = layer(W, H, paintMid); near = layer(W, H, paintNear);
    const n = Math.max(4, Math.min(22, Math.round(W / 20))), r = dice(41); if (crowd.length !== n) crowd = Array.from({ length: n }, (_, i) => ({ x: (i + r()) / n * (W + 40) - 20, lane: Math.floor(r() * 5), dir: r() < .5 ? -1 : 1, pace: 6 + r() * 8, who: i % GUEST.length, stop: 0, seen: -1 })); crowd.sort((a, b) => a.lane - b.lane);
  }
  const moon = () => [Math.round(W * .15) + 4, Math.max(13, Math.round(Z * .5))], shore = () => Z + 54;

  function paintFar({ x, box, oval }) { // trời, biển, bãi cát, mặt sàn gỗ
    const r = dice(77), [mx, my] = moon();
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      let c; if (j < Z) c = ramp(['#120b2a', '#1a1238', '#271a4b', '#3d255f', '#5f3468', '#8a4a68'], Math.max(0, 1 - (Z - j) / 80), i, j);
      else if (j < shore()) c = ramp(['#1a2a5c', '#1c3a6c', '#1f4f7c', '#2a6c8c'], (j - Z) / 54, i, j);
      else if (j < G) c = ramp(['#7a5f74', '#8c6c78', '#a07a78'], (j - shore()) / (G - shore()), i, j);
      else c = (j - G) % 7 === 0 ? '#32202f' : (i + Math.floor((j - G) / 7) * 23) % 46 === 0 ? '#3b2535' : ramp(['#5d3a44', '#50323f', '#452b3a'], (j - G) / 42, i, j);
      box(i, j, 1, 1, c);
    }
    for (let k = 0; k < W * Z / 130; k++) box(r() * W, r() * (Z - 12), 1, 1, r() < .3 ? '#ffe9c4' : '#8f86c4');
    x.save(); x.beginPath(); x.rect(0, 0, W, Math.max(0, Z)); x.clip(); // trăng luôn ở trên đường chân trời
    x.drawImage(glow(26, '#ffe9b8', .55), mx - 26, my - 26); oval(mx, my, 8.4, 8.4, (i, j) => (i - mx) * .8 + (j - my) > 7 ? '#e8cf9c' : '#fff3cf'); box(mx - 4, my - 3, 3, 2, '#ecd6a4'); box(mx + 1, my + 2, 3, 2, '#ecd6a4'); box(mx + 2, my - 5, 2, 1, '#ecd6a4'); x.restore();
    // Mũi đất xa, vài ánh đèn và ngọn hải đăng.
    const cape = Math.round(W * .7); for (let i = cape; i < W; i++) { const h = Math.round(Math.min(10, (i - cape) * .22) + 2 * Math.sin(i * .19) + 1.5 * Math.sin(i * .07)); if (h > 0) { box(i, Z - h, 1, h, '#2a1b46'); if (hash(i, 3) < .12 && h > 4) box(i, Z - 3, 1, 1, '#ffcf87'); } }
    box(cape + 16, Z - 17, 3, 12, '#d9cbe0'); box(cape + 16, Z - 13, 3, 2, '#e2504a'); box(cape + 15, Z - 19, 5, 2, '#5a3a6e'); box(cape + 16, Z - 19, 3, 1, '#ffe9a0');
    for (let k = 0; k < W; k++) box(r() * W, shore() + 6 + r() * (G - shore() - 6), 1, 1, r() < .5 ? '#c79c8c' : '#66506a');
  }
  function paintMid({ box, oval }) { // dừa và thuyền thúng trên bãi, phần sau lưng chủ quán, ánh đèn đổ xuống sàn
    roofs.forEach(({ x: a }, i) => { // khoảng trống giữa hai mái: lần lượt cây dừa và thuyền thúng
      const cx = a + ROOF + GAP / 2, y = G - 6;
      if (i % 2) {
        const tx = cx - 5, ty = y - 80; for (let j = 0; j < 80; j++) box(cx + 6 - (j / 80) ** 2 * 11, y - j, j < 10 ? 4 : 3, 1, j % 5 ? '#6b4650' : '#3f2836');
        for (const [vx, vy, n] of [[-1, -.5, 18], [-1, .1, 17], [-.6, .7, 13], [1, -.5, 18], [1, .1, 17], [.6, .7, 13], [-.4, -1, 13], [.4, -1, 13]]) for (let k = 0; k < n; k++) { const px = tx + 1 + vx * k, py = ty + vy * k * .7 + k * k * .045; box(px, py, 2, 1, '#4fa07a'); box(px, py + 1, 1, k > 2 && k < n - 2 ? 2 + k % 2 * 2 : 1, k % 2 ? '#1f5a4c' : '#2f7a5c'); }
        box(tx - 1, ty + 2, 3, 3, '#7a4a2c'); box(tx + 3, ty + 3, 3, 3, '#a06a3c');
      } else { oval(cx, y - 4, 13, 6, (p, q) => q < y - 5 ? null : (p + q) % 3 ? '#a8703f' : '#7d4f30'); oval(cx, y - 6, 13, 3, '#4a2c30'); oval(cx, y - 6, 13, 3, (p, q) => ((p - cx) / 11) ** 2 + ((q - y + 6) / 2) ** 2 > 1 ? '#d99e5e' : null); for (let k = 0; k < 17; k++) box(cx - 4 + k, y - 6 - k * .5, 2, 1, '#c98d5a'); box(cx + 11, y - 17, 5, 3, '#c98d5a'); }
    });
    roofs.forEach(({ x: a }) => { oval(a + ROOF / 2, G + 16, 50, 17, (i, j) => { const k = 1 - Math.hypot((i - a - ROOF / 2) / 50, (j - G - 16) / 17); return k > grain(i, j) * .9 ? (j - G) % 7 === 0 ? '#7d4a42' : '#a5684c' : null; }); for (const p of [2, 41, 80]) box(a + p, G - 56, 2, 58, '#5b3340'); });
    stalls.forEach(({ x: a, kind }) => {
      for (let j = G - 55; j < G - 18; j++) for (let i = a - 3; i < a + 41; i++) box(i, j, 1, 1, ramp(['#3a1f35', '#5a2f3c', '#8a4c42', '#c07a4c'], 1 - Math.hypot((i - a - 19) / 24, (j - G + 40) / 26), i, j));
      for (const s of [0, 1]) { box(a + 1 + s * 27, G - 34, 9, 1, '#e0a066'); for (let i = 0; i < 3; i++) box(a + 2 + s * 27 + i * 3, G - 37 - (i + kind) % 2, 2, 3 + (i + kind) % 2, ['#7db8f0', '#ffd23f', '#ff9fb0', '#a8dc5a'][(i + kind + s) % 4]); }
    });
  }
  function paintNear(g) { // quầy hàng, mái che
    const { box, oval, x } = g;
    stalls.forEach(({ x: a, kind }) => {
      const [c, d] = CLOTH[kind % 3]; box(a, G - 17, 38, 20, d); box(a, G - 14, 38, 14, c); box(a, G - 20, 38, 3, '#e0a066'); box(a, G - 18, 38, 1, '#8f5a40'); box(a - 1, G - 20, 1, 4, INK); box(a + 38, G - 20, 1, 4, INK); box(a, G + 2, 38, 1, INK);
      for (let i = 0; i < 38; i += 1) box(a + i, G - 3 + Math.round(Math.sin(i / 3)), 1, 1, CREAM[0]); oval(a + 19, G - 9, 4.4, 4.4, CREAM[0]); [() => { oval(a + 19, G - 9, 2.6, 1.6, d); box(a + 21, G - 11, 1, 4, d); }, () => { box(a + 19, G - 12, 1, 6, d); box(a + 17, G - 11, 5, 1, d); box(a + 17, G - 8, 5, 1, d); }, () => { box(a + 17, G - 11, 4, 4, d); box(a + 21, G - 10, 1, 2, d); }][kind % 3]();
      GOODS[kind](g, a, G - 20);
    });
    roofs.forEach(({ x: a, hue }) => {
      const [c, d] = CLOTH[hue], top = G - 74;
      for (let j = 0; j < 19; j++) { const inset = Math.round((18 - j) * .45), l = a - 3 + inset, w = ROOF + 6 - inset * 2; for (let i = 0; i < w; i++) { const band = Math.floor(i / w * 12) % 2; box(l + i, top + j, 1, 1, j === 0 ? INK : 1 - j / 14 > grain(i, j) ? band ? CREAM[1] : d : band ? CREAM[0] : c); } box(l - 1, top + j, 1, 1, INK); box(l + w, top + j, 1, 1, INK); }
      for (let i = 0; i < 12; i++) { const l = a - 3 + Math.round(i * 7.5), w = Math.round((i + 1) * 7.5) - Math.round(i * 7.5), k = i % 2 ? CREAM : [c, d]; box(l, top + 19, w, 2, k[0]); box(l + 1, top + 21, w - 2, 1, k[1]); box(l + 1, top + 22, w - 2, 1, INK); box(l, top + 21, 1, 1, INK); box(l + w - 1, top + 21, 1, 1, INK); }
      x.globalAlpha = .3; box(a, G - 51, ROOF, 2, INK); x.globalAlpha = 1;
    });
  }

  /* ---------- Vẽ từng khung hình ---------- */
  function drawSea(box, t, mx) { // gợn sóng, càng gần bờ càng dài
    for (let j = 2; j < 52; j += 2) {
      const gap = 16 + j * .7, len = 2 + j / 7, run = hash(j, 5) * gap + t * (1 + j * .07) * (j % 4 ? 1 : -1), row = Math.floor(run / gap); for (let i = -1; i < W / gap + 1; i++) if (hash(i - row, j) < .55) box(i * gap + run - row * gap, Z + j, Math.round(len), 1, j < 14 ? '#3a5a92' : j < 28 ? '#3f82a4' : '#5fb0b8');
      const wide = 2 + j * .22, sway = Math.sin(t * 1.6 + j * 1.9) * wide * .5; if (hash(j, Math.floor(t * 2.5)) < .8) box(mx - wide / 2 + sway, Z + j, Math.round(wide), 1, j % 4 ? '#ffe9b8' : '#c9b8b0'); // vệt trăng
    }
  }
  function drawBreakers(box, t) { // con sóng bạc đầu lăn vào bờ
    for (let k = 0; k < 3; k++) {
      const p = (t / 8 + k / 3) % 1, y = Z + 18 + p * p * 35; for (let i = 0; i < W; i += 2) { const h = Math.sin(i * .05 + k * 2) * 1.6 + Math.sin(i * .13 + k) * .8; if (hash(i >> 3, k + Math.floor(t / 8 + k / 3) * 7) < .3 + p * .65) { box(i, y + h, 2, p > .55 ? 2 : 1, p > .3 ? '#e4f4f2' : '#8fc6cf'); box(i, y + h + (p > .55 ? 2 : 1), 2, 1, '#1f4f74'); } }
    }
  }
  function drawEdge(box, t, edge) { // mép nước liếm lên cát rồi rút xuống, để lại cát ướt
    for (let i = 0; i < W; i++) {
      const base = Math.sin(i * .045) * 2 + Math.sin(i * .15 + t * .5) * .8, y = Math.round(edge + 3 + base + 5 * Math.sin(t * .78)), wet = Math.round(edge + 9 + base); if (y < wet) box(i, y, 1, wet - y, '#5b4a66'); box(i, edge - 4, 1, Math.max(0, y - edge + 4), '#3f8c9c'); box(i, y - 1, 1, 2, '#f2fbf8'); if (hash(i >> 1, 9) < .55) box(i, y - 4, 1, 1, '#bfe6e4');
    }
  }
  function draw() {
    const t = now, { box } = pen(ctx), [mx] = moon(), edge = shore(); ctx.drawImage(far, 0, 0);
    for (let k = 0; k < W * Z / 900; k++) if (Math.sin(t * 1.5 + k * 2.3) > .75) box(hash(k, 1) * W, hash(k, 2) * Math.max(1, Z - 14), 1, 1, '#fff8e0'); // sao nhấp nháy
    if (t % 6 < 3) { ctx.globalAlpha = .5 * Math.sin(t % 6 / 3 * Math.PI); ctx.drawImage(SMALL, Math.round(W * .7) + 5, Z - 31); ctx.globalAlpha = 1; } // hải đăng
    drawSea(box, t, mx);
    [[.32, 9, .5], [.55, 5, 1.7], [.9, 12, 3.1]].forEach(([p, dy, ph]) => { const bx = Math.round((p * W + t * .5) % (W + 30) - 10), by = Z + dy + Math.round(Math.sin(t * .9 + ph)); box(bx, by, 11, 2, '#2a1526'); box(bx + 1, by + 2, 9, 1, '#1a0e22'); box(bx + 3, by - 3, 4, 3, '#5a3a4c'); box(bx + 8, by - 5, 1, 5, '#2a1526'); box(bx + 7, by - 6, 3, 2, '#fff0b0'); ctx.drawImage(SMALL, bx - 4, by - 17); for (let q = 4; q < 9; q += 2) box(bx + 7 + Math.sin(t * 2 + q), by + q, 3, 1, '#ffcf87'); }); // thuyền câu
    drawBreakers(box, t);
    drawEdge(box, t, edge);
    ctx.drawImage(mid, 0, 0);
    stalls.forEach(({ x, kind, until }, k) => { const f = until > t ? 1 + Math.floor(t * 4) % 2 : 0; ctx.drawImage(KEEPERS[(kind + (k >> 2)) % 6][f], x + 6, G - 45 + (Math.sin(t * 1.4 + k * 2) > .4 ? 1 : 0)); });
    ctx.drawImage(near, 0, 0);
    stalls.forEach(({ x, kind }, k) => { if (kind === 1 || kind === 4) for (let i = 0; i < 6; i++) { const p = (t * .35 + i / 6 + k * .13) % 1; ctx.globalAlpha = .4 * (1 - p); box(x + (kind === 1 ? 20 : 9) + Math.sin(p * 6 + i) * 3, G - 28 - p * 20, 2 + p * 2, 2 + p * 2, '#fff1d6'); ctx.globalAlpha = 1; } }); // khói bếp
    roofs.forEach(({ x }, i) => {
      const a = x + ROOF + 2, w = GAP - 4, dip = u => G - 60 + 4 * 6 * u * (1 - u); for (let k = 0; k <= w; k++) box(a + k, dip(k / w), 1, 1, '#1a0e22'); [.2, .5, .8].forEach((u, k) => hang(BULBS[(i + k) % 3], SMALL, [a + u * w, dip(u)], 1, i * 1.9 + k * 1.1));
      [8, 42, 76].forEach((p, k) => hang(LAMPS[(i + k * 2) % 3], HALO, [x + p, G - 52], 3, i * 2.3 + k * .9));
    });
    for (const c of crowd) { const y = G + 9 + c.lane * 5, f = c.stop > t ? 1 : Math.floor(t * c.pace * .45 + c.who) % 4; ctx.globalAlpha = .35; box(c.x - 6, y - 1, 13, 2, '#1a0e22'); ctx.globalAlpha = 1; ctx.save(); ctx.translate(Math.round(c.x), 0); ctx.scale(c.dir, 1); ctx.drawImage(GUESTS[c.who][f], -12, y - 32); ctx.restore(); }
    roofs.forEach(({ x }) => [-2, ROOF].forEach(p => { box(x + p - 1, G - 54, 4, 88, INK); box(x + p, G - 54, 2, 87, '#8f5a48'); box(x + p, G - 54, 1, 87, '#c98d5a'); })); // cột trước, che khách đi phía sau
  }
  function hang(pic, halo, [x, y], cord, phase) { // đèn treo đung đưa theo gió: càng xuống dưới càng lệch nhiều
    const gust = 1 + .5 * Math.sin(now * .23 + x * .01), a = (still ? .12 : .22 * Math.sin(now * 1.7 + phase) * gust), { width: w, height: h } = pic, cut = h >> 1, left = Math.round(x - w / 2), dx = d => Math.round(a * d);
    ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(halo, left + (w >> 1) - halo.width / 2 + dx(cord + cut), Math.round(y) + cord + cut - halo.height / 2); ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = INK; for (let j = 0; j < cord; j++) ctx.fillRect(Math.round(x) + dx(j) - 1, Math.round(y) + j, 1, 1);
    for (let j = 0; j < h; j++) ctx.drawImage(pic, 0, j, w, 1, left + dx(cord + j), Math.round(y) + cord + j, w, 1); // lệch từng hàng một nên đèn nghiêng đều, không gãy khúc
  }

  /* ---------- Chuyển động ---------- */
  function move(dt) {
    for (const c of crowd) {
      if (c.stop > now) continue; c.x += c.dir * c.pace * dt; if (c.x < -16 || c.x > W + 16) { c.dir = c.x < 0 ? 1 : -1; c.who = Math.floor(Math.random() * GUEST.length); c.lane = Math.floor(Math.random() * 5); c.seen = -1; crowd.sort((a, b) => a.lane - b.lane); }
      const k = stalls.findIndex(s => Math.abs(s.x + 19 - c.x) < 2); if (k >= 0 && k !== c.seen) { c.seen = k; if (Math.random() < .3) c.stop = now + 2 + Math.random() * 3; } // dừng lại xem hàng
    }
    if (now > nextCall) { nextCall = now + 2.5 + Math.random() * 2.5; call(); }
  }
  const OPEN = 'html,body,main,#title,#game,#result,#top,#opps'; // chỗ trống, không có ô nào của trò chơi đè lên
  function call() { // một chủ quán đang nhìn thấy được cất tiếng mời
    if (document.querySelector('dialog[open]')) return; const free = [];
    for (const s of stalls) {
      if (s.until > now) continue; const text = CALLS[s.kind][Math.random() * 2 | 0], w = text.length * 8.5 + 20, x = Math.max(4, Math.min(innerWidth - w - 4, (s.x + 19) * S - w / 2)), y = (G - 45) * S - 24; if (Math.abs(x + w / 2 - (s.x + 19) * S) > w / 2) continue;
      if ([[x, y], [x + w, y], [x, y + 28], [x + w, y + 28], [x + w / 2, y + 28], [(s.x + 19) * S, (G - 32) * S]].every(([a, b]) => { const e = document.elementFromPoint(a, b); return e && e.matches(OPEN); })) free.push({ s, text, w, x, y });
    }
    if (!free.length) return; const { s, text, w, x, y } = free[Math.random() * free.length | 0], b = document.createElement('span'); s.until = now + 2.6;
    b.textContent = text; b.style.cssText = `left:${x}px;top:${y}px;width:${w}px;--at:${(s.x + 19) * S - x}px`; bubbles.append(b); setTimeout(() => b.remove(), 2600);
  }
  function loop(at) {
    if (still) return; requestAnimationFrame(loop); if (at - last < 1000 / FPS - 4) return;
    const dt = Math.min(.2, (at - last) / 1000); last = at; now += dt; move(dt); draw();
  }

  root.SushiScene = {
    init(canvas, box) { view = canvas; bubbles = box; build(); draw(); addEventListener('resize', () => { bubbles.replaceChildren(); build(); draw(); }); },
    set still(v) { if (v === still) return; still = v; bubbles.replaceChildren(); if (v) draw(); else { last = performance.now(); requestAnimationFrame(loop); } },
    set playing(v) { if (v === playing) return; playing = v; if (!view) return; bubbles.replaceChildren(); build(); draw(); },
  };
})(globalThis);
