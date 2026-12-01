// 방 껍데기: 벽지, 몰딩/징두리판, 바닥, 창문(바깥 풍경·구름·창틀·커튼), 조명 오버레이
import { PAL, LINE, K, R, rng, sh, hi, mix, ell, rr, smooth, poly } from './kit.js';

// 화면 좌표 기준 창문 기하 (다른 모듈과 공유)
export const WIN = { x0: 44, x1: 226, ya: 150, ys: 174, yb: 376, t: 9 };
const archPath = (x0, x1, ya, ys, yb, ox = 0, oy = 0) => `M ${x0 - ox} ${yb - oy} V ${ys - oy} Q ${(x0 + x1) / 2 - ox} ${2 * ya - ys - oy} ${x1 - ox} ${ys - oy} V ${yb - oy} Z`;
export const winOuter = (ox = 0, oy = 0, inset = 0) => archPath(WIN.x0 + inset, WIN.x1 - inset, WIN.ya + inset, WIN.ys + inset * 0.8, WIN.yb - inset, ox, oy);

// ── 벽지 ─────────────────────────────────────────────────────────────────────
export const WALLPAPERS = ['default', 'sage', 'blush'];
export function wall(S, variant = 'default', o = {}) {
  const W = 390, H = 496; const v = WALLPAPERS.includes(variant) ? variant : 'default';
  const base = { default: '#F6E7CF', sage: '#DFE4C9', blush: '#F6DFD0' }[v];
  const pid = S.id('p'); let pat = '';
  if (v === 'default') {
    const m = (x, y, f = 1) => `<g transform="translate(${x} ${y}) scale(${f} 1)"><path d="M 0 9 C 0 4 1 1 3 -4" fill="none" stroke="#DDBE98" stroke-width="1.1" stroke-linecap="round"/><path d="M 0.6 4 C -5 3 -7 -1 -6.5 -4 C -3 -4 0 -1 0.6 4 Z" fill="#CFD3A8"/><path d="M 1.5 1 C 6 1.5 8.5 -1.5 8 -4.5 C 5 -4.5 2 -2.5 1.5 1 Z" fill="#D9D8AE"/><circle cx="3.4" cy="-6.6" r="2.3" fill="#F0B9A2"/><circle cx="3.4" cy="-6.6" r="0.9" fill="#F7DC9A"/></g>`;
    pat = `<pattern id="${pid}" width="60" height="76" patternUnits="userSpaceOnUse"><rect width="60" height="76" fill="${base}"/><rect x="0" width="30" height="76" fill="#F9EEDA"/><path d="M 30 0 V 76 M 0.5 0 V 76" stroke="#EFDDC0" stroke-width="1"/>${m(15, 22)}${m(45, 60, -1)}<circle cx="45" cy="20" r="1.3" fill="#EBD0AE"/><circle cx="15" cy="58" r="1.3" fill="#EBD0AE"/></pattern>`;
  } else if (v === 'sage') {
    const d = (x, y) => `<path d="M ${x} ${y - 6} Q ${x + 1.5} ${y - 1.5} ${x + 6} ${y} Q ${x + 1.5} ${y + 1.5} ${x} ${y + 6} Q ${x - 1.5} ${y + 1.5} ${x - 6} ${y} Q ${x - 1.5} ${y - 1.5} ${x} ${y - 6} Z" fill="#F3EDD6"/>`;
    pat = `<pattern id="${pid}" width="44" height="52" patternUnits="userSpaceOnUse"><rect width="44" height="52" fill="${base}"/>${d(11, 13)}${d(33, 39)}<circle cx="33" cy="13" r="1.8" fill="#C6D2AE"/><circle cx="11" cy="39" r="1.8" fill="#C6D2AE"/><path d="M 22 0 V 52 M 0 0 V 52" stroke="#D5DCBC" stroke-width="0.8" stroke-dasharray="2 5"/></pattern>`;
  } else {
    pat = `<pattern id="${pid}" width="36" height="28" patternUnits="userSpaceOnUse"><rect width="36" height="28" fill="${base}"/><path d="M 0 14 A 18 15 0 0 0 36 14 M -18 0 A 18 15 0 0 0 18 0 M 18 0 A 18 15 0 0 0 54 0 M -18 28 A 18 15 0 0 0 18 28 M 18 28 A 18 15 0 0 0 54 28" fill="none" stroke="#EECBB8" stroke-width="1.3"/><circle cx="18" cy="23" r="1.5" fill="#F9EEDF"/><circle cx="0" cy="9" r="1.5" fill="#F9EEDF"/><circle cx="36" cy="9" r="1.5" fill="#F9EEDF"/></pattern>`;
  }
  S.defs.push(pat);
  const hole = o.hole === false ? '' : ' ' + winOuter(0, 0, 3);
  const full = `M 0 0 H ${W} V ${H} H 0 Z${hole}`;
  const cid = S.id('c'); S.defs.push(`<clipPath id="${cid}"><path d="${full}" clip-rule="evenodd"/></clipPath>`);
  let s = `<g clip-path="url(#${cid})"><rect width="${W}" height="${H}" fill="url(#${pid})"/>`;
  if (S.B) {
    s += `<rect width="${W}" height="${H}" fill="${S.rad([[0, '#FFF6D8', 0.5], [0.55, '#FFF1CF', 0.14], [1, '#FFF1CF', 0]], 135, 250, 300, true)}"/>`;
    s += `<rect width="${W}" height="${H}" fill="${S.lin([[0, '#B77E72', 0], [0.55, '#B77E72', 0.03], [1, '#A9706E', 0.2]], 0.25, 0, 1, 0.5)}"/>`;
    s += `<rect width="${W}" height="60" fill="${S.lin([[0, '#9C6A66', 0.26], [1, '#9C6A66', 0]])}"/>`;
    s += `<rect y="330" width="${W}" height="70" fill="${S.lin([[0, '#B98570', 0], [1, '#B98570', 0.1]])}"/>`;
  }
  s += '</g>';
  return { w: W, h: H, svg: s };
}

// ── 천장 몰딩 + 징두리판(허리 몰딩·비드보드·걸레받이) ─────────────────────────
export function moulding(S) {
  const W = 390, H = 496, c = PAL.trim, cs = PAL.trimSh; let s = '';
  // crown
  s += S.f(`M 0 0 H ${W} V 13 H 0 Z`, c) + S.b(S.f(`M 0 8 H ${W} V 13 H 0 Z`, cs)) + S.l(`M -2 13 H ${W + 2}`, S.ink(c), S.lw) + S.l(`M -2 7.5 H ${W + 2}`, S.ink(c), S.lw * 0.6, 0.6);
  // beadboard 404–474
  const y0 = 402, y1 = 474; s += S.f(`M 0 ${y0} H ${W} V ${y1} H 0 Z`, '#F7EAD3');
  const r = rng(11);
  for (let x = 7; x < W; x += 16) {
    if (S.B) { if (r() < 0.4) s += S.f(`M ${x} ${y0} h 16 V ${y1} h -16 Z`, r() < 0.5 ? '#F9EEDB' : '#F3E3C9', 0.8); s += S.l(`M ${x + 1.3} ${y0} V ${y1}`, '#FFF9EC', 1, 0.9); }
    s += S.l(`M ${x} ${y0} V ${y1}`, S.B ? '#D9BD9C' : '#C7A07E', S.B ? 1 : 1.2, S.B ? 1 : 0.8);
  }
  if (S.B) s += `<rect y="${y0}" width="${W}" height="16" fill="${S.lin([[0, '#A97866', 0.3], [1, '#A97866', 0]])}"/>` + `<rect y="${y0}" width="${W}" height="${y1 - y0}" fill="${S.lin([[0, '#FFF3D0', 0.25], [0.45, '#FFF3D0', 0], [1, '#A9706E', 0.16]], 0, 0, 1, 0)}"/>`;
  // chair rail 392–404 (윗면이 살짝 보이는 둥근 몰딩)
  s += S.p(`M -3 393 H ${W + 3} V 399 Q ${W / 2} 400.5 -3 399 Z`, hi(c, 0.3)) + S.p(`M -3 399 H ${W + 3} V 404 H -3 Z`, S.B ? cs : c);
  s += S.b(S.l(`M 0 394.6 H ${W}`, '#FFFDF4', 1.2, 0.9));
  // baseboard 472–491
  s += S.p(`M -3 472 H ${W + 3} V 477 H -3 Z`, hi(c, 0.3)) + S.p(`M -3 477 H ${W + 3} V 491 H -3 Z`, c);
  s += S.b(S.f(`M 0 485 H ${W} V 491 H 0 Z`, cs, 0.9) + S.l(`M 0 473.6 H ${W}`, '#FFFDF4', 1.1, 0.9) + `<rect y="472" width="${W}" height="19" fill="${S.lin([[0, '#FFF3D0', 0.2], [0.45, '#FFF3D0', 0], [1, '#A9706E', 0.18]], 0, 0, 1, 0)}"/>`);
  return { w: W, h: H, svg: s };
}

// ── 바닥 ─────────────────────────────────────────────────────────────────────
export const FLOORS = ['default', 'tile'];
export function floor(S, variant = 'default') {
  const W = 390, H = 354; let s = ''; const r = rng(variant === 'tile' ? 5 : 23);
  if (variant === 'tile') {
    const a = '#F3E4C8', b = '#E6C8A2', tw = 66, th = tw * K; s += S.f(`M 0 0 H ${W} V ${H} H 0 Z`, a);
    for (let j = -1; j * th / 2 < H + th; j++) for (let i = -1; i * tw < W + tw; i++) {
      const cx = i * tw + (j % 2 ? tw / 2 : 0), cy = j * th / 2; if ((j & 1) === 0 && false) continue;
      const dark = ((j % 2 + 2) % 2) === 0; if (!dark) continue;
      const t = r(); const col = S.B ? mix(b, t < 0.5 ? '#DDB98F' : '#EBD0AC', Math.abs(t - 0.5) * 1.2) : b;
      s += S.f(`M ${R(cx)} ${R(cy - th / 2 + 1)} L ${R(cx + tw / 2 - 2)} ${R(cy)} L ${R(cx)} ${R(cy + th / 2 - 1)} L ${R(cx - tw / 2 + 2)} ${R(cy)} Z`, col);
      if (S.B) s += S.l(`M ${R(cx - tw / 2 + 5)} ${R(cy - 0.6)} L ${R(cx)} ${R(cy - th / 2 + 2.4)}`, '#F5E2C2', 1, 0.8) + S.l(`M ${R(cx + tw / 2 - 5)} ${R(cy + 0.8)} L ${R(cx)} ${R(cy + th / 2 - 2.2)}`, '#C99F7C', 1, 0.55);
    }
    for (let k = -8; k < 16; k++) { s += S.l(`M ${k * tw} 0 l ${H / K} ${H}`, S.B ? '#D8B88F' : '#BE9670', S.B ? 0.9 : 1.2, 0.8) + S.l(`M ${k * tw} 0 l ${-H / K} ${H}`, S.B ? '#D8B88F' : '#BE9670', S.B ? 0.9 : 1.2, 0.8); }
  } else {
    const tones = S.B ? ['#DDB07A', '#D8A970', '#E3BA86', '#D3A26B', '#E0B580', '#DAAB74', '#E6BF8C'] : ['#DDB07A', '#D9AA73', '#E1B782'];
    const rh = 23.6, seam = S.B ? '#B5804F' : '#A87650';
    s += S.f(`M 0 0 H ${W} V ${H} H 0 Z`, tones[0]);
    for (let j = 0; j * rh < H; j++) {
      const y = j * rh; let x = -r() * 110 - 10;
      while (x < W) {
        const len = 78 + r() * 96; const col = tones[Math.floor(r() * tones.length)];
        s += S.f(`M ${R(x)} ${R(y)} h ${R(len)} v ${rh} h ${-R(len)} Z`, col);
        if (S.B) {
          const g = sh(col, 0.9), n = 1 + Math.floor(r() * 2);
          for (let q = 0; q < n; q++) { const gy = y + 5 + r() * 13, gx = x + 6 + r() * len * 0.3, gl = len * (0.3 + r() * 0.45), w2 = (r() - 0.5) * 5; s += S.l(`M ${R(gx)} ${R(gy)} q ${R(gl / 2)} ${R(w2)} ${R(gl)} ${R(w2 * 0.2)}`, g, 0.9, 0.3); }
          if (r() < 0.16) { const kx = x + 16 + r() * (len - 32), ky = y + 8 + r() * 8; s += S.f(ell(kx, ky, 3.4, 1.7), sh(col, 1.6), 0.55) + S.l(`M ${R(kx - 9)} ${R(ky)} q 9 -5 18 0 M ${R(kx - 8)} ${R(ky + 0.6)} q 8 4.6 16 0`, g, 0.8, 0.4); }
          s += S.l(`M ${R(x + 2)} ${R(y + 1.7)} h ${R(len - 4)}`, hi(col, 0.9), 1, 0.55);
          s += S.f(ell(x + 4.5, y + rh / 2 - 4, 0.8, 0.6), seam, 0.5) + S.f(ell(x + 4.5, y + rh / 2 + 5, 0.8, 0.6), seam, 0.5);
        }
        s += S.l(`M ${R(x)} ${R(y + 0.5)} v ${rh - 1}`, seam, S.B ? 1 : 1.3, S.B ? 0.75 : 0.6);
        x += len;
      }
      if (j > 0) s += S.l(`M -2 ${R(y)} H ${W + 2}`, seam, S.B ? 1.1 : 1.4, S.B ? 0.8 : 0.65);
    }
  }
  if (S.B) {
    s += `<rect width="${W}" height="${H}" fill="${S.rad([[0, '#FFE9B0', 0.3], [0.6, '#FFE9B0', 0.06], [1, '#FFE9B0', 0]], 170, 150, 230, true)}"/>`;
    s += `<rect width="${W}" height="${H}" fill="${S.rad([[0, '#8A5348', 0], [0.62, '#8A5348', 0], [1, '#8A5348', 0.3]], 180, 150, 330, true)}"/>`;
    s += `<rect width="${W}" height="30" fill="${S.lin([[0, '#7B4B5E', 0.34], [0.35, '#7B4B5E', 0.12], [1, '#7B4B5E', 0]])}"/>`;
  } else s += S.f(`M 0 0 H ${W} V 5 H 0 Z`, LINE, 0.1);
  return { w: W, h: H, svg: s };
}

// ── 창밖 풍경 (창 유리 뒤) ───────────────────────────────────────────────────
export function outside(S, night = false) {
  const W = 182, H = 228; let s = '';
  const sky = night ? ['#28305C', '#3F4682', '#7C6A9E', '#C58F9B'] : ['#8CC3DE', '#B5DBE6', '#E4F0DC', '#FBEBC8'];
  s += S.B ? `<rect width="${W}" height="${H}" fill="${S.lin([[0, sky[0]], [0.4, sky[1]], [0.68, sky[2]], [0.8, sky[3]]])}"/>` : S.f(`M 0 0 H ${W} V ${H} H 0 Z`, night ? '#353D74' : '#A9D5E4') + S.f(`M 0 120 Q 90 108 ${W} 124 V ${H} H 0 Z`, night ? '#5A5690' : '#D6ECE2');
  if (night) {
    const r = rng(4); for (let i = 0; i < 16; i++) { const x = 8 + r() * 166, y = 8 + r() * 120, q = 0.5 + r() * 0.9; s += i % 5 === 0 ? S.f(`M ${R(x)} ${R(y - 3.2)} Q ${R(x + 0.6)} ${R(y - 0.6)} ${R(x + 3.2)} ${R(y)} Q ${R(x + 0.6)} ${R(y + 0.6)} ${R(x)} ${R(y + 3.2)} Q ${R(x - 0.6)} ${R(y + 0.6)} ${R(x - 3.2)} ${R(y)} Q ${R(x - 0.6)} ${R(y - 0.6)} ${R(x)} ${R(y - 3.2)} Z`, '#FFF3C9', 0.95) : `<circle cx="${R(x)}" cy="${R(y)}" r="${R(q)}" fill="#FFF3C9" opacity="${R(0.5 + r() * 0.5)}"/>`; }
    if (S.B) s += `<circle cx="134" cy="52" r="34" fill="${S.rad([[0, '#FFF1C0', 0.55], [0.45, '#FFF1C0', 0.16], [1, '#FFF1C0', 0]])}"/>`;
    s += S.f('M 134 34 A 18 18 0 1 0 150 62 A 14.5 14.5 0 1 1 134 34 Z', '#FFF0BE') + S.b(S.f('M 131 37 A 15 15 0 0 0 126 60 A 16 17 0 0 1 131 37 Z', '#FFFBE6', 0.8));
  } else if (S.B) s += `<rect width="${W}" height="${H}" fill="${S.rad([[0, '#FFF7D6', 0.75], [1, '#FFF7D6', 0]], 20, 10, 130, true)}"/>`;
  const hillA = night ? '#3E5673' : '#BFD8AE', hillB = night ? '#34496A' : '#A3C68F', hillC = night ? '#2B3C5C' : '#8DB67F';
  s += S.f('M -4 150 C 20 128 52 124 80 138 C 104 126 150 116 186 136 V 232 H -4 Z', hillA);
  // 작은 집 (왼쪽 창 아래칸)
  const hw = night ? '#56557F' : '#FBEFD9', hr = night ? '#7A5674' : '#E38D78';
  s += S.f('M 22 150 h 30 v 22 h -30 Z', hw) + S.b(S.f('M 42 150 h 10 v 22 h -10 Z', sh(hw, 0.8), 0.8)) + S.f('M 17 151 L 37 134 L 57 151 Z', hr) + S.b(S.f('M 37 134 L 57 151 L 47 151 Z', sh(hr, 0.9), 0.7))
    + S.f('M 44 136 h 5 v 8 l -5 -4 Z', hr) + S.f(rr(27, 156, 7, 8, 1.5), night ? '#FFD98A' : '#9CCBE0') + S.f('M 39 160 q 3.5 -5 7 0 v 12 h -7 Z', night ? '#463D61' : '#C98F6A');
  if (night && S.B) s += `<circle cx="30.5" cy="160" r="9" fill="${S.rad([[0, '#FFD98A', 0.6], [1, '#FFD98A', 0]])}"/>`;
  s += S.f('M -4 172 C 30 156 70 160 100 170 C 130 160 160 158 186 166 V 232 H -4 Z', hillB);
  // 나무 (오른쪽 창 아래칸)
  const tr = night ? '#3A3350' : '#A9795A', lf = night ? '#2F5560' : '#7FB07A';
  s += S.f('M 138 190 C 139 176 138 166 139.5 156 L 144.5 156 C 145 166 145 178 147 190 Z', tr);
  s += S.f(smooth([[142, 108], [156, 113], [164, 126], [163, 142], [152, 154], [140, 157], [127, 153], [119, 141], [120, 126], [128, 113]]), lf);
  s += S.b(S.f(smooth([[152, 122], [163, 130], [162, 143], [152, 153], [140, 156], [131, 153], [143, 147], [151, 137]]), sh(lf, 1), 0.75) + S.f(smooth([[136, 113], [144, 115], [140, 123], [130, 127], [125, 124], [129, 116]]), hi(lf, 1), 0.7));
  s += S.f('M -4 196 C 40 180 96 190 132 184 C 156 180 172 184 186 188 V 232 H -4 Z', hillC);
  // 풀·꽃 점
  const r2 = rng(9); for (let i = 0; i < 9; i++) { const x = 8 + r2() * 166, y = 198 + r2() * 22; s += `<circle cx="${R(x)}" cy="${R(y)}" r="1.5" fill="${night ? '#6E79A8' : ['#FFF6E4', '#F6C6B4', '#F4DC8A'][i % 3]}" opacity="0.9"/>`; }
  return { w: W, h: H, svg: s };
}

export function cloud(S, variant = 0, night = false) {
  const shapes = [
    { w: 64, h: 28, p: [[6, 20], [9, 13], [18, 11], [22, 5], [33, 3], [41, 8], [50, 9], [57, 15], [58, 21], [48, 24], [30, 25], [14, 24]] },
    { w: 46, h: 20, p: [[4, 14], [8, 8], [16, 8], [21, 3], [30, 4], [34, 9], [41, 11], [42, 15], [32, 17], [14, 17]] },
    { w: 54, h: 22, p: [[5, 15], [10, 10], [17, 10], [20, 5], [28, 4], [33, 8], [40, 6], [47, 10], [49, 16], [38, 18], [18, 19]] },
  ];
  const c = shapes[variant % 3], col = night ? '#7C7FB0' : '#FFFDF6'; const d = smooth(c.p);
  let s = S.f(d, col, night ? 0.75 : 0.96);
  if (S.B) s += S.clip(d, S.f(`M 0 ${c.h * 0.66} Q ${c.w / 2} ${c.h * 0.5} ${c.w} ${c.h * 0.7} V ${c.h} H 0 Z`, night ? '#5A5C93' : '#CFE0EE', 0.75));
  return { w: c.w, h: c.h, svg: s };
}

// ── 창틀 + 유리 + 창턱 ───────────────────────────────────────────────────────
export function windowFrame(S, night = false) {
  const ox = 30, oy = 138, W = 210, H = 266; const c = '#FFF8E9', cs = '#EAD7BD';
  const outer = winOuter(ox, oy, 0), inner = winOuter(ox, oy, WIN.t);
  const x0 = WIN.x0 - ox, x1 = WIN.x1 - ox, yb = WIN.yb - oy, ys = WIN.ys - oy, ya = WIN.ya - oy, cx = (x0 + x1) / 2, t = WIN.t;
  let s = '';
  // 벽에 드리운 창틀 그림자
  s += S.b(S.blur(S.f(`M ${x1 - 2} ${ys + 6} h 9 V ${yb + 22} H ${x0 + 14} v -8 H ${x1 - 2} Z`, PAL.shadow, 0.2), 2.5));
  // 유리: 색조 + 반사
  const glassIn = (S.B ? `<rect x="${x0}" y="${ya}" width="${x1 - x0}" height="${yb - ya}" fill="${S.lin(night ? [[0, '#BFC9FF', 0.16], [1, '#2A2552', 0.12]] : [[0, '#FFFFFF', 0.28], [0.5, '#FFFFFF', 0.02], [1, '#DDF0F0', 0.14]], 0, 0, 1, 1)}"/>` : '')
    + S.f(`M ${x0 + 30} ${ya} l 22 0 l -60 ${yb - ya} l -22 0 Z`, '#FFFFFF', night ? 0.1 : (S.B ? 0.26 : 0.3)) + S.f(`M ${x0 + 62} ${ya} l 8 0 l -60 ${yb - ya} l -8 0 Z`, '#FFFFFF', night ? 0.08 : 0.22)
    + S.f(`M ${x1 - 26} ${ya + 60} l 14 0 l -50 ${yb - ya - 60} l -14 0 Z`, '#FFFFFF', night ? 0.06 : 0.16);
  s += S.clip(inner, glassIn);
  // 안쪽 턱 그림자(틀 두께) — 위·왼쪽 안쪽 면
  s += S.b(S.clip(inner, S.l(winOuter(ox, oy, t + 1.5), '#5E6A8A', 4, night ? 0.3 : 0.2)));
  // 틀 (바깥 - 안쪽)
  const ring = `${outer} ${inner}`;
  s += `<path d="${ring}" fill="${c}" fill-rule="evenodd"/>`;
  if (S.B) s += S.clip(outer, `<path d="${ring}" fill-rule="evenodd" fill="${S.lin([[0, '#FFFDF4', 1], [0.5, c, 1], [1, cs, 1]], 0, 0, 1, 1)}"/>` + S.f(`M ${x1 - t} ${ys} h ${t} V ${yb} h ${-t} Z`, cs, 0.55) + S.l(winOuter(ox, oy, 2), '#FFFFFF', 1.4, 0.9));
  // 가로·세로 살
  const my = ya + (yb - ya) * 0.43;
  s += S.clip(inner, S.p(`M ${cx - 3.2} ${ya} h 6.4 V ${yb} h -6.4 Z`, c) + S.p(`M ${x0} ${my - 3.2} H ${x1} v 6.4 H ${x0} Z`, c) + S.f(`M ${cx - 2.4} ${my - 2.4} h 4.8 v 4.8 h -4.8 Z`, c)
    + S.b(S.f(`M ${cx + 1.2} ${ya} h 2 V ${yb} h -2 Z`, cs, 0.8) + S.f(`M ${x0} ${my + 1.2} H ${x1} v 2 H ${x0} Z`, cs, 0.8)));
  s += S.l(outer, S.ink(c), S.lw) + S.l(inner, S.ink(c), S.lw);
  // 창턱: 윗면(밝음) + 앞면 + 받침
  const sy = yb - 3;
  s += S.p(`M ${x0 + 6} ${sy + 15} H ${x1 - 6} v 6 q -2 3 -6 3 H ${x0 + 12} q -4 0 -6 -3 Z`, S.B ? cs : c);
  s += S.p(`M ${x0 - 9} ${sy + 8} H ${x1 + 9} q 2.5 0 2.5 3 v 3.5 q 0 3 -3 3 H ${x0 - 8.5} q -3 0 -3 -3 v -3.5 q 0 -3 2.5 -3 Z`, S.B ? mix(c, cs, 0.45) : c);
  s += S.p(`M ${x0 - 5} ${sy} H ${x1 + 5} L ${x1 + 10} ${sy + 9} H ${x0 - 10} Z`, S.B ? '#FFFDF5' : c);
  s += S.b(S.f(`M ${x0 + 8} ${sy + 1} H ${cx - 6} l -4 7 H ${x0 + 2} Z`, '#FFF1C4', 0.8) + S.f(`M ${cx + 8} ${sy + 1} H ${x1 - 6} l 3 7 H ${cx + 5} Z`, '#FFF1C4', 0.8));
  return { w: W, h: H, ox, oy, svg: s };
}

// ── 커튼 (봉 + 고리 + 묶은 드레이프 한 쌍) ───────────────────────────────────
export function curtains(S, variant = 'coral') {
  const ox = 12, oy = 120, W = 248, H = 286;
  const col = { coral: '#EBA28C', mustard: '#E8C06A', blue: '#9DBBCB' }[variant] || '#EBA28C';
  const dk = sh(col, 1.1), lt = hi(col, 0.9), band = '#FFF3DC';
  const drape = () => {
    const d = 'M 10 17 Q 16 21 22 17 Q 28 21.5 34 17 Q 41 21.5 47 17 Q 54 21.5 60 17 Q 67 21 73 16.5 C 77 66 68 128 41 170 L 40 181 C 47 208 51 240 52 264 Q 46 271 40 265.5 Q 33 271.5 27 266 Q 20 271 12 264.5 C 9 232 11 198 13 181 L 12 169 C 8 120 8 62 10 17 Z';
    const folds = ['M 22 18 C 23 78 20 132 19 169', 'M 34 18 C 37 80 30 134 25 169', 'M 47 18 C 51 78 42 132 31 169', 'M 60 18 C 64 74 54 130 36 169', 'M 20 181 C 19 212 19 240 20 266', 'M 27 181 C 30 212 32 240 33 268', 'M 34 181 C 40 210 43 240 43.5 267'];
    const inner = S.b(
      S.f('M 22 17 C 23 78 20 132 19 169 L 25 169 C 30 134 37 80 34 17 Z', dk, 0.55) + S.f('M 47 17 C 51 78 42 132 31 169 L 36 169 C 54 130 64 74 60 17 Z', dk, 0.55)
      + S.f('M 60 17 C 64 74 54 130 36 169 L 41 170 C 68 128 77 66 73 16 Z', lt, 0.75) + S.f('M 10 17 C 8 62 8 120 12 169 L 15 169 C 13 120 13 62 15 18 Z', dk, 0.5)
      + S.f('M 20 181 C 19 212 19 240 20 266 L 27 266 L 30 240 L 27 181 Z', dk, 0.5) + S.f('M 34 181 C 40 210 43 240 43.5 267 L 52 264 C 51 240 47 208 40 181 Z', lt, 0.6)
      + S.f('M 8 14 H 76 V 30 Q 40 24 8 30 Z', dk, 0.35))
      + S.f('M 9 252 Q 30 259 53 251 L 53 256 Q 30 264 9 257 Z', band, 0.85)
      + folds.map((f) => S.ln(f, col, 0.75, 0.8)).join('');
    let g = S.form(d, col, inner);
    // 묶는 끈 + 술
    g += S.p('M 10.5 168 Q 26 174 42.5 168.5 L 42 181 Q 26 187 11.5 181 Z', band) + S.b(S.f('M 28 172 Q 36 172 42.5 169 L 42 181 Q 36 184 28 185 Z', PAL.creamSh, 0.8));
    g += S.p('M 10 176 q -5 3 -4.5 9 q 0.5 8 -2 13 q 5 2 9 -0.5 q -2.5 -6 -1 -13 q 1 -5 -1.5 -8.5 Z', PAL.mustard) + S.ln('M 6 190 q 3 1.5 6 0', PAL.mustard, 0.7);
    return g;
  };
  let s = '';
  // 벽 그림자 (B)
  s += S.b(S.blur(S.f('M 58 40 C 86 80 70 150 52 176 C 60 210 64 250 62 276 L 30 276 L 30 40 Z', PAL.shadow, 0.2) + S.f('M 190 40 h 54 V 280 h -24 C 222 240 216 200 220 176 C 196 140 186 90 190 40 Z', PAL.shadow, 0.14), 3));
  // 봉
  const wood = PAL.woodDk;
  s += S.p('M 12 9 H 236 q 2 3 0 6 H 12 q -2 -3 0 -6 Z', wood) + S.b(S.l('M 14 10.6 H 234', hi(wood, 1.2), 1.1, 0.8));
  const fin = (x, f) => `<g transform="translate(${x} 12) scale(${f} 1)">` + S.p('M 0 -3 h 3 q 1.5 0 1.5 -1.5 q 4 -3 7.5 0 q 2.6 2.4 2.6 4.5 q 0 2.1 -2.6 4.5 q -3.5 3 -7.5 0 q 0 -1.5 -1.5 -1.5 h -3 Z', wood) + S.b(S.f(ell(9.5, -1.6, 2.4, 1.3), hi(wood, 1.6), 0.8)) + '</g>';
  s += fin(236, 1) + fin(12, -1);
  s += drape() + `<g transform="translate(${W} 0) scale(-1 1)">${drape()}</g>`;
  // 고리
  for (const x of [16, 28, 41, 54, 67, 181, 194, 207, 220, 232]) s += S.l(`M ${x - 2.6} 12 a 2.6 5 0 1 0 5.2 0 a 2.6 5 0 1 0 -5.2 0`, S.B ? '#B98A3E' : LINE, S.B ? 1.5 : 1.4) + S.b(S.l(`M ${x - 2.2} 10 a 2.6 5 0 0 1 2.2 -3`, '#F3D27C', 1, 0.9));
  return { w: W, h: H, ox, oy, svg: s };
}

// ── 조명 오버레이 ────────────────────────────────────────────────────────────
// 창살 모양이 바닥에 비친 빛(위=벽 쪽, 아래=방 안쪽; 오른쪽 아래로 기울어짐)
function panePatch(ox, oy, w, h, skew, gap = 5) {
  const cell = (u0, v0, u1, v1, round) => {
    const P = (u, v) => [ox + u * w + v * skew, oy + v * h];
    const a = P(u0, v0), b = P(u1, v0), c = P(u1, v1), d = P(u0, v1);
    return round ? `M ${R(a[0])} ${R(a[1])} L ${R(b[0])} ${R(b[1])} L ${R(c[0])} ${R(c[1] - h * 0.07)} Q ${R((c[0] + d[0]) / 2 + (round > 0 ? w * 0.2 : -w * 0.2))} ${R(c[1] + h * 0.05)} ${R(d[0])} ${R(d[1] - (round > 0 ? 0 : 0) - h * 0.0)} Z` : poly([a, b, c, d]);
  };
  const gx = gap / w / 2, gy = gap / h / 2;
  return [cell(0, 0, 0.5 - gx, 0.55 - gy), cell(0.5 + gx, 0, 1, 0.55 - gy), `M ${R(ox + 0.55 * skew + gy * skew)} ${R(oy + (0.55 + gy) * h)} L ${R(ox + (0.5 - gx) * w + (0.55 + gy) * skew)} ${R(oy + (0.55 + gy) * h)} L ${R(ox + (0.5 - gx) * w + skew)} ${R(oy + h)} Q ${R(ox + 0.1 * w + skew)} ${R(oy + h * 0.99)} ${R(ox + skew * 0.9)} ${R(oy + h * 0.86)} Z`,
    `M ${R(ox + (0.5 + gx) * w + (0.55 + gy) * skew)} ${R(oy + (0.55 + gy) * h)} L ${R(ox + w + (0.55 + gy) * skew)} ${R(oy + (0.55 + gy) * h)} L ${R(ox + w + skew * 0.9)} ${R(oy + h * 0.86)} Q ${R(ox + 0.9 * w + skew)} ${R(oy + h * 0.99)} ${R(ox + (0.5 + gx) * w + skew)} ${R(oy + h)} Z`].join(' ');
}
export function lightDay(S) {
  const W = 390, H = 844; let s = '';
  const patch = panePatch(128, 590, 138, 118, 62);
  if (S.B) {
    s += `<rect width="${W}" height="${H}" fill="${S.rad([[0, '#FFF4CC', 0.36], [0.5, '#FFF0C0', 0.1], [1, '#FFF0C0', 0]], 135, 262, 210, true)}"/>`;
    s += S.blur(`<path d="M 60 372 L 212 372 L 328 708 L 128 708 Z" fill="${S.lin([[0, '#FFF2C2', 0.3], [1, '#FFF2C2', 0.05]])}"/>`, 9);
    s += S.blur(S.f(patch, '#FFF6D0', 0.42), 1.6);
    const r = rng(31); for (let i = 0; i < 14; i++) { const t = r(), x = 110 + t * 150 + r() * 80, y = 400 + t * 250 + (r() - 0.5) * 40; s += `<circle cx="${R(x)}" cy="${R(y)}" r="${R(0.8 + r() * 1.1)}" fill="#FFFBE6" opacity="${R(0.35 + r() * 0.45)}"/>`; }
    s += `<rect width="${W}" height="${H}" fill="${S.rad([[0, '#6E3F4A', 0], [0.7, '#6E3F4A', 0], [1, '#6E3F4A', 0.22]], 180, 420, 520, true)}"/>`;
  } else s += S.f(patch, '#FFF6D0', 0.3);
  return { w: W, h: H, svg: s };
}
export function lightNight(S, lamp = { x: 358, y: 352 }) {
  const W = 390, H = 844; let s = ''; const patch = panePatch(128, 590, 138, 118, 62);
  if (S.B) {
    s += `<rect width="${W}" height="${H}" fill="${S.rad([[0, '#2B2456', 0.04], [0.3, '#2B2456', 0.2], [0.62, '#2B2456', 0.46], [1, '#231D4A', 0.6]], lamp.x - 20, lamp.y + 110, 430, true)}"/>`;
    s += S.blur(S.f(patch, '#C9D6FF', 0.22), 2.2);
    s += `<rect width="${W}" height="${H}" fill="${S.rad([[0, '#FFD98A', 0.42], [0.35, '#FFC873', 0.2], [1, '#FFB45E', 0]], lamp.x, lamp.y + 14, 170, true)}"/>`;
    s += `<ellipse cx="${lamp.x - 50}" cy="${lamp.y + 236}" rx="150" ry="62" fill="${S.rad([[0, '#FFD08A', 0.3], [1, '#FFD08A', 0]])}"/>`;
    s += `<rect x="40" y="140" width="200" height="250" fill="${S.rad([[0, '#B9C8FF', 0.14], [1, '#B9C8FF', 0]])}"/>`;
  } else {
    s += `<path d="M 0 0 H ${W} V ${H} H 0 Z ${ell(lamp.x - 30, lamp.y + 150, 190, 215)}" fill-rule="evenodd" fill="#2F2A5C" opacity="0.34"/>`;
    s += `<path d="M 0 0 H ${W} V ${H} H 0 Z ${ell(lamp.x - 14, lamp.y + 110, 118, 140)}" fill-rule="evenodd" fill="#2F2A5C" opacity="0.2"/>`;
    s += S.f(ell(lamp.x - 14, lamp.y + 110, 118, 140), '#FFD98A', 0.1) + S.f(patch, '#C9D6FF', 0.16);
  }
  return { w: W, h: H, svg: s };
}
/** B 전용: 종이 질감(고운 노이즈). 화면 전체 맨 위에 깐다. */
export function grain(S) {
  const id = S.id('n');
  S.defs.push(`<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0.42  0 0 0 0 0.27  0 0 0 0 0.2  0 0 0 0.55 -0.2"/></filter>`);
  return { w: 390, h: 844, svg: `<rect width="390" height="844" filter="url(#${id})" opacity="0.5"/>` };
}
