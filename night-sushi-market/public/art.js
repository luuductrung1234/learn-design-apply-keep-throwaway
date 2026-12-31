// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Tranh pixel của Chợ Sushi Đêm. Mọi hình được vẽ bằng mã lên lưới điểm ảnh nhỏ, không dùng tệp ảnh.
(function (root) {
  const { DISHES } = root.SushiData, INK = '#2b1730', memo = {};
  // Tông màu của từng nguyên liệu: chính, sáng, tối.
  const PAL = [['#fff8ea', '#ffffff', '#cfcbe6'], ['#ff8a4c', '#ffd9bd', '#d95a2b'], ['#ff7d8f', '#ffd0d0', '#cf4663'], ['#ffd23f', '#fff0a0', '#e09a24'], ['#2f7a50', '#6cc48d', '#1d5236'], ['#a8dc5a', '#ddf7a0', '#6fa336']];

  function make(w, h, paint, edge = INK) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    const put = (px, py, a, b, col) => { x.fillStyle = col; x.fillRect(Math.round(px), Math.round(py), a, b); };
    const area = (x0, y0, x1, y1, fn) => { for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const col = fn(i, j); if (col) put(i, j, 1, 1, col); } };
    const oval = (cx, cy, rx, ry, col) => area(Math.floor(cx - rx), Math.floor(cy - ry), Math.ceil(cx + rx), Math.ceil(cy + ry), (i, j) => ((i - cx) / rx) ** 2 + ((j - cy) / ry) ** 2 <= 1 ? (typeof col === 'function' ? col(i, j) : col) : null);
    paint({ put, area, oval, x });
    if (edge) { // viền đậm quanh hình
      const d = x.getImageData(0, 0, w, h).data, on = (i, j) => i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4 + 3] > 0;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!on(i, j) && (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1))) put(i, j, 1, 1, edge);
    }
    return c.toDataURL();
  }
  const keep = (key, fn) => memo[key] || (memo[key] = fn());

  const INGREDIENT = [
    ({ area }) => area(1, 2, 14, 13, (x, y) => { const half = Math.min(6.2, 1.8 + (y - 2) * .52), d = x - 7.5; return Math.abs(d) > half ? null : d > half - 2 || y > 11 ? PAL[0][2] : (x * 3 + y * 5) % 11 === 0 ? '#e6e2f4' : PAL[0][0]; }),
    ({ area }) => area(1, 4, 14, 12, (x, y) => { const l = 1 + (12 - y) * .45; return x < l || x > l + 9.6 ? null : y > 10 ? PAL[1][2] : (x + y) % 4 === 0 ? PAL[1][1] : PAL[1][0]; }),
    ({ area, put }) => { area(1, 1, 14, 14, (x, y) => { const r = Math.hypot(x - 7, y - 7.5), a = Math.atan2(y - 7.5, x - 7); return r < 2.6 || r > 6 || (a > -.1 && a < 1.1) ? null : r > 4.9 ? PAL[2][2] : Math.floor(a * 3 + 20) % 2 ? PAL[2][1] : PAL[2][0]; }); put(10, 11, 3, 2, PAL[2][2]); put(12, 10, 2, 1, PAL[2][2]); put(12, 13, 2, 1, PAL[2][2]); put(10, 4, 1, 1, INK); },
    ({ area }) => area(2, 4, 13, 12, (x, y) => (x === 2 || x === 13) && (y === 4 || y === 12) ? null : y < 6 ? PAL[3][1] : y % 3 === 0 ? PAL[3][2] : PAL[3][0]),
    ({ area }) => area(2, 2, 13, 13, (x, y) => (x + y === 9 || x + y === 10) && x > 2 && x < 8 ? PAL[4][1] : (x * 5 + y * 3) % 7 === 0 ? PAL[4][2] : PAL[4][0]),
    ({ area }) => area(1, 2, 14, 13, (x, y) => { const t = Math.floor((y - 2) / 3), half = 1.6 + t * 1.6; return Math.abs(x - 7.5 - (t % 2 ? .6 : -.6)) > half ? null : (y - 2) % 3 === 2 ? PAL[5][2] : x < 7 ? PAL[5][1] : PAL[5][0]; }),
  ];
  const ingredient = i => keep('i' + i, () => make(16, 16, INGREDIENT[i]));

  // Mỗi món một kiểu bày: O cơm nắm, N nigiri, M cuộn, B tô, T xếp tầng, G xiên, C nón, S thuyền.
  const FORM = ['OOTNOGBTBMTBMBBTSB', 'NNMBGCTOTMNBGMSTNT', 'NGMGCOBTMBTNGMSSTB', 'NTBGOMCBBTBGMNBBST', 'MTMBOGNCCMSBMTMBST'], PLATE = [['#c98d5a', '#e8b67c'], ['#5a7fb8', '#9fc3ec'], ['#8c3b52', '#e0b04f']];
  const DRAW = {
    O: (g, p) => [12, 31].forEach((c, k) => { g.area(c - 9, 6, c + 9, 23, (x, y) => { const h = Math.min(8.5, 2 + (y - 6) * .6); return Math.abs(x - c) > h ? null : x - c > h - 2 ? PAL[0][2] : PAL[0][0]; }); g.put(c - 3, 17, 7, 7, PAL[4][0]); g.oval(c, 12, 2, 2, k ? p[2] : '#e2504a'); }),
    N: (g, p) => [11, 32].forEach(c => { g.oval(c, 19, 9, 5, (x, y) => y > 21 ? PAL[0][2] : PAL[0][0]); g.oval(c, 14.5, 10, 4, (x, y) => (x + y) % 5 === 0 ? p[1] : y > 16 ? p[2] : p[0]); }),
    M: (g, p) => [[10, 18], [34, 18], [22, 14]].forEach(([c, y]) => { g.oval(c, y, 7, 7, PAL[4][2]); g.oval(c, y, 5.4, 5.4, PAL[0][0]); g.oval(c, y, 2.8, 2.8, p[0]); g.put(c - 1, y - 2, 2, 1, p[1]); }),
    B: (g, p, c) => { const [bowl, shade] = [['#c9743a', '#96502a'], ['#3f6fa8', '#2c4d7a'], ['#a8415c', '#7d2f49']][c]; [[13, 11], [22, 9], [31, 11], [18, 13], [27, 13]].forEach(([x, y], k) => g.oval(x, y, 5, 4, k % 2 ? p[1] : p[0])); g.area(5, 14, 39, 26, (x, y) => ((x - 22) / 17) ** 2 + ((y - 14) / 12) ** 2 > 1 ? null : y < 16 ? '#fff1d6' : y === 19 ? '#ffb347' : x > 31 ? shade : bowl); },
    T: (g, p) => [[9, 21, 26], [11, 16, 22], [13, 11, 18], [16, 6, 12]].forEach(([x, y, w], k) => { const c = k % 2 ? p : PAL[0]; g.put(x, y, w, 5, c[0]); g.put(x, y, w, 1, c[1]); g.put(x + w - 3, y + 1, 3, 4, c[2]); }),
    G: (g, p) => [9, 18].forEach(y => { g.put(3, y, 38, 1, '#c98d5a'); [11, 21, 31].forEach(x => { g.oval(x, y, 4.5, 3.8, (i, j) => j > y + 1 ? p[2] : (i + j) % 6 === 0 ? p[1] : p[0]); }); }),
    C: (g, p) => { [[16, 8], [22, 5], [28, 8], [22, 10]].forEach(([x, y], k) => g.oval(x, y, 4, 4, k % 2 ? PAL[0][0] : k ? p[1] : '#ff8a4c')); g.area(10, 9, 34, 26, (x, y) => Math.abs(x - 22) > 12 - (y - 9) * .7 ? null : (x + y) % 6 === 0 ? PAL[4][1] : x > 25 ? PAL[4][2] : PAL[4][0]); },
    S: (g, p) => { g.put(33, 3, 1, 15, '#7a4a2c'); g.area(26, 3, 32, 11, (x, y) => x >= 32 - (y - 3) ? '#ff6b57' : null); [9, 16, 23].forEach(x => { g.oval(x + 2, 16, 4.5, 3, PAL[0][0]); g.oval(x + 2, 13.5, 4.8, 2.6, (i, j) => (i + j) % 4 === 0 ? p[1] : p[0]); }); g.area(2, 18, 41, 25, (x, y) => x < 2 + (y - 18) || x > 41 - (y - 18) ? null : y === 18 ? '#e8b67c' : y % 3 === 0 ? '#8a5430' : '#b57444'); },
  };
  // Đồ trang trí trên đĩa, đổi theo công thức để hai món không bao giờ giống hệt nhau.
  const GARNISH = [g => { g.put(38, 24, 3, 2, PAL[5][0]); g.put(39, 23, 1, 1, PAL[5][1]); }, g => { g.put(37, 24, 4, 2, '#ff9fb0'); g.put(38, 23, 2, 1, '#ffd0d8'); }, g => { g.put(2, 23, 4, 3, '#ffd23f'); g.put(3, 24, 2, 1, '#fff6c2'); }, g => { g.put(1, 24, 5, 2, '#3f8f5f'); g.put(3, 23, 2, 1, '#6cc48d'); }, g => { g.put(38, 24, 3, 2, PAL[5][0]); g.put(2, 24, 4, 2, '#ff9fb0'); }, g => [[36, 24], [39, 25], [39, 23]].forEach(([x, y]) => g.put(x, y, 2, 2, '#ff6b57'))];
  function dish(id) {
    return keep('d' + id, () => { const d = DISHES[id], step = Math.floor(id / 5), plate = PLATE[d.counter]; return make(44, 32, g => {
      g.oval(21.5, 26, 20, 4, plate[0]); g.oval(21.5, 25, 17, 2.6, plate[1]); DRAW[FORM[d.gives][step]](g, PAL[d.gives], d.counter);
      GARNISH[step % 6](g); if (d.counter === 2) [[4, 9], [8, 4], [2, 16]].forEach(([x, y]) => { g.put(x, y - 1, 1, 3, '#ffd23f'); g.put(x - 1, y, 3, 1, '#ffd23f'); });
    }); });
  }

  // Khách: da, tóc, áo, kiểu mũ.
  const LOOK = [['#e8b48c', '#d9dbe6', '#31508f', 'captain'], ['#f3cba5', '#4a2b3f', '#eaf6f4', 'nurse'], ['#b97f56', '#7b4bd1', '#e2504a', 'beret'], ['#efc7a2', '#eceaf2', '#8c6a4f', 'straw'], ['#c98f66', '#2b1f33', '#ffd23f', 'cap'], ['#f0c49c', '#a34a2c', '#3ec9b4', 'bun'], ['#a9714b', '#1f1a26', '#ff8a4c', 'band'], ['#f2a65a', '#c9743a', '#ff6b57', 'cat']];
  function visitor(id) {
    return keep('v' + id, () => make(24, 24, g => {
      const [skin, hair, shirt, hat] = LOOK[id]; g.area(3, 18, 20, 23, (x, y) => Math.abs(x - 11.5) > 5 + (y - 18) * 1.6 ? null : shirt);
      if (hat === 'cat') { g.area(4, 1, 19, 8, (x, y) => (x < 9 && y > 8 - (x - 3) * 1.6) || (x > 14 && y > 8 - (20 - x) * 1.6) ? skin : null); g.oval(11.5, 12, 8, 7, (x, y) => y < 9 && x % 3 === 0 ? hair : skin); g.oval(11.5, 15, 4, 2.6, '#fff1d6'); g.put(11, 13, 2, 1, '#cf4663'); g.put(8, 18, 8, 2, '#ff6b57'); g.put(11, 20, 2, 2, '#ffd23f'); }
      else { g.oval(11.5, 10, 7.4, 7.4, hair); g.oval(11.5, 12, 6, 6.4, skin); g.put(6, 6, 12, 2, hair); g.put(10, 16, 4, 1, '#a34a4a'); g.put(6, 14, 2, 1, '#f09a8a'); g.put(16, 14, 2, 1, '#f09a8a'); }
      g.put(8, 11, 2, 2, INK); g.put(14, 11, 2, 2, INK);
      if (hat === 'captain') { g.put(5, 2, 14, 4, '#f7f4ff'); g.put(4, 6, 16, 2, '#22305c'); g.put(11, 3, 2, 2, '#ffd23f'); g.put(8, 16, 8, 2, '#d9dbe6'); }
      if (hat === 'nurse') { g.put(7, 2, 10, 4, '#ffffff'); g.put(11, 2, 2, 4, '#e2504a'); g.put(10, 3, 4, 2, '#e2504a'); }
      if (hat === 'beret') { g.oval(10, 4, 8, 3, '#e2504a'); g.put(10, 0, 2, 2, '#e2504a'); }
      if (hat === 'straw') { g.oval(11.5, 6, 11, 2, '#e8c272'); g.oval(11.5, 3.5, 6, 3, '#f3d58f'); }
      if (hat === 'cap') { g.put(6, 3, 12, 4, '#2f7a50'); g.put(14, 6, 8, 2, '#1d5236'); }
      if (hat === 'bun') { g.oval(11.5, 2.5, 3.5, 2.5, hair); g.put(7, 10, 4, 1, '#7b4bd1'); g.put(13, 10, 4, 1, '#7b4bd1'); }
      if (hat === 'band') { g.put(5, 6, 14, 3, '#fff1d6'); g.put(11, 6, 2, 3, '#e2504a'); }
    }));
  }

  // Phố chợ trong mưa: nhà, cửa sổ, đèn lồng, mặt đường ướt phản chiếu.
  const street = () => keep('street', () => make(320, 180, ({ put, area, oval }) => {
    let a = 77; const r = n => { a = (a * 1103515245 + 12345) % 2147483648; return Math.floor(a / 2147483648 * n); };
    area(0, 0, 319, 179, (x, y) => ['#1b1030', '#24143c', '#321a49', '#472152'][Math.min(3, Math.floor((y + (x + y) % 2 * 6) / 34))]);
    for (let x = -4; x < 320;) { const w = 22 + r(26), t = 30 + r(48); put(x, t, w, 140 - t, '#150c26'); for (let j = t + 6; j < 118; j += 9) for (let i = x + 4; i < x + w - 5; i += 8) if (r(5) < 2) put(i, j, 4, 5, ['#ffb347', '#ff8a4c', '#3ec9b4', '#7a4f8f'][r(4)]); x += w + 2; }
    for (let k = 0; k < 6; k++) { const x = 6 + k * 54, c = ['#ff6b57', '#3ec9b4', '#ffb347'][k % 3]; put(x, 112, 44, 30, '#3a1f35'); put(x + 3, 122, 38, 10, '#ffcf87'); for (let i = 0; i < 44; i += 8) { put(x + i, 106, 4, 9, c); put(x + i + 4, 106, 4, 9, '#fff1d6'); } }
    for (let x = 0; x < 320; x++) put(x, 52 + Math.round(9 * Math.sin(x / 320 * Math.PI * 4) ** 2), 1, 1, '#0d0719');
    for (let k = 0; k < 13; k++) { const x = 12 + k * 25, y = 60 + Math.round(9 * Math.sin(x / 320 * Math.PI * 4) ** 2), c = k % 3 === 1 ? '#ffb347' : '#ff6b57'; oval(x, y, 5, 5, c); put(x - 1, y - 4, 2, 9, '#ffe1a0'); put(x - 2, y - 6, 4, 1, INK); put(x - 2, y + 5, 4, 1, INK); }
    area(0, 142, 319, 179, (x, y) => (x + y) % 2 && y % 3 ? '#1f1233' : '#180d29'); for (let i = 0; i < 230; i++) { const x = r(320), y = 144 + r(34); put(x, y, 3 + r(9), 1, ['#ff6b57', '#ffb347', '#3ec9b4', '#5a3a6e'][r(4)]); }
  }, null));

  root.SushiArt = { PAL, ingredient, dish, visitor, street };
})(globalThis);
