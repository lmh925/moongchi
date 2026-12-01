// 시바견 — rigs/shiba.js 에서 파생한 픽셀 리그. 몸·다리·말린 꼬리는 벡터 리그 도형(+픽셀용 음영 도형), 머리는 손도트(grids/shiba.txt).
import base from '../../../rigs/shiba.js';
import { fromRig, grids } from './_common.js';
const G = grids('shiba');
const H = [-11, -23], at = (x, y) => [H[0] + x, H[1] + y];
const ST = 'pose:stand', SS = 'pose:stand|sit';
export default fromRig(base, {
  view: [26, -14, 384],
  drop: /^sesame$/,
  colors: { coat: 'red', coatDark: 'redSh', coatLight: 'redHi', sesame: 'redSh', cream: 'white', creamShade: 'whiteDk', earIn: 'earIn', earInDark: 'earInSh', shade: 'redSh', shadeW: 'whiteSh', light: 'redHi' },
  stamps: (U, cell) => (cell === 64 ? [
    { anchor: 'headO', when: 'hd:px', at: H, rows: G.head64 },
    { anchor: 'headO', when: 'hd:px,eyes:closed', at: at(10, 13), rows: ['RRR', 'RRR', 'eee', 'RRR'] },
    { anchor: 'headO', when: 'hd:px,eyes:closed', at: at(20, 13), rows: ['RR', 'RR', 'ee'] },
    { anchor: 'headO', when: 'hd:px,eyes:happy', at: at(10, 13), rows: ['RRR', 'ReR', 'eRe', 'RRR'] },
    { anchor: 'headO', when: 'hd:px,eyes:happy', at: at(20, 13), rows: ['RR', 'ee', 'ww'] },
    { anchor: 'headO', when: 'hd:px,mouth:open', at: at(21, 18), rows: ['eeeee', 'ettte', 'wttTW', '.WtT.'] },
  ] : []),
  parts: [
    { id: 'px_body_hi', bone: 'body', z: 0.05, clip: 'body', d: 'M 104 240 C 106 210, 130 199, 200 199 L 200 210 C 150 210, 122 216, 116 242 Z', fill: 'redHi' },
    { id: 'px_body_sh', bone: 'body', z: 0.06, clip: 'body', d: 'M 108 262 C 150 272, 220 268, 276 246 L 276 290 L 108 290 Z', fill: 'redSh' },
    { id: 'px_thigh_sh', bone: 'legNH', z: 0.29, v: ST, clip: 'body', d: 'M 150 212 C 184 220, 186 258, 166 288 L 150 290 Z', fill: 'redSh' },
    { id: 'px_thigh_hi', bone: 'legNH', z: 0.301, v: ST, clip: 'legNH', d: 'M 106 254 C 104 226, 130 211, 152 215 L 152 225 C 134 223, 118 234, 118 256 Z', fill: 'redHi' },
    { id: 'px_chest_sh', bone: 'chest', z: 0.55, clip: 'chest', d: 'M 226 196 L 300 196 L 300 226 C 280 236, 250 234, 226 220 Z', fill: 'redSh' },
    { id: 'px_bib_sh', bone: 'chest', z: 0.65, clip: 'bib', d: 'M 240 196 L 310 196 L 310 228 C 290 238, 262 236, 244 226 Z', fill: 'whiteDk' },
    { id: 'px_bib_sh2', bone: 'chest', z: 0.66, clip: 'bib', d: 'M 286 230 C 296 250, 292 276, 276 296 L 310 296 L 310 230 Z', fill: 'whiteSh' },
    { id: 'px_legNF_sh', bone: 'legNF', z: 0.801, v: SS, clip: 'legNF', d: 'M 262 248 L 280 248 L 280 326 L 262 326 Z', fill: 'redSh' },
    { id: 'px_legNFlo_sh', bone: 'legNF_lo', z: 0.811, v: SS, clip: 'legNF_lo', d: 'M 262 298 L 284 298 L 284 345 L 262 345 Z', fill: 'redSh' },
    { id: 'px_tail_sh', bone: 'tail', z: 1.15, clip: 'tail', d: 'M 146 234 C 176 228, 190 208, 187 188 L 198 188 L 198 242 L 146 242 Z', fill: 'redSh' },
    { id: 'px_tail_hi', bone: 'tail', z: 1.16, clip: 'tail', d: 'M 138 176 C 150 164, 172 164, 184 180 L 178 186 C 168 174, 152 174, 142 182 Z', fill: 'redHi' },
  ],
});
