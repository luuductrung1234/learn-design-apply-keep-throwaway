// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Hình quân cờ của từng giao diện. Màu nền, mặt bè... nằm trong style.css theo [data-theme].
// Không dùng id trong SVG (gradient, filter) vì mỗi quân được chép ra nhiều lần.

/* ---------- Mặc định: hình màu trên đĩa đỏ, xanh ---------- */
const SUNNY = ['',
  `<path d="M17 47q2-13 15-13t15 13q-7 6-15 6t-15-6z" fill="#fff3da"/><circle cx="32" cy="30" r="10" fill="#f3c08e"/><path d="M32 40a10 10 0 0 0 10-10h-5q0 6-5 10z" fill="#d99a64"/><path d="M10 27Q24 18 32 6q8 12 22 21-22 7-44 0z" fill="#f4dc92"/><path d="M32 6q8 12 22 21-10 3-18 3.400 1-14-4-24.400z" fill="#cfa548"/><circle cx="28.500" cy="33" r="1.500" fill="#222"/><circle cx="35.500" cy="33" r="1.500" fill="#222"/><path d="M28 36.500q4 3 8 0" stroke="#7a3418" stroke-width="1.600" fill="none"/>`,
  `<path d="M24 25Q8 27 7 11q7 9 18 7zM40 25q16 2 17-14-7 9-18 7z" fill="#fbeecb" stroke="#8a7650"/><path d="M20 26l-9 4 9 3zM44 26l9 4-9 3z" fill="#4a5058"/><path d="M20 22q12-8 24 0 1 12-4 22-8 8-16 0-5-10-4-22z" fill="#6d757f"/><path d="M32 18q6 0 12 4 1 12-4 22-4 4-8 4z" fill="#555c66"/><ellipse cx="32" cy="43" rx="9.500" ry="6.500" fill="#c9b3a6"/><circle cx="28.500" cy="43" r="1.700" fill="#3a2a26"/><circle cx="35.500" cy="43" r="1.700" fill="#3a2a26"/><circle cx="26" cy="30" r="2.300" fill="#fff"/><circle cx="38" cy="30" r="2.300" fill="#fff"/><circle cx="26" cy="30.500" r="1.300"/><circle cx="38" cy="30.500" r="1.300"/>`,
  `<path d="M10 34q6 3 12-1 3-4 9-4h6q10 2 10 10 0 11-16 11-17 0-21-16z" fill="#fff"/><path d="M12 40q14 6 34 3-3 7-15 7-13 0-19-10z" fill="#cfd9d8"/><path d="M20 36q9-3 15 1-4 8-15-1z" fill="#dfe8e6" stroke="#a9b8b6"/><path d="M36 32q-3-6-1-11h13q2 8-3 14z" fill="#fff"/><circle cx="41" cy="19" r="9" fill="#fff"/><path d="M48 17q9 0 10 4-5 3-11 1z" fill="#ff9d1c"/><circle cx="43.500" cy="17" r="1.800"/>`,
  `<path d="M16 38l-7 4M17 43l-6 6M48 38l7 4M47 43l6 6M22 47l-4 6M42 47l4 6" stroke="#ffb35c" stroke-width="3.500" stroke-linecap="round"/><path d="M18 31q-9-3-8-12M46 31q9-3 8-12" stroke="#ffb35c" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M10 21q-7-8 1-14 0 5 3 6 1-4 5-4 2 9-9 12zM54 21q7-8-1-14 0 5-3 6-1-4-5-4-2 9 9 12z" fill="#ffc37a"/><ellipse cx="32" cy="38" rx="17" ry="12" fill="#ffb35c"/><path d="M15 38a17 12 0 0 0 34 0q-17 9-34 0z" fill="#e58a35"/><path d="M27 28v-7M37 28v-7" stroke="#ffb35c" stroke-width="3"/><circle cx="27" cy="20" r="4" fill="#fff"/><circle cx="37" cy="20" r="4" fill="#fff"/><circle cx="27.500" cy="20.500" r="1.900"/><circle cx="36.500" cy="20.500" r="1.900"/><path d="M27 37q5 4 10 0" stroke="#7a3418" stroke-width="1.800" fill="none"/>`];

/* ---------- Sáng: tranh khắc gỗ trên giấy, nét mực đậm, C là màu phe ---------- */
const PRINT = ['',
  `<path d="M38 45L49 16" fill="none" stroke-width="3"/><ellipse cx="50" cy="15" rx="3.500" ry="7" transform="rotate(20 50 15)" fill="#c98f38"/><path d="M17 50q1-16 14-17 13 1 14 17z" fill="C"/><circle cx="31" cy="29" r="9" fill="#f6d2a8"/><path d="M11 26L31 9l20 17q-20 7-40 0z" fill="#f1d78a"/><path d="M27 31h1M34 31h1M28 35q3 2.500 6 0" fill="none"/>`,
  `<path d="M52 35q6 3 3 11" fill="none"/><path d="M23 29q8-8 20-4 10 4 9 15l-2 10h-6l-1-7q-7 3-13 0l-1 7h-6l-2-11q-3-5 2-10z" fill="C"/><path d="M21 27Q7 23 11 9q2 10 15 11zM25 26q3-13 18-14-10 5-11 16z" fill="#f1d78a"/><path d="M26 27q-11-3-16 8-3 8 4 10 8 1 12-7z" fill="C"/><path d="M40 37a3 3 0 1 1 3-4 6 6 0 1 1-9 3" fill="none" stroke="#fff8e7"/><path d="M17 33h1M11 40h1" fill="none" stroke-width="3"/>`,
  `<path d="M17 27q3 7-4 8 2 15 20 15 18 0 22-20-7 6-14 4-6-2-12 0-4-2-3-9z" fill="C"/><circle cx="23" cy="21" r="10" fill="C"/><path d="M14 20q-9 0-10 6 7 3 13-1z" fill="#f29a1f"/><path d="M25 40q10-7 21-1-7 11-21 1z" fill="#fff8e7"/><circle cx="21" cy="19" r="3" fill="#fff8e7"/><path d="M21 19h.100" fill="none" stroke-width="3"/>`,
  `<path d="M17 36l-7 3M18 42l-6 7M47 36l7 3M46 42l6 7" fill="none" stroke-width="3"/><path d="M20 31Q6 28 10 13l4 8 5-7q8 10 1 17zM44 31q14-3 10-18l-4 8-5-7q-8 10-1 17z" fill="C"/><path d="M27 27v-8M37 27v-8" fill="none"/><ellipse cx="32" cy="37" rx="16" ry="12" fill="C"/><circle cx="27" cy="18" r="3.500" fill="#fff8e7"/><circle cx="37" cy="18" r="3.500" fill="#fff8e7"/><path d="M27 18h.100M37 18h.100" fill="none" stroke-width="3"/><path d="M26 39q6 5 12 0" fill="none" stroke="#fff8e7"/>`];

/* ---------- Tối: đèn ống trong đêm, chỉ có nét ---------- */
const NEON = ['',
  `<path d="M19 27q-9-15 13-16 22 1 13 16zM17 28q15 7 30 0M32 14v9M29 17h6M27 20q5 6 10 0M22 33q0 12 10 12t10-12M17 51q5-6 15-6t15 6M27 36h.100M37 36h.100"/>`,
  `<path d="M22 25C9 26 6 15 10 8c2 8 8 11 16 11M42 25c13 1 16-10 12-17-2 8-8 11-16 11M22 21q10-5 20 0l-3 22q-7 9-14 0zM25 29l6 3M39 29l-6 3M28 42h.100M36 42h.100"/>`,
  `<path d="M34 26c1 6-2 8-8 8-6 0-10-1-16-5 1 13 10 20 23 20 13 0 22-6 20-15-2-4-6-5-10-4M34 26c-6-8-2-17 7-17s12 9 7 17M48 16l9 4-9 3M22 39q9-4 17 1-8 8-17-1M42 17h.100"/>`,
  `<path d="M20 31C9 29 8 20 12 13l3 8 6-7c4 7 4 12-1 17M44 31c11-2 12-11 8-18l-3 8-6-7c-4 7-4 12 1 17M17 37l-7 3M18 43l-6 6M47 37l7 3M46 43l6 6M27 27v-7M37 27v-7M27 19h.100M37 19h.100M27 40q5 4 10 0"/><ellipse cx="32" cy="38" rx="15" ry="11"/>`];

/* ---------- La Mã: chiến thuyền cổ, quân trên khiên tròn viền đồng, C là màu phe ---------- */
// 1 Đô đốc: mũ có bờm, cầm gươm. 2 Lính khiên: khiên chữ nhật cong, kiếm ngắn. 3 Lính thương. 4 Tay chèo.
const LEGION = ['',
  `<path d="M14 50q2-11 9-13h10q7 2 9 13z" fill="C"/><path d="M21 50q-1-8 3-12h8q4 4 3 12z" fill="#d8a347"/><path d="M24 44q4 2 8 0" fill="none"/><path d="M14 23q14-26 28 0q-14-6-28 0z" fill="C"/><path d="M19 18l-2-3M24 15l-1-4M28 14v-4.500M32 15l1-4M37 18l2-3" fill="none" stroke="#fff3da" stroke-width="1.300"/><circle cx="28" cy="30" r="7" fill="#eab98c"/><path d="M20 31q0-10 8-10t8 10h-2.500q-1-5-5.500-5t-5.500 5z" fill="#d8a347"/><path d="M25.500 31.500h.1M30.500 31.500h.1" fill="none" stroke-width="2.600"/><path d="M26.500 35h3" fill="none"/><path d="M46 12l2 3v22h-4v-22z" fill="#d5dbe1"/><path d="M41 37h10v3h-10z" fill="#d8a347"/><path d="M44.500 40h3v6h-3z" fill="#6b3f1f"/><circle cx="46" cy="42.500" r="3" fill="#eab98c"/><circle cx="46" cy="48" r="2" fill="#d8a347"/>`,
  `<path d="M45 31l8-11 2.500 2-8 11z" fill="#d5dbe1"/><path d="M43 30l5 4" fill="none" stroke="#b8842f" stroke-width="3.500"/><circle cx="32" cy="18" r="6.500" fill="#eab98c"/><path d="M25 18q0-9 7-9t7 9h-2q-1-4-5-4t-5 4z" fill="#9aa4ae"/><path d="M31 9.500v-3h2v3z" fill="#9aa4ae"/><path d="M29.500 19h.1M34.500 19h.1" fill="none" stroke-width="2.600"/><path d="M18 26q14-4 28 0v22q-14 4-28 0z" fill="C"/><path d="M21 28.500q11-3 22 0v17q-11 3-22 0zM32 27v22M25 33l4 4-4 4M39 33l-4 4 4 4" fill="none" stroke="#e3b456" stroke-width="1.600"/><circle cx="32" cy="37" r="4.500" fill="#d8a347"/>`,
  `<path d="M14 50q1-11 9-13h9q7 2 8 7l-1 6z" fill="C"/><path d="M17 45q10 2 21 0" fill="none" stroke="#d8a347" stroke-width="2.200"/><path d="M41.500 18h3v34h-3z" fill="#8a5a2b"/><path d="M43 9q4 5 0 10q-4-5 0-10z" fill="#d5dbe1"/><circle cx="43" cy="38" r="3" fill="#eab98c"/><circle cx="27" cy="29" r="7" fill="#eab98c"/><path d="M19 30q0-11 8-11t8 11h-2.500q-1-5-5.500-5t-5.500 5z" fill="#d8a347"/><path d="M25.500 19.500l1.500-4 1.500 4z" fill="#d8a347"/><path d="M24.500 30.500h.1M29.500 30.500h.1" fill="none" stroke-width="2.600"/><path d="M25.500 34h3" fill="none"/>`,
  `<path d="M15 50q0-13 9-17h8q8 3 10 13l-2 4z" fill="C"/><circle cx="27" cy="23" r="7" fill="#eab98c"/><path d="M20 22q0-9 7-9t7 9q-3-3.500-7-3.500t-7 3.500z" fill="#5a3418"/><path d="M20 19.500q7-3.500 14 0v2.500q-7-3.500-14 0z" fill="#f3e7c9"/><path d="M24.500 24h.1M29.500 24h.1" fill="none" stroke-width="2.600"/><path d="M25.500 27.500h3" fill="none"/><path d="M17.100 49.100l-2.200-2.200 26-26 2.200 2.200z" fill="#8a5a2b"/><ellipse cx="43" cy="21" rx="3.600" ry="10" transform="rotate(45 43 21)" fill="#a8743f"/><path d="M39 25l8-8" fill="none" stroke="#7a4f24" stroke-width="1.200"/><circle cx="24" cy="40" r="3" fill="#eab98c"/><circle cx="33" cy="31" r="3" fill="#eab98c"/>`];

/* ---------- Đĩa quân: trọng lượng luôn hiện bằng số chấm ở mép dưới ---------- */
const dots = (w, fill, more = '') => Array.from({ length: w }, (_, k) => `<circle cx="${32 + (k - (w - 1) / 2) * 7}" cy="57" r="2.500" fill="${fill}" ${more}/>`).join('');
const disc = (cy, r, more) => `<circle cx="32" cy="${cy}" r="${r}" ${more}/>`;
const SHADOW = '<ellipse cx="33" cy="36" rx="29" ry="27" fill="#0004"/>';
const THEMES = {
  default: { name: 'Mặc định', piece(t, red) {
    const a = red ? 'var(--red)' : 'var(--blue)', d = red ? 'var(--red2)' : 'var(--blue2)';
    return SHADOW + disc(33, 29, `fill="${d}"`) + disc(32, 26, `fill="${a}"`) + disc(32, 26, 'fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.500" stroke-dasharray="4 3"') + SUNNY[t] + dots(WEIGHT[t], '#ffd23f');
  } },
  light: { name: 'Sáng', piece(t, red) {
    const c = red ? '#c23a2b' : '#24589c';
    return SHADOW + disc(32, 29.5, `fill="${c}"`) + disc(32, 25.5, 'fill="#fff8e7"') + `<g stroke="#2b2118" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${PRINT[t].replaceAll('fill="C"', `fill="${c}"`)}</g>` + dots(WEIGHT[t], '#ffd23f', 'stroke="#2b2118" stroke-width="1.200"');
  } },
  dark: { name: 'Tối', piece(t, red) {
    const c = red ? '#ff6a7f' : '#55d4ff', bg = red ? '#35101f' : '#0a2644';
    const glow = (w, o) => `<g fill="none" stroke="${c}" stroke-width="${w}" stroke-opacity="${o}" stroke-linejoin="round" stroke-linecap="round">${NEON[t]}</g>`;
    return SHADOW + disc(32, 29, `fill="${bg}" stroke="${c}" stroke-width="3"`) + glow(6, .25) + glow(2.6, 1) + dots(WEIGHT[t], '#ffd23f');
  } },
  // names: tên quân riêng của giao diện, thay cho tên mặc định trong lời nhắc và nhật ký nước đi.
  roman: { name: 'La Mã', names: ['', 'Đô đốc', 'Lính khiên', 'Lính thương', 'Tay chèo'], piece(t, red) {
    const c = red ? '#b3262a' : '#27509a';
    return SHADOW + disc(32, 29.5, `fill="${c}"`) + disc(32, 25.5, 'fill="#f3e3bd" stroke="#c99a45" stroke-width="2"') + `<g stroke="#2a1a0e" stroke-width="1.700" stroke-linejoin="round" stroke-linecap="round">${LEGION[t].replaceAll('fill="C"', `fill="${c}"`)}</g>` + dots(WEIGHT[t], '#ffd23f', 'stroke="#2a1a0e" stroke-width="1.200"');
  } }
};
const drawPiece = (p, theme) => `<svg viewBox="0 0 64 64">${THEMES[theme].piece(Math.abs(p), p > 0)}</svg>`;
