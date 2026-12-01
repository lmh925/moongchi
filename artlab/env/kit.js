// 멍뭉고치 env kit — 작은 벡터 드로잉 도우미 (브라우저/Node 공용, 의존성 없음)
export const LINE = '#5b3a2c';
export const K = 0.4; // 바닥에 놓인 원의 납작 비율(카메라 pitch ≈ 24°). 모든 에셋 공통.
export const PAL = {
  wall: '#F6E7CF', wallHi: '#FAF0DC', trim: '#FBF2E0', trimSh: '#E9D5BB',
  wood: '#DDB07A', woodDk: '#B9824F', woodDeep: '#96633F', woodHi: '#EDCB98',
  sage: '#9DB58A', sageDk: '#7A9873', sageHi: '#BCCDA2',
  coral: '#E8907A', coralDk: '#CC6F68', coralHi: '#F4B39A',
  blue: '#8FB1C4', blueDk: '#6F8FAE', blueHi: '#B4CFD6',
  mustard: '#E6B84F', mustardDk: '#CF953F', mustardHi: '#F3D27C',
  cream: '#FFF6E4', creamSh: '#EFDCC2', terra: '#D98A62', terraDk: '#B96A52',
  leaf: '#7FA76B', leafDk: '#5C8760', leafHi: '#A9C67C', shadow: '#7B4B5E',
};
const r1 = (n) => Math.round(n * 10) / 10;
export const R = r1;
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ── colour ───────────────────────────────────────────────────────────────────
export function hex2hsl(hex) {
  const n = parseInt(hex.slice(1), 16); const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
  return [h, s, l];
}
export function hsl2hex(h, s, l) {
  h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l));
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return '#' + [r, g, b].map((v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('');
}
const toward = (h, target, amt) => { let d = ((target - h + 540) % 360) - 180; return h + Math.sign(d) * Math.min(Math.abs(d), amt); };
/** 그림자 색: 어둡게 + 붉은 보라 쪽으로 hue shift */
export function sh(hex, k = 1) { const [h, s, l] = hex2hsl(hex); return hsl2hex(toward(h, 300, 11 * k), s * (1 + 0.06 * k) + 0.015 * k, l * (1 - 0.115 * k)); }
/** 하이라이트 색: 밝게 + 노란 쪽으로 */
export function hi(hex, k = 1) { const [h, s, l] = hex2hsl(hex); return hsl2hex(toward(h, 52, 9 * k), s * (1 - 0.05 * k), l + (1 - l) * 0.3 * k); }
/** 외곽선용: 면 색을 따뜻하게 어둡힌 색 (hue 는 거의 유지) */
export function dark(hex) { const [h, s, l] = hex2hsl(hex); return hsl2hex(toward(h, 18, 8), Math.min(0.6, s * 0.9 + 0.08), Math.max(0.24, l * 0.5)); }
export function mix(a, b, t) { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const c = (sft) => Math.round(((pa >> sft) & 255) * (1 - t) + ((pb >> sft) & 255) * t); return '#' + [16, 8, 0].map((s2) => c(s2).toString(16).padStart(2, '0')).join(''); }

// ── paths ────────────────────────────────────────────────────────────────────
export const ell = (cx, cy, rx, ry = rx * K) => `M ${r1(cx - rx)} ${r1(cy)} A ${r1(rx)} ${r1(ry)} 0 1 1 ${r1(cx + rx)} ${r1(cy)} A ${r1(rx)} ${r1(ry)} 0 1 1 ${r1(cx - rx)} ${r1(cy)} Z`;
/** 타원의 앞쪽(아래) 반호 / 뒤쪽(위) 반호 — 열린 선 */
export const arcF = (cx, cy, rx, ry = rx * K) => `M ${r1(cx - rx)} ${r1(cy)} A ${r1(rx)} ${r1(ry)} 0 0 0 ${r1(cx + rx)} ${r1(cy)}`;
export const arcB = (cx, cy, rx, ry = rx * K) => `M ${r1(cx - rx)} ${r1(cy)} A ${r1(rx)} ${r1(ry)} 0 0 1 ${r1(cx + rx)} ${r1(cy)}`;
export function rr(x, y, w, h, r = 4) { r = Math.min(r, w / 2, h / 2); return `M ${r1(x + r)} ${r1(y)} H ${r1(x + w - r)} Q ${r1(x + w)} ${r1(y)} ${r1(x + w)} ${r1(y + r)} V ${r1(y + h - r)} Q ${r1(x + w)} ${r1(y + h)} ${r1(x + w - r)} ${r1(y + h)} H ${r1(x + r)} Q ${r1(x)} ${r1(y + h)} ${r1(x)} ${r1(y + h - r)} V ${r1(y + r)} Q ${r1(x)} ${r1(y)} ${r1(x + r)} ${r1(y)} Z`; }
/** Catmull-Rom → cubic bezier. pts=[[x,y],…] */
export function smooth(pts, closed = true, t = 1) {
  const n = pts.length; if (n < 2) return ''; const P = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M ${r1(pts[0][0])} ${r1(pts[0][1])}`; const m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) { const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2); d += ` C ${r1(p1[0] + ((p2[0] - p0[0]) / 6) * t)} ${r1(p1[1] + ((p2[1] - p0[1]) / 6) * t)} ${r1(p2[0] - ((p3[0] - p1[0]) / 6) * t)} ${r1(p2[1] - ((p3[1] - p1[1]) / 6) * t)} ${r1(p2[0])} ${r1(p2[1])}`; }
  return d + (closed ? ' Z' : '');
}
export const poly = (pts, closed = true) => 'M ' + pts.map((p) => `${r1(p[0])} ${r1(p[1])}`).join(' L ') + (closed ? ' Z' : '');
/** 원통/화분처럼 위·아래가 타원인 회전체의 정면 실루엣 */
export function tub(cx, yTop, rTop, yBot, rBot, bulge = 0) {
  const kt = rTop * K, kb = rBot * K, my = (yTop + yBot) / 2;
  return `M ${r1(cx - rTop)} ${r1(yTop)} Q ${r1(cx - (rTop + rBot) / 2 - bulge)} ${r1(my)} ${r1(cx - rBot)} ${r1(yBot)} A ${r1(rBot)} ${r1(kb)} 0 0 0 ${r1(cx + rBot)} ${r1(yBot)} Q ${r1(cx + (rTop + rBot) / 2 + bulge)} ${r1(my)} ${r1(cx + rTop)} ${r1(yTop)} A ${r1(rTop)} ${r1(kt)} 0 0 1 ${r1(cx - rTop)} ${r1(yTop)} Z`;
}
/** 잎: base→tip, 폭 w, 휘어짐 bend. {d, rib} */
export function leaf(bx, by, tx, ty, w, bend = 0) {
  const dx = tx - bx, dy = ty - by, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const mx = bx + dx * 0.45 + nx * bend, my = by + dy * 0.45 + ny * bend;
  const a = [mx + nx * w, my + ny * w], b = [mx - nx * w, my - ny * w];
  const d = `M ${r1(bx)} ${r1(by)} Q ${r1(a[0] - dx * 0.25)} ${r1(a[1] - dy * 0.25)} ${r1(a[0] + dx * 0.1)} ${r1(a[1] + dy * 0.1)} Q ${r1(a[0] + dx * 0.4)} ${r1(a[1] + dy * 0.4)} ${r1(tx)} ${r1(ty)} Q ${r1(b[0] + dx * 0.4)} ${r1(b[1] + dy * 0.4)} ${r1(b[0] + dx * 0.1)} ${r1(b[1] + dy * 0.1)} Q ${r1(b[0] - dx * 0.25)} ${r1(b[1] - dy * 0.25)} ${r1(bx)} ${r1(by)} Z`;
  const rib = `M ${r1(bx)} ${r1(by)} Q ${r1(mx)} ${r1(my)} ${r1(tx - dx * 0.08)} ${r1(ty - dy * 0.08)}`;
  const half = `M ${r1(bx)} ${r1(by)} Q ${r1(mx)} ${r1(my)} ${r1(tx)} ${r1(ty)} Q ${r1(b[0] + dx * 0.4)} ${r1(b[1] + dy * 0.4)} ${r1(b[0] + dx * 0.1)} ${r1(b[1] + dy * 0.1)} Q ${r1(b[0] - dx * 0.25)} ${r1(b[1] - dy * 0.25)} ${r1(bx)} ${r1(by)} Z`;
  return { d, rib, half };
}

// ── style context ────────────────────────────────────────────────────────────
export function mk(style, uid = 'a') {
  const B = style === 'B'; let n = 0; const defs = [];
  const S = {
    B, A: !B, style, uid, defs, lw: B ? 1.25 : 2,
    id: (t = 'i') => `${uid}-${t}${n++}`,
    ink: (fill) => (B ? mix(dark(fill), LINE, 0.5) : LINE),
    p: (d, fill, o = {}) => `<path d="${d}" fill="${fill}" stroke="${o.line || S.ink(fill)}" stroke-width="${o.lw || S.lw}" stroke-linejoin="round" stroke-linecap="round"${o.o != null ? ` opacity="${o.o}"` : ''}/>`,
    f: (d, fill, o = 1) => `<path d="${d}" fill="${fill}"${o !== 1 ? ` opacity="${o}"` : ''}/>`,
    l: (d, col, lw = S.lw, o = 1, dash = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${lw}" stroke-linecap="round" stroke-linejoin="round"${o !== 1 ? ` opacity="${o}"` : ''}${dash ? ` stroke-dasharray="${dash}"` : ''}/>`,
    /** 안쪽 디테일 선(이음새·주름): 면 색에서 파생 */
    ln: (d, fill, k = 0.8, o = 1, dash = '') => S.l(d, S.ink(fill), S.lw * k, B ? o * 0.85 : o, dash),
    clip: (d, inner) => { const id = S.id('c'); defs.push(`<clipPath id="${id}"><path d="${d}"/></clipPath>`); return `<g clip-path="url(#${id})">${inner}</g>`; },
    /** 면 + (클립된) 안쪽 그림 + 외곽선 */
    form: (d, fill, inner = '', o = {}) => S.f(d, fill) + (inner ? S.clip(d, inner) : '') + (o.noLine ? '' : `<path d="${d}" fill="none" stroke="${o.line || S.ink(fill)}" stroke-width="${o.lw || S.lw}" stroke-linejoin="round" stroke-linecap="round"/>`),
    b: (s) => (B ? s : ''), a: (s) => (B ? '' : s), ab: (a, b) => (B ? b : a),
    lin: (stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1, user = false) => { const id = S.id('g'); defs.push(`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${user ? ' gradientUnits="userSpaceOnUse"' : ''}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`); return `url(#${id})`; },
    rad: (stops, cx = 0.5, cy = 0.5, r = 0.5, user = false, tf = '') => { const id = S.id('g'); defs.push(`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"${user ? ' gradientUnits="userSpaceOnUse"' : ''}${tf ? ` gradientTransform="${tf}"` : ''}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`); return `url(#${id})`; },
    blur: (inner, sd = 2) => { const id = S.id('f'); defs.push(`<filter id="${id}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="${sd}"/></filter>`); return `<g filter="url(#${id})">${inner}</g>`; },
    /** 바닥에 떨어지는 그림자(B: 부드럽게 오른쪽 아래로, A: 작은 접지 그림자) */
    cast: (cx, cy, rx, len = 10, o = 0.26) => (B
      ? S.blur(S.f(ell(cx + len * 0.55, cy + len * 0.16, rx + len * 0.5, (rx + len * 0.3) * K), PAL.shadow, o), Math.max(1.6, rx * 0.06)) + S.f(ell(cx + 1, cy + 0.5, rx * 0.96, rx * K * 0.9), PAL.shadow, 0.22)
      : S.f(ell(cx + 1, cy + 1, rx * 1.02, rx * K * 0.95), LINE, 0.14)),
    /** 형태 그림자 한 덩이(B 전용, 클립 안에서 사용) */
    shade: (d, fill, k = 1, o = 1) => (B ? S.f(d, sh(fill, k), o) : ''),
    lite: (d, fill, k = 1, o = 0.8) => (B ? S.f(d, hi(fill, k), o) : ''),
  };
  return S;
}

/** 에셋 하나를 독립 SVG 문자열로 감싼다. wobble = 손그림 흔들림(변위 필터) */
export function wrap(S, w, h, inner, o = {}) {
  const wob = o.wobble === false ? 0 : (o.wobble || (S.B ? 1.3 : 1.7));
  const fid = `${S.uid}-wob`;
  const filt = wob ? `<filter id="${fid}" x="-3%" y="-3%" width="106%" height="106%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${o.freq || 0.045}" numOctaves="2" seed="${o.seed || 7}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${wob}" xChannelSelector="R" yChannelSelector="G"/></filter>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${filt}${S.defs.join('')}</defs><g${wob ? ` filter="url(#${fid})"` : ''}>${inner}</g></svg>`;
}
