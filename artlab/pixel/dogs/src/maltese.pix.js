// 말티즈 — rigs/maltese.js 에서 파생한 픽셀 리그. 바닥까지 내려오는 코트·깃털 꼬리는 벡터 리그 도형(+픽셀용 음영 도형), 머리(늘어진 귀·상투·리본)는 손도트.
import base from '../../../rigs/maltese.js';
import { fromRig, grids } from './_common.js';
const G = grids('maltese');
const H = [-12, -23], at = (x, y) => [H[0] + x, H[1] + y];
const ST = 'pose:stand';
const band = (id, bone, clip, v) => ({ id, bone, z: 0.25, v, clip, d: 'M 90 311 L 320 311 L 320 346 L 90 346 Z', fill: 'whiteSh' });
export default fromRig(base, {
  view: [73, 45, 320], lw: 1,
  colors: { coat: 'white', ivory: 'whiteSh', ivoryDeep: 'whiteDk', cool: 'whiteDk', coolSoft: 'whiteSh', bow: 'bow', bowDark: 'bowSh' },
  strokes: { '*': 'whiteSh' },
  anim: (U, { lie }) => ({ lie: { ch: { ...lie.ch, 'seat.y': -3 }, flags: lie.flags } }),
  stamps: (U, cell) => (cell === 64 ? [
    { anchor: 'headO', when: 'hd:px', at: H, rows: G.head64 },
    { anchor: 'headO', when: 'hd:px,eyes:closed', at: at(13, 17), rows: ['www', 'www', 'eee', 'www'] },
    { anchor: 'headO', when: 'hd:px,eyes:closed', at: at(22, 17), rows: ['ww', 'ww', 'ee'] },
    { anchor: 'headO', when: 'hd:px,eyes:happy', at: at(13, 17), rows: ['www', 'wew', 'ewe', 'www'] },
    { anchor: 'headO', when: 'hd:px,eyes:happy', at: at(22, 17), rows: ['ww', 'ee', 'ww'] },
    { anchor: 'headO', when: 'hd:px,mouth:open', at: at(22, 21), rows: ['eeeee', 'ettte', 'wttTW', '.WtT.'] },
  ] : []),
  parts: [
    band('px_coatR_sh', 'coatR', 'coatR', ST), band('px_coatM_sh', 'coatM', 'coatM', ST), band('px_coatF_sh', 'coatF', 'coatF', ST),
    band('px_sit_sh', 'seat', 'body_sit', 'pose:sit'), band('px_lie_sh', 'seat', 'body_lie', 'pose:lie'),
    { id: 'px_neck_sh', bone: 'chest', z: 0.26, v: ST, clip: 'coatF', d: 'M 236 250 L 304 250 L 304 284 C 284 294, 258 290, 238 278 Z', fill: 'whiteDk' },
    { id: 'px_neck_sh2', bone: 'chest', z: 0.05, v: ST, clip: 'body', d: 'M 222 236 L 304 236 L 304 284 C 284 294, 252 288, 226 270 Z', fill: 'whiteSh' },
    { id: 'px_tail_sh', bone: 'tail', z: 1.1, clip: 'tail', d: 'M 116 248 C 140 258, 160 240, 176 238 C 190 238, 200 242, 206 240 L 206 274 L 116 274 Z', fill: 'whiteSh' },
  ],
});
