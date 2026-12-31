// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Nhạc nền "Trôi giữa các vì sao": chậm và mênh mông, dàn âm nền ngân dài, chuông thủy tinh và một giọng điện tử. Bản nhạc viết riêng cho game này.
(function (root) {
  const BPM = 66, BEATS = 4, BARS = 32, SWING = 0, VOLUME = .5, ROOM = 4;
  const CHORDS = { C: 'C2 G3 B3 E4 G4', D: 'D2 F#3 A3 D4 E4', Em: 'E2 G3 B3 D4 F#4', G: 'G2 G3 B3 D4 A4', Bm: 'B1 F#3 A3 D4 F#4', Am: 'A1 G3 C4 E4 G4' };

  /* ---------- Đọc bản nhạc ---------- */
  // Nốt viết là "D5:1.5" (tên nốt, số phách), "-" là lặng, "|" chỉ để dễ nhìn vạch nhịp.
  const midi = s => { const [, n, a, o] = /^([A-G])([#b]?)(\d)$/.exec(s); return { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[n] + (a === '#' ? 1 : a === 'b' ? -1 : 0) + 12 * (+o + 1); };
  const events = [], put = (inst, beat, note, len, vol) => events.push({ inst, beat, m: note ? midi(note) : 0, len, vol });
  const tune = (inst, bar, text, vol) => { let b = bar * BEATS; for (const w of text.split(/[\s|]+/).filter(Boolean)) { const [n, l] = w.split(':'); if (n !== '-') put(inst, b, n, +l, vol); b += +l; } };
  const chords = (bar, text, play) => text.split(' ').forEach((c, i) => play((bar + i) * BEATS, CHORDS[c].split(' '), bar + i));

  /* ---------- Bản nhạc ---------- */
  const A = 'B4:2 E5:2 | F#5:3 A5:1 | G5:2 E5:1 B4:1 | E5:3 -:1 | G5:2 E5:2 | F#5:1 E5:1 D5:2 |';
  const B = 'E5:2 C5:1 D5:1 | B4:3 G4:1 | E5:2 G5:2 | D5:3 -:1 | E5:1 G5:1 A5:2 | F#5:2 D5:2 | E5:4 | -:4';
  tune('bell', 4, A + 'B4:2 D5:2 | F#5:3 -:1', .8);
  tune('voice', 12, B, .8);
  tune('bell', 12, '-:4 | -:2 B5:1 G5:1 | -:4 | -:2 D5:1 A5:1 | -:4 | -:4 | -:2 G5:1 B5:1 | F#5:1 E5:1 B4:2', .4);
  tune('bell', 20, A + 'B4:2 F#5:2 | E5:3 -:1', .8);
  tune('voice', 20, 'E4:4 | F#4:4 | G4:4 | E4:4 | G4:4 | F#4:4 | D4:4 | E4:3 -:1', .45);
  tune('bell', 28, '-:2 E5:2 | -:2 F#5:2 | -:2 G5:1 B5:1 | -:4', .5);
  chords(0, 'Em Em C D  C D Em Em C D G Bm  Am Em C G Am Bm Em Em  C D Em Em C D Bm Em  C D Em Em'.replace(/  /g, ' '), (b, [low, ...up], bar) => {
    put('sub', b, low, 4, .8); up.forEach(n => put('pad', b, n, 4, .6));
    if (bar >= 8 && bar < 30) [0, 2, 1, 3, 2, 1, 3, 2].forEach((k, i) => put('spark', b + i / 2, up[k], .5, i % 4 ? .3 : .5)); // ánh sao nhấp nháy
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
    const env = (t, vol, attack, hold, fall, to) => { const g = gain(0, to), p = g.gain; p.setValueAtTime(0, t); p.linearRampToValueAtTime(vol, t + attack); p.setValueAtTime(vol, t + attack + hold); p.setTargetAtTime(0, t + attack + hold, fall / 4); return g; };
    const noise = buffer(3, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
    const hiss = (t, end, to) => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(to); s.start(t, Math.random() * 2); if (end) s.stop(end); };
    const far = ctx.createDelay(2), again = gain(.38, far), echo = channel(.5, .4, -.3); far.delayTime.value = 45 / BPM; far.connect(again); far.connect(echo); // tiếng vọng
    const bell = channel(.3, .6, .15), voice = channel(.17, .6, -.1), pad = filter('lowpass', 900, channel(.05, .5)), sub = channel(.15, .05), spark = channel(.2, .4, .3); bell.connect(gain(.06, far)); spark.connect(gain(.03, far));
    const sweep = ctx.createOscillator(); sweep.frequency.value = .04; sweep.connect(gain(350, pad.frequency)); sweep.start(); // dàn âm nền sáng dần rồi tối lại
    const play = {
      bell(t, m, len, v) { const f = hz(m), o = osc('sine', f, t, t + 4, env(t, v, .006, 0, 3, bell)); osc('sine', f * 3.5, t, t + 4, env(t, f * 1.3, .003, 0, 1.1, o.frequency)); },
      voice(t, m, len, v) { const f = hz(m), end = t + len + 1.2, g = env(t, v, .22, Math.max(.05, len - .3), .9, voice), o = osc('sine', f, t, end, g); osc('triangle', f, t, end, gain(.2, g)); o.frequency.setValueAtTime(f * .96, t); o.frequency.setTargetAtTime(f, t, .07); osc('sine', 4.6, t, end, env(t, f * .008, Math.min(.8, len * .6), len, .4, o.frequency)); },
      pad(t, m, len, v) { const g = env(t, v, 1.4, Math.max(.1, len - 1.2), 2.4, pad), end = t + len + 2.8; osc('sawtooth', hz(m) * 1.003, t, end, g); osc('sawtooth', hz(m) * .997, t, end, g); },
      sub(t, m, len, v) { const g = env(t, v, .3, len * .7, 1, sub), end = t + len + 1.2; osc('sine', hz(m), t, end, g); osc('triangle', hz(m) * 2, t, end, gain(.14, g)); },
      spark: (t, m, len, v) => osc('triangle', hz(m + 12), t, t + .7, env(t, v, .01, 0, .5, spark)),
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
