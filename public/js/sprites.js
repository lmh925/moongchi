// 16비트 스타일 픽셀 아트를 코드로 그리는 스프라이트 엔진
// 강아지는 오른쪽을 바라보는 옆모습(2등신)으로 그리고, 왼쪽을 볼 때는 좌우 반전해요.
import { BREEDS } from '../shared/data.js';
import { breedOf } from '../shared/rules.js';

export const DOG_W = 48;
export const DOG_H = 44;
const GROUND = 41;

const BASE_PALETTE = {
  out: '#4a3330', eye: '#2a1c1a', white: '#ffffff', nose: '#2a1c1a', pink: '#ff9fb2',
  tongue: '#ff6f8a', tear: '#8fd3ff', earIn: '#f7b2b7',
};

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.max(0, Math.min(255, Math.round(c + amt)));
  return `#${[f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

// ---------- 마스크 & 픽셀 그리드 ----------
class Mask {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8Array(w * h); }
  has(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h && this.d[y * this.w + x] === 1; }
  set(x, y) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = 1; }
  clear(x, y) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = 0; }
  ellipse(cx, cy, rx, ry) {
    for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) {
      for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.set(x, y);
      }
    }
    return this;
  }
  rect(x, y, w, h) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(Math.round(x) + i, Math.round(y) + j);
    return this;
  }
  tri(ax, ay, bx, by, cx, cy) {
    const minX = Math.floor(Math.min(ax, bx, cx)); const maxX = Math.ceil(Math.max(ax, bx, cx));
    const minY = Math.floor(Math.min(ay, by, cy)); const maxY = Math.ceil(Math.max(ay, by, cy));
    const sign = (px, py, x1, y1, x2, y2) => (px - x2) * (y1 - y2) - (x1 - x2) * (py - y2);
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const px = x + 0.5; const py = y + 0.5;
        const d1 = sign(px, py, ax, ay, bx, by); const d2 = sign(px, py, bx, by, cx, cy); const d3 = sign(px, py, cx, cy, ax, ay);
        const neg = d1 < 0 || d2 < 0 || d3 < 0; const pos = d1 > 0 || d2 > 0 || d3 > 0;
        if (!(neg && pos)) this.set(x, y);
      }
    }
    return this;
  }
  // 타원 둘레에 동글동글한 털 뭉치를 붙여요 (곱슬/뽕긋 효과)
  bumps(cx, cy, rx, ry, count, r, from = 0, to = Math.PI * 2) {
    for (let i = 0; i < count; i++) {
      const a = from + ((to - from) * (i + 0.5)) / count;
      this.ellipse(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, r, r);
    }
    return this;
  }
  union(m) { for (let i = 0; i < this.d.length; i++) this.d[i] |= m.d[i]; return this; }
}

class Grid {
  constructor(w, h, palette) { this.w = w; this.h = h; this.px = new Array(w * h).fill(null); this.pal = palette; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.px[y * this.w + x] : null; }
  set(x, y, key) {
    x = Math.round(x); y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = key;
  }
  mask() { return new Mask(this.w, this.h); }

  // 외곽선 + 채우기 + 명암 (앞에 그린 도형 위에 겹쳐서 내부 외곽선이 생겨요)
  paint(mask, base, { outline = true, texture = null, flat = false } = {}) {
    const { w, h } = this;
    if (outline) {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (mask.has(x, y)) continue;
          if (mask.has(x - 1, y) || mask.has(x + 1, y) || mask.has(x, y - 1) || mask.has(x, y + 1)) this.set(x, y, 'out');
        }
      }
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!mask.has(x, y)) continue;
        let key = base;
        if (!flat) {
          if (!mask.has(x, y + 1) || !mask.has(x, y + 2)) key = `${base}S`;
          else if (!mask.has(x, y - 1) || (!mask.has(x - 1, y) && !mask.has(x, y - 2))) key = `${base}L`;
          else if (texture === 'curly') {
            const t = (x * 3 + y * 5) % 7;
            if (t === 0) key = `${base}L`; else if (t === 4) key = `${base}S`;
          } else if (texture === 'silky') {
            if ((x + (y >> 2)) % 5 === 0) key = `${base}L`;
          }
        }
        this.set(x, y, key);
      }
    }
  }

  draw(ctx, ox = 0, oy = 0) {
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const k = this.px[y * this.w + x];
        if (!k) continue;
        ctx.fillStyle = this.pal[k] ?? k;
        ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
  }
}

// ---------- 문자 픽셀맵 (액세서리/스티커/아이콘) ----------
function stamp(grid, map, colors, ox, oy) {
  map.forEach((row, j) => {
    [...row].forEach((ch, i) => {
      if (ch === '.' || ch === ' ') return;
      grid.set(ox + i, oy + j, colors[ch] ?? ch);
    });
  });
}

const ACCESSORIES = {
  ribbon: { anchor: 'head', dx: -4, dy: -3, colors: { o: '#4a3330', p: '#ff7fa8', l: '#ffc2d6', d: '#e0507f' },
    map: ['oo...oo', 'opo.opo', 'olpopdo', 'opo.opo', 'oo...oo'] },
  strawberry: { anchor: 'head', dx: -5, dy: -6, colors: { o: '#4a3330', r: '#ff4d6d', l: '#ff8fa3', g: '#5cb85c', y: '#ffe066' },
    map: ['...ogo...', '..ogggo..', '.orrrrro.', 'orlryrrro', 'orrrrryro', 'oryrrrrro', 'ooooooooo'] },
  straw_hat: { anchor: 'head', dx: -8, dy: -5, colors: { o: '#4a3330', y: '#f5d27a', d: '#d9ae4f', r: '#e85d75' },
    map: ['....ooooooo....', '...oyyyyyyyo...', '...orrrrrrro...', 'oooyyyyyyyyyooo', 'oyyyydyydyyyyyo', 'ooooooooooooooo'] },
  flower: { anchor: 'head', dx: -7, dy: -3, colors: { o: '#4a3330', p: '#ff9fc4', y: '#ffe066', w: '#ffffff', g: '#6cc070', b: '#9fc7ff' },
    map: ['.o...o...o...', 'opo.owo.obo..', 'oyo.oyo.oyo..', 'gpggwgggbggg.', '.ggggggggggg.'] },
  wizard: { anchor: 'head', dx: -6, dy: -12, colors: { o: '#4a3330', v: '#8a6fd1', d: '#6a4fb1', y: '#ffe066' },
    map: ['........oo..', '.......ovo..', '......ovvo..', '.....ovyvo..', '....ovvvvo..', '...ovvvyvvo.', '...ovvvvvvo.', '..ovyvvvvvvo', '..ovvvvvyvvo', 'oddddddddddddo', 'oooooooooooooo'] },
  crown: { anchor: 'head', dx: -5, dy: -6, colors: { o: '#4a3330', y: '#ffd23f', d: '#e0a800', r: '#ff4d6d', b: '#5bc0ff' },
    map: ['o...o...o', 'oyooyooyo', 'oyyyyyyyo', 'oyryybyro', 'oddddddd o', 'ooooooooo'] },
  bd_party_hat: { anchor: 'head', dx: -4, dy: -9, colors: { o: '#4a3330', p: '#ff6f91', y: '#ffe066', b: '#5bc0ff', w: '#ffffff' },
    map: ['....w....', '...ooo...', '...oyo...', '..opppo..', '..obbbo..', '.oyyyyyo.', '.oppppp o', 'ooooooooo'] },
  bib: { anchor: 'neck', dx: -3, dy: -1, colors: { o: '#4a3330', w: '#ffffff', p: '#ffc2d6', l: '#e8e8f0' },
    map: ['owwwwo', 'owpwpwo', 'owwwwwo', '.owpwo.', '..ooo..'] },
  bandana: { anchor: 'neck', dx: -3, dy: -1, colors: { o: '#4a3330', r: '#e84a5f', w: '#ffffff' },
    map: ['orrrrro', 'orwrwro', '.orrro.', '..oro..', '...o...'] },
  bowtie: { anchor: 'neck', dx: -3, dy: 0, colors: { o: '#4a3330', b: '#4a7dff', l: '#8fb0ff' },
    map: ['oo...oo', 'oloobbo', 'obbbbbo', 'obboolo', 'oo...oo'] },
  kinder_hat: { anchor: 'head', dx: -6, dy: -5, colors: { o: '#4a3330', y: '#ffd23f', l: '#fff3a0', r: '#e84a5f' },
    map: ['....ooooo....', '...oyyyyyo...', '..oyylyyyyo..', '..orrrrrrro..', 'ooyyyyyyyyyoo', 'ooooooooooooo'] },
  clover: { anchor: 'head', dx: -3, dy: -7, colors: { o: '#2f6b2a', g: '#57c05a', l: '#a8e08a' },
    map: ['.oo.oo.', 'ogloggo', 'ogggggo', '.ooooo.', 'ogggggo', 'oggoggo', '.oo.oo.', '...o...'] },
  sprout: { anchor: 'head', dx: -2, dy: -4, colors: { o: '#4a3330', g: '#6cc070', l: '#a8e08a' },
    map: ['.o.o.', 'oglgo', '.ogo.', '..o..'] },
  bear_hat: { anchor: 'head', dx: -5, dy: -5, colors: { o: '#4a3330', b: '#a86b3a', l: '#c98a4b', p: '#e0a96d' },
    map: ['oo.......oo', 'opo.....opo', 'obboooooobo', 'obllbbbbbbo', 'obbbbbbbbbo', 'ooooooooooo'] },
  cat_ears: { anchor: 'head', dx: -5, dy: -4, colors: { o: '#4a3330', k: '#4a4a5a', p: '#ff9fb2' },
    map: ['.o.......o.', 'oko.....oko', 'okpo...opko', 'okkkoooookko', 'ooooooooooo'] },
  bunny_ears: { anchor: 'head', dx: -5, dy: -9, colors: { o: '#4a3330', w: '#ffffff', p: '#ffc2d6' },
    map: ['.oo.....oo.', 'owwo...owwo', 'owpo...opwo', 'owpo...opwo', 'owpo...opwo', 'owwo...owwo', '.owo...owo.', '.ooooooooo.'] },
  santa: { anchor: 'head', dx: -5, dy: -8, colors: { o: '#4a3330', r: '#e84a5f', d: '#c2334a', w: '#ffffff' },
    map: ['........ooo', '.......owwo', '......orro.', '.....orrro.', '....orrdro.', '...orrrrro.', '..orrrdrrro', 'owwwwwwwwwwo', 'oooooooooooo'] },
  pirate: { anchor: 'head', dx: -6, dy: -6, colors: { o: '#1e1e28', k: '#3a3a4a', w: '#ffffff', y: '#ffd23f' },
    map: ['....ooooo....', '..ookkkkkoo..', '.okkkwwwkkko.', 'okkkkwkwkkkko', 'okkkkkwkkkkko', 'oyyyyyyyyyyyo', 'ooooooooooooo'] },
  halo: { anchor: 'head', dx: -5, dy: -7, colors: { o: '#c9a000', y: '#fff3a0', l: '#ffffff' },
    map: ['..ooooooo..', '.oyyllyyyo.', '..ooooooo..'] },
  bell: { anchor: 'neck', dx: -3, dy: -1, colors: { o: '#4a3330', r: '#e84a5f', y: '#ffd23f', l: '#fff3a0' },
    map: ['orrrrrro', '..oyyo..', '.oylyyo.', '.oyyyyo.', '..oooo..'] },
  scarf: { anchor: 'neck', dx: -3, dy: -1, colors: { o: '#4a3330', b: '#5b8cff', w: '#ffffff' },
    map: ['obbbbbbo', 'obwbwbwo', 'obbbbbbo', '....obbo', '....owbo', '....oobo', '.....oo.'] },
  pearl: { anchor: 'neck', dx: -3, dy: -1, colors: { o: '#8a7a88', w: '#fffaf0', p: '#ffe3ef' },
    map: ['owowowo', '.owpwo.', '..owo..'] },
  medal: { anchor: 'neck', dx: -3, dy: -1, colors: { o: '#4a3330', b: '#4a7dff', y: '#ffd23f', l: '#fff3a0' },
    map: ['ob...bo', '.ob.bo.', '..ooo..', '.oyyyo.', '.oylyo.', '.oyyyo.', '..ooo..'] },
  round_glasses: { anchor: 'eye', dx: -2, dy: -2, colors: { o: '#4a3330', c: '#dff3ff' },
    map: ['.ooo.', 'o...o', 'o...o', '.ooo.'] },
  heart_glasses: { anchor: 'eye', dx: -2, dy: -2, colors: { o: '#4a3330', r: '#ff5d7a', p: '#ffb3c1' },
    map: ['.o.o.', 'orpro', 'orrro', '.oro.', '..o..'] },
  star_glasses: { anchor: 'eye', dx: -3, dy: -3, colors: { o: '#4a3330', y: '#ffd23f', c: '#bfe8ff' },
    map: ['...y...', '..yyy..', 'yyycyyy', '.ycccy.', '.yy.yy.', 'y.....y'] },
  sw_eyepatch: { anchor: 'eye', dx: -3, dy: -2, colors: { o: '#1e1e28', k: '#2b2b3a' },
    map: ['ooooooo', '.okko..', '.okko..', '..oo...'] },
  sunglasses: { anchor: 'eye', dx: -3, dy: -2, colors: { o: '#1e1e28', g: '#3a3a4a', w: '#9aa0b8' },
    map: ['oooooooooo', 'ogwgggo...', 'oggggo....', '.oooo.....'] },
  // 패션쇼 의상실 (무대에서만 입어요)
  sw_picnic_hat: { anchor: 'head', dx: -6, dy: -6, colors: { o: '#4a3330', r: '#ff6b6b', w: '#ffffff' },
    map: ['...ooooooo...', '..orwrwrwro..', '..owrwrwrwo..', '..orwrwrwro..', 'ooooooooooooo', 'orwrwrwrwrwro', 'ooooooooooooo'] },
  sw_party_hat: { anchor: 'head', dx: -4, dy: -8, colors: { o: '#4a3330', y: '#ffe066', p: '#ff7fa8', b: '#6ecbff' },
    map: ['...yyy...', '...oyo...', '...opo...', '..opbpo..', '..obpbo..', '.opbpbpo.', '.obpbpbo.', 'ooooooooo'] },
  sw_pompom: { anchor: 'head', dx: -5, dy: -9, colors: { o: '#4a3330', r: '#e84a5f', w: '#ffffff', l: '#dde6f0' },
    map: ['....ooo....', '...owwwo...', '....ooo....', '..ooooooo..', '.orrrrrrro.', 'orrwrrrwrro', 'orrrrrrrrro', 'owlwlwlwlwo', 'ooooooooooo'] },
  sw_sailor: { anchor: 'head', dx: -6, dy: -5, colors: { o: '#4a3330', b: '#2f4f9f', w: '#ffffff', y: '#ffd23f' },
    map: ['...ooooooo...', '..owwwwwwwo..', '..owwwywwwo..', '.obbbbbbbbbo.', 'owwwwwwwwwwwo', 'ooooooooooooo'] },
  sw_tiara: { anchor: 'head', dx: -5, dy: -6, colors: { o: '#4a3330', y: '#ffd23f', p: '#ff5d9e', b: '#7fd4ff', w: '#ffffff' },
    map: ['.....w.....', '....opo....', '.w..oyo..w.', 'oyo.oyo.oyo', 'oyyyybyyyyo', 'ooooooooooo'] },
  sw_butterfly: { anchor: 'head', dx: -4, dy: -7, colors: { o: '#4a3330', p: '#b07cff', y: '#ffe066' },
    map: ['..o...o..', '...o.o...', '.oo.o.oo.', 'oppoooppo', 'opypopypo', 'oppoooppo', '.oo.o.oo.'] },
  sw_antenna: { anchor: 'head', dx: -4, dy: -7, colors: { o: '#4a3330', g: '#7dff8a', s: '#b0b8d0' },
    map: ['oo.....oo', 'ogo...ogo', '.oo...oo.', '..o...o..', '..o...o..', 'ooooooooo', 'ossssssso', 'ooooooooo'] },
  sw_rain_hat: { anchor: 'head', dx: -6, dy: -6, colors: { o: '#4a3330', y: '#ffd23f', l: '#fff3a0', d: '#e0a800' },
    map: ['....ooooo....', '...oyyyyyo...', '..oyylyyyyo..', '..oyyyyyyyo..', '.oddddddddddo', 'oyyyyyyyyyyyo', 'ooooooooooooo'] },
  sw_headband: { anchor: 'head', dx: -6, dy: -2, colors: { o: '#4a3330', r: '#e84a5f', w: '#ffffff' },
    map: ['ooooooooooooo', 'orrrrrwrrrrro', 'ooooooooooooo'] },
  sw_chef_hat: { anchor: 'head', dx: -5, dy: -10, colors: { o: '#4a3330', w: '#ffffff', l: '#e3e9f2' },
    map: ['..ooo.ooo..', '.owwwowwwo.', 'owwwwwwwwwo', 'owwlwwwwwwo', 'owwwwwwwwlo', '.owwwwwwwo.', '.ollllllll.', '.ooooooooo.'] },
  sw_pirate_bandana: { anchor: 'head', dx: -6, dy: -5, colors: { o: '#4a3330', r: '#e84a5f', w: '#ffffff' },
    map: ['...ooooooo...', '..orrwrrwro..', '.orrrrrrrrro.', '.owrrwrrrwro.', 'ooooooooooooo', '..........oro', '...........oo'] },
  sw_idol_bow: { anchor: 'head', dx: -5, dy: -6, colors: { o: '#4a3330', p: '#ff6fae', l: '#ffb3d6', y: '#ffe066' },
    map: ['.oo.....oo.', 'olpo...oplo', 'opppooopppo', 'oppppyppppo', 'opppooopppo', 'oppo...oppo', '.oo.....oo.'] },
  sw_safari_hat: { anchor: 'head', dx: -6, dy: -6, colors: { o: '#4a3330', k: '#d8c08a', b: '#6b8f3a' },
    map: ['....ooooo....', '...okkkkko...', '...okkkkko...', '...obbbbbo...', 'ookkkkkkkkkoo', 'ooooooooooooo'] },
  hw_pumpkin_hat: { anchor: 'head', dx: -6, dy: -9, colors: { o: '#4a3330', g: '#3fa34d', a: '#ff8a1f', d: '#d9620b', l: '#ffb35c' },
    map: ['......gg.....', '.....ogo.....', '...ooooooo...', '..oaldaadaao.', '.oaaadaadaaao', 'oaaadaaadaaao', 'oaaadaaadaaao', '.ooooooooooo.'] },
  hw_witch_hat: { anchor: 'head', dx: -6, dy: -11, colors: { o: '#2b2340', p: '#6a4fb1', l: '#8a6fd1', y: '#ffe066' },
    map: ['........oo...', '.......opo...', '......oppo...', '.....olppo...', '....oppppo...', '....opppppo..', '...oyyyyyyo..', '...opppppppo.', 'oopppppppppoo', 'ooooooooooooo'] },
  xm_santa_hat: { anchor: 'head', dx: -6, dy: -11, colors: { o: '#4a3330', r: '#e84a5f', w: '#ffffff', l: '#e3e9f2' },
    map: ['.....ooo.....', '....owwwo....', '.....ooo.....', '....orrro....', '...orrrrro...', '..orrrrrrro..', '.orrrrrrrrro.', 'owwwwwwwwwwwo', 'owlwwwlwwwlwo', 'ooooooooooooo'] },
  xm_antlers: { anchor: 'head', dx: -5, dy: -7, colors: { b: '#8a5a2b', r: '#e84a5f', o: '#4a3330' },
    map: ['b.b.....b.b', 'bbb.....bbb', '.b.......b.', '.bb.....bb.', '..b.....b..', 'ooooooooooo', 'orrrrrrrrro', 'ooooooooooo'] },
  sw_muffler: { anchor: 'neck', dx: -3, dy: -1, colors: { o: '#4a3330', r: '#e84a5f', y: '#ffe066' },
    map: ['orrrrrro', 'oryryryo', 'orrrrrro', '....orro', '....oyro', '....orro', '....oyro', '....orro', '.....oo.'] },
  sw_whistle: { anchor: 'neck', dx: -3, dy: -1, colors: { o: '#4a3330', s: '#c8d0dc', l: '#ffffff', r: '#e84a5f' },
    map: ['r.....r', '.r...r.', '..r.r..', '..ooo..', '.osslo.', '.ossso.', '..ooo..'] },
  sw_chef_scarf: { anchor: 'neck', dx: -4, dy: -1, colors: { o: '#4a3330', r: '#e84a5f', w: '#ffffff' },
    map: ['orrwrrwro', '.orrrrro.', '..orwro..', '...oro...', '....o....'] },
  sw_star_necklace: { anchor: 'neck', dx: -3, dy: -1, colors: { o: '#b8860b', y: '#ffd23f', w: '#ffffff', p: '#ff6fae' },
    map: ['opopopo', '...o...', '..oyo..', 'ooyyyoo', '.oywyo.', '.oyoyo.', '.o...o.'] },
  sw_binoculars: { anchor: 'neck', dx: -3, dy: -1, colors: { o: '#2b2b3a', k: '#4a4a5a', c: '#8fd8ff' },
    map: ['o.....o', '.o...o.', '..o.o..', 'ooooooo', 'okkokko', 'ockocko', 'ooo.ooo'] },
  hw_bat_bow: { anchor: 'neck', dx: -4, dy: -1, colors: { o: '#2b2340', k: '#4a3a6a', r: '#e84a5f' },
    map: ['oo.....oo', 'okoo.ooko', 'okkkrkkko', '.okkokko.', '..o...o..'] },
  xm_holly: { anchor: 'neck', dx: -4, dy: -1, colors: { o: '#2f6b2a', g: '#3fa34d', r: '#e84a5f' },
    map: ['ogg.r.ggo', '.ggrrrgg.', '..o.r.o..'] },
  xm_bell: { anchor: 'neck', dx: -3, dy: -1, colors: { o: '#8a5a00', r: '#e84a5f', y: '#ffd23f', l: '#fff3a0' },
    map: ['rrrrrrr', '...r...', '..ooo..', '.oyyyo.', '.oylyo.', 'oyyyyyo', 'ooooooo', '...o...'] },
  sw_lei: { anchor: 'neck', dx: -3, dy: -1, colors: { o: '#4a3330', p: '#ff7fa8', y: '#ffe066', b: '#6ecbff', r: '#ff9f43' },
    map: ['opoyobo', 'oyoroyo', '.opobo.', '..oro..'] },
  sw_jewel: { anchor: 'neck', dx: -4, dy: -1, colors: { o: '#4a3330', y: '#ffd23f', r: '#e8264a', l: '#ff8fa3' },
    map: ['oyoyoyoyo', '.oyoyoyo.', '...orro..', '...olro..', '....oo...'] },
  sw_school_tie: { anchor: 'neck', dx: -3, dy: -1, colors: { o: '#4a3330', w: '#ffffff', b: '#2f4f9f', l: '#ffd23f' },
    map: ['owwowwo', '.owbwo.', '..obo..', '.obbbo.', '.oblbo.', '.obbbo.', '..obo..', '...o...'] },
  sw_daisy: { anchor: 'neck', dx: -4, dy: -1, colors: { o: '#4a3330', w: '#ffffff', y: '#ffd23f', g: '#6cc070' },
    map: ['owowowowo', '.oyogoyo.', '..owowo..'] },
  sw_party_mask: { anchor: 'eye', dx: -3, dy: -1, colors: { o: '#4a3330', p: '#b07cff', y: '#ffd23f' },
    map: ['yooooo', 'op.ppo', 'opppo.', '.ooo..'] },
  sw_goggles: { anchor: 'eye', dx: -3, dy: -2, colors: { o: '#4a3330', k: '#ff9f43', c: '#7fd4ff', l: '#ffffff' },
    map: ['..oooo', 'kkocco', 'kkolco', '..oooo'] },
  sw_nerd: { anchor: 'eye', dx: -2, dy: -2, colors: { o: '#2f4f9f' },
    map: ['ooooo', 'o...o', 'o...o', 'ooooo'] },
  sw_visor: { anchor: 'eye', dx: -3, dy: -2, colors: { o: '#4a4a6a', c: '#8fe3ff', l: '#ffffff' },
    map: ['oooooo', 'olcccc', 'occccc', 'oooooo'] },
  // 스페셜 친구 전용 소품
  sp_cloud_pin: { anchor: 'head', dx: -5, dy: -6, colors: { o: '#8fa3c8', w: '#ffffff', l: '#dff1ff', y: '#ffe066' },
    map: ['...oooo....', '..owwwwo.o.', '.owwlwwwowo', 'owwwwwwwwwo', 'owlwwwwlwwo', '.oooooooooo.'] },
  sp_heart_locket: { anchor: 'neck', dx: -4, dy: -1, colors: { o: '#4a3330', y: '#ffd23f', r: '#ff4d6d', l: '#ffb3c1' },
    map: ['oyoyoyoyo', '..oyoyo..', '.oo.ooo..', 'orlorrro.', 'orrrrrro.', '.orrrro..', '..orro...', '...oo....'] },
  sp_explorer_hat: { anchor: 'head', dx: -7, dy: -6, colors: { o: '#4a3330', k: '#c9a26b', d: '#a07a45', b: '#6b4a33' },
    map: ['....ooooooo....', '...okkkkkkko...', '...okkkkkkko...', '...obbbbbbbo...', 'ooodkkkkkkkdooo', 'okkkkkkkkkkkkko', 'ooooooooooooooo'] },
  sp_captain_cap: { anchor: 'head', dx: -6, dy: -6, colors: { o: '#1e1e28', n: '#2f4f9f', l: '#5b7fd6', y: '#ffd23f', w: '#ffffff' },
    map: ['..ooooooooo..', '.onnnnnnnnno.', '.onnnyyynnno.', '.onnnnynnnno.', '.owwwwwwwwwo.', 'ooooooooooooo', '..........ooo'] },
  sp_jelly_pin: { anchor: 'head', dx: -4, dy: -7, colors: { o: '#8a4a5a', p: '#ff9fbf', l: '#ffd6e4', w: '#ffffff' },
    map: ['.o.o.o.', 'opopopo', '.o.o.o.', '.ooooo.', 'oplwppo', 'opppppo', '.ooooo.'] },
  sp_propeller_hat: { anchor: 'head', dx: -5, dy: -9, colors: { o: '#4a3330', r: '#ff5d7a', y: '#ffe066', b: '#5bc0ff', g: '#6cc070' },
    map: ['rrrr.o.bbbb', '....ooo....', '.....o.....', '...ooooo...', '..oryrbgo..', '.orrybbggo.', 'ooooooooooo'] },
  // 훈련 마스터 자격증 선물
  tr_grad_cap: { anchor: 'head', dx: -7, dy: -6, colors: { o: '#1e1e28', k: '#33334a', l: '#4a4a66', y: '#ffd23f' },
    map: ['......o......', '....ookoo....', '..ookkkkkoo..', 'ookkkklkkkkoo', '..ookkkkkoo.y', '....okkko...y', '....ooooo..yy'] },
  tr_headband: { anchor: 'head', dx: -6, dy: -3, colors: { o: '#4a3330', r: '#e84a5f', w: '#ffffff', y: '#ffd23f' },
    map: ['ooooooooooooo', 'orrrrwywrrrro', 'ooooooooooooo', '..........oro', '..........oro', '...........o.'] },
  tr_detective_hat: { anchor: 'head', dx: -7, dy: -6, colors: { o: '#4a3330', b: '#a86b3a', l: '#c98a4b', d: '#6b4a33' },
    map: ['....ooooo....', '..oobbbbboo..', '.oblbbbbbbbo.', '.obbbbbbbbbo.', '.odddddddddo.', 'obbbbbbbbbbbo', 'ooooooooooooo'] },
  tr_star_shades: { anchor: 'eye', dx: -3, dy: -3, colors: { o: '#4a3330', p: '#ff5d9e', l: '#ffc2d6', y: '#ffd23f' },
    map: ['...o...', '..opo..', 'ooplpoo', '.opppo.', '.oo.oo.'] },
  tr_heart_scarf: { anchor: 'neck', dx: -3, dy: -1, colors: { o: '#4a3330', p: '#ff7fa8', l: '#ffc2d6', r: '#e8264a' },
    map: ['oppppppo', 'oplplplo', 'oppppppo', '.orro.oo', 'orrrro..', '.orro...', '..oo....'] },
  tr_rainbow_medal: { anchor: 'neck', dx: -4, dy: -1, colors: { o: '#4a3330', r: '#ff6f91', y: '#ffe066', g: '#6cc070', b: '#5b8cff', v: '#b07cff', w: '#ffffff' },
    map: ['or.....bo', '.oy...vo.', '..og.go..', '...ooo...', '..oyyyo..', '.oyrwbyo.', '.oygvgyo.', '..oyyyo..', '...ooo...'] },
};

// 정면 모습일 때 모양이 달라지는 액세서리 (안경은 두 눈에 씌워요)
ACCESSORIES.tr_star_crown = ACCESSORIES.crown; // 런웨이 별 왕관 (예전 화면은 왕관 그림)

const FRONT_ACC = {
  star_glasses: { dx: -6, dy: -3, map: ['..y.......y..', '.yyy.....yyy.', 'yycyyoooyycyy', '.ycy.....ycy.', 'y...y...y...y'] },
  sunglasses: { dx: -6, dy: -2, map: ['ooooooooooooo', 'oggwgoooggwgo', 'ogggo...ogggo', '.ooo.....ooo.'] },
  round_glasses: { dx: -6, dy: -2, map: ['.ooo....ooo.', 'o...oooo...o', 'o...o..o...o', '.ooo....ooo.'] },
  heart_glasses: { dx: -6, dy: -2, map: ['.o.o....o.o.', 'orproooorpro', 'orrro..orrro', '.oro....oro.', '..o......o..'] },
  tr_star_shades: { dx: -7, dy: -3, map: ['...o......o....', '..opo....opo...', 'ooplpooooplpoo.', '.opppo..opppo..', '.oo.oo..oo.oo..'] },
  // 패션쇼 의상실
  sw_party_mask: { dx: -7, dy: -2, map: ['y.ooooooooooo.y', '.op..ppppp..po.', '.opppppppppppo.', '..ooooo.ooooo..'] },
  sw_goggles: { dx: -7, dy: -2, map: ['..oooo...oooo..', 'kkoccoooooccokk', 'kkolco...olcokk', '..oooo...oooo..'] },
  sw_nerd: { dx: -6, dy: -2, map: ['oooooo.oooooo', 'o....ooo....o', 'o....o.o....o', 'oooooo.oooooo'] },
  sw_visor: { dx: -7, dy: -2, map: ['ooooooooooooooo', 'olccccccccccclo', 'occccccccccccco', 'ooooooooooooooo'] },
};


// ---------- 옷 · 코스튬 (몸) ----------
// base: 옷 색, pat: 무늬, 그 밖에 치마·망토·날개·등지느러미·등뼈 같은 모양을 더해요
export const OUTFITS = {
  body_stripe: { base: '#5b8cff', pat: 'stripe', pc: '#ffffff' },
  body_hoodie: { base: '#ffb3c9', pat: 'plain', pocket: '#ff8fb1', trim: '#ff8fb1' },
  body_raincoat: { base: '#ffd23f', pat: 'plain', buttons: '#c98a00', trim: '#ffe98a' },
  body_overall: { base: '#5a86c8', pat: 'overall', pc: '#fff6e6', buttons: '#ffd23f' },
  body_sweater: { base: '#e84a5f', pat: 'knit', pc: '#ffffff', trim: '#ffffff' },
  body_dress: { base: '#ffe3ef', pat: 'dots', pc: '#ff6f91', skirt: '#ffc2d3' },
  body_tutu: { base: '#ffc2d3', pat: 'plain', skirt: '#fff0f6', tutu: true },
  body_hanbok: { base: '#ffe066', pat: 'saekdong', skirt: '#e84a5f', trim: '#ffffff' },
  body_tuxedo: { base: '#2b2b3a', pat: 'tux', pc: '#ffffff', emblem: '#e84a5f' },
  body_princess: { base: '#c7a8ff', pat: 'plain', skirt: '#e3d4ff', tutu: true, emblem: '#ffd23f' },
  body_bee: { base: '#ffd23f', pat: 'band', pc: '#2b2b3a', wings: '#eaf6ff' },
  body_dino: { base: '#6cc070', pat: 'plain', belly: '#c9eea0', spikes: '#ffd23f' },
  body_ladybug: { base: '#e84a5f', pat: 'bigdots', pc: '#2b2b3a' },
  body_shark: { base: '#7f9ab8', pat: 'plain', belly: '#ffffff', fin: '#6c86a5' },
  body_hero: { base: '#5b8cff', pat: 'plain', cape: '#e84a5f', emblem: '#ffd23f' },
  body_angel: { base: '#ffffff', pat: 'plain', trim: '#ffe066', wings: '#ffffff' },
  body_santa: { base: '#e84a5f', pat: 'plain', trim: '#ffffff', belt: '#2b2b3a' },
  body_witch: { base: '#6a4fb1', pat: 'plain', cape: '#3d2f6b', emblem: '#ffe066' },
  // 패션쇼 무대 전용
  sw_picnic_dress: { base: '#ffffff', pat: 'check', pc: '#e84a5f', skirt: '#ff9fb8' },
  sw_party_suit: { base: '#b07cff', pat: 'dots', pc: '#ffe066', emblem: '#ff6f91' },
  sw_winter_coat: { base: '#e07a5f', pat: 'plain', trim: '#ffffff', buttons: '#6b3f2a' },
  sw_sailor_suit: { base: '#ffffff', pat: 'sailor', pc: '#3f6fd8', emblem: '#e84a5f' },
  sw_royal_gown: { base: '#e84a5f', pat: 'plain', skirt: '#ffd23f', cape: '#8a2be2', emblem: '#ffffff' },
  sw_school_uniform: { base: '#2f4a7a', pat: 'tux', pc: '#ffffff', emblem: '#e84a5f', skirt: '#4a6b9a' },
  sw_flower_dress: { base: '#c9eea0', pat: 'dots', pc: '#ff9fc4', skirt: '#ffe3ef', tutu: true },
  sw_space_suit: { base: '#e3e9f2', pat: 'plain', belt: '#5b8cff', emblem: '#e84a5f', buttons: '#ffd23f' },
  sw_rain_frog: { base: '#6cc070', pat: 'plain', buttons: '#ffd23f', trim: '#c9eea0' },
  sw_jersey: { base: '#5b8cff', pat: 'band', pc: '#ffffff', emblem: '#ffd23f' },
  sw_apron: { base: '#ffffff', pat: 'plain', pocket: '#ff9fb8', trim: '#e84a5f' },
  sw_pirate_coat: { base: '#b0303c', pat: 'plain', belt: '#2b2b3a', buttons: '#ffd23f', trim: '#ffd23f' },
  sw_idol_dress: { base: '#ff9fd6', pat: 'dots', pc: '#ffffff', skirt: '#c7a8ff', tutu: true, emblem: '#ffe066' },
  sw_safari_vest: { base: '#c9a26b', pat: 'plain', pocket: '#a07a45', belt: '#6b4a33' },
  // 🎃 할로윈
  hw_ghost: { base: '#eef0ff', pat: 'dots', pc: '#c9cff0', skirt: '#dfe3fa', tutu: true, emblem: '#4a4a6a' },
  hw_pumpkin_suit: { base: '#ff8a1f', pat: 'band', pc: '#e66d10', emblem: '#3fa34d' },
  hw_vampire: { base: '#2b2b3a', pat: 'tux', pc: '#ffffff', cape: '#b0303c', emblem: '#e84a5f' },
  hw_skeleton: { base: '#2b2b3a', pat: 'stripe', pc: '#f4f0e6' },
  hw_bat: { base: '#4a3a6a', pat: 'plain', wings: '#3a2f4a', belly: '#8a7aa8' },
  // 🎄 크리스마스
  xm_elf: { base: '#3fa34d', pat: 'plain', trim: '#e84a5f', belt: '#2b2b3a', buttons: '#ffd23f' },
  xm_tree: { base: '#2f8f4a', pat: 'dots', pc: '#ff5d7a', trim: '#ffd23f', emblem: '#ffe066' },
  xm_rudolph: { base: '#a0683a', pat: 'plain', belly: '#e8c8a0', emblem: '#e84a5f' },
  xm_snowman: { base: '#ffffff', pat: 'plain', buttons: '#2b2b3a', belt: '#e84a5f' },
  xm_sweater: { base: '#d93a4a', pat: 'knit', pc: '#ffffff', trim: '#3fa34d' },
};
const SAEKDONG = ['#e84a5f', '#ffd23f', '#6cc070', '#5b8cff', '#ffffff', '#ff9fc4'];

function addColor(grid, key, c) { grid.pal[key] = c; grid.pal[`${key}S`] = shade(c, -26); grid.pal[`${key}L`] = shade(c, 16); }

// region: 옷을 입힐 몸통 픽셀, box: { cx, cy, rx, ry, front }
function paintOutfit(grid, region, o, box) {
  addColor(grid, 'cl', o.base);
  grid.paint(region, 'cl', { outline: false });
  const { cx, cy, rx, ry } = box;
  for (let y = 0; y < grid.h; y++) {
    for (let x = 0; x < grid.w; x++) {
      if (!region.has(x, y)) continue;
      let c = null;
      if (o.pat === 'stripe' && y % 3 === 0) c = o.pc;
      else if (o.pat === 'knit' && ((x + (y % 2 ? 1 : 0)) % 4 === 0) && y % 2) c = o.pc;
      else if (o.pat === 'dots' && x % 4 === 1 && y % 3 === 1) c = o.pc;
      else if (o.pat === 'bigdots' && x % 6 < 2 && (y + (Math.floor(x / 6) % 2) * 2) % 5 < 2) c = o.pc;
      else if (o.pat === 'band' && Math.floor((box.front ? y : x) / 3) % 2) c = o.pc;
      else if (o.pat === 'saekdong') c = SAEKDONG[Math.floor((box.front ? y : x) / 2) % SAEKDONG.length];
      else if (o.pat === 'overall' && y < cy - 1) c = o.pc;
      else if (o.pat === 'check' && (Math.floor(x / 2) + Math.floor(y / 2)) % 2) c = o.pc;
      else if (o.pat === 'sailor' && (y < cy - ry * 0.4 || Math.abs(y - (cy + ry * 0.4)) < 1)) c = o.pc;
      else if (o.pat === 'tux' && (box.front ? Math.abs(x - cx) < 2.5 : x > cx + rx * 0.35)) c = o.pc;
      if (o.belly && y > cy + ry * 0.2) c = o.belly;
      if (o.belt && Math.abs(y - (cy + 1)) < 1) c = o.belt;
      if (o.trim && !region.has(x, y + 1)) c = o.trim;
      if (c) grid.set(x, y, c);
    }
  }
  // 작은 장식: 단추·주머니·가슴 엠블럼
  const chestX = box.front ? Math.round(cx) : Math.round(cx + rx * 0.55); const chestY = Math.round(cy - (box.front ? 1 : 0));
  if (o.buttons) for (let i = 0; i < 2; i++) if (region.has(chestX, chestY - 1 + i * 3)) grid.set(chestX, chestY - 1 + i * 3, o.buttons);
  if (o.pocket && region.has(chestX - 1, chestY + 2)) { grid.set(chestX - 1, chestY + 2, o.pocket); grid.set(chestX, chestY + 2, o.pocket); grid.set(chestX + 1, chestY + 2, o.pocket); }
  if (o.emblem) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (region.has(chestX + dx, chestY + dy)) grid.set(chestX + dx, chestY + dy, o.emblem);
  if (o.pat === 'overall') for (const dx of box.front ? [-3, 3] : [0]) for (let y = Math.round(cy - ry); y < cy; y++) if (region.has(Math.round(cx + dx + (box.front ? 0 : rx * 0.3)), y)) grid.set(Math.round(cx + dx + (box.front ? 0 : rx * 0.3)), y, o.base);
}

// 옷 모양 더하기 (치마·망토·날개·등지느러미·등뼈)
function outfitShapes(grid, o, box, bodyMask, when) {
  const { cx, cy, rx, ry, front } = box;
  if (when === 'behind') {
    if (o.wings) {
      addColor(grid, 'wg', o.wings);
      const w = grid.mask();
      if (front) w.ellipse(cx - rx - 2, cy - ry * 0.5, 4, 5).ellipse(cx + rx + 2, cy - ry * 0.5, 4, 5);
      else w.ellipse(cx - 3, cy - ry - 3, 5, 4).ellipse(cx + 2, cy - ry - 4, 4, 3);
      grid.paint(w, 'wg');
    }
    if (o.cape && front) { addColor(grid, 'ca', o.cape); grid.paint(grid.mask().ellipse(cx, cy + 1, rx + 2.5, ry + 1.5), 'ca'); }
    return;
  }
  if (o.skirt) {
    addColor(grid, 'sk', o.skirt);
    const sk = grid.mask();
    const sy = cy + ry * 0.55;
    sk.ellipse(cx, sy, rx + (front ? 2.5 : 1.5), Math.max(2.5, ry * 0.5));
    if (o.tutu) sk.bumps(cx, sy, rx + (front ? 2.5 : 1.5), Math.max(2.5, ry * 0.5), 12, 1.4);
    grid.paint(sk, 'sk');
    if (o.tutu) for (let x = Math.round(cx - rx); x <= cx + rx; x += 3) grid.set(x, Math.round(sy), '#ffffff');
  }
  if (o.cape && !front) {
    addColor(grid, 'ca', o.cape);
    const c = grid.mask();
    c.tri(cx + rx * 0.7, cy - ry, cx - rx - 4, cy - ry * 0.2, cx - rx - 2, cy + ry * 0.8).tri(cx + rx * 0.7, cy - ry, cx + rx * 0.2, cy - ry * 0.2, cx - rx - 2, cy + ry * 0.8);
    grid.paint(c, 'ca');
  }
  if (o.cape && front) { // 망토 매듭
    grid.set(Math.round(cx) - 1, Math.round(cy - ry) + 1, o.emblem ?? '#ffd23f'); grid.set(Math.round(cx), Math.round(cy - ry) + 1, o.emblem ?? '#ffd23f');
  }
  if ((o.spikes || o.fin) && !front) {
    const top = (x) => { for (let y = 0; y < grid.h; y++) if (bodyMask.has(x, y)) return y; return null; };
    const m = grid.mask();
    if (o.spikes) {
      for (let x = Math.round(cx - rx + 3); x <= cx + rx - 4; x += 4) { const t = top(x); if (t !== null) m.tri(x - 2, t + 1, x + 2, t + 1, x, t - 3); }
      addColor(grid, 'sp', o.spikes); grid.paint(m, 'sp');
    } else {
      const x = Math.round(cx - 1); const t = top(x);
      if (t !== null) m.tri(x - 4, t + 1, x + 3, t + 1, x - 2, t - 6);
      addColor(grid, 'fn', o.fin); grid.paint(m, 'fn');
    }
  }
  if (o.wings && front) { /* 앞모습 날개는 몸 뒤에서 이미 그렸어요 */ }
}

// ---------- 강아지 그리기 ----------
const STAGE_GEO = [
  { headR: 7.5, bodyRx: 7.5, bodyRy: 5, leg: 3 },
  { headR: 8, bodyRx: 9.5, bodyRy: 6, leg: 4 },
  { headR: 8.5, bodyRx: 11.5, bodyRy: 7, leg: 6 },
];
const SNOUT = { tiny: 2, short: 3, normal: 4, long: 5 };

// 스페셜 캐릭터 몸집: mini = 다 자라도 아기만 하게, small = 한 단계 작게, big = 훨씬 크게
function geoFor(b, stage) {
  if (b.geo === 'mini') return { headR: 7, bodyRx: 7, bodyRy: 4.5, leg: 2.5 };
  if (b.geo === 'small') return { ...STAGE_GEO[Math.max(0, stage - 1)] };
  const g = { ...STAGE_GEO[stage] };
  if (b.geo === 'big') { g.headR += 1; g.bodyRx += 2.5; g.bodyRy += 1.5; g.leg += 1; }
  return g;
}

// 요크셔테리어 삼형제의 머리 리본 (모자를 쓰면 모자가 보여요)
function drawTopknot(grid, b, anchor, opts) {
  if (!b.topknot || opts.equip?.head) return;
  stamp(grid, ['oo...oo', 'oxo.oxo', 'oxlolxo', 'oxo.oxo', 'oo...oo'], { o: '#4a3330', x: b.topknot, l: '#ffffff' }, anchor.x - 3, anchor.y - 4);
}

function dogPalette(b) {
  const acc = b.accent ?? b.fur;
  return {
    ...BASE_PALETTE,
    fur: b.fur, furS: b.furShade, furL: b.furLight,
    far: b.furShade, farS: shade(b.furShade, -22), farL: b.furShade,
    ear: b.furShade, earS: shade(b.furShade, -20), earL: b.fur,
    acc, accS: shade(acc, -26), accL: shade(acc, 14),
    ...(b.eyeColor ? { eye: b.eyeColor } : {}),
    ...(b.earColor ? { ear: b.earColor, earS: shade(b.earColor, -18), earL: shade(b.earColor, 14) } : {}),
    mask: b.maskColor ?? '#3d3431', maskS: shade(b.maskColor ?? '#3d3431', -14), maskL: shade(b.maskColor ?? '#3d3431', 14),
    spot: b.spotColor ?? '#2d2a2e',
    sad: b.saddleColor ?? '#3a2c25', sadS: shade(b.saddleColor ?? '#3a2c25', -14), sadL: shade(b.saddleColor ?? '#3a2c25', 18),
  };
}

// ---------- 무늬 ----------
// 마스크 m 안쪽만 남겨요 (몸 밖으로 무늬가 삐져나가지 않게)
function clip(m, inside) { for (let i = 0; i < m.d.length; i++) if (m.d[i] && !inside.d[i]) m.d[i] = 0; return m; }

// 점박이(달마시안): 털 픽셀 위에 동글동글한 까만 점을 콕콕
const FUR_KEYS = new Set(['fur', 'furS', 'furL', 'far', 'farS', 'farL']);
function paintSpots(grid, keepOut = []) {
  const { w, h } = grid;
  const centers = [];
  for (let y = 1; y < h - 3; y++) {
    for (let x = 1; x < w - 1; x++) {
      const k = (x * 73 + y * 151 + ((x * y) % 7) * 29) % 23;
      if (k !== 0) continue;
      if (keepOut.some(([kx, ky]) => Math.abs(x - kx) <= 2 && Math.abs(y - ky) <= 2)) continue; // 눈·코 주변은 비워요
      centers.push([x, y, (x + y) % 3 === 0 ? 2 : 1]);
    }
  }
  for (const [cx, cy, r] of centers) {
    for (let j = 0; j < r + 1; j++) {
      for (let i = 0; i < r + 1; i++) {
        if (r === 2 && (i + j === 0 || i + j === 4 || (i === 2 && j === 0) || (i === 0 && j === 2))) continue;
        const x = cx + i; const y = cy + j;
        if (FUR_KEYS.has(grid.get(x, y))) grid.set(x, y, 'spot');
      }
    }
  }
}

// pose: stand | walk1 | walk2 | sit | lie | bow | paw | beg | front(정면)
// opts: { eyes: open|happy|closed|sad, mouth: closed|open|tongue, tail: 0|1, fluff: 0|1|2, equip }
export function buildDog(breedId, stage, pose = 'stand', opts = {}) {
  const b = breedOf(breedId) ?? BREEDS.bichon;
  if (pose === 'front') return buildDogFront(b, stage, opts);
  const g = geoFor(b, stage);
  if (b.legs === 'short') g.leg = Math.max(2, g.leg - 3);
  if (b.legs === 'long') g.leg += 1;
  if (b.legs === 'short') g.bodyRx += 1.5;
  if (b.bodyLong) g.bodyRx += 4; // 닥스훈트: 길쭉한 허리
  const fluff = Math.max(opts.fluff ?? 0, b.fluffBase ?? 0);
  const eyes = opts.eyes ?? 'open';
  const mouth = opts.mouth ?? 'closed';
  const grid = new Grid(DOG_W, DOG_H, dogPalette(b));
  const fuzzy = b.coat === 'curly' || b.coat === 'fluffy' || fluff > 0;
  const bumpR = b.coat === 'curly' ? 1.8 : 1.4;
  const extra = fluff * 0.6;

  const lying = pose === 'lie';
  const sitting = pose === 'sit' || pose === 'paw' || pose === 'beg';
  const bowing = pose === 'bow';

  // 몸통 위치
  let bcx = 19;
  let bcy = GROUND - g.leg - g.bodyRy + 2;
  let { bodyRx, bodyRy } = g;
  if (lying) bcy = GROUND - bodyRy + 1;
  if (sitting) { bodyRx -= 2; bodyRy += 1; bcy = GROUND - bodyRy - 1; bcx -= 1; }
  if (bowing) bcy -= 1;

  // 머리 위치
  let hcx = bcx + bodyRx - 1;
  let hcy = bcy - bodyRy - g.headR * 0.5 + 2;
  if (sitting) { hcx = bcx + bodyRx - 2; hcy -= 3; }
  if (pose === 'beg') { hcy -= 2; }
  if (lying) { hcx = bcx + bodyRx + 1; hcy = GROUND - g.headR + 1; }
  if (bowing) { hcx += 2; hcy += 5; }
  hcx += opts.headDx ?? 0;
  hcy += opts.headDy ?? 0;
  const headR = g.headR + (b.headFluff ? b.headFluff * 0.5 : 0);

  const legW = 3;
  const legTop = bcy + bodyRy - 3;
  const frontX = Math.round(bcx + bodyRx - 5);
  const backX = Math.round(bcx - bodyRx + 2);
  const phase = pose === 'walk1' ? 1 : pose === 'walk2' ? 2 : 0;
  const legColorBottom = b.accent && (b.legs === 'short' || b.tanHead || b.socks) ? 'acc' : null;
  const tanLegH = b.tanHead ? 4 : 2;

  const leg = (x, lift, far, len = null) => {
    const m = grid.mask();
    const bottom = GROUND - lift;
    const top = len ? bottom - len : legTop;
    m.rect(x, top, legW, bottom - top + 1);
    grid.paint(m, far ? 'far' : 'fur', { flat: false });
    if (legColorBottom && !far) {
      const s = grid.mask().rect(x, bottom - tanLegH + 1, legW, tanLegH);
      grid.paint(s, 'acc', { outline: false, flat: true });
    }
  };

  // 1) 뒤쪽 다리
  if (!lying && !sitting) {
    leg(frontX + 2, phase === 2 ? 1 : 0, true);
    leg(backX + 2, phase === 1 ? 1 : 0, true);
  }

  // 2) 꼬리
  const tailUp = opts.tail ? -1 : 0;
  const tx = bcx - bodyRx + 1;
  const ty = bcy - bodyRy + 2 + tailUp;
  {
    const m = grid.mask();
    if (b.tail === 'plume') {
      m.ellipse(tx - 2, ty - 2, 2.5 + extra, 3.5 + extra).ellipse(tx - 1, ty + 1, 2, 2);
      if (fuzzy) m.bumps(tx - 2, ty - 2, 2.5, 3.5, 5, 1.2);
    } else if (b.tail === 'curl') {
      m.ellipse(tx + 1, ty - 2, 3.5 + extra, 3 + extra);
    } else if (b.tail === 'pompom') {
      m.rect(tx - 2, ty - 1, 2, 3).ellipse(tx - 3, ty - 3, 2.5 + extra, 2.5 + extra);
    } else if (b.tail === 'whip') {
      // 가늘고 긴 꼬리 (살짝 위로 휘어요)
      const up = opts.tail ? 1 : 0;
      m.rect(tx - 3, ty, 3, 2).rect(tx - 5, ty - 1 - up, 3, 2).rect(tx - 6, ty - 3 - up, 2, 2);
    } else {
      m.ellipse(tx - 1, ty + 1, 2, 1.8);
    }
    if (!lying || b.tail !== 'curl') {
      grid.paint(m, 'fur', { texture: b.coat === 'curly' ? 'curly' : null });
      if (b.tailTip) {
        const tip = b.tail === 'whip' ? grid.mask().rect(tx - 6, ty - 4, 2, 2) : grid.mask().ellipse(tx - 3, ty - 4, 2, 2);
        grid.paint(clip(tip, m), 'acc', { outline: false, flat: true });
      }
    }
  }

  // 3) 몸통 (+포메 갈기)
  const outfit = OUTFITS[opts.equip?.body];
  const obox = { cx: bcx, cy: bcy, rx: bodyRx, ry: bodyRy, front: false };
  if (outfit) outfitShapes(grid, outfit, obox, null, 'behind');
  {
    const m = grid.mask().ellipse(bcx, bcy, bodyRx + extra * 0.5, bodyRy + extra * 0.5);
    if (sitting) m.ellipse(bcx - 3, GROUND - 3, 5, 3.5);
    if (b.coat === 'fluffy') {
      m.ellipse(hcx - 2, hcy + g.headR * 0.6, g.headR + 1 + extra, g.headR * 0.85 + extra);
      m.bumps(hcx - 2, hcy + g.headR * 0.6, g.headR + 1, g.headR * 0.85, 10, 1.6 + extra * 0.5, Math.PI * 0.2, Math.PI * 1.3);
    }
    if (fuzzy) m.bumps(bcx, bcy, bodyRx + extra * 0.5, bodyRy + extra * 0.5, 12 + fluff * 4, bumpR + extra * 0.5, Math.PI, Math.PI * 2.05);
    if (b.coat === 'silky' && !lying) {
      // 말티즈의 길게 늘어진 털
      const skirtTop = Math.round(bcy);
      for (let x = Math.round(bcx - bodyRx + 1); x <= Math.round(bcx + bodyRx - 1); x++) {
        const jag = (x % 3 === 0 ? 1 : 0) + (phase && x % 2 ? 1 : 0);
        m.rect(x, skirtTop, 1, GROUND - 1 - skirtTop - jag - (sitting ? 0 : 1));
      }
    }
    grid.paint(m, 'fur', { texture: b.coat === 'curly' ? 'curly' : b.coat === 'silky' ? 'silky' : null });
    if (b.accent && !lying) {
      const chest = grid.mask();
      chest.ellipse(bcx + bodyRx - 4, bcy + 2, 4, bodyRy - 2);
      for (let i = 0; i < chest.d.length; i++) {
        if (chest.d[i] && !m.d[i]) chest.d[i] = 0;
      }
      grid.paint(chest, 'acc', { outline: false });
    }
    // 비글: 등에 까만 안장 무늬
    if (b.pattern === 'saddle') {
      const sad = clip(grid.mask().ellipse(bcx - 1, bcy - bodyRy * 0.45, bodyRx * 0.75, bodyRy * 0.62), m);
      grid.paint(sad, 'sad', { outline: false });
    }
    // 보더콜리: 하얀 목도리
    if (b.pattern === 'collie' && !lying) {
      const collar = clip(grid.mask().ellipse(bcx + bodyRx - 2, bcy - 1, 3.5, bodyRy + 1), m);
      grid.paint(collar, 'acc', { outline: false });
    }
    // 👕 옷: 엉덩이 쪽 조금은 털이 보이게 남겨요
    if (outfit) {
      const region = grid.mask();
      for (let y = 0; y < grid.h; y++) for (let x = 0; x < grid.w; x++) if (m.has(x, y) && x > bcx - bodyRx * 0.72) region.set(x, y);
      paintOutfit(grid, region, outfit, obox);
      outfitShapes(grid, outfit, obox, m, 'over');
    }
  }

  // 4) 앞쪽 다리
  if (lying) {
    const m = grid.mask().rect(hcx - 2, GROUND - 2, 7, 3);
    grid.paint(m, 'fur');
  } else if (sitting) {
    const raise = pose === 'paw' ? 4 : pose === 'beg' ? 6 : 0;
    leg(frontX + 1, 0, true, GROUND - (bcy + 1));
    if (raise) {
      const m = grid.mask().rect(frontX + 4, bcy - raise + 1, 5, 3);
      grid.paint(m, 'fur');
    } else {
      leg(frontX + 3, 0, false, GROUND - (bcy + 1));
    }
  } else {
    const frontLen = bowing ? GROUND - legTop - 3 : null;
    leg(frontX, phase === 1 ? 1 : 0, false, frontLen ? frontLen + 1 : null);
    leg(backX, phase === 2 ? 1 : 0, false);
  }

  // 5) 뒤쪽 귀 (뾰족귀는 머리 뒤에 하나 더)
  const earBig = b.earScale ?? (b.ear === 'pointyBig' ? 1.4 : b.ear === 'pointySmall' ? 0.7 : 1);
  const pointy = b.ear.startsWith('pointy');
  if (pointy) {
    const m = grid.mask();
    const ex = hcx - 3; const ey = hcy - headR + 3;
    m.tri(ex - 4, ey + 1, ex + 1, ey, ex - 2, ey - 6 * earBig);
    grid.paint(m, b.tanHead ? 'accS' : 'ear', { flat: true });
  }

  // 6) 머리 + 주둥이
  const snoutLen = SNOUT[b.snout];
  const sx = hcx + headR - 2 + snoutLen / 2;
  const sy = hcy + 2.5;
  {
    const m = grid.mask().ellipse(hcx, hcy, headR + extra * 0.4, headR * 0.92 + extra * 0.4);
    m.ellipse(sx, sy, snoutLen / 2 + 1.5, 2.6);
    if (b.headFluff || fuzzy) {
      m.bumps(hcx - 0.5, hcy - 0.5, headR + extra * 0.4, headR * 0.9 + extra * 0.4, 9 + fluff * 3 + (b.headFluff ?? 0) * 3,
        bumpR + (b.headFluff ? 0.4 : 0) + extra * 0.4, Math.PI * 0.6, Math.PI * 2.1);
    }
    grid.paint(m, b.tanHead ? 'acc' : 'fur', { texture: b.coat === 'curly' ? 'curly' : b.tanHead ? 'silky' : null });
    if (b.accent) {
      // 주둥이와 볼의 밝은 털 (시바, 코기, 포메)
      const acc = grid.mask().ellipse(sx, sy + 0.5, snoutLen / 2 + 1, 2.2).ellipse(hcx + 2, hcy + headR * 0.55, headR * 0.6, headR * 0.35);
      for (let i = 0; i < acc.d.length; i++) if (acc.d[i] && !m.d[i]) acc.d[i] = 0;
      grid.paint(acc, 'acc', { outline: false });
    }
    // 허스키: 얼굴 아래쪽이 하얗고 눈썹 점이 있어요
    if (b.pattern === 'husky') {
      const face = clip(grid.mask().ellipse(hcx + 2.5, hcy + 2.5, headR * 0.8, headR * 0.55).ellipse(sx, sy + 0.5, snoutLen / 2 + 1.5, 2.4), m);
      grid.paint(face, 'acc', { outline: false });
      const bx = Math.round(hcx + headR * 0.35 + 0.5); const by = Math.round(hcy - 4);
      grid.set(bx, by, 'acc'); grid.set(bx + 1, by, 'acc');
    }
    // 퍼그: 까만 주둥이 마스크
    if (b.pattern === 'mask') {
      const mk = clip(grid.mask().ellipse(sx - 0.5, sy + 0.3, snoutLen / 2 + 2, 2.8), m);
      grid.paint(mk, 'mask', { outline: false });
    }
    // 보더콜리: 이마부터 코까지 하얀 줄 + 하얀 주둥이
    if (b.pattern === 'collie') {
      const blaze = clip(grid.mask().ellipse(sx, sy + 0.5, snoutLen / 2 + 1.2, 2.3).ellipse(hcx + headR * 0.55, hcy - headR * 0.35, 1.3, headR * 0.55), m);
      grid.paint(blaze, 'acc', { outline: false });
    }
  }

  // 7) 앞쪽 귀
  if (pointy) {
    const m = grid.mask();
    const ex = hcx; const ey = hcy - headR + 3;
    m.tri(ex - 4, ey + 1, ex + 2, ey + 1, ex - 1, ey - 6 * earBig);
    grid.paint(m, b.tanHead ? 'acc' : 'fur', { flat: true });
    grid.set(ex - 1, ey - 1, 'earIn');
    if (earBig > 0.9) { grid.set(ex - 1, ey - 2, 'earIn'); grid.set(ex - 2, ey, 'earIn'); grid.set(ex - 1, ey, 'earIn'); }
  } else if (b.ear !== 'hidden') {
    const m = grid.mask();
    const long = b.earLen ?? (b.ear === 'longSilky' ? 7 : b.ear === 'drop' ? 4.5 : 5);
    if (long <= 3) m.ellipse(hcx - 3.5, hcy - 3, 2.2, 2.2).rect(hcx - 5, hcy - 3, 2, 3); // 퍼그: 작게 접힌 귀
    else m.ellipse(hcx - 3, hcy + 1, (b.ear === 'drop' ? 2.6 : 3) + extra * 0.3, long);
    if (b.ear === 'longCurly') m.bumps(hcx - 3, hcy + 1, 3, long, 6, 1.4, 0, Math.PI * 2);
    grid.paint(m, 'ear', { texture: b.ear === 'longCurly' ? 'curly' : b.ear === 'longSilky' ? 'silky' : null });
  }

  // 8) 얼굴
  const ex = Math.round(hcx + headR * 0.35 + 0.5);
  const ey = Math.round(hcy - 1);
  if (eyes === 'happy') {
    grid.set(ex - 1, ey + 1, 'eye'); grid.set(ex, ey, 'eye'); grid.set(ex + 1, ey + 1, 'eye');
  } else if (eyes === 'closed') {
    grid.set(ex - 1, ey + 1, 'eye'); grid.set(ex, ey + 1, 'eye'); grid.set(ex + 1, ey + 1, 'eye');
  } else {
    for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) grid.set(ex + i - 1, ey + j - 1, 'eye');
    grid.set(ex - 1, ey - 1, 'white');
    if (eyes === 'sad') {
      grid.set(ex - 2, ey - 3, 'out'); grid.set(ex - 1, ey - 3, 'out'); grid.set(ex, ey - 2, 'out');
      grid.set(ex + 1, ey + 2, 'tear');
    }
  }
  const noseX = Math.round(sx + snoutLen / 2);
  const noseY = Math.round(sy - 2);
  grid.set(noseX, noseY, 'nose'); grid.set(noseX + 1, noseY, 'nose'); grid.set(noseX, noseY + 1, 'nose'); grid.set(noseX + 1, noseY + 1, 'nose');
  grid.set(ex + 1, ey + 3, 'pink'); grid.set(ex + 2, ey + 3, 'pink');
  if (mouth === 'open' || mouth === 'tongue') {
    grid.set(noseX - 1, noseY + 3, 'out'); grid.set(noseX, noseY + 3, 'out'); grid.set(noseX - 2, noseY + 2, 'out');
    grid.set(noseX - 1, noseY + 4, 'tongue'); grid.set(noseX, noseY + 4, 'tongue');
    if (mouth === 'tongue') grid.set(noseX, noseY + 5, 'tongue');
  } else {
    grid.set(noseX - 1, noseY + 3, 'out');
    if (b.smile) { grid.set(noseX - 2, noseY + 3, 'out'); grid.set(noseX - 3, noseY + 2, 'out'); }
  }
  if (b.pattern === 'spots') paintSpots(grid, [[ex, ey], [noseX, noseY]]);

  // 9) 액세서리
  const anchors = {
    head: { x: Math.round(hcx), y: Math.round(hcy - headR - (b.headFluff ? 1 : 0)) },
    neck: { x: Math.round(hcx - 2), y: Math.round(hcy + headR * 0.8) },
    eye: { x: ex, y: ey },
  };
  if (b.ear.startsWith('pointy')) anchors.head.y += 1;
  drawTopknot(grid, b, anchors.head, opts);
  for (const slot of ['neck', 'face', 'head']) {
    const id = opts.equip?.[slot];
    const acc = id && ACCESSORIES[id];
    if (!acc) continue;
    const a = anchors[acc.anchor];
    stamp(grid, acc.map, acc.colors, a.x + acc.dx, a.y + acc.dy);
  }

  // 10) 빗질 후 반짝이
  if (fluff >= 2) {
    grid.set(bcx - 4, bcy - bodyRy - 2, '#fff7a8');
    grid.set(hcx + 4, hcy - headR - 2, '#fff7a8');
    grid.set(bcx + 3, bcy - bodyRy - 3, '#ffffff');
  }

  return { grid, anchors, head: { x: hcx, y: hcy, r: headR }, body: { x: bcx, y: bcy } };
}


// 정면 모습: 화면을 바라보는 2등신 강아지 (좌우 대칭, 중심선 x = 24.5)
function buildDogFront(b, stage, opts) {
  const g = geoFor(b, stage);
  if (b.legs === 'short') g.leg = Math.max(2, g.leg - 3);
  if (b.legs === 'long') g.leg += 1;
  const fluff = Math.max(opts.fluff ?? 0, b.fluffBase ?? 0);
  const eyes = opts.eyes ?? 'open';
  const mouth = opts.mouth ?? 'closed';
  const grid = new Grid(DOG_W, DOG_H, dogPalette(b));
  const fuzzy = b.coat === 'curly' || b.coat === 'fluffy' || fluff > 0;
  const bumpR = b.coat === 'curly' ? 1.8 : 1.4;
  const extra = fluff * 0.6;
  const texture = b.coat === 'curly' ? 'curly' : b.coat === 'silky' ? 'silky' : null;
  const hcx = 24; // 왼쪽 눈 20~21, 오른쪽 눈 27~28
  const C = hcx + 0.5;
  const mirror = (x) => 2 * C - x;

  const bodyRx = g.bodyRy + 2.5 + (b.legs === 'short' ? 1 : 0) + extra * 0.5;
  const bodyRy = g.bodyRy + 1 + extra * 0.3;
  const bcy = GROUND - g.leg - bodyRy + 3;
  const headR = g.headR + (b.headFluff ? b.headFluff * 0.5 : 0);
  const hcy = Math.round(bcy - bodyRy - headR * 0.45 + 3 + (opts.headDy ?? 0));

  // 꼬리 (몸 뒤로 살짝 보여요, 살랑살랑)
  {
    const wag = opts.tail ? 2 : 0;
    const tx = C + bodyRx - 2 + wag;
    const ty = bcy - bodyRy + 1;
    const m = grid.mask();
    if (b.tail === 'plume') m.ellipse(tx + 1, ty - 2, 2.5 + extra, 3.5 + extra);
    else if (b.tail === 'curl') m.ellipse(tx, ty - 1, 3 + extra, 3 + extra);
    else if (b.tail === 'pompom') m.rect(tx - 1, ty - 1, 2, 3).ellipse(tx + 1, ty - 3, 2.5 + extra, 2.5 + extra);
    else if (b.tail === 'whip') m.rect(tx, ty - 1, 2, 3).rect(tx + 1, ty - 4, 2, 3).rect(tx + 2, ty - 6, 2, 2);
    else m.ellipse(tx, ty + 1, 2, 2);
    grid.paint(m, 'fur', { texture: b.coat === 'curly' ? 'curly' : null });
    if (b.tailTip) grid.paint(clip(b.tail === 'whip' ? grid.mask().rect(tx + 2, ty - 6, 2, 2) : grid.mask().ellipse(tx + 1, ty - 4, 2, 2), m), 'acc', { outline: false, flat: true });
  }

  // 뒷다리 (양옆)
  const legTop = Math.round(bcy + bodyRy - 4);
  for (const x of [Math.round(C - bodyRx + 1), Math.round(mirror(C - bodyRx + 1) - 3)]) {
    const m = grid.mask().rect(x, legTop, 3, GROUND - legTop + 1);
    grid.paint(m, 'far');
    if (b.tanHead) grid.paint(grid.mask().rect(x, GROUND - 3, 3, 4), 'accS', { outline: false, flat: true });
  }

  // 몸통 (+포메 갈기)
  let bodyMask;
  const outfit = OUTFITS[opts.equip?.body];
  const obox = { cx: C, cy: bcy, rx: bodyRx, ry: bodyRy, front: true };
  if (outfit) outfitShapes(grid, outfit, obox, null, 'behind');
  {
    const m = grid.mask().ellipse(C, bcy, bodyRx, bodyRy);
    if (fuzzy) m.bumps(C, bcy, bodyRx, bodyRy, 10 + fluff * 4, bumpR + extra * 0.5, 0, Math.PI);
    if (b.coat === 'fluffy') {
      m.ellipse(C, hcy + headR * 0.75, headR + 1.5 + extra, headR * 0.75 + extra);
      m.bumps(C, hcy + headR * 0.75, headR + 1.5 + extra, headR * 0.75 + extra, 12, 1.6 + extra * 0.5, 0, Math.PI);
    }
    grid.paint(m, 'fur', { texture });
    bodyMask = m;
    if (b.accent) {
      const chest = grid.mask().ellipse(C, bcy, bodyRx * 0.5, bodyRy * 0.85);
      if (b.pattern === 'collie') chest.ellipse(C, bcy - bodyRy + 1, bodyRx * 0.85, 2.5); // 하얀 목도리
      for (let i = 0; i < chest.d.length; i++) if (chest.d[i] && !m.d[i]) chest.d[i] = 0;
      grid.paint(chest, 'acc', { outline: false });
    }
    if (b.pattern === 'saddle') { // 비글: 어깨 너머로 보이는 까만 등
      const sad = clip(grid.mask().ellipse(C + bodyRx * 0.55, bcy - bodyRy * 0.3, bodyRx * 0.45, bodyRy * 0.6).ellipse(C - bodyRx * 0.55, bcy - bodyRy * 0.3, bodyRx * 0.45, bodyRy * 0.6), m);
      grid.paint(sad, 'sad', { outline: false });
    }
    if (outfit) { paintOutfit(grid, m, outfit, obox); outfitShapes(grid, outfit, obox, m, 'over'); }
  }

  // 앞다리
  const bottomAcc = b.accent && (b.legs === 'short' || b.tanHead || b.socks);
  const tanH = b.tanHead ? 4 : 2;
  for (const x of [hcx - 4, hcx + 2]) {
    const m = grid.mask().rect(x, legTop, 3, GROUND - legTop + 1);
    grid.paint(m, 'fur');
    if (bottomAcc) grid.paint(grid.mask().rect(x, GROUND - tanH + 1, 3, tanH), 'acc', { outline: false, flat: true });
  }

  // 말티즈의 길게 늘어진 털 (옷을 입으면 옷 속으로 쏙)
  if (b.coat === 'silky' && !outfit) {
    const m = grid.mask();
    const top = Math.round(bcy);
    for (let x = Math.round(C - bodyRx + 1); x <= Math.round(C + bodyRx - 1); x++) {
      m.rect(x, top, 1, GROUND - 1 - top - (x % 3 === 0 ? 1 : 0));
    }
    grid.paint(m, 'fur', { texture: 'silky' });
  }

  // 뾰족귀 (머리 뒤에서 솟아요)
  const earBig = b.earScale ?? (b.ear === 'pointyBig' ? 1.4 : b.ear === 'pointySmall' ? 0.7 : 1);
  const pointy = b.ear.startsWith('pointy');
  const earTip = [];
  if (pointy) {
    const big = Math.max(0, earBig - 1.2);
    const ax = C - headR + 1.5 - big * 3; const ay = hcy - headR + 5;
    const bx = C - 2.5; const by = hcy - headR + 1.5;
    const px = C - headR + 1 - big * 4; const py = hcy - headR - 5 * earBig + 1 + big * 2;
    const m = grid.mask().tri(ax, ay, bx, by, px, py).tri(mirror(ax), ay, mirror(bx), by, mirror(px), py);
    grid.paint(m, b.tanHead ? 'acc' : 'fur', { flat: true });
    earTip.push([Math.round(px + 1.5), Math.round(py + 3)]);
  }

  // 머리
  {
    const m = grid.mask().ellipse(C, hcy, headR + 0.5 + extra * 0.4, headR * 0.9 + extra * 0.4);
    if (b.headFluff || fuzzy) {
      m.bumps(C, hcy - 0.5, headR + 0.5 + extra * 0.4, headR * 0.9 + extra * 0.4, 9 + fluff * 3 + (b.headFluff ?? 0) * 3,
        bumpR + (b.headFluff ? 0.4 : 0) + extra * 0.4, Math.PI * 0.95, Math.PI * 2.05);
    }
    grid.paint(m, b.tanHead ? 'acc' : 'fur', { texture: b.coat === 'curly' ? 'curly' : b.tanHead ? 'silky' : null });
    // 얼굴 가운데는 매끈하게 (표정이 잘 보이도록)
    if (b.coat === 'curly') {
      const face = grid.mask().ellipse(C, hcy + 1, headR - 2.5, headR * 0.7 - 0.5);
      grid.paint(face, 'fur', { outline: false, flat: true });
    }
    // 주둥이
    const long = b.snout === 'long' ? 1 : 0;
    const muzzle = grid.mask().ellipse(C, hcy + 3, 3.5 + long, 2.6);
    grid.paint(muzzle, b.accent ? 'acc' : 'furL', { outline: false, flat: !b.accent });
    if (!b.accent) for (let x = hcx - 2; x <= hcx + 3; x++) grid.set(x, hcy + 5, 'furS');
    if (b.accent) {
      const cheeks = grid.mask().ellipse(C - 4.5, hcy + 3, 2.5, 2).ellipse(C + 4.5, hcy + 3, 2.5, 2);
      for (let i = 0; i < cheeks.d.length; i++) if (cheeks.d[i] && !m.d[i]) cheeks.d[i] = 0;
      grid.paint(cheeks, 'acc', { outline: false });
    }
    if (b.pattern === 'husky') { // 하얀 얼굴 + 이마 가운데 줄 + 눈썹 점
      const face = clip(grid.mask().ellipse(C, hcy + 2.5, headR - 1, headR * 0.6).rect(hcx, hcy - headR + 2, 2, headR), m);
      grid.paint(face, 'acc', { outline: false });
      for (const x of [hcx - 4, hcx + 3]) { grid.set(x, hcy - 4, 'acc'); grid.set(x + 1, hcy - 4, 'acc'); }
    }
    if (b.pattern === 'collie') { // 이마부터 코까지 하얀 줄
      grid.paint(clip(grid.mask().rect(hcx, hcy - headR + 1, 2, headR + 1), m), 'acc', { outline: false, flat: true });
    }
    if (b.pattern === 'mask') { // 퍼그: 까만 주둥이 + 눈가
      grid.paint(clip(grid.mask().ellipse(C, hcy + 3, 4.5, 3), m), 'mask', { outline: false });
    }
  }
  for (const [x, y] of earTip) {
    for (const [ex, ey] of [[x, y], [x, y + 1]]) {
      grid.set(ex, ey, 'earIn');
      grid.set(Math.round(mirror(ex + 0.5) - 0.5), ey, 'earIn');
    }
  }

  // 늘어진 귀 (양옆)
  if (!pointy && b.ear !== 'hidden') {
    const long = b.earLen ?? (b.ear === 'longSilky' ? 7 : b.ear === 'drop' ? 4.5 : 5);
    const ex = C - headR - 0.5;
    const m = grid.mask().ellipse(ex, hcy + 3, 2.5 + extra * 0.3, long).ellipse(mirror(ex), hcy + 3, 2.5 + extra * 0.3, long);
    if (b.ear === 'longCurly') m.bumps(ex, hcy + 3, 2.5, long, 6, 1.2).bumps(mirror(ex), hcy + 3, 2.5, long, 6, 1.2);
    grid.paint(m, 'ear', { texture: b.ear === 'longCurly' ? 'curly' : b.ear === 'longSilky' ? 'silky' : null });
  }

  // 눈, 코, 입, 볼터치
  const ey = hcy - 1;
  const eyeXs = [hcx - 4, hcx + 3];
  for (const x of eyeXs) {
    if (eyes === 'happy') {
      grid.set(x - 1, ey + 1, 'eye'); grid.set(x, ey, 'eye'); grid.set(x + 1, ey, 'eye'); grid.set(x + 2, ey + 1, 'eye');
    } else if (eyes === 'closed') {
      for (let i = -1; i <= 2; i++) grid.set(x + i, ey + 1, 'eye');
    } else {
      for (let j = -1; j <= 1; j++) for (let i = 0; i < 2; i++) grid.set(x + i, ey + j, 'eye');
      grid.set(x, ey - 1, 'white');
    }
  }
  if (eyes === 'sad') {
    const [lx, rx] = eyeXs;
    grid.set(lx - 1, ey - 2, 'out'); grid.set(lx, ey - 3, 'out'); grid.set(lx + 1, ey - 3, 'out');
    grid.set(rx, ey - 3, 'out'); grid.set(rx + 1, ey - 3, 'out'); grid.set(rx + 2, ey - 2, 'out');
    grid.set(lx, ey + 2, 'tear');
  }
  const ny = hcy + 1;
  grid.set(hcx, ny, 'nose'); grid.set(hcx + 1, ny, 'nose'); grid.set(hcx, ny + 1, 'nose'); grid.set(hcx + 1, ny + 1, 'nose');
  grid.set(hcx - 1, ny, 'nose'); grid.set(hcx + 2, ny, 'nose');
  grid.set(hcx - 2, ny + 2, 'out'); grid.set(hcx - 1, ny + 3, 'out'); grid.set(hcx, ny + 2, 'out');
  grid.set(hcx + 1, ny + 2, 'out'); grid.set(hcx + 2, ny + 3, 'out'); grid.set(hcx + 3, ny + 2, 'out');
  if (mouth === 'open' || mouth === 'tongue') {
    grid.set(hcx, ny + 3, 'tongue'); grid.set(hcx + 1, ny + 3, 'tongue');
    if (mouth === 'tongue') { grid.set(hcx, ny + 4, 'tongue'); grid.set(hcx + 1, ny + 4, 'tongue'); }
  }
  grid.set(eyeXs[0] - 2, ey + 3, 'pink'); grid.set(eyeXs[0] - 1, ey + 3, 'pink');
  grid.set(eyeXs[1] + 2, ey + 3, 'pink'); grid.set(eyeXs[1] + 3, ey + 3, 'pink');
  if (b.smile && mouth === 'closed') { grid.set(hcx - 3, ny + 1, 'out'); grid.set(hcx + 4, ny + 1, 'out'); }
  if (b.pattern === 'spots') paintSpots(grid, [[eyeXs[0], ey], [eyeXs[1], ey], [hcx, ny]]);

  // 액세서리
  const anchors = {
    head: { x: hcx + 1, y: Math.round(hcy - headR - (b.headFluff ? 1 : 0)) + (pointy ? 1 : 0) },
    neck: { x: hcx + 1, y: Math.round(hcy + headR * 0.85) },
    eye: { x: hcx, y: ey },
  };
  drawTopknot(grid, b, anchors.head, opts);
  for (const slot of ['neck', 'face', 'head']) {
    const id = opts.equip?.[slot];
    const acc = id && ACCESSORIES[id];
    if (!acc) continue;
    const variant = FRONT_ACC[id] ?? acc;
    const a = anchors[acc.anchor];
    stamp(grid, variant.map, acc.colors, a.x + variant.dx, a.y + variant.dy);
  }
  if (fluff >= 2) {
    grid.set(Math.round(C - bodyRx) - 1, bcy - 3, '#fff7a8');
    grid.set(Math.round(C + headR) + 2, hcy - headR, '#fff7a8');
    grid.set(hcx - 7, hcy - headR - 1, '#ffffff');
  }
  return { grid, anchors, head: { x: hcx, y: hcy, r: headR }, body: { x: C, y: bcy } };
}

const cache = new Map();

// 캔버스로 만든 강아지 스프라이트 (캐시)
export function dogSprite(breed, stage, pose, opts = {}) {
  const key = [breed, stage, pose, opts.eyes, opts.mouth, opts.tail, opts.fluff, opts.headDy, JSON.stringify(opts.equip ?? {})].join('|');
  let spr = cache.get(key);
  if (!spr) {
    const built = buildDog(breed, stage, pose, opts);
    const c = document.createElement('canvas');
    c.width = DOG_W; c.height = DOG_H;
    built.grid.draw(c.getContext('2d'));
    spr = { canvas: c, anchors: built.anchors, head: built.head };
    cache.set(key, spr);
    if (cache.size > 600) cache.delete(cache.keys().next().value);
  }
  return spr;
}

// 정적인 초상화 (심리테스트 결과, 친구 목록 등) → dataURL
export function dogPortrait(breed, stage, opts = {}, pose = 'front') {
  const spr = dogSprite(breed, stage, pose, { eyes: 'happy', mouth: 'tongue', ...opts });
  return spr.canvas.toDataURL();
}

// ---------- 스티커 & 아이콘 (12x12) ----------
export const ICONS = {
  poop: { colors: { o: '#4a3330', b: '#9a5b2e', l: '#c47f45', w: '#ffffff', p: '#ff9fb8' },
    map: ['....oo....', '...olbo...', '..obbbbo..', '..oooooo..', '.olbbbbbo.', '.obwobwoo.', 'oolbbbbboo', 'obbpbbpbbo', '.oooooooo.'] },
  bus: { colors: { o: '#4a3330', y: '#ffd23f', d: '#e0a800', w: '#bfe6ff', r: '#ff5d7a', g: '#5a4a48' },
    map: ['.oooooooooo.', 'oyyyyyyyyyyo', 'oywwoywwoywo', 'oywwoywwoywo', 'oyyyyyyyyyyo', 'orrrrrrrrrro', 'oyyyyyyyyyyo', 'oddddddddddo', '.oggo..oggo.', '..oo....oo..'] },
  hourglass: { colors: { o: '#4a3330', b: '#b9773f', s: '#ffd23f', w: '#e8f6ff', l: '#fff4b8' },
    map: ['obbbbbbbbo', '.owwwwwwo.', '.oslsssso.', '..osssso..', '...osso...', '...owso...', '..owwsso..', '.owwssslo.', '.osssssso.', 'obbbbbbbbo'] },
  mail: { colors: { o: '#4a3330', w: '#fffaf0', l: '#f0dcc0', r: '#ff5d7a' },
    map: ['oooooooooooo', 'oowwwwwwwwoo', 'owowwwwwwowo', 'owwowwwwowwo', 'owwwwrrwwwwo', 'owwwrrrrwwwo', 'owwwwrrwwwwo', 'owwwwwwwwwwo', 'ollllllllllo', 'oooooooooooo'] },
  medal: { colors: { o: '#4a3330', b: '#5b8cff', r: '#ff5d7a', y: '#ffd23f', d: '#e0a800', w: '#fffbe0' },
    map: ['.obbo.orro.', '.obbo.orro.', '..obborro..', '...obrro...', '...ooooo...', '..oyyyyyo..', '.oyywyyyyo.', '.oywyyyydo.', '.oyyyyyydo.', '..oyyyddo..', '...ooooo...'] },
  book: { colors: { o: '#4a3330', g: '#6cc070', d: '#3f8f3a', w: '#fffaf0', y: '#ffd23f' },
    map: ['.oooooooooo.', 'oggggooggggo', 'oggygooggggo', 'ogyyyooggggo', 'oggygooggggo', 'oggggooggggo', 'oggggooggggo', 'oddddooddddo', 'owwwwoowwwwo', '.oooooooooo.'] },
  heart: { colors: { o: '#4a3330', r: '#ff5d7a', l: '#ffb3c1', w: '#ffffff' },
    map: ['.oo...oo..', 'orro.orro.', 'owlrorrrro', 'olrrrrrrro', 'orrrrrrrro', '.orrrrrro.', '..orrrro..', '...orro...', '....oo....'] },
  laugh: { colors: { o: '#4a3330', y: '#ffd54f', d: '#f0b429', r: '#ff6f8a', p: '#ff9fb2' },
    map: ['...oooo...', '..oyyyyo..', '.oyyyyyyo.', 'oyo.yyo.yo', 'oyyyyyyyyo', 'opyooooypo', 'oyyorroyyo', '.oyyooyyo.', '..oyyyyo..', '...oooo...'] },
  sweat: { colors: { o: '#2f6f9f', b: '#7cc7ff', w: '#ffffff', l: '#bfe6ff' },
    map: ['....o.....', '...obo....', '...obo....', '..obbbo...', '.obwbbbo..', '.owlbbbo..', 'obllbbbbo.', 'obbbbbbbo.', '.obbbbbo..', '..ooooo...'] },
  sparkle: { colors: { o: '#b8860b', y: '#ffe066', w: '#ffffff' },
    map: ['....o.....', '...oyo....', '...oyo....', '.ooywyoo..', 'oyywwwyyo.', '.ooywyoo..', '...oyo..o.', '...oyo.oyo', '....o...o.'] },
  surprise: { colors: { o: '#4a3330', y: '#ffd54f', d: '#4a3330', w: '#ffffff' },
    map: ['...oooo...', '..oyyyyo..', '.oyyyyyyo.', 'oywoyywoyo', 'oyooyyooyo', 'oyyyyyyyyo', 'oyyyooyyyo', '.oyyooyyo.', '..oyyyyo..', '...oooo...'] },
  sleepy: { colors: { o: '#3d4a8a', b: '#8fa8ff', w: '#dfe6ff' },
    map: ['.....ooooo', '.....obbbo', '.......obo', '......obo.', '.oooooobbo', '.obbbbooooo', '....obo...', '...obo....', '..obbbbo..', '..oooooo..'] },
  tear: { colors: { o: '#4a3330', y: '#ffd54f', b: '#7cc7ff', w: '#ffffff' },
    map: ['...oooo...', '..oyyyyo..', '.oyyyyyyo.', 'oyooyyooyo', 'oybyyyybyo', 'oybyyyybyo', 'oyyyooyyyo', '.oyoyyoyo.', '..oyyyyo..', '...oooo...'] },
  note: { colors: { o: '#4a3330', p: '#b07cff', l: '#d8bfff' },
    map: ['....oooooo', '....oppppo', '....oooopo', '....o...po', '....o...po', '..ooo.oopo', '.oppo.oppo', '.oppo.oppo', '..oo...oo.'] },
  coin: { colors: { o: '#8a5a2b', w: '#fff8e7', l: '#ffffff', d: '#e8d5b0' },
    map: ['.oo......oo.', 'owlo....owwo', 'owwwoooowwwo', '.owwwwwwwwo.', 'owwwoooowddo', 'owdo....odwo', '.oo......oo.'] },
  food: { colors: { o: '#4a3330', r: '#e85d75', l: '#ff8fa3', b: '#b5651d', y: '#f2c078' },
    map: ['..........', '...ybyby..', '..ybybyby.', 'oooooooooo', 'orrlrrrrro', '.orrrrrro.', '..oooooo..'] },
  brush: { colors: { o: '#4a3330', w: '#c68642', l: '#e0a96d', g: '#dddddd', p: '#ff9fb2' },
    map: ['.oooooo...', 'ogogogo...', 'ogogogo...', 'oppppppo..', 'oppppppo..', '.oooowwo..', '....owwo..', '....owlo..', '....owwo..', '.....oo...'] },
  paw: { colors: { o: '#4a3330', p: '#ff9fb2', b: '#8b5e3c' },
    map: ['.oo...oo..', 'obbo.obbo.', 'obbo.obbo.', '.oo...oo..', '...ooo....', '..obbbo...', '.obbbbbo..', '.obbbbbo..', '..ooooo...'] },
  clover: { colors: { o: '#2f6b2a', g: '#57c05a', l: '#a8e08a' },
    map: ['.oo.oo.', 'ogloggo', 'ogggggo', '.ooooo.', 'ogggggo', 'oggoggo', '.oo.oo.', '...o...'] },
  camera: { colors: { o: '#4a3330', w: '#dfe6f0', g: '#5b8cff', l: '#bfe6ff', y: '#ffd23f' },
    map: ['..ooo.....', 'oooooooooo', 'owwwwwwwyo', 'owwooowwwo', 'owoglgowwo', 'owogggowwo', 'owwooowwwo', 'oooooooooo'] },
  rope: { colors: { o: '#4a3330', r: '#e84a5f', w: '#fff6e6' },
    map: ['ow......wo', 'ow......wo', 'or......ro', '.or....ro.', '.or....ro.', '..orrrro..', '...oooo...'] },
  sound: { colors: { o: '#4a3330', w: '#fff6e6', b: '#5bc0ff' },
    map: ['...o......', '..oo..b...', 'oooo...b..', 'owwo.b..b.', 'owwo..b.b.', 'owwo.b..b.', 'oooo...b..', '..oo..b...', '...o......'] },
  mute: { colors: { o: '#4a3330', w: '#fff6e6', r: '#e84a5f' },
    map: ['...o......', '..oo......', 'oooo.r...r', 'owwo..r.r.', 'owwo...r..', 'owwo..r.r.', 'oooo.r...r', '..oo......', '...o......'] },
  star: { colors: { o: '#b8860b', y: '#ffd23f', l: '#fff3a0' },
    map: ['....o.....', '...oyo....', 'oooylyooo.', 'oyyyyyyyo.', '.oyyyyyo..', '..oyyyo...', '.oyyoyyo..', '.oyo.oyo..', '.oo...oo..'] },
};

const iconCache = new Map();
export function iconCanvas(id, scale = 1) {
  const key = `${id}:${scale}`;
  if (iconCache.has(key)) return iconCache.get(key);
  const icon = ICONS[id];
  const w = Math.max(...icon.map.map((r) => r.length));
  const h = icon.map.length;
  const grid = new Grid(w, h, {});
  stamp(grid, icon.map, icon.colors, 0, 0);
  const c = document.createElement('canvas');
  c.width = w * scale; c.height = h * scale;
  const ctx = c.getContext('2d');
  ctx.scale(scale, scale);
  grid.draw(ctx);
  iconCache.set(key, c);
  return c;
}

export function iconURL(id, scale = 4) {
  return iconCanvas(id, scale).toDataURL();
}

// 포토부스 소품: 정면 모습용 그림을 캔버스로 (scale 1 = 게임 픽셀 크기)
const propCache = new Map();
export function propCanvas(id, scale = 1) {
  const key = `${id}:${scale}`;
  if (propCache.has(key)) return propCache.get(key);
  let map; let colors;
  if (ACCESSORIES[id]) { map = (FRONT_ACC[id] ?? ACCESSORIES[id]).map; colors = ACCESSORIES[id].colors; }
  else if (ICONS[id]) { map = ICONS[id].map; colors = ICONS[id].colors; }
  else return null;
  const w = Math.max(...map.map((r) => r.length));
  const grid = new Grid(w, map.length, {});
  stamp(grid, map, colors, 0, 0);
  const c = document.createElement('canvas');
  c.width = w * scale; c.height = map.length * scale;
  const ctx = c.getContext('2d');
  ctx.scale(scale, scale);
  grid.draw(ctx);
  propCache.set(key, c);
  return c;
}

// 소품이 강아지의 어디에 붙는지 (정면 기준): { anchor: head|neck|eye|null, dx, dy }
export function propFit(id) {
  const acc = ACCESSORIES[id];
  if (!acc) return { anchor: null, dx: 0, dy: 0 };
  const v = FRONT_ACC[id] ?? acc;
  return { anchor: acc.anchor, dx: v.dx, dy: v.dy };
}

// 액세서리 단독 미리보기 (상점)
export function accessoryURL(id, scale = 4) {
  // 옷은 하얀 비숑에게 입혀서 보여 줘요
  if (OUTFITS[id]) return dogPortrait('bichon', 1, { equip: { body: id } });
  const acc = ACCESSORIES[id];
  if (!acc) return null;
  const w = Math.max(...acc.map.map((r) => r.length));
  const grid = new Grid(w, acc.map.length, {});
  stamp(grid, acc.map, acc.colors, 0, 0);
  const c = document.createElement('canvas');
  c.width = w * scale; c.height = acc.map.length * scale;
  const ctx = c.getContext('2d');
  ctx.scale(scale, scale);
  grid.draw(ctx);
  return c.toDataURL();
}
