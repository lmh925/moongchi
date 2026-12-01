// 가구: 소파, 협탁, 벽 선반, 플로어 스탠드, 반려견 침대, 러그
import { PAL, LINE, K, R, rng, sh, hi, mix, ell, arcF, arcB, rr, smooth, poly, tub } from './kit.js';

const weave = (S, col, o = 0.2) => { const id = S.id('p'); S.defs.push(`<pattern id="${id}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(18)"><path d="M 0 1 H 2.6 M 2.5 3.5 H 5" stroke="${sh(col, 1.4)}" stroke-width="0.7" opacity="${o}"/><path d="M 1 3.4 H 2 M 3.6 1 H 4.6" stroke="${hi(col, 1.2)}" stroke-width="0.7" opacity="${o}"/></pattern>`); return `url(#${id})`; };
const leg = (S, x, y, h, wTop = 9, wBot = 5, col = PAL.woodDk) => S.p(`M ${x - wTop / 2} ${y} h ${wTop} q 0.6 2.4 -0.8 3.4 L ${x + wBot / 2} ${y + h - 1.5} q ${-wBot / 2} 2.6 ${-wBot} 0 L ${x - wTop / 2 + 0.8} ${y + 3.4} q -1.4 -1 -0.8 -3.4 Z`, col) + S.b(S.l(`M ${x - wTop / 2 + 2} ${y + 4} L ${x - wBot / 2 + 1.2} ${y + h - 3}`, hi(col, 1.4), 1, 0.8));

const scaled = (a, k) => ({ ...a, w: Math.ceil(a.w * k), h: Math.ceil(a.h * k), svg: `<g transform="scale(${k})">${a.svg}</g>`, shadow: a.shadow ? `<g transform="scale(${k})">${a.shadow}</g>` : '', pivot: a.pivot.map((v) => v * k), foot: a.foot && { x: a.foot.x * k, y: a.foot.y * k, w: a.foot.w * k, h: a.foot.h * k } });

// ── 소파 (2인용, 세이지 패브릭) ──────────────────────────────────────────────
export function sofa(S, variant = 'sage') {
  const W = 216, H = 180, G = 164; // G = 접지선
  const c = { sage: '#9DB58A', blue: '#93B2C4', coral: '#E79C88' }[variant] || '#9DB58A';
  const c1 = sh(c, 1), c2 = sh(c, 1.9), ch = hi(c, 0.8), tex = S.B ? weave(S, c) : '';
  let s = '', shadow = '';
  shadow += S.B ? S.blur(S.f('M 10 150 H 200 L 214 174 Q 120 180 26 174 Z', PAL.shadow, 0.34), 3.2) + S.blur(S.f('M 12 158 H 196 V 166 H 12 Z', PAL.shadow, 0.3), 1.2) : S.f('M 8 160 H 200 Q 203 166 198 168 H 10 Q 5 166 8 160 Z', LINE, 0.14);
  // 다리
  s += leg(S, 22, 148, 16) + leg(S, 186, 148, 16) + leg(S, 80, 146, 14, 7, 4, sh(PAL.woodDk, 0.8)) + leg(S, 128, 146, 14, 7, 4, sh(PAL.woodDk, 0.8));
  // 등받이 (쌍봉)
  const back = 'M 25 96 C 20 62 21 32 30 19 C 40 8 90 5 104 13 C 118 5 168 8 178 19 C 187 32 188 62 183 96 Z';
  s += S.form(back, c,
    S.b(`<path d="${back}" fill="${tex}"/>` + S.f('M 104 13 C 118 5 168 8 178 19 C 187 32 188 62 183 96 L 150 96 C 168 70 164 30 150 14 Z', c1, 0.45) + S.f('M 20 70 H 190 V 100 H 20 Z', c1, 0.6) + S.f('M 96 12 C 101 40 101 70 99 96 L 107 96 C 108 70 108 40 104 13 Z', c1, 0.55)
      + S.f('M 31 22 C 42 12 84 9 98 15 C 80 14 46 17 36 28 C 30 38 28 54 29 66 C 25 50 25 32 31 22 Z', ch, 0.75) + S.f('M 112 14 C 130 9 160 11 172 19 C 156 15 132 14 114 18 Z', ch, 0.6))
    + S.ln('M 104 14 C 107 42 107 70 104 95', c, 0.8)
    + [[64, 50], [144, 50]].map(([x, y]) => S.ln(`M ${x - 10} ${y - 3} q 5 0.5 7 2 M ${x + 10} ${y - 3} q -5 0.5 -7 2`, c, 0.6, 0.6) + S.p(ell(x, y, 2.6, 2.4), S.B ? c2 : c)).join(''));
  // 받침(프레임 앞판)
  s += S.form('M 32 128 H 176 V 149 Q 104 152 32 149 Z', S.B ? c1 : c, S.b(`<rect x="30" y="126" width="150" height="26" fill="${tex}"/>` + S.f('M 32 128 H 176 V 137 H 32 Z', c2, 0.5)));
  // 좌석 쿠션: 윗면 + 앞면
  const top = 'M 36 94 Q 70 89 103 92 Q 138 89 172 94 L 172 114 Q 104 110 36 114 Z';
  s += S.form(top, S.B ? ch : c, S.b(`<path d="${top}" fill="${tex}"/>` + S.f('M 36 92 H 172 V 100 Q 104 96 36 100 Z', c1, 0.55) + S.f('M 150 90 H 174 V 116 H 158 Z', c1, 0.35) + S.f('M 36 92 h 12 l -4 22 h -8 Z', c1, 0.3)) + S.ln('M 103 92 Q 104.5 102 104 112', c, 0.8));
  const cushL = 'M 35 112 Q 70 108.5 104 111.5 L 104 127 Q 104 134 97 134 L 42 134.5 Q 35 134.5 35 127 Z', cushR = 'M 104 111.5 Q 138 108.5 173 112 L 173 127 Q 173 134.5 166 134.5 L 111 134 Q 104 134 104 127 Z';
  for (const d of [cushL, cushR]) s += S.form(d, c, S.b(`<path d="${d}" fill="${tex}"/>` + S.f('M 30 126 H 180 V 138 H 30 Z', c1, 0.6) + S.f('M 140 106 H 180 V 138 H 150 Z', c1, d === cushR ? 0.3 : 0)) + S.b(S.l(d === cushL ? 'M 39 114.6 Q 70 111.4 101 114' : 'M 107 114 Q 138 111.4 169 114.6', ch, 1.1, 0.8)));
  // 팔걸이: 윗면(뒤로 물러난 면) + 앞면
  const arm = (x) => {
    const topd = `M ${x} 80 V 60 C ${x} 44 ${x + 6} 38 ${x + 16} 38 C ${x + 26} 38 ${x + 32} 44 ${x + 32} 60 V 80 Z`;
    const front = `M ${x} 151 V 72 C ${x} 58 ${x + 6} 52 ${x + 16} 52 C ${x + 26} 52 ${x + 32} 58 ${x + 32} 72 V 151 Q ${x + 16} 153.5 ${x} 151 Z`;
    return S.form(topd, S.B ? ch : c, S.b(`<path d="${topd}" fill="${tex}"/>` + S.f(`M ${x + 20} 36 h 14 v 46 h -8 Z`, c1, 0.4)))
      + S.form(front, c, S.b(`<path d="${front}" fill="${tex}"/>` + S.f(`M ${x + 22} 50 h 12 V 154 h -12 Z`, c1, 0.5) + S.f(`M ${x - 2} 132 h 36 v 22 h -36 Z`, c1, 0.45) + S.f(`M ${x + 3} 70 C ${x + 3} 60 ${x + 8} 55.5 ${x + 14} 55 C ${x + 9} 58 ${x + 7} 64 ${x + 7} 72 V 120 h -4 Z`, ch, 0.7))
        + S.ln(`M ${x + 5.5} 148 V 73 C ${x + 5.5} 62 ${x + 10} 57.5 ${x + 16} 57.5 C ${x + 22} 57.5 ${x + 26.5} 62 ${x + 26.5} 73 V 148`, c, 0.7, 0.75));
  };
  s += arm(6) + arm(170);
  // 쿠션: 코랄(뒤) + 머스터드(앞)
  const pil = (x, y, rot, col, sz, deco) => { const d = `M 2 3 Q ${sz / 2} 6.5 ${sz - 2} 2 Q ${sz - 5.5} ${sz / 2} ${sz - 2} ${sz - 3} Q ${sz / 2} ${sz - 6} 3 ${sz - 2} Q 6 ${sz / 2} 2 3 Z`; return `<g transform="translate(${x} ${y}) rotate(${rot})">` + S.form(d, col, S.b(S.f(`M ${sz * 0.55} 0 H ${sz} V ${sz} H ${sz * 0.3} Q ${sz * 0.7} ${sz * 0.6} ${sz * 0.55} 0 Z`, sh(col, 1), 0.55) + S.f(`M 5 6 Q ${sz * 0.4} 8 ${sz * 0.6} 7 Q ${sz * 0.3} 11 7 ${sz * 0.5} Z`, hi(col, 1), 0.7)) + deco(sz, col)) + '</g>'; };
  s += pil(60, 54, 14, PAL.coral, 34, (z, col) => S.l(`M 4 ${z * 0.36} Q ${z / 2} ${z * 0.42} ${z - 4} ${z * 0.36} M 4 ${z * 0.64} Q ${z / 2} ${z * 0.58} ${z - 4} ${z * 0.64}`, '#FFF1DC', 2.2, 0.85));
  s += pil(34, 60, -9, PAL.mustard, 40, (z, col) => S.ln(`M 9 10 L ${z - 9} ${z - 10} M ${z - 9} 10 L 9 ${z - 10}`, col, 0.7, 0.7, '2.5 3') + S.p(ell(z / 2, z / 2, 3, 2.8), '#FFF1DC'));
  // 오른쪽 팔걸이에 걸친 니트 담요
  const bl = 'M 136 13 C 146 4 170 5 180 20 L 183 62 q -2.7 5 -5.4 0 q -2.7 5 -5.4 0 q -2.7 5 -5.4 0 q -2.7 5 -5.4 0 q -2.7 5 -5.4 0 q -2.7 5 -5.4 0 q -2.7 5 -5.4 0 q -2.7 5 -5.2 0 Z';
  s += S.b(S.blur(S.f('M 140 60 h 46 v 10 h -46 Z', sh(c, 2), 0.35), 2));
  s += S.form(bl, '#FFF3DC', S.l('M 134 26 Q 158 17 184 28 M 134 36 Q 158 28 184 38 M 134 55 Q 158 48 186 56', PAL.blue, 3, 0.9) + S.l('M 134 46 Q 158 38 186 47', PAL.coral, 1.6, 0.9)
    + S.b(S.f('M 168 0 H 190 V 70 H 174 Z', '#D9BFA8', 0.4) + S.f('M 138 13 C 148 6 166 7 176 16 C 164 11 150 11 140 18 Z', '#FFFFFF', 0.7)) + S.ln('M 150 8 Q 149 34 151 62 M 166 9 Q 167 34 168 63', '#FFF3DC', 0.5, 0.35));
  return scaled({ w: W, h: H, svg: s, shadow, pivot: [104, G], foot: { x: 6, y: 146, w: 196, h: 20 }, seat: [104, 104] }, 1.07);
}

// ── 협탁 (둥근 상판, 세 다리) ────────────────────────────────────────────────
export function sideTable(S) {
  const W = 84, H = 86, G = 76, cx = 38, c = '#CE9562', cd = sh(c, 1.2), ct = '#E6BA85';
  let s = '', shadow = S.cast(cx, G - 2, 24, 12, 0.28);
  // 뒤 다리
  s += S.p(`M ${cx - 2.6} 26 h 5.2 l -0.8 40 q -1.8 1.6 -3.6 0 Z`, cd);
  // 아래 선반
  s += S.p(tub(cx, 51, 17, 54, 17), cd) + S.p(ell(cx, 51, 17), S.B ? c : ct) + S.b(S.f(ell(cx + 4, 51.6, 11, 3.6), cd, 0.3));
  // 앞 다리 2 (바깥으로 벌어진 테이퍼)
  const fl = (sgn) => { const x0 = cx + sgn * 17, x1 = cx + sgn * 26; return S.p(`M ${x0 - 3.4} 25 h 6.8 L ${x1 + 2} ${G - 2} q -2 2 -4 0 Z`, c) + S.b(S.l(`M ${x0 - 1.6} 28 L ${x1 - 0.8} ${G - 4}`, hi(c, 1.3), 1, 0.8)) + S.p(`M ${x1 - 2.6} ${G - 5} h 5.2 l -0.4 3.6 q -2.2 2 -4.4 0 Z`, PAL.mustardDk); };
  s += fl(-1) + fl(1);
  // 에이프런 + 상판
  const ap = tub(cx, 18, 24, 27, 23.5);
  s += S.form(ap, c, S.b(S.f(`M ${cx + 6} 14 h 22 v 20 h -22 Z`, cd, 0.5) + S.f(`M 10 16 h 60 v 6 h -60 Z`, cd, 0.5)));
  s += S.p(ell(cx, 26.5, 2.2, 2), PAL.mustard);
  const th = tub(cx, 13, 31, 18, 31);
  s += S.form(th, S.B ? cd : c, S.b(S.f(`M 6 10 h 22 v 22 h -22 Z`, c, 0.8)));
  s += S.form(ell(cx, 13, 31), ct, S.b(S.f(ell(cx + 10, 15.5, 22, 8), c, 0.35) + S.l(arcB(cx - 3, 12, 22, 7.5), hi(ct, 1.4), 1.4, 0.8) + S.l(`M 16 13 q 20 -4 42 1`, sh(ct, 0.7), 0.7, 0.35)));
  return { w: W, h: H, svg: s, shadow, pivot: [cx, G], foot: { x: 10, y: 64, w: 58, h: 14 }, top: [cx, 13] };
}

// ── 벽 선반 ──────────────────────────────────────────────────────────────────
export function shelf(S) {
  const W = 112, H = 40, c = '#D6A36E', cd = sh(c, 1.2), ct = '#EBC591';
  let s = '', shadow = S.b(S.blur(S.f('M 10 18 H 106 V 24 H 100 V 36 H 92 V 24 H 28 V 36 H 20 V 24 H 10 Z', PAL.shadow, 0.24), 2));
  const br = (x) => S.p(`M ${x} 15 h 6.5 v 5 q -0.5 9 -6.5 12 q -2.4 0.6 -2.4 -1.6 q 3.4 -3.4 2.4 -10.4 Z`, cd);
  s += br(16) + br(84);
  s += S.form('M 3 9.5 H 101 q 2 0 2 2 v 4 q 0 2 -2 2 H 3 q -2 0 -2 -2 v -4 q 0 -2 2 -2 Z', S.B ? c : c, S.b(S.f('M 0 14 H 104 V 18 H 0 Z', cd, 0.7)) + S.ln('M 8 13.6 q 20 -1.2 40 0.2 M 60 14 q 16 1 32 -0.4', c, 0.5, 0.5));
  s += S.form('M 5 2 H 99 L 103 10 H 1 Z', ct, S.b(S.l('M 6 3.4 H 98', hi(ct, 1.5), 1.2, 0.9)));
  return { w: W, h: H, svg: s, shadow, pivot: [52, 6], foot: null };
}

// ── 플로어 스탠드 ────────────────────────────────────────────────────────────
export function lamp(S, variant = 'off') {
  const on = variant === 'on', W = 76, H = 240, G = 228, cx = 38;
  const shd = on ? '#FFE3A0' : '#F6E3BD', brass = '#C99A4B', bd = sh(brass, 1.3);
  let s = '', shadow = S.cast(cx, G - 1, 17, 10, 0.3);
  // 받침(돔) + 기둥
  s += S.p(`M ${cx - 17} ${G - 3} C ${cx - 17} ${G - 9} ${cx - 8} ${G - 13} ${cx} ${G - 13} C ${cx + 8} ${G - 13} ${cx + 17} ${G - 9} ${cx + 17} ${G - 3} A 17 6.8 0 0 1 ${cx - 17} ${G - 3} Z`, brass)
    + S.b(S.f(`M ${cx + 3} ${G - 13} C ${cx + 9} ${G - 12} ${cx + 17} ${G - 9} ${cx + 17} ${G - 3} A 17 6.8 0 0 1 ${cx + 4} ${G + 3.4} Z`, bd, 0.6) + S.l(`M ${cx - 12} ${G - 6} C ${cx - 10} ${G - 10} ${cx - 5} ${G - 11.4} ${cx - 2} ${G - 11.6}`, hi(brass, 1.6), 1.3, 0.9));
  s += S.p(`M ${cx - 1.9} 52 h 3.8 V ${G - 12} h -3.8 Z`, brass) + S.b(S.l(`M ${cx + 0.9} 60 V ${G - 13}`, bd, 1.1, 0.7));
  for (const y of [78, 150]) s += S.p(`M ${cx - 2.2} ${y - 5} q -2.6 5 0 10 h 4.4 q 2.6 -5 0 -10 Z`, brass) + S.b(S.f(ell(cx - 1.2, y - 1, 1, 2.4), hi(brass, 1.7), 0.9));
  s += S.p(`M ${cx - 4} ${G - 16} h 8 l 1 4 h -10 Z`, brass);
  // 당김줄
  s += S.l(`M ${cx + 13} 56 q 1.5 12 0.4 20`, S.B ? bd : LINE, 1, 0.9) + S.p(ell(cx + 13.4, 78, 2, 2.3), PAL.coral);
  // 갓
  const sd = tub(cx, 13, 16, 57, 30, -1.5);
  if (on && S.B) s += S.blur(S.f(ell(cx, 36, 36, 34), '#FFE7A8', 0.5), 7);
  s += S.form(sd, shd,
    (S.B ? `<rect x="0" y="0" width="${W}" height="80" fill="${on ? S.rad([[0, '#FFFBE0', 1], [0.55, '#FFE9AE', 0.9], [1, '#F8C776', 0.9]], cx - 3, 42, 34, true) : S.lin([[0, '#FFF6DC', 0.9], [0.5, '#F6E3BD', 0.2], [1, '#D7B48F', 0.85]], 0, 0, 1, 0)}"/>` : '')
    + [-21, -14, -7, 0, 7, 14, 21].map((k) => S.ln(`M ${cx + k * 0.53} 8 Q ${cx + k * 0.8} 34 ${cx + k * 1.36} 68`, on ? '#F2C36E' : shd, 0.6, on ? 0.55 : 0.5)).join('')
    + S.l(arcF(cx, 53, 30, 12), on ? '#F0A85A' : PAL.mustard, 3.4, 0.95) + S.l(arcF(cx, 17.5, 17, 6.8), on ? '#F0A85A' : PAL.mustard, 2.4, 0.95));
  s += S.p(ell(cx, 13, 16), on ? '#FFF7D0' : sh(shd, 0.9)) + S.b(S.f(ell(cx + 2, 14, 11, 4), on ? '#FFFFFF' : sh(shd, 1.8), on ? 0.8 : 0.5));
  return { w: W, h: H, svg: s, shadow, pivot: [cx, G], foot: { x: 20, y: 216, w: 36, h: 16 }, bulb: [cx, 40] };
}

// ── 반려견 침대 (도넛형 볼스터 + 쿠션) ────────────────────────────────────────
export function petBed(S, variant = 'blue') {
  const W = 176, H = 106, cx = 86, cy = 50;
  const c = { blue: '#8FB1C4', coral: '#E8907A', sage: '#9DB58A' }[variant] || '#8FB1C4', c1 = sh(c, 1), c2 = sh(c, 2), ch = hi(c, 0.9), cu = '#FFF3DE', cu1 = '#EBD5BC';
  let s = '', shadow = S.B ? S.blur(S.f(ell(cx + 12, cy + 26, 80, 20), PAL.shadow, 0.34), 3.4) + S.f(ell(cx + 1, cy + 23, 72, 17), PAL.shadow, 0.24) : S.f(ell(cx + 1, cy + 24, 76, 17), LINE, 0.14);
  const tex = S.B ? weave(S, c, 0.16) : '';
  // 바깥 실루엣(뒤 볼스터 포함)
  const outer = smooth([[10, 50], [14, 32], [32, 18], [60, 11], [88, 9], [116, 11], [142, 19], [158, 32], [163, 50], [160, 66], [146, 80], [122, 89], [86, 92], [52, 89], [26, 80], [12, 66]]);
  s += S.form(outer, c, S.b(`<path d="${outer}" fill="${tex}"/>` + S.f(smooth([[20, 36], [40, 22], [70, 16], [100, 15], [130, 19], [150, 30], [130, 24], [100, 21], [70, 22], [42, 28]]), ch, 0.75) + S.f('M 120 8 C 150 14 168 34 164 54 L 150 50 C 150 34 138 22 118 18 Z', c1, 0.4)));
  // 안쪽 쿠션
  const cush = smooth([[32, 49], [40, 36], [62, 29], [88, 27.5], [114, 29], [134, 36], [141, 49], [134, 62], [112, 71], [86, 73], [60, 71], [38, 62]]);
  const dots = (() => { let t = ''; for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) t += `<circle cx="${40 + i * 13 + (j % 2) * 6.5}" cy="${33 + j * 8}" r="1.3" fill="${PAL.coralHi}" opacity="0.8"/>`; return t; })();
  s += S.form(cush, cu, dots + S.b(S.f(smooth([[28, 52], [36, 34], [62, 26], [92, 24], [128, 30], [112, 31], [80, 33], [56, 38], [44, 48], [40, 62]]), '#C9A8A0', 0.5) + S.f(smooth([[100, 56], [128, 50], [140, 54], [128, 66], [104, 72], [84, 70]]), '#FFFFFF', 0.55))
    + S.ln('M 80 47 q -6 -1.5 -9 -4 M 92 47 q 6 -1.5 9 -4 M 86 54 q 0.6 4 -1 7', cu, 0.6, 0.45) + S.p(ell(86, 49.5, 3.4, 2.6), S.B ? cu1 : cu));
  // 앞 볼스터 (가운데가 살짝 낮은 초승달)
  const front = 'M 10 50 C 12 44 20 42 27 46 C 36 58 58 66 86 67 C 114 66 136 58 146 46 C 153 42 161 44 163 50 C 165 66 152 80 124 88.5 C 100 93.5 72 93.5 50 88.5 C 22 80 8 66 10 50 Z';
  s += S.form(front, c, S.b(`<path d="${front}" fill="${tex}"/>` + S.f('M 6 70 C 30 86 60 90 86 90 C 114 90 144 86 168 68 V 100 H 6 Z', c1, 0.7) + S.f('M 112 60 C 136 56 150 44 164 44 V 100 H 122 Z', c1, 0.35)
    + S.f('M 14 54 C 17 47 22 46 26 50 C 36 62 58 71 86 72 C 104 72 120 68 132 62 C 118 72 100 76 84 76 C 56 76 30 68 20 58 C 17 55 15 56 14 54 Z', ch, 0.8))
    + [[30, 60, -5, 14], [52, 70.5, -3, 15], [86, 74, 0, 15], [120, 70.5, 3, 15], [143, 60, 5, 14]].map(([x, y, dx, l]) => S.ln(`M ${x} ${y} q ${dx * 0.3} ${l * 0.5} ${dx} ${l}`, c, 0.7, 0.7)).join(''));
  // 뼈다귀 자수 패치
  s += `<g transform="translate(86 82) rotate(-4)">` + S.p('M -9 -3.2 q -1 -3.4 -4 -2.6 q -3 1.2 -1.6 4 q -2 2.6 0.6 4.4 q 3 1.4 4.6 -1.6 h 18.8 q 1.6 3 4.6 1.6 q 2.6 -1.8 0.6 -4.4 q 1.4 -2.8 -1.6 -4 q -3 -0.8 -4 2.6 Z', '#FFF3DE', { lw: S.lw * 0.8 }) + '</g>';
  return scaled({ w: W, h: H, svg: s, shadow, pivot: [cx, 78], foot: { x: 10, y: 40, w: 154, h: 52 }, nest: [86, 56] }, 1.12);
}

// ── 러그 (타원, 스캘럽 가장자리) ─────────────────────────────────────────────
export function rug(S, variant = 'coral') {
  const W = 264, H = 120, cx = 132, cy = 57, rx = 126, ry = 51;
  const band = { coral: '#EFB09C', blue: '#A9C4D0', sage: '#B4C8A0' }[variant] || '#EFB09C', line2 = variant === 'blue' ? PAL.coral : PAL.blue, base = '#F6E8CF', edge = '#FBF1DC';
  const sc = (rx2, ry2, n, amp) => { let d = ''; for (let i = 0; i < n; i++) { const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, am = (a0 + a1) / 2; const p0 = [cx + Math.cos(a0) * rx2, cy + Math.sin(a0) * ry2], p1 = [cx + Math.cos(a1) * rx2, cy + Math.sin(a1) * ry2], pm = [cx + Math.cos(am) * (rx2 + amp * 2), cy + Math.sin(am) * (ry2 + amp * 2 * (0.55 + 0.45 * Math.abs(Math.sin(am))))]; d += (i ? '' : `M ${R(p0[0])} ${R(p0[1])}`) + ` Q ${R(pm[0])} ${R(pm[1])} ${R(p1[0])} ${R(p1[1])}`; } return d + ' Z'; };
  const outer = sc(rx - 4, ry - 3, 38, 2.6);
  let s = '', shadow = S.B ? S.blur(S.f(ell(cx + 5, cy + 4, rx, ry), PAL.shadow, 0.3), 2.4) : '';
  s += `<g transform="translate(0 3)">${S.p(outer, S.B ? '#D9BFA2' : edge)}</g>`;
  const tex = S.B ? weave(S, base, 0.3) : '';
  s += S.form(outer, edge, S.f(ell(cx, cy, rx - 12, ry - 8.5), band) + S.f(ell(cx, cy, rx - 27, ry - 17), base)
    + S.l(ell(cx, cy, rx - 19.5, ry - 12.8), '#FFF6E4', 1.6, 0.95, '1 5') + S.l(ell(cx, cy, rx - 32, ry - 20), line2, 1.5, 0.9) + S.l(ell(cx, cy, rx - 37, ry - 22.6), band, 1.2, 0.8, '4 4')
    + S.b(`<path d="${outer}" fill="${tex}"/>` + `<path d="${outer}" fill="${S.lin([[0, '#FFF6D6', 0.4], [0.5, '#FFF6D6', 0], [1, '#A66A62', 0.2]], 0.1, 0, 0.9, 1)}"/>`));
  return { w: W, h: H, svg: s, shadow, pivot: [cx, cy], foot: { x: 8, y: 8, w: 248, h: 100 } };
}
