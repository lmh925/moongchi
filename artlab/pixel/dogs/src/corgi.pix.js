// 웰시코기 — 픽셀 전용 리그 (rigs/corgi.js 설계에서 파생: 같은 400×400 좌표, 지면 y=340, 오른쪽 보는 3/4 측면).
// 차이점: 외곽선 없음(픽셀 단계에서 선택적 외곽선), 얼굴(눈·코·입·볼터치)은 픽셀 스탬프, 음영은 램프 색의 평면 도형(clip),
// 애니메이션은 포즈-투-포즈 프레임 목록(px.frames)이며 이동량은 정수 픽셀(U = 픽셀당 리그 단위).
import { PAL, OVAL, grids, stdFrames } from './_common.js';

const bones = {
  root: { p: [200, 340] },
  body: { p: [190, 290], parent: 'root' },
  chest: { p: [240, 270], parent: 'body' },
  head: { p: [262, 212], parent: 'chest' },
  earN: { p: [238, 112], parent: 'head' },
  earF: { p: [312, 108], parent: 'head' },
  tail: { p: [110, 256], parent: 'body' },
  legNF: { p: [247, 290], parent: 'body' },
  legFF: { p: [272, 290], parent: 'body' },
  legNH: { p: [134, 290], parent: 'body' },
  legFH: { p: [160, 288], parent: 'body' },
};

const LEG_F = (x, top = 284, w = 15) => `M ${x - w} ${top} C ${x - w - 1} ${top + 20}, ${x - w - 2} 322, ${x - w - 1} 331 C ${x - w} 341, ${x + w + 2} 341, ${x + w + 3} 331 C ${x + w + 3} 320, ${x + w} ${top + 20}, ${x + w} ${top} Z`;
const LEG_H = (x) => `M ${x - 24} 282 C ${x - 26} 262, ${x + 16} 258, ${x + 20} 280 C ${x + 22} 298, ${x + 17} 320, ${x + 17} 331 C ${x + 16} 341, ${x - 14} 341, ${x - 14} 331 C ${x - 14} 318, ${x - 22} 302, ${x - 24} 282 Z`;
const SOCK = (x) => `M ${x - 30} 319 L ${x + 30} 319 L ${x + 30} 350 L ${x - 30} 350 Z`;
const BODY = 'M 100 264 C 97 236, 122 217, 158 215 C 198 212, 232 212, 256 220 C 282 229, 292 252, 288 276 C 284 300, 264 309, 236 309 L 136 309 C 112 309, 102 290, 100 264 Z';
const HEAD = 'M 203 162 C 203 118, 238 96, 274 96 C 312 96, 338 118, 340 150 C 341 172, 336 190, 324 206 C 310 222, 286 230, 262 228 C 226 225, 203 200, 203 162 Z';
const MUZZLE = 'M 290 174 C 300 160, 340 158, 356 164 C 368 168, 371 182, 369 194 C 367 208, 350 217, 320 217 C 300 217, 282 204, 290 174 Z';
const EAR_N = 'M 210 136 C 196 102, 200 62, 218 38 C 242 52, 264 80, 272 108 Z';
const EAR_F = 'M 286 102 C 292 74, 310 48, 334 34 C 346 60, 346 96, 336 122 Z';

const S = 'pose:stand', SS = ['pose:stand', 'pose:sit'], SIT = 'pose:sit', LIE = 'pose:lie';
const BODY_SIT = 'M 132 318 C 120 280, 150 240, 196 226 C 232 214, 274 222, 284 250 C 292 276, 284 310, 262 334 L 160 338 C 142 338, 136 330, 132 318 Z';
const BODY_LIE = 'M 96 300 C 94 268, 122 252, 158 250 C 198 247, 240 248, 262 256 C 286 264, 294 290, 290 312 C 288 332, 270 338, 240 338 L 130 338 C 108 338, 98 322, 96 300 Z';
const parts = [
  // ── 서 있는 자세 ───────────────────────────────────────────────
  { id: 'legFH', bone: 'legFH', z: -6, v: S, d: LEG_H(160), fill: 'coatSh' },
  { id: 'legFH_sock', bone: 'legFH', z: -6, v: S, clip: 'legFH', d: SOCK(160), fill: 'whiteDk' },
  { id: 'legFF', bone: 'legFF', z: -5, vv: SS, d: LEG_F(274), fill: 'whiteDk' },

  { id: 'tail', bone: 'tail', z: -2, d: 'M 112 246 C 100 228, 78 232, 78 250 C 78 266, 98 272, 114 264 Z', fill: 'coat' },
  { id: 'tail_hi', bone: 'tail', z: -2, clip: 'tail', d: 'M 76 252 C 76 226, 100 226, 114 240 L 108 244 C 98 236, 86 238, 84 252 Z', fill: 'coatHi' },
  { id: 'tail_sh', bone: 'tail', z: -2, clip: 'tail', d: 'M 80 258 C 92 264, 104 262, 116 256 L 116 274 L 80 274 Z', fill: 'coatSh' },

  { id: 'body', bone: 'body', z: 0, v: S, d: BODY, fill: 'coat' },
  { id: 'body_hi', bone: 'body', z: 0, v: S, clip: 'body', d: 'M 96 262 C 98 228, 130 212, 206 210 L 206 221 C 150 222, 116 232, 108 262 Z', fill: 'coatHi' },
  { id: 'body_sh', bone: 'body', z: 0, v: S, clip: 'body', d: 'M 100 290 C 140 296, 200 296, 236 290 L 236 312 L 100 312 Z', fill: 'coatSh' },
  { id: 'bib', bone: 'body', z: 0, v: S, clip: 'body', d: 'M 236 212 C 258 238, 262 276, 244 312 L 300 312 L 300 212 Z', fill: 'white' },
  { id: 'belly', bone: 'body', z: 0, v: S, clip: 'body', d: 'M 150 300 C 180 296, 215 296, 252 300 L 252 315 L 150 315 Z', fill: 'whiteSh' },
  { id: 'bib_sh', bone: 'body', z: 0, v: S, clip: 'body', d: 'M 270 240 C 284 262, 280 296, 262 312 L 300 312 L 300 240 Z', fill: 'whiteSh' },
  // 머리가 몸에 드리우는 그림자
  { id: 'neck_sh', bone: 'chest', z: 0.1, v: S, clip: 'body', d: 'M 206 214 C 222 236, 250 244, 282 238 L 290 214 L 240 200 Z', fill: 'coatSh' },
  { id: 'neck_sh_w', bone: 'chest', z: 0.2, v: S, clip: 'bib', d: 'M 206 214 C 222 236, 250 246, 290 238 L 290 214 L 240 200 Z', fill: 'whiteDk' },

  { id: 'legNH_sh', bone: 'legNH', z: 0.4, v: S, clip: 'body', d: 'M 116 276 C 114 256, 162 252, 164 280 C 166 292, 162 304, 160 312 L 124 312 Z', fill: 'coatSh' },
  { id: 'legNH', bone: 'legNH', z: 0.5, v: S, d: LEG_H(134), fill: 'coat' },
  { id: 'legNH_hi', bone: 'legNH', z: 0.5, v: S, clip: 'legNH', d: 'M 106 290 C 104 258, 140 256, 150 268 C 134 266, 120 272, 118 292 Z', fill: 'coatHi' },
  { id: 'legNH_sock', bone: 'legNH', z: 0.5, v: S, clip: 'legNH', d: SOCK(134), fill: 'white' },
  { id: 'legNH_sock_sh', bone: 'legNH', z: 0.5, v: S, clip: 'legNH', d: 'M 140 316 L 160 316 L 160 345 L 140 345 Z', fill: 'whiteSh' },
  { id: 'legNF', bone: 'legNF', z: 0.5, vv: SS, d: LEG_F(247, 272), fill: 'white' },
  { id: 'legNF_sh', bone: 'legNF', z: 0.5, vv: SS, clip: 'legNF', d: 'M 254 270 L 270 270 L 270 345 L 254 345 Z', fill: 'whiteSh' },

  // ── 앉은 자세 ─────────────────────────────────────────────────
  { id: 'bodyS', bone: 'body', z: 0, v: SIT, d: BODY_SIT, fill: 'coat' },
  { id: 'bodyS_hi', bone: 'body', z: 0, v: SIT, clip: 'bodyS', d: 'M 122 300 C 122 262, 156 232, 206 220 L 208 230 C 164 242, 136 268, 134 302 Z', fill: 'coatHi' },
  { id: 'bibS', bone: 'body', z: 0, v: SIT, clip: 'bodyS', d: 'M 236 214 C 256 246, 254 296, 232 340 L 300 340 L 300 214 Z', fill: 'white' },
  { id: 'bibS_sh', bone: 'body', z: 0, v: SIT, clip: 'bodyS', d: 'M 270 240 C 284 268, 278 310, 258 340 L 300 340 L 300 240 Z', fill: 'whiteSh' },
  { id: 'neckS_sh', bone: 'chest', z: 0.1, v: SIT, clip: 'bodyS', d: 'M 200 220 C 222 240, 250 246, 282 240 L 290 214 L 240 200 Z', fill: 'coatSh' },
  { id: 'neckS_sh_w', bone: 'chest', z: 0.2, v: SIT, clip: 'bibS', d: 'M 206 214 C 222 236, 250 244, 290 236 L 290 214 L 240 200 Z', fill: 'whiteDk' },
  { id: 'haunch_sh', bone: 'body', z: 0.4, v: SIT, clip: 'bodyS', d: OVAL(170, 308, 36, 34), fill: 'coatSh' },
  { id: 'haunch', bone: 'body', z: 0.5, v: SIT, d: 'M 124 312 C 122 284, 146 270, 166 272 C 188 274, 200 294, 198 316 C 197 332, 188 338, 170 338 L 142 338 C 130 338, 124 328, 124 312 Z', fill: 'coat' },
  { id: 'haunch_hi', bone: 'body', z: 0.5, v: SIT, clip: 'haunch', d: 'M 120 312 C 118 276, 150 264, 172 268 L 172 278 C 152 276, 134 288, 132 314 Z', fill: 'coatHi' },
  { id: 'pawS', bone: 'body', z: 0.6, v: SIT, d: 'M 176 326 C 190 322, 214 324, 216 332 C 216 339, 206 339, 196 339 L 176 339 Z', fill: 'white' },

  // ── 엎드린 자세 ────────────────────────────────────────────────
  { id: 'pawLF', bone: 'root', z: -3, v: LIE, d: 'M 262 322 C 284 316, 318 320, 320 330 C 320 339, 306 339, 296 339 L 262 339 Z', fill: 'whiteDk' },
  { id: 'bodyL', bone: 'body', z: 0, v: LIE, d: BODY_LIE, fill: 'coat' },
  { id: 'bodyL_hi', bone: 'body', z: 0, v: LIE, clip: 'bodyL', d: 'M 92 300 C 92 262, 126 246, 206 244 L 206 255 C 150 256, 112 268, 104 300 Z', fill: 'coatHi' },
  { id: 'bodyL_sh', bone: 'body', z: 0, v: LIE, clip: 'bodyL', d: 'M 96 322 C 140 330, 200 330, 240 322 L 240 342 L 96 342 Z', fill: 'coatSh' },
  { id: 'bibL', bone: 'body', z: 0, v: LIE, clip: 'bodyL', d: 'M 244 246 C 262 270, 264 310, 250 342 L 300 342 L 300 246 Z', fill: 'white' },
  { id: 'hipL_sh', bone: 'body', z: 0.4, v: LIE, clip: 'bodyL', d: OVAL(140, 314, 36, 30), fill: 'coatSh' },
  { id: 'hipL', bone: 'body', z: 0.5, v: LIE, d: 'M 98 314 C 96 290, 118 280, 136 282 C 156 284, 166 300, 164 318 C 163 332, 156 338, 142 338 L 114 338 C 104 338, 98 328, 98 314 Z', fill: 'coat' },
  { id: 'hipL_hi', bone: 'body', z: 0.5, v: LIE, clip: 'hipL', d: 'M 94 314 C 92 284, 122 274, 142 278 L 142 288 C 124 286, 108 296, 106 316 Z', fill: 'coatHi' },
  { id: 'pawLH', bone: 'body', z: 0.6, v: LIE, d: 'M 146 326 C 160 322, 182 324, 184 332 C 184 339, 174 339, 166 339 L 146 339 Z', fill: 'white' },
  { id: 'pawLN', bone: 'root', z: 0.7, v: LIE, d: 'M 240 324 C 262 318, 300 322, 302 331 C 302 339, 288 339, 278 339 L 240 339 Z', fill: 'white' },

  // ── 머리 ───────────────────────────────────────────────────────
  { id: 'earF', bone: 'earF', z: 5, v: 'hd:vec', d: EAR_F, fill: 'coatSh' },
  { id: 'earF_in', bone: 'earF', z: 5, v: 'hd:vec', clip: 'earF', d: 'M 302 108 C 306 82, 316 64, 330 50 C 336 72, 336 96, 330 120 Z', fill: 'earInSh' },
  { id: 'earN', bone: 'earN', z: 5, v: 'hd:vec', d: EAR_N, fill: 'coat' },
  { id: 'earN_hi', bone: 'earN', z: 5, v: 'hd:vec', clip: 'earN', d: 'M 204 136 C 192 100, 198 60, 218 34 L 224 44 C 210 66, 206 100, 216 134 Z', fill: 'coatHi' },
  { id: 'earN_in', bone: 'earN', z: 5, v: 'hd:vec', clip: 'earN', d: 'M 224 124 C 214 100, 214 74, 224 56 C 240 68, 252 86, 260 108 Z', fill: 'earIn' },
  { id: 'earN_in_sh', bone: 'earN', z: 5, v: 'hd:vec', clip: 'earN', d: 'M 240 122 C 238 100, 236 82, 230 62 C 244 72, 254 88, 262 108 Z', fill: 'earInSh' },

  { id: 'head', bone: 'head', z: 6, v: 'hd:vec', d: HEAD, fill: 'coat' },
  { id: 'head_hi', bone: 'head', z: 6, v: 'hd:vec', clip: 'head', d: 'M 198 170 C 196 116, 236 90, 286 92 L 286 104 C 244 104, 214 126, 212 170 Z', fill: 'coatHi' },
  { id: 'head_sh', bone: 'head', z: 6, v: 'hd:vec', clip: 'head', d: 'M 204 190 C 222 214, 250 222, 276 216 L 276 236 L 204 236 Z', fill: 'coatSh' },
  { id: 'blaze', bone: 'head', z: 6, v: 'hd:vec', clip: 'head', d: 'M 296 186 C 298 156, 304 124, 312 92 L 328 96 C 322 126, 324 152, 332 172 Z', fill: 'white' },
  { id: 'jaw', bone: 'head', z: 6, v: 'hd:vec', clip: 'head', d: 'M 252 232 C 262 208, 280 192, 300 180 C 318 172, 340 172, 346 180 L 346 236 Z', fill: 'white' },
  { id: 'jaw_sh', bone: 'head', z: 6, v: 'hd:vec', clip: 'head', d: 'M 252 236 C 264 214, 290 208, 320 214 L 336 200 L 346 236 Z', fill: 'whiteSh' },
  { id: 'muzzle', bone: 'head', z: 7, v: 'hd:vec', d: MUZZLE, fill: 'white' },
  { id: 'muzzle_sh', bone: 'head', z: 7, v: 'hd:vec', clip: 'muzzle', d: 'M 286 202 C 310 210, 340 208, 366 192 L 366 224 L 286 224 Z', fill: 'whiteSh' },
];

const G = grids('corgi');
const stamps = (U, cell) => ({
  64: [
    // M2 얼굴 스탬프 (벡터 머리 위)
    { anchor: 'eyeN', when: 'hd:vec,eyes:open', at: [-1, -2], rows: ['gee', 'eee', 'eee', '.e.'] },
    { anchor: 'eyeF', when: 'hd:vec,eyes:open', at: [-1, -2], rows: ['ge', 'ee', 'ee'] },
    { anchor: 'nose', when: 'hd:vec', at: [0, -1], rows: ['ehe', 'eee', '.e.'] },
    { anchor: 'mouth', when: 'hd:vec,mouth:closed', at: [-3, 0], rows: ['V..V', '.VV.'] },
    { anchor: 'blush', when: 'hd:vec', at: [-1, 0], rows: ['bbb', '.b.'] },
    // M3 손도트 머리
    { anchor: 'headO', when: 'hd:px', at: [0, 0], rows: G.head64 },
    { anchor: 'headO', when: 'hd:px,eyes:closed', at: [13, 19], rows: ['OOO', 'OOO', 'eee', 'OOO'] },
    { anchor: 'headO', when: 'hd:px,eyes:closed', at: [23, 19], rows: ['OO', 'wO', 'ee'] },
    { anchor: 'headO', when: 'hd:px,eyes:happy', at: [13, 19], rows: ['OOO', 'OeO', 'eOe', 'OOO'] },
    { anchor: 'headO', when: 'hd:px,eyes:happy', at: [23, 19], rows: ['OO', 'ee', 'ww'] },
    { anchor: 'headO', when: 'hd:px,mouth:open', at: [23, 25], rows: ['eeeee', 'ettte', 'wttTW', '.WtT.'] },
  ],
  48: [
    { anchor: 'headO', when: 'hd:px', at: [0, 0], rows: G.head48 },
    { anchor: 'headO', when: 'hd:px,eyes:closed', at: [10, 13], rows: ['OO', 'OO', 'ee'] },
    { anchor: 'headO', when: 'hd:px,eyes:closed', at: [18, 13], rows: ['wO', 'ee'] },
  ],
  32: [{ when: 'hd:px', at: [0, 0], rows: G.full32 }],
  96: [
    { anchor: 'eyeN', when: 'eyes:open', at: [-2, -3], rows: ['.eee.', 'eggee', 'eggee', 'eeeee', 'eeeee', '.eee.'] },
    { anchor: 'eyeF', when: 'eyes:open', at: [-1, -3], rows: ['.e.', 'gee', 'eee', 'eee', '.e.'] },
    { anchor: 'nose', at: [-1, -2], rows: ['.eee.', 'ehhee', 'eeeee', '.eee.'] },
    { anchor: 'mouth', when: 'mouth:closed', at: [-5, 0], rows: ['V.....', '.V...V', '..VVV.'] },
    { anchor: 'blush', at: [-2, -1], rows: ['.bbb.', 'bbbbb', '.bbb.'] },
  ],
}[cell] || []);

export default {
  name: 'corgi', label: '웰시코기', size: [400, 400], ground: 340, palette: PAL, bones, parts,
  flags: { eyes: 'open', mouth: 'closed', pose: 'stand', hd: 'px' },
  px: {
    view: { 32: [30, -8, 384], 48: [30, -12, 384], 64: [30, -14, 384], 96: [30, -12, 384], 128: [30, -14, 384] },
    anchors: { headO: ['head', 195, 37], eyeN: ['head', 281, 164], eyeF: ['head', 335, 160], nose: ['head', 355, 172], mouth: ['head', 348, 192], blush: ['head', 268, 188] },
    stamps,
    patches: (U, cell) => (cell === 64 ? [{ when: 'm1:on', at: [6, 38], rows: G.body64m1 }] : []),
    frames: (U) => ({
      hero: { fps: 1, frames: [{}] },
      hero_m1: { fps: 1, frames: [{ flags: { m1: 'on' } }] },
      ...stdFrames(U, {
        swing: 20, tailWag: 26, tailIdle: 10,
        crouch: { ch: { 'body.r': -6, 'body.y': U, 'chest.r': 6, 'legNF.r': 6, 'legFF.r': 6, 'legNF.y': -U, 'legFF.y': -U, 'legNH.y': -2 * U, 'legFH.y': -2 * U, 'legNH.r': 6, 'legFH.r': 6 } },
        sit: { ch: { 'tail.x': 3 * U, 'tail.y': 7 * U, 'head.x': -U }, flags: { pose: 'sit' } },
        lie: { ch: { 'tail.y': 6 * U, 'head.y': 19 * U, 'head.x': 2 * U }, flags: { pose: 'lie' } },
        lieUp: { ch: { 'head.y': -5 * U } },
        breath: { 'body.sy': 1.068, 'body.y': -3.3 },
      }),
    }),
  },
};
