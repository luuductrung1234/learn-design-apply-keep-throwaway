// Vẽ tranh pixel-art cho lá bài. Không có ảnh nào được chuẩn bị sẵn.
// Bước 1, artShapes: ghép các hình khối theo số ngẫu nhiên. Vẽ nửa trái rồi lật sang phải nên luôn cân đối. Khung 120 x 100.
// Bước 2, paintLook: tô từng khối lên lưới 84 x 70 điểm ảnh. Mỗi khối được phồng lên như vật thật rồi chiếu sáng từ góc trên trái,
// dùng dải năm tông màu, chấm dither, viền đậm, và quầng sáng quanh các bộ phận phát quang.

const PLANS = ['fighter', 'cruiser', 'drone', 'mech', 'beast', 'station', 'walker', 'lord'];
// Hiệu ứng và từ khóa quyết định bộ phận nào xuất hiện trên hình.
const PART = { dmg: 'cannon', heal: 'cross', atk: 'fins', def: 'plate', grow: 'rings', weak: 'waves', steal: 'claw', power: 'core', draw: 'dish', drone: 'escort', freeze: 'ice', kill: 'skull', back: 'portal', shield: 'bubble', hush: 'waves', jam: 'dish', again: 'cannon', turn: 'rings', guard: 'plate', drain: 'claw', rush: 'flame', twin: 'cannon', acid: 'drip' };
function traits(r, c) { // chọn đặc điểm hình dáng
  const plan = r.weigh(PLANS.map(p => [p, (p === 'beast' && c.el > 2 ? 2 : 1) * (c.keys.includes('rush') && p === 'fighter' ? 3 : 1) * (c.keys.includes('guard') && (p === 'station' || p === 'mech') ? 2.5 : 1) * (c.cost >= 6 && ['cruiser', 'station', 'beast', 'mech'].includes(p) ? 2 : 1) * (c.cost <= 1 && p === 'drone' ? 4 : 1)]));
  const hue = (EL[c.el].hue + r.int(-10, 10) + 360) % 360, parts = [...new Set([...c.keys, ...c.fx.map(f => f.a)].map(k => PART[k]).filter(Boolean))];
  return { plan, hue, hue2: r.int(140, 225), gray: !!EL[c.el].gray, // màu phụ luôn nằm giữa xanh lá và xanh dương
     tone: r(), size: Math.min(1, .72 + c.cost * .035), head: r.int(0, 7), wing: r.int(0, 7), scene: c.rarity === 'mutant' ? 'hole' : r.of(['planet', 'rings', 'nebula', 'moons', 'sun', 'battle', 'spiral', 'aurora']), parts, spiky: c.atk > c.def, seed: r.int(1, 1e9) };
}
const CY = 54; // tâm thân
const round = r => (lo, hi) => +(lo + r() * (hi - lo)).toFixed(1);
// Bút vẽ: mọi hàm vẽ thân và phụ kiện dùng chung bộ này.
function pen(L) {
  const r = dice('art' + L.seed), f = round(r), out = [];
  const add = (d, k = 1, more = {}) => out.push({ d, k, ...more });
  const two = (d, k) => { add(d, k); add(d, k, { flip: true }); };
  const dot = (x, y, s, k = 1, ry = s) => add(`M${x - s} ${y}a${s} ${ry} 0 1 0 ${2 * s} 0a${s} ${ry} 0 1 0 ${-2 * s} 0z`, k);
  const pair = (x, y, s, k, ry) => { dot(x, y, s, k, ry); dot(120 - x, y, s, k, ry); };
  const line = (d, w = 1.6, k = 'line') => add(d, k, { w }), lines = (d, w = 1.6, k = 'line') => { line(d, w, k); add(d, k, { w, flip: true }); };
  const has = p => L.parts.includes(p);
  const A = { L, cy: CY, r, f, out, add, two, dot, pair, line, lines, has };
  A.flame = (x, y, w, h) => { two(`M${x - w} ${y}Q${x} ${y + h * 1.7} ${x + w} ${y}z`, 'hot'); two(`M${x - w * .5} ${y}Q${x} ${y + h} ${x + w * .5} ${y}z`, 'w'); };
  A.gun = (x, y, h, w = 2.4) => { two(`M${x - w} ${y}v${-h}h${2 * w}v${h}z`, 3); two(`M${x - w - 1} ${y - h}h${2 * w + 2}v-3.500h${-2 * w - 2}z`, 2); };
  A.eyes = (y, s, spread) => EYES[L.head % 5](A, y, s, spread);
  A.wings = (x, y, reach, h) => (WINGS[L.wing] || WINGS.at(-1))(A, { x, y, reach, h, t: y - h * .3 });
  return A;
}
const EYES = [
  ({ pair }, y, s, spread) => pair(60 - spread, y, s, 'g'),
  ({ two }, y, s, spread) => two(`M${60 - spread - s} ${y - s}l${s * 2.2} ${s * .9}l${-s * .6} ${s}z`, 'g'),
  ({ dot }, y, s) => { dot(60, y, s * 1.5, 'g'); dot(60, y, s * .6, 'w'); },
  ({ add }, y, s, spread) => add(`M${60 - spread - s} ${y - s * .6}h${2 * (spread + s)}v${s * 1.2}h${-2 * (spread + s)}z`, 'g'),
  ({ pair }, y, s, spread) => { pair(60 - spread, y, s * .8, 'g'); pair(60 - spread * .4, y - s * 1.7, s * .55, 'g'); },
];
const WINGS = [
  ({ two }, { x, y, reach, h }) => two(`M${x} ${y - h}L${x - reach} ${y + h * .5}l2 6L${x} ${y + h * .5}z`, 2),                         // tam giác
  ({ two }, { x, y, reach, h, t }) => two(`M${x} ${y - h * .5}L${x - reach} ${t - h * .7}l-3 5L${x} ${y + h * .6}z`, 2),                     // cánh ngược
  ({ two }, { x, y, reach, h, t }) => two(`M${x} ${t}Q${x - reach * .6} ${y - h * 1.3} ${x - reach} ${y + h * .4}Q${x - reach * .6} ${y} ${x} ${y + h * .6}z`, 2), // cánh cong
  ({ two }, { x, y, reach, h }) => { two(`M${x} ${y - h * .4}h${-reach * .8}v${h * .8}h${reach * .8}z`, 2); two(`M${x - reach * .8} ${y - h}h-5v${h * 2}h5z`, 3); },    // tấm pin
  ({ two }, { x, y, reach, h }) => { for (const k of [0, 1, 2]) two(`M${x} ${y - h * .5 + k * h * .5}L${x - reach + k * 6} ${y - h * .6 + k * h * .65}l1 4L${x} ${y - h * .1 + k * h * .5}z`, k % 2 ? 3 : 2); }, // ba nan
  ({ two }, { x, y, reach, h, t }) => two(`M${x} ${t}L${x - reach * .6} ${y - h}L${x - reach} ${y}L${x - reach * .5} ${y - h * .1}L${x - reach * .7} ${y + h}L${x} ${y + h * .5}z`, 2), // cánh dơi
  ({ two, pair }, { x, y, reach, h }) => { two(`M${x} ${y - 3}h${-reach * .55}v6h${reach * .55}z`, 3); pair(x - reach * .7, y, h * .55, 2); pair(x - reach * .7, y, h * .25, 'g'); }, // động cơ tròn
  ({ two, lines }, { x, y, reach, h }) => { two(`M${x} ${y - h * .2}L${x - reach} ${y - h}v${h * 1.6}L${x} ${y + h * .5}z`, 2); lines(`M${x - 2} ${y}L${x - reach + 1} ${y - h * .2}`); },
];

/* Bối cảnh: tinh vân được tô ở bước 2, ở đây chỉ đặt các vật thể */
const SCENES = {
  planet({ r, f, ball }, { px, py, ps }) { ball(px, py, ps); if (r() < .5) ball(120 - px, f(10, 26), f(3, 6)); },
  rings({ f, sky, ball }, { px, py, ps }) { ball(px, py, ps * .8, 'bands'); sky.push({ oval: [px, py, ps * 1.5, ps * .36, f(-.5, .5)], around: 1, w: 2.4 }, { oval: [px, py, ps * 1.24, ps * .28, 0], around: 1, w: 1.5, same: 1 }); },
  moons({ f, ball }, { px, py, ps }) { ball(px, py, ps * .8); ball(120 - px, f(12, 28), f(5, 10)); ball(f(42, 78), f(7, 14), f(2.5, 4)); },
  sun({ r, f, sky }) { sky.push({ sun: [60, 48, f(24, 32)], rays: r.int(9, 15) }); },
  battle({ r, f, sky, ball }, { px }) { ball(px, 118, 44, 'ocean'); for (let i = 0; i < 7; i++) { const x = f(5, 115), y = f(5, 60), k = f(-7, 7); sky.push({ d: `M${x} ${y}l${f(14, 30)} ${k}l.3 1.900z`, k: r() < .5 ? 'hot' : 'heal' }); } },
  spiral({ r, f, sky }) { sky.push({ spiral: [60 + f(-22, 22), 34 + f(-8, 8), f(0, 6.28), r() < .5 ? 1 : -1] }); },
  aurora({ f, sky }) { sky.push({ aurora: [f(0, 9), f(.05, .09)] }); },
  hole({ f, sky }) { sky.push({ hole: [60, 46, f(-.35, .35)] }); },
};
function scenery({ L, r, f }) {
  const sky = [], ball = (x, y, s, style = r.of(['bands', 'craters', 'ocean', 'ice'])) => sky.push({ ball: [x, y, s], style });
  const px = r() < .5 ? f(8, 32) : f(88, 112), py = f(16, 38), ps = f(15, 30);
  SCENES[L.scene]?.({ r, f, sky, ball }, { px, py, ps });
  return sky;
}

/* Thân, mỗi kiểu một hàm. Kiểu không có tên ở đây vẽ như 'lord'. */
const HULLS = {
  fighter({ f, add, two, line, has, flame, gun, wings, L }) {
    const w = f(6, 11), n = f(8, 18), t = f(76, 84); flame(60 - w * .55, t - 1, w * .45, has('flame') ? 14 : 7); wings(60 - w + 2, f(56, 66), f(24, 42), f(10, 18));
    if (L.spiky || has('cannon')) gun(60 - w - f(6, 14), 60, f(16, 26), 1.8);
    add(`M60 ${n}Q${60 + w} ${n + 26} ${60 + w} ${t - 10}L${60 + w * .6} ${t}H${60 - w * .6}L${60 - w} ${t - 10}Q${60 - w} ${n + 26} 60 ${n}z`, 1);
    two(`M${60 - w * .7} ${t - 14}l${-f(5, 11)} ${f(10, 15)}l${w * .8} -2z`, 3); add(`M60 ${n + 14}q${w * .6} 9 ${w * .45} 20h${-w * .9}q${-w * .15} -11 ${w * .45} -20z`, 'g'); line(`M${60 - w * .8} ${t - 18}h${w * 1.6}`);
  },
  cruiser({ r, f, add, pair, has, flame, gun, wings, L }) {
    const w = f(10, 17), n = f(8, 15), steps = r.int(2, 4); flame(60 - w * .5, 86, 3.500, has('flame') ? 13 : 7); wings(60 - w + 1, f(64, 72), f(12, 30), f(9, 15));
    add(`M60 ${n}L${60 + w * .5} ${n + 14}V${n + 26}L${60 + w} ${n + 36}V80l${-w * .4} 7H${60 - w * .6}l${-w * .4} -7V${n + 36}L${60 - w * .5} ${n + 26}V${n + 14}z`, 1);
    for (let i = 0; i < steps; i++) { const y = n + 40 + i * 10; if (y > 76) break; add(`M${60 - w * .6} ${y}h${w * 1.2}v5h${-w * 1.2}z`, i % 2 ? 2 : 3); pair(60 - w * .75, y + 2.500, 1.100, 'g'); }
    add(`M54 ${n + 20}h12l3 12h-18z`, 2); add(`M56 ${n + 23}h8l1 4h-10z`, 'g'); if (L.spiky || has('cannon')) gun(60 - w * .85, n + 40, f(12, 20), 2);
  },
  drone({ f, add, two, dot, has, flame, gun, wings, L, cy }) {
    const s = f(15, 22); wings(60 - s + 2, cy, f(14, 28), f(8, 15)); if (has('flame')) flame(60 - s * .4, cy + s - 3, 4, 12); if (L.spiky) for (const a of [-2.500, -2, -1.570]) { const x = 60 + s * Math.cos(a), y = cy + s * Math.sin(a), X = 60 + (s + 9) * Math.cos(a), Y = cy + (s + 9) * Math.sin(a); two(`M${(x - 3).toFixed(1)} ${(y + 2).toFixed(1)}L${X.toFixed(1)} ${Y.toFixed(1)}L${(x + 3).toFixed(1)} ${(y + 1).toFixed(1)}z`, 3); }
    dot(60, cy, s, 1); add(`M${60 - s} ${cy}a${s} ${s} 0 0 0 ${2 * s} 0q${-s} ${f(5, 11)} ${-2 * s} 0z`, 3); dot(60, cy - 2, s * .52, 2); dot(60, cy - 2, s * .36, 'g'); dot(62, cy - 5, s * .1, 'w'); if (has('cannon')) gun(60 - s * .8, cy + 4, 18, 2);
  },
  mech({ f, add, two, dot, line, lines, has, eyes, wings, L }) {
    const w = f(14, 20), hy = f(22, 27), leg = f(5, 7.500); if (L.wing < 5) wings(60 - w + 3, 42, f(16, 28), f(9, 16));
    two(`M${60 - w * .75} 66l${-3} 13l-2 13h${leg * 2}l1 -13l3 -13z`, 3); two(`M${60 - w * .75 - 8} 90h${leg * 2 + 5}v5h${-leg * 2 - 5}z`, 2);
    two(`M${60 - w - 2} 42l-8 5l-2 18l4 1l4 6h5l1 -8l2 -14z`, 3); if (has('cannon') || L.spiky) two(`M${60 - w - 11} 62h9v20h-9z`, 2);
    add(`M${60 - w} 38h${2 * w}l-4 21l-5 10h${-2 * w + 18}l-5 -10z`, 1); two(`M${60 - w + 2} 36q-13 -2 -13 11h12z`, 2); dot(60, 50, f(4, 6.500), 2); dot(60, 50, 3, 'g'); line(`M${60 - w * .55} 61h${w * 1.1}`);
    const h = f(8, 11); if (L.head > 4) two(`M${60 - h + 1} ${hy - 3}l${-f(4, 9)} ${-f(8, 14)}l8 5z`, 2); add(`M${60 - h} ${hy + 10}v-12q0 -8 ${h} -9q${h} 1 ${h} 9v12l-4 4h${-2 * h + 8}z`, 1); eyes(hy + 2, 2.600, h * .5); lines(`M57 ${hy + 9}v3`, 1.400);
  },
  beast({ r, f, add, two, pair, eyes, wings, L }) {
    const w = f(17, 24), n = r.int(2, 4); for (let i = 0; i < n; i++) { const x = 60 - w * .8 + i * 7, d = f(8, 26), e = f(-9, 9); two(`M${x - 4} 66q${-d} 8 ${-d * .7} ${20 + e}q-1 7 5 6q3 -1 1 -5q-3 -12 ${d * .7 + 5} -17z`, i % 2 ? 3 : 2); }
    if (L.wing > 3) wings(60 - w + 4, 48, f(18, 30), f(10, 17)); if (L.spiky) for (const [x, y] of [[-w * .9, 40], [-w * .5, 30]]) two(`M${60 + x - 4} ${y + 5}l-4 -15l12 9z`, 'w');
    add(`M${60 - w} 56Q${60 - w - 3} 26 60 ${f(18, 26)}Q${60 + w + 3} 26 ${60 + w} 56Q${60 + w - 2} 76 60 ${f(76, 84)}Q${60 - w + 2} 76 ${60 - w} 56z`, 1);
    for (let i = 0; i < 3; i++) pair(60 - w * f(.35, .75), f(32, 40) , f(1.200, 2.600), 3); eyes(47, f(3.500, 5), w * .42);
    const m = f(8, 13); add(`M${60 - m} 60q${m} ${f(4, 13)} ${2 * m} 0q${-m} 16 ${-2 * m} 0z`, 'v'); two(`M${60 - m + 1.500} 61l3 7l2.500 -5.500z`, 'w'); two('M56.500 64l1.700 5l2 -5z', 'w');
  },
  station({ f, add, two, dot, pair, line, has, flame, gun, L, cy }) {
    const w = f(26, 40), h = f(5, 8), top = f(12, 20); if (has('flame')) flame(48, 80, 4, 12); two(`M${60 - w} ${cy - h}l-6 -${f(6, 15)}h5l5 -7l3 7v14z`, 2); if (has('cannon') || L.spiky) gun(60 - w * .62, cy - h + 1, f(12, 20), 2.600);
    add(`M54 ${top}h12l5 ${cy - top}l-3 26l-8 9l-8 -9l-3 -26z`, 1); add(`M${60 - w} ${cy - h}h${2 * w}l4 ${h}l-4 ${h}h${-2 * w}l-4 ${-h}z`, 3); for (let x = 60 - w + 5; x < 58; x += 7) pair(x, cy, 1.700, 'g');
    add(`M${60 - 13} ${cy - 13}h26l4 13l-4 13h-26l-4 -13z`, 2); dot(60, cy, 7.500, 1); dot(60, cy, 5, 'g'); line(`M60 ${top}v-8`, 2); dot(60, top - 9, 2, 'g'); line(`M54 ${top + 12}h12M53 ${top + 18}h14`);
  },
  walker({ r, f, add, two, pair, has, eyes, L }) {
    const w = f(20, 28), legs = r.int(2, 3); for (let i = 0; i < legs; i++) { const x = 60 - w * .8 + i * 9, o = f(9, 22) - i * 5, u = f(6, 16); two(`M${x} 58l${-o} ${-u}l-4 3l${-3} ${34 + u - 10}l4 1l3 ${-24 - u + 8}l${o + 3} 7z`, i % 2 ? 2 : 3); }
    if (has('cannon') || L.spiky) { add(`M56 38h8V${f(8, 18)}h-8z`, 3); add('M54.500 18h11v-5h-11z', 2); } add(`M${60 - w} 60l5 -15l10 -8h${2 * w - 30}l10 8l5 15l-6 9h${-2 * w + 12}z`, 1); add(`M${60 - w + 6} 60h${2 * w - 12}l-4 5h${-2 * w + 20}z`, 3); add(`M46 46q14 -12 28 0l-3 7h-22z`, 2); eyes(48, 2.600, 7); pair(60 - w * .7, 54, 1.800, 'w');
  },
  duck({ add, two, dot, pair }) {
    dot(60, 68, 28, 1, 19); two('M34 66q-12 -10 -14 -20q14 0 24 12z', 2); dot(60, 38, 17, 1); add('M49 42q11 -7 22 0q-2 9 -11 9t-11 -9z', 'hot'); pair(52, 34, 3.200, 'w'); pair(52.500, 34, 1.500, 'v'); add('M39 36a21 21 0 1 1 42 0', 'bub'); dot(60, 13, 3, 'g');
  },
  lord({ f, add, two, dot, lines, eyes, L }) {
    const w = f(23, 31), h = f(12, 16); if (L.wing % 2) two(`M${60 - w + 5} 70Q${60 - w - 13} 40 ${60 - w + 2} ${f(14, 26)}Q${60 - w + 9} 46 48 60z`, 3); add(`M${60 - w} 101q0 -26 ${w - 9} -29h18q${w - 9} 3 ${w - 9} 29z`, 1); two(`M${60 - w - 2} 90q-2 -19 17 -19l3 9q-9 3 -10 12z`, 2); add('M50 74l10 12l10 -12v-7h-20z', 3); dot(60, 90, 3.500, 'g');
    if (L.head > 3) two(`M${60 - h + 2} 34q${-f(7, 15)} -4 ${-f(6, 12)} ${-f(16, 24)}q8 9 18 9z`, 2); if (L.head === 2 || L.head === 6) add(`M54 26L60 ${f(3, 10)}L66 26z`, 2);
    add(`M${60 - h} 44Q${60 - h - 1} 20 60 20Q${60 + h + 1} 20 ${60 + h} 44l-3 17l-7 9h-${2 * h - 20}l-7 -9z`, 1); if (L.head % 2) add(`M${60 - h + 3} 38q${h - 3} -8 ${2 * h - 6} 0v11q${-h + 3} 8 ${-2 * h + 6} 0z`, 'v'); eyes(44, 3, h * .48); lines('M56 61v5M59 61v6', 1.400);
  },
};

/* Sau thân: phụ kiện theo hiệu ứng, vẽ theo thứ tự này */
const EXTRAS = {
  plate({ two, lines }) { two(`M13 40l13 -5l5 4v28q-3 9 -11 12q-8 -4 -9 -12z`, 2); lines('M14 47l7 6l8 -6M14 58l7 6l8 -6'); },
  dish({ add, dot, line }) { line('M88 34l9 -12', 2.400); add('M88 13q3 14 17 17q4 -15 -17 -17z', 2); dot(99, 17, 2, 'g'); },
  cross({ f, add }) { for (const [x, y] of [[f(12, 24), f(66, 84)], [f(96, 108), f(62, 82)]]) add(`M${x - 2} ${y - 6}h4v4h4v4h-4v4h-4v-4h-4v-4h4z`, 'heal'); },
  fins({ two }) { two(`M10 88l10 -9l10 9v5l-10 -8l-10 8zM10 80l10 -9l10 9v4l-10 -8l-10 8z`, 'hot'); },
  claw({ two }) { two(`M31 78q-17 -3 -16 -19q1 7 6 9q-1 -7 3 -12q0 10 5 12q4 3 7 6z`, 'hot'); },
  core({ add }) { add('M63 62l-9 13h6l-3 11l11 -15h-6l4 -9z', 'hot'); },
  escort({ f, add }) { for (const [x, y] of [[f(10, 22), f(20, 34)], [f(98, 110), f(26, 40)], [f(8, 20), f(48, 58)]]) add(`M${x} ${y - 6}l5 10l-5 -2l-5 2z`, 2); },
  ice({ add }) { for (const [x, y, s] of [[14, 84, 9], [25, 90, 6], [105, 85, 9], [95, 91, 5]]) add(`M${x} ${y - s * 1.6}l${s * .5} ${s}l${-s * .5} ${s * 1.4}l${-s * .5} ${-s * 1.4}z`, 'ice'); },
  drip({ add }) { for (const [x, y] of [[22, 80], [35, 87], [98, 82], [86, 88]]) add(`M${x} ${y - 7}q5 7 0 11q-5 -4 0 -11z`, 'heal'); },
  skull({ add, dot }) { add('M91 74q0 -10 9 -10t9 10q0 4 -3 5v5h-12v-5q-3 -1 -3 -5z', 'w'); dot(97, 74, 2, 'v'); dot(103, 74, 2, 'v'); },
  waves({ lines }) { for (const k of [0, 7, 14]) lines(`M${27 - k} ${40 - k * .6}q${-6 - k * .3} ${14 + k * .5} 0 ${28 + k}`, 2, 'glow'); },
  bubble({ add, cy }) { add(`M17 ${cy - 2}a43 41 0 1 0 86 0a43 41 0 1 0 -86 0z`, 'bub'); },
};

function artShapes(L) {
  const A = pen(L), { add, line, has, out } = A;
  const sky = scenery(A);

  /* Trước thân: những thứ nằm phía sau */
  if (has('portal')) { add(`M22 ${CY}a38 38 0 1 0 76 0a38 38 0 1 0 -76 0zM30 ${CY}a30 30 0 1 1 60 0a30 30 0 1 1 -60 0z`, 'g', { hollow: true }); }
  if (has('rings')) for (const s of [44, 35]) line(`M${60 - s} ${CY}a${s} ${s * .9} 0 1 0 ${2 * s} 0a${s} ${s * .9} 0 1 0 ${-2 * s} 0z`, 2, 'glow');

  (Object.hasOwn(HULLS, L.plan) ? HULLS[L.plan] : HULLS.lord)(A);

  for (const [name, draw] of Object.entries(EXTRAS)) if (has(name)) draw(A);

  return { sky, hull: out };
}

/* ---------- Tô điểm ảnh ---------- */
const PW = 84, PH = 70, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], grain = (x, y) => BAYER[(y & 3) * 4 + (x & 3)] / 16 - .47;
function hsl(h, s, l) { h = (h % 360 + 360) % 360; l = Math.max(0, Math.min(1, l)); s = Math.max(0, Math.min(1, s)); const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; }
function makeNoise(r) { const G = Array.from({ length: 1024 }, r), one = (a, b) => { const i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, g = (p, q) => G[p * 31 + q * 57 & 1023], s = t => t * t * (3 - 2 * t); return (g(i, j) * (1 - s(u)) + g(i + 1, j) * s(u)) * (1 - s(v)) + (g(i, j + 1) * (1 - s(u)) + g(i + 1, j + 1) * s(u)) * s(v); }; return (x, y) => one(x, y) * .55 + one(x * 2.1 + 9, y * 2.1) * .3 + one(x * 4.3, y * 4.3 + 7) * .15; }
// Dải năm tông của một màu: bóng ngả xanh lạnh, vùng sáng ngả về phía ánh sao.
const ramp = (h, s, l) => [-.27, -.14, 0, .15, .31].map((d, i) => hsl(h + (h > 200 || h < 30 ? 1 : -1) * (i - 2) * -5, s * (i === 4 ? .75 : 1), Math.max(.045, Math.min(.96, l + d * (d < 0 ? Math.min(1, l * 2) : 1.05)))));
function palette(L) {
  const h = L.hue, h2 = L.hue2, lit = .45 + L.tone * .1 + (L.gray ? .1 : 0), full = L.gray ? .22 : 1, full2 = L.gray2 ? .22 : 1, far = 145 + L.seed % 75;
  return { far, sky: 198 + L.seed % 36, 1: ramp(h, (.62 + L.tone * .25) * full, lit), 2: ramp(h2, .75 * full2, .52), 3: ramp(h, .32 * full, lit - .19), g: ramp(168, .9, .68), w: ramp(196, .5, .84), v: ramp(215, .55, .1), hot: ramp(198, 1, .6), heal: ramp(105, .75, .56), ice: ramp(194, .95, .78), glow: ramp(168, .8, .62), bub: ramp(172, 1, .78), line: ramp(215, .6, .1), ink: hsl(215, .65, .045), rim: hsl(far, .85, .72) };
}
const SHINE = { g: 1, hot: 1, heal: .7, ice: .7, glow: .55, bub: .45 }; // bộ phận tự phát sáng
const pad = {}; function sheet(name) { if (!pad[name]) { const c = document.createElement('canvas'); c.width = PW; c.height = PH; pad[name] = c.getContext('2d', { willReadFrequently: true }); } return pad[name]; }
function mask(q, size) { // những điểm ảnh mà khối này phủ lên
  const x = sheet('mask'), path = q.oval ? new Path2D() : new Path2D(q.d); if (q.oval) { const [a, b, c, d, t] = q.oval; path.ellipse(a, b, c, d, t, 0, 7); }
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, PW, PH); x.setTransform(PW / 120, 0, 0, PH / 100, 0, 0); if (size) { x.translate(60 - 60 * size, 52 - 52 * size); x.scale(size, size); } if (q.flip) x.transform(-1, 0, 0, 1, 120, 0);
  if (q.w || q.k === 'bub') { x.lineWidth = Math.max(1.55, q.w || 1.8) / (size || 1); x.stroke(path); } else x.fill(path, q.hollow ? 'evenodd' : 'nonzero');
  const d = x.getImageData(0, 0, PW, PH).data, m = new Uint8Array(PW * PH); let n = 0, top = PH, low = 0, left = PW, right = 0; for (let i = 0; i < m.length; i++) if (d[i * 4 + 3] > 110) { m[i] = 1; n++; const y = i / PW | 0, z = i % PW; if (y < top) top = y; if (y > low) low = y; if (z < left) left = z; if (z > right) right = z; } return { m, n, top, tall: low - top + 1, wide: right - left + 1 };
}
function dome(m, reach) { // phồng khối lên: càng xa mép càng cao
  const d = new Float32Array(m.length), g = (x, y) => x < 0 || y < 0 || x >= PW || y >= PH ? 0 : d[y * PW + x]; for (let i = 0; i < m.length; i++) if (m[i]) { const x = i % PW, y = i / PW | 0; d[i] = Math.min(g(x - 1, y) + 1, g(x, y - 1) + 1, g(x - 1, y - 1) + 1.4, g(x + 1, y - 1) + 1.4, 99); }
  for (let i = m.length - 1; i >= 0; i--) if (m[i]) { const x = i % PW, y = i / PW | 0; d[i] = Math.min(d[i], g(x + 1, y) + 1, g(x, y + 1) + 1, g(x + 1, y + 1) + 1.4, g(x - 1, y + 1) + 1.4); }
  for (let i = 0; i < d.length; i++) if (d[i]) { const t = 1 - Math.min(1, d[i] / reach); d[i] = Math.sqrt(1 - t * t); } return d;
}
const N2 = PW * PH, SX = PW / 120, SY = PH / 100;
const tone = (R, v, x, y, mix = .95) => R[Math.max(0, Math.min(4, Math.round(v * 4 + grain(x, y) * mix)))];
const swatch = (list, v) => list[Math.max(0, Math.min(list.length - 1, Math.round(v)))];
const inside = (x, y) => x >= 0 && y >= 0 && x < PW && y < PH;
const eachPixel = fn => { for (let i = 0; i < N2; i++) fn(i, i % PW, i / PW | 0); };
// Năm mức sáng của vòng xoáy, đĩa bồi tụ và cực quang: ngưỡng từ cao xuống thấp.
const level = (v, cuts, colors) => colors[cuts.findIndex(c => v > c)] ?? colors.at(-1);

/* Tinh vân và sao */
function nebula(S) {
  const { L, C, r, noise, col } = S, strong = L.scene === 'nebula' ? 1.5 : L.scene === 'hole' ? .8 : 1, a0 = r() * 3, N = [[3, 6, 12], hsl(C.sky, .7, .075), hsl(C.sky, .7, .14), hsl((C.sky + C.far) / 2, .65, .22), hsl(C.far, .6, .33), hsl(C.far, .65, .5)];
  eachPixel((i, x, y) => { const d = (y / PH - .45) - (x / PW - .5) * Math.sin(a0) * .9, n = noise(x / 19 + 3, y / 15 + 5), v = (Math.exp(-d * d * 6) * .65 + .2) * n * n * 13 * strong - .9; col[i] = swatch(N, v + grain(x, y) * .9); });
  for (let i = 0; i < 70; i++) col[r.int(0, N2 - 1)] = r.of([[234, 246, 255], [150, 208, 255], [150, 240, 200], [70, 110, 140], [70, 110, 140]]);
}

/* Vật thể trên trời */
const SURFACE = { // độ sáng và dải màu tại một điểm trên hành tinh
  bands(p, S) { if (Math.sin(p.v * 6 + p.n * 4) > .5) p.R = S.far2; p.t += Math.sin(p.v * 11 + p.n * 6) * .11; },
  craters(p) { p.t -= p.n > .6 ? .2 : p.n < .36 ? -.08 : 0; },
  ocean(p, S) { if (p.n > .52) p.R = S.far2; p.t += p.n > .64 ? .16 : 0; },
  ice(p) { p.t += (p.n - .5) * .5; },
};
function ballPixel(S, x, y, { cx, cy, s, style }) {
  const u = (x + .5 - cx) / s, v = (y + .5 - cy) / s, q = u * u + v * v; if (q > 1) return;
  const z = Math.sqrt(1 - q), n = S.noise(u * 2.6 + 20, v * 2.6 + cx), light = Math.max(0, -u * .58 - v * .55 + z * .6), p = { v, n, t: light * 1.05, R: S.far };
  (SURFACE[style] || SURFACE.ice)(p, S);
  if (z < .42 && light > .25) p.t += .22;
  S.col[y * PW + x] = tone(p.R, p.t, x, y);
}
const SKY = {
  ball(S, q) {
    const [x0, y0, s0] = q.ball, b = { cx: x0 * SX, cy: y0 * SY, s: s0 * SX, style: q.style };
    for (let y = Math.max(0, Math.floor(b.cy - b.s)); y <= Math.min(PH - 1, b.cy + b.s); y++) for (let x = Math.max(0, Math.floor(b.cx - b.s)); x <= Math.min(PW - 1, b.cx + b.s); x++) ballPixel(S, x, y, b);
  },
  oval(S, q) {
    if (q.same) q.oval[4] = S.turn; else S.turn = q.oval[4];
    const { m } = mask(q), [cx, cy] = q.oval, c = Math.cos(-S.turn), s = Math.sin(-S.turn), size = q.oval[2] / 1.5 * .8;
    eachPixel((i, px, py) => { if (!m[i]) return; const x = (px + .5) / SX - cx, y = (py + .5) / SY - cy, ly = x * s + y * c; if (ly < 0 && x * x + y * y < size * size) return; S.col[i] = tone(ramp(190, .5, .7), .5 + (i % 3) * .12 - x / q.oval[2] * .3, px, py); });
  },
  sun(S, q) {
    const [cx, cy, s] = q.sun;
    eachPixel((i, px, py) => { const x = (px + .5) / SX - cx, y = (py + .5) / SY - cy, d = Math.hypot(x, y), ray = Math.sin(Math.atan2(y, x) * q.rays) > 0; if (d < s) { S.col[i] = tone(ramp(S.C.far, .7, .55), 1 - d / s * .75 + (S.noise(x / 7 + 9, y / 7 + 9) - .5) * .5, px, py); return; } const v = 1.05 - (d - s) / 48 + (ray ? .15 : -.3) + grain(px, py) * .5; if (v > .35) S.col[i] = level(v, [.85, .6], [S.far[3], S.far[2], S.far[1]]); });
  },
  spiral(S, q) {
    const [cx, cy, a, way] = q.spiral, { far } = S;
    eachPixel((i, px, py) => { const x = (px + .5) / SX - cx, y = ((py + .5) / SY - cy) * 1.75, d = Math.hypot(x, y) + .01, arm = Math.cos(2 * (Math.atan2(y, x) * way - Math.log(d) * 2.1) + a), v = Math.exp(-d / 11) * 1.5 + Math.max(0, arm) * Math.exp(-d / 34) * (.55 + S.noise(x / 6 + 30, y / 6 + 30)) + grain(px, py) * .22; if (v > .24) S.col[i] = level(v, [1, .74, .52, .36], [[234, 250, 255], far[4], far[3], far[2], far[1]]); });
  },
  aurora(S, q) {
    const [o, w] = q.aurora;
    for (let x = 0; x < PW; x++) for (const [k, R] of [[0, S.far], [1, S.far2]]) {
      const top = 8 + k * 7 + Math.sin(x * w + o + k * 2) * 8 + S.noise(x / 9 + k * 40, 3) * 10, len = 16 + S.noise(x / 4 + 50, k * 9) * 20;
      for (let y = Math.max(0, Math.floor(top)); y < Math.min(PH, top + len); y++) { const v = 1 - (y - top) / len + grain(x, y) * .55; if (v > .2) S.col[y * PW + x] = level(v, [.9, .66, .42], [R[4], R[3], R[2], R[1]]); }
    }
  },
  hole(S, q) {
    const [cx, cy, t] = q.hole, c = Math.cos(t), s = Math.sin(t);
    eachPixel((i, px, py) => { const X = (px + .5) / SX - cx, Y = (py + .5) / SY - cy, x = X * c + Y * s, y = -X * s + Y * c, d = Math.hypot(x, y), swirl = S.noise(d / 5 + 60, Math.atan2(y, x) * 1.6 + d / 9 + 20), e = Math.hypot(x, y * 4.6), g = grain(px, py) * .3; holeCore(S, i, { d, swirl, g }); if (e > 27 && e < 57 && (y > 0 || d > 25)) holeDisk(S, i, 1 - Math.abs(e - 38) / 20 + (swirl - .5) * .7 + g); });
  },
  shape(S, q) { const { m } = mask(q); eachPixel(i => { if (m[i]) { S.col[i] = S.C[q.k][3]; S.lamp[i] = .5; } }); },
};
function holeCore({ col, C, far }, i, { d, swirl, g }) { // lòng đen và vành sáng
  if (d < 25) { col[i] = [0, 2, 6]; return; }
  const v = Math.exp(-(d - 25) / 13) * (.75 + swirl * .8) + g;
  if (v > .24) col[i] = level(v, [.95, .74, .54, .38], [[240, 252, 255], C.g[3], far[3], far[2], far[1]]);
}
function holeDisk({ col, far }, i, v) { if (v > .3) col[i] = level(v, [.9, .65], [[240, 252, 255], far[4], far[2]]); } // đĩa bồi tụ
const skyKind = q => ['ball', 'oval', 'sun', 'spiral', 'aurora', 'hole'].find(k => q[k]) || 'shape';

function sparkDot({ col, lamp }, u, v, k, s) {
  if (!inside(u, v)) return;
  const i = v * PW + u; col[i] = k ? Math.abs(k) === s && s > 1 ? [70, 130, 170] : [165, 220, 255] : [255, 255, 255]; if (!k) lamp[i] = .5;
}
function drawSparks(S, sparks) { for (const [x, y, s] of sparks) for (let k = -s; k <= s; k++) { sparkDot(S, x + k, y, k, s); sparkDot(S, x, y + k, k, s); } }

/* Nhân vật */
function outline(S, m) { // viền đậm quanh khối
  eachPixel((i, x) => { if (!m[i] && ((x && m[i - 1]) || (x < PW - 1 && m[i + 1]) || (i >= PW && m[i - PW]) || (i < N2 - PW && m[i + PW]))) { S.col[i] = S.C.ink; S.kind[i] = 'ink'; S.lamp[i] = 0; } });
}
// Vân bề mặt: mỗi hàm trả về độ sáng cộng thêm. mx: toạ độ ngang đối xứng.
const SOFT = (S, { skin, mx, y }) => { const s = S.noise(mx / 5 + 70, y / 5); if (skin < 3 ? s > .58 : Math.sin(y * 1.1 + s * 6) > .75) return -.2; return s < .33 ? .1 : 0; };
const HARD = {
  1: (S, { y }) => y % 6 === 0 ? -.26 : 0,
  2: (S, { mx, y }) => y % 7 === 0 || (mx + (Math.floor(y / 7) % 2) * 4) % 9 === 0 ? -.24 : 0,
  3: (S, { mx }) => mx % 5 === 0 ? -.2 : 0,
  5: (S, { mx, y }) => S.noise(mx / 3 + 90, y / 3) > .62 ? -.15 : 0,
};
const isPort = (skin, mx, y) => skin === 4 && y % 8 === 2 && mx % 3 === 0; // ô cửa sổ phát sáng
function slope(h, i, x, y) { return [((x < PW - 1 ? h[i + 1] : 0) - (x ? h[i - 1] : 0)) / 2, ((y < PH - 1 ? h[i + PW] : 0) - (y ? h[i - PW] : 0)) / 2]; }
function solidPixel(S, P, i) {
  const x = i % PW, y = i / PW | 0, mx = Math.min(x, PW - 1 - x), { h, shine, skin, soft, top, tall, R } = P, [dx, dy] = slope(h, i, x, y);
  let v = shine ? .3 + h[i] * .42 + dy * .5 : .43 + dx * 1.25 + dy * 1.7 + (h[i] - .7) * .3 - (y - top) / tall * .2;
  if (skin >= 0 && h[i] > .5) {
    if (!soft && isPort(skin, mx, y)) { S.col[i] = S.C.g[3]; S.lamp[i] = .35; return; }
    const texture = soft ? SOFT : HARD[skin];
    if (texture) v += texture(S, { skin, mx, y });
  }
  S.col[i] = tone(R, v, x, y, .5);
}
const plain = q => q.k === 'w' || q.k === 'v';
function paintPart(S, q) {
  const { L, C } = S, { m, n, top, tall, wide } = mask(q, L.size), solid = !q.w && q.k !== 'bub', shine = SHINE[q.k] || 0; if (!n) return;
  if (solid && n > 3) outline(S, m);
  const reach = Math.max(1.6, Math.min(7.5, Math.min(tall, wide) / 2.1)), h = solid ? dome(m, reach) : null, R = C[q.k], skin = solid && !shine && n > 70 && !plain(q) ? ((q.d.length * 7 + L.seed) % 6) : -1;
  const P = { h, shine, skin, soft: ['beast', 'duck', 'lord'].includes(L.plan), top, tall, R };
  eachPixel((i, x, y) => {
    if (!m[i]) return;
    S.kind[i] = q.k; S.lamp[i] = shine;
    if (!solid) S.col[i] = R[q.k === 'line' ? 1 : 2 + ((x + y) % 5 === 0)]; else solidPixel(S, P, i);
  });
}

/* Viền hắt sáng từ tinh vân */
const lit = k => k && k !== 'ink' && k !== 'line' && !SHINE[k];
const rimEdge = (kind, i, step) => kind[i + step] === 'ink' && !kind[i + 2 * step];
function rimLight({ kind, col, C }) {
  for (let y = 0; y < PH - 2; y++) for (let x = 0; x < PW - 2; x++) { const i = y * PW + x; if (lit(kind[i]) && (rimEdge(kind, i, 1) || rimEdge(kind, i, PW))) col[i] = col[i].map((c, j) => Math.round(c * .45 + C.rim[j] * .55)); }
}

/* Quầng sáng */
function spread(S, glow, i) {
  const x = i % PW, y = i / PW | 0;
  for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const d = Math.hypot(a, b), u = x + a, v = y + b; if (d > 4.3 || !inside(u, v)) continue; const w = S.lamp[i] * (4.6 - d) * .012, j = v * PW + u; for (const c of [0, 1, 2]) glow[c][j] += S.col[i][c] * w; }
}
const EDGES = ['ink', 'line', 'bub', 'glow'];
const blueprint = (k, x, y) => EDGES.includes(k) ? [150, 232, 255] : k ? [22, 74, 108] : x % 7 === 0 || y % 7 === 0 ? [18, 54, 82] : [9, 33, 54];
const glowGain = (lamp, k) => lamp ? .12 : k ? .5 : 1;
function compose(S) { // bốn lớp ảnh từ lưới màu, loại điểm và độ sáng
  const { col, kind, lamp } = S, glow = [new Float32Array(N2), new Float32Array(N2), new Float32Array(N2)];
  eachPixel(i => { if (lamp[i]) spread(S, glow, i); });
  const full = new Uint8ClampedArray(N2 * 4), pulse = new Uint8ClampedArray(N2 * 4), cut = new Uint8ClampedArray(N2 * 4), plan = new Uint8ClampedArray(N2 * 4);
  eachPixel((i, x, y) => {
    const k = kind[i], g = glow.map(c => Math.min(130, c[i]) * glowGain(lamp[i], k)), q = Math.max(...g), step = q ? Math.max(0, Math.round(q / 22 + grain(x, y) * .8)) * 22 / q : 0;
    full.set([col[i][0] + g[0] * step, col[i][1] + g[1] * step, col[i][2] + g[2] * step, 255], i * 4); if (k) cut.set([...col[i], 255], i * 4);
    if (lamp[i] || step) pulse.set([...(lamp[i] ? col[i].map(c => c + 70) : g.map(c => 90 + c * 1.6)), lamp[i] ? 210 : Math.min(150, q * step * 1.5)], i * 4);
    plan.set([...blueprint(k, x, y), 255], i * 4);
  });
  return { full, pulse, cut, plan };
}

function paintLook(L) {
  const { sky, hull } = artShapes(L), C = palette(L), r = dice('to mau' + L.seed), noise = makeNoise(r);
  const S = { L, C, r, noise, col: new Array(N2), kind: new Array(N2).fill(null), lamp: new Float32Array(N2), turn: 0 };
  nebula(S);
  const sparks = []; for (let i = r.int(3, 6); i; i--) sparks.push([r.int(3, PW - 4), r.int(3, PH - 20), r.int(1, 3)]);
  S.far = ramp(C.far, .6, .38); S.far2 = ramp(C.far + 45, .55, .4);
  for (const q of sky) SKY[skyKind(q)](S, q);
  drawSparks(S, sparks);
  for (const q of hull) paintPart(S, q);
  rimLight(S);
  return compose(S);
}
const toImage = data => { const x = sheet('out'); x.putImageData(new ImageData(data, PW, PH), 0, 0); return x.canvas.toDataURL(); };
const memory = new WeakMap(); // tranh vẽ một lần rồi nhớ lại, mất khi lá không còn dùng
function pixelArt(L, kind = 'full') { // full: tranh; pulse: lớp sáng nhấp nháy; plan: bản vẽ kỹ thuật; cut: chỉ có nhân vật
  let m = memory.get(L); if (!m) memory.set(L, m = { raw: paintLook(L) }); return m[kind] || (m[kind] = toImage(m.raw[kind]));
}
function sparkle(seed, n = 16) { // lớp ánh sao lấp lánh cho ấn bản đặc biệt
  const r = dice('anh sao' + seed), d = new Uint8ClampedArray(PW * PH * 4), dot = (x, y, a) => { if (x >= 0 && y >= 0 && x < PW && y < PH) d.set([225, 250, 255, a], (y * PW + x) * 4); };
  for (; n; n--) { const x = r.int(2, PW - 3), y = r.int(2, PH - 3), s = r.int(0, 3); dot(x, y, 255); for (let k = 1; k <= s; k++) for (const [a, b] of [[k, 0], [-k, 0], [0, k], [0, -k]]) dot(x + a, y + b, 230 - k * 60); } return toImage(d);
}

// Dải ngân hà pixel làm nền trang. glow: độ sáng của dải sao.
function galaxy(w, h, glow, seed = 'ngan ha') {
  const r = dice(seed), noise = makeNoise(r), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), img = x.createImageData(w, h), steps = [[3, 8, 15], [5, 18, 34], [8, 38, 66], [14, 74, 104], [30, 128, 122], [104, 214, 158]];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const d = (j / h - .5) - (i / w - .5) * -.55, n = noise(i / 23, j / 15), v = (Math.exp(-d * d * 7) * (.35 + n) + n * .28) * glow * 4.2 - .35 + grain(i, j) * .9; img.data.set([...steps[Math.max(0, Math.min(5, Math.round(v)))], 255], (j * w + i) * 4); }
  x.putImageData(img, 0, 0); for (let k = 0; k < w * h / 95; k++) { x.fillStyle = r.of(['#eaf6ff', '#8fd0ff', '#8ff0bd', '#3d6b8c', '#3d6b8c']); x.fillRect(r.int(0, w - 1), r.int(0, h - 1), 1, 1); } return c.toDataURL();
}
