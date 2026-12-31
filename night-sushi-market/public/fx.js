// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Hiệu ứng trên một lớp canvas trong suốt, và âm thanh tạo bằng mã. Chỉ để ngắm, không giữ trạng thái ván.
(function (root) {
  let canvas, ctx, items = [], busy = false, last = 0, audio = null; const pics = {}, api = { still: false, sound: false };
  const size = () => { const k = Math.min(2, devicePixelRatio || 1); canvas.width = innerWidth * k; canvas.height = innerHeight * k; ctx.setTransform(k, 0, 0, k, 0, 0); };
  api.init = el => { canvas = el; ctx = el.getContext('2d'); size(); addEventListener('resize', size); };
  const pic = url => pics[url] || (pics[url] = Object.assign(new Image(), { src: url }));
  function add(o) { if (api.still) return; items.push({ t: 0, wait: 0, ...o }); if (!busy) { busy = true; last = performance.now(); requestAnimationFrame(frame); } }
  function frame(now) {
    const dt = Math.min(50, now - last); last = now; ctx.clearRect(0, 0, innerWidth, innerHeight); ctx.imageSmoothingEnabled = false;
    const live = items; items = [];
    for (const o of live) {
      if (o.wait > 0) { o.wait -= dt; items.push(o); continue; }
      o.t += dt; const k = o.t / o.life; if (k >= 1) { if (o.end) o.end(); continue; }
      if (o.url) { const e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2, x = o.x + (o.tx - o.x) * e, y = o.y + (o.ty - o.y) * e - Math.sin(k * Math.PI) * o.arc; ctx.drawImage(pic(o.url), Math.round(x - 16), Math.round(y - 16), 32, 32); }
      else { o.x += o.vx * dt; o.y += o.vy * dt; o.vy += o.g * dt; ctx.globalAlpha = o.fade ? .55 * (1 - k) : 1 - k * k; ctx.fillStyle = o.color; const s = Math.round(o.size * (o.fade ? 1 + k : 1)); ctx.fillRect(Math.round(o.x / 2) * 2, Math.round(o.y / 2) * 2, s, s); ctx.globalAlpha = 1; }
      items.push(o);
    }
    if (items.length) requestAnimationFrame(frame); else { busy = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  const mid = r => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  api.burst = (r, color = '#ffd23f', n = 12) => { const c = mid(r); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = .05 + Math.random() * .14; add({ ...c, vx: Math.cos(a) * v, vy: Math.sin(a) * v - .05, g: .0004, life: 350 + Math.random() * 250, size: 4, color }); } };
  api.steam = r => { for (let i = 0; i < 12; i++) add({ x: r.left + Math.random() * r.width, y: r.top + r.height * .6, vx: (Math.random() - .5) * .03, vy: -.05 - Math.random() * .06, g: 0, life: 500 + Math.random() * 300, size: 8, color: '#fff1d6', fade: true }); };
  api.fly = (from, to, url, n = 1, color) => { const a = mid(from), b = mid(to); for (let i = 0; i < n; i++) add({ ...a, tx: b.x, ty: b.y, arc: 50 + i * 18, life: 480, wait: i * 90, url, end: () => { api.burst(to, color, 5); note(520 + i * 90, .05, .04); } }); };
  api.fireworks = (n = 6) => { for (let i = 0; i < n; i++) setTimeout(() => api.burst({ left: innerWidth * (.15 + Math.random() * .7), top: innerHeight * (.12 + Math.random() * .4), width: 0, height: 0 }, ['#ff6b57', '#ffd23f', '#3ec9b4', '#b592ff'][i % 4], 34), i * 260); };
  function note(f, len, vol, at = 0) { if (!api.sound) return; try { audio = audio || new (root.AudioContext || root.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len + .12); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len + .15); } catch { api.sound = false; } }
  api.chime = seat => [0, 1].forEach(i => note([440, 523, 587][seat] * (i ? 1.5 : 1), .12, .06, i * .11));
  api.cheer = () => [523, 659, 784, 1047].forEach((f, i) => note(f, .14, .06, i * .1));
  root.SushiFx = api;
})(globalThis);
