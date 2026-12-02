// 마이룸 장면: 픽셀 방 + 돌아다니는 강아지들 + 효과
import { dogSprite, iconCanvas, DOG_W } from './sprites.js';
import { PERSONALITIES } from '../shared/data.js';
import { el } from './ui.js';
import { envAt, mix } from './ambience.js';

export const SCENE_W = 192;
export const SCENE_H = 144;
const FLOOR_TOP = 72;
const AREA = { x0: 22, x1: 170, y0: 94, y1: 138 };
const BED = { x: 36, y: 100 };
const BOWL = { x: 168, y: 104 };
const FOOT = 41; // 스프라이트 안의 발바닥 위치

const toLogical = (nx, ny) => ({ x: AREA.x0 + nx * (AREA.x1 - AREA.x0), y: AREA.y0 + ny * (AREA.y1 - AREA.y0) });
const toNorm = (x, y) => ({ x: (x - AREA.x0) / (AREA.x1 - AREA.x0), y: (y - AREA.y0) / (AREA.y1 - AREA.y0) });

// ---------- 방 배경 그리기 ----------
function rect(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
function ellipse(ctx, cx, cy, rx, ry, c) {
  ctx.fillStyle = c;
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
    const dy = (y + 0.5 - cy) / ry;
    if (Math.abs(dy) > 1) continue;
    const half = rx * Math.sqrt(1 - dy * dy);
    ctx.fillRect(Math.round(cx - half), y, Math.round(half * 2), 1);
  }
}
const OUT = '#4a3330';

function drawWall(ctx, id, topTrim = true) {
  if (id === 'wall_pink') {
    rect(ctx, 0, 0, SCENE_W, FLOOR_TOP, '#ffd9e3');
    for (let y = 6; y < FLOOR_TOP - 6; y += 12) {
      for (let x = (y / 12) % 2 ? 4 : 10; x < SCENE_W; x += 12) {
        rect(ctx, x, y, 3, 2, '#fff0f4'); rect(ctx, x + 1, y + 2, 1, 1, '#fff0f4');
      }
    }
  } else if (id === 'wall_mint') {
    for (let x = 0; x < SCENE_W; x += 8) rect(ctx, x, 0, 8, FLOOR_TOP, (x / 8) % 2 ? '#c9eedd' : '#b3e2cc');
  } else if (id === 'wall_night') {
    rect(ctx, 0, 0, SCENE_W, FLOOR_TOP, '#2f3a6b');
    const stars = [[8, 8], [30, 20], [50, 6], [140, 12], [160, 30], [178, 8], [128, 40], [18, 44], [60, 50], [150, 52]];
    for (const [x, y] of stars) { rect(ctx, x, y, 1, 1, '#fff6c2'); rect(ctx, x - 1, y, 3, 1, '#c9c2ff'); rect(ctx, x, y - 1, 1, 3, '#c9c2ff'); rect(ctx, x, y, 1, 1, '#fffbe0'); }
    ellipse(ctx, 164, 18, 6, 6, '#fff3b0'); ellipse(ctx, 167, 16, 5, 5, '#2f3a6b');
  } else if (id === 'wall_candy') {
    for (let x = -FLOOR_TOP; x < SCENE_W; x += 12) {
      for (let y = 0; y < FLOOR_TOP; y++) {
        rect(ctx, x + y, y, 6, 1, '#ffe3ef');
        rect(ctx, x + y + 6, y, 6, 1, '#fff6fa');
      }
    }
    for (let x = 6; x < SCENE_W; x += 24) { rect(ctx, x, 30, 3, 3, '#ff9fb8'); rect(ctx, x + 12, 50, 3, 3, '#9fe0c8'); }
  } else if (id === 'wall_sky') {
    const bands = ['#9fd6ff', '#b0ddff', '#c2e6ff', '#d4eeff'];
    bands.forEach((c, i) => rect(ctx, 0, i * 17, SCENE_W, 18, c));
    for (const [x, y, r] of [[20, 14, 7], [150, 22, 9], [60, 44, 6], [175, 52, 5], [130, 48, 4]]) {
      ellipse(ctx, x, y, r * 1.6, r * 0.6, '#ffffff'); ellipse(ctx, x + r * 0.5, y - r * 0.4, r * 0.9, r * 0.5, '#ffffff');
    }
    for (const [x, y] of [[40, 30], [110, 8]]) { rect(ctx, x, y, 3, 1, '#4a3330'); rect(ctx, x + 4, y - 1, 3, 1, '#4a3330'); }
  } else if (id === 'wall_brick') {
    rect(ctx, 0, 0, SCENE_W, FLOOR_TOP, '#c8645a');
    for (let y = 0, row = 0; y < FLOOR_TOP; y += 6, row++) {
      rect(ctx, 0, y, SCENE_W, 1, '#e9d6c8');
      for (let x = (row % 2) * 8; x < SCENE_W; x += 16) rect(ctx, x, y, 1, 6, '#e9d6c8');
      for (let x = (row % 2) * 8 + 3; x < SCENE_W; x += 32) rect(ctx, x, y + 2, 5, 1, '#d97a6e');
    }
  } else if (id === 'wall_lemon') {
    rect(ctx, 0, 0, SCENE_W, FLOOR_TOP, '#fff5c4');
    for (let y = 5; y < FLOOR_TOP - 4; y += 10) for (let x = (y / 10) % 2 ? 3 : 8; x < SCENE_W; x += 10) { ellipse(ctx, x, y, 2, 1.5, '#ffe066'); rect(ctx, x + 1, y - 2, 1, 1, '#6cc070'); }
  } else if (id === 'wall_ocean') {
    ['#5bb8e8', '#4aa6dc', '#3a93cf', '#2e7fbf'].forEach((c, i) => rect(ctx, 0, i * 18, SCENE_W, 18, c));
    for (const [x, y] of [[14, 40], [40, 20], [150, 30], [176, 50], [30, 60], [60, 8]]) { ellipse(ctx, x, y, 2, 2, '#bfe8ff'); rect(ctx, x, y - 1, 1, 1, '#ffffff'); }
    for (const [x, y, c] of [[26, 30, '#ffb000'], [162, 14, '#ff6f91'], [140, 56, '#ffe066']]) { ellipse(ctx, x, y, 4, 2.5, c); rect(ctx, x - 6, y - 2, 3, 5, c); rect(ctx, x + 2, y - 1, 1, 1, OUT); }
    for (let x = 4; x < SCENE_W; x += 22) for (let y = FLOOR_TOP - 14; y < FLOOR_TOP; y += 2) rect(ctx, x + ((y / 2) % 2), y, 2, 2, '#3fa06a');
  } else if (id === 'wall_heart') {
    rect(ctx, 0, 0, SCENE_W, FLOOR_TOP, '#f7d9ff');
    for (let y = 4; y < FLOOR_TOP - 6; y += 14) {
      for (let x = (y / 14) % 2 ? 4 : 12; x < SCENE_W; x += 16) {
        const c = (x + y) % 3 ? '#ff9fc4' : '#c7a8ff';
        rect(ctx, x, y, 2, 2, c); rect(ctx, x + 3, y, 2, 2, c); rect(ctx, x, y + 1, 5, 2, c); rect(ctx, x + 1, y + 3, 3, 1, c); rect(ctx, x + 2, y + 4, 1, 1, c);
      }
    }
  } else if (id === 'wall_forest') {
    rect(ctx, 0, 0, SCENE_W, FLOOR_TOP, '#8a5a34');
    for (let y = 0; y < FLOOR_TOP; y += 8) {
      rect(ctx, 0, y, SCENE_W, 7, (y / 8) % 2 ? '#9c6a3f' : '#a87444');
      rect(ctx, 0, y + 7, SCENE_W, 1, '#6b4225');
      for (let x = (y * 3) % 20; x < SCENE_W; x += 40) ellipse(ctx, x, y + 3, 1.5, 1, '#7a4b2a');
    }
    // 덩굴과 잎사귀
    for (let x = 0; x < SCENE_W; x += 3) rect(ctx, x, 3 + Math.round(Math.sin(x / 8) * 2), 2, 2, '#3f8f3a');
    for (let x = 4; x < SCENE_W; x += 14) { ellipse(ctx, x, 7 + Math.round(Math.sin(x / 8) * 2), 3, 2, '#57a84b'); rect(ctx, x, 10, 1, 4 + (x % 3) * 2, '#3f8f3a'); }
    for (const x of [14, 62, 172]) { ellipse(ctx, x, 34, 4, 3, '#ff9fb8'); rect(ctx, x, 34, 1, 1, '#ffe066'); }
  } else {
    rect(ctx, 0, 0, SCENE_W, FLOOR_TOP, '#d7a067');
    for (let x = 0; x < SCENE_W; x += 12) {
      rect(ctx, x, 0, 1, FLOOR_TOP, '#b87f47');
      rect(ctx, x + 1, 0, 1, FLOOR_TOP, '#e4b47c');
      rect(ctx, x + 6, ((x * 7) % 40) + 8, 1, 2, '#c08850');
    }
  }
  if (topTrim) rect(ctx, 0, 0, SCENE_W, 3, '#8a5429'); // 천장 몰딩 (방을 위로 늘려 그릴 땐 맨 위에만)
  rect(ctx, 0, FLOOR_TOP - 5, SCENE_W, 5, '#8a5429');
  rect(ctx, 0, FLOOR_TOP - 5, SCENE_W, 1, '#a86b3a');
}

export const WIN = { x: 74, y: 10, w: 48, h: 36 };
// 계절마다 나무 색
const TREE = {
  spring: ['#f3a9c4', '#ffd0e0'], summer: ['#2f7a33', '#4f9e44'], autumn: ['#d9772e', '#f2a541'], winter: ['#6b7f6a', '#8fa08c'],
};
function drawWindow(ctx, env = null) {
  const { x, y, w, h } = WIN;
  const night = env ? env.dark : 0;
  const snowy = env?.weather === 'snow';
  rect(ctx, x - 3, y - 3, w + 6, h + 6, OUT);
  rect(ctx, x - 2, y - 2, w + 4, h + 4, '#9c6b3f');
  // 하늘 (시간에 따라 새벽 → 낮 → 노을 → 밤)
  const sky = env?.sky ?? ['#a9dcff', '#b8e3ff', '#c8eaff', '#d8f1ff'];
  sky.forEach((c, i) => rect(ctx, x, y + i * 5, w, 5, c));
  rect(ctx, x, y + 20, w, 4, sky[3]);
  // 해 / 구름 (밤에는 구름이 어둑해요)
  if (env?.sun) { ellipse(ctx, x + 40, y + 6, 3.5, 3.5, '#fff3a6'); rect(ctx, x + 39, y + 5, 2, 2, '#ffffff'); }
  if (!env || night < 0.85) {
    const cloud = env?.weather === 'rain' ? mix('#b7bfcc', '#4a5470', night) : mix('#ffffff', '#5a6290', night);
    ellipse(ctx, x + 12, y + 7, 6, 2.5, cloud); ellipse(ctx, x + 16, y + 5, 4, 2.5, cloud);
    ellipse(ctx, x + 36, y + 12, 5, 2, cloud);
    if (env?.weather === 'rain') { ellipse(ctx, x + 28, y + 4, 8, 3, cloud); ellipse(ctx, x + 6, y + 13, 5, 2, cloud); }
  }
  // 잔디밭과 나무 (밤엔 어둡게, 눈 오는 날엔 하얗게)
  const shade = (c) => mix(c, '#16203e', night * 0.7);
  const ground = snowy ? ['#eef3fb', '#ffffff', '#cfd9ea'] : ['#3f8f3a', '#57a84b', '#2f6f2c'];
  rect(ctx, x, y + 24, w, h - 24, shade(ground[0]));
  for (let i = 0; i < w; i += 3) rect(ctx, x + i, y + 24 - (i % 2), 2, 1, shade(ground[1]));
  rect(ctx, x, y + h - 4, w, 4, shade(ground[2]));
  const tree = TREE[env?.season ?? 'summer'];
  rect(ctx, x + 36, y + 14, 3, 12, shade('#7a4b2a'));
  ellipse(ctx, x + 37, y + 12, 7, 6, shade(tree[0])); ellipse(ctx, x + 35, y + 10, 4, 3, shade(tree[1]));
  if (snowy) { ellipse(ctx, x + 37, y + 7, 6, 2, shade('#ffffff')); }
  if (!snowy) { ellipse(ctx, x + 10, y + 27, 3, 1.5, shade('#ff9fb8')); rect(ctx, x + 10, y + 27, 1, 1, shade('#ffe066')); }
  // 창틀 십자
  drawWindowFrame(ctx);
  // 커튼
  for (const cx of [x - 8, x + w + 2]) {
    rect(ctx, cx, y - 5, 6, h + 12, OUT);
    rect(ctx, cx + 1, y - 4, 4, h + 10, '#ff9fb8');
    rect(ctx, cx + 1, y - 4, 1, h + 10, '#ffc2d3');
    rect(ctx, cx, y + h / 2, 6, 2, '#e8708f');
  }
  rect(ctx, x - 10, y - 6, w + 20, 2, '#8a5429');
}
function drawWindowFrame(ctx) {
  const { x, y, w, h } = WIN;
  rect(ctx, x + w / 2 - 1, y, 2, h, '#9c6b3f');
  rect(ctx, x, y + h / 2 - 1, w, 2, '#9c6b3f');
}
// 밤하늘 별 자리 (창문 안 좌표)
const STARS = [[5, 4], [14, 9], [21, 3], [30, 7], [42, 4], [9, 15], [38, 15], [26, 13], [45, 10], [3, 20]];

// 벽 장식 (왼쪽 벽)
function drawDeco(ctx, id) {
  if (id === 'deco_frame') {
    const x = 22; const y = 16;
    rect(ctx, x - 1, y - 1, 20, 18, OUT);
    rect(ctx, x, y, 18, 16, '#e0a800');
    rect(ctx, x + 2, y + 2, 14, 12, '#fff6e6');
    ctx.drawImage(iconCanvas('paw'), x + 4, y + 3);
  } else if (id === 'deco_bunting') {
    const cs = ['#ff6f91', '#ffd23f', '#6cc070', '#5b8cff', '#b07cff'];
    for (let x = 2; x < 62; x++) rect(ctx, x, 8 + Math.round(Math.sin(((x - 2) / 60) * Math.PI) * 6), 1, 1, OUT);
    for (let i = 0; i < 7; i++) {
      const x = 5 + i * 8; const y = 9 + Math.round(Math.sin(((x - 2) / 60) * Math.PI) * 6);
      for (let j = 0; j < 7; j++) rect(ctx, x + Math.floor(j / 2), y + j, 7 - Math.floor(j / 2) * 2, 1, cs[i % 5]);
    }
  } else if (id === 'deco_clock') {
    const x = 30; const y = 8;
    for (let i = 0; i < 8; i++) rect(ctx, x - i - 1, y + i, i * 2 + 3, 1, OUT);
    for (let i = 1; i < 8; i++) rect(ctx, x - i, y + i, i * 2 + 1, 1, '#c0392b');
    rect(ctx, x - 9, y + 8, 19, 18, OUT); rect(ctx, x - 8, y + 9, 17, 16, '#9c6b3f');
    ellipse(ctx, x + 0.5, y + 16, 6, 6, OUT); ellipse(ctx, x + 0.5, y + 16, 5, 5, '#fff6e6');
    rect(ctx, x, y + 12, 1, 5, OUT); rect(ctx, x, y + 16, 3, 1, OUT);
    rect(ctx, x - 4, y + 26, 1, 8, OUT); rect(ctx, x + 4, y + 26, 1, 12, OUT);
    ellipse(ctx, x - 4, y + 35, 2, 2, '#e0a800'); ellipse(ctx, x + 4, y + 39, 2, 2, '#e0a800');
    rect(ctx, x - 2, y + 4, 4, 3, '#ffe066'); rect(ctx, x + 2, y + 5, 2, 1, '#ff9f3a');
  } else if (id === 'deco_poster') {
    const x = 16; const y = 8;
    rect(ctx, x - 1, y - 1, 32, 34, OUT); rect(ctx, x, y, 30, 32, '#fff6e6');
    rect(ctx, x + 2, y + 2, 26, 20, '#ffd9e3');
    ellipse(ctx, x + 15, y + 14, 7, 6, '#ffffff'); ellipse(ctx, x + 10, y + 10, 2.5, 4, '#e0c9b8'); ellipse(ctx, x + 20, y + 10, 2.5, 4, '#e0c9b8');
    rect(ctx, x + 12, y + 13, 1, 1, OUT); rect(ctx, x + 17, y + 13, 1, 1, OUT); rect(ctx, x + 14, y + 16, 2, 1, OUT);
    rect(ctx, x + 4, y + 25, 22, 2, '#e8708f'); rect(ctx, x + 7, y + 28, 16, 1, '#b8a39a');
    rect(ctx, x + 14, y - 2, 2, 2, '#ff5d7a');
  } else if (id === 'deco_lights') {
    const cs = ['#ff6f91', '#ffe066', '#7cc7ff', '#8fe08a', '#c7a8ff'];
    for (let x = 0; x < SCENE_W; x++) {
      if (x > 62 && x < 132) continue;
      rect(ctx, x, 6 + Math.round(Math.abs(Math.sin(x / 10)) * 4), 1, 1, '#4a6b3a');
    }
    for (let x = 4, i = 0; x < SCENE_W; x += 9, i++) {
      if (x > 60 && x < 132) continue;
      const y = 7 + Math.round(Math.abs(Math.sin(x / 10)) * 4);
      ellipse(ctx, x, y + 2, 2.5, 2.5, 'rgba(255,255,220,0.35)');
      rect(ctx, x - 1, y + 1, 2, 3, cs[i % 5]); rect(ctx, x - 1, y + 1, 1, 1, '#ffffff');
    }
  } else if (id === 'deco_neon') {
    const x = 32; const y = 22;
    const heart = (c, grow) => {
      for (let a = 0; a < 64; a++) {
        const t = (a / 64) * Math.PI * 2;
        const hx = 16 * Math.sin(t) ** 3; const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        rect(ctx, Math.round(x + hx * (0.8 + grow)), Math.round(y + hy * (0.75 + grow)), 1 + (grow ? 1 : 0), 1 + (grow ? 1 : 0), c);
      }
    };
    heart('rgba(255,111,145,0.35)', 0.08); heart('#ff6f91', 0); heart('#ffd0dc', -0.04);
  } else if (id === 'deco_medals') {
    const x = 8; const y = 34;
    rect(ctx, x, y, 50, 3, '#8a5429'); rect(ctx, x, y, 50, 1, '#b07a45');
    for (const [dx, h, c] of [[6, 14, '#ffd23f'], [22, 18, '#ffd23f'], [38, 12, '#c9d3e0']]) {
      rect(ctx, x + dx - 1, y - 4, 10, 4, OUT); rect(ctx, x + dx, y - 3, 8, 3, '#7a4b2a');
      rect(ctx, x + dx + 3, y - h + 4, 2, h - 8, c);
      ellipse(ctx, x + dx + 4, y - h + 2, 5, 4, OUT); ellipse(ctx, x + dx + 4, y - h + 2, 4, 3, c); rect(ctx, x + dx + 2, y - h + 1, 1, 1, '#ffffff');
    }
    for (const dx of [4, 30]) { rect(ctx, x + dx, 6, 1, 10, '#e84a5f'); rect(ctx, x + dx + 4, 6, 1, 10, '#5b8cff'); ellipse(ctx, x + dx + 2.5, 18, 3, 3, '#ffd23f'); }
  }
}

function drawShelf(ctx) {
  // 선반과 화분
  rect(ctx, 146, 38, 30, 3, '#8a5429'); rect(ctx, 146, 38, 30, 1, '#b07a45');
  rect(ctx, 152, 30, 8, 8, OUT); rect(ctx, 153, 31, 6, 7, '#e07a5f');
  ellipse(ctx, 156, 26, 5, 4, '#2f7a33'); ellipse(ctx, 155, 25, 2, 2, '#57a84b');
  rect(ctx, 164, 30, 3, 8, '#5bc0ff'); rect(ctx, 168, 32, 3, 6, '#ffd23f'); rect(ctx, 172, 29, 3, 9, '#ff9fb8');
}

function drawFloor(ctx, id) {
  const H = SCENE_H - FLOOR_TOP;
  if (id === 'floor_tile') {
    for (let y = FLOOR_TOP, r = 0; y < SCENE_H; y += 9, r++) for (let x = 0, c = 0; x < SCENE_W; x += 12, c++) rect(ctx, x, y, 12, 9, (r + c) % 2 ? '#ffe3ec' : '#e8f7f1');
    for (let y = FLOOR_TOP; y < SCENE_H; y += 9) rect(ctx, 0, y, SCENE_W, 1, '#f3d5dd');
  } else if (id === 'floor_pink') {
    rect(ctx, 0, FLOOR_TOP, SCENE_W, H, '#ffc2d3');
    for (let y = FLOOR_TOP + 1; y < SCENE_H; y += 2) for (let x = (y % 4) ? 0 : 1; x < SCENE_W; x += 3) rect(ctx, x, y, 1, 1, '#ffb0c4');
  } else if (id === 'floor_marble') {
    rect(ctx, 0, FLOOR_TOP, SCENE_W, H, '#f4f0f7');
    for (let y = FLOOR_TOP; y < SCENE_H; y += 18) rect(ctx, 0, y, SCENE_W, 1, '#d8d0e0');
    for (let x = 0, i = 0; x < SCENE_W; x += 32, i++) rect(ctx, x + (i % 2) * 16, FLOOR_TOP, 1, H, '#e2dbe8');
    for (let i = 0; i < 14; i++) { const x = (i * 47) % SCENE_W; const y = FLOOR_TOP + ((i * 19) % H); for (let k = 0; k < 8; k++) rect(ctx, x + k, y + Math.round(Math.sin(k) * 1.5), 1, 1, '#cfc4dc'); }
  } else if (id === 'floor_grass') {
    rect(ctx, 0, FLOOR_TOP, SCENE_W, H, '#7cc46f');
    for (let i = 0; i < 260; i++) { const x = (i * 37) % SCENE_W; const y = FLOOR_TOP + ((i * 23) % H); rect(ctx, x, y, 1, 2, i % 3 ? '#6ab35e' : '#94d487'); }
    for (const [x, y, c] of [[20, 132, '#ffffff'], [90, 84, '#ffe066'], [176, 90, '#ff9fb8'], [60, 140, '#ffe066']]) { rect(ctx, x, y, 1, 1, c); rect(ctx, x - 1, y + 1, 3, 1, c); rect(ctx, x, y + 2, 1, 1, c); }
  } else if (id === 'floor_candy') {
    for (let y = FLOOR_TOP; y < SCENE_H; y++) for (let x = -H; x < SCENE_W; x += 18) { rect(ctx, x + (y - FLOOR_TOP), y, 6, 1, '#ff9fc4'); rect(ctx, x + (y - FLOOR_TOP) + 6, y, 6, 1, '#fff6fa'); rect(ctx, x + (y - FLOOR_TOP) + 12, y, 6, 1, '#b9f0dc'); }
  } else if (id === 'floor_star') {
    rect(ctx, 0, FLOOR_TOP, SCENE_W, H, '#3a3f78');
    for (let i = 0; i < 50; i++) { const x = (i * 53) % SCENE_W; const y = FLOOR_TOP + 2 + ((i * 29) % (H - 3)); rect(ctx, x, y, 1, 1, i % 4 ? '#c9c2ff' : '#ffe066'); }
    for (const [x, y] of [[30, 100], [120, 130], [170, 86]]) { rect(ctx, x, y - 1, 1, 3, '#fff6c2'); rect(ctx, x - 1, y, 3, 1, '#fff6c2'); }
  } else if (id === 'floor_cloud') {
    rect(ctx, 0, FLOOR_TOP, SCENE_W, H, '#cfe8ff');
    for (const [x, y, r] of [[20, 90, 9], [80, 110, 12], [150, 96, 10], [40, 132, 11], [130, 136, 9], [186, 120, 8]]) { ellipse(ctx, x, y, r * 1.6, r * 0.6, '#ffffff'); ellipse(ctx, x + r * 0.5, y - r * 0.35, r * 0.9, r * 0.45, '#ffffff'); }
  } else {
    rect(ctx, 0, FLOOR_TOP, SCENE_W, H, '#dca36a');
    for (let y = FLOOR_TOP, row = 0; y < SCENE_H; y += 9, row++) {
      rect(ctx, 0, y, SCENE_W, 1, '#b97f47');
      rect(ctx, 0, y + 1, SCENE_W, 1, '#e9b983');
      for (let x = (row % 2) * 20; x < SCENE_W; x += 40) rect(ctx, x, y, 1, 9, '#b97f47');
    }
  }
  rect(ctx, 0, FLOOR_TOP, SCENE_W, 2, 'rgba(74,51,48,0.25)'); // 걸레받이 그림자
}

// 큰 가구 (오른쪽 벽 앞, 바닥에 서 있어요)
function drawFurni(ctx, id) {
  const bx = 160; const by = 90; // 가운데 아래
  if (id === 'furni_sofa') {
    rect(ctx, bx - 23, by - 20, 46, 20, OUT); rect(ctx, bx - 22, by - 19, 44, 10, '#ff9fb8');
    rect(ctx, bx - 22, by - 9, 44, 7, '#ff7fa8'); rect(ctx, bx - 22, by - 19, 44, 2, '#ffc2d3');
    rect(ctx, bx - 26, by - 13, 6, 12, OUT); rect(ctx, bx - 25, by - 12, 4, 10, '#ff7fa8'); rect(ctx, bx + 20, by - 13, 6, 12, OUT); rect(ctx, bx + 21, by - 12, 4, 10, '#ff7fa8');
    rect(ctx, bx - 20, by - 2, 2, 3, OUT); rect(ctx, bx + 18, by - 2, 2, 3, OUT);
    ellipse(ctx, bx - 10, by - 12, 4, 3, '#ffe066'); ellipse(ctx, bx + 9, by - 12, 4, 3, '#b9f0dc');
  } else if (id === 'furni_bookcase') {
    rect(ctx, bx - 14, by - 46, 28, 46, OUT); rect(ctx, bx - 13, by - 45, 26, 44, '#9c6b3f');
    const cs = ['#e84a5f', '#5b8cff', '#ffd23f', '#6cc070', '#b07cff', '#ff9f3a'];
    for (let r = 0; r < 4; r++) {
      const y = by - 44 + r * 11;
      rect(ctx, bx - 12, y, 24, 9, '#6b3f2a');
      for (let i = 0, x = bx - 11; x < bx + 10; i++) { const w = 2 + ((i + r) % 3 === 0 ? 1 : 0); rect(ctx, x, y + 1 + ((i + r) % 2), w, 8 - ((i + r) % 2), cs[(i + r * 2) % 6]); x += w + 1; }
      rect(ctx, bx - 13, y + 9, 26, 2, '#b07a45');
    }
  } else if (id === 'furni_lamp') {
    ellipse(ctx, bx, by - 30, 16, 14, 'rgba(255,240,170,0.25)');
    rect(ctx, bx - 6, by - 2, 12, 3, OUT); rect(ctx, bx - 1, by - 34, 2, 32, OUT);
    for (let i = 0; i < 10; i++) rect(ctx, bx - 5 - Math.floor(i / 2), by - 44 + i, 10 + Math.floor(i / 2) * 2, 1, i ? '#ffe3a0' : OUT);
    rect(ctx, bx - 10, by - 34, 20, 1, OUT);
  } else if (id === 'furni_plant') {
    rect(ctx, bx - 8, by - 12, 16, 12, OUT); rect(ctx, bx - 7, by - 11, 14, 11, '#e07a5f'); rect(ctx, bx - 8, by - 12, 16, 2, '#c95f47');
    for (const [dx, dy, r] of [[-8, -24, 6], [7, -26, 6], [0, -34, 7], [-4, -18, 5], [5, -18, 5]]) { ellipse(ctx, bx + dx, by + dy, r, r * 0.7, OUT); ellipse(ctx, bx + dx, by + dy, r - 1, r * 0.7 - 1, '#3f8f3a'); ellipse(ctx, bx + dx - 1, by + dy - 1, r / 2, r / 3, '#6cc070'); }
  } else if (id === 'furni_piano') {
    rect(ctx, bx - 20, by - 30, 40, 30, OUT); rect(ctx, bx - 19, by - 29, 38, 18, '#2b2b3a'); rect(ctx, bx - 19, by - 29, 38, 2, '#44445a');
    rect(ctx, bx - 19, by - 11, 38, 5, '#ffffff'); for (let x = bx - 17; x < bx + 18; x += 4) rect(ctx, x, by - 11, 2, 3, '#2b2b3a');
    rect(ctx, bx - 19, by - 6, 38, 5, '#2b2b3a'); rect(ctx, bx - 18, by - 1, 3, 2, OUT); rect(ctx, bx + 15, by - 1, 3, 2, OUT);
    rect(ctx, bx - 6, by - 26, 12, 8, '#fff6e6'); rect(ctx, bx - 4, by - 24, 1, 4, OUT); rect(ctx, bx, by - 23, 1, 4, OUT);
  } else if (id === 'furni_fishtank') {
    rect(ctx, bx - 16, by - 12, 32, 12, OUT); rect(ctx, bx - 15, by - 11, 30, 11, '#9c6b3f');
    rect(ctx, bx - 17, by - 34, 34, 22, OUT); rect(ctx, bx - 16, by - 33, 32, 20, '#8fd3ff'); rect(ctx, bx - 16, by - 33, 32, 3, '#bfe8ff');
    rect(ctx, bx - 16, by - 16, 32, 3, '#f7dc9b'); rect(ctx, bx - 10, by - 24, 1, 8, '#3f8f3a'); rect(ctx, bx - 8, by - 21, 1, 5, '#3f8f3a'); rect(ctx, bx + 11, by - 26, 1, 10, '#3f8f3a');
    for (const [x, y, c] of [[-3, -26, '#ff9f3a'], [6, -20, '#ff6f91']]) { ellipse(ctx, bx + x, by + y, 3, 2, c); rect(ctx, bx + x - 5, by + y - 1, 2, 3, c); rect(ctx, bx + x + 1, by + y - 1, 1, 1, OUT); }
    rect(ctx, bx + 2, by - 30, 1, 1, '#ffffff'); rect(ctx, bx + 3, by - 28, 1, 1, '#ffffff');
  } else if (id === 'furni_wardrobe') {
    rect(ctx, bx - 16, by - 46, 32, 46, OUT); rect(ctx, bx - 15, by - 45, 30, 44, '#ffc2d3'); rect(ctx, bx - 15, by - 45, 30, 3, '#ffe3ef');
    rect(ctx, bx, by - 42, 1, 38, OUT); rect(ctx, bx - 3, by - 26, 1, 4, '#e0a800'); rect(ctx, bx + 3, by - 26, 1, 4, '#e0a800');
    for (const dx of [-8, 7]) { rect(ctx, bx + dx - 2, by - 38, 2, 2, '#ff6f91'); rect(ctx, bx + dx + 1, by - 38, 2, 2, '#ff6f91'); rect(ctx, bx + dx - 2, by - 37, 5, 2, '#ff6f91'); rect(ctx, bx + dx - 1, by - 35, 3, 1, '#ff6f91'); }
    for (let i = 0; i < 6; i++) rect(ctx, bx - 8 - i, by - 52 + i, 16 + i * 2, 1, i ? '#b07cff' : OUT);
    rect(ctx, bx - 14, by - 1, 3, 2, OUT); rect(ctx, bx + 11, by - 1, 3, 2, OUT);
  } else if (id === 'furni_arcade') {
    rect(ctx, bx - 13, by - 44, 26, 44, OUT); rect(ctx, bx - 12, by - 43, 24, 42, '#5b8cff'); rect(ctx, bx - 12, by - 43, 24, 6, '#ff6f91');
    rect(ctx, bx - 9, by - 35, 18, 14, OUT); rect(ctx, bx - 8, by - 34, 16, 12, '#1f2350');
    rect(ctx, bx - 6, by - 31, 2, 2, '#ffe066'); rect(ctx, bx + 2, by - 28, 3, 3, '#8fe08a'); rect(ctx, bx - 3, by - 26, 6, 1, '#ff6f91');
    rect(ctx, bx - 12, by - 20, 24, 6, '#3f6fd8'); rect(ctx, bx - 7, by - 22, 2, 3, OUT); ellipse(ctx, bx - 6, by - 23, 2, 2, '#e84a5f');
    ellipse(ctx, bx + 4, by - 18, 1.5, 1.5, '#ffe066'); ellipse(ctx, bx + 8, by - 18, 1.5, 1.5, '#8fe08a');
    rect(ctx, bx - 9, by - 41, 18, 2, '#ffffff');
  }
}

function drawRug(ctx, id) {
  const cx = 100; const cy = 120;
  if (!id) return;
  ellipse(ctx, cx, cy, 46, 13, OUT);
  if (id === 'rug_round') {
    ellipse(ctx, cx, cy, 45, 12, '#ff9fb8');
    ellipse(ctx, cx, cy, 38, 9, '#ffc2d3');
    for (let a = 0; a < 12; a++) rect(ctx, Math.round(cx + Math.cos(a / 2) * 40), Math.round(cy + Math.sin(a / 2) * 10), 2, 1, '#ffffff');
  } else if (id === 'rug_grass') {
    ellipse(ctx, cx, cy, 45, 12, '#3f8f3a');
    for (let i = 0; i < 60; i++) {
      const x = cx - 40 + ((i * 37) % 80); const y = cy - 8 + ((i * 13) % 16);
      rect(ctx, x, y, 1, 2, i % 3 ? '#57a84b' : '#2f6f2c');
    }
  } else if (id === 'rug_check') {
    ellipse(ctx, cx, cy, 45, 12, '#e84a5f');
    for (let y = cy - 12; y <= cy + 12; y++) {
      for (let x = cx - 45; x <= cx + 45; x++) {
        const dx = (x - cx) / 45; const dy = (y - cy) / 12;
        if (dx * dx + dy * dy > 0.92) continue;
        if ((Math.floor((x - cx + 60) / 6) + Math.floor((y - cy + 60) / 4)) % 2) rect(ctx, x, y, 1, 1, '#fff6e6');
      }
    }
  } else if (id === 'rug_star') {
    ellipse(ctx, cx, cy, 45, 12, '#3d4a8a');
    ellipse(ctx, cx, cy, 40, 10, '#4a5aa8');
    for (const [x, y] of [[-30, -3], [-14, 4], [0, -5], [16, 3], [32, -2], [-22, -7], [24, 7], [8, 8]]) {
      rect(ctx, cx + x, cy + y, 1, 1, '#fff6c2'); rect(ctx, cx + x - 1, cy + y, 3, 1, '#ffe066'); rect(ctx, cx + x, cy + y - 1, 1, 3, '#ffe066');
    }
    ellipse(ctx, cx - 4, cy, 5, 4, '#fff3a0'); ellipse(ctx, cx - 2, cy - 1, 4, 3, '#4a5aa8');
  } else if (id === 'rug_heart') {
    ellipse(ctx, cx, cy, 45, 12, '#ffd9e3');
    for (let y = -9; y <= 9; y++) for (let x = -40; x <= 40; x++) {
      const hx = x / 26; const hy = -y / 9 + 0.25;
      if ((hx * hx + hy * hy - 1) ** 3 - hx * hx * hy ** 3 <= 0) rect(ctx, cx + x, cy + y, 1, 1, '#ff6f91');
    }
    ellipse(ctx, cx - 10, cy - 3, 4, 2, '#ffb3c6');
  } else if (id === 'rug_paw') {
    ellipse(ctx, cx, cy, 45, 12, '#c68642'); ellipse(ctx, cx, cy, 41, 10, '#d9a066');
    ellipse(ctx, cx, cy + 3, 11, 5, '#8a5a2b');
    for (const [dx, dy] of [[-14, -4], [-5, -7], [5, -7], [14, -4]]) ellipse(ctx, cx + dx, cy + dy, 4, 2.5, '#8a5a2b');
  } else if (id === 'rug_ocean') {
    ellipse(ctx, cx, cy, 45, 12, '#4fb3e8');
    for (let r = 0; r < 4; r++) for (let x = -40; x < 40; x += 1) { const y = Math.round(Math.sin(x / 4 + r) * 1.5) + r * 5 - 7; const dx = x / 45; const dy = y / 12; if (dx * dx + dy * dy < 0.85) rect(ctx, cx + x, cy + y, 1, 1, r % 2 ? '#bfe8ff' : '#8fd3ff'); }
  } else if (id === 'rug_rainbow') {
    const bands = ['#ff7f9f', '#ffb86b', '#ffe066', '#8fe08a', '#7cc7ff', '#b69cff'];
    bands.forEach((c, i) => ellipse(ctx, cx, cy, 45 - i * 6.5, 12 - i * 1.8, c));
  }
}

function drawBed(ctx, id, pos = BED) {
  const { x, y } = pos;
  if (id === 'bed_cloud') {
    ellipse(ctx, x, y, 25, 11, OUT);
    ellipse(ctx, x, y, 24, 10, '#ffffff');
    for (const [dx, dy] of [[-14, -6], [-4, -9], [8, -8], [17, -4]]) { ellipse(ctx, x + dx, y + dy, 7, 5, OUT); ellipse(ctx, x + dx, y + dy, 6, 4, '#ffffff'); }
    ellipse(ctx, x, y + 3, 20, 5, '#dde9ff');
    ellipse(ctx, x, y - 1, 16, 5, '#eaf2ff');
  } else if (id === 'bed_tent') {
    for (let i = 0; i < 26; i++) {
      const w = Math.round(i * 1.1);
      rect(ctx, x - w - 1, y - 26 + i, w * 2 + 2, 1, OUT);
      rect(ctx, x - w, y - 26 + i, w * 2, 1, i % 6 < 3 ? '#6cc070' : '#57a84b');
    }
    rect(ctx, x - 29, y, 58, 2, OUT);
    for (let i = 0; i < 18; i++) rect(ctx, x - Math.round(i * 0.55), y - 17 + i, Math.round(i * 1.1) + 1, 1, '#2d4a2a');
    rect(ctx, x - 1, y - 30, 2, 5, OUT); rect(ctx, x + 1, y - 30, 5, 3, '#ffe066');
    ellipse(ctx, x, y - 2, 8, 2.5, '#ff9fb8');
  } else if (id === 'bed_castle') {
    rect(ctx, x - 25, y - 14, 50, 22, OUT);
    rect(ctx, x - 24, y - 13, 48, 20, '#ffd9e3');
    for (const tx of [x - 24, x + 16]) {
      rect(ctx, tx - 1, y - 27, 10, 14, OUT); rect(ctx, tx, y - 26, 8, 13, '#ffc2d3');
      for (let i = 0; i < 6; i++) rect(ctx, tx + 4 - i * 0.8, y - 33 + i, i * 1.6 + 1, 1, '#b07cff');
      rect(ctx, tx + 3, y - 20, 2, 3, '#b07cff');
    }
    for (let i = x - 14; i < x + 14; i += 4) rect(ctx, i, y - 17, 3, 3, '#ffc2d3');
    ellipse(ctx, x, y - 2, 13, 4, '#ffffff'); ellipse(ctx, x - 5, y - 4, 5, 2, '#ffe3ef');
    rect(ctx, x - 3, y - 24, 6, 3, '#ffd23f'); rect(ctx, x - 3, y - 26, 1, 2, '#ffd23f'); rect(ctx, x, y - 26, 1, 2, '#ffd23f'); rect(ctx, x + 2, y - 26, 1, 2, '#ffd23f');
  } else if (id === 'bed_cushion') {
    ellipse(ctx, x, y, 22, 9, OUT); ellipse(ctx, x, y, 21, 8, '#7cc7ff'); ellipse(ctx, x, y - 1, 17, 6, '#a9dcff');
    for (const [dx, dy] of [[-14, 0], [14, 0], [0, -6], [0, 6]]) rect(ctx, x + dx, y + dy, 1, 1, '#3f8fcf');
    rect(ctx, x - 1, y - 1, 2, 2, '#3f8fcf');
  } else if (id === 'bed_car') {
    rect(ctx, x - 26, y - 12, 52, 18, OUT); rect(ctx, x - 25, y - 11, 50, 16, '#e84a5f'); rect(ctx, x - 25, y - 11, 50, 3, '#ff7f8f');
    rect(ctx, x - 12, y - 20, 24, 9, OUT); rect(ctx, x - 11, y - 19, 22, 8, '#bfe8ff'); rect(ctx, x - 1, y - 19, 2, 8, '#e84a5f');
    ellipse(ctx, x, y - 4, 15, 4, '#ffffff'); ellipse(ctx, x - 5, y - 5, 5, 2, '#ffe3ef');
    for (const dx of [-16, 16]) { ellipse(ctx, x + dx, y + 6, 6, 5, OUT); ellipse(ctx, x + dx, y + 6, 4, 3.5, '#4a4a5a'); rect(ctx, x + dx - 1, y + 5, 2, 2, '#c9d3e0'); }
    rect(ctx, x + 22, y - 8, 3, 3, '#ffe066'); rect(ctx, x - 25, y - 8, 2, 3, '#ff9f3a');
  } else if (id === 'bed_shell') {
    for (let i = 0; i < 9; i++) { const a = Math.PI * (0.1 + (i / 8) * 0.8); const ex = x + Math.cos(a) * -22; const ey = y - 6 - Math.sin(a) * 22; ellipse(ctx, (x + ex) / 2, (y - 4 + ey) / 2, 4, 12, OUT); }
    for (let i = 0; i < 9; i++) { const a = Math.PI * (0.1 + (i / 8) * 0.8); const ex = x + Math.cos(a) * -21; const ey = y - 6 - Math.sin(a) * 21; ellipse(ctx, (x + ex) / 2, (y - 4 + ey) / 2, 3, 11, i % 2 ? '#ffc2d3' : '#ffb0c4'); }
    ellipse(ctx, x, y, 25, 9, OUT); ellipse(ctx, x, y, 24, 8, '#ff9fc4'); ellipse(ctx, x, y - 1, 18, 5, '#fff0f6');
    ellipse(ctx, x + 14, y - 3, 3, 3, '#ffffff'); rect(ctx, x + 13, y - 4, 1, 1, '#e3dcff');
  } else if (id === 'bed_house') {
    rect(ctx, x - 22, y - 26, 44, 34, OUT);
    rect(ctx, x - 21, y - 20, 42, 27, '#f5d7a1');
    for (let i = 0; i < 16; i++) rect(ctx, x - 24 + i, y - 20 - i, 48 - i * 2, 2, i % 3 ? '#e84a5f' : '#c2334a');
    ellipse(ctx, x, y - 2, 9, 10, OUT); ellipse(ctx, x, y - 2, 8, 9, '#6b3f2a');
    rect(ctx, x - 21, y + 4, 42, 4, '#d9b07a');
    rect(ctx, x - 6, y - 16, 12, 4, '#fff6e6'); rect(ctx, x - 5, y - 15, 10, 2, '#b87f47');
  } else {
    ellipse(ctx, x, y, 24, 10, OUT);
    ellipse(ctx, x, y, 23, 9, '#b87f47');
    for (let i = -20; i < 22; i += 4) rect(ctx, x + i, y - 3, 2, 8, '#d49a5f');
    ellipse(ctx, x, y - 2, 18, 5, '#ff9fb8');
    ellipse(ctx, x - 3, y - 3, 10, 2, '#ffc2d3');
  }
}

function drawToy(ctx, id) {
  const x = 150; const y = 128;
  if (id === 'toy_ball') {
    ellipse(ctx, x, y, 5, 5, OUT); ellipse(ctx, x, y, 4, 4, '#ff5d7a');
    rect(ctx, x - 4, y - 1, 8, 2, '#ffe066'); rect(ctx, x - 2, y - 3, 1, 1, '#ffffff');
  } else if (id === 'toy_bone') {
    for (const dx of [-6, 6]) { ellipse(ctx, x + dx, y - 1, 2.5, 2.5, OUT); ellipse(ctx, x + dx, y + 2, 2.5, 2.5, OUT); }
    rect(ctx, x - 6, y - 1, 12, 4, OUT);
    for (const dx of [-6, 6]) { ellipse(ctx, x + dx, y - 1, 1.6, 1.6, '#fff6e6'); ellipse(ctx, x + dx, y + 2, 1.6, 1.6, '#fff6e6'); }
    rect(ctx, x - 6, y, 12, 2, '#fff6e6');
  } else if (id === 'toy_duck') {
    ellipse(ctx, x, y, 7, 5, OUT); ellipse(ctx, x + 4, y - 6, 4, 4, OUT);
    ellipse(ctx, x, y, 6, 4, '#ffe066'); ellipse(ctx, x + 4, y - 6, 3, 3, '#ffe066');
    rect(ctx, x + 7, y - 6, 3, 2, '#ff9f3a'); rect(ctx, x + 5, y - 7, 1, 1, OUT);
    ellipse(ctx, x - 1, y - 1, 3, 1.5, '#fff3a0');
  } else if (id === 'toy_cactus') {
    rect(ctx, x - 5, y - 4, 10, 7, OUT); rect(ctx, x - 4, y - 3, 8, 6, '#e07a5f');
    ellipse(ctx, x, y - 11, 3.5, 7, OUT); ellipse(ctx, x, y - 11, 2.5, 6, '#57a84b');
    rect(ctx, x - 6, y - 13, 3, 5, OUT); rect(ctx, x - 5, y - 12, 1, 3, '#57a84b');
    rect(ctx, x + 3, y - 15, 3, 5, OUT); rect(ctx, x + 4, y - 14, 1, 3, '#57a84b');
    rect(ctx, x, y - 18, 2, 2, '#ff9fb8');
  } else if (id === 'toy_rocket') {
    ellipse(ctx, x, y - 10, 5, 11, OUT); ellipse(ctx, x, y - 10, 4, 10, '#f5f5ff');
    rect(ctx, x - 7, y - 4, 4, 6, OUT); rect(ctx, x + 3, y - 4, 4, 6, OUT);
    rect(ctx, x - 6, y - 3, 3, 4, '#e84a5f'); rect(ctx, x + 3, y - 3, 3, 4, '#e84a5f');
    ellipse(ctx, x, y - 12, 2, 2, '#5bc0ff'); rect(ctx, x - 1, y - 13, 1, 1, '#fff');
    rect(ctx, x - 4, y - 19, 8, 3, '#e84a5f');
    rect(ctx, x - 2, y + 1, 4, 2, '#ffb000'); rect(ctx, x - 1, y + 3, 2, 1, '#ffe066');
  } else if (id === 'toy_blocks') {
    for (const [dx, dy, c] of [[-7, 0, '#e84a5f'], [1, 0, '#5b8cff'], [-3, -8, '#ffd23f']]) {
      rect(ctx, x + dx - 1, y + dy - 7, 9, 9, OUT); rect(ctx, x + dx, y + dy - 6, 7, 7, c); rect(ctx, x + dx + 2, y + dy - 4, 3, 3, '#ffffff');
    }
  } else if (id === 'toy_yarn') {
    ellipse(ctx, x, y - 1, 6, 6, OUT); ellipse(ctx, x, y - 1, 5, 5, '#ff7fa8');
    for (let i = -4; i <= 4; i += 2) rect(ctx, x + i, y - 5 + Math.abs(i) / 2, 1, 8 - Math.abs(i), '#ffc2d3');
    for (let i = 0; i < 10; i++) rect(ctx, x + 6 + i, y + 3 + Math.round(Math.sin(i / 2)), 1, 1, '#ff7fa8');
  } else if (id === 'toy_dino') {
    ellipse(ctx, x, y - 2, 7, 5, OUT); ellipse(ctx, x + 6, y - 9, 4, 3.5, OUT); rect(ctx, x + 3, y - 8, 4, 5, OUT);
    ellipse(ctx, x, y - 2, 6, 4, '#6cc070'); ellipse(ctx, x + 6, y - 9, 3, 2.5, '#6cc070'); rect(ctx, x + 4, y - 8, 2, 5, '#6cc070');
    rect(ctx, x - 10, y - 2, 4, 2, OUT); rect(ctx, x - 9, y - 2, 3, 1, '#6cc070');
    for (const dx of [-4, -1, 2]) rect(ctx, x + dx, y - 7, 2, 2, '#ffd23f');
    rect(ctx, x + 7, y - 10, 1, 1, OUT); rect(ctx, x - 4, y + 2, 2, 2, OUT); rect(ctx, x + 2, y + 2, 2, 2, OUT);
  } else if (id === 'toy_robot') {
    rect(ctx, x - 6, y - 8, 12, 11, OUT); rect(ctx, x - 5, y - 7, 10, 9, '#c9d3e0');
    rect(ctx, x - 5, y - 17, 10, 9, OUT); rect(ctx, x - 4, y - 16, 8, 7, '#e3e9f2');
    rect(ctx, x - 3, y - 14, 2, 2, '#5bc0ff'); rect(ctx, x + 1, y - 14, 2, 2, '#5bc0ff'); rect(ctx, x - 2, y - 11, 4, 1, OUT);
    rect(ctx, x, y - 20, 1, 3, OUT); ellipse(ctx, x + 0.5, y - 21, 1.5, 1.5, '#e84a5f');
    rect(ctx, x - 8, y - 6, 2, 6, OUT); rect(ctx, x + 6, y - 6, 2, 6, OUT); rect(ctx, x - 2, y - 5, 4, 3, '#ffd23f');
  } else if (id === 'toy_bear') {
    ellipse(ctx, x, y - 2, 6, 7, OUT); ellipse(ctx, x, y - 10, 5, 5, OUT);
    ellipse(ctx, x - 4, y - 14, 2, 2, OUT); ellipse(ctx, x + 4, y - 14, 2, 2, OUT);
    ellipse(ctx, x, y - 2, 5, 6, '#c68642'); ellipse(ctx, x, y - 10, 4, 4, '#c68642');
    ellipse(ctx, x - 4, y - 14, 1.2, 1.2, '#e0a96d'); ellipse(ctx, x + 4, y - 14, 1.2, 1.2, '#e0a96d');
    ellipse(ctx, x, y - 1, 3, 3, '#e0a96d');
    rect(ctx, x - 2, y - 11, 1, 1, OUT); rect(ctx, x + 2, y - 11, 1, 1, OUT); rect(ctx, x, y - 9, 1, 1, OUT);
    rect(ctx, x - 3, y - 6, 6, 1, '#ff5d7a');
  }
}

function drawBowl(ctx, full) {
  const { x, y } = BOWL;
  ellipse(ctx, x, y, 9, 4, OUT);
  rect(ctx, x - 8, y, 16, 4, OUT);
  ellipse(ctx, x, y + 4, 8, 2, OUT);
  rect(ctx, x - 7, y + 1, 14, 3, '#e85d75');
  ellipse(ctx, x, y, 8, 3, full ? '#c98a3e' : '#b83a52');
  if (full) for (let i = -6; i < 7; i += 3) rect(ctx, x + i, y - 1 - (i % 2 ? 1 : 0), 2, 2, i % 2 ? '#e0a45a' : '#a86b2d');
}

// env: 지금 시간·날씨 (없으면 맑은 낮)
export function renderRoom(decor = {}, env = null, { topTrim = true, beds = [BED] } = {}) {
  const c = document.createElement('canvas');
  c.width = SCENE_W; c.height = SCENE_H;
  const ctx = c.getContext('2d');
  drawWall(ctx, decor.wallpaper, topTrim);
  drawWindow(ctx, env);
  drawShelf(ctx);
  drawDeco(ctx, decor.deco === undefined ? 'deco_frame' : decor.deco);
  drawFloor(ctx, decor.floor);
  drawFurni(ctx, decor.furni);
  drawRug(ctx, decor.rug);
  for (const b of beds) drawBed(ctx, decor.bed, b); // 강아지마다 침대 하나씩
  drawToy(ctx, decor.toy);
  return c;
}

// 세로 화면용: 방 위아래로 이어지는 벽지·바닥 (방 그림은 그대로 두고 화면만 채워요)
export const EXT_H = 360;
export function renderRoomExt(decor = {}, env = null) {
  const src = document.createElement('canvas');
  src.width = SCENE_W; src.height = SCENE_H;
  const sctx = src.getContext('2d');
  drawWall(sctx, decor.wallpaper);
  drawFloor(sctx, decor.floor);
  const top = document.createElement('canvas');
  top.width = SCENE_W; top.height = EXT_H;
  const tctx = top.getContext('2d');
  const wallH = FLOOR_TOP - 8; // 위 몰딩·아래 걸레받이를 뺀 벽지 부분
  for (let y = EXT_H; y > -wallH; y -= wallH) tctx.drawImage(src, 0, 3, SCENE_W, wallH, 0, y - wallH, SCENE_W, wallH);
  rect(tctx, 0, 0, SCENE_W, 4, '#8a5429');
  rect(tctx, 0, 4, SCENE_W, 1, '#a86b3a');
  const bot = document.createElement('canvas');
  bot.width = SCENE_W; bot.height = EXT_H;
  const bctx = bot.getContext('2d');
  const floorH = SCENE_H - FLOOR_TOP;
  for (let y = 0; y < EXT_H; y += floorH) bctx.drawImage(src, 0, FLOOR_TOP, SCENE_W, floorH, 0, y, SCENE_W, floorH);
  // 아래로 갈수록 살짝 어둡게 (방 가운데에 눈이 가도록)
  const g = bctx.createLinearGradient(0, 0, 0, EXT_H);
  g.addColorStop(0, 'rgba(74,51,48,0)'); g.addColorStop(1, 'rgba(74,51,48,0.28)');
  bctx.fillStyle = g; bctx.fillRect(0, 0, SCENE_W, EXT_H);
  if (env && env.light && env.light !== '#ffffff') {
    for (const c of [tctx, bctx]) {
      c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = env.light; c.fillRect(0, 0, SCENE_W, EXT_H); c.restore();
    }
  }
  return { top, bot };
}

// ---------- 장면 ----------
const TRICK_TIME = {
  sit: 1.8, paw: 1.8, spin: 1.4, jump: 1.4, bow: 1.6, roll: 1.6, dance: 2.4, bang: 2.4, sing: 2.4,
  cloudroll: 2.2, bighug: 2.2, sniff: 2.2, salute: 1.8, propeller: 2.2, jellypaw: 2.4, // 스페셜 개인기
};

// 🐾 혼자 노는 몸짓 (초)
const ACT_TIME = { yawn: 1.9, stretch: 1.6, chase: 1.8, sniff: 2.4, scratch: 1.5, sit: 3.2, roll: 1.8 };
// 성격마다 자주 하는 몸짓
const ACT_BIAS = {
  sleepy: ['yawn', 'yawn', 'stretch', 'sit'],
  hyper: ['chase', 'chase', 'roll', 'scratch'],
  foodie: ['sniff', 'sniff', 'sit', 'yawn'],
  sweet: ['roll', 'sit', 'stretch', 'chase'],
  shy: ['sniff', 'sit', 'scratch', 'yawn'],
  smart: ['sit', 'sit', 'stretch', 'sniff'],
};
const ALL_ACTS = Object.keys(ACT_TIME);
// 욕구 말풍선이 뜨는 기준 (수치는 20 아래로 안 떨어져요)
const NEED_AT = 38;

export class Scene {
  constructor(canvas, overlay, handlers = {}) {
    this.canvas = canvas;
    this.overlay = overlay;
    this.ctx = canvas.getContext('2d');
    canvas.width = SCENE_W; canvas.height = SCENE_H;
    this.h = SCENE_H; // 세로 화면에서 바닥을 더 늘리면 커져요 (setExtraFloor)
    this.extra = 0;
    this.area = { ...AREA };
    this.ctx.imageSmoothingEnabled = false;
    this.handlers = handlers;
    this.entities = new Map();
    this.particles = [];
    this.decor = {};
    this.env = envAt();
    this.envT = performance.now();
    this.bg = renderRoom({}, this.env);
    this.weatherFx = [];
    this.bowlFull = 0;
    this.showNames = false;
    this.showBowl = true;
    this.poops = [];
    this.treats = new Map(); // 간식 파티용
    this.partyMode = false;
    this.running = true;
    this.last = performance.now();
    canvas.addEventListener('pointerdown', (e) => this.onPointer(e));
    // 간식 파티: 누른 채로 끌면 강아지가 손가락을 졸졸 따라와요
    canvas.addEventListener('pointermove', (e) => {
      if (!this.partyMode || !this.dragging || performance.now() - this.dragT < 90) return;
      this.dragT = performance.now();
      this.partyTap(e, false);
    });
    const endDrag = () => { this.dragging = false; };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('pointerleave', endDrag);
    const loop = (t) => {
      if (!this.running) return;
      const dt = Math.min(0.1, (t - this.last) / 1000);
      this.last = t;
      if (!this.paused) {
        this.update(dt);
        this.draw();
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  // 🛏️ 침대 자리: 강아지 수만큼. 세로로 늘린 방에서는 왼쪽 메뉴를 피해 뒷벽 앞에 나란히
  bedSpots() {
    const n = Math.max(1, Math.min(3, this.bedCount ?? 1));
    if (this.extra) return [{ x: 72, y: 100 }, { x: 120, y: 100 }, { x: 166, y: 100 }].slice(0, n);
    return [BED, { x: 86, y: 100 }, { x: 136, y: 100 }].slice(0, n);
  }

  setBeds(n) {
    n = Math.max(1, Math.min(3, n | 0));
    if (n === this.bedCount) return;
    this.bedCount = n;
    this.bg = this.makeBg();
  }

  toL(nx, ny) { const a = this.area; return { x: a.x0 + nx * (a.x1 - a.x0), y: a.y0 + ny * (a.y1 - a.y0) }; }
  toN(x, y) { const a = this.area; return { x: (x - a.x0) / (a.x1 - a.x0), y: (y - a.y0) / (a.y1 - a.y0) }; }

  // 방 그림(+ 늘린 바닥)을 다시 만들어요
  makeBg() {
    const room = renderRoom(this.decor, this.env, { topTrim: !this.ext, beds: this.bedSpots() });
    if (!this.extra) return room;
    const c = document.createElement('canvas');
    c.width = SCENE_W; c.height = this.h;
    const x = c.getContext('2d');
    x.drawImage(room, 0, 0);
    // 늘린 바닥은 바닥 무늬만 이어 그려요 (가구는 원래 방에만)
    const f = document.createElement('canvas');
    f.width = SCENE_W; f.height = SCENE_H;
    drawFloor(f.getContext('2d'), this.decor?.floor);
    // 걸레받이 그림자 아래(18줄)부터 54줄을 이어 붙여요 (바닥 무늬 주기 9·18줄과 딱 맞아 이음매가 안 보여요)
    const from = FLOOR_TOP + 18; const tileH = 54;
    for (let y = SCENE_H; y < this.h; y += tileH) x.drawImage(f, 0, from, SCENE_W, tileH, 0, y, SCENE_W, tileH);
    return c;
  }

  // 📱 세로 화면: 강아지가 걸을 수 있는 바닥을 아래로 더 늘려요 (늘린 만큼 걸어 다녀요)
  setExtraFloor(extra) {
    extra = Math.max(0, Math.round(extra));
    if (extra === this.extra) return;
    // 지금 강아지들의 자리(비율)를 지켜요
    const keep = [...this.entities.values()].map((e) => [e, this.toN(e.x, e.y), this.toN(e.tx ?? e.x, e.ty ?? e.y)]);
    this.extra = extra;
    this.h = SCENE_H + extra;
    this.canvas.height = this.h;
    this.ctx.imageSmoothingEnabled = false;
    this.area = { ...AREA, y1: AREA.y1 + extra };
    for (const [e, p, t] of keep) { const a = this.toL(p.x, p.y); const b = this.toL(t.x, t.y); e.x = a.x; e.y = a.y; e.tx = b.x; e.ty = b.y; }
    this.bg = this.makeBg();
  }

  destroy() {
    this.running = false;
    this.overlay.replaceChildren();
  }

  setDecor(decor) { this.decor = decor ?? {}; this.bg = this.makeBg(); this.drawExt(); }

  // 세로 화면에서 방 위아래를 채우는 캔버스 2개를 연결해요
  setExt(top, bot) { this.ext = top && bot ? { top, bot } : null; this.bg = this.makeBg(); this.drawExt(); }

  drawExt() {
    if (!this.ext) return;
    const r = renderRoomExt(this.decor, this.env);
    for (const k of ['top', 'bot']) {
      const c = this.ext[k];
      c.width = r[k].width; c.height = r[k].height;
      const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(r[k], 0, 0);
    }
  }

  // 30초마다 시간·날씨를 다시 보고 창밖을 새로 그려요
  refreshEnv(force = false) {
    const now = performance.now();
    if (!force && now - this.envT < 30_000) return;
    this.envT = now;
    const prev = this.env;
    this.env = envAt();
    if (force || prev.weather !== this.env.weather || prev.sky[0] !== this.env.sky[0] || prev.season !== this.env.season) {
      this.bg = this.makeBg();
    }
    if (prev.light !== this.env.light) this.drawExt();
  }

  // 내 강아지 수치 (0~100): 배고프면 🍖, 지저분하면 냄새, 심심하면 💗 말풍선
  setNeeds(id, needs) {
    const e = this.entities.get(id);
    if (e) e.needs = needs;
  }

  act(e, name) {
    e.state = 'act'; e.act = name; e.stateT = 0; e.tx = e.x; e.ty = e.y;
    if (name === 'sniff') e.facing = -e.facing || 1;
    this.handlers.onAct?.(e, name);
  }

  // info: { dog, nickname, x, y (0~1), mine, home, auto }
  upsert(id, info) {
    let e = this.entities.get(id);
    if (!e) {
      const p = this.toL(info.x ?? Math.random(), info.y ?? Math.random());
      e = {
        id, x: p.x, y: p.y, tx: p.x, ty: p.y, facing: Math.random() < 0.5 ? 1 : -1,
        state: 'idle', t: 0, stateT: 0, idleFor: 2 + Math.random() * 3,
        tag: el('div', { class: 'name-tag' }), bubble: null,
      };
      this.overlay.append(e.tag);
      this.entities.set(id, e);
    }
    Object.assign(e, { dog: info.dog, nickname: info.nickname, mine: !!info.mine, home: !!info.home, auto: !!info.auto, bedIndex: info.bedIndex ?? 0 });
    e.tag.textContent = info.nickname ?? '';
    if (info.dog?.special) e.tag.prepend(el('small', { class: 'tag-special' }, info.dog.original ? '👑 ' : '✨ '));
    e.tag.classList.toggle('special', !!info.dog?.special);
    e.tag.classList.toggle('mine', e.mine);
    return e;
  }

  // 💭 소원 말풍선 (눌러서 무슨 부탁인지 봐요). ask가 null이면 지워요
  setAsk(id, ask, onTap) {
    const e = this.entities.get(id);
    if (!e) return;
    if (!ask) { e.ask?.node.remove(); e.ask = null; return; }
    if (e.ask?.key === `${ask.id}`) return;
    e.ask?.node.remove();
    const node = el('button', { class: `ask-bubble ${ask.color}`, type: 'button', 'aria-label': '강아지의 소원' }, el('span', {}, ask.emoji), el('b', {}, '?'));
    node.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); });
    node.addEventListener('click', (ev) => { ev.stopPropagation(); onTap?.(); });
    this.overlay.append(node);
    e.ask = { node, key: `${ask.id}` };
  }

  // 숫자 팝업: [{ text, cls }] 를 강아지 머리 위로 톡톡 띄워요
  popNumbers(id, items) {
    const e = this.entities.get(id);
    if (!e || !items.length) return;
    const sx = this.canvas.getBoundingClientRect().width / SCENE_W || 1;
    items.forEach((it, i) => {
      const node = el('div', { class: `num-pop ${it.cls ?? ''}` }, it.text);
      const x = (e.x + (i % 2 ? 10 : -10) * (i ? 1 : 0)) * sx;
      const y = (e.y - 44 - i * 9) * sx;
      node.style.left = `${x}px`; node.style.top = `${y}px`;
      node.style.animationDelay = `${i * 0.12}s`;
      this.overlay.append(node);
      setTimeout(() => node.remove(), 1600 + i * 120);
    });
  }

  remove(id) {
    const e = this.entities.get(id);
    if (!e) return;
    e.tag.remove();
    e.bubble?.node.remove();
    e.ask?.node.remove();
    this.entities.delete(id);
  }

  clear() {
    for (const id of [...this.entities.keys()]) this.remove(id);
    this.particles = [];
  }

  moveTo(id, nx, ny) {
    const e = this.entities.get(id);
    if (!e || e.state === 'trick' || e.state === 'care') return;
    const p = this.toL(Math.min(1, Math.max(0, nx)), Math.min(1, Math.max(0, ny)));
    e.tx = p.x; e.ty = p.y;
    e.state = 'walk';
  }

  norm(id) {
    const e = this.entities.get(id);
    return e ? this.toN(e.tx, e.ty) : { x: 0.5, y: 0.5 };
  }

  trick(id, trick) {
    const e = this.entities.get(id);
    if (!e || !e.dog || e.dog.atSchool) return;
    e.state = 'trick'; e.trick = trick; e.stateT = 0; e.tx = e.x; e.ty = e.y;
    if (trick === 'dance' || trick === 'sing') this.burst(e, 'note', 3);
    if (trick === 'jump' || trick === 'spin') this.burst(e, 'sparkle', 2);
    if (trick === 'cloudroll' || trick === 'propeller') this.burst(e, 'sparkle', 3);
    if (trick === 'bighug') this.burst(e, 'heart', 5);
    if (trick === 'sniff') this.burst(e, 'surprise', 1);
    if (trick === 'salute') this.burst(e, 'star', 2);
    if (trick === 'jellypaw') this.burst(e, 'paw', 3);
  }

  // action: feed | brush | pet | love
  care(id, action) {
    const e = this.entities.get(id);
    if (!e) return;
    e.state = 'care'; e.care = action; e.stateT = 0; e.tx = e.x; e.ty = e.y;
    if (action === 'feed') {
      this.bowlFull = 3;
      e.x = Math.min(e.x, BOWL.x - 22); e.tx = e.x; e.facing = 1;
      if (Math.abs(e.y - BOWL.y) > 4) { e.y = BOWL.y + 3; e.ty = e.y; }
    }
    if (action === 'brush') { this.burst(e, 'sparkle', 4); this.bubbles(e); }
    if (action === 'pet' || action === 'love') this.burst(e, 'heart', action === 'love' ? 5 : 3);
  }

  // 😤 귀찮아요! 성격마다 다른 거절 동작
  refuse(id, act) {
    const e = this.entities.get(id);
    if (!e) return;
    e.pokes = [];
    if (act === 'run') {
      const far = e.x < (this.area.x0 + this.area.x1) / 2 ? this.area.x1 - 10 : this.area.x0 + 10;
      e.state = 'walk'; e.stateT = 0; e.tx = far; e.ty = this.area.y0 + Math.random() * (this.area.y1 - this.area.y0);
      this.burst(e, 'sweat', 1);
    } else if (act === 'nap') {
      e.state = 'sleep'; e.stateT = 0; e.sleepFor = 4; e.tx = e.x; e.ty = e.y;
    } else if (act === 'hide') {
      this.sleep(id, 5);
      this.burst(e, 'surprise', 1);
    } else if (act === 'beg') {
      this.trick(id, 'sit');
      this.burst(e, 'food', 2);
    } else {
      e.state = 'idle'; e.stateT = 0; e.idleFor = 3; e.tx = e.x; e.ty = e.y;
      e.facing = -(e.facing || 1); // 홱!
      this.particles.push({ icon: 'sweat', x: e.x + e.facing * 10, y: e.y - 30, vx: e.facing * 6, vy: -10, life: 0.9, age: 0, small: true });
    }
  }

  sleep(id, seconds = 6) {
    const e = this.entities.get(id);
    if (!e) return;
    const spots = this.bedSpots();
    const bed = spots[Math.min(spots.length - 1, e.bedIndex ?? 0)];
    e.state = 'toBed'; e.tx = bed.x + 4; e.ty = bed.y + 4; e.sleepFor = seconds;
  }

  bubble(id, kind, value) {
    const e = this.entities.get(id);
    if (!e) return;
    e.bubble?.node.remove();
    const node = el('div', { class: `bubble ${kind}` });
    if (kind === 'sticker') node.append(iconCanvas(value, 3));
    else node.textContent = value;
    this.overlay.append(node);
    e.bubble = { node, until: performance.now() + 4000 };
  }

  burst(e, icon, n) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        icon, x: e.x + (Math.random() - 0.5) * 20, y: e.y - 30 - Math.random() * 6,
        vx: (Math.random() - 0.5) * 12, vy: -14 - Math.random() * 10, life: 1.4 + Math.random() * 0.6, age: -i * 0.15,
      });
    }
  }

  bubbles(e) {
    for (let i = 0; i < 6; i++) {
      this.particles.push({
        bubble: true, x: e.x + (Math.random() - 0.5) * 24, y: e.y - 12 - Math.random() * 14,
        vx: (Math.random() - 0.5) * 6, vy: -8 - Math.random() * 6, life: 1.2 + Math.random(), age: -i * 0.12, r: 1 + Math.floor(Math.random() * 2),
      });
    }
  }

  effectAt(id, icon, n = 3) {
    const e = this.entities.get(id);
    if (e) this.burst(e, icon, n);
  }

  hit(x, y) {
    let best = null;
    for (const e of this.entities.values()) {
      if (!e.dog || e.dog.atSchool) continue;
      if (Math.abs(x - e.x) < 16 && y < e.y + 3 && y > e.y - 34) {
        if (!best || e.y > best.y) best = e;
      }
    }
    return best;
  }

  // 똥 (정규화 좌표). 누르면 치워요.
  setPoops(list = []) {
    this.poops = list.map((p) => ({ ...p, ...this.toL(p.x, p.y) }));
  }

  // 간식 파티 중에는 쓰다듬기 대신 무조건 이동! 간식 근처를 누르면 그 간식으로 바로 달려가요
  partyTap(ev, marker) {
    const r = this.canvas.getBoundingClientRect();
    let x = ((ev.clientX - r.left) / r.width) * SCENE_W;
    let y = ((ev.clientY - r.top) / r.height) * this.h;
    let best = null; let bestD = 26;
    for (const t of this.treats.values()) {
      const d = Math.hypot(t.lx - x, (t.ly - y) * 1.3);
      if (d < bestD) { best = t; bestD = d; }
    }
    if (best) { x = best.lx; y = best.ly; }
    const cx = Math.min(this.area.x1, Math.max(this.area.x0, x)); const cy = Math.min(this.area.y1, Math.max(this.area.y0, y));
    if (marker) this.particles.push({ marker: true, x: cx, y: cy, vx: 0, vy: 0, life: 0.5, age: 0 });
    this.handlers.onFloorTap?.(this.toN(cx, cy), { party: true });
  }

  onPointer(ev) {
    if (this.partyMode) {
      this.dragging = true; this.dragT = performance.now();
      return this.partyTap(ev, true);
    }
    const r = this.canvas.getBoundingClientRect();
    const x = ((ev.clientX - r.left) / r.width) * SCENE_W;
    const y = ((ev.clientY - r.top) / r.height) * this.h;
    const poop = this.poops.find((p) => Math.abs(p.x - x) < 8 && y > p.y - 11 && y < p.y + 3);
    if (poop && this.handlers.onPoopTap) {
      this.poops = this.poops.filter((p) => p !== poop);
      for (let i = 0; i < 3; i++) this.particles.push({ icon: 'sparkle', x: poop.x + (Math.random() - 0.5) * 10, y: poop.y - 12, vx: (Math.random() - 0.5) * 14, vy: -12, life: 1, age: -i * 0.1 });
      return this.handlers.onPoopTap(poop.id);
    }
    const e = this.hit(x, y);
    if (e) {
      const combo = this.poke(e);
      return this.handlers.onDogTap?.(e, combo);
    }
    if (y > FLOOR_TOP + 10) {
      const cx = Math.min(this.area.x1, Math.max(this.area.x0, x)); const cy = Math.min(this.area.y1, Math.max(this.area.y0, y));
      this.particles.push({ marker: true, x: cx, y: cy, vx: 0, vy: 0, life: 0.7, age: 0 });
      this.handlers.onFloorTap?.(this.toN(cx, cy));
    }
  }

  // ---------- 간식 파티 ----------
  addTreat(t) {
    const p = this.toL(t.x, t.y);
    this.treats.set(t.id, { ...t, lx: p.x, ly: p.y, born: performance.now(), fall: 40 });
  }

  removeTreat(id) { this.treats.delete(id); }

  clearTreats() { this.treats.clear(); }

  // 강아지를 톡 누르면 말랑하게 찌그러졌다가 폴짝! 연속으로 누르면 빙글 돌아요.
  poke(e) {
    const now = performance.now();
    e.pokes = (e.pokes ?? []).filter((t) => now - t < 1500);
    e.pokes.push(now);
    e.pokeT = 0.45;
    if (e.state === 'sleep') { e.state = 'idle'; e.stateT = 0; e.idleFor = 3; }
    if (e.state === 'idle' || e.state === 'walk') { e.state = 'idle'; e.stateT = 0; e.idleFor = 3; e.tx = e.x; e.ty = e.y; }
    this.particles.push({ icon: 'heart', x: e.x + (Math.random() - 0.5) * 10, y: e.y - 30, vx: 0, vy: -18, life: 0.8, age: 0, small: true });
    if (e.pokes.length >= 4) {
      e.pokes = [];
      this.trick(e.id, 'spin');
      return 'spin';
    }
    return e.pokes.length;
  }

  // 같이 놀기: from 강아지가 to 강아지에게 달려가서 함께 폴짝폴짝 뛰어놀아요.
  playTogether(fromId, toId) {
    const a = this.entities.get(fromId); const b = this.entities.get(toId);
    if (!a || !b || !a.dog || !b.dog || a.dog.atSchool || b.dog.atSchool) return;
    const side = a.x < b.x ? -1 : 1;
    a.tx = Math.min(this.area.x1, Math.max(this.area.x0, b.x + side * 20));
    a.ty = b.y;
    a.state = 'rush'; a.stateT = 0; a.partner = toId;
    b.state = 'idle'; b.stateT = 0; b.idleFor = 6; b.tx = b.x; b.ty = b.y;
  }

  update(dt) {
    for (const e of this.entities.values()) {
      e.t += dt; e.stateT += dt;
      if (!e.dog || e.dog.atSchool) continue;
      const speed = 30 * (PERSONALITIES[e.dog.personality]?.speed ?? 1) * (this.partyMode ? 2.2 : 1);
      if (e.pokeT > 0) e.pokeT -= dt;
      if (e.state === 'walk' || e.state === 'toBed' || e.state === 'rush') {
        const dx = e.tx - e.x; const dy = e.ty - e.y;
        const d = Math.hypot(dx, dy);
        if (d < 1) {
          e.x = e.tx; e.y = e.ty;
          if (e.state === 'toBed') { e.state = 'sleep'; e.stateT = 0; }
          else if (e.state === 'rush') this.startFrolic(e);
          else { e.state = 'idle'; e.stateT = 0; e.idleFor = 3 + Math.random() * 5; }
        } else {
          // 걸을 때 발밑에 흙먼지가 폴폴
          if (Math.floor(e.t * 6) !== Math.floor((e.t - dt) * 6)) {
            this.particles.push({ dust: true, x: e.x - e.facing * 8, y: e.y - 1, vx: -e.facing * 6, vy: -4, life: 0.45, age: 0 });
          }
          const step = Math.min(d, speed * (e.state === 'rush' ? 2.2 : 1) * dt);
          e.x += (dx / d) * step; e.y += (dy / d) * step;
          if (Math.abs(dx) > 0.5) e.facing = dx > 0 ? 1 : -1;
        }
      } else if (e.state === 'trick' && e.stateT > (TRICK_TIME[e.trick] ?? 1.5)) {
        e.state = 'idle'; e.stateT = 0; e.idleFor = 2 + Math.random() * 3; e.facing = e.facing || 1;
      } else if (e.state === 'frolic' && e.stateT > 2.4) {
        e.state = 'idle'; e.stateT = 0; e.idleFor = 2 + Math.random() * 3;
      } else if (e.state === 'care' && e.stateT > 1.8) {
        e.state = 'idle'; e.stateT = 0; e.idleFor = 2 + Math.random() * 3;
      } else if (e.state === 'act') {
        if (e.act === 'sniff' && Math.floor(e.stateT * 3) !== Math.floor((e.stateT - dt) * 3)) {
          this.particles.push({ dust: true, x: e.x + e.facing * 12, y: e.y - 1, vx: e.facing * 5, vy: -5, life: 0.4, age: 0 });
        }
        if (e.stateT > (ACT_TIME[e.act] ?? 1.5)) { e.state = 'idle'; e.stateT = 0; e.idleFor = 2 + Math.random() * 3; }
      } else if (e.state === 'sleep') {
        if (Math.random() < dt * 0.6) this.particles.push({ icon: 'sleepy', x: e.x + 8, y: e.y - 24, vx: 4, vy: -8, life: 1.6, age: 0, small: true });
        if (e.stateT > (e.sleepFor ?? 6)) { e.state = 'idle'; e.stateT = 0; e.idleFor = 2; }
      } else if (e.state === 'idle' && e.auto && !(this.partyMode && e.mine) && e.stateT > e.idleFor) {
        // 혼자 놀기: 가끔 산책하고, 혼자 노는 몸짓도 하고, 잠꾸러기는 침대로 가서 낮잠을 자요.
        // 밤(10시~아침 7시)에는 졸려서 침대에서 오래 자요.
        const sleepy = this.env?.sleepy && !this.partyMode;
        const nap = sleepy ? Math.max(0.6, PERSONALITIES[e.dog.personality]?.napChance ?? 0.1) : (PERSONALITIES[e.dog.personality]?.napChance ?? 0.1);
        const r = Math.random();
        if (r < nap) this.sleep(e.id, sleepy ? 14 + Math.random() * 16 : 5 + Math.random() * 6);
        else if (r < nap + 0.32 && !this.partyMode) {
          const bias = ACT_BIAS[e.dog.personality] ?? ALL_ACTS;
          const pool = sleepy ? ['yawn', 'yawn', 'stretch', ...bias] : [...bias, ...ALL_ACTS];
          this.act(e, pool[Math.floor(Math.random() * pool.length)]);
        } else {
          const nx = Math.random(); const ny = Math.random();
          this.moveTo(e.id, nx, ny);
          if (e.mine) this.handlers.onMove?.({ x: nx, y: ny });
        }
      }
      if (e.bubble && performance.now() > e.bubble.until) { e.bubble.node.remove(); e.bubble = null; }
    }
    if (this.bowlFull > 0) this.bowlFull -= dt;
    const now = performance.now();
    for (const [id, t] of this.treats) {
      if (t.fall > 0) t.fall = Math.max(0, t.fall - dt * 160);
      if (now - t.born > 6000) this.treats.delete(id);
    }
    if (this.treats.size && this.handlers.onTreatNear) {
      const me = [...this.entities.values()].find((e) => e.mine);
      if (me) {
        for (const t of this.treats.values()) {
          if (!t.pending && t.fall === 0 && Math.abs(t.lx - me.x) < 15 && Math.abs(t.ly - me.y) < 9) {
            t.pending = true;
            this.handlers.onTreatNear(t, this.toN(me.x, me.y));
          }
        }
      }
    }
    this.updateWeather(dt);
    for (const p of this.particles) {
      p.age += dt;
      if (p.age < 0) continue;
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 4 * dt;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);
  }

  // 창밖 날씨 입자 (창문 안 좌표)
  updateWeather(dt) {
    const kind = this.env?.weather;
    const want = { snow: 16, rain: 22, petals: 7, leaves: 6 }[kind] ?? 0;
    if (this.weatherKind !== kind) { this.weatherKind = kind; this.weatherFx = []; }
    while (this.weatherFx.length < want) {
      this.weatherFx.push({ x: Math.random() * WIN.w, y: Math.random() * WIN.h, s: 0.6 + Math.random() * 0.8, ph: Math.random() * 6.28, c: Math.random() });
    }
    const speed = { snow: 7, rain: 70, petals: 9, leaves: 10 }[kind] ?? 0;
    for (const f of this.weatherFx) {
      f.ph += dt * 2;
      f.y += speed * f.s * dt;
      f.x += kind === 'rain' ? -speed * 0.25 * dt : Math.sin(f.ph) * (kind === 'snow' ? 4 : 9) * dt + (kind === 'snow' ? 0 : 3 * dt);
      if (f.y > WIN.h) { f.y = -2; f.x = Math.random() * WIN.w; }
      if (f.x < -2) f.x += WIN.w + 2; else if (f.x > WIN.w + 2) f.x -= WIN.w + 2;
    }
  }

  // 창밖: 별 · 달 · 눈 · 비 · 꽃잎 · 낙엽 (방 조명 위에 그려서 또렷하게)
  drawWindowFx(ctx) {
    const env = this.env;
    if (!env) return;
    const t = performance.now() / 1000;
    ctx.save();
    ctx.beginPath(); ctx.rect(WIN.x, WIN.y, WIN.w, WIN.h); ctx.clip();
    if (env.stars) {
      const a = Math.min(1, (env.dark - 0.55) / 0.3);
      STARS.forEach(([sx, sy], i) => {
        ctx.globalAlpha = a * (0.45 + 0.55 * Math.abs(Math.sin(t * 1.3 + i * 1.7)));
        rect(ctx, WIN.x + sx, WIN.y + sy, 1, 1, '#fff7d6');
      });
      // 초승달
      ctx.globalAlpha = a;
      ellipse(ctx, WIN.x + 38, WIN.y + 7, 4, 4, '#fff1b8');
      ellipse(ctx, WIN.x + 40, WIN.y + 6, 3.5, 3.5, env.sky[0]);
      ctx.globalAlpha = 1;
    }
    const kind = this.weatherKind;
    for (const f of this.weatherFx) {
      const px = Math.round(WIN.x + f.x); const py = Math.round(WIN.y + f.y);
      if (kind === 'snow') { rect(ctx, px, py, f.s > 1.1 ? 2 : 1, f.s > 1.1 ? 2 : 1, '#ffffff'); }
      else if (kind === 'rain') { ctx.globalAlpha = 0.75; rect(ctx, px, py, 1, 3, '#d6e6ff'); ctx.globalAlpha = 1; }
      else if (kind === 'petals') { rect(ctx, px, py, 2, 1, f.c > 0.5 ? '#ffc2d6' : '#ffe0ea'); }
      else if (kind === 'leaves') { rect(ctx, px, py, 2, 2, f.c > 0.6 ? '#e07b2e' : f.c > 0.3 ? '#f2a541' : '#b8572a'); }
    }
    ctx.restore();
    if (kind) drawWindowFrame(ctx);
  }

  // 방 조명: 노을엔 따뜻하게, 밤엔 어둑하고 가운데만 은은하게
  drawLighting(ctx) {
    const env = this.env;
    if (!env || env.light === '#ffffff') return;
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = env.light;
    ctx.fillRect(0, 0, SCENE_W, this.h);
    if (env.dark > 0.3) {
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(96, 104, 8, 96, 104, 110);
      g.addColorStop(0, `rgba(255,196,128,${0.2 * env.dark})`);
      g.addColorStop(1, 'rgba(255,196,128,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, SCENE_W, this.h);
    }
    ctx.restore();
  }

  // 💭 욕구 말풍선 / 냄새 / 반짝 (내 강아지만)
  drawNeeds(ctx, e, x, headY) {
    const n = e.needs;
    if (!n || e.state === 'sleep' || e.state === 'toBed') return;
    const t = e.t;
    // 지저분해요: 냄새 선이 꼬물꼬물 + 파리 한 마리
    if (n.cleanliness < NEED_AT) {
      const w = Math.floor(t * 3) % 2;
      ctx.fillStyle = 'rgba(122,154,74,0.85)';
      for (const dx of [-7, 0, 7]) {
        ctx.fillRect(x + dx + w, headY + 6, 1, 2); ctx.fillRect(x + dx + 1 - w, headY + 3, 1, 2);
      }
      const fx = Math.round(x + Math.cos(t * 4) * 12); const fy = Math.round(headY + 4 + Math.sin(t * 7) * 4);
      rect(ctx, fx, fy, 2, 1, '#2c2a33'); rect(ctx, fx, fy - 1, 1, 1, Math.floor(t * 20) % 2 ? '#cfe6ff' : '#2c2a33');
    }
    if (e.bubble || e.state === 'care' || e.state === 'trick') return;
    const icon = n.fullness < NEED_AT ? 'food' : n.affection < NEED_AT ? 'heart' : null;
    if (icon && Math.floor((t + 1) / 4) % 2 === 0) {
      // 생각 풍선 (소원 말풍선이 오른쪽에 있으면 왼쪽에 띄워요)
      const left = !!e.ask || x > SCENE_W - 24;
      const bx = left ? Math.max(1, x - 21) : x + 7;
      const by = Math.max(1, Math.round(headY - 12 + Math.sin(t * 3)));
      rect(ctx, bx - 1, by - 1, 15, 13, OUT);
      rect(ctx, bx, by, 13, 11, '#ffffff');
      const tx = left ? bx + 14 : bx - 3;
      rect(ctx, tx, by + 12, 2, 2, OUT); rect(ctx, tx + (left ? 1 : 0), by + 12, 1, 1, '#ffffff');
      const ic = iconCanvas(icon);
      ctx.drawImage(ic, bx + 2, by + 1, 9, 9);
    }
    // 기분 최고: 반짝반짝
    if (n.fullness >= 80 && n.cleanliness >= 80 && n.affection >= 80 && Math.random() < 0.012) {
      this.particles.push({ icon: 'sparkle', x: x + (Math.random() - 0.5) * 22, y: headY + 6, vx: (Math.random() - 0.5) * 6, vy: -10, life: 1.1, age: 0, small: true });
    }
  }

  startFrolic(a) {
    const b = this.entities.get(a.partner);
    a.state = 'frolic'; a.stateT = 0;
    if (b && b.dog && !b.dog.atSchool) {
      b.state = 'frolic'; b.stateT = 0.2; b.tx = b.x; b.ty = b.y;
      a.facing = b.x > a.x ? 1 : -1; b.facing = -a.facing;
      for (let i = 0; i < 4; i++) {
        this.particles.push({ icon: 'heart', x: (a.x + b.x) / 2 + (Math.random() - 0.5) * 16, y: a.y - 28, vx: (Math.random() - 0.5) * 10, vy: -16, life: 1.5, age: -i * 0.3 });
      }
    }
  }

  // 현재 상태 → 스프라이트 포즈
  pose(e) {
    const d = e.dog;
    const fluff = d.fluff > 60 ? 2 : d.fluff > 20 ? 1 : 0;
    const base = { fluff, equip: d.equip, tail: Math.floor(e.t * 3) % 2 };
    const moodEyes = d.mood === 'sad' ? 'sad' : 'open';
    let pose = 'stand'; let opts = { ...base, eyes: moodEyes }; let dy = 0; let rot = 0; let facing = e.facing;
    const blink = e.t % 4 < 0.12;
    if (blink && opts.eyes === 'open') opts.eyes = 'closed';
    switch (e.state) {
      case 'walk': case 'toBed':
        pose = Math.floor(e.t * 7) % 2 ? 'walk1' : 'walk2';
        dy = Math.floor(e.t * 7) % 2 ? -1 : 0;
        if (d.mood === 'happy') opts.mouth = 'tongue';
        break;
      case 'sleep':
        pose = 'lie'; opts = { ...base, tail: 0, eyes: 'closed' };
        break;
      case 'care': {
        const s = e.stateT;
        opts = { ...base, eyes: 'happy', mouth: 'tongue', tail: Math.floor(s * 8) % 2 };
        if (e.care === 'feed') { opts.headDy = Math.floor(s * 5) % 2 ? 3 : 2; opts.mouth = 'open'; opts.eyes = 'closed'; }
        if (e.care === 'pet' || e.care === 'love') { pose = 'front'; }
        if (e.care === 'brush') { pose = 'front'; dy = Math.floor(s * 6) % 2 ? -1 : 0; }
        break;
      }
      case 'trick': {
        const s = e.stateT;
        opts = { ...base, eyes: 'happy', mouth: 'tongue', tail: Math.floor(s * 8) % 2 };
        switch (e.trick) {
          case 'sit': pose = 'sit'; break;
          case 'paw': pose = s > 0.4 ? 'paw' : 'sit'; break;
          case 'spin': facing = Math.floor(s * 8) % 2 ? 1 : -1; dy = -Math.round(Math.abs(Math.sin(s * 8)) * 3); break;
          case 'jump': dy = -Math.round(Math.abs(Math.sin(s * Math.PI * 1.4)) * 16); pose = dy < -4 ? 'walk1' : 'stand'; break;
          case 'bow': pose = s > 0.3 && s < 1.3 ? 'bow' : 'stand'; opts.eyes = pose === 'bow' ? 'closed' : 'happy'; break;
          case 'roll': pose = 'lie'; rot = Math.floor(s * 6) % 4; opts.eyes = 'happy'; break;
          case 'dance': pose = 'beg'; facing = Math.floor(s * 3) % 2 ? 1 : -1; dy = -Math.round(Math.abs(Math.sin(s * 6)) * 3); opts.mouth = 'open'; break;
          case 'bang': if (s < 0.5) { pose = 'beg'; } else { pose = 'lie'; rot = 2; opts.eyes = 'closed'; opts.mouth = 'tongue'; } break;
          case 'sing': pose = 'front'; opts.mouth = Math.floor(s * 4) % 2 ? 'open' : 'closed'; opts.eyes = 'closed'; opts.headDy = -1; break;
          // 스페셜 개인기
          case 'cloudroll': pose = 'lie'; rot = Math.floor(s * 8) % 4; dy = -Math.round(Math.abs(Math.sin(s * 6)) * 4); opts.eyes = 'happy'; break;
          case 'bighug': pose = s > 0.3 && s < 1.9 ? 'beg' : 'front'; opts.eyes = 'closed'; opts.mouth = 'tongue'; dy = -Math.round(Math.abs(Math.sin(s * 3)) * 2); break;
          case 'sniff': pose = 'bow'; facing = Math.floor(s * 2) % 2 ? 1 : -1; opts.eyes = s > 1.5 ? 'open' : 'closed'; opts.mouth = s > 1.5 ? 'open' : 'closed'; break;
          case 'salute': pose = s > 0.3 ? 'paw' : 'sit'; opts.eyes = 'open'; opts.mouth = 'closed'; break;
          case 'jellypaw': if (s < 0.6) { pose = 'lie'; opts.eyes = 'closed'; } else { pose = 'paw'; opts.eyes = 'happy'; opts.mouth = s > 1.4 ? 'tongue' : 'open'; } break;
          case 'propeller': pose = 'stand'; opts.tail = Math.floor(s * 20) % 2; dy = -Math.round(Math.abs(Math.sin(s * 4)) * (s > 1 ? 8 : 3)); break;
          default: break;
        }
        break;
      }
      case 'act': {
        const s = e.stateT;
        opts = { ...base, eyes: 'open', tail: Math.floor(s * 6) % 2 };
        switch (e.act) {
          case 'yawn':
            pose = 'sit';
            opts.eyes = 'closed';
            opts.mouth = s > 0.35 && s < 1.3 ? 'open' : 'closed';
            opts.headDy = s > 0.35 && s < 1.3 ? -1 : 0;
            break;
          case 'stretch': pose = s < 1.25 ? 'bow' : 'stand'; opts.eyes = s < 1.25 ? 'closed' : 'happy'; opts.mouth = s > 0.3 && s < 1.1 ? 'open' : 'closed'; break;
          case 'chase': facing = Math.floor(s * 7) % 2 ? 1 : -1; dy = -Math.round(Math.abs(Math.sin(s * 9)) * 3); opts.eyes = 'happy'; opts.mouth = 'tongue'; opts.tail = Math.floor(s * 16) % 2; break;
          case 'sniff': pose = Math.floor(s * 3) % 3 === 2 ? 'stand' : 'bow'; facing = Math.floor(s / 1.2) % 2 ? -e.facing : e.facing; break;
          case 'scratch': pose = 'sit'; dy = Math.floor(s * 12) % 2 ? -1 : 0; opts.eyes = 'happy'; break;
          case 'sit': pose = Math.floor(s / 1.6) % 2 ? 'front' : 'sit'; opts.tail = Math.floor(s * 5) % 2; if (s % 3 < 0.12) opts.eyes = 'closed'; break;
          case 'roll': if (s > 0.2 && s < 1.5) { pose = 'lie'; rot = Math.floor(s * 5) % 4; } opts.eyes = 'happy'; opts.mouth = 'tongue'; break;
          default: break;
        }
        break;
      }
      case 'rush':
        pose = Math.floor(e.t * 10) % 2 ? 'walk1' : 'walk2';
        dy = Math.floor(e.t * 10) % 2 ? -2 : 0;
        opts.mouth = 'tongue'; opts.eyes = 'happy';
        break;
      case 'frolic': {
        const s = e.stateT;
        pose = Math.floor(s * 4) % 2 ? 'beg' : 'stand';
        dy = -Math.round(Math.abs(Math.sin(s * 7)) * 5);
        opts = { ...base, eyes: 'happy', mouth: 'open', tail: Math.floor(s * 10) % 2 };
        break;
      }
      default:
        if (d.mood === 'happy' && Math.floor(e.t / 3) % 3 === 0) opts.mouth = 'tongue';
        // 가끔 화면(나)을 바라봐요
        if (Math.floor((e.t + (e.id % 7)) / 3.5) % 3 === 1) pose = 'front';
    }
    if (e.pokeT > 0) {
      pose = 'front';
      opts = { ...opts, eyes: 'happy', mouth: 'tongue', tail: Math.floor(e.t * 12) % 2 };
    }
    return { pose, opts, dy, rot, facing };
  }

  draw() {
    const { ctx } = this;
    this.refreshEnv();
    ctx.drawImage(this.bg, 0, 0);
    if (this.showBowl) drawBowl(ctx, this.bowlFull > 0);
    // 똥 (냄새 선이 살랑살랑)
    const pic = iconCanvas('poop');
    for (const p of this.poops) {
      ctx.drawImage(pic, Math.round(p.x - 5), Math.round(p.y - 9));
      const w = Math.floor(performance.now() / 300) % 2;
      ctx.fillStyle = 'rgba(122,154,74,0.7)';
      ctx.fillRect(Math.round(p.x - 3 + w), Math.round(p.y - 14), 1, 3);
      ctx.fillRect(Math.round(p.x + 2 - w), Math.round(p.y - 15), 1, 3);
    }
    // 파티 간식 (떨어지는 연출, 사라지기 전 깜빡깜빡)
    const tnow = performance.now();
    for (const t of this.treats.values()) {
      const age = tnow - t.born;
      if (age > 4500 && Math.floor(age / 120) % 2) continue;
      const ic = iconCanvas(t.kind === 'star' ? 'star' : 'coin');
      if (t.fall === 0) ellipse(ctx, t.lx, t.ly + 1, 4, 1.5, 'rgba(74,51,48,0.25)');
      ctx.drawImage(ic, Math.round(t.lx - ic.width / 2), Math.round(t.ly - ic.height - t.fall + Math.sin(age / 150)));
    }
    const list = [...this.entities.values()].filter((e) => e.dog && !e.dog.atSchool).sort((a, b) => a.y - b.y);
    const needs = [];
    const rect = this.canvas.getBoundingClientRect();
    const sx = rect.width / SCENE_W;
    for (const e of list) {
      const { pose, opts, dy, rot, facing } = this.pose(e);
      const spr = dogSprite(e.dog.breed, e.dog.stage, pose, opts);
      const x = Math.round(e.x); const y = Math.round(e.y);
      // 그림자
      ctx.fillStyle = 'rgba(74,51,48,0.22)';
      ellipse(ctx, x, y + 1, 11 + e.dog.stage * 2, 2.5, 'rgba(74,51,48,0.22)');
      ctx.save();
      ctx.translate(x, y + dy);
      if (rot) {
        ctx.translate(0, -12);
        ctx.rotate((rot * Math.PI) / 2);
        ctx.translate(0, 12);
      }
      if (e.pokeT > 0) {
        // 말랑 찌그러짐 → 폴짝
        const k = 1 - e.pokeT / 0.45;
        const squash = k < 0.35 ? Math.sin((k / 0.35) * Math.PI) * 0.22 : 0;
        const hop = k >= 0.35 ? Math.round(Math.sin(((k - 0.35) / 0.65) * Math.PI) * 7) : 0;
        ctx.translate(0, -hop);
        ctx.scale(1 + squash * 0.7, 1 - squash);
      }
      if (facing < 0 && pose !== 'front') ctx.scale(-1, 1);
      ctx.drawImage(spr.canvas, pose === 'front' ? -DOG_W / 2 : -DOG_W / 2 + 2, -FOOT);
      ctx.restore();
      // 이름표와 말풍선 (DOM, 선명한 글씨)
      const headY = y + dy - 38 + (e.dog.stage === 0 ? 8 : e.dog.stage === 1 ? 4 : 0);
      if (e.mine && e.needs) needs.push([e, x, headY]);
      e.tag.style.display = this.showNames || e.bubble ? 'block' : 'none';
      e.tag.style.transform = `translate(${x * sx}px, ${(y + 4) * sx}px) translate(-50%, 0)`;
      if (e.bubble) e.bubble.node.style.transform = `translate(${x * sx}px, ${headY * sx}px) translate(-50%, -100%)`;
      if (e.ask) {
        // 오른쪽 끝에 있으면 말풍선을 왼쪽에 띄워서 잘리지 않게
        const left = x > SCENE_W - 44;
        e.ask.node.style.transform = `translate(${(x + (left ? -12 : 12)) * sx}px, ${(headY - 2 + Math.sin(performance.now() / 330) * 1.5) * sx}px) translate(${left ? '-90%' : '-10%'}, -100%)`;
      }
    }
    for (const e of this.entities.values()) {
      if (!e.dog || e.dog.atSchool) e.tag.style.display = 'none';
    }
    this.drawLighting(ctx);
    this.drawWindowFx(ctx);
    for (const [e, x, headY] of needs) this.drawNeeds(ctx, e, x, headY);
    for (const p of this.particles) {
      if (p.age < 0) continue;
      const alpha = Math.min(1, (p.life - p.age) * 2);
      ctx.globalAlpha = alpha;
      if (p.marker) {
        // 바닥을 누른 곳에 동그라미 + 발자국
        const k = p.age / p.life;
        ctx.globalAlpha = 1 - k;
        const r = 3 + k * 9;
        for (let a = 0; a < 16; a++) {
          const ang = (a / 16) * Math.PI * 2;
          ctx.fillStyle = '#fff6e6';
          ctx.fillRect(Math.round(p.x + Math.cos(ang) * r), Math.round(p.y + Math.sin(ang) * r * 0.45), 1, 1);
        }
        const ic = iconCanvas('paw');
        ctx.drawImage(ic, Math.round(p.x - 3), Math.round(p.y - 4), 7, 7);
      } else if (p.dust) {
        ctx.globalAlpha = 1 - p.age / p.life;
        ctx.fillStyle = '#f5e6cf';
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
        ctx.fillRect(Math.round(p.x) + 2, Math.round(p.y) + 1, 1, 1);
      } else if (p.bubble) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.r + 1, p.r + 1);
        ctx.fillStyle = '#8fd3ff';
        ctx.fillRect(Math.round(p.x) + p.r, Math.round(p.y) + p.r, 1, 1);
      } else {
        const ic = iconCanvas(p.icon);
        const s = p.small ? 0.7 : 1;
        ctx.drawImage(ic, Math.round(p.x - (ic.width * s) / 2), Math.round(p.y), Math.round(ic.width * s), Math.round(ic.height * s));
      }
      ctx.globalAlpha = 1;
    }
  }
}

// 스티커/효과에서 쓰는 도구 모음 내보내기
export { toNorm, toLogical };
