// 말티즈 — 3/4 측면, 오른쪽을 보는 리그. 400×400 캔버스, 지면 y=340. (코기의 약 0.8배 크기)
// 구조 포인트: 바닥까지 흘러내리는 비단결 흰 털(치마처럼 다리를 가림, 발끝만 보임), 긴 털과 하나가 된 늘어진 귀,
// 둥근 머리 + 짧은 주둥이, 까만 눈 두 개 + 까만 코 = "세 점", 리본 달린 정수리 묶음털, 등 위로 말려 올라간 깃털 꼬리.
import { legCycle, tracks, wave, hold } from '../lib/anim-helpers.js';

const P = {
  coat: '#FFFCF6', ivory: '#F3E6D4', ivoryDeep: '#E2CDB6', cool: '#D6CFE2', coolSoft: '#E9E4EE', hair: '#CDB6A0',
  nose: '#3A2420', eye: '#33201B', blush: '#F4A99A', tongue: '#EE8585', shadow: '#5b3a2c',
  bow: '#E8907A', bowDark: '#C96C5C', bowLight: '#F6B5A0', pad: '#E9B7A6', light: '#FFFFFF',
};

// ---- path helpers --------------------------------------------------------------------------
const f = (n) => +n.toFixed(1);
const OVAL = (cx, cy, rx, ry) => `M ${cx - rx} ${cy} C ${cx - rx} ${cy - ry * 1.33}, ${cx + rx} ${cy - ry * 1.33}, ${cx + rx} ${cy} C ${cx + rx} ${cy + ry * 1.33}, ${cx - rx} ${cy + ry * 1.33}, ${cx - rx} ${cy} Z`;
/** Smooth closed (or open) Catmull-Rom curve through points. */
function sm(pts, closed = true, t = 1) {
  const n = pts.length, P_ = (i) => (closed ? pts[((i % n) + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M ${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = P_(i - 1), p1 = P_(i), p2 = P_(i + 1), p3 = P_(i + 2);
    d += ` C ${f(p1[0] + ((p2[0] - p0[0]) / 6) * t)} ${f(p1[1] + ((p2[1] - p0[1]) / 6) * t)}, ${f(p2[0] - ((p3[0] - p1[0]) / 6) * t)} ${f(p2[1] - ((p3[1] - p1[1]) / 6) * t)}, ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + (closed ? ' Z' : '');
}
/** Hanging hair-lock hem: from the current point leftwards/rightwards through xs at height y; each lock sags by `sag`. */
const hem = (xs, y, sag = 11) => xs.slice(1).map((x, i) => `Q ${f((x + xs[i]) / 2)} ${y + sag + (i % 2 ? 2 : 0)} ${x} ${y}`).join(' ');

const HY = 323; // 치맛단(털 끝)의 뾰족한 골 높이. 실제 아래 끝은 약 HY+6
const LEG = (x) => `M ${x - 9} 296 L ${x - 9} 331 C ${x - 9} 342, ${x + 13} 342, ${x + 13} 333 C ${x + 13} 327, ${x + 9} 324, ${x + 9} 296 Z`;

const bones = {
  root: { p: [208, 340] },
  seat: { p: [208, 340], parent: 'root' }, // 앉기/엎드리기 전용 파츠가 붙는 본 (성장 단계의 body 오프셋 영향을 받지 않음)
  body: { p: [208, 300], parent: 'root' },
  chest: { p: [262, 264], parent: 'body' },
  head: { p: [262, 238], parent: 'chest' },
  earN: { p: [232, 180], parent: 'head' },
  earNTip: { p: [232, 232], parent: 'earN' },
  earF: { p: [310, 208], parent: 'head' },
  topknot: { p: [255, 150], parent: 'head' },
  tail: { p: [144, 258], parent: 'body' },
  coatR: { p: [152, 274], parent: 'body' },
  coatM: { p: [214, 276], parent: 'body' },
  coatF: { p: [268, 274], parent: 'body' },
  legNF: { p: [266, 300], parent: 'body' },
  legFF: { p: [281, 299], parent: 'body' },
  legNH: { p: [153, 300], parent: 'body' },
  legFH: { p: [170, 299], parent: 'body' },
};

const D = {
  body: 'M 140 268 C 138 246, 156 233, 182 231 C 210 228, 244 229, 262 236 C 280 243, 288 262, 288 290 L 288 316 L 134 316 C 130 300, 134 286, 140 268 Z',
  coatR: `M 140 266 L 194 268 L 191 ${HY} ${hem([191, 168, 144, 120], HY)} C 119 304, 128 286, 140 266 Z`,
  coatM: `M 178 270 L 254 270 L 253 ${HY} ${hem([253, 231, 207, 184], HY)} L 178 ${HY - 2} Z`,
  coatF: `M 242 270 L 284 262 C 289 284, 300 304, 299 ${HY} ${hem([299, 273, 247], HY)} L 242 ${HY - 2} Z`,
  tail: sm([[136, 266], [120, 244], [120, 216], [138, 198], [164, 194], [188, 204], [200, 224], [199, 244], [189, 252], [181, 241], [171, 250], [162, 239], [154, 250], [151, 266]]),
  head: OVAL(262, 200, 58, 54),
  muzzle: sm([[304, 214], [318, 208], [334, 209], [345, 217], [346, 230], [339, 242], [326, 247], [312, 246], [302, 238], [299, 226]]),
  earN: sm([[222, 178], [240, 174], [252, 192], [256, 220], [254, 246], [214, 246], [207, 220], [211, 194]]),
  earNTip: `M 208 222 L 256 222 C 258 240, 257 252, 254 264 ${hem([254, 241, 227, 213], 264, 10)} C 206 252, 205 236, 208 222 Z`,
  earF: sm([[288, 196], [304, 202], [309, 226], [306, 240], [298, 250], [290, 244], [284, 232]]),
  topknot: sm([[249, 150], [240, 141], [233, 129], [243, 125], [250, 131], [256, 118], [263, 131], [270, 125], [279, 130], [271, 141], [261, 150]]),
  // 앉은 몸: 종 모양 털 무더기
  bodySit: `M 262 236 C 280 243, 289 262, 289 290 C 290 306, 294 314, 292 ${HY + 3} ${hem([292, 270, 248, 226, 204, 182, 160], HY + 3, 10)} C 150 300, 166 262, 206 246 C 222 235, 246 231, 262 236 Z`,
  // 엎드린 몸: 낮은 식빵 무더기, 털이 바닥에 퍼짐
  bodyLie: `M 150 290 C 160 270, 196 262, 232 264 C 262 266, 286 280, 292 302 C 296 314, 298 322, 296 ${HY + 6} ${hem([296, 272, 248, 224, 200, 176, 152, 128], HY + 6, 9)} C 126 316, 138 304, 150 290 Z`,
};

const parts = [
  { id: 'shadow', bone: 'root', z: -20, d: OVAL(210, 340, 92, 8), fill: 'shadow', o: 0.16, line: false },

  // ── 발 (털 치마 밑으로 발끝만 보임) ─────────────────────────────
  { id: 'legFH', bone: 'legFH', z: -6, v: 'pose:stand', d: LEG(170), fill: 'ivory' },
  { id: 'legFF', bone: 'legFF', z: -6, v: 'pose:stand', d: LEG(281), fill: 'ivory' },
  { id: 'legNH', bone: 'legNH', z: -4, v: 'pose:stand', d: LEG(153), fill: 'coat' },
  { id: 'legNF', bone: 'legNF', z: -4, v: 'pose:stand', d: LEG(266), fill: 'coat' },
  // 앉기: 앞발은 그대로, 뒷발은 앞발 뒤로 모여서 살짝 보임
  { id: 'legFF_sit', bone: 'seat', z: -6, v: 'pose:sit', d: LEG(281), fill: 'ivory' },
  { id: 'legFH_sit', bone: 'seat', z: -6, v: 'pose:sit', d: LEG(236), fill: 'ivory' },
  { id: 'legNH_sit', bone: 'seat', z: -4, v: 'pose:sit', d: LEG(218), fill: 'coat' },
  { id: 'legNF_sit', bone: 'seat', z: -4, v: 'pose:sit', d: LEG(266), fill: 'coat' },
  // 엎드리기: 앞발을 앞으로 쭉, 뒷발은 엉덩이 옆으로 살짝
  { id: 'legFF_lie', bone: 'seat', z: -6, v: 'pose:lie', d: 'M 284 330 C 296 318, 326 319, 332 328 C 336 337, 326 341, 314 341 C 302 341, 292 340, 284 338 Z', fill: 'ivory' },
  { id: 'legNF_lie', bone: 'seat', z: 0.05, g: 'body', v: 'pose:lie', d: 'M 262 334 C 268 322, 304 319, 316 325 C 326 330, 324 341, 312 342 C 296 343, 276 342, 262 340 Z', fill: 'coat' },
  { id: 'legNH_lie', bone: 'seat', z: -4, v: 'pose:lie', d: 'M 150 326 C 136 322, 116 326, 116 334 C 116 342, 128 342, 150 342 Z', fill: 'coat', line: false, o: 0 },
  { id: 'legFH_lie', bone: 'seat', z: -6, v: 'pose:lie', d: 'M 120 332 C 126 328, 138 329, 139 335 C 139 341, 130 341, 120 341 Z', fill: 'ivory', line: false, o: 0 },

  // ── 먼 쪽 귀 (턱 아래로 흘러내린 털로 보임) ─────────────────────
  { id: 'earF', bone: 'earF', z: 3, d: D.earF, fill: 'ivory' },

  // ── 몸: 서 있을 때 = 몸통 + 흔들리는 치맛단 3장 ──────────────────
  { id: 'body', bone: 'body', z: 0, g: 'body', v: 'pose:stand', d: D.body, fill: 'coat' },
  { id: 'coatR', bone: 'coatR', z: 0.1, g: 'body', v: 'pose:stand', d: D.coatR, fill: 'coat' },
  { id: 'coatF', bone: 'coatF', z: 0.1, g: 'body', v: 'pose:stand', d: D.coatF, fill: 'coat' },
  { id: 'coatM', bone: 'coatM', z: 0.1, g: 'body', v: 'pose:stand', d: D.coatM, fill: 'coat' },
  // B: 치맛단 아래쪽 차가운 그림자 + 따뜻한 반사
  { id: 'coatR_shade', bone: 'coatR', z: 0.2, clip: 'coatR', only: 'B', v: 'pose:stand', d: 'M 110 302 C 140 308, 170 309, 200 309 L 200 345 L 110 345 Z', fill: 'coolSoft' },
  { id: 'coatM_shade', bone: 'coatM', z: 0.2, clip: 'coatM', only: 'B', v: 'pose:stand', d: 'M 170 309 L 260 309 L 260 345 L 170 345 Z', fill: 'coolSoft' },
  { id: 'coatF_shade', bone: 'coatF', z: 0.2, clip: 'coatF', only: 'B', v: 'pose:stand', d: 'M 236 309 C 256 309, 280 308, 304 302 L 304 345 L 236 345 Z', fill: 'coolSoft' },
  { id: 'body_shade', bone: 'body', z: 0.02, g: 'body', clip: 'body', only: 'B', v: 'pose:stand', d: 'M 224 228 C 236 250, 262 262, 292 256 L 292 268 C 262 272, 236 266, 220 246 Z', fill: 'coolSoft' },
  // 털결 선 (A에도 몇 가닥 — 비단결 직모 느낌)
  { id: 'lockR1', bone: 'coatR', z: 0.3, v: 'pose:stand', d: 'M 160 262 C 154 284, 150 304, 148 320', fill: 'none', stroke: 'hair', lw: 0.5 },
  { id: 'lockM1', bone: 'coatM', z: 0.3, v: 'pose:stand', d: 'M 214 252 C 210 280, 208 302, 207 320', fill: 'none', stroke: 'hair', lw: 0.5 },
  { id: 'lockF1', bone: 'coatF', z: 0.3, v: 'pose:stand', d: 'M 262 270 C 266 290, 270 306, 270 320', fill: 'none', stroke: 'hair', lw: 0.5 },
  { id: 'lockR2', bone: 'coatR', z: 0.3, only: 'B', v: 'pose:stand', d: 'M 178 270 C 174 290, 171 306, 170 320 M 142 276 C 134 294, 128 308, 126 320', fill: 'none', stroke: 'hair', lw: 0.4 },
  { id: 'lockM2', bone: 'coatM', z: 0.3, only: 'B', v: 'pose:stand', d: 'M 236 262 C 234 286, 232 304, 231 320 M 192 262 C 188 286, 185 304, 184 320', fill: 'none', stroke: 'hair', lw: 0.4 },

  // 앉은 몸 / 엎드린 몸
  { id: 'body_sit', bone: 'seat', z: 0, g: 'body', v: 'pose:sit', d: D.bodySit, fill: 'coat' },
  { id: 'body_sit_shade', bone: 'seat', z: 0.2, clip: 'body_sit', only: 'B', v: 'pose:sit', d: 'M 170 306 C 210 318, 260 316, 300 302 L 300 345 L 170 345 Z M 224 228 C 236 250, 262 262, 292 256 L 292 270 C 262 274, 236 266, 220 246 Z', fill: 'coolSoft' },
  { id: 'body_sit_locks', bone: 'seat', z: 0.3, v: 'pose:sit', d: 'M 214 262 C 206 284, 204 304, 204 322 M 246 268 C 246 290, 248 306, 248 322 M 198 262 C 188 282, 184 300, 183 318', fill: 'none', stroke: 'hair', lw: 0.5 },
  { id: 'body_lie', bone: 'seat', z: 0, g: 'body', v: 'pose:lie', d: D.bodyLie, fill: 'coat' },
  { id: 'body_lie_shade', bone: 'seat', z: 0.2, clip: 'body_lie', only: 'B', v: 'pose:lie', d: 'M 120 318 C 180 328, 250 326, 300 314 L 300 345 L 120 345 Z', fill: 'cool', o: 0.5 },
  { id: 'body_lie_locks', bone: 'seat', z: 0.3, v: 'pose:lie', d: 'M 190 276 C 182 296, 178 312, 176 327 M 226 274 C 224 296, 224 312, 224 327 M 160 290 C 154 304, 152 316, 152 327', fill: 'none', stroke: 'hair', lw: 0.5 },

  // ── 꼬리: 등 위로 말려 올라가 늘어진 깃털 ───────────────────────
  { id: 'tail', bone: 'tail', z: 1, g: 'tail', d: D.tail, fill: 'coat' },
  { id: 'tail_shade', bone: 'tail', z: 1.1, clip: 'tail', only: 'B', d: 'M 116 246 C 136 252, 146 232, 166 230 C 180 230, 192 236, 204 236 L 204 270 L 116 270 Z', fill: 'cool', o: 0.5 },
  { id: 'tail_lock', bone: 'tail', z: 1.2, d: 'M 138 250 C 132 230, 142 214, 160 211 M 172 212 C 182 218, 186 228, 184 238', fill: 'none', stroke: 'hair', lw: 0.5 },

  // ── 머리 ────────────────────────────────────────────────────────
  { id: 'head', bone: 'head', z: 5, g: 'head', d: D.head, fill: 'coat' },
  { id: 'head_shade', bone: 'head', z: 5.1, g: 'head', clip: 'head', only: 'B', d: 'M 204 222 C 236 250, 290 254, 322 226 L 322 260 L 204 260 Z', fill: 'cool', o: 0.45 },
  { id: 'head_warm', bone: 'head', z: 5.1, g: 'head', clip: 'head', only: 'B', d: 'M 0 0 Z', fill: 'ivory', o: 0.5 },
  // 가르마 앞머리 선
  { id: 'fringe', bone: 'head', z: 5.5, d: 'M 262 154 C 276 158, 288 166, 294 177 M 254 155 C 246 160, 242 168, 242 176', fill: 'none', stroke: 'hair', lw: 0.5 },
  // 주둥이: 짧지만 분명히 머리 밖으로, 수염털이 아래로 늘어짐
  { id: 'muzzle', bone: 'head', z: 5.3, g: 'head', d: D.muzzle, fill: 'coat' },
  { id: 'muzzle_crease', bone: 'head', z: 7, d: 'M 300 232 C 302 240, 308 245, 315 246', fill: 'none', stroke: 'hair', lw: 0.5 },
  { id: 'muzzle_shade', bone: 'head', z: 7.1, clip: 'muzzle', only: 'B', d: 'M 296 236 C 312 244, 332 242, 350 228 L 350 260 L 296 260 Z', fill: 'cool', o: 0.5 },
  { id: 'nose', bone: 'head', z: 8, d: 'M 327 213 C 327 205, 346 204, 347 213 C 347 220, 340 223, 337 223 C 333 223, 327 220, 327 213 Z', fill: 'nose', line: false },
  { id: 'nose_shine', bone: 'head', z: 8.1, d: OVAL(334, 210, 3.4, 1.8), fill: '#ffffff', o: 0.6, line: false, only: 'B' },
  { id: 'mouth', bone: 'head', z: 8, v: 'mouth:closed', d: 'M 337 223 C 337 230, 331 234, 324 232 M 337 223 C 338 228, 341 230, 344 229', fill: 'none', lw: 0.55 },
  { id: 'mouth_open', bone: 'head', z: 7.5, v: 'mouth:open', d: 'M 313 231 C 320 235, 332 234, 339 229 C 340 241, 334 249, 327 249 C 319 249, 313 242, 313 231 Z', fill: 'nose', lw: 0.55 },
  { id: 'tongue', bone: 'head', z: 7.6, v: 'mouth:open', clip: 'mouth_open', d: OVAL(328, 247, 8, 8), fill: 'tongue', line: false },
  { id: 'mouth_open_line', bone: 'head', z: 8, v: 'mouth:open', d: 'M 337 223 C 337 226, 335 228, 331 230', fill: 'none', lw: 0.55 },

  // 눈 — 까맣고 둥글게, 코와 가깝게 모아 "세 점"
  { id: 'eyeN', bone: 'head', z: 9, v: 'eyes:open', d: OVAL(286, 203, 8, 10), fill: 'eye', line: false },
  { id: 'eyeN_hi', bone: 'head', z: 9.1, v: 'eyes:open', d: OVAL(288.5, 199, 3, 3.2), fill: '#ffffff', line: false },
  { id: 'eyeN_hi2', bone: 'head', z: 9.1, v: 'eyes:open', only: 'B', d: OVAL(283.5, 207.5, 1.5, 1.6), fill: '#ffffff', o: 0.7, line: false },
  { id: 'eyeF', bone: 'head', z: 9, v: 'eyes:open', d: OVAL(317, 200, 5.5, 8.5), fill: 'eye', line: false },
  { id: 'eyeF_hi', bone: 'head', z: 9.1, v: 'eyes:open', d: OVAL(318.5, 196.5, 2, 2.4), fill: '#ffffff', line: false },
  { id: 'eyeN_closed', bone: 'head', z: 9, v: 'eyes:closed', d: 'M 277 205 C 282 210, 291 210, 296 204', fill: 'none', stroke: 'eye', lw: 0.8 },
  { id: 'eyeF_closed', bone: 'head', z: 9, v: 'eyes:closed', d: 'M 312 203 C 315 207, 320 207, 322 202', fill: 'none', stroke: 'eye', lw: 0.8 },
  { id: 'eyeN_happy', bone: 'head', z: 9, v: 'eyes:happy', d: 'M 277 207 C 282 197, 291 197, 296 206', fill: 'none', stroke: 'eye', lw: 0.8 },
  { id: 'eyeF_happy', bone: 'head', z: 9, v: 'eyes:happy', d: 'M 312 204 C 315 196, 320 196, 322 203', fill: 'none', stroke: 'eye', lw: 0.8 },
  { id: 'blush', bone: 'head', z: 8.5, d: OVAL(272, 226, 11, 6.5), fill: 'blush', o: 0.5, line: false },

  // ── 가까운 귀: 긴 머리카락 커튼 (위 + 아래 끝, 끝이 늦게 따라옴) ──
  { id: 'earNTip', bone: 'earNTip', z: 5.05, g: 'head', d: D.earNTip, fill: 'coat' },
  { id: 'earN', bone: 'earN', z: 5.06, g: 'head', d: D.earN, fill: 'coat' },
  { id: 'earNTip_shade', bone: 'earNTip', z: 5.2, g: 'head', clip: 'earNTip', only: 'B', d: 'M 200 254 C 220 262, 240 262, 262 254 L 262 300 L 200 300 Z', fill: 'cool', o: 0.5 },
  { id: 'earN_shade', bone: 'earN', z: 5.2, g: 'head', clip: 'earN', only: 'B', d: 'M 0 0 Z', fill: 'ivory', o: 0.7 },
  { id: 'earN_edge', bone: 'earN', z: 5.4, d: 'M 236 176 C 250 184, 256 204, 256 224', fill: 'none', lw: 0.7 },
  { id: 'earNTip_edge', bone: 'earNTip', z: 5.4, d: 'M 256 222 C 258 240, 257 252, 254 264', fill: 'none', lw: 0.7 },
  { id: 'earN_lock', bone: 'earN', z: 5.4, d: 'M 232 186 C 228 204, 228 226, 232 246', fill: 'none', stroke: 'hair', lw: 0.5 },
  { id: 'earNTip_lock', bone: 'earNTip', z: 5.4, d: 'M 232 246 C 233 252, 233 258, 233 262', fill: 'none', stroke: 'hair', lw: 0.5 },

  // ── 정수리 묶음털 + 리본 ───────────────────────────────────────
  { id: 'topknot', bone: 'topknot', z: 11, g: 'top', d: D.topknot, fill: 'coat' },
  { id: 'topknot_lock', bone: 'topknot', z: 11.1, d: 'M 256 146 C 256 138, 256 132, 256 128', fill: 'none', stroke: 'hair', lw: 0.5 },
  { id: 'bowL', bone: 'topknot', z: 12, g: 'bow', d: 'M 254 149 C 244 140, 234 142, 234 152 C 234 161, 246 160, 254 153 Z', fill: 'bow', lw: 0.7 },
  { id: 'bowR', bone: 'topknot', z: 12, g: 'bow', d: 'M 256 149 C 262 138, 274 138, 276 146 C 277 155, 266 158, 256 153 Z', fill: 'bow', lw: 0.7 },
  { id: 'bowK', bone: 'topknot', z: 12.1, g: 'bowk', d: OVAL(255, 151, 4.5, 4.5), fill: 'bowDark', lw: 0.7 },
  { id: 'bow_hi', bone: 'topknot', z: 12.2, only: 'B', d: OVAL(267, 144, 4, 2), fill: 'bowLight', o: 0.8, line: false },
];

// ---- animation ------------------------------------------------------------------------------
// 앉기/엎드리기 자세의 본 오프셋 (공용 애니메이션 라이브러리에서 그대로 쓸 수 있게 meta.poses 로도 내보냄)
const POSES = {
  sit: { 'chest.y': -4, 'chest.x': -4, 'head.r': -3, 'tail.x': 26, 'tail.y': 26, 'tail.r': -10 },
  lie: { 'chest.y': 34, 'chest.x': 4, 'tail.x': 12, 'tail.y': 34, 'tail.r': -6 },
  sleep: { 'chest.y': 62, 'chest.x': 8, 'head.r': 7, 'tail.x': 12, 'tail.y': 36, 'tail.r': -4 },
};
const posed = (pose, map = {}) => {
  const out = tracks(map);
  for (const k in pose) out[k] = out[k] ? out[k].map(([t, v, e]) => [t, +(v + pose[k]).toFixed(3), e]) : hold(pose[k]);
  return out;
};

const walkLeg = { swing: 15, lift: 4, duty: 0.62 };
const anims = {
  idle: {
    dur: 2.6, loop: true,
    tracks: tracks({
      body: { sy: wave(0.012, 0, 1, 1) }, chest: { y: wave(0.8, 0.05) },
      head: { y: wave(1.2, 0.08), r: wave(0.9, 0.2) }, tail: { r: wave(3, 0, 2), sy: wave(0.02, 0.2, 1, 1) },
      earN: { r: wave(0.8, 0.3) }, earNTip: { r: wave(1.6, 0.45) }, earF: { r: wave(1.2, 0.4) }, topknot: { r: wave(2, 0.3) },
      coatR: { r: wave(0.7, 0.2) }, coatM: { sy: wave(0.008, 0.3, 1, 1) }, coatF: { r: wave(0.7, 0.4) },
    }),
  },
  walk: {
    dur: 0.52, loop: true, stride: 34, events: [[0.0, 'step'], [0.5, 'step']],
    tracks: tracks({
      legNH: legCycle(0.0, walkLeg), legNF: legCycle(0.75, walkLeg), legFH: legCycle(0.5, walkLeg), legFF: legCycle(0.25, walkLeg),
      body: { y: wave(1.4, 0.1, 2), r: wave(0.8, 0.0, 2) },
      chest: { y: wave(0.8, 0.35, 2) },
      head: { y: wave(1.4, 0.42, 2), r: wave(1.4, 0.25, 2) },
      // 털이 걸음보다 한 박자 늦게 찰랑
      coatR: { r: wave(3.2, 0.3, 2), sy: wave(0.02, 0.45, 2, 1) }, coatM: { r: wave(2.2, 0.42, 2), sy: wave(0.025, 0.55, 2, 1) }, coatF: { r: wave(3.2, 0.55, 2), sy: wave(0.02, 0.7, 2, 1) },
      earN: { r: wave(2.5, 0.5, 2) }, earNTip: { r: wave(5, 0.68, 2) }, earF: { r: wave(4, 0.6, 2) },
      topknot: { r: wave(5, 0.6, 2) }, tail: { r: wave(5, 0.3, 2), sy: wave(0.03, 0.5, 2, 1) },
    }),
  },
  blink: { dur: 0.16, tracks: {}, flags: { eyes: [[0, 'closed']] } },
  tail_wag: {
    dur: 0.4, loop: true,
    tracks: tracks({ tail: { r: wave(13), sx: wave(0.06, 0.25, 2, 1) }, body: { r: wave(0.5, 0.5) }, coatR: { r: wave(2.4, 0.2) }, coatM: { r: wave(1, 0.35) } }),
  },
  happy: {
    dur: 0.5, loop: true, flags: { eyes: [[0, 'happy']], mouth: [[0, 'open']] },
    tracks: tracks({
      body: { y: wave(3, 0, 1), sy: wave(0.03, 0.25, 1, 1) }, head: { r: wave(3, 0.1), y: wave(2, 0.15) },
      tail: { r: wave(14, 0, 2) }, earN: { r: wave(3, 0.3) }, earNTip: { r: wave(7, 0.5) }, earF: { r: wave(5, 0.4) }, topknot: { r: wave(7, 0.4) },
      coatR: { r: wave(3, 0.3), sy: wave(0.03, 0.4, 1, 1) }, coatM: { sy: wave(0.035, 0.45, 1, 1) }, coatF: { r: wave(3, 0.5), sy: wave(0.03, 0.5, 1, 1) },
    }),
  },
  sit_idle: {
    dur: 2.8, loop: true, flags: { pose: [[0, 'sit']] },
    tracks: posed(POSES.sit, { body: { sy: wave(0.012, 0, 1, 1) }, seat: { sy: wave(0.012, 0, 1, 1) }, head: { y: wave(1, 0.1), r: wave(1.2, 0.2) }, tail: { r: wave(3, 0, 2) }, earNTip: { r: wave(1.5, 0.4) }, topknot: { r: wave(2, 0.3) } }),
  },
  lie_idle: {
    dur: 3, loop: true, flags: { pose: [[0, 'lie']] },
    tracks: posed(POSES.lie, { body: { sy: wave(0.014, 0, 1, 1) }, seat: { sy: wave(0.014, 0, 1, 1) }, head: { y: wave(1, 0.1), r: wave(1, 0.2) }, tail: { r: wave(2, 0, 2) }, earNTip: { r: wave(1.2, 0.4) } }),
  },
  sleep_idle: {
    dur: 3.6, loop: true, flags: { pose: [[0, 'lie']], eyes: [[0, 'closed']] },
    tracks: posed(POSES.sleep, { body: { sy: wave(0.03, 0, 1, 1) }, seat: { sy: wave(0.03, 0, 1, 1) }, head: { y: wave(1.2, 0.08) }, earNTip: { r: wave(1, 0.3) }, tail: { sy: wave(0.02, 0.2, 1, 1) } }),
  },
};

export default {
  name: 'maltese', label: '말티즈', size: [400, 400], ground: 340,
  palette: P, bones, parts, anims, flags: { eyes: 'open', mouth: 'closed', pose: 'stand' },
  stages: {
    // 강아지: 머리 크게, 털 짧게(치맛단이 올라가 다리가 더 보임), 꼬리·귀 털 짧게
    puppy: { 'root.s': 0.72, 'head.s': 1.16, 'body.sx': 0.88, 'seat.sx': 0.88, 'coatR.sy': 0.72, 'coatM.sy': 0.72, 'coatF.sy': 0.72, 'earNTip.sy': 0.55, 'earF.sy': 0.7, 'tail.s': 0.8, 'topknot.s': 0.75 },
    junior: { 'root.s': 0.86, 'head.s': 1.07, 'body.sx': 0.95, 'seat.sx': 0.95, 'coatR.sy': 0.88, 'coatM.sy': 0.88, 'coatF.sy': 0.88, 'earNTip.sy': 0.8, 'tail.s': 0.9 },
  },
  meta: { breed: 'maltese', view: '3/4 side, facing right', scaleVsCorgi: 0.8, poses: POSES },
};
