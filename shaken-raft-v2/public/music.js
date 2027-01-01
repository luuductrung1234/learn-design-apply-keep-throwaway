// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Nhạc nền "Gió đảo": tươi sáng như một ngày ra khơi, marimba, ukulele và tiếng huýt sáo. Bản nhạc viết riêng cho game này.
(function (root) {
  const BPM = 98, BEATS = 4, BARS = 36, SWING = .06, VOLUME = .5, ROOM = 1.4;
  const CHORDS = { D: 'D3 A3 D4 F#4 A4', A: 'A2 A3 C#4 E4 A4', Bm: 'B2 B3 D4 F#4 B4', 'F#m': 'F#2 A3 C#4 F#4 A4', G: 'G2 B3 D4 G4 B4', Em: 'E3 B3 E4 G4 B4' };

  /* ---------- Đọc bản nhạc ---------- */
  // Nốt viết là "D5:1.5" (tên nốt, số phách), "-" là lặng, "|" chỉ để dễ nhìn vạch nhịp.
  const midi = s => { const [, n, a, o] = /^([A-G])([#b]?)(\d)$/.exec(s); return { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[n] + (a === '#' ? 1 : a === 'b' ? -1 : 0) + 12 * (+o + 1); };
  const events = [], put = (inst, beat, note, len, vol) => events.push({ inst, beat, m: note ? midi(note) : 0, len, vol });
  const tune = (inst, bar, text, vol) => { let b = bar * BEATS; for (const w of text.split(/[\s|]+/).filter(Boolean)) { const [n, l] = w.split(':'); if (n !== '-') put(inst, b, n, +l, vol); b += +l; } };
  const chords = (bar, text, play) => text.split(' ').forEach((c, i) => play((bar + i) * BEATS, CHORDS[c].split(' '), bar + i));

  /* ---------- Bản nhạc ---------- */
  const A = 'F#5:.5 A5:1 F#5:.5 E5:1 D5:1 | E5:1.5 C#5:.5 A4:2 | D5:.5 F#5:1 D5:.5 C#5:1 B4:1 | C#5:1.5 A4:.5 F#4:2 | B4:.5 D5:1 B4:.5 D5:1 G5:1 | F#5:1.5 E5:.5 D5:2 |';
  const OPEN = 'E5:.5 G5:1 E5:.5 F#5:1 G5:1 | E5:3 -:1', CLOSE = 'E5:.5 G5:1 F#5:.5 E5:1 C#5:1 | D5:3 -:1';
  const FORM_1 = 'D A Bm F#m G D Em A', FORM_2 = 'D A Bm F#m G D A D';
  tune('marimba', 4, A + OPEN, .8);
  tune('marimba', 12, A + CLOSE, .8);
  tune('huyt', 20, 'B5:1.5 A5:.5 G5:1 D5:1 | A5:1.5 G5:.5 E5:2 | A5:1 F#5:1 C#5:1 F#5:1 | F#5:3 -:1 | G5:1.5 F#5:.5 G5:1 B5:1 | A5:1 C#6:1 B5:1 A5:1 | F#5:1.5 E5:.5 D5:2 | E5:3 -:1', .8);
  tune('marimba', 20, '-:2 D5:.5 B4:.5 G4:1 | -:2 C#5:.5 E5:.5 A5:1 | -:4 | -:1 B4:.5 D5:.5 F#5:2 | -:2 D5:.5 B4:.5 G4:1 | -:4 | -:2 A4:.5 D5:.5 F#5:1 | -:1 A4:.5 C#5:.5 E5:2', .45);
  tune('marimba', 28, A + CLOSE, .8);
  tune('huyt', 28, 'D5:4 | C#5:4 | D5:4 | C#5:4 | D5:4 | D5:4 | E5:2 C#5:2 | D5:3 -:1', .35);
  chords(0, `G A D D ${FORM_1} ${FORM_2} G A F#m Bm G A D A ${FORM_2}`, (b, [low, ...up], bar) => {
    put('bass', b, low, 1.4, .9); put('bass', b + 1.5, low, .5, .5); put('bass', b + 2.5, low, 1.2, .7);
    for (const [at, v, down] of [[0, .5, 1], [1, .3, 1], [1.5, .34, 0], [2.5, .4, 0], [3, .34, 1], [3.5, .24, 0]]) (down ? up : [...up].reverse()).forEach((n, i) => put('uke', b + at + i * .025, n, .5, v)); // quạt dây xuống, lên
    if (bar >= 4) for (let i = 0; i < 8; i++) put('shaker', b + i / 2, 0, 0, i % 4 === 2 ? 1 : i % 2 ? .4 : .6);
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
    const marimba = channel(.36, .25, .15), huyt = channel(.16, .5, -.15), uke = filter('lowpass', 2600, channel(.17, .12, -.25)), bass = channel(.17, 0), shaker = filter('highpass', 4500, channel(.09, .05, .3));
    const sea = filter('lowpass', 600, channel(.06, .1)), swell = gain(.6, sea); hiss(ctx.currentTime, 0, swell); // sóng xa
    const tide = ctx.createOscillator(); tide.frequency.value = .13; tide.connect(gain(.4, swell.gain)); tide.start();
    const play = {
      marimba(t, m, len, v) { const f = hz(m); osc('sine', f, t, t + 1.4, env(t, v, [.004, 0, .95], marimba)); osc('sine', f * 3.93, t, t + .3, env(t, v * .28, [.002, 0, .16], marimba)); osc('sine', f * 9.2, t, t + .1, env(t, v * .07, [.001, 0, .05], marimba)); },
      huyt(t, m, len, v) { const f = hz(m), end = t + len + .4, g = env(t, v, [.07, Math.max(.05, len - .14), .22], huyt), o = osc('sine', f, t, end, g); o.frequency.setValueAtTime(f * .97, t); o.frequency.setTargetAtTime(f, t, .03); osc('sine', 5.6, t, end, env(t, f * .008, [Math.min(.35, len * .6), len, .2], o.frequency)); hiss(t, end, filter('bandpass', f, gain(.06, g), 6)); },
      uke: (t, m, len, v) => pluck(t, m, v, uke, [1.1, .3]),
      bass(t, m, len, v) { const g = env(t, v, [.015, len * .35, .35], bass), end = t + len + .5; osc('sine', hz(m), t, end, g); osc('triangle', hz(m), t, end, gain(.3, g)); },
      shaker: (t, m, len, v) => hiss(t, t + .15, env(t, v, [.015, 0, .07], shaker)),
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
