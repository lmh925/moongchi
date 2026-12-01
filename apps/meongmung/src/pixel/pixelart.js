// 🎨 멍뭉고치 코지 픽셀아트 생성기
// 강아지(64×64)와 방(세로 180×320)을 픽셀 단위로 그려요. 외부 그림 파일 없이 코드만으로.
//
// 그리는 순서 (모든 그림 공통 규칙)
//  1) 부품마다 모양(마스크)을 픽셀로 채워요 (원·타원·캡슐·다각형)
//  2) 부품 안에 색 영역을 칠해요 (털색·크림색·분홍 …)
//  3) 빛은 왼쪽 위 → 오른쪽 아래 가장자리는 그림자, 왼쪽 위 가장자리는 하이라이트
//  4) 뒤에 있는 부품의 경계는 그 부품의 진한 색으로 (안쪽 선)
//  5) 바깥 테두리는 검정 대신 따뜻한 진갈색 (컬러 아웃라인)
//  6) 마지막에 눈·코·입·볼터치를 픽셀로 얹어요

// ---------- 팔레트 (따뜻한 파스텔, 그림자는 붉은 보라 쪽으로 · 하이라이트는 노란 쪽으로) ----------
export const OUTLINE = '#5e3b3a';
export const PAL = {
  coat: { base: '#f2a463', shade: '#d98251', light: '#fbc58f', line: '#b9643f' },
  coatDark: { base: '#dd8a55', shade: '#c26e47', light: '#eaa36e', line: '#a5553a' },
  cream: { base: '#fff3e2', shade: '#f0d6c0', light: '#ffffff', line: '#d6b49c' },
  pink: { base: '#f5a9ae', shade: '#e48c97', light: '#fcc6c6', line: '#c9707f' },
  white: { base: '#fbf7f2', shade: '#e8ddd3', light: '#ffffff', line: '#cbb9aa' },
  shiba: { base: '#e58a4a', shade: '#c96c3c', light: '#f3a86a', line: '#a8532f' },
  apricot: { base: '#e7aa72', shade: '#cf8b58', light: '#f3c594', line: '#b06e44' },
  tan: { base: '#ecc597', shade: '#d6a676', light: '#f6dbb5', line: '#b98a5e' },
};
const EYE = '#3d2b30';
const BLUSH = '#f7a3a8';

// ---------- 격자와 도형 ----------
class Part {
  constructor(name, z, w, h) {
    this.name = name; this.z = z; this.w = w; this.h = h;
    this.mask = new Uint8Array(w * h);
    this.key = new Array(w * h).fill(null); // 픽셀마다 팔레트 이름
  }
  in(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h && this.mask[y * this.w + x] === 1; }
  set(x, y, key) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.mask[y * this.w + x] = 1; this.key[y * this.w + x] = key;
  }
  // 이미 있는 픽셀만 다른 색으로 (영역 칠하기)
  paint(x, y, key) { if (this.in(x, y)) this.key[y * this.w + x] = key; }
  ellipse(cx, cy, rx, ry, key, op = 'set') {
    for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) {
      for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
        const dx = (x + 0.5 - cx) / rx; const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this[op](x, y, key);
      }
    }
    return this;
  }
  capsule(x0, y0, x1, y1, r, key, op = 'set') {
    const minx = Math.floor(Math.min(x0, x1) - r - 1); const maxx = Math.ceil(Math.max(x0, x1) + r + 1);
    const miny = Math.floor(Math.min(y0, y1) - r - 1); const maxy = Math.ceil(Math.max(y0, y1) + r + 1);
    const vx = x1 - x0; const vy = y1 - y0; const L = vx * vx + vy * vy || 1;
    for (let y = miny; y <= maxy; y++) {
      for (let x = minx; x <= maxx; x++) {
        const px = x + 0.5; const py = y + 0.5;
        const t = Math.max(0, Math.min(1, ((px - x0) * vx + (py - y0) * vy) / L));
        const dx = px - (x0 + vx * t); const dy = py - (y0 + vy * t);
        if (dx * dx + dy * dy <= r * r) this[op](x, y, key);
      }
    }
    return this;
  }
  poly(pts, key, op = 'set') {
    const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
        const px = x + 0.5; const py = y + 0.5;
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i]; const [xj, yj] = pts[j];
          if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
        }
        if (inside) this[op](x, y, key);
      }
    }
    return this;
  }
  rect(x, y, w, h, key, op = 'set') {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this[op](i, j, key);
    return this;
  }
}

// 부품들을 합쳐 색 배열로: 음영 → 안쪽 선 → 바깥 테두리
function compose(parts, w, h, { outline = OUTLINE, shadeDepth = 2 } = {}) {
  const px = new Array(w * h).fill(null);
  const owner = new Int16Array(w * h).fill(-1);
  const sorted = [...parts].sort((a, b) => a.z - b.z);
  sorted.forEach((p, pi) => {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!p.mask[i]) continue;
        const pal = PAL[p.key[i]] ?? PAL.coat;
        // 같은 부품 안에서 아래·오른쪽 가장자리 = 그림자, 왼쪽 위 = 하이라이트
        const sameKey = (xx, yy) => p.in(xx, yy);
        let c = pal.base;
        if (!sameKey(x, y + shadeDepth) || !sameKey(x + shadeDepth, y + 1)) c = pal.shade;
        else if (!sameKey(x - 1, y - 1) && !sameKey(x, y - 1)) c = pal.light;
        px[i] = c; owner[i] = pi;
      }
    }
  });
  // 안쪽 선: 앞 부품과 맞닿은 뒤 부품 가장자리
  const out = px.slice();
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x; const o = owner[i];
      if (o < 0) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = x + dx; const yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const o2 = owner[yy * w + xx];
        if (o2 > o) { out[i] = (PAL[sorted[o].key[i]] ?? PAL.coat).line; break; }
      }
    }
  }
  // 바깥 테두리 (1픽셀, 컬러 아웃라인)
  const final = out.slice();
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (out[y * w + x]) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = x + dx; const yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < w && yy < h && out[yy * w + xx]) { final[y * w + x] = outline; break; }
      }
    }
  }
  return final;
}

function toCanvas(colors, w, h, dy = 0) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  for (let i = 0; i < colors.length; i++) {
    if (!colors[i]) continue;
    ctx.fillStyle = colors[i];
    ctx.fillRect(i % w, Math.floor(i / w) + dy, 1, 1);
  }
  return c;
}

function dot(colors, w, x, y, c) { if (x >= 0 && y >= 0 && x < w) colors[y * w + x] = c; }

// ---------- 견종 ----------
export const BREEDS = {
  corgi: { name: '웰시코기', coat: 'coat', dark: 'coatDark', ear: 'tall', tail: 'puff', blaze: true, socks: true },
  shiba: { name: '시바견', coat: 'shiba', dark: 'shiba', ear: 'small', tail: 'curl', cheeks: true, socks: true },
  maltese: { name: '말티즈', coat: 'white', dark: 'white', ear: 'drop', tail: 'puff', bow: true, outline: '#8a6f66' },
  poodle: { name: '토이 푸들', coat: 'apricot', dark: 'apricot', ear: 'drop', tail: 'puff', fluffy: true },
  chihuahua: { name: '치와와', coat: 'tan', dark: 'tan', ear: 'big', tail: 'thin', socks: true },
};

// ---------- 강아지 (64×64) ----------
// pose: stand | walk | sit | sleep, f: 프레임 번호, mood: normal | happy | blink | sad
export const DOG = 64;
export function drawDog(breedId = 'corgi', { pose = 'stand', f = 0, mood = 'normal' } = {}) {
  const b = BREEDS[breedId];
  const W = DOG; const H = DOG;
  const parts = [];
  const P = (name, z) => { const p = new Part(name, z, W, H); parts.push(p); return p; };
  const coat = b.coat; const dark = b.dark; const cream = b.socks || b.blaze || b.cheeks ? 'cream' : coat;

  // 프레임별 움직임
  const walkA = [-2, -1, 1, 2, 1, -1][f % 6]; // 앞다리·뒷다리 흔들림
  const bob = pose === 'walk' ? [0, 1, 1, 0, 1, 1][f % 6] : pose === 'stand' ? [0, 0, 1, 1][f % 4] : 0;
  const tailSwing = [0, 1, 2, 1, 0, -1][f % 6];

  let head = { x: 46, y: 25 + bob };
  if (pose === 'sit') head = { x: 43, y: 24 + (f % 4 > 1 ? 1 : 0) };
  if (pose === 'sleep') head = { x: 46, y: 45 };

  // 꼬리
  const tail = P('tail', 1);
  if (pose !== 'sleep') {
    const tx = (pose === 'sit' ? 15 : 13) + (pose === 'walk' || mood === 'happy' ? tailSwing : 0);
    const ty = pose === 'sit' ? 56 : 35 + bob;
    if (b.tail === 'puff') tail.ellipse(tx, ty, 4.5, 4, 'cream').ellipse(tx + 2, ty - 1, 3, 3, coat === 'white' ? 'white' : coat, 'paint');
    if (b.tail === 'curl') tail.ellipse(tx + 2, ty - 5, 5, 5, coat).ellipse(tx + 2, ty - 5, 2, 2, 'cream', 'paint');
    if (b.tail === 'thin') tail.capsule(tx + 3, ty + 1, tx - 2, ty - 7, 1.6, coat);
  }

  if (pose === 'sleep') {
    // 엎드려 자기: 길게 누운 몸, 앞발 쭉
    const body = P('body', 3).ellipse(29, 52, 18, 7.5, coat);
    if (b.socks) body.ellipse(38, 57, 9, 3, 'cream', 'paint');
    P('paws', 7).capsule(44, 58, 57, 58, 2.3, b.socks ? 'cream' : coat);
    if (b.tail === 'puff') P('tail2', 2).ellipse(11, 52, 4, 3.5, 'cream');
  } else if (pose === 'sit') {
    const body = P('body', 3).ellipse(33, 46, 11, 13, coat).ellipse(28, 53, 11, 7, coat);
    body.ellipse(39, 46, 5.5, 10, cream, 'paint');
    P('legFF', 2).capsule(36, 48, 36, 58, 2.6, dark).rect(33, 56, 6, 3, cream, 'paint');
    P('haunch', 4).ellipse(26, 54, 8.5, 6.5, coat).ellipse(33, 59, 5, 2.2, cream, 'paint');
    P('legNF', 5).capsule(42, 48, 42, 58, 3, coat).rect(39, 56, 7, 3, cream, 'paint');
  } else {
    const swing = pose === 'walk' ? walkA : 0;
    const lift = (s) => (pose === 'walk' && s > 0 ? 1 : 0);
    // 먼 쪽 다리 (조금 진한 색)
    P('legFB', 2).capsule(19, 45 + bob, 19 - swing, 55 - lift(-swing), 2.8, dark).rect(15, 53, 9, 3, cream, 'paint');
    P('legFF', 2).capsule(40, 45 + bob, 40 + swing, 55 - lift(swing), 2.8, dark).rect(36, 53, 9, 3, cream, 'paint');
    const body = P('body', 3);
    if (b.fluffy) {
      for (let a = 0; a < 12; a++) body.ellipse(29 + Math.cos((a / 12) * 6.28) * 14, 41 + bob + Math.sin((a / 12) * 6.28) * 8, 4.5, 4.5, coat);
    }
    body.ellipse(29, 41 + bob, 17, 10, coat);
    if (b.socks || b.blaze) body.ellipse(30, 50 + bob, 15, 5, 'cream', 'paint').ellipse(41, 42 + bob, 6, 8, 'cream', 'paint');
    // 가까운 쪽 다리
    P('legNB', 4).capsule(23, 47 + bob, 23 + swing, 56 - lift(swing), 3.1, coat).rect(19, 54, 9, 3, b.socks ? 'cream' : coat, 'paint');
    P('legNF', 4).capsule(44, 47 + bob, 44 - swing, 56 - lift(-swing), 3.1, coat).rect(40, 54, 9, 3, b.socks ? 'cream' : coat, 'paint');
  }

  // 머리
  const hx = head.x; const hy = head.y;
  const earFar = P('earFar', 5); const earNear = P('earNear', 7);
  if (b.ear === 'tall' || b.ear === 'big' || b.ear === 'small') {
    const s = (b.ear === 'big' ? 1.15 : b.ear === 'small' ? 0.7 : 0.88);
    const back = pose === 'sleep' ? 5 : 0; // 잘 때는 귀가 뒤로 눕혀져요
    earFar.poly([[hx - 9, hy - 8], [hx - 11 - back, hy - 9 - 12 * s + back], [hx - 9 - back, hy - 10 - 12 * s + back], [hx - 2, hy - 12]], dark);
    earNear.poly([[hx + 1, hy - 11], [hx + 4 - back, hy - 11 - 13 * s + back], [hx + 6 - back, hy - 11 - 13 * s + back], [hx + 11, hy - 8]], coat);
    earNear.poly([[hx + 3, hy - 11], [hx + 5 - back, hy - 11 - 9 * s + back], [hx + 9, hy - 9]], 'pink', 'paint');
  } else {
    earFar.ellipse(hx + 5, hy - 7, 3.5, 5, dark);
    earNear.ellipse(hx - 7, hy + 3, 4.5, 9, b.fluffy ? coat : dark);
  }
  const headP = P('head', 6);
  if (b.fluffy) for (let a = 0; a < 10; a++) headP.ellipse(hx + Math.cos((a / 10) * 6.28) * 11, hy + Math.sin((a / 10) * 6.28) * 10, 4.2, 4.2, coat);
  headP.ellipse(hx, hy, 12.5, 12, coat);
  if (b.blaze) headP.ellipse(hx + 2, hy - 6, 1.8, 6, 'cream', 'paint');
  if (b.cheeks) headP.ellipse(hx + 5, hy + 7, 8, 4.5, 'cream', 'paint');
  headP.ellipse(hx + 8, hy + 5, 6.5, 4.8, b.fluffy ? 'apricot' : 'cream', 'paint');
  if (b.ear === 'drop') { const near = earNear; void near; }

  const colors = compose(parts, W, H, { outline: b.outline ?? OUTLINE });

  // 얼굴 (픽셀로 얹기)
  const ex1 = hx - 2; const ex2 = hx + 6; const ey = hy - 2;
  const asleep = pose === 'sleep' || mood === 'blink';
  if (asleep) {
    for (const ex of [ex1, ex2]) { dot(colors, W, ex - 1, ey + 2, EYE); dot(colors, W, ex, ey + 3, EYE); dot(colors, W, ex + 1, ey + 2, EYE); }
  } else if (mood === 'happy') {
    for (const ex of [ex1, ex2]) { dot(colors, W, ex - 1, ey + 2, EYE); dot(colors, W, ex, ey + 1, EYE); dot(colors, W, ex + 1, ey + 2, EYE); }
  } else {
    for (const ex of [ex1, ex2]) {
      const ew = ex === ex2 ? 3 : 2;
      for (let yy = 0; yy < 3; yy++) for (let xx = 0; xx < ew; xx++) dot(colors, W, ex + xx, ey + yy, EYE);
      dot(colors, W, ex, ey, '#ffffff');
      if (mood === 'sad') { dot(colors, W, ex - 1, ey - 2, EYE); dot(colors, W, ex, ey - 2, EYE); }
    }
  }
  // 코
  for (const [xx, yy] of [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1]]) dot(colors, W, hx + 11 + xx, hy + 1 + yy, EYE);
  dot(colors, W, hx + 11, hy + 1, '#8a6464');
  // 입
  if (mood === 'happy') {
    dot(colors, W, hx + 9, hy + 6, OUTLINE); dot(colors, W, hx + 10, hy + 7, '#e9707c'); dot(colors, W, hx + 11, hy + 7, '#e9707c'); dot(colors, W, hx + 12, hy + 6, OUTLINE);
    dot(colors, W, hx + 10, hy + 8, '#f39aa2'); dot(colors, W, hx + 11, hy + 8, '#f39aa2');
  } else {
    dot(colors, W, hx + 10, hy + 6, OUTLINE); dot(colors, W, hx + 11, hy + 7, OUTLINE); dot(colors, W, hx + 12, hy + 6, OUTLINE);
  }
  // 볼터치
  dot(colors, W, hx + 3, hy + 4, BLUSH); dot(colors, W, hx + 4, hy + 4, BLUSH);
  // 말티즈 리본
  if (b.bow) {
    for (const [xx, yy] of [[-1, -1], [-2, -2], [-2, 0], [1, -1], [2, -2], [2, 0], [0, -1]]) dot(colors, W, hx - 3 + xx, hy - 12 + yy, '#f08a9c');
  }
  return toCanvas(colors, W, H, 2);
}

// ---------- 방 (세로 180×320) ----------
export const ROOM_W = 180;
export const ROOM_H = 320;

export function drawRoom({ t = 0, night = false } = {}) {
  const W = ROOM_W; const H = ROOM_H;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const FLOOR = 168;

  // 벽지: 복숭아색 + 작은 꽃무늬
  R(0, 0, W, FLOOR, '#f8e0c9');
  for (let y = 10; y < FLOOR - 30; y += 16) {
    for (let x = (y / 16) % 2 ? 4 : 12; x < W; x += 16) {
      R(x, y, 1, 1, '#eec3a6'); R(x - 1, y + 1, 3, 1, '#eec3a6'); R(x, y + 2, 1, 1, '#eec3a6');
    }
  }
  R(0, 0, W, 4, '#e9bd97'); R(0, 4, W, 1, '#d9a47f');
  // 징두리 판
  R(0, FLOOR - 30, W, 30, '#ecbd92'); R(0, FLOOR - 30, W, 1, OUTLINE); R(0, FLOOR - 29, W, 1, '#f6d2ad');
  for (let x = 4; x < W; x += 30) { R(x, FLOOR - 25, 24, 20, '#e2ac80'); R(x, FLOOR - 25, 24, 1, '#d29a6f'); R(x, FLOOR - 6, 24, 1, '#f3cba3'); }
  // 바닥: 나무 마루 (판마다 색이 조금씩 달라요)
  R(0, FLOOR, W, H - FLOOR, '#e8b07c');
  const tones = ['#e8b07c', '#e3a874', '#ecb886'];
  let row = 0;
  for (let y = FLOOR + 2; y < H; y += 11, row++) {
    for (let x = -((row * 23) % 40); x < W; x += 40) {
      R(Math.max(0, x), y, 40, 10, tones[(row * 3 + Math.floor((x + 80) / 40)) % 3]);
      R(Math.max(0, x), y, 40, 1, '#f2c592');
      R(x, y, 1, 10, '#c98d5c');
    }
    R(0, y + 10, W, 1, '#c98d5c');
  }
  R(0, FLOOR, W, 3, '#c5875a'); R(0, FLOOR, W, 1, OUTLINE);

  // 창문 (하늘은 단계별 띠 색)
  const wx = 52; const wy = 30; const ww = 76; const wh = 62;
  R(wx - 6, wy - 6, ww + 12, wh + 12, OUTLINE); R(wx - 5, wy - 5, ww + 10, wh + 10, '#d39463'); R(wx - 5, wy - 5, ww + 10, 1, '#e8b282');
  const sky = night ? ['#26306a', '#2e3a7a', '#38478a', '#43559a'] : ['#9fd5f0', '#b1def3', '#c4e7f6', '#d7f0f9'];
  sky.forEach((col, i) => R(wx, wy + i * 10, ww, 10, col));
  R(wx, wy + 40, ww, wh - 40, sky[3]);
  if (!night) {
    R(wx + 56, wy + 8, 8, 8, '#fff2a8'); R(wx + 55, wy + 9, 10, 6, '#fff2a8'); R(wx + 57, wy + 7, 6, 10, '#fff2a8');
    // 흘러가는 구름 (1픽셀씩)
    for (const [cx0, cy, len, sp] of [[0, 14, 16, 1], [40, 26, 12, 0.6]]) {
      const cx = wx + ((cx0 + Math.floor(t * sp * 3)) % (ww + 24)) - 12;
      for (let i = 0; i < len; i++) { const x = cx + i; if (x >= wx && x < wx + ww) { R(x, wy + cy, 1, 3, '#ffffff'); if (i > 2 && i < len - 3) R(x, wy + cy - 2, 1, 2, '#ffffff'); } }
    }
  } else {
    for (const [sx, sy, k] of [[8, 8, 0], [30, 16, 1], [60, 10, 2], [44, 30, 3], [18, 34, 4]]) if ((Math.floor(t * 2) + k) % 3) R(wx + sx, wy + sy, 1, 1, '#fff6d0');
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y <= 16 && (x - 2) * (x - 2) + (y + 1) * (y + 1) > 9) R(wx + 58 + x, wy + 12 + y, 1, 1, '#fff1b8');
  }
  // 언덕과 나무
  for (let x = 0; x < ww; x++) {
    const hgt = Math.round(8 + 4 * Math.sin(x / 11) + 2 * Math.sin(x / 5));
    R(wx + x, wy + wh - hgt, 1, hgt, night ? '#3a6a52' : '#8fd27d');
    R(wx + x, wy + wh - hgt, 1, 1, night ? '#4a7a62' : '#a8df91');
  }
  R(wx + 16, wy + 36, 3, 16, night ? '#5a3e33' : '#9b6b45');
  for (const [dx, dy, r] of [[17, 32, 7], [12, 36, 5], [22, 36, 5]]) {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) R(wx + dx + x, wy + dy + y, 1, 1, night ? '#2f5a47' : '#e8964a');
  }
  // 창틀 십자 · 창턱
  R(wx + ww / 2 - 1, wy, 3, wh, '#d39463'); R(wx, wy + wh / 2 - 1, ww, 3, '#d39463');
  R(wx - 9, wy + wh + 5, ww + 18, 5, OUTLINE); R(wx - 8, wy + wh + 5, ww + 16, 3, '#c98a5c');
  // 커튼 (주름 줄무늬, 살랑)
  const sway = Math.round(Math.sin(t * 1.3));
  for (const side of [0, 1]) {
    const cx = side ? wx + ww + 2 : wx - 18;
    for (let y = wy - 10; y < wy + wh + 14; y++) {
      const off = side ? Math.round(sway * (y - wy) / 80) : -Math.round(sway * (y - wy) / 80);
      R(cx + off, y, 16, 1, '#f3a8b8');
      R(cx + off + 3, y, 2, 1, '#f9c4cf'); R(cx + off + 9, y, 2, 1, '#e48ea2'); R(cx + off + 15, y, 1, 1, '#d77a91');
      R(cx + off - 1, y, 1, 1, OUTLINE); R(cx + off + 16, y, 1, 1, OUTLINE);
    }
    R(cx - 2, wy + 34, 20, 4, '#e07a92'); R(cx - 2, wy + 34, 20, 1, '#f39cb0');
  }
  R(wx - 24, wy - 14, ww + 48, 4, OUTLINE); R(wx - 23, wy - 13, ww + 46, 2, '#a86c43');

  // 뻐꾸기 시계 (시계추 왔다 갔다)
  const kx = 18; const ky = 40;
  R(kx - 1, ky - 1, 18, 22, OUTLINE); R(kx, ky, 16, 20, '#c98a5c'); R(kx, ky, 16, 1, '#dea06f');
  for (let i = 0; i < 9; i++) R(kx + 8 - i, ky - 9 + i, i * 2 + 1, 1, i === 8 ? OUTLINE : '#a86c43');
  R(kx + 3, ky + 5, 10, 10, '#fff3e2'); R(kx + 8, ky + 7, 1, 4, OUTLINE); R(kx + 8, ky + 10, 3, 1, OUTLINE);
  const pend = Math.round(Math.sin(t * 3.5) * 3);
  for (let i = 0; i < 14; i++) R(kx + 8 + Math.round(pend * i / 14), ky + 20 + i, 1, 1, '#a86c43');
  R(kx + 6 + pend, ky + 34, 5, 5, '#f3c14b'); R(kx + 6 + pend, ky + 34, 5, 1, '#f9dc86');

  // 선반 · 머그 김 · 화분
  R(140, 66, 34, 4, OUTLINE); R(141, 66, 32, 2, '#c98a5c');
  R(144, 56, 9, 10, OUTLINE); R(145, 57, 7, 9, '#ee7f8e'); R(153, 59, 3, 4, OUTLINE);
  for (const [sx, ph] of [[147, 0], [150, 1.6]]) { const k = (t * 1.2 + ph) % 3; if (k < 2) { R(sx, 52 - Math.floor(k * 3), 1, 2, '#ffffff'); R(sx + 1, 50 - Math.floor(k * 3), 1, 2, '#ffffff'); } }
  R(160, 54, 4, 12, '#7fb2e5'); R(164, 57, 4, 9, '#f3c14b'); R(168, 55, 3, 11, '#9fd59f');
  R(148, 126, 22, 16, OUTLINE); R(149, 127, 20, 15, '#e06a52'); R(149, 127, 20, 2, '#ec8a70');
  const leaf = Math.round(Math.sin(t * 1.7));
  for (const [lx, ly, r, col] of [[152, 118, 6, '#5fae5a'], [166, 117, 6, '#5fae5a'], [159, 110, 7, '#79c26f'], [151, 108, 5, '#79c26f'], [167, 107, 5, '#8fd27d'], [159, 101, 5, '#8fd27d']]) {
    const sx = lx + (ly < 110 ? leaf : 0);
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) R(sx + x, ly + y, 1, 1, (x + y) % 5 === 0 ? '#a8df91' : col);
  }

  // 스탠드 조명
  R(10, 106, 2, 54, '#a86c43'); R(5, 158, 12, 3, OUTLINE); R(6, 158, 10, 2, '#a86c43');
  R(3, 96, 16, 11, OUTLINE); R(4, 97, 14, 9, '#f6c75c'); R(4, 97, 14, 2, '#fbe08f');

  // 러그 (테두리 무늬)
  const rx = 90; const ry = 250;
  for (let y = -26; y <= 26; y++) {
    for (let x = -78; x <= 78; x++) {
      const d = (x * x) / (78 * 78) + (y * y) / (26 * 26);
      if (d > 1) continue;
      let col = '#f6b9c3';
      if (d > 0.82) col = '#ec98a8';
      else if (d > 0.7) col = (x + y) % 4 === 0 ? '#fff0f2' : '#f6b9c3';
      else if (d < 0.35) col = '#f9cbd3';
      R(rx + x, ry + y, 1, 1, col);
    }
  }
  // 바구니 침대
  for (let y = -13; y <= 13; y++) {
    for (let x = -30; x <= 30; x++) {
      const d = (x * x) / (30 * 30) + (y * y) / (13 * 13);
      if (d > 1) continue;
      let col = (x + y * 2) % 4 < 2 ? '#d69a62' : '#c4864f';
      if (d < 0.55) col = y < 0 ? '#f9cbd3' : '#f6b9c3';
      if (d > 0.9) col = OUTLINE;
      R(34 + x, 196 + y, 1, 1, col);
    }
  }
  // 밥그릇
  R(138, 204, 26, 9, OUTLINE); R(139, 205, 24, 7, '#ef6b7c'); R(139, 205, 24, 2, '#f7909c'); R(141, 213, 20, 1, OUTLINE);
  for (let i = 0; i < 9; i++) R(142 + i * 2 + (i % 2), 202 - (i % 3 === 0 ? 1 : 0), 2, 2, '#b5713e');
  // 공
  R(156, 278, 10, 10, OUTLINE); R(157, 277, 8, 12, OUTLINE); R(157, 278, 8, 10, '#7fb2e5'); R(156, 279, 10, 8, '#7fb2e5');
  R(157, 282, 8, 1, '#ffffff'); R(158, 279, 2, 1, '#a9cdf0');

  // 햇살 (낮) · 등불 (밤)
  if (!night) {
    g.fillStyle = 'rgba(255, 246, 214, 0.22)';
    g.beginPath(); g.moveTo(wx, wy + wh); g.lineTo(wx + ww, wy + wh); g.lineTo(wx + ww + 40, 300); g.lineTo(wx - 30, 300); g.closePath(); g.fill();
    for (let i = 0; i < 6; i++) { const k = (t * 0.25 + i / 6) % 1; R(Math.round(70 + i * 9 + Math.sin(t + i) * 3), Math.round(150 + i * 17 - k * 20), 1, 1, '#fff8dc'); }
  } else {
    g.fillStyle = 'rgba(40, 40, 90, 0.35)'; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255, 214, 140, 0.18)';
    g.beginPath(); g.arc(11, 104, 40, 0, Math.PI * 2); g.fill();
  }
  return c;
}
