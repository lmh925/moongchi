// 토이 푸들 — 3/4 측면, 오른쪽을 보는 리그. 400×400 캔버스, 지면 y=340. (코기의 약 0.85배, 몸은 짧고 키는 큼)
// 구조 포인트: 곱슬털 = 구름처럼 올록볼록한 윤곽(매끈한 콩 모양 금지), 테디베어컷 둥근 폼 머리, 길게 늘어진 곱슬 귀,
// 머리털보다 짧게 깎여 또렷이 튀어나온 가는 주둥이, 가는 목, 짧고 네모난 몸, 길고 가는 다리 + 발목 털 커프스, 위로 든 폼폼 꼬리.
import { legCycle, tracks, wave, hold } from '../lib/anim-helpers.js';

const P = {
  coat: '#D3905F', coatDark: '#B4714A', far: '#BE7A50', coatLight: '#E6AE82', ear: '#BC784E', earDark: '#A26341', muzzle: '#DFA274',
  curl: '#A5663F', nose: '#3F271E', eye: '#3A241C', blush: '#EE9A86', tongue: '#EE8585', shadow: '#5b3a2c', paw: '#C98558',
};

// ---- path helpers --------------------------------------------------------------------------
const f = (n) => +n.toFixed(1);
const OVAL = (cx, cy, rx, ry) => `M ${cx - rx} ${cy} C ${cx - rx} ${cy - ry * 1.33}, ${cx + rx} ${cy - ry * 1.33}, ${cx + rx} ${cy} C ${cx + rx} ${cy + ry * 1.33}, ${cx - rx} ${cy + ry * 1.33}, ${cx - rx} ${cy} Z`;
function sm(pts, closed = true, t = 1) {
  const n = pts.length, P_ = (i) => (closed ? pts[((i % n) + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M ${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = P_(i - 1), p1 = P_(i), p2 = P_(i + 1), p3 = P_(i + 2);
    d += ` C ${f(p1[0] + ((p2[0] - p0[0]) / 6) * t)} ${f(p1[1] + ((p2[1] - p0[1]) / 6) * t)}, ${f(p2[0] - ((p3[0] - p1[0]) / 6) * t)} ${f(p2[1] - ((p3[1] - p1[1]) / 6) * t)}, ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + (closed ? ' Z' : '');
}
/** Curly-coat outline: closed path through pts (clockwise on screen) with one rounded puff per segment. */
function cloud(pts, bump = 0.3) {
  let d = `M ${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dy = b[1] - a[1];
    // cubic puff: both handles pushed outward → rounder than a quadratic
    const nx = dy * bump * 1.35, ny = -dx * bump * 1.35;
    d += ` C ${f(a[0] + dx * 0.12 + nx)} ${f(a[1] + dy * 0.12 + ny)}, ${f(b[0] - dx * 0.12 + nx)} ${f(b[1] - dy * 0.12 + ny)}, ${f(b[0])} ${f(b[1])}`;
  }
  return d + ' Z';
}
/** Pom-pom: n puffs around an ellipse. */
const pom = (cx, cy, rx, ry, n = 8, bump = 0.3, rot = 0) => cloud(Array.from({ length: n }, (_, i) => { const a = rot + (i / n) * Math.PI * 2; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; }), bump);
/** A few small "c" curl marks at given [x, y, size, flip] spots. */
const curls = (list) => list.map(([x, y, s = 5, fl = 1]) => `M ${f(x - s * fl)} ${f(y - s * 0.3)} C ${f(x - s * 0.6 * fl)} ${f(y - s * 1.1)}, ${f(x + s * 0.8 * fl)} ${f(y - s)}, ${f(x + s * fl)} ${f(y)} C ${f(x + s * 1.1 * fl)} ${f(y + s * 0.7)}, ${f(x + s * 0.2 * fl)} ${f(y + s * 0.9)}, ${f(x)} ${f(y + s * 0.2)}`).join(' ');

const bones = {
  root: { p: [205, 340] },
  seat: { p: [205, 340], parent: 'root' }, // 앉기/엎드리기 전용 파츠가 붙는 본 (성장 단계의 body 오프셋 영향을 받지 않음)
  body: { p: [205, 280], parent: 'root' },
  chest: { p: [240, 246], parent: 'body' },
  head: { p: [262, 204], parent: 'chest' },
  topknot: { p: [266, 138], parent: 'head' },
  earN: { p: [236, 158], parent: 'head' },
  earNTip: { p: [234, 188], parent: 'earN' },
  earF: { p: [302, 182], parent: 'head' },
  tail: { p: [156, 232], parent: 'body' },
  tailPom: { p: [142, 200], parent: 'tail' },
  legNF: { p: [236, 272], parent: 'body' },
  legFF: { p: [262, 270], parent: 'body' },
  legNH: { p: [166, 270], parent: 'body' },
  legFH: { p: [193, 268], parent: 'body' },
};

// 다리: 가는 기둥 + 발, 발목에 폼 커프스. (x = 다리 중심)
const FLEG = (x) => `M ${x - 6} 258 L ${x - 5} 328 C ${x - 5} 341, ${x + 12} 341, ${x + 11} 332 C ${x + 10} 326, ${x + 6} 322, ${x + 6} 258 Z`;
const HLEG = (x) => `M ${x - 4} 258 C ${x - 12} 280, ${x - 10} 298, ${x - 5} 310 L ${x - 5} 328 C ${x - 5} 341, ${x + 12} 341, ${x + 11} 332 C ${x + 10} 324, ${x + 6} 316, ${x + 6} 308 C ${x + 5} 292, ${x + 11} 276, ${x + 12} 258 Z`;
const CUFF = (x, y = 321) => pom(x + 1, y, 11, 8.5, 6, 0.3, 0.4);
const THIGH = (x) => pom(x + 2, 268, 17, 15, 7, 0.28, 0.2);

const D = {
  body: cloud([[150, 240], [170, 223], [198, 219], [226, 221], [250, 230], [260, 250], [254, 268], [234, 279], [208, 282], [182, 281], [160, 276], [147, 260]], 0.3),
  neck: 'M 240 238 C 244 218, 252 204, 258 192 L 284 198 C 280 214, 272 232, 266 250 Z',
  head: pom(272, 166, 48, 45, 11, 0.27, 0.15),
  topknot: pom(268, 130, 28, 21, 8, 0.3, 0.3),
  muzzle: sm([[296, 172], [312, 165], [331, 164], [346, 169], [350, 180], [344, 191], [328, 197], [308, 197], [297, 190]]),
  earN: cloud([[230, 154], [242, 157], [248, 174], [249, 196], [219, 196], [219, 176], [223, 162]], 0.24),
  earNTip: cloud([[219, 186], [249, 186], [251, 204], [245, 219], [234, 225], [223, 219], [216, 204]], 0.28),
  earF: cloud([[296, 180], [308, 188], [312, 204], [306, 217], [296, 218], [290, 206], [290, 192]], 0.28),
  tailStalk: 'M 150 236 C 144 222, 139 210, 137 198 L 149 195 C 151 206, 156 218, 163 230 Z',
  tailPom: pom(141, 186, 18, 17, 7, 0.3, 0.1),
  // 앉은 몸: 어깨에서 엉덩이로 비스듬히 선 몸통
  bodySit: cloud([[226, 226], [248, 230], [260, 250], [258, 274], [248, 296], [236, 318], [214, 338], [186, 334], [174, 312], [180, 284], [192, 258], [208, 238]], 0.28),
  haunchSit: pom(208, 308, 27, 26, 8, 0.27, 0.2),
  // 엎드린 몸: 낮은 구름 식빵
  bodyLie: cloud([[150, 316], [156, 296], [176, 284], [202, 280], [228, 282], [250, 291], [262, 310], [258, 332], [236, 339], [200, 339], [168, 339], [152, 334]], 0.28),
  haunchLie: pom(178, 314, 25, 22, 7, 0.27, 0.2),
};

const parts = [
  { id: 'shadow', bone: 'root', z: -20, d: OVAL(208, 340, 78, 7.5), fill: 'shadow', o: 0.16, line: false },

  // ── 먼 쪽 다리 ──────────────────────────────────────────────────
  { id: 'legFH', bone: 'legFH', z: -6, g: 'far', v: 'pose:stand', d: HLEG(193), fill: 'far', lw: 0.8 },
  { id: 'legFH_cuff', bone: 'legFH', z: -6, g: 'far', v: 'pose:stand', d: CUFF(193), fill: 'far', lw: 0.8 },
  { id: 'legFF', bone: 'legFF', z: -6, g: 'far', v: 'pose:stand', d: FLEG(262), fill: 'far', lw: 0.8 },
  { id: 'legFF_cuff', bone: 'legFF', z: -6, g: 'far', v: 'pose:stand', d: CUFF(262), fill: 'far', lw: 0.8 },
  // 앉기
  { id: 'legFF_sit', bone: 'seat', z: -6, g: 'far', v: 'pose:sit', d: FLEG(262), fill: 'far', lw: 0.8 },
  { id: 'legFF_sit_cuff', bone: 'seat', z: -6, g: 'far', v: 'pose:sit', d: CUFF(262), fill: 'far', lw: 0.8 },
  { id: 'legFH_sit', bone: 'seat', z: -6, g: 'far', v: 'pose:sit', d: 'M 214 327 L 262 327 C 273 327, 273 341, 262 341 L 214 341 Z', fill: 'far', lw: 0.8 },
  { id: 'legFH_sit_cuff', bone: 'seat', z: -6, g: 'far', v: 'pose:sit', d: pom(250, 327, 11, 9, 6, 0.3), fill: 'far', lw: 0.8 },
  // 엎드리기
  { id: 'legFF_lie', bone: 'seat', z: -6, g: 'far', v: 'pose:lie', d: 'M 250 325 L 300 325 C 312 325, 312 341, 300 341 L 250 341 Z', fill: 'far', lw: 0.8 },
  { id: 'legFF_lie_cuff', bone: 'seat', z: -6, g: 'far', v: 'pose:lie', d: pom(288, 327, 11, 9, 6, 0.3), fill: 'far', lw: 0.8 },
  { id: 'legFH_lie', bone: 'seat', z: -6, g: 'far', v: 'pose:lie', d: 'M 0 0 Z', fill: 'far', lw: 0.8, line: false },

  // ── 먼 쪽 귀 (목 옆으로 늘어짐) ─────────────────────────────────
  { id: 'earF', bone: 'earF', z: -1, d: D.earF, fill: 'earDark' },

  // ── 꼬리: 가는 자루 + 폼폼 ──────────────────────────────────────
  { id: 'tail', bone: 'tail', z: -2, g: 'tail', d: D.tailStalk, fill: 'coat' },
  { id: 'tailPom', bone: 'tailPom', z: -2, g: 'tail', d: D.tailPom, fill: 'coat' },
  { id: 'tailPom_shade', bone: 'tailPom', z: -1.9, clip: 'tailPom', only: 'B', d: 'M 118 190 C 132 200, 150 200, 164 188 L 164 210 L 118 210 Z', fill: 'coatDark', o: 0.4 },
  { id: 'tailPom_light', bone: 'tailPom', z: -1.9, clip: 'tailPom', only: 'B', d: OVAL(135, 178, 9, 6), fill: 'coatLight', o: 0.7 },
  { id: 'tailPom_curl', bone: 'tailPom', z: -1.8, d: curls([[142, 187, 5]]), fill: 'none', stroke: 'curl', lw: 0.5 },

  // ── 몸 (서기) ───────────────────────────────────────────────────
  { id: 'body', bone: 'body', z: 0, g: 'body', v: 'pose:stand', d: D.body, fill: 'coat' },
  { id: 'body_shade', bone: 'body', z: 0.52, g: 'body', clip: 'body', only: 'B', v: 'pose:stand', d: 'M 140 262 C 180 272, 230 268, 266 246 L 270 300 L 140 300 Z', fill: 'coatDark', o: 0.38 },
  { id: 'body_light', bone: 'body', z: 0, g: 'body', clip: 'body', only: 'B', v: 'pose:stand', d: cloud([[160, 234], [180, 224], [204, 222], [226, 226], [204, 232], [182, 236]], 0.2), fill: 'coatLight', o: 0.6 },
  { id: 'neck', bone: 'chest', z: -0.2, g: 'body', d: D.neck, fill: 'coat' },
  { id: 'neck_shade', bone: 'chest', z: -0.15, g: 'body', clip: 'neck', only: 'B', d: 'M 236 196 L 292 196 L 282 224 C 264 224, 248 214, 236 196 Z', fill: 'coatDark', o: 0.45 },
  // 가까운 쪽 다리 (몸과 한 덩어리 윤곽)
  { id: 'legNH', bone: 'legNH', z: 0.5, g: 'body', v: 'pose:stand', d: HLEG(166), fill: 'coat' },
  { id: 'legNH_thigh', bone: 'legNH', z: 0.5, g: 'body', v: 'pose:stand', d: THIGH(166), fill: 'coat' },
  { id: 'legNH_cuff', bone: 'legNH', z: 0.5, g: 'body', v: 'pose:stand', d: CUFF(166), fill: 'coat' },
  { id: 'legNF', bone: 'legNF', z: 0.5, g: 'body', v: 'pose:stand', d: FLEG(236), fill: 'coat' },
  { id: 'legNF_cuff', bone: 'legNF', z: 0.5, g: 'body', v: 'pose:stand', d: CUFF(236), fill: 'coat' },
  { id: 'legNH_cuff_shade', bone: 'legNH', z: 0.55, clip: 'legNH_cuff', only: 'B', v: 'pose:stand', d: 'M 150 323 C 162 328, 176 328, 188 321 L 188 334 L 150 334 Z', fill: 'coatDark', o: 0.4 },
  { id: 'legNF_cuff_shade', bone: 'legNF', z: 0.55, clip: 'legNF_cuff', only: 'B', v: 'pose:stand', d: 'M 220 323 C 232 328, 246 328, 258 321 L 258 334 L 220 334 Z', fill: 'coatDark', o: 0.4 },
  { id: 'thigh_line', bone: 'legNH', z: 0.6, v: 'pose:stand', d: 'M 152 262 C 156 250, 178 248, 184 260 C 187 268, 185 276, 180 282', fill: 'none', lw: 0.6 },
  { id: 'foreleg_line', bone: 'legNF', z: 0.6, v: 'pose:stand', d: 'M 230 280 L 231 300', fill: 'none', lw: 0.6 },
  { id: 'body_curls', bone: 'body', z: 0.7, v: 'pose:stand', d: curls([[200, 246, 6], [228, 256, 5, -1]]), fill: 'none', stroke: 'curl', lw: 0.5 },
  { id: 'body_curlsB', bone: 'body', z: 0.7, only: 'B', v: 'pose:stand', d: curls([[176, 240, 5, -1], [216, 272, 5], [246, 244, 4.5]]), fill: 'none', stroke: 'curl', lw: 0.45 },

  // ── 몸 (앉기) ───────────────────────────────────────────────────
  { id: 'body_sit', bone: 'seat', z: 0, g: 'body', v: 'pose:sit', d: D.bodySit, fill: 'coat' },
  { id: 'body_sit_shade', bone: 'seat', z: 0.52, g: 'body', clip: 'body_sit', only: 'B', v: 'pose:sit', d: 'M 170 300 C 200 290, 236 270, 266 244 L 270 345 L 170 345 Z', fill: 'coatDark', o: 0.35 },
  { id: 'legNF_sit', bone: 'seat', z: 0.5, g: 'body', v: 'pose:sit', d: FLEG(236), fill: 'coat' },
  { id: 'legNF_sit_cuff', bone: 'seat', z: 0.5, g: 'body', v: 'pose:sit', d: CUFF(236), fill: 'coat' },
  { id: 'legNH_sit_foot', bone: 'seat', z: 0.4, g: 'body', v: 'pose:sit', d: 'M 200 328 L 232 328 C 243 328, 243 342, 232 342 L 200 342 Z', fill: 'coat' },
  { id: 'legNH_sit', bone: 'seat', z: 0.5, g: 'body', v: 'pose:sit', d: D.haunchSit, fill: 'coat' },
  { id: 'haunch_sit_line', bone: 'seat', z: 0.6, v: 'pose:sit', d: 'M 188 290 C 198 278, 222 278, 232 294 C 238 304, 236 318, 230 326', fill: 'none', lw: 0.6 },
  { id: 'body_sit_curls', bone: 'seat', z: 0.7, v: 'pose:sit', d: curls([[226, 256, 6], [208, 306, 6, -1]]), fill: 'none', stroke: 'curl', lw: 0.5 },

  // ── 몸 (엎드리기) ───────────────────────────────────────────────
  { id: 'body_lie', bone: 'seat', z: 0, g: 'body', v: 'pose:lie', d: D.bodyLie, fill: 'coat' },
  { id: 'body_lie_shade', bone: 'seat', z: 0.52, g: 'body', clip: 'body_lie', only: 'B', v: 'pose:lie', d: 'M 140 322 C 180 328, 230 326, 270 314 L 270 345 L 140 345 Z', fill: 'coatDark', o: 0.35 },
  { id: 'legNH_lie', bone: 'seat', z: 0.5, g: 'body', v: 'pose:lie', d: D.haunchLie, fill: 'coat' },
  { id: 'legNH_lie_foot', bone: 'seat', z: 0.4, g: 'body', v: 'pose:lie', d: 'M 176 329 L 206 329 C 216 329, 216 342, 206 342 L 176 342 Z', fill: 'coat' },
  { id: 'legNF_lie', bone: 'seat', z: 0.5, g: 'body', v: 'pose:lie', d: 'M 236 327 L 286 327 C 298 327, 298 342, 286 342 L 236 342 Z', fill: 'coat' },
  { id: 'legNF_lie_cuff', bone: 'seat', z: 0.5, g: 'body', v: 'pose:lie', d: pom(274, 329, 11, 9, 6, 0.3), fill: 'coat' },
  { id: 'haunch_lie_line', bone: 'seat', z: 0.6, v: 'pose:lie', d: 'M 160 300 C 170 290, 192 290, 200 304 C 204 312, 203 320, 199 327', fill: 'none', lw: 0.6 },
  { id: 'body_lie_curls', bone: 'seat', z: 0.7, v: 'pose:lie', d: curls([[226, 304, 6], [178, 312, 5, -1]]), fill: 'none', stroke: 'curl', lw: 0.5 },

  // ── 머리: 정수리 폼 + 둥근 폼 머리 ──────────────────────────────
  { id: 'topknot', bone: 'topknot', z: 5, g: 'head', d: D.topknot, fill: 'coat' },
  { id: 'head', bone: 'head', z: 5.01, g: 'head', d: D.head, fill: 'coat' },
  { id: 'head_shade', bone: 'head', z: 5.1, g: 'head', clip: 'head', only: 'B', d: 'M 218 184 C 250 202, 296 200, 324 174 L 324 216 L 218 216 Z', fill: 'coatDark', o: 0.38 },
  { id: 'topknot_light', bone: 'topknot', z: 5.1, g: 'head', clip: 'topknot', only: 'B', d: cloud([[240, 126], [252, 116], [268, 114], [280, 120], [264, 122], [250, 128]], 0.2), fill: 'coatLight', o: 0.7 },
  { id: 'muzzle', bone: 'head', z: 5.2, g: 'head', d: D.muzzle, fill: 'muzzle' },
  { id: 'muzzle_shade', bone: 'head', z: 5.3, g: 'head', clip: 'muzzle', only: 'B', d: 'M 288 188 C 310 196, 334 194, 354 180 L 354 204 L 288 204 Z', fill: 'coat', o: 0.8 },
  // 볼 털이 주둥이 뿌리를 덮는 곱슬 가장자리
  { id: 'cheek_fluff', bone: 'head', z: 5.5, d: 'M 301 166 C 294 172, 294 180, 300 184 C 295 189, 297 196, 303 199', fill: 'none', lw: 0.6 },
  { id: 'head_curls', bone: 'head', z: 5.5, d: curls([[264, 148, 6], [262, 186, 5, -1]]), fill: 'none', stroke: 'curl', lw: 0.5 },
  { id: 'head_curlsB', bone: 'head', z: 5.5, only: 'B', d: curls([[292, 140, 5, -1], [246, 126, 4.5]]), fill: 'none', stroke: 'curl', lw: 0.45 },
  { id: 'topknot_curl', bone: 'topknot', z: 5.5, d: curls([[262, 128, 6, -1]]), fill: 'none', stroke: 'curl', lw: 0.5 },
  { id: 'nose', bone: 'head', z: 8, d: 'M 334 168 C 334 160, 354 160, 354 169 C 354 176, 347 180, 344 180 C 340 180, 334 176, 334 168 Z', fill: 'nose', line: false },
  { id: 'nose_shine', bone: 'head', z: 8.1, d: OVAL(341, 166, 3.6, 1.8), fill: '#ffffff', o: 0.55, line: false, only: 'B' },
  { id: 'mouth', bone: 'head', z: 8, v: 'mouth:closed', d: 'M 344 180 C 344 188, 336 192, 328 190 M 344 180 C 345 185, 348 187, 350 186', fill: 'none', lw: 0.55 },
  { id: 'mouth_open', bone: 'head', z: 5.15, g: 'head', v: 'mouth:open', d: 'M 320 190 C 328 194, 340 193, 348 187 C 349 200, 343 209, 335 209 C 327 209, 320 201, 320 190 Z', fill: 'nose', lw: 0.55 },
  { id: 'tongue', bone: 'head', z: 5.16, g: 'head', v: 'mouth:open', clip: 'mouth_open', d: OVAL(336, 207, 8, 8), fill: 'tongue', line: false },
  { id: 'mouth_open_line', bone: 'head', z: 8, v: 'mouth:open', d: 'M 344 180 C 344 184, 343 187, 340 189', fill: 'none', lw: 0.55 },

  // 눈
  { id: 'eyeN', bone: 'head', z: 9, v: 'eyes:open', d: OVAL(289, 164, 8, 10), fill: 'eye', line: false },
  { id: 'eyeN_hi', bone: 'head', z: 9.1, v: 'eyes:open', d: OVAL(291.5, 160, 3, 3.2), fill: '#ffffff', line: false },
  { id: 'eyeN_hi2', bone: 'head', z: 9.1, v: 'eyes:open', only: 'B', d: OVAL(286.5, 168.5, 1.5, 1.6), fill: '#ffffff', o: 0.7, line: false },
  { id: 'eyeF', bone: 'head', z: 9, v: 'eyes:open', d: OVAL(314, 160, 5.5, 8.5), fill: 'eye', line: false },
  { id: 'eyeF_hi', bone: 'head', z: 9.1, v: 'eyes:open', d: OVAL(315.5, 156.5, 2, 2.4), fill: '#ffffff', line: false },
  { id: 'eyeN_closed', bone: 'head', z: 9, v: 'eyes:closed', d: 'M 280 166 C 285 171, 294 171, 299 165', fill: 'none', stroke: 'eye', lw: 0.8 },
  { id: 'eyeF_closed', bone: 'head', z: 9, v: 'eyes:closed', d: 'M 309 163 C 312 167, 317 167, 319 162', fill: 'none', stroke: 'eye', lw: 0.8 },
  { id: 'eyeN_happy', bone: 'head', z: 9, v: 'eyes:happy', d: 'M 280 168 C 285 158, 294 158, 299 167', fill: 'none', stroke: 'eye', lw: 0.8 },
  { id: 'eyeF_happy', bone: 'head', z: 9, v: 'eyes:happy', d: 'M 309 164 C 312 156, 317 156, 319 163', fill: 'none', stroke: 'eye', lw: 0.8 },
  { id: 'blush', bone: 'head', z: 8.5, d: OVAL(277, 186, 11, 6.5), fill: 'blush', o: 0.5, line: false },

  // ── 가까운 귀: 길게 늘어진 곱슬 귀 ──────────────────────────────
  { id: 'earNTip', bone: 'earNTip', z: 10, g: 'earN', d: D.earNTip, fill: 'ear' },
  { id: 'earN', bone: 'earN', z: 10, g: 'earN', d: D.earN, fill: 'ear' },
  { id: 'earNTip_shade', bone: 'earNTip', z: 10.1, clip: 'earNTip', only: 'B', d: 'M 208 204 C 222 214, 242 214, 258 202 L 258 232 L 208 232 Z', fill: 'earDark', o: 0.6 },
  { id: 'earN_light', bone: 'earN', z: 10.1, clip: 'earN', only: 'B', d: OVAL(232, 166, 7, 5), fill: 'coat', o: 0.6 },
  { id: 'earN_curl', bone: 'earN', z: 10.2, d: curls([[234, 178, 5]]), fill: 'none', stroke: 'curl', lw: 0.5 },
  { id: 'earNTip_curl', bone: 'earNTip', z: 10.2, d: curls([[234, 206, 5, -1]]), fill: 'none', stroke: 'curl', lw: 0.5 },
];

// ---- animation ------------------------------------------------------------------------------
const POSES = {
  sit: { 'chest.y': -6, 'chest.x': -2, 'chest.r': -4, 'head.r': 3, 'tail.x': 26, 'tail.y': 78, 'tail.r': -38 },
  lie: { 'chest.y': 56, 'chest.x': 4, 'tail.y': 62, 'tail.x': 2, 'tail.r': -10 },
  sleep: { 'chest.y': 84, 'chest.x': 10, 'head.r': 8, 'tail.y': 64, 'tail.x': 2, 'tail.r': -30 },
};
const posed = (pose, map = {}) => {
  const out = tracks(map);
  for (const k in pose) out[k] = out[k] ? out[k].map(([t, v, e]) => [t, +(v + pose[k]).toFixed(3), e]) : hold(pose[k]);
  return out;
};

const walkLeg = { swing: 15, lift: 10, duty: 0.58 };
const anims = {
  idle: {
    dur: 2.4, loop: true,
    tracks: tracks({
      body: { sy: wave(0.012, 0, 1, 1) }, chest: { y: wave(0.8, 0.05) },
      head: { y: wave(1.4, 0.08), r: wave(1, 0.2) }, topknot: { sy: wave(0.015, 0.2, 1, 1) },
      tail: { r: wave(4, 0, 2) }, tailPom: { r: wave(3, 0.2, 2) },
      earN: { r: wave(1, 0.3) }, earNTip: { r: wave(1.6, 0.45) }, earF: { r: wave(1.4, 0.4) },
    }),
  },
  walk: {
    // 통통 튀는 경쾌한 걸음: 귀와 폼폼이 한 박자 늦게 출렁
    dur: 0.56, loop: true, stride: 54, events: [[0.0, 'step'], [0.5, 'step']],
    tracks: tracks({
      legNH: legCycle(0.0, walkLeg), legNF: legCycle(0.75, walkLeg), legFH: legCycle(0.5, walkLeg), legFF: legCycle(0.25, walkLeg),
      body: { y: wave(2.4, 0.1, 2), r: wave(1.2, 0.0, 2) },
      chest: { y: wave(1.2, 0.35, 2) },
      head: { y: wave(1.8, 0.42, 2), r: wave(1.8, 0.25, 2) },
      topknot: { sy: wave(0.04, 0.6, 2, 1), y: wave(1, 0.55, 2) },
      earN: { r: wave(4, 0.55, 2), sy: wave(0.04, 0.6, 2, 1) }, earNTip: { r: wave(6, 0.72, 2) }, earF: { r: wave(6, 0.62, 2) },
      tail: { r: wave(6, 0.3, 2) }, tailPom: { r: wave(8, 0.5, 2), s: wave(0.04, 0.55, 2, 1) },
    }),
  },
  blink: { dur: 0.16, tracks: {}, flags: { eyes: [[0, 'closed']] } },
  tail_wag: { dur: 0.34, loop: true, tracks: tracks({ tail: { r: wave(20) }, tailPom: { r: wave(12, 0.2) }, body: { r: wave(0.6, 0.5) } }) },
  happy: {
    dur: 0.5, loop: true, flags: { eyes: [[0, 'happy']], mouth: [[0, 'open']] },
    tracks: tracks({
      body: { y: wave(4, 0, 1), sy: wave(0.03, 0.25, 1, 1) }, head: { r: wave(3, 0.1), y: wave(2, 0.15) },
      tail: { r: wave(22, 0, 2) }, tailPom: { r: wave(10, 0.2, 2) }, topknot: { sy: wave(0.05, 0.3, 1, 1) },
      earN: { r: wave(5, 0.3), sy: wave(0.05, 0.35, 1, 1) }, earNTip: { r: wave(8, 0.5) }, earF: { r: wave(7, 0.4) },
    }),
  },
  sit_idle: {
    dur: 2.6, loop: true, flags: { pose: [[0, 'sit']] },
    tracks: posed(POSES.sit, { body: { sy: wave(0.01, 0, 1, 1) }, seat: { sy: wave(0.01, 0, 1, 1) }, head: { y: wave(1.2, 0.1), r: wave(1.2, 0.2) }, tail: { r: wave(4, 0, 2) }, earNTip: { r: wave(1.5, 0.4) } }),
  },
  lie_idle: {
    dur: 3, loop: true, flags: { pose: [[0, 'lie']] },
    tracks: posed(POSES.lie, { body: { sy: wave(0.014, 0, 1, 1) }, seat: { sy: wave(0.014, 0, 1, 1) }, head: { y: wave(1, 0.1), r: wave(1, 0.2) }, tail: { r: wave(3, 0, 2) }, earNTip: { r: wave(1.2, 0.4) } }),
  },
  sleep_idle: {
    dur: 3.6, loop: true, flags: { pose: [[0, 'lie']], eyes: [[0, 'closed']] },
    tracks: posed(POSES.sleep, { body: { sy: wave(0.03, 0, 1, 1) }, seat: { sy: wave(0.03, 0, 1, 1) }, head: { y: wave(1.2, 0.08) }, earNTip: { r: wave(1, 0.3) } }),
  },
};

export default {
  name: 'poodle', label: '토이 푸들', size: [400, 400], ground: 340,
  palette: P, bones, parts, anims, flags: { eyes: 'open', mouth: 'closed', pose: 'stand' },
  stages: {
    // 강아지: 머리 크게, 다리 짧게(몸을 그만큼 내려 발이 땅에 닿게), 귀·꼬리 폼 작게
    puppy: { 'root.s': 0.72, 'head.s': 1.18, 'body.sx': 0.9, 'seat.sx': 0.9, 'body.y': 16, 'legNF.sy': 0.72, 'legFF.sy': 0.72, 'legNH.sy': 0.72, 'legFH.sy': 0.72, 'earNTip.sy': 0.7, 'tailPom.s': 0.8 },
    junior: { 'root.s': 0.86, 'head.s': 1.08, 'body.sx': 0.95, 'seat.sx': 0.95, 'body.y': 7, 'legNF.sy': 0.88, 'legFF.sy': 0.88, 'legNH.sy': 0.88, 'legFH.sy': 0.88, 'earNTip.sy': 0.88 },
  },
  meta: { breed: 'toy_poodle', view: '3/4 side, facing right', scaleVsCorgi: 0.85, poses: POSES },
};
