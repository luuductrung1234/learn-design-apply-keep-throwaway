// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Nhạc nền "Ru bè": điệu ru nhịp 6/8 đung đưa theo sóng, đàn tranh và sáo trúc. Bản nhạc viết riêng cho game này.
(function (root) {
  const BPM = 150, BEATS = 6, BARS = 40, SWING = 0, VOLUME = .5, ROOM = 2.4; // một phách là một nốt móc đơn
  const CHORDS = { G: 'G2 D3 G3 B3 D4', Em: 'E2 B2 G3 B3 E4', C: 'C3 G3 C4 E4 G4', D: 'D3 A3 D4 E4 A4', Bm: 'B2 F#3 B3 D4 F#4', Am: 'A2 E3 A3 C4 E4' };

  /* ---------- Đọc bản nhạc ---------- */
  // Nốt viết là "D5:1.5" (tên nốt, số phách), "-" là lặng, "|" chỉ để dễ nhìn vạch nhịp.
  const midi = s => { const [, n, a, o] = /^([A-G])([#b]?)(\d)$/.exec(s); return { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[n] + (a === '#' ? 1 : a === 'b' ? -1 : 0) + 12 * (+o + 1); };
  const events = [], put = (inst, beat, note, len, vol) => events.push({ inst, beat, m: note ? midi(note) : 0, len, vol });
  const tune = (inst, bar, text, vol) => { let b = bar * BEATS; for (const w of text.split(/[\s|]+/).filter(Boolean)) { const [n, l] = w.split(':'); if (n !== '-') put(inst, b, n, +l, vol); b += +l; } };
  const chords = (bar, text, play) => text.split(' ').forEach((c, i) => play((bar + i) * BEATS, CHORDS[c].split(' '), bar + i));

  /* ---------- Bản nhạc ---------- */
  const A = 'D5:3 B4:2 A4:1 | B4:3 G4:3 | E4:2 G4:1 A4:2 G4:1 | A4:6 | D5:3 E5:2 D5:1 | B4:2 D5:1 B4:2 G4:1 | A4:2 B4:1 A4:2 E4:1 | G4:5 -:1';
  const B = 'E5:3 D5:2 E5:1 | D5:3 B4:3 | G5:2 E5:1 D5:2 E5:1 | D5:5 -:1 | E5:2 D5:1 C5:2 A4:1 | B4:2 D5:1 B4:2 G4:1 | A4:2 B4:1 D5:2 E5:1 | D5:5 -:1';
  const FORM_A = 'G Em C D G Em D G', FORM_B = 'Em Bm C G Am Em D D';
  tune('tranh', 4, A, .85);
  tune('sao', 12, A, .8);
  tune('sao', 20, B, .85);
  tune('tranh', 20, '-:6 | -:3 F#5:1 B5:2 | -:6 | -:3 B4:1 D5:1 G5:1 | -:6 | -:6 | -:6 | -:3 A4:1 D5:1 A5:1', .4);
  tune('sao', 28, A, .7); tune('tranh', 28, A, .45);
  tune('tranh', 36, 'B4:2 D5:1 E5:3 | D5:2 B4:1 G4:3 | A4:2 B4:1 D5:3 | A4:5 -:1', .6);
  chords(0, `G Em C D ${FORM_A} ${FORM_A} ${FORM_B} ${FORM_A} C G Em D`, (b, [low, ...up], bar) => {
    put('bass', b, low, 5, .8); [0, 1, 2, 3, 2, 1].forEach((k, i) => put('tranh', b + i, up[k], 1, i ? .26 : .36)); // sóng lên rồi xuống
    if (bar >= 12) up.slice(1).forEach(n => put('pad', b, n, 6, .5));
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
    const tranh = channel(.5, .35, .2), sao = channel(.17, .55, -.12), pad = filter('lowpass', 700, channel(.05, .5)), bass = channel(.15, .05);
    const sea = filter('lowpass', 480, channel(.08, .1)), swell = gain(.6, sea); hiss(ctx.currentTime, 0, swell); // sóng vỗ, cứ khoảng 9 giây một đợt
    const tide = ctx.createOscillator(); tide.frequency.value = .11; tide.connect(gain(.4, swell.gain)); tide.start();
    const play = {
      tranh: (t, m, len, v) => pluck(t, m, v, tranh, [2.8, .5]),
      sao(t, m, len, v) {
        const f = hz(m), end = t + len + .5, g = env(t, v, [.09, Math.max(.05, len - .15), .3], sao), o = osc('sine', f, t, end, g), wave = env(t, f * .007, [Math.min(.5, len * .6), len, .2], o.frequency);
        o.frequency.setValueAtTime(f * .975, t); o.frequency.setTargetAtTime(f, t, .04); osc('sine', 5.2, t, end, wave); osc('sine', f * 2, t, end, gain(.16, g)); osc('sine', f * 3, t, end, gain(.05, g)); // luyến nhẹ vào nốt
        hiss(t, end, filter('bandpass', f * 2, gain(.07, g), 3)); // hơi thổi
      },
      pad(t, m, len, v) { const g = env(t, v, [.8, Math.max(.1, len - .8), 1.2], pad), end = t + len + 1.4; osc('triangle', hz(m) * 1.002, t, end, g); osc('triangle', hz(m) * .998, t, end, g); },
      bass(t, m, len, v) { const g = env(t, v, [.04, len * .4, len], bass), end = t + len + .8; osc('sine', hz(m), t, end, g); osc('triangle', hz(m), t, end, gain(.2, g)); },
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
