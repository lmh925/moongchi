// 멍뭉고치 UI icon set — every icon is hand-authored SVG path data on a 24px grid.
// One source for all themes:
//   A  flat fills + even warm-brown outline
//   B  same shapes, thinner colour-tinted outline + auto shade (lower-right) / highlight (upper-left),
//      matching the room light (window upper-left)
//   C  same shapes rasterised to a 16/24px grid and palette-snapped (fallback when the pixel icon kit is absent)
// No emoji, no icon fonts, no external assets.

export const LINE = '#5b3a2c';

export const PAL = {
  L: LINE,
  cream: '#FFF6E3', white: '#FFFDF6', paper: '#FBEBCF',
  mustard: '#E9B94E', mustardD: '#C9922E', mustardL: '#F6D987',
  coral: '#EC8F7C', coralL: '#F6B5A2', red: '#EA7676',
  sage: '#9DBB86', sageL: '#C3D8AE', sageD: '#6F9A62',
  blue: '#8FB6CC', blueL: '#C3DCE8', blueD: '#5F8FAE',
  wood: '#DDAE78', woodD: '#B9784A', woodL: '#F0CF9F',
  fur: '#E9A152', furD: '#C97C3A', pink: '#F2A9A0', skin: '#FFE2BD',
  grey: '#C7AE96', greyL: '#E6D6C2',
};

/* ---------- colour helpers ---------- */
const h2 = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => h2(v + (B[i] - v) * t)).join(''); };
const col = (k) => (k && k[0] === '#' ? k : PAL[k] || k);
// hue-shifted ramps (spec §3): shadows lean red-violet, highlights lean yellow
const shadeOf = (c) => mix(c, '#8a3f5c', 0.26);
const lightOf = (c) => mix(c, '#fff7d6', 0.5);

/* ---------- path helpers ---------- */
const n = (v) => +v.toFixed(2);
const C = (cx, cy, r) => E(cx, cy, r, r);
const E = (cx, cy, rx, ry) => `M${n(cx - rx)} ${cy}a${rx} ${ry} 0 1 0 ${n(rx * 2)} 0a${rx} ${ry} 0 1 0 ${n(-rx * 2)} 0Z`;
const R = (x, y, w, h, r = 0) => `M${n(x + r)} ${y}H${n(x + w - r)}Q${n(x + w)} ${y} ${n(x + w)} ${n(y + r)}V${n(y + h - r)}Q${n(x + w)} ${n(y + h)} ${n(x + w - r)} ${n(y + h)}H${n(x + r)}Q${x} ${n(y + h)} ${x} ${n(y + h - r)}V${n(y + r)}Q${x} ${y} ${n(x + r)} ${y}Z`;
// scale+translate a path that only uses absolute M/L/C/Q/Z
const xf = (d, s, tx, ty) => { let i = 0; return d.replace(/-?\d*\.?\d+/g, (m) => n(+m * s + (i++ % 2 ? ty : tx))); };
const HEART = 'M12 20.2 C4.5 15.2 3 11.8 3 8.9 C3 6.2 5 4.4 7.4 4.4 C9.3 4.4 11 5.4 12 7.2 C13 5.4 14.7 4.4 16.6 4.4 C19 4.4 21 6.2 21 8.9 C21 11.8 19.5 15.2 12 20.2 Z';
const heart = (cx, cy, s) => xf(HEART, s, cx - 12 * s, cy - 12.3 * s);
const PAWPAD = 'M12 12.2 C14.6 12.2 17.3 15 17.3 17.4 C17.3 19.3 15.8 20.2 14.2 19.8 C13.2 19.5 12.6 19.3 12 19.3 C11.4 19.3 10.8 19.5 9.8 19.8 C8.2 20.2 6.7 19.3 6.7 17.4 C6.7 15 9.4 12.2 12 12.2 Z';
function star(cx, cy, ro, ri, pts = 5) {
  let d = '';
  for (let i = 0; i < pts * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / pts, r = i % 2 ? ri : ro;
    d += (i ? 'L' : 'M') + n(cx + Math.cos(a) * r) + ' ' + n(cy + Math.sin(a) * r);
  }
  return d + 'Z';
}
function gear(cx, cy, ro, ri, teeth = 8) {
  const P = (r, a) => n(cx + Math.cos(a) * r) + ' ' + n(cy + Math.sin(a) * r);
  const step = (Math.PI * 2) / teeth, a1 = step * 0.3, a2 = step * 0.17;
  let d = '';
  for (let i = 0; i < teeth; i++) {
    const a = i * step - Math.PI / 2;
    d += (i ? `A${ri} ${ri} 0 0 1 ` : 'M') + P(ri, a - a1) + 'L' + P(ro, a - a2) + 'L' + P(ro, a + a2) + 'L' + P(ri, a + a1);
  }
  return d + `A${ri} ${ri} 0 0 1 ${P(ri, -Math.PI / 2 - a1)}Z`;
}

/* ---------- icon definitions ----------
   part: { d, f?, w?, t?, c?, in?:[{d,f}], dl?:[{d,c,w}], hl?:[d], flat?, ln? }
     f   fill key (omit → stroke-only line in outline colour, or c)
     in  inner fills clipped to the part (stripes, patches)
     dl  detail lines clipped to the part
     hl  highlight strokes (theme B only)
     glyph icons (close/back/check/chev) are stroke-only and use currentColor                      */
const DEFS = {
  food: [
    { d: 'M6.6 11.5 C6.2 8.2 8.2 6.6 10.2 7.6 C11.2 5.2 14 5.4 14.8 7.5 C17 6.6 18.2 8.6 17.5 11.5 Z', f: 'wood', dl: [{ d: 'M10.2 7.6 Q10.7 8.6 10.3 9.6 M14.8 7.5 Q14.2 8.5 14.5 9.5', c: 'woodD', w: 1.2 }] },
    { d: 'M3.9 11.2 H20.1 L18.5 18.3 Q18.2 19.8 16.6 19.8 H7.4 Q5.8 19.8 5.5 18.3 Z', f: 'coral', in: [{ d: xf(PAWPAD, 0.34, 12 - 12 * 0.34, 10.6), f: 'cream' }, { d: C(10.1, 14.4, 0.75) + C(12, 13.7, 0.75) + C(13.9, 14.4, 0.75), f: 'cream' }] },
    { d: R(2.4, 9.8, 19.2, 3.1, 1.55), f: 'coralL' },
  ],
  water: [
    { d: 'M12 2.8 C11.4 4.4 5.6 10.4 5.6 14.6 A6.4 6.4 0 0 0 18.4 14.6 C18.4 10.4 12.6 4.4 12 2.8 Z', f: 'blue', hl: ['M8.7 14.3 Q8.7 16.9 10.9 18'], dl: [{ d: 'M8.7 14.3 Q8.7 16.9 10.9 18', c: 'white', w: 1.5 }] },
  ],
  ball: [
    { d: C(12, 12, 8.6), f: 'mustard', t: 'rotate(-28 12 12)', dl: [{ d: 'M6.4 5.4 Q10.6 12 6.4 18.6 M17.6 5.4 Q13.4 12 17.6 18.6', c: 'cream', w: 1.7 }] },
  ],
  pet: [
    { d: heart(12.6, 7.4, 0.5), f: 'red', hl: ['M10 6.1 Q10.3 5 11.3 4.9'] },
    { d: 'M3.2 15.2 Q3.2 13.8 4.6 13.8 H7.3 Q8.4 13.8 9.4 14.3 L11.6 15.4 H14.6 Q15.9 15.4 15.9 16.6 L19.4 14.6 Q20.6 14 21.2 15.1 Q21.7 16.2 20.6 16.9 L15.3 20.1 Q14.3 20.7 13.1 20.7 H4.6 Q3.2 20.7 3.2 19.3 Z', f: 'skin', dl: [{ d: 'M15.9 16.6 Q15.9 17.7 14.6 17.7 H11.2', c: 'L', w: 1.5 }] },
  ],
  sleep: [
    { d: 'M13.2 4.2 A8.4 8.4 0 1 0 19.9 15.6 A7 7 0 0 1 13.2 4.2 Z', f: 'mustard' },
    { d: 'M16.6 3.6 H20.6 L16.6 8.4 H20.6', w: 1.7 },
  ],
  shop: [
    { d: R(4.6, 9.5, 14.8, 11, 1.6), f: 'cream', in: [{ d: R(4, 9, 16, 3.6, 0), f: 'paper' }] },
    { d: R(13.1, 14, 4.2, 6.5, 0.8), f: 'wood' },
    { d: R(6.7, 14, 4.4, 3.8, 0.8), f: 'blueL' },
    { d: 'M4.2 3.9 H19.8 Q20.6 3.9 20.8 4.7 L21.6 9 A2.4 2.4 0 0 1 16.8 9 A2.4 2.4 0 0 1 12 9 A2.4 2.4 0 0 1 7.2 9 A2.4 2.4 0 0 1 2.4 9 L3.2 4.7 Q3.4 3.9 4.2 3.9 Z', f: 'coral', in: [{ d: 'M8 3 H12 V12 H7.2 Z M16 3 H20 L21.8 12 H16.8 Z', f: 'cream' }], dl: [{ d: 'M7.2 9 L8 3.9 M12 9 V3.9 M16.8 9 L16 3.9', c: 'L', w: 1.2 }] },
  ],
  bag: [
    { d: 'M9.4 7.2 V5.6 A2.6 2.6 0 0 1 14.6 5.6 V7.2', w: 1.9 },
    { d: R(4.6, 6.6, 14.8, 14.2, 4.6), f: 'sage', dl: [{ d: 'M4.6 11.4 H19.4', c: 'L', w: 1.2 }] },
    { d: R(8, 13.4, 8, 5, 1.5), f: 'sageL' },
    { d: C(12, 13.4, 1.15), f: 'mustard', flat: 1 },
  ],
  sofa: [
    { d: 'M6.2 19 V20.8 M17.8 19 V20.8', w: 2 },
    { d: R(4.8, 5.4, 14.4, 10.5, 3.4), f: 'blue', dl: [{ d: 'M12 6 V12', c: 'L', w: 1.1 }] },
    { d: R(6, 12.2, 12, 6.6, 1.6), f: 'blueL' },
    { d: R(2.4, 10.2, 5.2, 9, 2.5), f: 'blue' },
    { d: R(16.4, 10.2, 5.2, 9, 2.5), f: 'blue' },
  ],
  tshirt: [
    { d: 'M8.6 3.8 Q12 6.8 15.4 3.8 L21.2 6.8 L19.2 11.4 L16.8 10.4 V19.2 Q16.8 20.2 15.8 20.2 H8.2 Q7.2 20.2 7.2 19.2 V10.4 L4.8 11.4 L2.8 6.8 Z', f: 'coral', in: [{ d: heart(12, 13, 0.24), f: 'cream' }] },
  ],
  camera: [
    { d: 'M8.2 8 L9.5 5.4 Q9.9 4.6 10.8 4.6 H13.2 Q14.1 4.6 14.5 5.4 L15.8 8 Z', f: 'blueD' },
    { d: R(2.8, 7.2, 18.4, 12.8, 3.2), f: 'blue' },
    { d: C(12, 13.6, 4.1), f: 'cream' },
    { d: C(12, 13.6, 1.9), f: 'L', ln: false },
    { d: C(18, 10.4, 0.9), f: 'mustard', flat: 1, w: 1.1 },
  ],
  gear: [
    { d: gear(12, 12, 9.4, 7), f: 'grey' },
    { d: C(12, 12, 2.9), f: 'cream', flat: 1 },
  ],
  coin: [
    { d: C(12, 12, 9), f: 'mustard', dl: [{ d: C(12, 12, 6.5), c: 'mustardD', w: 1.1 }], in: [{ d: xf(PAWPAD, 0.42, 12 - 12 * 0.42, 6.1), f: 'mustardD' }, { d: C(9.5, 10.9, 0.95) + C(12, 9.6, 0.95) + C(14.5, 10.9, 0.95), f: 'mustardD' }] },
  ],
  heart: [
    { d: heart(12, 12.3, 0.98), f: 'red', hl: ['M6.4 9.6 Q6.5 7.4 8.4 6.9'] },
  ],
  bone: [
    { d: 'M8 9.9 H16 A2.5 2.5 0 1 1 19.8 12 A2.5 2.5 0 1 1 16 14.1 H8 A2.5 2.5 0 1 1 4.2 12 A2.5 2.5 0 1 1 8 9.9 Z', f: 'white', t: 'rotate(-38 12 12)' },
  ],
  paw: [
    { d: PAWPAD, f: 'wood' },
    { d: E(5.4, 11.3, 1.9, 2.4), f: 'wood', t: 'rotate(-22 5.4 11.3)' },
    { d: E(9.4, 6.9, 2, 2.6), f: 'wood', t: 'rotate(-8 9.4 6.9)' },
    { d: E(14.6, 6.9, 2, 2.6), f: 'wood', t: 'rotate(8 14.6 6.9)' },
    { d: E(18.6, 11.3, 1.9, 2.4), f: 'wood', t: 'rotate(22 18.6 11.3)' },
  ],
  plus: [
    { d: 'M10.4 4.2 H13.6 Q14.8 4.2 14.8 5.4 V9.2 H18.6 Q19.8 9.2 19.8 10.4 V13.6 Q19.8 14.8 18.6 14.8 H14.8 V18.6 Q14.8 19.8 13.6 19.8 H10.4 Q9.2 19.8 9.2 18.6 V14.8 H5.4 Q4.2 14.8 4.2 13.6 V10.4 Q4.2 9.2 5.4 9.2 H9.2 V5.4 Q9.2 4.2 10.4 4.2 Z', f: 'sage' },
  ],
  close: [{ d: 'M7 7 L17 17 M17 7 L7 17', w: 3.2, glyph: 1 }],
  back: [{ d: 'M14.6 5.4 L8 12 L14.6 18.6', w: 3.2, glyph: 1 }],
  check: [{ d: 'M5.4 12.6 L10 17.2 L18.8 7.4', w: 3.4, glyph: 1 }],
  chev: [{ d: 'M7 9.6 L12 14.6 L17 9.6', w: 3, glyph: 1 }],
  lock: [
    { d: 'M8.2 11 V8.4 A3.8 3.8 0 0 1 15.8 8.4 V11', w: 2.2 },
    { d: R(5.2, 10.4, 13.6, 10.2, 3), f: 'mustard' },
    { d: C(12, 14.6, 1.5) + 'M11.2 15 H12.8 L13.2 17.8 H10.8 Z', f: 'L', ln: false },
  ],
  star: [
    { d: star(12, 12.7, 9.6, 4.9), f: 'mustard', hl: ['M8.2 10.4 L10.6 9.9 L11.6 7.6'] },
  ],
  gift: [
    { d: R(4.6, 10.6, 14.8, 10, 1.8), f: 'coral', in: [{ d: R(10.5, 9, 3, 13, 0), f: 'cream' }] },
    { d: R(3.2, 7.6, 17.6, 4.2, 1.5), f: 'coralL', in: [{ d: R(10.5, 6, 3, 8, 0), f: 'cream' }] },
    { d: 'M12 7.6 C10.6 3.8 6.8 3.2 6.6 5.4 C6.4 7 9 7.6 12 7.6 Z', f: 'mustard' },
    { d: 'M12 7.6 C13.4 3.8 17.2 3.2 17.4 5.4 C17.6 7 15 7.6 12 7.6 Z', f: 'mustard' },
  ],
  album: [
    { d: R(4.4, 3.6, 15.4, 17, 2.4), f: 'sage', in: [{ d: R(3, 2, 5, 20, 0), f: 'sageD' }], dl: [{ d: 'M8 3 V21', c: 'L', w: 1.2 }] },
    { d: R(10.2, 7, 7, 6, 1), f: 'cream', in: [{ d: heart(13.7, 10.1, 0.2), f: 'red' }] },
    { d: 'M10.6 16.4 H16.8', w: 1.4 },
  ],
  bolt: [
    { d: 'M13.6 2.8 L5.6 13.4 H10.6 L9.6 21.2 L18.4 10.2 H13 Z', f: 'sage' },
  ],
  more: [
    { d: R(3.6, 3.6, 7.4, 7.4, 2.4), f: 'coral' },
    { d: R(13, 3.6, 7.4, 7.4, 2.4), f: 'mustard' },
    { d: R(3.6, 13, 7.4, 7.4, 2.4), f: 'sage' },
    { d: R(13, 13, 7.4, 7.4, 2.4), f: 'blue' },
  ],
  sparkle: [
    { d: 'M12 2.8 Q12.8 9.4 20.2 12 Q12.8 14.6 12 21.2 Q11.2 14.6 3.8 12 Q11.2 9.4 12 2.8 Z', f: 'mustardL' },
  ],
  // front-facing corgi face for the name-plate portrait chip
  dogface: [
    { d: 'M5.2 12.2 C3.4 8.6 3.2 5 4.4 2.9 C7.4 3.2 10 5 11.4 7.6 Z', f: 'fur', in: [{ d: 'M6.4 10.6 C5.4 8.4 5.2 6.4 5.7 5 C7.4 5.5 8.8 6.6 9.8 8.2 Z', f: 'woodL' }] },
    { d: 'M18.8 12.2 C20.6 8.6 20.8 5 19.6 2.9 C16.6 3.2 14 5 12.6 7.6 Z', f: 'fur', in: [{ d: 'M17.6 10.6 C18.6 8.4 18.8 6.4 18.3 5 C16.6 5.5 15.2 6.6 14.2 8.2 Z', f: 'woodL' }] },
    { d: 'M12 6.4 C17.4 6.4 21 9.4 21 13.4 C21 17.8 17 20.8 12 20.8 C7 20.8 3 17.8 3 13.4 C3 9.4 6.6 6.4 12 6.4 Z', f: 'fur', in: [{ d: 'M11 5 H13 L13.6 12.4 C17.4 12.6 19.4 15.4 18.4 18.6 C17 22.4 7 22.4 5.6 18.6 C4.6 15.4 6.6 12.6 10.4 12.4 Z', f: 'white' }] },
    { d: E(7.9, 11.6, 1.1, 1.45) + E(16.1, 11.6, 1.1, 1.45), f: 'L', ln: false },
    { d: 'M10.6 18 Q12 18.3 13.4 18 V18.8 Q13.4 20.3 12 20.3 Q10.6 20.3 10.6 18.8 Z', f: 'pink', w: 1.1, flat: 1 },
    { d: 'M12 15.6 V17 M9.2 17 Q10.8 18.6 12 17 Q13.2 18.6 14.8 17', w: 1.2 },
    { d: 'M9.9 14.2 Q12 13.2 14.1 14.2 Q14.2 16 12 16.3 Q9.8 16 9.9 14.2 Z', f: 'L', ln: false },
  ],

  /* ----- shop / bag item thumbnails (same grammar, simple self-drawn) ----- */
  i_plant: [
    { d: 'M12 13.4 C9.4 12.6 4.6 11.4 3.4 6.4 C8 5 11.6 8 12 13.4 Z', f: 'sage' },
    { d: 'M12 13.4 C14.6 12.6 19.4 11.4 20.6 6.4 C16 5 12.4 8 12 13.4 Z', f: 'sage' },
    { d: 'M12 13.6 C8.8 10 9.4 5 12 2.4 C14.6 5 15.2 10 12 13.6 Z', f: 'sageL' },
    { d: 'M7.4 13.4 H16.6 L15.8 19.6 Q15.6 20.8 14.4 20.8 H9.6 Q8.4 20.8 8.2 19.6 Z', f: 'coral', in: [{ d: R(6, 12, 12, 3.2, 0), f: 'coralL' }] },
  ],
  i_lamp: [
    { d: 'M12 11 V19.4', w: 2 },
    { d: R(8, 19, 8, 2.2, 1.1), f: 'wood' },
    { d: 'M8.6 3.6 H15.4 Q16.2 3.6 16.5 4.4 L18.6 10.4 Q18.9 11.4 17.9 11.4 H6.1 Q5.1 11.4 5.4 10.4 L7.5 4.4 Q7.8 3.6 8.6 3.6 Z', f: 'mustardL' },
  ],
  i_bed: [
    { d: 'M3 13.4 C3 9.6 7 7.6 12 7.6 C17 7.6 21 9.6 21 13.4 V16 C21 18.4 17 19.8 12 19.8 C7 19.8 3 18.4 3 16 Z', f: 'blue' },
    { d: E(12, 13.4, 6.6, 3.4), f: 'cream', dl: [{ d: 'M9.6 13.2 Q12 14.6 14.4 13.2', c: 'L', w: 1.1 }] },
  ],
  i_rug: [
    { d: E(12, 12.6, 9.4, 6), f: 'coralL', dl: [{ d: E(12, 12.6, 6.4, 3.7), c: 'cream', w: 1.6 }], in: [{ d: E(12, 12.6, 3, 1.5), f: 'mustardL' }] },
  ],
  i_frame: [
    { d: 'M12 3.4 L8.6 6.2 M12 3.4 L15.4 6.2', w: 1.3 },
    { d: R(4.4, 6, 15.2, 13.6, 1.6), f: 'wood' },
    { d: R(6.8, 8.4, 10.4, 8.8, 0.8), f: 'blueL', in: [{ d: 'M6 17.4 L10.2 12.6 L13 15.4 L14.8 13.8 L18 17.4 Z', f: 'sage' }, { d: C(14.8, 10.8, 1.1), f: 'mustardL' }], w: 1.2 },
  ],
  i_shelf: [
    { d: R(4, 4.4, 16, 16, 1.6), f: 'wood', in: [{ d: R(6, 6.4, 12, 5, 0) + R(6, 13.4, 12, 5, 0), f: 'woodL' }], dl: [{ d: 'M4 12.4 H20', c: 'L', w: 1.6 }] },
    { d: R(7, 7.6, 2.2, 4.4, 0.4), f: 'coral', w: 1.1, flat: 1 },
    { d: R(9.6, 8.4, 2, 3.6, 0.4), f: 'sage', w: 1.1, flat: 1 },
    { d: C(15, 16.6, 1.7), f: 'mustard', w: 1.1, flat: 1 },
  ],
  i_frisbee: [
    { d: E(12, 12.4, 9.4, 5.6), f: 'coral', t: 'rotate(-14 12 12.4)', dl: [{ d: E(12, 11.6, 5.6, 2.8), c: 'cream', w: 1.5 }] },
  ],
  i_rope: [
    { d: 'M7 17 L17 7', w: 5.6 },
    { d: 'M7 17 L17 7', w: 2.6, c: 'cream' },
    { d: 'M9.2 13.4 L10.6 14.8 M11.6 11 L13 12.4 M14 8.6 L15.4 10', w: 1.2 },
    { d: C(6.2, 17.8, 2.9), f: 'blue' },
    { d: C(17.8, 6.2, 2.9), f: 'coral' },
  ],
  i_cookie: [
    { d: 'M8 9.9 H16 A2.5 2.5 0 1 1 19.8 12 A2.5 2.5 0 1 1 16 14.1 H8 A2.5 2.5 0 1 1 4.2 12 A2.5 2.5 0 1 1 8 9.9 Z', f: 'wood', t: 'rotate(-20 12 12)', in: [{ d: C(8.6, 12, 0.7) + C(12, 11.4, 0.7) + C(15.2, 12.4, 0.7) + C(11, 13, 0.6), f: 'woodD' }] },
  ],
  i_can: [
    { d: 'M5.4 7.8 V16.6 C5.4 18.6 8.4 19.8 12 19.8 C15.6 19.8 18.6 18.6 18.6 16.6 V7.8 Z', f: 'blue', in: [{ d: R(4, 11, 16, 4.6, 0), f: 'cream' }, { d: xf(PAWPAD, 0.2, 9.6, 9.6), f: 'coral' }] },
    { d: E(12, 7.8, 6.6, 2.8), f: 'greyL', dl: [{ d: E(12, 7.8, 4, 1.4), c: 'grey', w: 1 }] },
  ],
  i_milk: [
    { d: 'M9.6 3.6 H14.4 V6.4 L16.6 9.6 V19 Q16.6 20.4 15.2 20.4 H8.8 Q7.4 20.4 7.4 19 V9.6 L9.6 6.4 Z', f: 'white', in: [{ d: R(6, 12, 12, 5, 0), f: 'blueL' }], dl: [{ d: 'M9.6 6.4 H14.4', c: 'L', w: 1.2 }] },
    { d: R(9, 2.6, 6, 2.4, 0.9), f: 'blue' },
  ],
  i_ribbon: [
    { d: 'M12 12 C8 7.6 4.4 7.4 3.6 9 C2.8 10.8 3 14 4 15.4 C5.2 17 9 15.4 12 12 Z', f: 'coral' },
    { d: 'M12 12 C16 7.6 19.6 7.4 20.4 9 C21.2 10.8 21 14 20 15.4 C18.8 17 15 15.4 12 12 Z', f: 'coral' },
    { d: R(10, 9.8, 4, 4.6, 1.6), f: 'coralL' },
  ],
  i_hat: [
    { d: 'M6.2 14 C6.2 8.4 8.6 5 12 5 C15.4 5 17.8 8.4 17.8 14 Z', f: 'mustard', in: [{ d: R(5, 11.4, 14, 2.6, 0), f: 'coral' }] },
    { d: R(2.8, 13.4, 18.4, 3.4, 1.7), f: 'mustardL' },
  ],
  i_scarf: [
    { d: 'M13.6 12.6 L16.6 12 L18 19 Q18.2 20.2 17 20.2 H14.8 Q13.8 20.2 13.8 19.2 Z', f: 'sage', dl: [{ d: 'M14.4 17.4 H17.6', c: 'cream', w: 1.2 }] },
    { d: 'M5 9.2 C5 6.6 8 5.4 12 5.4 C16 5.4 19 6.6 19 9.2 V11 C19 13.4 16 14.4 12 14.4 C8 14.4 5 13.4 5 11 Z', f: 'sage', dl: [{ d: 'M8.4 6.6 L7.6 13 M12 5.8 V14 M15.6 6.6 L16.4 13', c: 'cream', w: 1.2 }] },
  ],
};

/* ---------- renderer ---------- */
let uid = 0;
const STYLE = {
  A: { lw: 1.9, B: false },
  B: { lw: 1.45, B: true, tint: 0.62 },
  C: { lw: 2.0, B: false },
};

function renderParts(parts, theme, o = {}) {
  const S = { ...STYLE[theme] || STYLE.A, ...(o.lw ? { lw: o.lw } : {}) };
  let out = '';
  for (const p of parts) {
    const t = p.t ? ` transform="${p.t}"` : '';
    const lw = p.w ?? S.lw;
    const cap = ' stroke-linecap="round" stroke-linejoin="round"';
    if (p.f == null) {
      const c = p.glyph ? (o.color || 'currentColor') : p.c ? col(p.c) : LINE;
      out += `<path d="${p.d}" fill="none" stroke="${c}" stroke-width="${lw}"${cap}${t}/>`;
      continue;
    }
    const fill = col(p.f);
    const stroke = p.ln === false ? null : S.B ? mix(fill, LINE, fill === LINE ? 0 : S.tint) : LINE;
    const needClip = p.in || p.dl || (S.B && !p.flat && p.ln !== false);
    let g = `<path d="${p.d}" fill="${fill}"/>`;
    if (needClip) {
      const id = 'mhc' + (++uid);
      let inner = '';
      if (S.B && !p.flat && p.ln !== false) {
        // light from upper-left: highlight sliver top-left, shade crescent bottom-right
        inner += `<path d="${p.d}" fill="${lightOf(fill)}"/><path d="${p.d}" fill="${fill}" transform="translate(.75 .85)"/>`;
        inner += `<path d="M-40-40H64V64H-40Z ${p.d}" transform="translate(-1.15 -1.35)" fill="${shadeOf(fill)}" fill-rule="evenodd" opacity=".55"/>`;
      }
      for (const q of p.in || []) inner += `<path d="${q.d}" fill="${col(q.f)}"/>`;
      for (const q of p.dl || []) inner += `<path d="${q.d}" fill="none" stroke="${S.B && q.c === 'L' ? stroke : col(q.c)}" stroke-width="${q.w || 1.2}"${cap}/>`;
      if (S.B) for (const d of p.hl || []) inner += `<path d="${d}" fill="none" stroke="#fffdf4" stroke-opacity=".85" stroke-width="1.3"${cap}/>`;
      g += `<clipPath id="${id}"><path d="${p.d}"/></clipPath><g clip-path="url(#${id})">${inner}</g>`;
    }
    if (stroke) g += `<path d="${p.d}" fill="none" stroke="${stroke}" stroke-width="${lw}"${cap}/>`;
    out += t ? `<g${t}>${g}</g>` : g;
  }
  return out;
}

function svg(name, theme, size, o = {}) {
  const parts = DEFS[name] || DEFS.paw;
  const xmlns = o.standalone ? ' xmlns="http://www.w3.org/2000/svg"' : '';
  return `<svg${xmlns} class="mh-ic" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" focusable="false">${renderParts(parts, theme, o)}</svg>`;
}

/** ICONS[name]({theme,size,color,lw,standalone}) → '<svg …>' */
export const ICONS = Object.fromEntries(Object.keys(DEFS).map((k) => [k, (o = {}) => svg(k, o.theme || 'A', o.size || 24, o)]));
export const ICON_NAMES = Object.keys(DEFS).filter((k) => !k.startsWith('i_'));
export const ITEM_NAMES = Object.keys(DEFS).filter((k) => k.startsWith('i_'));

/* ---------- theme C: pixel icons ---------- */
let pixelKit = null; // { img: HTMLImageElement, frames: { name: {x,y,w,h} } }
/** Try to load the pixel UI icon kit (artlab/pixel/ui/icons.png + icons.json). Resolves true when usable. */
export async function loadPixelKit(base = new URL('../pixel/ui/', import.meta.url).href) {
  if (pixelKit) return true;
  try {
    const res = await fetch(base + 'icons.json');
    if (!res.ok) return false;
    const json = await res.json();
    const src = json.frames || json.icons || json;
    const frames = {};
    const put = (k, v) => { const f = Array.isArray(v) ? { x: v[0], y: v[1], w: v[2], h: v[3] } : v.frame || v; if (f && f.w && f.h) frames[k] = { x: f.x, y: f.y, w: f.w, h: f.h }; };
    if (Array.isArray(src) && typeof src[0] === 'object') src.forEach((v) => put(v.name || v.id, v)); else Object.entries(src).forEach(([k, v]) => put(k, v));
    if (!Object.keys(frames).length) return false;
    const img = new Image();
    img.src = base + (json.image || json.meta?.image || 'icons.png');
    await img.decode();
    pixelKit = { img, frames };
    return true;
  } catch { return false; }
}
// our name → likely kit names
const KIT_ALIAS = { food: ['food', 'bowl', 'feed'], water: ['water', 'drop'], ball: ['ball', 'play'], pet: ['pet', 'hand', 'hand_heart'], sleep: ['sleep', 'moon', 'zzz'], shop: ['shop', 'store'], bag: ['bag', 'backpack', 'inventory'], sofa: ['sofa', 'decorate', 'furniture'], tshirt: ['tshirt', 'shirt', 'wardrobe', 'clothes'], camera: ['camera', 'photo'], gear: ['gear', 'settings'], coin: ['coin'], heart: ['heart'], bone: ['bone'], paw: ['paw'], plus: ['plus', 'add'], close: ['close', 'x'], back: ['back', 'arrow_left'], check: ['check', 'ok'], lock: ['lock'], star: ['star'], gift: ['gift', 'present'], album: ['album', 'book'], bolt: ['bolt', 'energy'], more: ['more', 'menu'] };
function kitFrame(name, grid) {
  if (!pixelKit) return null;
  const c = [];
  for (const a of [name, ...(KIT_ALIAS[name] || [])]) c.push(`${a}_${grid}`, `${a}${grid}`, `${grid}/${a}`, `${a}@${grid}`, a);
  for (const k of c) { const f = pixelKit.frames[k]; if (f && (f.w === grid || c.indexOf(k) % 5 === 4)) return f; }
  return null;
}


/* ---------- theme C: hand-placed 16px bitmaps for the always-visible small icons ---------- */
const PX_PAL = { o: null /* outline / glyph colour */, y: '#e9b94e', h: '#f8dc8a', d: '#c9922e', r: '#ea7676', p: '#f6a9a0', m: '#c95560', g: '#c7ae96', G: '#a88d74', c: '#fff6e3', b: '#c98b5e', k: '#ec8f7c', K: '#f6b5a2', n: '#c96a5c', s: '#9dbb86', S: '#6f9a62', w: '#fffdf6' };
const PX16 = {
  coin: ['................', '.....oooooo.....', '...oohhhhhyoo...', '..ohhyyyyyyydo..', '..ohyyyyyyyydo..', '.ohyyyddddyyydo.', '.ohyydyyyydyydo.', '.ohyydyyyydyydo.', '.oyyydyyyydyydo.', '.oyyydyyyydyydo.', '.oyyyyddddyyydo.', '..oyyyyyyyyddo..', '..oyyyyyyydddo..', '...ooddddddoo...', '.....oooooo.....', '................'],
  heart: ['................', '................', '................', '...ooo....ooo...', '..orrro..orrro..', '.orpprroorrrrro.', '.orprrrrrrrrrmo.', '.orrrrrrrrrrrmo.', '.orrrrrrrrrrrmo.', '..orrrrrrrrrmo..', '...orrrrrrrmo...', '....orrrrrmo....', '.....orrrmo.....', '......ormo......', '.......oo.......', '................'],
  gear: ['................', '......oooo......', '...oo.oggo.oo...', '..oggooggooggo..', '..oggggggggggo..', '...oggggggggo...', '.oooggoooogGooo.', '.oggggo..ogGGgo.', '.oggggo..ogGGgo.', '.oooggoooogGooo.', '...ogggggGGGo...', '..ogggggGGGGGo..', '..oggooGGooGGo..', '...oo.oGGo.oo...', '......oooo......', '................'],
  food: ['................', '................', '......oo.oo.....', '....oobbobboo...', '...obbbbbbbbbo..', '.oooooooooooooo.', '.oKKKKKKKKKKKKo.', '.oooooooooooooo.', '..okkkkkkkkkko..', '..okkkkwwkkkno..', '...okkkwwkkno...', '...okkkkkknno...', '....oooooooo....', '................', '................', '................'],
  bolt: ['................', '.......ooooo....', '......osssso....', '.....osssso.....', '....osssso......', '...ossssooooo...', '..ossssssssSo...', '..oooooosssSo...', '......ossSSo....', '.....ossSSo.....', '.....osSSo......', '....osSSo.......', '....osSo........', '....ooo.........', '................', '................'],
  lock: ['................', '.....oooooo.....', '....oo....oo....', '....oo....oo....', '....oo....oo....', '..oooooooooooo..', '..ohhhhhhhhhyo..', '..oyyyyyyyyyyo..', '..oyyyyooyyyyo..', '..oyyyyooyyyyo..', '..oyyyyyyyyydo..', '..oyyyyyyyyddo..', '..oddddddddddo..', '..oooooooooooo..', '................', '................'],
  check: ['................', '................', '................', '.............oo.', '............ooo.', '...........ooo..', '..........ooo...', '.oo......ooo....', '.ooo....ooo.....', '..ooo..ooo......', '...oooooo.......', '....oooo........', '.....oo.........', '................', '................', '................'],
  close: ['................', '................', '................', '...oo......oo...', '...ooo....ooo...', '....ooo..ooo....', '.....oooooo.....', '......oooo......', '......oooo......', '.....oooooo.....', '....ooo..ooo....', '...ooo....ooo...', '...oo......oo...', '................', '................', '................'],
};
function builtinPixel(name, grid, color) {
  const rows = grid === 16 && PX16[name];
  if (!rows) return null;
  const cv = document.createElement('canvas'); cv.width = cv.height = 16;
  const ctx = cv.getContext('2d');
  rows.forEach((r, y) => { for (let x = 0; x < 16; x++) { const ch = r[x]; if (ch === '.' || ch === undefined) continue; ctx.fillStyle = PX_PAL[ch] || color; ctx.fillRect(x, y, 1, 1); } });
  return { url: cv.toDataURL(), w: 16, h: 16, kit: false, builtin: true };
}

const rasterCache = new Map();
/** Pixel image (data URL, native grid size) for an icon: kit frame if available, else our vector rasterised + palette-snapped. */
export function pixelIconURL(name, grid = 24, color = LINE, useKit = true) {
  const key = name + '|' + grid + '|' + color + '|' + (pixelKit && useKit ? 1 : 0);
  if (rasterCache.has(key)) return rasterCache.get(key);
  const p = (async () => {
    const cv = document.createElement('canvas');
    const f = useKit ? kitFrame(name, grid) : null;
    if (f) {
      cv.width = f.w; cv.height = f.h;
      cv.getContext('2d').drawImage(pixelKit.img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
      return { url: cv.toDataURL(), w: f.w, h: f.h, kit: true };
    }
    const bi = builtinPixel(name, grid, color[0] === '#' ? color : LINE);
    if (bi) return bi;
    // vector fallback: supersample 6×, snap every sub-sample to the icon's own palette, then vote per cell
    const SS = 6, lw = grid >= 24 ? 1.75 : 2.15;
    const src = svg(name, 'C', grid * SS, { standalone: true, color, lw });
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
    await img.decode();
    const big = document.createElement('canvas'); big.width = big.height = grid * SS;
    const bctx = big.getContext('2d', { willReadFrequently: true });
    bctx.drawImage(img, 0, 0, grid * SS, grid * SS);
    const pal = [...new Set((src.match(/#[0-9a-fA-F]{6}/g) || []).concat(color[0] === '#' ? [color] : []))].map(rgb);
    const lineIdx = pal.findIndex((q) => q.join() === rgb(color[0] === '#' ? color : LINE).join());
    const sd = bctx.getImageData(0, 0, grid * SS, grid * SS).data;
    cv.width = cv.height = grid;
    const ctx = cv.getContext('2d');
    const im = ctx.createImageData(grid, grid), d = im.data;
    const votes = new Uint16Array(pal.length);
    for (let y = 0; y < grid; y++) for (let x = 0; x < grid; x++) {
      votes.fill(0); let solid = 0;
      for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
        const i = ((y * SS + sy) * grid * SS + x * SS + sx) * 4;
        if (sd[i + 3] < 128) continue;
        solid++;
        let best = 0, bd = 1e9;
        for (let k = 0; k < pal.length; k++) { const q = pal[k], e = (sd[i] - q[0]) ** 2 + (sd[i + 1] - q[1]) ** 2 + (sd[i + 2] - q[2]) ** 2; if (e < bd) { bd = e; best = k; } }
        votes[best]++;
      }
      const o = (y * grid + x) * 4, N = SS * SS;
      if (solid < N * 0.45) continue;
      let best = 0; for (let k = 1; k < pal.length; k++) if (votes[k] > votes[best]) best = k;
      if (lineIdx >= 0 && votes[lineIdx] >= solid * 0.46) best = lineIdx; // keep outlines continuous
      d[o] = pal[best][0]; d[o + 1] = pal[best][1]; d[o + 2] = pal[best][2]; d[o + 3] = 255;
    }
    ctx.putImageData(im, 0, 0);
    return { url: cv.toDataURL(), w: grid, h: grid, kit: false };
  })();
  rasterCache.set(key, p);
  return p;
}

/**
 * icon(name, theme, size)
 *  A/B → '<svg …>' string (size in CSS px).
 *  C   → HTML string for a crisp pixel icon: '<i class="mh-px" …>' placeholder whose bitmap is filled in by
 *        hydratePixelIcons(root). Grid is 24 when size ≥ 40, else 16; display scale is an integer.
 */
export function icon(name, theme = 'A', size = 24, o = {}) {
  if (theme !== 'C') return svg(name, theme, size, o);
  const grid = o.grid || (size >= 40 ? 24 : 16);
  const scale = Math.max(1, Math.round(size / grid));
  const px = grid * scale;
  return `<i class="mh-px" data-ic="${name}" data-grid="${grid}"${o.color ? ` data-color="${o.color}"` : ''}${o.kit === false ? ' data-nokit="1"' : ''} style="width:${px}px;height:${px}px" aria-hidden="true"></i>`;
}
export function hydratePixelIcons(root) {
  root.querySelectorAll('i.mh-px:not([data-ok])').forEach((el) => {
    el.dataset.ok = '1';
    pixelIconURL(el.dataset.ic, +el.dataset.grid, el.dataset.color || LINE, !el.dataset.nokit).then((r) => { el.style.backgroundImage = `url(${r.url})`; });
  });
}

/* ---------- breed silhouette placeholders (text + silhouette slot; real art comes from the rigs) ---------- */
const EARS = {
  point: 'M5.6 11.4 L4.2 3.8 Q4 2.6 5.2 3.1 L11 6.6 Z M18.4 11.4 L19.8 3.8 Q20 2.6 18.8 3.1 L13 6.6 Z',
  small: 'M6.4 10 L5.8 5 Q5.8 4 6.8 4.4 L10.6 6.6 Z M17.6 10 L18.2 5 Q18.2 4 17.2 4.4 L13.4 6.6 Z',
  drop: 'M6.6 7.4 C3.4 7.2 2 10.6 2.6 14.6 C3 17 5.6 17 6.2 14.6 Z M17.4 7.4 C20.6 7.2 22 10.6 21.4 14.6 C21 17 18.4 17 17.8 14.6 Z',
  fluffy: `${C(5.4, 11.6, 3.6)}${C(18.6, 11.6, 3.6)}${C(12, 5.6, 3.8)}`,
  long: 'M6.8 7 C3.6 6.8 2.4 11 2.8 16.6 C3 19.6 6 19.4 6.4 16.4 Z M17.2 7 C20.4 6.8 21.6 11 21.2 16.6 C21 19.6 18 19.4 17.6 16.4 Z',
};
export function breedSilhouette(ears = 'point', color = '#D8BFA0', size = 56) {
  const head = 'M12 5.8 C17 5.8 20.4 9 20.4 13 C20.4 17.6 16.6 20.6 12 20.6 C7.4 20.6 3.6 17.6 3.6 13 C3.6 9 7 5.8 12 5.8 Z';
  return `<svg class="mh-ic" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><g fill="${color}">${(EARS[ears] || EARS.point).split(/(?=M)/).map((d) => `<path d="${d}"/>`).join('')}<path d="${head}"/></g></svg>`;
}
