// 시바견 — 3/4 측면, 오른쪽을 보는 리그. 좌표는 400×400 캔버스의 기본 자세(rest) 기준.
// 견종 표식: 짧고 네모진 몸 + 보통 길이의 다리(2마디), 작고 두꺼운 앞으로 기운 세모 귀, 볼록한 볼,
//            짧고 넓은 주둥이, 등 위에 말아 올린 꼬리, 우라지로(볼·주둥이·가슴·배·다리 안쪽·눈썹 점의 크림색).
import { standardAnims, blob, curve, oval, shiftPath } from './_anims.js';

const P = {
  coat: '#DB8540', coatDark: '#B9652F', coatLight: '#EFAA66', sesame: '#8E5330',
  cream: '#FDEDD6', creamShade: '#EAD2BE',
  earIn: '#BF7B66', earInDark: '#A26152', nose: '#43291F', eye: '#3A241C', blush: '#F29C8C',
  tongue: '#EE8585', mouthIn: '#8A4038', shadow: '#5b3a2c',
  shade: '#A9522F', shadeW: '#D9B8AE', light: '#FFCF94',
};

const bones = {
  root: { p: [200, 340] },
  shadow: { p: [196, 340], parent: 'root' },
  body: { p: [140, 250], parent: 'root' },
  chest: { p: [250, 250], parent: 'body' },
  head: { p: [268, 198], parent: 'chest' },
  muzzle: { p: [326, 172], parent: 'head' },
  earN: { p: [247, 116], parent: 'head' },
  earF: { p: [326, 108], parent: 'head' },
  tail: { p: [148, 222], parent: 'body' },
  legNF: { p: [251, 268], parent: 'body' }, legNF_lo: { p: [251, 312], parent: 'legNF' },
  legFF: { p: [271, 265], parent: 'body' }, legFF_lo: { p: [271, 309], parent: 'legFF' },
  legNH: { p: [136, 252], parent: 'body' }, legNH_lo: { p: [131, 308], parent: 'legNH' },
  legFH: { p: [158, 249], parent: 'body' }, legFH_lo: { p: [153, 305], parent: 'legFH' },
};

// ── 다리 (윗마디 / 아랫마디) ──
const F_UP = [[236, 258], [237, 288], [239, 312], [245, 319], [258, 319], [264, 312], [265, 288], [267, 258]];
const F_LO = [[239, 306], [240, 324], [236, 332], [239, 339, 0.5], [252, 340, 0.4], [269, 340, 0.5], [278, 335], [276, 326], [265, 321], [264, 306], [252, 302]];
const H_UP = [[110, 252], [116, 228], [140, 216], [164, 226], [171, 252], [162, 280], [148, 300], [144, 312], [136, 318], [122, 316], [118, 300], [121, 278]];
const H_LO = [[119, 304], [120, 324], [116, 332], [119, 339, 0.5], [132, 340, 0.4], [148, 340, 0.5], [157, 335], [155, 326], [144, 321], [143, 304], [131, 300]];
const PAW_F = 'M 226 330 C 244 324, 262 331, 290 324 L 290 348 L 226 348 Z';
const PAW_H = 'M 106 330 C 124 324, 142 331, 168 324 L 168 348 L 106 348 Z';
const SIT_H = [[102, 318], [110, 292], [134, 279], [160, 288], [172, 312], [190, 322], [201, 333], [195, 340, 0.5], [166, 340, 0.4], [122, 340, 0.5], [104, 334]];
const LIE_H = [[102, 322], [112, 300], [136, 290], [162, 297], [175, 317], [193, 325], [203, 335], [197, 340, 0.5], [168, 340, 0.4], [122, 340, 0.5], [104, 335]];
const LIE_F = [[250, 323], [282, 317], [312, 320], [327, 329], [323, 339, 0.5], [298, 340, 0.4], [258, 340, 0.5], [246, 333]];

// ── 머리: 목 피벗 기준 HS 배 ──
const HS = 1.12, HX = 268, HY = 198;
const hx = (x) => +(HX + (x - HX) * HS).toFixed(1), hy = (y) => +(HY + (y - HY) * HS).toFixed(1);
const h = (pts) => pts.map(([x, y, k]) => [hx(x), hy(y), k]);
const hb = (pts) => blob(h(pts)), hc = (pts) => curve(h(pts)), ho = (cx, cy, rx, ry, rot) => oval(hx(cx), hy(cy), rx * HS, ry * HS, rot);
const SKULL = [[219, 168], [224, 138], [240, 114], [266, 101], [296, 100], [320, 111], [335, 131], [340, 154], [335, 178], [318, 194], [292, 201], [262, 201], [236, 194], [222, 182]];
const MUZZLE = [[312, 164], [326, 153], [343, 153], [355, 160], [360, 172], [354, 185], [339, 191], [321, 191], [309, 180]];
const EAR_N = [[229, 132], [229, 104], [238, 82, 0.6], [248, 79, 0.6], [260, 94], [272, 114], [254, 128]];
const EAR_F = [[300, 110], [307, 88], [318, 72, 0.6], [328, 71, 0.6], [336, 88], [340, 120], [318, 114]];

const BODY = [[110, 238], [118, 216], [148, 205], [196, 206], [236, 203], [262, 212], [274, 238], [270, 266], [250, 284], [214, 283], [178, 276], [146, 280], [122, 272], [108, 256]];
const CHEST = [[230, 216], [238, 188], [260, 172], [284, 180], [291, 206], [296, 222, 0.4], [288, 232], [292, 250, 0.4], [282, 262], [272, 278], [254, 284], [236, 276], [230, 250]];
const TD = { dx: 22, dy: 10 };
const TAIL = [[110, 220], [97, 204], [97, 181], [110, 163], [133, 156], [155, 164], [166, 184], [161, 204], [146, 216], [126, 222]];

const parts = [
  { id: 'shadow', bone: 'shadow', z: -20, d: oval(196, 340, 96, 9), fill: 'shadow', o: 0.16, line: false },

  // ── 먼 쪽 다리 (안쪽 면이 보여서 크림색) ──
  { id: 'legFH', bone: 'legFH', z: -6.1, g: 'far', v: 'pose:stand', d: blob(H_UP, { dx: 22, dy: -3 }), fill: 'coatDark' },
  { id: 'legFH_lo', bone: 'legFH_lo', z: -6, g: 'far', v: 'pose:stand', d: blob(H_LO, { dx: 22, dy: -3 }), fill: 'creamShade' },
  { id: 'legFF', bone: 'legFF', z: -5.1, g: 'far', v: 'pose:stand|sit', d: blob(F_UP, { dx: 20, dy: -3 }), fill: 'creamShade' },
  { id: 'legFF_lo', bone: 'legFF_lo', z: -5, g: 'far', v: 'pose:stand|sit', d: blob(F_LO, { dx: 20, dy: -3 }), fill: 'creamShade' },
  { id: 'legFH_sit', bone: 'legFH', z: -6, g: 'far', v: 'pose:sit', d: oval(203, 334, 13, 6.5), fill: 'creamShade' },
  { id: 'legFF_lie', bone: 'legFF', z: -5, g: 'far', v: 'pose:lie', d: blob(LIE_F, { dx: 16, dy: -3 }), fill: 'creamShade' },

  // ── 몸통 ──
  { id: 'body', bone: 'body', z: 0, g: 'body', d: blob(BODY), fill: 'coat' },
  { id: 'belly', bone: 'body', z: 0.1, g: 'body', clip: 'body', d: 'M 120 292 C 150 262, 210 276, 280 252 L 280 300 L 120 300 Z', fill: 'cream' },
  { id: 'sesame', bone: 'body', z: 0.1, g: 'body', clip: 'body', d: 'M 100 200 C 150 224, 200 222, 250 198 L 250 190 L 100 190 Z', fill: 'sesame', o: 0.4 },

  // ── 가까운 다리 ──
  { id: 'legNH', bone: 'legNH', z: 0.3, g: 'body', v: 'pose:stand', d: blob(H_UP), fill: 'coat' },
  { id: 'legNH_crease', bone: 'legNH', z: 0.34, g: 'body', v: 'pose:stand', d: curve([[152, 220], [168, 236], [168, 258], [156, 284]]), fill: 'none', lw: 0.6 },
  { id: 'legNH_lo', bone: 'legNH_lo', z: 0.31, g: 'body', v: 'pose:stand', d: blob(H_LO), fill: 'coat' },
  { id: 'legNH_paw', bone: 'legNH_lo', z: 0.32, g: 'body', v: 'pose:stand', clip: 'legNH_lo', d: PAW_H, fill: 'cream' },
  { id: 'legNF', bone: 'legNF', z: 0.8, g: 'body', v: 'pose:stand|sit', d: blob(F_UP), fill: 'coat' },
  { id: 'legNF_lo', bone: 'legNF_lo', z: 0.81, g: 'body', v: 'pose:stand|sit', d: blob(F_LO), fill: 'coat' },
  { id: 'legNF_paw', bone: 'legNF_lo', z: 0.82, g: 'body', v: 'pose:stand|sit', clip: 'legNF_lo', d: PAW_F, fill: 'cream' },
  { id: 'legNH_sit', bone: 'legNH', z: 0.3, g: 'body', v: 'pose:sit', d: blob(SIT_H), fill: 'coat' },
  { id: 'legNH_sit_paw', bone: 'legNH', z: 0.31, g: 'body', v: 'pose:sit', clip: 'legNH_sit', d: 'M 180 300 L 215 300 L 215 348 L 176 348 C 184 336, 186 320, 180 300 Z', fill: 'cream' },
  { id: 'legNH_sit_crease', bone: 'legNH', z: 0.32, g: 'body', v: 'pose:sit', d: curve([[142, 281], [163, 291], [171, 312], [162, 330]]), fill: 'none', lw: 0.6 },
  { id: 'legNH_lie', bone: 'legNH', z: 0.3, g: 'body', v: 'pose:lie', d: blob(LIE_H), fill: 'coat' },
  { id: 'legNH_lie_paw', bone: 'legNH', z: 0.31, g: 'body', v: 'pose:lie', clip: 'legNH_lie', d: 'M 180 300 L 215 300 L 215 348 L 176 348 C 184 336, 186 322, 180 300 Z', fill: 'cream' },
  { id: 'legNH_lie_crease', bone: 'legNH', z: 0.32, g: 'body', v: 'pose:lie', d: curve([[144, 292], [164, 299], [174, 317], [166, 332]]), fill: 'none', lw: 0.6 },

  // ── 가슴/목 ──
  { id: 'chest', bone: 'chest', z: 0.5, g: 'body', d: blob(CHEST), fill: 'coat' },
  { id: 'bib', bone: 'chest', z: 0.6, g: 'body', clip: 'chest', d: blob([[272, 168], [300, 176], [302, 250], [284, 290], [250, 292], [248, 272], [262, 250], [266, 216]]), fill: 'cream' },
  { id: 'shoulder', bone: 'legNF', z: 0.83, g: 'body', v: 'pose:stand|sit', d: curve([[240, 250], [234, 262], [237, 278]]), fill: 'none', lw: 0.6 },
  { id: 'legNF_lie', bone: 'legNF', z: 0.75, g: 'body', v: 'pose:lie', d: blob(LIE_F), fill: 'cream' },

  // ── 말린 꼬리 (등 위에 얹힘) ──
  { id: 'tail', bone: 'tail', z: 1, g: 'tail', d: blob(TAIL, TD), fill: 'coat' },
  { id: 'tail_cream', bone: 'tail', z: 1.1, g: 'tail', clip: 'tail', d: blob([[92, 226], [90, 180], [108, 154], [138, 148], [128, 164], [112, 178], [108, 200], [116, 226]], TD), fill: 'cream' },
  { id: 'tail_curl', bone: 'tail', z: 1.2, g: 'tail', d: curve([[152, 208], [155, 190], [145, 175], [128, 174], [119, 186], [123, 198], [135, 198]], TD), fill: 'none', lw: 0.6 },

  // ── 머리 ──
  { id: 'earF', bone: 'earF', z: 3, g: 'head', d: hb(EAR_F), fill: 'coat' },
  { id: 'earF_in', bone: 'earF', z: 3.1, g: 'head', clip: 'earF', d: hb([[310, 116], [314, 96], [321, 82], [327, 80], [331, 92], [333, 120]]), fill: 'earIn' },
  { id: 'skull', bone: 'head', z: 4, g: 'head', d: hb(SKULL), fill: 'coat' },
  { id: 'cheek', bone: 'head', z: 4, g: 'head', d: hb([[232, 176], [215, 184, 0.5], [222, 193], [236, 198], [246, 188]]), fill: 'cream' },
  { id: 'urajiro', bone: 'head', z: 4.1, g: 'head', clip: 'skull', d: hb([[210, 172], [236, 160], [262, 166], [286, 172], [304, 166], [316, 154], [330, 158], [348, 150], [348, 212], [210, 212]]), fill: 'cream' },
  { id: 'browN', bone: 'head', z: 4.2, g: 'head', d: ho(281, 131, 6.5, 4, -14), fill: 'cream', line: false },
  { id: 'browF', bone: 'head', z: 4.2, g: 'head', d: ho(323, 128, 4.2, 3.2, 12), fill: 'cream', line: false },
  { id: 'earN', bone: 'earN', z: 4.5, g: 'head', d: hb(EAR_N), fill: 'coat' },
  { id: 'earN_in', bone: 'earN', z: 4.6, g: 'head', clip: 'earN', d: hb([[240, 126], [237, 106], [242, 92], [248, 90], [255, 102], [262, 118], [252, 124]]), fill: 'earIn' },
  { id: 'muzzle', bone: 'muzzle', z: 5, g: 'head', d: hb(MUZZLE), fill: 'cream' },
  { id: 'bridge', bone: 'muzzle', z: 5.1, g: 'head', clip: 'muzzle', d: hb([[300, 150], [326, 146], [342, 150], [338, 158], [322, 160], [308, 168]]), fill: 'coat' },

  // 입
  { id: 'mouth_open', bone: 'muzzle', z: 4.9, g: 'head', v: 'mouth:open', d: hb([[318, 184], [336, 188], [352, 182], [352, 195], [344, 205], [332, 206], [322, 197]]), fill: 'mouthIn', lw: 0.7 },
  { id: 'tongue', bone: 'muzzle', z: 4.95, g: 'head', v: 'mouth:open', clip: 'mouth_open', d: ho(340, 202, 10, 8), fill: 'tongue', line: false },
  { id: 'mouth', bone: 'muzzle', z: 8, v: 'mouth:closed', d: hc([[352, 170], [351, 179], [343, 184], [331, 183], [321, 176]]), fill: 'none', lw: 0.6 },
  { id: 'mouth_lip', bone: 'muzzle', z: 8, v: 'mouth:open', d: hc([[352, 170], [352, 178], [347, 183]]), fill: 'none', lw: 0.6 },
  { id: 'nose', bone: 'muzzle', z: 8.2, d: hb([[342, 157], [350, 152], [360, 156], [362, 165], [356, 171], [347, 170], [341, 164]]), fill: 'nose', line: false },

  // 눈
  { id: 'eyeN', bone: 'head', z: 9, v: 'eyes:open|sad', d: ho(286, 150, 7.4, 9.4), fill: 'eye', line: false },
  { id: 'eyeN_hi', bone: 'head', z: 9.1, v: 'eyes:open|sad', d: ho(288.3, 146.4, 2.8, 3), fill: '#ffffff', line: false },
  { id: 'eyeF', bone: 'head', z: 9, v: 'eyes:open|sad', d: ho(326, 146, 5.2, 8), fill: 'eye', line: false },
  { id: 'eyeF_hi', bone: 'head', z: 9.1, v: 'eyes:open|sad', d: ho(327.4, 142.8, 1.9, 2.3), fill: '#ffffff', line: false },
  { id: 'eyeN_closed', bone: 'head', z: 9, v: 'eyes:closed', d: hc([[277, 151], [282, 155], [291, 155], [296, 150]]), fill: 'none', stroke: 'eye', lw: 0.8 },
  { id: 'eyeF_closed', bone: 'head', z: 9, v: 'eyes:closed', d: hc([[321, 148], [324, 151], [329, 151], [332, 147]]), fill: 'none', stroke: 'eye', lw: 0.8 },
  { id: 'eyeN_happy', bone: 'head', z: 9, v: 'eyes:happy', d: hc([[276, 153], [281, 146], [291, 145], [297, 151]]), fill: 'none', stroke: 'eye', lw: 0.8 },
  { id: 'eyeF_happy', bone: 'head', z: 9, v: 'eyes:happy', d: hc([[320, 149], [324, 143], [329, 142], [333, 147]]), fill: 'none', stroke: 'eye', lw: 0.8 },
  { id: 'eyeN_sleepy', bone: 'head', z: 9, v: 'eyes:sleepy', d: hb([[278.5, 152, 0], [293.5, 152, 0], [292.5, 156.5], [286, 160], [279.5, 156.5]]), fill: 'eye', line: false },
  { id: 'eyeN_sleepy_lid', bone: 'head', z: 9.1, v: 'eyes:sleepy', d: hc([[276, 153], [286, 151.5], [296, 153]]), fill: 'none', stroke: 'eye', lw: 0.8 },
  { id: 'eyeF_sleepy', bone: 'head', z: 9, v: 'eyes:sleepy', d: hb([[321, 148, 0], [331, 148, 0], [330.5, 152], [326, 154.5], [321.5, 152]]), fill: 'eye', line: false },
  { id: 'eyeF_sleepy_lid', bone: 'head', z: 9.1, v: 'eyes:sleepy', d: hc([[320, 149], [326, 147.5], [333, 149]]), fill: 'none', stroke: 'eye', lw: 0.8 },
  { id: 'browN_sad', bone: 'head', z: 9, v: 'eyes:sad', d: hc([[275, 139], [283, 135], [292, 134]]), fill: 'none', stroke: 'eye', lw: 0.7 },
  { id: 'browF_sad', bone: 'head', z: 9, v: 'eyes:sad', d: hc([[321, 132], [327, 132], [333, 135]]), fill: 'none', stroke: 'eye', lw: 0.7 },
  { id: 'blush', bone: 'head', z: 8.5, d: ho(262, 176, 11, 6.5), fill: 'blush', o: 0.55, line: false },

  // ══ B 전용 ══
  { id: 'b_body_shade', bone: 'body', z: 0.15, g: 'body', only: 'B', clip: 'body', d: blob([[100, 262], [140, 270], [190, 262], [240, 266], [282, 248], [282, 300], [100, 300]]), fill: 'shade', o: 0.26 },
  { id: 'b_body_light', bone: 'body', z: 0.15, g: 'body', only: 'B', clip: 'body', d: blob([[150, 212], [190, 211], [226, 209], [200, 219], [164, 220]]), fill: 'light', o: 0.6 },
  { id: 'b_chest_shade', bone: 'chest', z: 0.65, g: 'body', only: 'B', clip: 'chest', d: oval(276, 208, 36, 14, 10), fill: 'shadeW', o: 0.75 },
  { id: 'b_chest_shade2', bone: 'chest', z: 0.65, g: 'body', only: 'B', clip: 'chest', d: blob([[280, 226], [302, 226], [302, 295], [258, 295], [272, 276], [282, 252]]), fill: 'shadeW', o: 0.5 },
  { id: 'b_fur_chest', bone: 'chest', z: 0.72, g: 'body', only: 'B', d: 'M 264 232 q 4 6 10 5 M 268 252 q 4 5 9 4', fill: 'none', stroke: 'shadeW', lw: 0.6 },
  { id: 'b_fur_back', bone: 'body', z: 0.2, g: 'body', only: 'B', d: 'M 180 236 q 6 4 12 1 M 206 250 q 5 4 11 1', fill: 'none', stroke: 'coatDark', lw: 0.55 },
  { id: 'b_legNH_shade', bone: 'legNH', z: 0.305, g: 'body', only: 'B', v: 'pose:stand', clip: 'legNH', d: blob([[150, 262], [178, 250], [178, 325], [128, 325], [142, 292]]), fill: 'shade', o: 0.24 },
  { id: 'b_legNHlo_shade', bone: 'legNH_lo', z: 0.325, g: 'body', only: 'B', v: 'pose:stand', clip: 'legNH_lo', d: 'M 136 296 L 162 296 L 162 345 L 130 345 C 138 330, 135 315, 136 296 Z', fill: 'shade', o: 0.22 },
  { id: 'b_legNF_shade', bone: 'legNF', z: 0.805, g: 'body', only: 'B', v: 'pose:stand|sit', clip: 'legNF', d: 'M 255 254 L 272 254 L 272 325 L 256 325 Z', fill: 'shade', o: 0.22 },
  { id: 'b_legNFlo_shade', bone: 'legNF_lo', z: 0.825, g: 'body', only: 'B', v: 'pose:stand|sit', clip: 'legNF_lo', d: 'M 256 298 L 284 298 L 284 345 L 250 345 C 258 330, 255 315, 256 298 Z', fill: 'shade', o: 0.22 },
  { id: 'b_sitH_shade', bone: 'legNH', z: 0.315, g: 'body', only: 'B', v: 'pose:sit', clip: 'legNH_sit', d: blob([[110, 330], [160, 326], [215, 322], [215, 345], [100, 345]]), fill: 'shade', o: 0.25 },
  { id: 'b_tail_shade', bone: 'tail', z: 1.15, g: 'tail', only: 'B', clip: 'tail', d: blob([[120, 226], [140, 206], [160, 196], [170, 180], [170, 226]], TD), fill: 'shade', o: 0.26 },
  { id: 'b_tail_light', bone: 'tail', z: 1.15, g: 'tail', only: 'B', clip: 'tail', d: oval(150, 176, 12, 5, -18), fill: 'light', o: 0.55 },
  { id: 'b_skull_shade', bone: 'head', z: 4.25, g: 'head', only: 'B', clip: 'skull', d: hb([[214, 184], [244, 190], [286, 191], [314, 184], [348, 178], [348, 212], [214, 212]]), fill: 'shadeW', o: 0.6 },
  { id: 'b_skull_light', bone: 'head', z: 4.25, g: 'head', only: 'B', clip: 'skull', d: ho(254, 120, 22, 10, -28), fill: 'light', o: 0.55 },
  { id: 'b_earN_shade', bone: 'earN', z: 4.65, g: 'head', only: 'B', clip: 'earN', d: hb([[238, 130], [238, 112], [248, 114], [262, 118], [262, 130]]), fill: 'earInDark', o: 0.55 },
  { id: 'b_earF_shade', bone: 'earF', z: 3.15, g: 'head', only: 'B', clip: 'earF', d: hb([[308, 122], [312, 104], [322, 106], [336, 108], [336, 124]]), fill: 'earInDark', o: 0.55 },
  { id: 'b_muzzle_shade', bone: 'muzzle', z: 5.15, g: 'head', only: 'B', clip: 'muzzle', d: hb([[306, 186], [330, 187], [348, 183], [362, 174], [362, 198], [306, 198]]), fill: 'shadeW', o: 0.7 },
  { id: 'b_fur_head', bone: 'head', z: 4.3, g: 'head', only: 'B', d: hc([[262, 110], [266, 115], [272, 115]]), fill: 'none', stroke: 'coatDark', lw: 0.55 },
  { id: 'b_nose_shine', bone: 'muzzle', z: 8.3, only: 'B', d: ho(349, 157, 3.8, 1.9, -12), fill: '#ffffff', o: 0.6, line: false },
  { id: 'b_eyeN_hi2', bone: 'head', z: 9.1, only: 'B', v: 'eyes:open|sad', d: ho(283.6, 154.6, 1.5, 1.7), fill: '#ffffff', o: 0.7, line: false },
  { id: 'b_blush2', bone: 'head', z: 8.4, only: 'B', d: ho(262, 176, 15, 9), fill: 'blush', o: 0.28, line: false },
];

// 머리를 숙여도 캔버스(400) 밖으로 나가지 않게 그림 전체를 왼쪽으로 옮긴다.
const DX = -14;
for (const p of parts) p.d = shiftPath(p.d, DX, 0);
for (const b in bones) bones[b].p = [bones[b].p[0] + (b === 'root' ? 0 : DX), bones[b].p[1]];

const anims = standardAnims({
  bones, sleepy: true, nose: [358, 152], happy: { hop: 15 },
  walk: { dur: 0.66, stride: 72, duty: 0.63, lift: 9, bob: 1.8, pitch: 1.0, knee: 26 },
  run: { dur: 0.4, stride: 128, duty: 0.4, lift: 14, bob: 7, pitch: 3, knee: 46 },
  tail: { wag: 13, idle: 2.5, sway: 4, lift: -4, hip: 1.2 },
  ears: { flop: 0.35, twitch: 10 },
  sit: { body: { r: -36, y: 52 }, head: { r: 28 }, chest: { r: 4 }, tail: { r: 26, x: 6, y: 2 }, frontDx: -14 },
  lie: { body: { y: 54 }, head: { r: 10, x: 12, y: 34 } },
  eat: { body: { r: 6, y: 3 }, chest: { r: 8, y: 3 }, head: { r: 16, x: -2, y: 36 } },
  sniff: { body: { r: 6, y: 3 }, chest: { r: 8, y: 3 }, head: { r: 12, x: 0, y: 34 } },
});

export default {
  name: 'shiba', label: '시바견', size: [400, 400], ground: 340,
  palette: P, bones, parts, anims, flags: { eyes: 'open', mouth: 'closed', pose: 'stand' },
  stages: {
    puppy: { 'root.s': 0.72, 'root.sx': 0.9, 'head.s': 1.24, 'head.sx': 1.1, 'muzzle.sx': 0.8, 'earN.s': 0.82, 'earF.s': 0.82, 'tail.s': 0.85 },
    junior: { 'root.s': 0.87, 'root.sx': 0.95, 'head.s': 1.1, 'head.sx': 1.04, 'muzzle.sx': 0.92, 'earN.s': 0.92, 'earF.s': 0.92 },
  },
  meta: { breed: 'shiba_inu', view: '3/4 side, facing right' },
};
