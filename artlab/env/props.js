// 소품: 밥그릇·물그릇·매트, 화분(몬스테라/산세베리아/스킨답서스), 장난감, 액자, 시계, 책, 머그
import { PAL, LINE, K, R, rng, sh, hi, mix, ell, arcF, arcB, rr, smooth, poly, tub, leaf } from './kit.js';

const BONE = 'M -9 -3.2 q -1 -3.4 -4 -2.6 q -3 1.2 -1.6 4 q -2 2.6 0.6 4.4 q 3 1.4 4.6 -1.6 h 18.8 q 1.6 3 4.6 1.6 q 2.6 -1.8 0.6 -4.4 q 1.4 -2.8 -1.6 -4 q -3 -0.8 -4 2.6 Z';

// ── 그릇 ─────────────────────────────────────────────────────────────────────
export function bowl(S, variant = 'food') {
  const W = 64, H = 46, cx = 30, food = variant !== 'water';
  const c = food ? PAL.coral : PAL.blue, c1 = sh(c, 1.1), ch = hi(c, 1);
  let s = '', shadow = S.cast(cx, 33, 24, 8, 0.3);
  const body = tub(cx, 15, 21.5, 32, 25, -1);
  s += S.form(body, c, S.b(S.f(`M ${cx + 6} 10 h 26 v 36 h -20 Z`, c1, 0.55) + S.f('M 0 34 h 64 v 12 h -64 Z', c1, 0.5) + S.f(`M ${cx - 17} 24 q 1 -4 3 -1 l -1.6 10 q -2.4 0 -3 -2 Z`, '#FFFFFF', 0.6))
    + `<g transform="translate(${cx} 31.5) scale(0.62)">${food ? S.f(BONE, '#FFF3DE') : S.f('M 0 -7 C 4 -2 6 1 6 4 A 6 6 0 0 1 -6 4 C -6 1 -4 -2 0 -7 Z', '#FFF3DE')}</g>`);
  // 림(두께) + 안쪽
  s += S.p(ell(cx, 15, 21.5), S.B ? ch : c);
  const inn = ell(cx, 15.6, 17.8, 6.6);
  s += S.form(inn, food ? sh(c, 1.6) : '#BFDCE6', food
    ? (() => { const r = rng(8); let t = S.f(ell(cx, 19.5, 17, 6.4), '#B9794F'); for (let i = 0; i < 15; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 13, x = cx + Math.cos(a) * d, y = 16.8 + Math.sin(a) * d * 0.34 - (1 - d / 13) * 2.4; t += S.p(ell(x, y, 2.9, 2.1), ['#C98858', '#B9794F', '#D69A66'][i % 3], { lw: S.lw * 0.6 }); } return t; })()
    : S.f(ell(cx, 18, 16.6, 6), '#A9D0E0') + S.l(arcB(cx - 3, 18.6, 9, 2.6), '#FFFFFF', 1.3, 0.9) + S.f(ell(cx + 7, 19, 4, 1.2), '#FFFFFF', 0.6) + S.b(S.f(`M ${cx - 20} 8 h 40 v 7.5 q -20 -5 -40 0 Z`, '#6F9DB6', 0.45)));
  s += S.b(S.l(arcB(cx - 2, 14.4, 18, 7.2), '#FFFFFF', 1.2, 0.7));
  return { w: W, h: H, svg: s, shadow, pivot: [cx, 33], foot: { x: 5, y: 24, w: 50, h: 18 } };
}
export function mat(S) {
  const W = 132, H = 56, d = 'M 18 6 H 110 Q 124 6 126 16 L 128 36 Q 129 48 114 48 H 14 Q 0 48 2 36 L 5 16 Q 7 6 18 6 Z', c = '#B9CBA4';
  let s = S.b(S.blur(S.f(d, PAL.shadow, 0.22), 1.6).replace('<g ', '<g transform="translate(3 2.5)" '));
  s += S.form(d, c, S.b(S.f('M 0 40 H 132 V 56 H 0 Z', sh(c, 1), 0.4) + S.f('M 0 0 H 60 L 30 56 H 0 Z', hi(c, 1), 0.3)));
  s += S.l('M 20 11 H 108 Q 119 11 121 19 L 122.6 35 Q 123 43 112 43 H 16 Q 6 43 7.6 35 L 10 19 Q 12 11 20 11 Z', '#FFF6E4', 1.3, 0.95, '3.5 3.5');
  return { w: W, h: H, svg: s, shadow: '', pivot: [66, 28], foot: { x: 2, y: 6, w: 126, h: 42 } };
}

// ── 화분들 ───────────────────────────────────────────────────────────────────
function potTerra(S, cx, y, r = 22, h = 36) {
  const c = PAL.terra, c1 = sh(c, 1.2), ch = hi(c, 1);
  let s = S.p(tub(cx, y + h + 1, r * 0.82, y + h + 4, r * 0.82), c1) + S.p(ell(cx, y + h + 1, r * 0.82), c); // 받침 접시
  const body = tub(cx, y + 8, r * 0.92, y + h, r * 0.66);
  s += S.form(body, c, S.b(S.f(`M ${cx + r * 0.2} ${y} h ${r} v ${h + 12} h ${-r * 0.7} Z`, c1, 0.6) + S.f(`M ${cx - r} ${y + 7} h ${r * 2} v 7 q ${-r} 4 ${-r * 2} 0 Z`, c1, 0.6) + S.f(`M ${cx - r * 0.66} ${y + 16} q 1.4 -2 3 0 l 1.6 ${h - 22} q -1.6 1.4 -2.6 0 Z`, ch, 0.7)));
  const rim = tub(cx, y, r, y + 8, r);
  s += S.form(rim, c, S.b(S.f(`M ${cx + r * 0.25} ${y - 9} h ${r} v 30 h ${-r} Z`, c1, 0.5) + S.l(`M ${cx - r * 0.75} ${y + 6} q 1 3 1 6`, ch, 2, 0.8)));
  s += S.p(ell(cx, y, r), S.B ? ch : c) + S.p(ell(cx, y + 0.8, r - 3.4, (r - 3.4) * K), '#7A5140') + S.b(S.f(ell(cx + 3, y + 2, r - 8, (r - 8) * K), '#8E6249', 0.9));
  return s;
}
const MON = 'M 0 -2 C -5 3 -15 2 -16 -8 C -16.5 -12 -15 -15 -13 -17 L -7 -14 L -12.5 -19.5 C -11 -23 -9 -26 -6 -28 L -3 -21.5 L -4 -30 C -2 -32 0 -33 1 -34 C 4 -31 8 -28 10 -24 L 5 -20 L 12 -21 C 14.5 -17 16 -12 15.5 -8 C 15 1 5 3 0 -2 Z';
export function plant(S, variant = 'monstera') {
  if (variant === 'sansevieria') return sansevieria(S);
  if (variant === 'pothos') return pothos(S);
  const W = 108, H = 164, G = 152, cx = 52, py = 110;
  let s = '', shadow = S.cast(cx, G - 1, 19, 14, 0.3);
  const g = '#8FBA74', gd = sh(g, 1.3), gh = hi(g, 0.9);
  // [잎 중심x, y, 크기, 회전, 톤(0 뒤 … 2 앞), 줄기 제어점]
  const L = [[30, 46, 1.25, -38, 0], [78, 40, 1.2, 30, 0], [53, 24, 1.3, -4, 1], [16, 78, 1.1, -72, 1], [90, 74, 1.15, 66, 1], [36, 70, 1.35, -22, 2], [70, 66, 1.3, 20, 2]];
  const tone = S.B ? [sh(g, 0.4), g, mix(g, gh, 0.45)] : [sh(g, 0.5), g, hi(g, 0.4)];
  let stems = '', leaves = '';
  for (const [x, y, k, rot, t] of L) {
    stems += S.l(`M ${cx + (x - cx) * 0.08} ${py + 2} Q ${cx + (x - cx) * 0.25} ${y + 26} ${x} ${y}`, S.B ? gd : LINE, S.B ? 2 : 2.2) + S.a(S.l(`M ${cx + (x - cx) * 0.08} ${py + 2} Q ${cx + (x - cx) * 0.25} ${y + 26} ${x} ${y}`, gd, 1));
    const col = tone[t];
    leaves += `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${k})">` + S.form(MON, col, S.b(S.f('M 1 -34 C 4 -31 8 -28 10 -24 L 5 -20 L 12 -21 C 14.5 -17 16 -12 15.5 -8 C 15 1 5 3 0 -2 Q 2 -18 1 -34 Z', sh(col, 0.6), 0.3) + S.f('M -13 -9 C -13 -14 -10 -20 -5 -25 C -8 -18 -9 -12 -8 -6 Z', hi(col, 1.2), 0.6))
      + S.ln('M 0 -2 Q 1.5 -18 1 -31', col, 0.75, 0.9) + S.ln('M 0.6 -8 L -10 -9 M 1 -14 L -8 -17 M 1.2 -20 L -5 -24 M 0.8 -9 L 10 -9 M 1.2 -15 L 9 -17 M 1.3 -21 L 6 -25', col, 0.5, 0.6), { lw: S.lw / k }) + '</g>';
  }
  s += stems + leaves;
  // 화분은 줄기 밑동을 가리며 앞에
  const pot = potTerra(S, cx, py, 23, 36);
  s = S.l(`M ${cx} ${py} v 1`, gd, 1) + stems + pot + leaves;
  return { w: W, h: H, svg: s, shadow, pivot: [cx, G], foot: { x: 30, y: 138, w: 46, h: 18 } };
}
function sansevieria(S) {
  const W = 92, H = 160, G = 148, cx = 46, py = 104; let s = '', shadow = S.cast(cx, G - 1, 20, 14, 0.3);
  const g = '#6E9A6A', gm = '#E3CF7A';
  // [밑x, 끝x, 끝y, 폭, 휨]
  const L = [[38, 14, 38, 6.5, 5], [54, 80, 30, 6.5, -5], [44, 30, 10, 7.5, 3], [50, 62, 4, 7.5, -3], [41, 24, 62, 6, 6], [52, 72, 56, 6, -6], [47, 46, 22, 8, 1]];
  let lv = '';
  L.forEach(([bx, tx, ty, w, bend], i) => {
    const lf = leaf(bx, py + 4, tx, ty, w, bend), col = S.B ? (i < 2 ? sh(g, 0.8) : i < 4 ? g : mix(g, hi(g, 1), 0.3)) : g;
    let bands = ''; const n = 9; for (let q = 1; q < n; q++) { const t = q / n, x = bx + (tx - bx) * t + bend * Math.sin(t * 3.14) * 0.7, y = py + 4 + (ty - py - 4) * t; bands += S.l(`M ${R(x - w - 2)} ${R(y + 2)} q ${R(w * 0.5)} -4 ${R(w)} -1 q ${R(w * 0.5)} 3 ${R(w + 2)} -2`, sh(col, 1.5), 1.6, 0.4); }
    lv += S.form(lf.d, col, bands + S.b(S.f(lf.half, sh(col, 1), 0.4)) + S.l(lf.d, gm, S.B ? 2.6 : 3, 0.95));
  });
  // 라탄 바구니
  const c = '#D9B076', c1 = sh(c, 1.2), body = tub(cx, py, 23, G - 3, 19, 3);
  let wv = ''; for (let j = 0; j < 6; j++) { const y = py + 6 + j * 6.6; wv += S.l(arcF(cx, y, 26, 9), c1, 1, 0.7); for (let i = -4; i <= 4; i++) wv += S.l(`M ${cx + i * 5.6 + (j % 2) * 2.8} ${y - 3 + Math.abs(i) * 0.5} q 1.4 3 0 6`, c1, 1, 0.55); }
  s += lv + S.form(body, c, wv + S.b(S.f(`M ${cx + 5} ${py - 10} h 30 v 60 h -24 Z`, c1, 0.45) + S.f(`M 0 ${py - 4} h 92 v 10 q -46 8 -92 0 Z`, c1, 0.4)));
  s += S.p(tub(cx, py - 2, 24, py + 3, 24), hi(c, 0.6)) + S.l(arcF(cx, py + 0.6, 24, 9.6), c1, 1, 0.7, '3 2.4');
  s = S.p(ell(cx, py - 2, 24), c1) + S.f(ell(cx, py - 1, 20, 7.6), '#7A5140') + s;
  return { w: W, h: H, svg: s, shadow, pivot: [cx, G], foot: { x: 24, y: 134, w: 44, h: 18 } };
}
function pothos(S) {
  const W = 56, H = 70, cx = 24, G = 26; let s = ''; const g = '#8DB56F';
  const heart = (x, y, rot, k, col) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${k})">` + S.form('M 0 0 C -3 -4 -8 -2 -7 3 C -6 8 -1 11 0 14 C 1 11 6 8 7 3 C 8 -2 3 -4 0 0 Z', col, S.b(S.f('M 0 0 C 3 -4 8 -2 7 3 C 6 8 1 11 0 14 Z', sh(col, 0.9), 0.5)) + S.ln('M 0 1 V 11', col, 0.6, 0.7), { lw: S.lw / k }) + '</g>';
  const shadow = S.b(S.blur(S.f(ell(cx + 6, G + 1, 14, 3), PAL.shadow, 0.28), 1.4));
  // 덩굴
  const vines = S.l(`M ${cx + 6} 12 C ${cx + 18} 12 ${cx + 22} 26 ${cx + 20} 40 C ${cx + 19} 50 ${cx + 22} 56 ${cx + 20} 62`, S.B ? sh(g, 1.6) : LINE, 1.3) + S.l(`M ${cx - 6} 12 C ${cx - 18} 10 ${cx - 20} 22 ${cx - 17} 30`, S.B ? sh(g, 1.6) : LINE, 1.3);
  const back = heart(cx - 3, 0, -20, 0.9, sh(g, 0.7)) + heart(cx + 6, -1, 24, 0.85, sh(g, 0.7));
  const c = '#FFF6E6', pot = S.form(tub(cx, 12, 11, G, 8, 1.5), c, S.b(S.f(`M ${cx + 2} 6 h 14 v 26 h -12 Z`, PAL.creamSh, 0.8) + S.f(`M ${cx - 8} 15 q 1 -1.6 2 0 l 0.6 7 q -1 1 -1.8 0 Z`, '#FFFFFF', 0.9)) + S.l(arcF(cx, 17, 11, 4), PAL.blue, 1.6, 0.9)) + S.p(ell(cx, 12, 11), c) + S.f(ell(cx, 12.4, 8.6, 3.2), '#7A5140');
  const front = heart(cx - 7, 4, -50, 0.95, g) + heart(cx + 2, 2, 8, 1, mix(g, hi(g, 1), 0.3)) + heart(cx + 11, 6, 58, 0.9, g)
    + heart(cx - 18, 20, -18, 0.8, g) + heart(cx - 15, 30, 14, 0.7, mix(g, hi(g, 1), 0.3))
    + heart(cx + 22, 24, -30, 0.85, g) + heart(cx + 19, 38, 26, 0.8, mix(g, hi(g, 1), 0.3)) + heart(cx + 22, 50, -14, 0.7, g) + heart(cx + 20, 60, 10, 0.55, hi(g, 0.8));
  s = back + pot + vines + front;
  return { w: W, h: H, svg: s, shadow, pivot: [cx, G], foot: null };
}

// ── 장난감 ───────────────────────────────────────────────────────────────────
export function ball(S, variant = 'coral') {
  const W = 42, H = 40, cx = 18, cy = 17, r = 13.5, c = { coral: PAL.coral, blue: PAL.blue, mustard: PAL.mustard }[variant] || PAL.coral;
  const d = `M ${cx - r} ${cy} A ${r} ${r} 0 1 1 ${cx + r} ${cy} A ${r} ${r} 0 1 1 ${cx - r} ${cy} Z`;
  let s = S.form(d, c, S.f(`M ${cx - r - 2} ${cy - 3} Q ${cx - 2} ${cy - 12} ${cx + r + 2} ${cy + 2} L ${cx + r + 2} ${cy + 8} Q ${cx - 2} ${cy - 5} ${cx - r - 2} ${cy + 4} Z`, '#FFF3DE')
    + S.b(S.f(`M ${cx + r} ${cy - r} A ${r * 1.5} ${r * 1.5} 0 0 1 ${cx - r} ${cy + r} L ${cx + r} ${cy + r} Z`, sh(c, 1.3), 0.4) + S.f(ell(cx - 5.5, cy - 7, 4, 2.6), '#FFFFFF', 0.75))
    + S.ln(`M ${cx - r} ${cy - 3} Q ${cx - 2} ${cy - 12} ${cx + r} ${cy + 2} M ${cx - r} ${cy + 4} Q ${cx - 2} ${cy - 5} ${cx + r} ${cy + 8}`, c, 0.6, 0.7));
  s += `<g transform="translate(${cx + 2} ${cy + 7}) scale(0.5)">${S.f('M 0 -6 L 1.8 -1.8 L 6 -1.6 L 2.6 1.2 L 3.8 5.6 L 0 3 L -3.8 5.6 L -2.6 1.2 L -6 -1.6 L -1.8 -1.8 Z', '#FFF3DE')}</g>`;
  return { w: W, h: H, svg: s, shadow: S.cast(cx, cy + r - 1.5, 10, 7, 0.3), pivot: [cx, cy + r - 1], foot: { x: 5, y: 22, w: 26, h: 12 } };
}
export function bonePlush(S) {
  const W = 58, H = 38, c = '#FFF1DC';
  const d = 'M 14 12 C 10 6 3 8 4 14 C 0 17 2 24 8 24 C 11 28 16 27 17 23 L 38 20 C 40 24 46 24 47 20 C 53 19 53 12 49 10 C 49 4 42 3 40 9 Z';
  let s = `<g transform="rotate(-6 28 18)">` + S.form(d, c, S.b(S.f('M 0 20 Q 28 16 56 12 V 30 H 0 Z', '#E2C5AE', 0.7) + S.f('M 6 12 q 3 -3 6 0 q -3 0 -6 0 Z', '#FFFFFF', 0.9)) + S.f('M 24 12.5 l 8 -1.2 l 1.2 7 l -8 1.2 Z', PAL.coral, 0.95) + S.l('M 24 12.5 l 8 -1.2 l 1.2 7 l -8 1.2 Z', '#FFF6E4', 0.8, 0.9, '1.6 1.6'))
    + S.ln('M 16 14.5 L 22 13.5 M 35.5 17 L 39.5 16.2', c, 0.6, 0.6, '2 2') + '</g>';
  return { w: W, h: H, svg: s, shadow: S.cast(27, 25, 22, 6, 0.28), pivot: [27, 25], foot: { x: 4, y: 16, w: 48, h: 14 } };
}
export function ropeToy(S) {
  const W = 60, H = 30; const a = PAL.blue, b = '#FFF3DE';
  const knot = (x, y, col) => S.p(smooth([[x - 6, y - 1], [x - 3, y - 6], [x + 3, y - 6], [x + 6, y - 1], [x + 4, y + 5], [x - 4, y + 5]]), col) + S.ln(`M ${x - 4} ${y - 3} q 4 3 8 0 M ${x - 4.5} ${y + 1.5} q 4.5 3 9 0`, col, 0.6, 0.7);
  let s = S.p('M 14 11 Q 30 6 46 12 L 46 19 Q 30 13 14 18 Z', b);
  for (let i = 0; i < 6; i++) s += S.f(`M ${17 + i * 5} ${10.6 - Math.sin(i / 5 * 3.14) * 2.6} l 3.4 -0.4 l -2 7.4 l -3.4 0.4 Z`, i % 2 ? a : PAL.coral, 0.9);
  s += S.l('M 14 11 Q 30 6 46 12 M 46 19 Q 30 13 14 18', S.ink(b), S.lw);
  s += knot(12, 15, a) + knot(48, 15.5, a) + S.l('M 5 13 l -3 -3 M 5 16 l -4 0 M 5.6 18.4 l -3 3 M 55 13.4 l 3 -3 M 55 16 l 4 0 M 54.6 18.6 l 3 3', S.B ? sh(a, 1.5) : LINE, 1.2);
  return { w: W, h: H, svg: s, shadow: S.cast(30, 20, 22, 5, 0.26), pivot: [30, 20], foot: { x: 4, y: 12, w: 52, h: 12 } };
}

// ── 벽 장식 ──────────────────────────────────────────────────────────────────
export function frame(S, variant = 'paw') {
  const W = 68, H = 82, c = '#D6A36E', cd = sh(c, 1.2);
  let s = '', shadow = S.b(S.blur(S.f(rr(9, 14, 56, 66, 4), PAL.shadow, 0.26), 2.2));
  s += S.l('M 20 14 L 31 4 L 42 14', S.B ? '#A98C72' : LINE, 1) + S.p(ell(31, 4, 1.8, 1.8), PAL.mustardDk);
  const o = rr(4, 12, 54, 64, 5), i = rr(10, 18, 42, 52, 2.5);
  s += S.form(o, c, S.b(S.f('M 4 12 H 58 L 52 18 H 10 Z', hi(c, 1.2), 0.8) + S.f('M 58 12 V 76 H 4 L 10 70 H 52 V 18 Z', cd, 0.6)));
  const art = variant === 'landscape'
    ? S.f('M 0 0 H 70 V 90 H 0 Z', '#F9E7C4') + S.f(ell(40, 38, 8, 8), PAL.coralHi) + S.f('M 6 56 C 18 40 28 40 36 52 C 42 44 50 44 58 54 V 80 H 6 Z', PAL.sage) + S.f('M 6 62 C 22 54 40 58 58 62 V 80 H 6 Z', PAL.sageDk, 0.8)
    : S.f('M 0 0 H 70 V 90 H 0 Z', '#C7D6B4') + S.f(ell(31, 50, 9, 7.4), '#FFF6E4') + [[20.5, 40, -18], [27.5, 34.5, -6], [35.5, 34.5, 6], [42, 40, 18]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="3.3" ry="4.3" transform="rotate(${r} ${x} ${y})" fill="#FFF6E4"/>`).join('') + S.f('M 31 62 q -3 -3.4 -1.4 -4.6 q 1 -0.6 1.4 0.8 q 0.4 -1.4 1.4 -0.8 q 1.6 1.2 -1.4 4.6 Z', PAL.coral);
  s += S.form(i, '#FFF9EC', art + S.b(S.f('M 10 18 H 52 V 23 H 15 V 70 H 10 Z', '#6B4A5A', 0.22) + S.f('M 34 18 l 9 0 l -22 52 l -9 0 Z', '#FFFFFF', 0.22)));
  return { w: W, h: H, svg: s, shadow, pivot: [31, 44], foot: null };
}
export function clock(S) {
  const W = 56, H = 76, cx = 25, cy = 24, c = '#CE9562';
  let s = '', shadow = S.b(S.blur(S.f(ell(cx + 5, cy + 5, 21, 21) + ' M 26 46 h 9 v 22 h -9 Z', PAL.shadow, 0.24), 2.2));
  // 추
  s += S.l(`M ${cx} ${cy + 18} L ${cx + 2.5} ${cy + 38}`, S.B ? sh(PAL.mustard, 2) : LINE, 1.2) + S.p(ell(cx + 2.8, cy + 41, 4.6, 4.6), PAL.mustard) + S.b(S.f(ell(cx + 1.6, cy + 39.6, 1.6, 1.3), '#FFF6D0', 0.9));
  const rim = ell(cx, cy, 21, 21);
  s += S.form(rim, c, S.b(S.f(`M ${cx + 21} ${cy - 21} A 30 30 0 0 1 ${cx - 21} ${cy + 21} L ${cx + 21} ${cy + 21} Z`, sh(c, 1.2), 0.55) + S.l(`M ${cx - 17} ${cy - 8} A 19 19 0 0 1 ${cx - 2} ${cy - 19}`, hi(c, 1.5), 1.6, 0.9)));
  s += S.form(ell(cx, cy, 16, 16), '#FFF8EA', S.b(S.f(`M ${cx - 16} ${cy - 16} h 32 v 6 q -16 -5 -26 4 q -6 6 -6 16 Z`, '#8A6A70', 0.22)));
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, r0 = i % 3 ? 12.6 : 11, r1 = 13.6; s += S.l(`M ${R(cx + Math.sin(a) * r0)} ${R(cy - Math.cos(a) * r0)} L ${R(cx + Math.sin(a) * r1)} ${R(cy - Math.cos(a) * r1)}`, i % 3 ? '#C9A27F' : PAL.coralDk, i % 3 ? 1 : 1.6); }
  s += S.l(`M ${cx} ${cy} L ${cx - 6} ${cy - 5.5}`, LINE, 2) + S.l(`M ${cx} ${cy} L ${cx + 4.5} ${cy - 10}`, LINE, 1.5) + S.f(ell(cx, cy, 1.9, 1.9), PAL.coral);
  return { w: W, h: H, svg: s, shadow, pivot: [cx, cy], foot: null };
}

// ── 책·머그 (선반/협탁 위) ───────────────────────────────────────────────────
export function books(S, variant = 'row') {
  if (variant === 'stack') {
    const W = 46, H = 30; let s = '';
    const bk = (x, y, w, col, rot) => `<g transform="rotate(${rot} ${x + w / 2} ${y})">` + S.p(`M ${x} ${y} h ${w} v 5 q ${-w / 2} 1.4 ${-w} 0 Z`, '#FFF6E4') + S.l(`M ${x + 2} ${y + 2.6} h ${w - 3}`, '#D9C2A6', 0.7, 0.8) + S.form(`M ${x + 2} ${y - 8} h ${w - 1} l -2 8 h ${-w - 1} Z`, col, S.b(S.f(`M ${x + w * 0.5} ${y - 9} h ${w} v 10 h ${-w - 4} Z`, sh(col, 1), 0.4))) + S.p(`M ${x - 1} ${y} h 3 v 5.6 q -1.6 0.8 -3 0 Z`, sh(col, 0.6)) + '</g>';
    s += bk(5, 21, 34, PAL.blue, 0) + bk(8, 14.5, 29, PAL.mustard, -3) ;
    return { w: W, h: H, svg: s, shadow: S.cast(22, 26, 18, 4, 0.24), pivot: [22, 26], foot: null };
  }
  const W = 52, H = 40, G = 36; let s = '';
  const up = (x, w, h, col, deco) => S.form(`M ${x} ${G} V ${G - h + 1.5} q 0 -1.5 1.5 -1.5 h ${w - 3} q 1.5 0 1.5 1.5 V ${G} Z`, col, S.b(S.f(`M ${x + w * 0.6} 0 h ${w} V 40 h ${-w} Z`, sh(col, 1), 0.5) + S.l(`M ${x + 1.6} ${G - h + 3} V ${G - 2}`, hi(col, 1.2), 1, 0.7)) + deco(x, w, h));
  const band = (x, w, h) => S.f(`M ${x} ${G - h + 5} h ${w} v 2.4 h ${-w} Z`, '#FFF3DE', 0.9) + S.f(`M ${x} ${G - 7} h ${w} v 2 h ${-w} Z`, '#FFF3DE', 0.9);
  const dot = (x, w, h) => S.f(ell(x + w / 2, G - h / 2, w * 0.24, w * 0.24), '#FFF3DE', 0.9);
  s += up(3, 7.5, 28, PAL.coral, band) + up(10.5, 6, 24, PAL.sage, dot) + up(16.5, 8.5, 31, PAL.blue, band) + up(25, 5.5, 22, '#FFF1DC', (x, w, h) => S.f(`M ${x} ${G - h + 6} h ${w} v 5 h ${-w} Z`, PAL.coral, 0.8));
  s += `<g transform="rotate(17 44 ${G})">` + up(37.5, 7, 27, PAL.mustard, dot) + '</g>';
  return { w: W, h: H, svg: s, shadow: S.b(S.blur(S.f(ell(28, G, 24, 2.4), PAL.shadow, 0.3), 1.2)), pivot: [26, G], foot: null };
}
export function mug(S) {
  const W = 30, H = 34, cx = 13, c = '#FFF6E6';
  let s = S.b(S.l('M 10 9 q -3 -3 0 -6 M 15.5 8 q 3 -3.4 0 -7', '#FFFFFF', 1.3, 0.65));
  s += S.l(`M ${cx + 8} 17 q 7.5 -0.5 6.5 5 q -0.8 4 -7 4`, S.ink(c), S.lw + 2.6) + S.l(`M ${cx + 8} 17 q 7.5 -0.5 6.5 5 q -0.8 4 -7 4`, c, 2.4);
  s += S.form(tub(cx, 14, 9, 28, 7.6, 1), c, S.b(S.f(`M ${cx + 2} 8 h 12 v 26 h -11 Z`, PAL.creamSh, 0.8)) + S.l(arcF(cx, 20, 9.4, 3.6), PAL.coral, 2, 0.95) + S.l(arcF(cx, 23.4, 9.4, 3.6), PAL.coral, 0.9, 0.8));
  s += S.p(ell(cx, 14, 9), c) + S.f(ell(cx, 14.4, 7, 2.6), '#B9794F');
  return { w: W, h: H, svg: s, shadow: S.cast(cx, 28, 8, 4, 0.26), pivot: [cx, 28], foot: null };
}
