// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Nhạc nền "Chợ bên biển": lo-fi chậm rãi cho chợ đêm, đàn koto và tiếng máy chơi game cũ, có sóng vỗ rì rào. Bản nhạc viết riêng cho game này.
(function (root) {
  const BPM = 76, BEATS = 4, BARS = 36, SWING = .1, VOLUME = .5, ROOM = 1.8;
  const CHORDS = { Bb: 'Bb2 A3 D4 F4', C: 'C3 Bb3 E4 G4', Am: 'A2 G3 C4 E4', Dm: 'D3 A3 C4 F4', F: 'F2 A3 C4 E4', Gm: 'G2 Bb3 D4 F4' };

  /* ---------- Đọc bản nhạc ---------- */
  // Nốt viết là "D5:1.5" (tên nốt, số phách), "-" là lặng, "|" chỉ để dễ nhìn vạch nhịp.
  const midi = s => { const [, n, a, o] = /^([A-G])([#b]?)(\d)$/.exec(s); return { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[n] + (a === '#' ? 1 : a === 'b' ? -1 : 0) + 12 * (+o + 1); };
  const events = [], put = (inst, beat, note, len, vol) => events.push({ inst, beat, m: note ? midi(note) : 0, len, vol });
  const tune = (inst, bar, text, vol) => { let b = bar * BEATS; for (const w of text.split(/[\s|]+/).filter(Boolean)) { const [n, l] = w.split(':'); if (n !== '-') put(inst, b, n, +l, vol); b += +l; } };
  const chords = (bar, text, play) => text.split(' ').forEach((c, i) => play((bar + i) * BEATS, CHORDS[c].split(' '), bar + i));

  /* ---------- Bản nhạc ---------- */
  const A = 'A4:1.5 C5:.5 D5:1 F5:1 | G5:1.5 E5:.5 C5:2 | E5:1 G5:.5 E5:.5 C5:1 A4:1 | D5:3 -:1 | A4:1.5 C5:.5 D5:1 F5:1 | G5:1 A5:1 G5:1 E5:1 |';
  const FORM = 'Bb C Am Dm Bb C F F  Bb C Am Dm Bb C F Dm  Gm Am Bb C Gm Am Dm Dm  Bb C Am Dm Bb C F Dm  Gm Am Dm Dm'.replace(/ {2}/g, ' ');
  tune('koto', 0, A + 'F5:1.5 E5:.5 C5:1 A4:1 | C5:3 -:1', .8);
  tune('koto', 8, A + 'F5:1 E5:1 C5:1 A4:1 | D5:3 -:1', .8);
  tune('chip', 8, '-:4 | -:2 C5:.5 E5:.5 G5:1 | -:4 | -:1 A5:.5 F5:.5 D5:2 | -:4 | -:4 | -:4 | -:1 A4:.5 C5:.5 D5:2', .45); // đáp lại tiếng đàn
  tune('chip', 16, 'D5:1.5 F5:.5 G5:2 | E5:1.5 G5:.5 A5:2 | A5:1 F5:1 D5:1 F5:1 | G5:3 -:1 | D5:1 F5:1 Bb5:1 A5:1 | G5:1.5 E5:.5 C5:2 | D5:1 E5:.5 F5:.5 A5:1 F5:1 | D5:3 -:1', .7);
  tune('koto', 24, A + 'F5:1 E5:1 C5:1 A4:1 | D5:3 -:1', .8);
  tune('chip', 24, 'D5:4 | E5:4 | C5:4 | A4:4 | D5:4 | E5:4 | C5:4 | A4:3 -:1', .3);
  tune('koto', 32, 'D5:1 -:.5 F5:.5 G5:2 | E5:1 -:.5 G5:.5 A5:2 | F5:1 D5:1 A4:1 C5:1 | D5:3 -:1', .6);
  chords(0, FORM, (b, [low, ...up], bar) => {
    up.forEach((n, i) => { put('keys', b + i * .03, n, 2.3, .6); put('keys', b + 2.5 + i * .03, n, 1.3, .38); });
    put('bass', b, low, 1.8, .9); put('bass', b + 2.5, low, 1.2, .6);
    if (bar >= 16 && bar < 24) [0, 1, 2, 1].forEach((k, i) => put('koto', b + i + .5, up[k], .5, .28));
    if (bar >= 4 && bar < 32) { put('kick', b, 0, 0, .9); put('kick', b + 2.5, 0, 0, .55); put('brush', b + 1, 0, 0, .8); put('brush', b + 3, 0, 0, .8); for (let i = 0; i < 8; i++) put('hat', b + i / 2, 0, 0, i % 2 ? .35 : .6); }
  });

  /* ---------- Nhạc cụ, tạo hoàn toàn bằng mã ---------- */
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  function band(ctx, out) {
    const rate = ctx.sampleRate, buffer = (sec, fill, ch = 1) => { const b = ctx.createBuffer(ch, sec * rate | 0, rate); for (let c = 0; c < ch; c++) fill(b.getChannelData(c)); return b; };
    const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    const filter = (type, f, to, q = .5) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
    const master = gain(0, out), mix = gain(VOLUME, master), hall = ctx.createConvolver();
    hall.buffer = buffer(ROOM, d => { for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }, 2); hall.connect(mix);
    const channel = (vol, wet, pan = 0) => { const g = gain(vol, mix); g.connect(gain(wet, hall)); if (!pan || !ctx.createStereoPanner) return g; const p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(g); return p; };
    const osc = (type, f, t, end, to) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(t); o.stop(end); return o; };
    const env = (t, vol, [attack, hold, fall], to) => { const g = gain(0, to), p = g.gain; p.setValueAtTime(0, t); p.linearRampToValueAtTime(vol, t + attack); p.setValueAtTime(vol, t + attack + hold); p.setTargetAtTime(0, t + attack + hold, fall / 4); return g; };
    const noise = buffer(3, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
    const hiss = (t, end, to) => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(to); s.start(t, Math.random() * 2); if (end) s.stop(end); };
    const strings = {}; // dây gảy (Karplus-Strong): dây bị kéo lệch thành hình tam giác rồi rung và tắt dần, nhớ lại theo từng cao độ
    function pluck(t, m, vol, to, [ring, crisp]) {
      const n = Math.round(rate / hz(m) - .5), s = ctx.createBufferSource();
      s.buffer = strings[m] = strings[m] || buffer(ring, d => {
        let mean = 0, top = 0; const keep = 10 ** (-3 / (hz(m) * ring)), at = n * .2;
        for (let i = 0; i <= n; i++) mean += (d[i] = (i < at ? i / at : (n - i) / (n - at)) + crisp * (Math.random() - .5)) / (n + 1); for (let i = 0; i <= n; i++) d[i] -= mean;
        for (let i = n + 1; i < d.length; i++) d[i] = keep * .5 * (d[i - n] + d[i - n - 1]);
        for (const x of d) top = Math.max(top, Math.abs(x)); for (let i = 0; i < d.length; i++) d[i] *= Math.min(1, i / 60, (d.length - i) / 2000) / top;
      });
      s.playbackRate.value = hz(m) * (n + .5) / rate; s.connect(gain(vol, to)); s.start(t);
    }
    const koto = channel(.62, .3, .18), chip = filter('lowpass', 1500, channel(.17, .35, -.2)), keys = filter('lowpass', 1800, channel(.13, .2)), bass = channel(.17, 0), drum = channel(.24, .05), airy = filter('highpass', 5000, drum);
    const sea = filter('lowpass', 850, channel(.14, .1)), swell = gain(.55, sea); hiss(ctx.currentTime, 0, swell); // sóng vỗ rì rào, cứ khoảng 8 giây một đợt như trong cảnh nền
    const tide = ctx.createOscillator(); tide.frequency.value = .124; tide.connect(gain(.45, swell.gain)); tide.start();
    const play = {
      koto: (t, m, len, v) => pluck(t, m, v, koto, [2.4, .4]),
      chip(t, m, len, v) { const end = t + len + .4, o = osc('square', hz(m), t, end, env(t, v, [.03, Math.max(.05, len - .12), .25], chip)); osc('sine', 5, t, end, gain(hz(m) * .004, o.frequency)); },
      keys(t, m, len, v) { const f = hz(m), end = t + len + .6, o = osc('sine', f, t, end, env(t, v, [.012, 0, len * 1.6], keys)); osc('sine', f, t, end, env(t, f * 1.1, [.005, 0, .7], o.frequency)); },
      bass(t, m, len, v) { const g = env(t, v, [.02, len * .5, .4], bass), end = t + len + .5; osc('sine', hz(m), t, end, g); osc('triangle', hz(m), t, end, gain(.25, g)); },
      kick(t, m, len, v) { osc('sine', 50, t, t + .4, env(t, v, [.004, .03, .22], drum)).frequency.setTargetAtTime(44, t, .03); },
      brush: (t, m, len, v) => hiss(t, t + .3, env(t, v * .7, [.01, 0, .16], filter('bandpass', 2600, drum))),
      hat: (t, m, len, v) => hiss(t, t + .1, env(t, v * .45, [.002, 0, .05], airy)),
    };
    return { master, play: (e, t) => play[e.inst](t, e.m, e.len * 60 / BPM, e.vol) };
  }

  /* ---------- Máy phát: lặp mãi, đặt nốt trước vài giây theo đồng hồ âm thanh ---------- */
  const time = b => { const f = b % 1; return (b + SWING * (f < .5 ? 2 * f : 2 - 2 * f)) * 60 / BPM; }, LENGTH = BARS * BEATS * 60 / BPM;
  events.sort((a, b) => a.beat - b.beat);
  let on = false, ctx = null, stage = null, timer = 0, halt = 0, next = 0;
  const fade = (v, slow) => stage.master.gain.setTargetAtTime(v, ctx.currentTime, slow);
  function pump() {
    if (ctx.state !== 'running') return;
    for (;; next++) { const e = events[next % events.length], t = .2 + Math.floor(next / events.length) * LENGTH + time(e.beat); if (t > ctx.currentTime + 8) return; if (t >= ctx.currentTime) stage.play(e, t); }
  }
  function start() {
    if (!on || document.hidden) return; clearTimeout(halt);
    try { if (!ctx) { ctx = new (root.AudioContext || root.webkitAudioContext)({ latencyHint: 'playback' }); stage = band(ctx, ctx.destination); } }
    catch { on = false; ctx = null; return; } // máy không phát được tiếng thì vẫn chơi bình thường
    ctx.resume().then(pump, () => {}); fade(1, .6); if (!timer) timer = setInterval(pump, 400);
  }
  function stop(wait) { if (!ctx) return; fade(0, .12); clearTimeout(halt); halt = setTimeout(() => { clearInterval(timer); timer = 0; ctx.suspend(); }, wait); }
  // Trình duyệt chỉ cho phát tiếng sau khi người chơi chạm hoặc bấm phím, nên nhạc bắt đầu từ lần đó.
  for (const k of ['pointerup', 'click', 'keydown']) root.addEventListener(k, () => { if (on && !(ctx && ctx.state === 'running')) start(); }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(0); else start(); });
  root.GameMusic = {
    set(v) { on = !!v; if (!on) stop(700); else if (ctx || (navigator.userActivation && navigator.userActivation.isActive)) start(); },
    render(c) { const b = band(c, c.destination); b.master.gain.value = 1; for (const e of events) b.play(e, time(e.beat)); return b; }, events, BARS, BEATS, LENGTH,
  };
})(globalThis);
