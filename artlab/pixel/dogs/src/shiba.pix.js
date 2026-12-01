// 시바견 — rigs/shiba.js 에서 파생한 픽셀 리그. 몸·다리·말린 꼬리는 벡터 리그 도형, 머리는 손도트(grids/shiba.txt).
import base from '../../../rigs/shiba.js';
import { fromRig, grids } from './_common.js';
const G = grids('shiba');
const U0 = 6;
export default fromRig(base, {
  view: [26, -14, 384],
  colors: { coat: 'red', coatDark: 'redSh', coatLight: 'redHi', sesame: 'redSh', cream: 'white', creamShade: 'whiteDk', earIn: 'earIn', earInDark: 'earInSh', shade: 'redSh', shadeW: 'whiteSh', light: 'redHi' },
  anchors: { headO: ['head', 0, 0] },
  stamps: (U, cell) => (cell === 64 && G.head64 ? [{ anchor: 'headO', when: 'hd:px', at: [-11, -23], rows: G.head64 }] : []),
  parts: [],
});
