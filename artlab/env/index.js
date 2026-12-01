// 멍뭉고치 방 환경 — 모듈식 벡터 에셋 (브라우저 ES 모듈 / Node 공용, 의존성 없음)
//   roomDrawables(style, opts) → 그리는 순서대로 정렬된 드로어블 배열
//   roomSVG(style, opts)       → 390×844 한 장짜리 SVG 문자열
//   assetSVG(id, style, variant) / CATALOG → 에셋 단독 SVG
import { mk, wrap } from './kit.js';
import * as room from './room.js';
import * as fur from './furniture.js';
import * as prop from './props.js';

export const SCREEN = [390, 844];
export const FLOOR_Y = 490;
export const WALK_AREA = { x0: 34, x1: 356, y0: 566, y1: 760 };
// 강아지 발(루트) 목표 지점. 강아지는 오른쪽을 보는 것이 기본.
export const INTERACT = {
  bed: { x: 96, y: 612 }, bowl: { x: 244, y: 728 }, water: { x: 300, y: 736 }, ball: { x: 112, y: 742 },
  rug: { x: 196, y: 668 }, sofa: { x: 286, y: 498 }, window: { x: 150, y: 572 },
};

const A = (name, category, layer, variants, draw, m = {}) => ({ name, category, layer, variants, draw, material: m.material || '', collide: !!m.collide, placeable: m.placeable ?? null, wobble: m.wobble, action: m.action || null });
const REG = {
  wall: A('벽지', 'shell', 'wall', room.WALLPAPERS, (S, v, o) => room.wall(S, v, o), { material: 'paper' }),
  moulding: A('몰딩·징두리판·걸레받이', 'shell', 'wall', ['default'], (S) => room.moulding(S), { material: 'painted wood', wobble: 0.8 }),
  floor: A('바닥', 'shell', 'floor', room.FLOORS, (S, v) => room.floor(S, v), { material: 'wood/tile', wobble: 0.9 }),
  outside: A('창밖 풍경', 'window', 'outside', ['day', 'night'], (S, v) => room.outside(S, v === 'night'), { wobble: 1 }),
  cloud: A('구름', 'window', 'outside', ['day0', 'day1', 'day2', 'night0', 'night1', 'night2'], (S, v) => room.cloud(S, +String(v).slice(-1) || 0, String(v).startsWith('night')), { wobble: 0.8 }),
  window: A('창틀·유리·창턱', 'window', 'window', ['day', 'night'], (S, v) => room.windowFrame(S, v === 'night'), { material: 'painted wood, glass', wobble: 0.9 }),
  curtains: A('커튼', 'window', 'window', ['coral', 'mustard', 'blue'], (S, v) => room.curtains(S, v), { material: 'linen' }),
  sofa: A('소파', 'furniture', 'furniture', ['sage', 'blue', 'coral'], (S, v) => fur.sofa(S, v), { material: 'fabric, wood', collide: true, placeable: 'floor', action: 'sit' }),
  side_table: A('협탁', 'furniture', 'furniture', ['default'], (S) => fur.sideTable(S), { material: 'wood', collide: true, placeable: 'floor' }),
  shelf: A('벽 선반', 'furniture', 'decor', ['default'], (S) => fur.shelf(S), { material: 'wood', placeable: 'wall' }),
  lamp: A('플로어 스탠드', 'light', 'furniture', ['off', 'on'], (S, v) => fur.lamp(S, v), { material: 'brass, linen', collide: true, placeable: 'floor' }),
  pet_bed: A('강아지 침대', 'pet', 'interactive', ['blue', 'coral', 'sage'], (S, v) => fur.petBed(S, v), { material: 'fabric', placeable: 'floor', action: 'sleep' }),
  rug: A('러그', 'floor', 'floor', ['coral', 'blue', 'sage'], (S, v) => fur.rug(S, v), { material: 'woven wool', placeable: 'floor', action: 'rest' }),
  bowl: A('밥그릇·물그릇', 'pet', 'interactive', ['food', 'water'], (S, v) => prop.bowl(S, v), { material: 'glazed ceramic', placeable: 'floor', action: 'eat' }),
  mat: A('식사 매트', 'pet', 'floor', ['default'], (S) => prop.mat(S), { material: 'cotton', placeable: 'floor' }),
  plant: A('화분', 'decor', 'furniture', ['monstera', 'sansevieria', 'pothos'], (S, v) => prop.plant(S, v), { material: 'leaf, terracotta/rattan/ceramic', collide: true, placeable: 'floor' }),
  ball: A('공', 'toy', 'interactive', ['coral', 'blue', 'mustard'], (S, v) => prop.ball(S, v), { material: 'rubber', placeable: 'floor', action: 'play' }),
  bone_plush: A('뼈다귀 인형', 'toy', 'interactive', ['default'], (S) => prop.bonePlush(S), { material: 'plush', placeable: 'floor', action: 'play' }),
  rope_toy: A('로프 장난감', 'toy', 'interactive', ['default'], (S) => prop.ropeToy(S), { material: 'cotton rope', placeable: 'floor', action: 'play' }),
  frame: A('액자', 'decor', 'decor', ['paw', 'landscape'], (S, v) => prop.frame(S, v), { material: 'wood, paper', placeable: 'wall' }),
  clock: A('벽시계', 'decor', 'decor', ['default'], (S) => prop.clock(S), { material: 'wood, brass', placeable: 'wall' }),
  books: A('책', 'decor', 'decor', ['row', 'stack'], (S, v) => prop.books(S, v), { material: 'paper' }),
  mug: A('머그', 'decor', 'decor', ['default'], (S) => prop.mug(S), { material: 'ceramic' }),
  sun_patch: A('바닥 창문 빛', 'light', 'light', ['day', 'night'], (S, v) => room.sunPatch(S, v === 'night'), { wobble: false }),
  light_day: A('낮 햇살', 'light', 'light', ['default'], (S) => room.lightDay(S), { wobble: false }),
  light_night: A('밤 조명', 'light', 'light', ['default'], (S, v, o) => room.lightNight(S, o && o.lamp), { wobble: false }),
  paper_grain: A('종이 질감(B)', 'light', 'light', ['default'], (S) => room.grain(S), { wobble: false }),
};
export const CATALOG = Object.fromEntries(Object.entries(REG).map(([id, a]) => [id, { name: a.name, category: a.category, layer: a.layer, material: a.material, placeable: a.placeable, variants: a.variants }]));

let seedN = 0;
function build(id, style, variant, uid, o) {
  const a = REG[id]; if (!a) throw new Error('unknown env asset ' + id);
  const v = variant ?? a.variants[0];
  const S = mk(style, uid || `${id}_${v}_${style}`.replace(/[^a-zA-Z0-9_]/g, ''));
  const out = a.draw(S, v, o || {});
  let seed = 3; for (const ch of S.uid) seed = (seed * 31 + ch.charCodeAt(0)) % 97;
  const wo = { wobble: a.wobble, seed: seed + 1 };
  return { a, v, S, out, wo };
}
/** 에셋 단독 SVG (그림자 포함) */
export function assetSVG(id, style = 'B', variant, o) {
  const { S, out, wo } = build(id, style, variant, undefined, { hole: false, ...(o || {}) });
  return wrap(S, out.w, out.h, (out.shadow || '') + out.svg, wo);
}

const LAYOUT = (o) => {
  const n = !!o.night, t = n ? 'night' : 'day';
  // [key, asset, variant, layer, 화면 기준점(에셋 pivot 이 놓일 곳) 또는 {x,y} 좌상단, depth, 추가]
  return [
    ['outside', 'outside', t, 'outside', { x: 44, y: 150 }, -1],
    ['cloud_0', 'cloud', t + '0', 'outside', { x: 62, y: 178 }, -1, { clip: { x: 53, y: 159, w: 164, h: 208 }, drift: 6 }],
    ['cloud_1', 'cloud', t + '1', 'outside', { x: 150, y: 206 }, -1, { clip: { x: 53, y: 159, w: 164, h: 208 }, drift: 4 }],
    ['cloud_2', 'cloud', t + '2', 'outside', { x: 96, y: 252 }, -1, { clip: { x: 53, y: 159, w: 164, h: 208 }, drift: 3 }],
    ['wall', 'wall', o.wallpaper || 'default', 'wall', { x: 0, y: 0 }, -1],
    ['moulding', 'moulding', 'default', 'wall', { x: 0, y: 0 }, -1],
    ['window', 'window', t, 'window', { x: 30, y: 138 }, -1],
    ['curtains', 'curtains', o.curtains || 'coral', 'window', { x: 12, y: 120 }, -1],
    ['frame', 'frame', 'paw', 'decor', [287, 196], -1, { wall: true }],
    ['clock', 'clock', 'default', 'decor', [348, 190], -1, { wall: true }],
    ['shelf', 'shelf', 'default', 'decor', [300, 280], -1, { wall: true }],
    ['books', 'books', 'row', 'decor', [322, 277], -1, { wall: true }],
    ['pothos', 'plant', 'pothos', 'decor', [268, 277], -1, { wall: true }],
    ['floor', 'floor', o.floor || 'default', 'floor', { x: 0, y: FLOOR_Y }, -1],
    ['rug', 'rug', o.rug || 'coral', 'floor', [195, 662], -1],
    ['mat', 'mat', 'default', 'floor', [312, 724], -1],
    ['sun_patch', 'sun_patch', t, 'light', { x: 0, y: 0 }, -1],
    ['plant', 'plant', 'monstera', 'furniture', [60, 548], 548],
    ['side_table', 'side_table', 'default', 'furniture', [144, 550], 550],
    ['mug', 'mug', 'default', 'decor', [134, 488], 550.2],
    ['books_stack', 'books', 'stack', 'decor', [156, 487], 550.1],
    ['lamp', 'lamp', n ? 'on' : 'off', 'furniture', [366, 530], 530],
    ['sofa', 'sofa', o.sofa || 'sage', 'furniture', [280, 560], 560],
    ['pet_bed', 'pet_bed', o.bed || 'blue', 'interactive', [96, 630], 630],
    ['bone_plush', 'bone_plush', 'default', 'interactive', [246, 606], 606],
    ['bowl_food', 'bowl', 'food', 'interactive', [290, 722], 722],
    ['bowl_water', 'bowl', 'water', 'interactive', [338, 724], 724],
    ['ball', 'ball', 'coral', 'interactive', [146, 742], 742],
    ['fg_plant', 'plant', 'sansevieria', 'fg', [4, 760], 9999],
    [n ? 'light_night' : 'light_day', n ? 'light_night' : 'light_day', 'default', 'light', { x: 0, y: 0 }, 9999, { lamp: { x: 366, y: 342 } }],
    ...(o.grain === false ? [] : [['paper_grain', 'paper_grain', 'default', 'light', { x: 0, y: 0 }, 9999, { onlyB: true }]]),
  ];
};
const ACTION_POINT = { pet_bed: 'bed', bowl_food: 'bowl', bowl_water: 'water', ball: 'ball', rug: 'rug', sofa: 'sofa', window: 'window' };

export function roomDrawables(style = 'B', opts = {}) {
  const o = { night: false, wallpaper: 'default', floor: 'default', ...opts };
  const out = [], floorShadows = [];
  for (const [key, id, variant, layer, at, depth, extra = {}] of LAYOUT(o)) {
    if (extra.onlyB && style !== 'B') continue;
    const { a, v, S, out: g, wo } = build(id, style, variant, `${key}_${style}`, extra);
    const piv = g.pivot || [0, 0];
    const x = Array.isArray(at) ? Math.round(at[0] - piv[0]) : at.x, y = Array.isArray(at) ? Math.round(at[1] - piv[1]) : at.y;
    const ip = ACTION_POINT[key];
    const meta = {
      name: a.name, asset: id, variant: v, material: a.material, pivot: piv,
      footprint: g.foot ? { x: x + g.foot.x, y: y + g.foot.y, w: g.foot.w, h: g.foot.h } : null,
      collide: a.collide && layer !== 'fg', placeable: a.placeable,
      interact: ip ? { ...INTERACT[ip], action: a.action || 'look' } : null, ...(extra.clip ? { clip: extra.clip, drift: extra.drift } : {}),
    };
    const d = { id: key, layer, x, y, w: g.w, h: g.h, depth, svg: wrap(S, g.w, g.h, g.svg, wo), meta };
    if (g.shadow) {
      const S2 = mk(style, `${key}_sh_${style}`); S2.defs.push(...S.defs);
      const sd = { id: key + '_shadow', layer: 'shadow', x, y, w: g.w, h: g.h, depth: -1, svg: wrap(S2, g.w, g.h, g.shadow, { wobble: false }), meta: { name: a.name + ' 그림자', asset: id, of: key, pivot: piv, footprint: null, collide: false, placeable: null, interact: null } };
      if (extra.wall || layer === 'floor') out.push(sd); else floorShadows.push(sd);
    }
    out.push(d);
    if (key === 'sun_patch') out.push(...floorShadows.splice(0)); // 바닥 깔개까지 그린 뒤 가구 그림자
  }
  // 그리는 순서: 배경(-1, 선언 순) → 바닥 위 물체는 depth 오름차순 → fg/light
  const bg = out.filter((d) => d.depth < 0), mid = out.filter((d) => d.depth >= 0 && d.depth < 9999).sort((p, q) => p.depth - q.depth), top = out.filter((d) => d.depth >= 9999);
  // 늦게 선언된 가구의 그림자도 배경 맨 끝(바닥 위)에 오도록
  return [...bg, ...floorShadows, ...mid, ...top];
}

export function roomSVG(style = 'B', opts = {}) {
  const ds = roomDrawables(style, opts);
  const body = ds.map((d) => d.svg.replace('<svg ', `<svg x="${d.x}" y="${d.y}" data-id="${d.id}" data-layer="${d.layer}" `)).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="390" height="844" viewBox="0 0 390 844">\n${body}\n</svg>`;
}
