// 웰시코기(펨브록) — 3/4 측면, 오른쪽을 보는 리그. 좌표는 400×400 캔버스의 기본 자세(rest) 기준.
// 견종 표식: 여우상 쐐기 머리, 넓게 벌어진 크고 둥근 선 귀, 길고 낮은 식빵 몸, 아주 짧은 다리,
//            깊은 가슴 + 흰 가슴털, 흰 주둥이/이마 줄(블레이즈)/양말, 복슬한 엉덩이와 몽당 꼬리.
import { standardAnims, blob, curve, oval } from './_anims.js';

const P = {
  coat: '#E69A52', coatDark: '#C9793F', coatLight: '#F5BD7C', sable: '#C47A3C',
  white: '#FFF6E8', whiteShade: '#EBD6C6', cream: '#FBE3BC',
  earIn: '#C98670', earInDark: '#B06E5C', nose: '#43291F', eye: '#3A241C', blush: '#F2A090',
  tongue: '#EE8585', mouthIn: '#8A4038', shadow: '#5b3a2c',
  shade: '#B4603C', shadeW: '#D9B8B0', light: '#FFD9A0',
};

const bones = {
  root: { p: [200, 340] },
  shadow: { p: [190, 340], parent: 'root' },
  body: { p: [136, 290], parent: 'root' },
  chest: { p: [258, 284], parent: 'body' },
  head: { p: [274, 212], parent: 'chest' },
  muzzle: { p: [334, 180], parent: 'head' },
  earN: { p: [244, 128], parent: 'head' },
  earF: { p: [331, 125], parent: 'head' },
  tail: { p: [94, 250], parent: 'body' },
  legNF: { p: [263, 296], parent: 'body' },
  legFF: { p: [285, 294], parent: 'body' },
  legNH: { p: [136, 294], parent: 'body' },
  legFH: { p: [166, 292], parent: 'body' },
};

// ── 다리 모양 ──
const FRONT = [[247, 282], [248, 304], [250, 318], [245, 328], [248, 338, 0.5], [262, 340, 0.4], [280, 340, 0.5], [290, 335], [288, 325], [280, 319], [279, 304], [281, 282]];
const HIND = [[108, 288], [114, 266], [136, 255], [160, 262], [170, 284], [163, 306], [154, 320], [156, 331], [153, 339, 0.5], [139, 340, 0.4], [123, 340, 0.5], [115, 336], [116, 328], [123, 321], [120, 306]];
const SIT_H = [[110, 320], [120, 298], [146, 288], [170, 297], [180, 316], [196, 324], [205, 334], [199, 340, 0.5], [170, 340, 0.4], [130, 340, 0.5], [112, 335]];
const LIE_H = [[104, 324], [116, 306], [140, 299], [164, 305], [176, 320], [194, 326], [203, 335], [197, 340, 0.5], [168, 340, 0.4], [124, 340, 0.5], [106, 335]];
const LIE_F = [[258, 324], [288, 319], [314, 322], [326, 330], [322, 339, 0.5], [300, 340, 0.4], [266, 340, 0.5], [254, 333]];
const SOCK_F = 'M 232 296 L 296 296 L 296 348 L 232 348 Z';
const SOCK_H = 'M 100 325 C 120 317, 140 326, 172 318 L 172 348 L 100 348 Z';
const far = (pts, dx, dy) => blob(pts, { dx, dy });

// 머리는 목 피벗 기준으로 HS 배 키워 그린다(치비 비율). h() = 점 목록 변환, hx/hy = 좌표 변환.
const HS = 1.16, HX = 276, HY = 214;
const hx = (x) => +(HX + (x - HX) * HS).toFixed(1), hy = (y) => +(HY + (y - HY) * HS).toFixed(1);
const h = (pts) => pts.map(([x, y, k]) => [hx(x), hy(y), k]);
const hb = (pts) => blob(h(pts)), hc = (pts) => curve(h(pts)), ho = (cx, cy, rx, ry, rot) => oval(hx(cx), hy(cy), rx * HS, ry * HS, rot);
const SKULL = [[224, 190], [226, 166], [238, 142], [260, 124], [290, 118], [320, 126], [338, 146], [343, 168], [338, 192], [322, 210], [296, 219], [266, 221], [242, 213]];
const MUZZLE = [[314, 174], [330, 160], [350, 161], [363, 167], [369, 180], [363, 196], [346, 204], [325, 205], [311, 192]];
const EAR_N = [[222, 154], [217, 120], [224, 92], [236, 76], [248, 80], [260, 102], [270, 130], [250, 150]];
const EAR_F = [[304, 132], [309, 104], [320, 82], [331, 72], [341, 80], [346, 108], [345, 150], [322, 142]];
const BODY = [[82, 266], [90, 244], [124, 233], [186, 235], [238, 230], [276, 234], [294, 262], [291, 292], [270, 309], [222, 308], [170, 305], [122, 308], [92, 300], [79, 284]];
const CHEST = [[236, 240], [244, 212], [268, 200], [294, 206], [301, 234], [308, 252, 'c'], [300, 260], [305, 278, 'c'], [296, 286], [284, 308], [260, 312], [242, 298]];

const parts = [
  { id: 'shadow', bone: 'shadow', z: -20, d: oval(190, 340, 118, 9), fill: 'shadow', o: 0.16, line: false },

  // ── 먼 쪽 다리 ──
  { id: 'legFH', bone: 'legFH', z: -6, g: 'far', v: 'pose:stand', d: far(HIND, 30, -3), fill: 'coatDark' },
  { id: 'legFH_sock', bone: 'legFH', z: -6, g: 'far', v: 'pose:stand', clip: 'legFH', d: blob([[100, 322], [140, 318], [200, 316], [200, 348], [100, 348]]), fill: 'whiteShade' },
  { id: 'legFF', bone: 'legFF', z: -5, g: 'far', v: 'pose:stand|sit', d: far(FRONT, 22, -3), fill: 'whiteShade' },

  // ── 엉덩이 털 + 몽당 꼬리 ──
  { id: 'tail', bone: 'tail', z: -2, g: 'body', d: blob([[102, 240], [90, 232], [78, 236, 0.6], [73, 247], [79, 257, 0.6], [92, 260], [102, 256]]), fill: 'coat' },
    { id: 'rump', bone: 'tail', z: -1.5, g: 'body', d: blob([[100, 258], [84, 262, 0.5], [88, 272], [100, 274]]), fill: 'coat' },

  // ── 몸통 ──
  { id: 'body', bone: 'body', z: 0, g: 'body', d: blob(BODY), fill: 'coat' },
  { id: 'belly', bone: 'body', z: 0.1, g: 'body', clip: 'body', d: 'M 96 316 C 140 297, 210 304, 300 290 L 300 330 L 96 330 Z', fill: 'white' },
  { id: 'saddle', bone: 'body', z: 0.1, g: 'body', clip: 'body', d: 'M 80 232 C 130 250, 200 250, 262 226 L 262 216 L 80 216 Z', fill: 'sable', o: 0.55 },

  // ── 가슴/목 ──
  { id: 'chest', bone: 'chest', z: 0.5, g: 'body', d: blob(CHEST), fill: 'coat' },
  { id: 'bib', bone: 'chest', z: 0.6, g: 'body', clip: 'chest', d: blob([[266, 196], [312, 200], [314, 300], [290, 324], [258, 322], [252, 296], [262, 268], [256, 238]]), fill: 'white' },

  { id: 'shoulder', bone: 'chest', z: 0.7, g: 'body', d: curve([[246, 262], [238, 278], [243, 296]]), fill: 'none', lw: 0.6 },

  // ── 가까운 다리 ──
  { id: 'legNH', bone: 'legNH', z: 0.3, g: 'body', v: 'pose:stand', d: blob(HIND), fill: 'coat' },
  { id: 'legNH_sock', bone: 'legNH', z: 0.31, g: 'body', v: 'pose:stand', clip: 'legNH', d: SOCK_H, fill: 'white' },
  { id: 'legNH_crease', bone: 'legNH', z: 0.32, g: 'body', v: 'pose:stand', d: curve([[150, 261], [166, 274], [168, 294], [157, 314]]), fill: 'none', lw: 0.6 },
  { id: 'legNF', bone: 'legNF', z: 0.3, g: 'body', v: 'pose:stand|sit', d: blob(FRONT), fill: 'coat' },
  { id: 'legNF_sock', bone: 'legNF', z: 0.31, g: 'body', v: 'pose:stand|sit', clip: 'legNF', d: SOCK_F, fill: 'white' },

  // ── 앉기/엎드리기 대체 다리 (최종 자세의 캔버스 위치 그대로 그림) ──
  { id: 'legFH_sit', bone: 'legFH', z: -6, g: 'far', v: 'pose:sit', d: oval(206, 334, 13, 6.5), fill: 'whiteShade' },
  { id: 'legNH_sit', bone: 'legNH', z: 0.3, g: 'body', v: 'pose:sit', d: blob(SIT_H), fill: 'coat' },
  { id: 'legNH_sit_sock', bone: 'legNH', z: 0.31, g: 'body', v: 'pose:sit', clip: 'legNH_sit', d: 'M 172 300 L 215 300 L 215 348 L 168 348 C 176 336, 178 320, 172 300 Z', fill: 'white' },
  { id: 'legNH_sit_crease', bone: 'legNH', z: 0.32, g: 'body', v: 'pose:sit', d: curve([[150, 290], [170, 300], [176, 318], [166, 332]]), fill: 'none', lw: 0.6 },
  { id: 'legFF_lie', bone: 'legFF', z: -5, g: 'far', v: 'pose:lie', d: blob(LIE_F, { dx: 16, dy: -3 }), fill: 'whiteShade' },
  { id: 'legNH_lie', bone: 'legNH', z: 0.3, g: 'body', v: 'pose:lie', d: blob(LIE_H), fill: 'coat' },
  { id: 'legNH_lie_sock', bone: 'legNH', z: 0.31, g: 'body', v: 'pose:lie', clip: 'legNH_lie', d: 'M 170 300 L 215 300 L 215 348 L 166 348 C 174 336, 176 322, 170 300 Z', fill: 'white' },
  { id: 'legNH_lie_crease', bone: 'legNH', z: 0.32, g: 'body', v: 'pose:lie', d: curve([[146, 300], [166, 306], [174, 320], [166, 332]]), fill: 'none', lw: 0.6 },
  { id: 'legNF_lie', bone: 'legNF', z: 0.7, g: 'body', v: 'pose:lie', d: blob(LIE_F), fill: 'white' },

  // ── 머리 ──
  { id: 'earF', bone: 'earF', z: 3, g: 'head', d: hb(EAR_F), fill: 'coat' },
  { id: 'earF_in', bone: 'earF', z: 3.1, g: 'head', clip: 'earF', d: hb([[314, 140], [317, 112], [324, 94], [331, 86], [336, 94], [338, 116], [337, 146]]), fill: 'earIn' },
  { id: 'skull', bone: 'head', z: 4, g: 'head', d: hb(SKULL), fill: 'coat' },
  { id: 'cheek', bone: 'head', z: 4, g: 'head', d: hb([[236, 184], [219, 195, 0.5], [228, 203], [217, 214, 0.5], [238, 217], [252, 206]]), fill: 'coat' },
  { id: 'jaw_white', bone: 'head', z: 4.1, g: 'head', clip: 'skull', d: hb([[304, 190], [322, 196], [350, 196], [350, 228], [262, 228], [268, 214], [288, 200]]), fill: 'white' },
  { id: 'blaze', bone: 'head', z: 4.1, g: 'head', clip: 'skull', d: hb([[297, 112], [305, 112], [310, 138], [318, 158], [326, 172], [350, 176], [350, 200], [312, 198], [305, 180], [306, 162], [300, 138]]), fill: 'white' },
  { id: 'earN', bone: 'earN', z: 4.5, g: 'head', d: hb(EAR_N), fill: 'coat' },
  { id: 'earN_in', bone: 'earN', z: 4.6, g: 'head', clip: 'earN', d: hb([[236, 146], [229, 120], [233, 100], [239, 90], [246, 96], [254, 114], [260, 134], [250, 144]]), fill: 'earIn' },
  { id: 'muzzle', bone: 'muzzle', z: 5, g: 'head', d: hb(MUZZLE), fill: 'white' },

  // 입
  { id: 'mouth_open', bone: 'muzzle', z: 4.9, g: 'head', v: 'mouth:open', d: hb([[326, 196], [344, 200], [361, 194], [361, 208], [352, 219], [340, 220], [330, 210]]), fill: 'mouthIn', lw: 0.7 },
  { id: 'tongue', bone: 'muzzle', z: 4.95, g: 'head', v: 'mouth:open', clip: 'mouth_open', d: ho(348, 216, 10, 8), fill: 'tongue', line: false },
  { id: 'mouth', bone: 'muzzle', z: 8, v: 'mouth:closed', d: hc([[362, 180], [361, 190], [352, 196], [341, 196], [333, 190]]), fill: 'none', lw: 0.6 },
  { id: 'mouth_lip', bone: 'muzzle', z: 8, v: 'mouth:open', d: hc([[362, 180], [362, 188], [356, 194]]), fill: 'none', lw: 0.6 },
  { id: 'nose', bone: 'muzzle', z: 8.2, d: hb([[351, 166], [360, 161], [370, 165], [372, 175], [365, 181], [356, 180], [350, 173]]), fill: 'nose', line: false },

  // 눈
  { id: 'eyeN', bone: 'head', z: 9, v: 'eyes:open|sad', d: ho(291, 170, 8, 10), fill: 'eye', line: false },
  { id: 'eyeN_hi', bone: 'head', z: 9.1, v: 'eyes:open|sad', d: ho(293.5, 166, 3, 3.2), fill: '#ffffff', line: false },
  { id: 'eyeF', bone: 'head', z: 9, v: 'eyes:open|sad', d: ho(332, 164, 5.5, 8.5), fill: 'eye', line: false },
  { id: 'eyeF_hi', bone: 'head', z: 9.1, v: 'eyes:open|sad', d: ho(333.5, 160.5, 2, 2.4), fill: '#ffffff', line: false },
  { id: 'eyeN_closed', bone: 'head', z: 9, v: 'eyes:closed', d: hc([[282, 171], [287, 175], [296, 175], [301, 170]]), fill: 'none', stroke: 'eye', lw: 0.8 },
  { id: 'eyeF_closed', bone: 'head', z: 9, v: 'eyes:closed', d: hc([[327, 166], [330, 169], [335, 169], [338, 165]]), fill: 'none', stroke: 'eye', lw: 0.8 },
  { id: 'eyeN_happy', bone: 'head', z: 9, v: 'eyes:happy', d: hc([[282, 174], [286, 166], [296, 166], [301, 173]]), fill: 'none', stroke: 'eye', lw: 0.8 },
  { id: 'eyeF_happy', bone: 'head', z: 9, v: 'eyes:happy', d: hc([[327, 168], [330, 161], [335, 161], [338, 167]]), fill: 'none', stroke: 'eye', lw: 0.8 },
  { id: 'eyeN_sleepy', bone: 'head', z: 9, v: 'eyes:sleepy', d: hb([[283, 172, 0], [299, 172, 0], [298, 177], [291, 180.5], [284, 177]]), fill: 'eye', line: false },
  { id: 'eyeN_sleepy_lid', bone: 'head', z: 9.1, v: 'eyes:sleepy', d: hc([[280.5, 173], [291, 171.5], [301.5, 173]]), fill: 'none', stroke: 'eye', lw: 0.8 },
  { id: 'eyeF_sleepy', bone: 'head', z: 9, v: 'eyes:sleepy', d: hb([[327, 166, 0], [337.5, 166, 0], [337, 170], [332, 173], [327.5, 170]]), fill: 'eye', line: false },
  { id: 'eyeF_sleepy_lid', bone: 'head', z: 9.1, v: 'eyes:sleepy', d: hc([[326, 167], [332, 165.5], [339, 167]]), fill: 'none', stroke: 'eye', lw: 0.8 },
  { id: 'browN_sad', bone: 'head', z: 9, v: 'eyes:sad', d: hc([[280, 157], [288, 152], [297, 151]]), fill: 'none', stroke: 'eye', lw: 0.7 },
  { id: 'browF_sad', bone: 'head', z: 9, v: 'eyes:sad', d: hc([[327, 149], [333, 149], [339, 152]]), fill: 'none', stroke: 'eye', lw: 0.7 },
  { id: 'blush', bone: 'head', z: 8.5, d: ho(272, 192, 11, 6.5), fill: 'blush', o: 0.55, line: false },

  // ══ B 전용: 형태 그림자(오른쪽 아래) · 왼쪽 위 빛 · 털결 · 반사광 ══
  { id: 'b_body_shade', bone: 'body', z: 0.15, g: 'body', only: 'B', clip: 'body', d: blob([[70, 300], [120, 296], [180, 292], [240, 296], [300, 280], [300, 330], [70, 330]]), fill: 'shade', o: 0.3 },
  { id: 'b_body_light', bone: 'body', z: 0.15, g: 'body', only: 'B', clip: 'body', d: blob([[92, 246], [130, 238], [190, 240], [226, 238], [190, 248], [130, 248]]), fill: 'light', o: 0.6 },
  { id: 'b_rump_shade', bone: 'body', z: 0.16, g: 'body', only: 'B', clip: 'body', d: blob([[70, 262], [84, 270], [90, 292], [100, 310], [70, 320]]), fill: 'shade', o: 0.22 },
  { id: 'b_chest_shade', bone: 'chest', z: 0.65, g: 'body', only: 'B', clip: 'chest', d: oval(284, 232, 40, 15, 8), fill: 'shadeW', o: 0.75 },
  { id: 'b_chest_shade2', bone: 'chest', z: 0.65, g: 'body', only: 'B', clip: 'chest', d: blob([[290, 250], [312, 250], [312, 320], [270, 320], [284, 300], [292, 276]]), fill: 'shadeW', o: 0.5 },
  { id: 'b_fur_chest', bone: 'chest', z: 0.72, g: 'body', only: 'B', d: 'M 268 262 q 4 6 10 5 M 276 280 q 4 5 9 4 M 264 284 q 3 5 8 4', fill: 'none', stroke: 'shadeW', lw: 0.6 },
  { id: 'b_fur_back', bone: 'body', z: 0.2, g: 'body', only: 'B', d: 'M 118 262 q 6 4 12 1 M 190 262 q 6 4 12 1 M 152 276 q 6 4 12 1 M 214 280 q 5 4 11 1', fill: 'none', stroke: 'coatDark', lw: 0.55 },
  { id: 'b_legNH_shade', bone: 'legNH', z: 0.315, g: 'body', only: 'B', v: 'pose:stand', clip: 'legNH', d: blob([[150, 296], [176, 290], [176, 345], [128, 345], [140, 322]]), fill: 'shade', o: 0.26 },
  { id: 'b_legNH_light', bone: 'legNH', z: 0.315, g: 'body', only: 'B', v: 'pose:stand', clip: 'legNH', d: oval(132, 270, 13, 6, -24), fill: 'light', o: 0.32 },
  { id: 'b_legNF_shade', bone: 'legNF', z: 0.315, g: 'body', only: 'B', v: 'pose:stand|sit', clip: 'legNF', d: 'M 270 280 L 296 280 L 296 345 L 262 345 C 272 330, 268 310, 270 280 Z', fill: 'shadeW', o: 0.6 },
  { id: 'b_sitH_shade', bone: 'legNH', z: 0.315, g: 'body', only: 'B', v: 'pose:sit|lie', clip: 'legNH_sit', d: blob([[120, 330], [160, 326], [215, 322], [215, 345], [110, 345]]), fill: 'shade', o: 0.25 },
  { id: 'b_skull_shade', bone: 'head', z: 4.2, g: 'head', only: 'B', clip: 'skull', d: hb([[224, 200], [250, 208], [290, 208], [318, 200], [350, 196], [350, 230], [224, 230]]), fill: 'shade', o: 0.22 },
  { id: 'b_skull_light', bone: 'head', z: 4.2, g: 'head', only: 'B', clip: 'skull', d: ho(258, 140, 22, 11, -28), fill: 'light', o: 0.55 },
  { id: 'b_earN_shade', bone: 'earN', z: 4.65, g: 'head', only: 'B', clip: 'earN', d: hb([[236, 150], [234, 124], [246, 128], [262, 134], [262, 150]]), fill: 'earInDark', o: 0.55 },
  { id: 'b_earF_shade', bone: 'earF', z: 3.15, g: 'head', only: 'B', clip: 'earF', d: hb([[312, 148], [316, 122], [328, 124], [340, 126], [340, 150]]), fill: 'earInDark', o: 0.55 },
  { id: 'b_earN_light', bone: 'earN', z: 4.65, g: 'head', only: 'B', clip: 'earN', d: hb([[219, 130], [221, 104], [230, 84], [226, 108], [226, 132]]), fill: 'light', o: 0.6 },
  { id: 'b_muzzle_shade', bone: 'muzzle', z: 5.1, g: 'head', only: 'B', clip: 'muzzle', d: hb([[310, 198], [336, 200], [356, 196], [372, 186], [372, 210], [310, 210]]), fill: 'shadeW', o: 0.7 },
  { id: 'b_fur_head', bone: 'head', z: 4.3, g: 'head', only: 'B', d: hc([[270, 128], [274, 133], [280, 133]]) + ' ' + hc([[240, 196], [246, 201], [253, 200]]), fill: 'none', stroke: 'coatDark', lw: 0.55 },
  { id: 'b_nose_shine', bone: 'muzzle', z: 8.3, only: 'B', d: ho(359, 166.5, 4, 2, -12), fill: '#ffffff', o: 0.6, line: false },
  { id: 'b_eyeN_hi2', bone: 'head', z: 9.1, only: 'B', v: 'eyes:open|sad', d: ho(288.5, 175, 1.6, 1.8), fill: '#ffffff', o: 0.7, line: false },
  { id: 'b_blush2', bone: 'head', z: 8.4, only: 'B', d: ho(272, 192, 15, 9), fill: 'blush', o: 0.28, line: false },
];

const anims = standardAnims({
  bones,
  walk: { dur: 0.56, stride: 42, duty: 0.64, lift: 6, bob: 1.4, pitch: 0.8 },
  run: { dur: 0.36, stride: 84, duty: 0.4, lift: 10, bob: 4, pitch: 4, headX: -5, gait: 'bound' },
  tail: { wag: 26, idle: 5, sway: 8, hip: 1.6 },
  ears: { flop: 0.6 },
  sleepy: true, nose: [386, 172],
  eat: { body: { r: 2, y: 1 }, chest: { r: 4, y: 2 }, head: { r: 9, x: -4, y: 36 }, ears: -16 },
  sniff: { body: { r: 2, y: 1 }, chest: { r: 4, y: 2 }, head: { r: 7, x: -10, y: 34 }, ears: -12 },
  happy: { hop: 14 },
  sit: { body: { r: -15, y: 21 }, head: { r: 10 } },
  lie: { body: { y: 29 }, head: { r: 8, x: -2, y: 36 } },
});

export default {
  name: 'corgi', label: '웰시코기', size: [400, 400], ground: 340,
  palette: P, bones, parts, anims, flags: { eyes: 'open', mouth: 'closed', pose: 'stand' },
  stages: {
    puppy: { 'legNF.sx': 1.1, 'legFF.sx': 1.1, 'legNH.sx': 1.08, 'legFH.sx': 1.08, 'root.s': 0.74, 'root.sx': 0.86, 'head.s': 1.2, 'head.sx': 1.14, 'muzzle.sx': 0.8, 'earN.s': 0.8, 'earF.s': 0.8 },
    junior: { 'root.s': 0.88, 'root.sx': 0.94, 'head.s': 1.08, 'head.sx': 1.05, 'muzzle.sx': 0.92, 'earN.s': 0.92, 'earF.s': 0.92 },
  },
  meta: { breed: 'welsh_corgi_pembroke', view: '3/4 side, facing right' },
};
