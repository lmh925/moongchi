// 치와와 — 3/4 측면, 오른쪽을 보는 리그. 400×400 캔버스, 지면 y=340. (코기의 약 0.65배 — 방에서 가장 작은 아이)
// 구조 포인트: 아주 작은 몸, 사과처럼 둥글게 솟은 이마(애플 돔), 스톱이 뚜렷한 짧고 뾰족한 주둥이,
// 두개골 옆에서 45°로 뻗은 거대한 박쥐 귀(코기 귀보다 훨씬 크고 밑동이 넓음), 크고 동그란 눈, 가는 다리, 위로 휘어진 가는 낫 꼬리.
import { legCycle, tracks, wave, hold } from '../lib/anim-helpers.js';

const P = {
  coat: '#EDC18C', coatDark: '#D6A06C', coatLight: '#F8DCB0', cream: '#FFF4E2', creamShade: '#EFDDC4',
  earIn: '#DDA084', earInDark: '#C98670', nose: '#43291F', eye: '#3A241C', blush: '#F2A090', tongue: '#EE8585', shadow: '#5b3a2c',
};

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

const bones = {
  root: { p: [206, 340] },
  seat: { p: [206, 340], parent: 'root' }, // 앉기/엎드리기 전용 파츠가 붙는 본 (성장 단계의 body 오프셋 영향을 받지 않음)
  body: { p: [206, 300], parent: 'root' },
  chest: { p: [246, 284], parent: 'body' },
  head: { p: [256, 258], parent: 'chest' },
  earN: { p: [238, 196], parent: 'head' },
  earF: { p: [292, 192], parent: 'head' },
  tail: { p: [162, 280], parent: 'body' },
  tailTip: { p: [138, 250], parent: 'tail' },
  legNF: { p: [244, 300], parent: 'body' },
  legFF: { p: [258, 299], parent: 'body' },
  legNH: { p: [174, 296], parent: 'body' },
  legFH: { p: [190, 295], parent: 'body' },
};

// 가는 다리. 앞다리는 곧은 막대, 뒷다리는 작은 허벅지 + 가는 정강이.
const FLEG = (x) => `M ${x - 5.5} 292 L ${x - 5} 331 C ${x - 5} 341, ${x + 11} 341, ${x + 10} 333 C ${x + 9} 328, ${x + 5.5} 326, ${x + 5.5} 292 Z`;
const HLEG = (x) => `M ${x - 13} 288 C ${x - 14} 272, ${x + 12} 272, ${x + 12} 290 C ${x + 12} 302, ${x + 5} 308, ${x + 4} 316 C ${x + 4} 324, ${x + 6} 328, ${x + 9} 333 C ${x + 10} 341, ${x - 6} 341, ${x - 6} 332 L ${x - 6} 318 C ${x - 7} 306, ${x - 13} 300, ${x - 13} 288 Z`;
const SOCK = (x) => `M ${x - 20} 328 C ${x - 8} 324, ${x + 8} 324, ${x + 20} 328 L ${x + 20} 348 L ${x - 20} 348 Z`;

const D = {
  body: 'M 158 286 C 156 270, 170 262, 190 262 C 212 261, 234 262, 250 266 C 267 272, 273 292, 265 305 C 257 317, 240 317, 224 310 C 208 303, 192 298, 178 300 C 165 302, 159 296, 158 286 Z',
  head: sm([[220, 224], [224, 198], [242, 181], [266, 176], [290, 182], [305, 200], [307, 222], [299, 244], [281, 258], [257, 260], [235, 250]]),
  muzzle: sm([[290, 230], [304, 221], [321, 222], [333, 230], [333, 240], [323, 248], [306, 252], [293, 246]]),
  earN: 'M 222 210 C 206 192, 194 170, 190 150 C 189 143, 194 139, 200 141 C 224 148, 248 164, 264 184 Z',
  earNIn: 'M 229 200 C 216 186, 206 170, 202 155 C 220 162, 238 174, 250 188 Z',
  earF: 'M 276 186 C 290 164, 310 148, 330 140 C 336 138, 340 142, 339 148 C 336 170, 326 190, 308 208 Z',
  earFIn: 'M 290 188 C 300 172, 314 160, 328 152 C 326 168, 318 182, 306 196 Z',
  tail: sm([[158, 284], [143, 273], [134, 253], [137, 233], [148, 220], [157, 216], [159, 221], [151, 231], [146, 247], [150, 262], [165, 274]]),
  bodySit: sm([[230, 264], [250, 264], [264, 280], [263, 300], [254, 318], [240, 337], [208, 341], [188, 328], [190, 302], [206, 278]]),
  bodyLie: sm([[150, 324], [158, 306], [182, 297], [214, 295], [242, 298], [260, 310], [263, 328], [250, 340], [172, 341], [153, 337]]),
};

const parts = [
  { id: 'shadow', bone: 'root', z: -20, d: OVAL(212, 340, 62, 6.5), fill: 'shadow', o: 0.16, line: false },

  // ── 먼 쪽 다리 ──────────────────────────────────────────────────
  { id: 'legFH', bone: 'legFH', z: -6, g: 'far', v: 'pose:stand', d: HLEG(190), fill: 'coatDark' },
  { id: 'legFF', bone: 'legFF', z: -6, g: 'far', v: 'pose:stand', d: FLEG(258), fill: 'coatDark' },
  { id: 'legFF_sit', bone: 'seat', z: -6, g: 'far', v: 'pose:sit', d: FLEG(258), fill: 'coatDark' },
  { id: 'legFH_sit', bone: 'seat', z: -6, g: 'far', v: 'pose:sit', d: 'M 222 331 L 256 331 C 265 331, 265 341, 256 341 L 222 341 Z', fill: 'coatDark' },
  { id: 'legFF_lie', bone: 'seat', z: -6, g: 'far', v: 'pose:lie', d: 'M 252 330 L 292 330 C 301 330, 301 341, 292 341 L 252 341 Z', fill: 'coatDark' },
  { id: 'legFH_lie', bone: 'seat', z: -6, g: 'far', v: 'pose:lie', d: 'M 0 0 Z', fill: 'coatDark', line: false },

  // ── 꼬리: 가늘고 위로 휜 낫 모양 ────────────────────────────────
  { id: 'tail', bone: 'tail', z: -2, d: D.tail, fill: 'coat' },
  { id: 'tail_light', bone: 'tail', z: -1.9, clip: 'tail', only: 'B', d: 'M 128 250 C 130 232, 140 220, 154 212 L 148 224 C 140 232, 137 242, 137 256 Z', fill: 'coatLight', o: 0.8 },

  // ── 몸 (서기): 작고 가는 몸, 뒤쪽 배가 살짝 올라감 ───────────────
  { id: 'body', bone: 'body', z: 0, g: 'body', v: 'pose:stand', d: D.body, fill: 'coat' },
  { id: 'bib', bone: 'body', z: 0, g: 'body', clip: 'body', v: 'pose:stand', d: 'M 250 262 C 259 280, 258 300, 247 318 L 280 318 L 280 262 Z', fill: 'cream' },
  { id: 'belly', bone: 'body', z: 0, g: 'body', clip: 'body', v: 'pose:stand', d: 'M 176 298 C 198 293, 222 297, 243 306 L 243 320 L 176 320 Z', fill: 'cream' },
  { id: 'body_shade', bone: 'body', z: 0.52, g: 'body', clip: 'body', only: 'B', v: 'pose:stand', d: 'M 146 290 C 180 300, 230 302, 270 286 L 270 318 L 146 318 Z', fill: 'coatDark', o: 0.32 },
  { id: 'body_light', bone: 'body', z: 0, g: 'body', clip: 'body', only: 'B', v: 'pose:stand', d: 'M 162 272 C 180 264, 208 263, 228 266 C 208 268, 182 270, 166 278 Z', fill: 'coatLight', o: 0.75 },
  { id: 'legNH', bone: 'legNH', z: 0.5, g: 'body', v: 'pose:stand', d: HLEG(174), fill: 'coat' },
  { id: 'legNH_sock', bone: 'legNH', z: 0.5, g: 'body', clip: 'legNH', v: 'pose:stand', d: SOCK(174), fill: 'cream' },
  { id: 'legNF', bone: 'legNF', z: 0.5, g: 'body', v: 'pose:stand', d: FLEG(244), fill: 'coat' },
  { id: 'legNF_sock', bone: 'legNF', z: 0.5, g: 'body', clip: 'legNF', v: 'pose:stand', d: SOCK(246), fill: 'cream' },
  { id: 'thigh_line', bone: 'legNH', z: 0.6, v: 'pose:stand', d: 'M 162 282 C 164 272, 182 270, 186 282 C 188 290, 185 298, 180 304', fill: 'none', lw: 0.6 },
  { id: 'foreleg_line', bone: 'legNF', z: 0.6, v: 'pose:stand', d: 'M 238.5 302 L 239 314', fill: 'none', lw: 0.6 },

  // ── 몸 (앉기) ───────────────────────────────────────────────────
  { id: 'body_sit', bone: 'seat', z: 0, g: 'body', v: 'pose:sit', d: D.bodySit, fill: 'coat' },
  { id: 'bib_sit', bone: 'seat', z: 0, g: 'body', clip: 'body_sit', v: 'pose:sit', d: 'M 240 262 C 250 282, 248 310, 232 345 L 280 345 L 280 262 Z', fill: 'cream' },
  { id: 'body_sit_shade', bone: 'seat', z: 0, g: 'body', clip: 'body_sit', only: 'B', v: 'pose:sit', d: 'M 180 318 C 210 316, 244 300, 268 280 L 270 345 L 180 345 Z', fill: 'coatDark', o: 0.28 },
  { id: 'legNH_sit_foot', bone: 'seat', z: 0.4, g: 'body', v: 'pose:sit', d: 'M 206 331 L 236 331 C 245 331, 245 342, 236 342 L 206 342 Z', fill: 'cream' },
  { id: 'legNH_sit', bone: 'seat', z: 0.5, g: 'body', v: 'pose:sit', d: OVAL(212, 319, 21, 19), fill: 'coat' },
  { id: 'legNF_sit', bone: 'seat', z: 0.5, g: 'body', v: 'pose:sit', d: FLEG(244), fill: 'coat' },
  { id: 'legNF_sit_sock', bone: 'seat', z: 0.5, g: 'body', clip: 'legNF_sit', v: 'pose:sit', d: SOCK(246), fill: 'cream' },
  { id: 'haunch_sit_line', bone: 'seat', z: 0.6, v: 'pose:sit', d: 'M 196 306 C 204 296, 224 298, 231 310 C 235 318, 234 326, 230 331', fill: 'none', lw: 0.6 },
  { id: 'foreleg_sit_line', bone: 'seat', z: 0.6, v: 'pose:sit', d: 'M 238.5 296 L 239 316', fill: 'none', lw: 0.6 },

  // ── 몸 (엎드리기) ───────────────────────────────────────────────
  { id: 'body_lie', bone: 'seat', z: 0, g: 'body', v: 'pose:lie', d: D.bodyLie, fill: 'coat' },
  { id: 'body_lie_shade', bone: 'seat', z: 0, g: 'body', clip: 'body_lie', only: 'B', v: 'pose:lie', d: 'M 146 326 C 180 332, 230 330, 268 318 L 268 345 L 146 345 Z', fill: 'coatDark', o: 0.3 },
  { id: 'legNH_lie_foot', bone: 'seat', z: 0.4, g: 'body', v: 'pose:lie', d: 'M 176 331 L 204 331 C 212 331, 212 342, 204 342 L 176 342 Z', fill: 'cream' },
  { id: 'legNH_lie', bone: 'seat', z: 0.5, g: 'body', v: 'pose:lie', d: OVAL(178, 322, 22, 17), fill: 'coat' },
  { id: 'legNF_lie', bone: 'seat', z: 0.5, g: 'body', v: 'pose:lie', d: 'M 238 331 L 282 331 C 291 331, 291 342, 282 342 L 238 342 Z', fill: 'cream' },
  { id: 'haunch_lie_line', bone: 'seat', z: 0.6, v: 'pose:lie', d: 'M 162 312 C 170 304, 190 304, 197 314 C 200 320, 200 326, 197 331', fill: 'none', lw: 0.6 },

  // ── 귀: 거대한 박쥐 귀 ──────────────────────────────────────────
  { id: 'earF', bone: 'earF', z: 4, g: 'earF', d: D.earF, fill: 'coatDark' },
  { id: 'earF_in', bone: 'earF', z: 4, g: 'earF', clip: 'earF', d: D.earFIn, fill: 'earInDark' },
  { id: 'earN', bone: 'earN', z: 4.5, g: 'earN', d: D.earN, fill: 'coat' },
  { id: 'earN_in', bone: 'earN', z: 4.5, g: 'earN', clip: 'earN', d: D.earNIn, fill: 'earIn' },
  { id: 'earN_in_shade', bone: 'earN', z: 4.5, g: 'earN', clip: 'earN', only: 'B', d: 'M 229 200 C 219 189, 210 174, 205 160 C 216 172, 230 182, 244 190 Z', fill: 'earInDark', o: 0.7 },
  { id: 'earN_light', bone: 'earN', z: 4.5, g: 'earN', clip: 'earN', only: 'B', d: 'M 196 144 C 218 150, 242 164, 258 180 L 252 182 C 238 168, 218 156, 198 150 Z', fill: 'coatLight', o: 0.8 },

  // ── 머리: 애플 돔 ───────────────────────────────────────────────
  { id: 'head', bone: 'head', z: 5, g: 'head', d: D.head, fill: 'coat' },
  { id: 'cheek', bone: 'head', z: 5, g: 'head', clip: 'head', d: 'M 262 266 C 266 246, 280 234, 300 228 L 320 228 L 320 266 Z', fill: 'cream' },
  { id: 'head_shade', bone: 'head', z: 5, g: 'head', clip: 'head', only: 'B', d: 'M 216 232 C 240 256, 282 258, 310 234 L 310 268 L 216 268 Z', fill: 'coatDark', o: 0.3 },
  { id: 'head_light', bone: 'head', z: 5, g: 'head', clip: 'head', only: 'B', d: 'M 232 204 C 240 188, 258 180, 276 181 C 258 186, 246 196, 238 212 Z', fill: 'coatLight', o: 0.8 },
  { id: 'muzzle', bone: 'head', z: 5.2, g: 'head', d: D.muzzle, fill: 'cream' },
  { id: 'muzzle_shade', bone: 'head', z: 5.3, g: 'head', clip: 'muzzle', only: 'B', d: 'M 286 242 C 302 250, 320 248, 336 236 L 336 258 L 286 258 Z', fill: 'creamShade', o: 0.8 },
  { id: 'nose', bone: 'head', z: 8, d: 'M 322 227 C 322 220, 338 220, 338 228 C 338 234, 332 237, 330 237 C 327 237, 322 233, 322 227 Z', fill: 'nose', line: false },
  { id: 'nose_shine', bone: 'head', z: 8.1, d: OVAL(328, 225, 3, 1.5), fill: '#ffffff', o: 0.55, line: false, only: 'B' },
  { id: 'mouth', bone: 'head', z: 8, v: 'mouth:closed', d: 'M 330 237 C 330 244, 323 247, 316 245 M 330 237 C 331 241, 333 243, 335 242', fill: 'none', lw: 0.55 },
  { id: 'mouth_open', bone: 'head', z: 5.15, g: 'head', v: 'mouth:open', d: 'M 308 245 C 315 248, 326 247, 333 242 C 334 253, 329 261, 322 261 C 314 261, 308 254, 308 245 Z', fill: 'nose', lw: 0.55 },
  { id: 'tongue', bone: 'head', z: 5.16, g: 'head', v: 'mouth:open', clip: 'mouth_open', d: OVAL(323, 260, 7, 7), fill: 'tongue', line: false },
  { id: 'mouth_open_line', bone: 'head', z: 8, v: 'mouth:open', d: 'M 330 237 C 330 240, 329 243, 327 245', fill: 'none', lw: 0.55 },

  // 눈 — 이 아이만 조금 더 크고 또렷하게
  { id: 'eyeN', bone: 'head', z: 9, v: 'eyes:open', d: OVAL(276, 220, 10, 12), fill: 'eye', line: false },
  { id: 'eyeN_hi', bone: 'head', z: 9.1, v: 'eyes:open', d: OVAL(279, 215.5, 3.4, 3.6), fill: '#ffffff', line: false },
  { id: 'eyeN_hi2', bone: 'head', z: 9.1, v: 'eyes:open', only: 'B', d: OVAL(273, 225.5, 1.7, 1.8), fill: '#ffffff', o: 0.7, line: false },
  { id: 'eyeF', bone: 'head', z: 9, v: 'eyes:open', d: OVAL(301, 216, 6.5, 10), fill: 'eye', line: false },
  { id: 'eyeF_hi', bone: 'head', z: 9.1, v: 'eyes:open', d: OVAL(302.6, 212, 2.3, 2.7), fill: '#ffffff', line: false },
  { id: 'eyeN_closed', bone: 'head', z: 9, v: 'eyes:closed', d: 'M 266 222 C 271 228, 282 228, 287 221', fill: 'none', stroke: 'eye', lw: 0.8 },
  { id: 'eyeF_closed', bone: 'head', z: 9, v: 'eyes:closed', d: 'M 295 219 C 298 224, 304 224, 307 218', fill: 'none', stroke: 'eye', lw: 0.8 },
  { id: 'eyeN_happy', bone: 'head', z: 9, v: 'eyes:happy', d: 'M 266 225 C 271 213, 282 213, 287 224', fill: 'none', stroke: 'eye', lw: 0.8 },
  { id: 'eyeF_happy', bone: 'head', z: 9, v: 'eyes:happy', d: 'M 295 221 C 298 212, 304 212, 307 220', fill: 'none', stroke: 'eye', lw: 0.8 },
  { id: 'brow', bone: 'head', z: 9, d: OVAL(272, 201, 4.5, 3), fill: 'coatLight', line: false },
  { id: 'blush', bone: 'head', z: 8.5, d: OVAL(262, 242, 10, 6), fill: 'blush', o: 0.55, line: false },
];

// ---- animation ------------------------------------------------------------------------------
const POSES = {
  sit: { 'chest.y': -3, 'chest.x': -2, 'head.r': -2, 'tail.x': 40, 'tail.y': 50, 'tail.r': -42 },
  lie: { 'chest.y': 38, 'chest.x': 4, 'tail.y': 46, 'tail.x': 2, 'tail.r': -30 },
  sleep: { 'chest.y': 66, 'chest.x': 8, 'head.r': 6, 'earN.r': -14, 'earF.r': 16, 'tail.y': 48, 'tail.x': 4, 'tail.r': -62 },
};
const posed = (pose, map = {}) => {
  const out = tracks(map);
  for (const k in pose) out[k] = out[k] ? out[k].map(([t, v, e]) => [t, +(v + pose[k]).toFixed(3), e]) : hold(pose[k]);
  return out;
};
const tremble = (amp, ph = 0) => wave(amp, ph, 13); // 치와와 특유의 잔떨림

const walkLeg = { swing: 19, lift: 5, duty: 0.6 };
const anims = {
  idle: {
    dur: 2.2, loop: true,
    tracks: tracks({
      body: { sy: wave(0.014, 0, 1, 1), x: tremble(0.5) }, chest: { y: wave(0.6, 0.05) },
      head: { y: wave(1.2, 0.08), r: wave(1, 0.2), x: tremble(0.35, 0.3) },
      tail: { r: wave(4, 0, 2) }, tailTip: { r: wave(4, 0.2, 2) },
      earN: { r: tremble(0.9, 0.1) }, earF: { r: tremble(0.9, 0.6) },
    }),
  },
  walk: {
    // 종종걸음: 짧은 보폭을 빠르게
    dur: 0.36, loop: true, stride: 30, events: [[0.0, 'step'], [0.5, 'step']],
    tracks: tracks({
      legNH: legCycle(0.0, walkLeg), legNF: legCycle(0.75, walkLeg), legFH: legCycle(0.5, walkLeg), legFF: legCycle(0.25, walkLeg),
      body: { y: wave(1.2, 0.1, 2), r: wave(1.2, 0.0, 2) },
      chest: { y: wave(0.7, 0.35, 2) },
      head: { y: wave(1.2, 0.42, 2), r: wave(1.6, 0.25, 2) },
      earN: { r: wave(3.5, 0.55, 2) }, earF: { r: wave(3.5, 0.05, 2) },
      tail: { r: wave(7, 0.3, 2) }, tailTip: { r: wave(8, 0.5, 2) },
    }),
  },
  blink: { dur: 0.16, tracks: {}, flags: { eyes: [[0, 'closed']] } },
  tail_wag: { dur: 0.28, loop: true, tracks: tracks({ tail: { r: wave(16) }, tailTip: { r: wave(16, 0.2) }, body: { r: wave(0.8, 0.5) } }) },
  happy: {
    dur: 0.42, loop: true, flags: { eyes: [[0, 'happy']], mouth: [[0, 'open']] },
    tracks: tracks({
      body: { y: wave(3, 0, 1), sy: wave(0.03, 0.25, 1, 1) }, head: { r: wave(3, 0.1), y: wave(2, 0.15) },
      tail: { r: wave(18, 0, 2) }, tailTip: { r: wave(14, 0.2, 2) }, earN: { r: wave(5, 0.3) }, earF: { r: wave(5, 0.8) },
    }),
  },
  sit_idle: {
    dur: 2.4, loop: true, flags: { pose: [[0, 'sit']] },
    tracks: posed(POSES.sit, { body: { sy: wave(0.012, 0, 1, 1), x: tremble(0.4) }, seat: { sy: wave(0.012, 0, 1, 1) }, head: { y: wave(1, 0.1), r: wave(1.2, 0.2) }, tail: { r: wave(4, 0, 2) }, earN: { r: tremble(0.8) }, earF: { r: tremble(0.8, 0.5) } }),
  },
  lie_idle: {
    dur: 3, loop: true, flags: { pose: [[0, 'lie']] },
    tracks: posed(POSES.lie, { body: { sy: wave(0.014, 0, 1, 1) }, seat: { sy: wave(0.014, 0, 1, 1) }, head: { y: wave(1, 0.1), r: wave(1, 0.2) }, tail: { r: wave(3, 0, 2) } }),
  },
  sleep_idle: {
    dur: 3.4, loop: true, flags: { pose: [[0, 'lie']], eyes: [[0, 'closed']] },
    tracks: posed(POSES.sleep, { body: { sy: wave(0.035, 0, 1, 1) }, seat: { sy: wave(0.035, 0, 1, 1) }, head: { y: wave(1.2, 0.08) }, earN: { r: wave(1.5, 0.2) }, earF: { r: wave(1.5, 0.3) } }),
  },
};

export default {
  name: 'chihuahua', label: '치와와', size: [400, 400], ground: 340,
  palette: P, bones, parts, anims, flags: { eyes: 'open', mouth: 'closed', pose: 'stand' },
  stages: {
    // 강아지: 머리와 눈이 더 크고, 귀는 아직 덜 자라 작고, 다리는 짧게
    puppy: { 'root.s': 0.74, 'head.s': 1.16, 'body.sx': 0.9, 'seat.sx': 0.9, 'earN.s': 0.72, 'earF.s': 0.72, 'body.y': 7, 'legNF.sy': 0.8, 'legFF.sy': 0.8, 'legNH.sy': 0.82, 'legFH.sy': 0.82, 'tail.s': 0.85 },
    junior: { 'root.s': 0.87, 'head.s': 1.07, 'body.sx': 0.95, 'seat.sx': 0.95, 'earN.s': 0.88, 'earF.s': 0.88, 'body.y': 3, 'legNF.sy': 0.91, 'legFF.sy': 0.91, 'legNH.sy': 0.92, 'legFH.sy': 0.92 },
  },
  meta: { breed: 'chihuahua', view: '3/4 side, facing right', scaleVsCorgi: 0.65, poses: POSES },
};
