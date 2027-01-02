// Sinh lá bài. Mỗi lá được quyết định hoàn toàn bởi một mã 12 ký tự lấy ngẫu nhiên.
// Không có kho lá nào được tạo sẵn: lá chỉ ra đời đúng lúc được bốc, bằng hàm makeCard().
// Lá = hệ, công, thủ, giá + từ khóa + 1 đến 2 hiệu ứng. Hiệu ứng = khi nào + điều kiện + làm gì + với ai + bao nhiêu.

/* ---------- Số ngẫu nhiên ---------- */
const ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // 32 ký tự, mã 12 ký tự = 2^60 khả năng
function newCode() {
  const a = new Uint8Array(12); crypto.getRandomValues(a);
  return [...a].map(x => ABC[x & 31]).join('').replace(/(.{4})(?=.)/g, '$1-');
}
function dice(text) { // biến mã thành dãy số ngẫu nhiên cố định
  let h = 1779033703 ^ text.length, k = 2654435769;
  for (const ch of text) { h = Math.imul(h ^ ch.charCodeAt(0), 3432918353); h = h << 13 | h >>> 19; k = Math.imul(k ^ ch.charCodeAt(0), 2246822507) + h | 0; }
  let a = h >>> 0, b = k >>> 0, c = h ^ k, d = 1;
  const r = () => { a |= 0; b |= 0; c |= 0; d |= 0; const t = (a + b | 0) + d | 0; d = d + 1 | 0; a = b ^ b >>> 9; b = c + (c << 3) | 0; c = c << 21 | c >>> 11; c = c + t | 0; return (t >>> 0) / 4294967296; };
  for (let i = 0; i < 12; i++) r();
  r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  r.of = list => list[Math.floor(r() * list.length)];
  r.weigh = list => { let t = r() * list.reduce((s, x) => s + x[1], 0); for (const x of list) if ((t -= x[1]) < 0) return x[0]; return list[0][0]; };
  return r;
}

/* ---------- Năm hệ: yếu tố căn bản để các lá kết hợp với nhau ---------- */
// like: những việc hệ này hay làm. Màu (hue) dùng để vẽ tranh, nên nhìn tranh là biết hệ.
const EL = [
  { name: 'Plasma', hue: 347, like: ['dmg', 'atk', 'again'] }, { name: 'Băng', hue: 205, like: ['freeze', 'def', 'shield', 'guard'] }, { name: 'Điện', hue: 66, like: ['power', 'draw', 'drone', 'turn'] },
  { name: 'Sinh học', hue: 138, like: ['heal', 'grow', 'drain'] }, { name: 'Hư không', hue: 214, gray: true, like: ['steal', 'weak', 'back', 'hush', 'jam', 'kill'] }];
// Phản ứng khi ghép hai lá, tra theo cặp hệ (số nhỏ đứng trước).
const REACT = {
  '00': { name: 'Siêu Tân Tinh', atk: 3 }, '11': { name: 'Băng Vĩnh Cửu', def: 4 }, '22': { name: 'Siêu Tải', key: 'twin' }, '33': { name: 'Đại Sinh Sôi', key: 'drain', def: 2 }, '44': { name: 'Điểm Kỳ Dị', fx: { t: 'play', c: null, a: 'draw', x: 'me', n: 1 } },
  '01': { name: 'Hơi Nổ', fx: { t: 'play', c: null, a: 'dmg', x: 'ea', n: 2 } }, '02': { name: 'Tia Chớp Lửa', key: 'rush' }, '03': { name: 'Nọc Cháy', key: 'acid' }, '04': { name: 'Hố Lửa', fx: { t: 'death', c: null, a: 'dmg', x: 'eh', n: 4 } },
  '12': { name: 'Siêu Dẫn', fx: { t: 'play', c: null, a: 'power', x: 'me', n: 2 } }, '13': { name: 'Vỏ Băng', key: 'guard', def: 2 }, '14': { name: 'Ngưng Giờ', fx: { t: 'play', c: null, a: 'freeze', x: 'es' } },
  '23': { name: 'Cấy Ghép', key: 'shield', atk: 1 }, '24': { name: 'Nhiễu Loạn', fx: { t: 'play', c: null, a: 'hush', x: 'es' } }, '34': { name: 'Ký Sinh', fx: { t: 'play', c: null, a: 'steal', x: 'es', n: 2 } } };
const reaction = (a, b) => REACT[[a.els[0], b.els[0]].sort().join('')];

/* ---------- Ngữ pháp hiệu ứng: [câu chữ, hệ số giá trị] ---------- */
const WHEN = {
  play: ['Khi xuất kích', 1], death: ['Khi nổ tung', .8], attack: ['Khi tấn công', 1.3], hurt: ['Khi trúng đòn mà còn sống', .8], kill: ['Khi hạ gục địch', .8],
  start: ['Đầu lượt của bạn', 1.4], end: ['Cuối lượt của bạn', 1.9], ally: ['Khi bạn xuất kích quân khác', 1.4], kin: ['Khi bạn xuất kích quân hệ §', .9], loss: ['Khi đồng minh khác nổ tung', 1],
  foe: ['Khi địch xuất kích quân', 1.3], pick: ['Khi bạn chiếm một lá', 1.8], burn: ['Khi đốt lá này', .45] };
const OWN_TURN = ['play', 'attack', 'kill', 'start', 'ally', 'kin', 'burn'];
const WHO = {
  eh: 'tàu mẹ địch', mh: 'tàu mẹ của bạn', both: 'cả hai tàu mẹ', es: 'quân địch mạnh nhất', ew: 'quân địch yếu nhất', er: 'một quân địch ngẫu nhiên', ea: 'mọi quân địch',
  self: 'chính nó', as: 'đồng minh mạnh nhất', ar: 'một đồng minh ngẫu nhiên', aa: 'mọi đồng minh', all: 'mọi quân trên bàn', ak: 'mọi đồng minh hệ §', ek: 'mọi quân địch hệ §', me: '', op: '' };
const DO = { // to: mục tiêu và giá trị mỗi điểm; n: khoảng số lượng
  dmg: { to: { eh: .8, es: 1, ew: .85, er: .9, ea: 1.9, ek: .7, all: .7, both: .2 }, n: [1, 6], say: (n, x) => `gây ${n} sát thương cho ${x}` },
  heal: { to: { mh: .35, self: .3, as: .35, ar: .35, aa: .7, ak: .4 }, n: [1, 6], say: (n, x) => x.includes('tàu mẹ') ? `hồi ${n} máu cho ${x}` : `sửa ${n} thủ cho ${x}` },
  atk: { to: { self: .9, as: 1, ar: .9, aa: 2, ak: 1.1, all: .3 }, n: [1, 4], say: (n, x) => `+${n} công cho ${x}` },
  def: { to: { self: .8, as: .8, ar: .75, aa: 1.6, ak: .9, all: .3 }, n: [1, 4], say: (n, x) => `+${n} thủ cho ${x}` },
  grow: { to: { self: 1.7, as: 1.8, ar: 1.7, aa: 3.6, ak: 2 }, n: [1, 3], say: (n, x) => `+${n} công và +${n} thủ cho ${x}` },
  weak: { to: { es: .95, er: .85, ew: .45, ea: 1.9, ek: .8 }, n: [1, 4], say: (n, x) => `−${n} công của ${x}` },
  steal: { to: { es: 1.6, er: 1.3 }, n: [1, 3], say: (n, x) => `hút ${n} công của ${x}` },
  power: { to: { me: .75 }, n: [1, 3], say: n => `nhận ${n} năng lượng` },
  draw: { to: { me: 1.5 }, n: [1, 2], say: n => `chế tạo thêm ${n} lá lên tay` },
  drone: { to: { me: 1.2 }, n: [1, 4], say: n => `phóng một drone ${n}/${n}` },
  freeze: { to: { es: 1.9, ew: .9, er: 1.5, ea: 3.8, ek: 1.6 }, say: (n, x) => `đóng băng ${x}` },
  kill: { to: { es: 6.4, ew: 3.6, er: 4.8 }, say: (n, x) => `phá hủy ${x}` },
  back: { to: { es: 4.1, ew: 2.1, er: 3.3 }, say: (n, x) => `dịch chuyển ${x} về tay chủ` },
  shield: { to: { self: 1.4, as: 1.6, ar: 1.4, aa: 3.2, ak: 1.9 }, say: (n, x) => `bật Khiên cho ${x}` },
  hush: { to: { es: 2, er: 1.4, ea: 3 }, say: (n, x) => `xóa hiệu ứng và từ khóa của ${x}` },
  jam: { to: { op: 1.6 }, say: () => 'hủy lá đắt nhất trên tay địch' },
  again: { to: { as: 1.6, ar: 1.3 }, say: (n, x) => `cho ${x} tấn công thêm một lần` },
  turn: { to: { es: .9, er: .7, self: .5 }, say: (n, x) => `tráo công với thủ của ${x}` },
  guard: { to: { ar: .7, aa: 1.4 }, say: (n, x) => `cho ${x} Hộ vệ` },
  drain: { to: { as: 1.2, ar: 1.1 }, say: (n, x) => `cho ${x} Hấp thụ` } };
const IF = { // điều kiện để hiệu ứng chạy
  behind: ['nếu tàu mẹ bạn yếu hơn', .6], ahead: ['nếu tàu mẹ bạn khỏe hơn', .65], three: ['nếu bạn có từ 3 quân', .55], alone: ['nếu nó là quân duy nhất của bạn', .55],
  fewer: ['nếu địch có nhiều quân hơn', .6], empty: ['nếu tay bạn còn tối đa 1 lá', .6], full: ['nếu tay bạn có từ 3 lá', .65], spent: ['nếu bạn đã dùng hết năng lượng', .7],
  late: ['nếu đã từ lượt 6 của bạn', .65], low: ['nếu tàu mẹ bạn còn tối đa 10', .5], strong: ['nếu nó có từ 5 công', .55], first: ['nếu đây là lá đầu tiên trong lượt', .7], rich: ['nếu tay địch nhiều lá hơn tay bạn', .55], kin: ['nếu bạn có quân hệ § khác', .65], foekin: ['nếu địch có quân hệ §', .5] };
const NEED = { // điều kiện để được ra quân, đổi lại lá mạnh hơn
  behind: ['Chỉ xuất kích được khi tàu mẹ bạn yếu hơn', 2.2], fewer: ['Chỉ xuất kích được khi địch có nhiều quân hơn', 2.2], two: ['Chỉ xuất kích được khi bạn có từ 2 quân', .6], late: ['Chỉ xuất kích được từ lượt 5 của bạn', 1],
  first: ['Chỉ xuất kích được nếu là lá đầu tiên trong lượt', .8], blood: ['Xuất kích tốn thêm 2 máu tàu mẹ', .9], blood4: ['Xuất kích tốn thêm 4 máu tàu mẹ', 1.7], offer: ['Phải hy sinh đồng minh yếu nhất', 1.9], toss: ['Phải hủy lá rẻ nhất khác trên tay', 1.8],
  blood7: ['Xuất kích tốn thêm 7 máu tàu mẹ', 3.4], top: ['Phải hy sinh đồng minh mạnh nhất', 3.4], all: ['Phải hủy mọi lá khác trên tay (ít nhất 1 lá)', 3.4] };
// Lá từ giá 5 luôn phải trả giá đắt ngoài năng lượng, kể cả lá ghép. Đổi lại, công cộng thủ không bao giờ thấp hơn FLOOR lần giá.
const FLOOR = 1.5, LIGHT = ['behind', 'fewer', 'two', 'late', 'first', 'blood', 'blood4', 'offer', 'toss'], HEAVY = ['blood4', 'offer', 'toss'], DIRE = ['blood7', 'top', 'all'];
const pricesOf = cost => cost >= 7 ? DIRE : cost >= 5 ? HEAVY : null, floorOf = cost => cost >= 5 ? Math.ceil(cost * FLOOR) : 0;
const KEY = { rush: ['Tốc kích', 'đánh được ngay khi xuất kích', 1.5], guard: ['Hộ vệ', 'địch phải đánh nó trước', .6], drain: ['Hấp thụ', 'gây bao nhiêu sát thương, tàu mẹ hồi bấy nhiêu', 1.2], shield: ['Khiên', 'chặn đòn đầu tiên', 1.8], twin: ['Song pháo', 'tấn công 2 lần mỗi lượt', 2], acid: ['Axit', 'phá hủy mọi quân nó đánh trúng', 1.9] };
const MUTANT = { // hiệu ứng phá luật, chỉ có ở lá Đột biến
  swap: ['tráo máu của hai tàu mẹ', 3.2], nova: ['phá hủy mọi quân khác trên bàn', 4.6], raid: ['cướp lá đắt nhất trên tay địch', 3], flip: ['tráo công với thủ của mọi quân', 1.3], warp: ['bạn được đi thêm một lượt', 9], double: ['nhân đôi công và thủ của mọi đồng minh', 6.8],
  duck: ['biến quân địch mạnh nhất thành Vịt Vũ Trụ 1/1', 5.1], traitor: ['chiếm quân địch yếu nhất', 5.4], twinself: ['phóng một bản sao của chính nó', 3.8], halve: ['chia đôi máu của cả hai tàu mẹ', 1.6], mirror: ['chép công và thủ của quân địch mạnh nhất', 2.7], flood: ['chế tạo đầy tay cho cả hai người chơi', 1.3] };
const RARITY = { common: 'Thường', rare: 'Hiếm', epic: 'Sử thi', mutant: 'Đột biến' };

const fxText = f => `${WHEN[f.t][0]}${f.c ? `, ${IF[f.c][0]}` : ''}: ${f.m ? MUTANT[f.m][0] : DO[f.a].say(f.n, WHO[f.x])}.`.replace(/§/g, f.e === undefined ? '' : EL[f.e].name);
const fxValue = f => (f.m ? MUTANT[f.m][1] : DO[f.a].to[f.x] * (f.n || 1)) * (f.m && f.t === 'play' ? 1 : WHEN[f.t][1]) * (f.c ? IF[f.c][1] : 1);
// Mỗi dòng là một kiểu câu vô nghĩa. gone: lúc hiệu ứng chạy thì quân đã mất.
const NONSENSE = [
  (f, gone) => f.x === 'self' && (gone || (f.t === 'play' && !f.c)),            // tự cộng cho mình khi vừa ra hoặc đã mất
  f => (f.a === 'power' || f.a === 'again') && !OWN_TURN.includes(f.t),         // chỉ có ích trong lượt mình
  f => f.a === 'heal' && f.t === 'play' && f.x === 'self',
  f => f.a === 'draw' && (f.t === 'pick' || f.t === 'end' && f.n > 1),          // tránh vòng lặp
  (f, gone) => f.c === 'strong' && gone,
  (f, gone) => f.c === 'alone' && (gone || ['ar', 'as', 'aa', 'ak'].includes(f.x) || f.c === 'kin' || ['kin', 'ally', 'loss'].includes(f.t)),
  f => f.x === 'ek' && f.c === 'foekin',
  f => f.c === 'first' && !['play', 'ally', 'kin'].includes(f.t),
  f => f.c === 'spent' && !OWN_TURN.includes(f.t),
  f => f.a === 'dmg' && f.x === 'both' && f.c === 'low',
];
function makesSense(f) { // loại các câu vô nghĩa
  const gone = f.t === 'death' || f.t === 'burn';
  return !NONSENSE.some(bad => bad(f, gone));
}
function rollFx(r, el, mutant) {
  for (;;) {
    const f = { t: r.weigh(mutant ? [['play', 6], ['death', 4], ['kill', 1]] : [['play', 7], ['death', 4], ['attack', 3], ['hurt', 2], ['kill', 2], ['start', 2], ['end', 3], ['ally', 2], ['kin', 2.5], ['loss', 2], ['foe', 2], ['pick', 2], ['burn', 1.5]]), c: r() < .42 ? r.of(Object.keys(IF)) : null };
    const of = r() < .65 ? el : r.int(0, 4); if (f.t === 'kin' || f.c === 'kin' || f.c === 'foekin') f.e = of;
    if (mutant) { f.m = r.of(Object.keys(MUTANT)); if (['twinself', 'mirror'].includes(f.m) && f.t === 'death') continue; if (f.m === 'warp' && f.t === 'kill') continue; f.x = 'self'; if (f.c && !makesSense({ ...f, a: 'x', x: 'me' })) continue; return f; }
    f.a = r() < .25 ? r.of(EL[el].like) : r.of(Object.keys(DO)); f.x = r.of(Object.keys(DO[f.a].to)); if (f.x === 'ak' || f.x === 'ek') f.e = of; if (DO[f.a].n) f.n = r.int(...DO[f.a].n);
    if (makesSense(f)) return f;
  }
}

/* ---------- Tên ---------- */
const BODY = { fighter: ['Chiến cơ', 'Phi tiêu', 'Tiêm kích', 'Mũi lao', 'Chim cắt', 'Tia chớp'], cruiser: ['Tuần dương hạm', 'Khu trục hạm', 'Chiến hạm', 'Soái hạm', 'Mẫu hạm', 'Pháo hạm'], drone: ['Drone', 'Mắt thần', 'Vệ tinh', 'Quả cầu', 'Trinh sát', 'Máy dò'], mech: ['Người máy', 'Giáp cơ', 'Cỗ máy', 'Hộ pháp', 'Khổng lồ thép', 'Đấu sĩ'], beast: ['Quái thú', 'Ác thú', 'Ký sinh', 'Bạch tuộc', 'Bọ giáp', 'Nữ chúa'], station: ['Pháo đài', 'Trạm', 'Cổng', 'Thành lũy', 'Lò phản ứng', 'Tháp'], walker: ['Xe bọc thép', 'Nhện máy', 'Cua thép', 'Pháo tự hành', 'Kẻ nghiền', 'Bọ chiến'], lord: ['Đô đốc', 'Lãnh chúa', 'Tướng quân', 'Sát thủ', 'Nữ hoàng', 'Phi công'] };
const TONE = { rush: ['Siêu Tốc', 'Cực Quang', 'Vút Sáng'], guard: ['Bất Khuất', 'Thành Đồng', 'Titan'], drain: ['Khát Máu', 'Hút Sao', 'Ma Cà Rồng'], shield: ['Hào Quang', 'Lưu Ly', 'Bọc Sáng'], twin: ['Song Sinh', 'Hai Nòng', 'Liên Hoàn'], acid: ['Kịch Độc', 'Ăn Mòn', 'Lục Bảo'], none: ['Sao Băng', 'Hắc Tinh', 'Bụi Đỏ', 'Titan Cũ', 'Ngân Hà', 'Nhật Thực', 'Plasma', 'Thiên Lang', 'Cô Độc', 'Vô Danh', 'Bạc Màu', 'Đất Chết', 'Hỏa Tinh', 'Băng Vực', 'Sao Mai', 'Số Không', 'Viễn Chinh', 'Lưu Đày'] };
const DEED = { dmg: ['Rải Lửa', 'Xé Trời', 'Trút Đạn'], heal: ['Vá Trời', 'Hồi Sinh', 'Chắp Cánh'], atk: ['Thúc Quân', 'Mài Kiếm', 'Châm Ngòi'], def: ['Đắp Giáp', 'Dựng Lũy', 'Giữ Cửa'], grow: ['Lớn Dần', 'Nuốt Sao', 'Nở Rộ'], weak: ['Bẻ Kiếm', 'Dập Lửa', 'Gây Nhiễu'], steal: ['Cướp Lửa', 'Hút Lực'], power: ['Nạp Sao', 'Gom Nắng'], draw: ['Đúc Hạm', 'Mở Kho', 'Vẽ Bản Đồ'], drone: ['Thả Đàn', 'Gọi Bầy'], freeze: ['Đóng Băng', 'Ngưng Giờ', 'Phủ Tuyết'], kill: ['Diệt Tinh', 'Hành Quyết', 'Xóa Sổ'], back: ['Bẻ Không Gian', 'Mở Lỗ Sâu'], shield: ['Bật Khiên', 'Che Sao'], hush: ['Câm Lặng', 'Tắt Tiếng'], jam: ['Phá Sóng', 'Đốt Kho'], again: ['Giục Trống', 'Lặp Đòn'], turn: ['Đảo Cực', 'Lật Ngược'], guard: ['Lập Trận', 'Canh Cổng'], drain: ['Truyền Máu', 'Gieo Khát'],
  swap: ['Tráo Mệnh'], nova: ['Tận Thế'], raid: ['Cướp Hạm'], flip: ['Lật Thiên Hà'], warp: ['Bẻ Cong Thời Gian'], double: ['Nhân Đôi Vũ Trụ'], duck: ['Hóa Vịt'], traitor: ['Mua Chuộc'], twinself: ['Phân Thân'], halve: ['Chia Đôi Mặt Trời'], mirror: ['Soi Gương'], flood: ['Mưa Hạm Đội'], none: ['Lang Thang', 'Canh Đêm', 'Vượt Sao', 'Ngủ Quên', 'Gác Biên', 'Lạc Lối', 'Tuần Tra', 'Xuyên Đêm'] };
const mark = f => f ? f.m || f.a : 'none';

/* ---------- Tạo lá ---------- */
const points = cost => 2.05 * cost + 1.3; // tổng giá trị một lá có giá cost
// Bốc giá, hiệu ứng và từ khóa. Thứ tự gọi r() quyết định lá bài của mỗi mã, đừng đổi.
function rollParts(r, el, kind) {
  const cost = r.weigh([[0, .3], [1, 1.5], [2, 3], [3, 3], [4, 2.6], [5, 2], [6, 1.5], [7, 1], [8, .7]]), fx = [], keys = [];
  const nFx = kind === 'epic' || kind === 'mutant' ? 2 : 1, nKey = kind === 'common' ? +(r() < .45) : kind === 'rare' ? r.int(1, 2) : +(r() < .45);
  if (kind === 'mutant') fx.push(rollFx(r, el, true));
  while (fx.length < nFx) { const f = rollFx(r, el); if (!fx.some(o => o.t === f.t && o.a === f.a)) fx.push(f); }
  while (keys.length < nKey) { const k = r.of(Object.keys(KEY)); if (!keys.includes(k)) keys.push(k); }
  return { cost, fx, keys };
}
function rollNeed(r, kind, { cost, fx, keys }) {
  if (pricesOf(cost)) return r.of(pricesOf(cost));
  const plain = kind === 'common' && !keys.length && !fx[0].c; // lá nào cũng có ít nhất hai nét riêng
  return r() < (plain ? .85 : .25) ? r.of(LIGHT) : null;
}
// Phần giá trị còn lại cho công và thủ. null là bộ này không cân được, phải bốc lại.
function budget(kind, { cost, fx, keys }, need) {
  const strong = fx.some(f => fxValue(f) >= 5), relief = !need ? 0 : NEED[need][1] * (strong ? 2 : cost < 5 ? 1 : 0); // từ giá 5, trả giá là bắt buộc nên không được bù điểm, trừ khi lá có hiệu ứng cực mạnh
  const left = points(cost) + relief - fx.reduce((s, f) => s + fxValue(f), 0) - keys.reduce((s, k) => s + KEY[k][2] * (.55 + .13 * cost), 0);
  if (left < 1 || left < cost * .55 || left < floorOf(cost)) return null;
  const weak = kind !== 'mutant' && fx.some(f => fxValue(f) < .25);
  return weak || (cost < 5 && strong) ? null : left; // hiệu ứng cực mạnh chỉ có ở lá phải trả giá đắt
}
const NEEDS_ATK = ['twin', 'acid', 'drain', 'rush'];
function makeCard(code = newCode(), force) {
  const r = dice(code), rare = r.weigh([['common', 50], ['rare', 26], ['epic', 14], ['mutant', 10]]), kind = force || rare, el = r.int(0, 4);
  for (;;) {
    const parts = rollParts(r, el, kind), need = rollNeed(r, kind, parts), left = budget(kind, parts, need);
    if (left === null) continue;
    const { cost, fx, keys } = parts;
    const sum = Math.max(1, Math.round(left)), atk = Math.max(0, Math.min(sum - 1, Math.round(sum * (.22 + r() * .5)))), def = sum - atk;
    if (atk === 0 && keys.some(k => NEEDS_ATK.includes(k))) continue;
    const look = traits(r, { el, fx, keys, atk, def, cost, rarity: kind });
    const words = [r.of(BODY[look.plan]), r.of(TONE[keys[0] || 'none'].concat(r() < .5 ? TONE.none : [])), r.of(DEED[mark(fx[0])])]; // thân tàu + tính chất + việc nó hay làm
    return { code, name: words.join(' '), words, els: [el], rarity: kind, cost, atk, def, keys, fx, need, look };
  }
}
// Ghép hai lá: cộng chỉ số, giữ tối đa 2 hiệu ứng, hình lai từ cả hai, và thêm phản ứng của cặp hệ. Rẻ hơn 1 năng lượng, nhưng từ giá 5 thì phải trả giá đắt như mọi lá khác.
function fuse(a, b) {
  const R = reaction(a, b), best = [...a.fx, ...b.fx].sort((x, y) => (y.m ? 9 : fxValue(y)) - (x.m ? 9 : fxValue(x))), fx = best.slice(0, 2), keys = [...new Set([...(R.key ? [R.key] : []), ...a.keys, ...b.keys])].slice(0, 3);
  if (R.fx) fx.push(R.fx);
  const order = Object.keys(RARITY), rarity = order[Math.max(order.indexOf(a.rarity), order.indexOf(b.rarity))], words = [(a.words || ['?'])[0], R.name, (b.words || ['?']).at(-1)];
  const look = { ...a.look, head: b.look.head, wing: b.look.wing, hue2: b.look.hue, gray2: b.look.gray, scene: b.look.scene, size: 1, parts: [...new Set([...a.look.parts, ...b.look.parts, ...(R.key ? [PART[R.key]] : []), ...(R.fx ? [PART[R.fx.a]] : [])])].slice(0, 6), seed: a.look.seed + b.look.seed };
  const cost = Math.max(0, Math.min(10, a.cost + b.cost - 1)), atk = a.atk + b.atk + (R.atk || 0), def = Math.max(a.def + b.def + (R.def || 0), floorOf(cost) - atk);
  const need = pricesOf(cost) ? dice(a.code + b.code).of(pricesOf(cost)) : a.need && b.need ? a.need : null;
  return { code: `${a.code.slice(0, 4)}+${b.code.slice(0, 4)}`, name: words.join(' '), words, els: [...new Set([a.els[0], b.els[0]])], react: R.name, rarity, fused: true, cost, atk, def, keys, fx, need, look };
}
// Ấn bản: vẻ lấp lánh để sưu tầm, không ảnh hưởng sức mạnh. Suy ra từ mã lá nên không đổi được.
const FINISH = [['Tiêu chuẩn', 58], ['Ánh Sao', 22], ['Cực Quang', 11], ['Pha Lê', 6], ['Lăng Kính', 3]];
function finishOf(c) { const k = dice('an ban' + c.code).weigh(FINISH.map((f, i) => [i, f[1]])); return c.token ? 0 : c.rarity === 'mutant' || c.fused ? Math.max(1, k) : k; }
const signature = c => [c.els.join(), c.cost, c.atk, c.def, c.keys.slice().sort().join(), c.need, ...c.fx.map(fxText).sort()].join('|');
