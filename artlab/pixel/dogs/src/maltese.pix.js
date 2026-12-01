// 말티즈 — rigs/maltese.js 에서 파생한 픽셀 리그. 바닥까지 내려오는 코트·깃털 꼬리는 벡터 리그 도형, 머리(늘어진 귀·상투·리본)는 손도트.
import base from '../../../rigs/maltese.js';
import { fromRig, grids } from './_common.js';
const G = grids('maltese');
export default fromRig(base, {
  view: [73, 45, 320], lw: 1,
  colors: { coat: 'white', ivory: 'whiteSh', ivoryDeep: 'whiteDk', cool: 'whiteDk', coolSoft: 'whiteSh', bow: 'bow', bowDark: 'bowSh' },
  strokes: { '*': 'whiteSh' },
  anchors: { headO: ['head', 0, 0] },
  stamps: (U, cell) => (cell === 64 && G.head64 ? [{ anchor: 'headO', when: 'hd:px', at: [0, 0], rows: G.head64 }] : []),
  parts: [],
});
