// 🧣 목걸이: 스티커를 얹지 않고 강아지 목에 띠를 직접 칠해요 (몸 옷처럼 그림 모양을 따라가요)
// - 띠: 머리 그림 기준 목 자리(wear.json pts.neck)에서 목을 가로지르는 띠. 강아지 그림 안쪽만, 머리(턱)가 덮는 곳은 빼요
// - 펜던트(방울·메달·나비넥타이…): 아이템 정면 그림에서 잘라 낸 조각을 띠 앞쪽 아래에 매달아요 (늘 아래로 늘어져요)
// - 프레임마다 처음 보일 때 한 번 만들어(절반 크기) 캐시에 둬요
import type { WearData, Mat } from './wear';

type RGB = [number, number, number];
const hex = (s: string): RGB => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];

export interface Collar {
  /** 띠 무늬: solid 한 색 / stripe 띠를 따라 줄(colors 순서대로) / beads 구슬 / knit 두꺼운 뜨개 */
  kind: 'solid' | 'stripe' | 'beads' | 'knit';
  colors: RGB[];
  /** 띠 두께 (목 폭 단위) */
  th: number;
  /** 펜던트: 아이템 정면 그림에서 자를 곳 [x0,y0,x1,y1] (0~1) 과 폭(목 폭 단위). 없으면 띠만 */
  pend?: { crop: [number, number, number, number]; w: number };
  /** 무늬 점 (뜨개 하트 같은) */
  dot?: RGB;
}
const C = (kind: Collar['kind'], colors: string[], th: number, pend?: Collar['pend'], dot?: string): Collar => ({ kind, colors: colors.map(hex), th, pend, dot: dot ? hex(dot) : undefined });

export const COLLARS: Record<string, Collar> = {
  bell: C('solid', ['#d8443c'], 0.14, { crop: [0.36, 0.28, 0.64, 1], w: 0.26 }),
  xm_bell: C('solid', ['#6c9a3c'], 0.14, { crop: [0.38, 0.35, 0.62, 1], w: 0.22 }),
  medal: C('stripe', ['#d8443c', '#fbf7f0', '#3f5fb0'], 0.16, { crop: [0.34, 0.42, 0.66, 1], w: 0.28 }),
  tr_rainbow_medal: C('stripe', ['#ff6f6f', '#ffb347', '#ffe066', '#7ed67e', '#6fb6ff', '#b48cff'], 0.17, { crop: [0.22, 0.56, 0.78, 1], w: 0.34 }),
  sp_heart_locket: C('beads', ['#f2c14e'], 0.09, { crop: [0.24, 0.56, 0.76, 1], w: 0.32 }),
  pearl: C('beads', ['#fbf4ea'], 0.14),
  bowtie: C('solid', ['#d8443c'], 0.13, { crop: [0.2, 0.22, 0.8, 0.98], w: 0.5 }),
  hw_bat_bow: C('solid', ['#7a4a8c'], 0.13, { crop: [0, 0.3, 1, 1], w: 0.62 }),
  xm_holly: C('solid', ['#5f9a3c'], 0.13, { crop: [0.12, 0.38, 0.88, 1], w: 0.55 }),
  bandana: C('solid', ['#e0473c'], 0.16, { crop: [0.08, 0.3, 0.92, 1], w: 0.72 }, '#ffffff'),
  scarf: C('knit', ['#6f9fd8'], 0.2, { crop: [0.2, 0.42, 0.8, 1], w: 0.5 }),
  tr_heart_scarf: C('knit', ['#f7b6c2'], 0.2, { crop: [0.2, 0.42, 0.8, 1], w: 0.5 }, '#e0505a'),
  bib: C('solid', ['#a8cdf0'], 0.12, { crop: [0.06, 0.28, 0.94, 1], w: 0.78 }),
};
export const hasCollar = (id?: string | null) => !!id && !!COLLARS[id];

type Img = CanvasImageSource & { width: number; height: number };
const K = 0.5; // 절반 크기로 만들어요

/** 목 띠 모양 (머리 그림 좌표): 목 아래로 향하는 축 u, 띠 방향 v, 턱 선 chin(p) — 띠는 턱 바로 밑에서 시작해요 */
const chinCache = new WeakMap<object, Map<string, Float32Array>>();
const BINS = 48;
function band(data: WearData, view: 'f' | 's' | 'b', c: Collar, head: Img) {
  const P = view === 's' ? data.pts.side : data.pts.front;
  const W = P.neckW;
  // 옆모습: 목은 아래·뒤로 이어져요(머리 그림은 오른쪽을 봐요) → 띠는 뒤 위에서 목 앞 아래로 비스듬히
  const u = view === 's' ? norm(-0.45, 1) : [0, 1];
  const v = [u[1], -u[0]]; // 띠 방향 (옆모습에선 + 가 목 앞쪽)
  const half = view === 's' ? W * 0.6 : W * 0.85;
  const n = P.neck;
  // 턱 선: 띠 방향으로 칸을 나눠 칸마다 머리 그림이 가장 아래로 내려온 곳
  let byHead = chinCache.get(head); if (!byHead) chinCache.set(head, (byHead = new Map()));
  const key = `${view}`;
  let chin = byHead.get(key);
  if (!chin) {
    const cv = document.createElement('canvas'); cv.width = head.width; cv.height = head.height;
    const g = cv.getContext('2d', { willReadFrequently: true })!; g.drawImage(head, 0, 0);
    const a = g.getImageData(0, 0, head.width, head.height).data;
    const raw = new Float32Array(BINS).fill(-Infinity);
    for (let y = 0; y < head.height; y += 2) for (let x = 0; x < head.width; x += 2) {
      if (a[(y * head.width + x) * 4 + 3] < 128) continue;
      const qx = x - n[0]; const qy = y - n[1];
      const b = Math.floor(((qx * v[0] + qy * v[1]) / half + 1) / 2 * BINS);
      if (b < 0 || b >= BINS) continue;
      raw[b] = Math.max(raw[b], qx * u[0] + qy * u[1]);
    }
    // 이웃 칸과 고르게 (빈 칸은 이웃 값으로)
    chin = new Float32Array(BINS);
    for (let i = 0; i < BINS; i++) {
      let m = -Infinity; for (let j = Math.max(0, i - 2); j <= Math.min(BINS - 1, i + 2); j++) m = Math.max(m, raw[j]);
      chin[i] = m;
    }
    byHead.set(key, chin);
  }
  const chinAt = (p: number) => { const b = Math.min(BINS - 1, Math.max(0, Math.floor((p / half + 1) / 2 * BINS))); return chin![b]; };
  return { n, u, v, W, th: W * c.th, half, chinAt, lift: W * 0.03 };
}
const norm = (x: number, y: number) => { const l = Math.hypot(x, y); return [x / l, y / l]; };

function colorAt(c: Collar, s: number, f: number, W: number): RGB | null {
  // s: 띠를 따라간 거리(목 폭 단위), f: 띠 두께 안 위치 0~1
  switch (c.kind) {
    case 'stripe': return c.colors[Math.min(c.colors.length - 1, Math.floor(f * c.colors.length))];
    case 'beads': {
      const size = c.th; const cs = ((s / size) % 1 + 1) % 1;
      const dx = cs - 0.5; const dy = f - 0.5;
      const r2 = dx * dx + dy * dy;
      return r2 < 0.13 ? c.colors[0] : r2 < 0.2 ? [130, 96, 70] : null; // 구슬 테두리 · 구슬 사이는 비워요
    }
    case 'knit': {
      if (c.dot) { const g = 0.22; const cx = ((s / g) % 1 + 1) % 1; if (Math.abs(cx - 0.5) < 0.16 && Math.abs(f - 0.5) < 0.18) return c.dot; }
      return ((s * 18 + f * 3) % 2) < 1 ? c.colors[0] : c.colors[0].map((x) => x * 0.88) as RGB;
    }
    default:
      if (c.dot) { const g = 0.2; const cx = ((s / g) % 1 + 1) % 1; if (Math.abs(cx - 0.5) < 0.17 && Math.abs(f - 0.5) < 0.2) return c.dot; }
      return c.colors[0];
  }
}

export interface CollarSrc {
  img: Img; // 칠할 그림 (프레임 그림 또는 쉬기 리그 몸 그림)
  head: Img; // 머리 그림 (옆 head_neutral · 정면 hf_neutral)
  m: Mat; // 머리 그림 좌표 → 칠할 그림 좌표
}

/** 띠를 칠한 그림(절반 크기)과 펜던트 자리(칠할 그림 좌표, 매다는 점 = 펜던트 위 가운데) */
export function paintCollar(src: CollarSrc, data: WearData, view: 'f' | 's' | 'b', c: Collar): { canvas: HTMLCanvasElement; pend: { x: number; y: number; w: number; squash: number } | null } {
  const w = Math.max(1, Math.round(src.img.width * K)); const h = Math.max(1, Math.round(src.img.height * K));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(src.img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  const [a, b, cc, dd, e, f] = src.m;
  // 머리 가리개 (턱이 띠를 덮어요)
  const hc = document.createElement('canvas'); hc.width = w; hc.height = h;
  const hg = hc.getContext('2d', { willReadFrequently: true })!;
  hg.setTransform(a * K, dd * K, b * K, e * K, cc * K, f * K); hg.drawImage(src.head, 0, 0);
  const hd = hg.getImageData(0, 0, w, h).data;
  // 그림 좌표 → 머리 그림 좌표 (역변환)
  const det = a * e - b * dd;
  const inv = (x: number, y: number) => { const X = x - cc; const Y = y - f; return [(e * X - b * Y) / det, (-dd * X + a * Y) / det]; };
  const B = band(data, view, c, src.head);
  const mask = new Float32Array(w * h).fill(-1); // 띠 안: 띠를 따라간 거리 s, 두께 위치는 따로
  const fr = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (d[i * 4 + 3] < 128 || hd[i * 4 + 3] > 60) continue;
    const [hx, hy] = inv(x / K, y / K);
    const qx = hx - B.n[0]; const qy = hy - B.n[1];
    const p = qx * B.v[0] + qy * B.v[1];
    if (Math.abs(p) > B.half) continue;
    const ch = B.chinAt(p);
    if (!Number.isFinite(ch)) continue; // 머리가 없는 쪽(목 밖)
    const t = qx * B.u[0] + qy * B.u[1] - (ch - B.lift);
    if (t < 0 || t > B.th) continue;
    mask[i] = p / B.W; fr[i] = t / B.th;
  }
  const out = g.createImageData(w, h); const o = out.data;
  const ink: RGB = [74, 51, 48];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    if (mask[i] === -1) continue;
    const col = colorAt(c, mask[i], fr[i], B.W);
    if (!col) continue;
    const nb = +(mask[i - 1] !== -1) + +(mask[i + 1] !== -1) + +(mask[i - w] !== -1) + +(mask[i + w] !== -1);
    const j = i * 4;
    const lum = (d[j] * 0.3 + d[j + 1] * 0.59 + d[j + 2] * 0.11) / 255;
    const edge = nb < 4 || fr[i] < 0.12 || fr[i] > 0.88;
    const k = 0.72 + 0.28 * Math.min(1, lum * 1.2); // 털 음영을 조금 살려요
    const rgb = edge && c.kind !== 'beads' ? ink : col.map((v) => v * k);
    o[j] = rgb[0]; o[j + 1] = rgb[1]; o[j + 2] = rgb[2]; o[j + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  // 펜던트 자리: 정면은 띠 가운데 아래, 옆모습은 띠의 목 앞쪽 끝 (그림 안쪽으로 조금)
  let pend = null;
  if (c.pend) {
    const scale = Math.sqrt(Math.abs(det));
    const at = (p: number) => { const t = B.chinAt(p) - B.lift + B.th; return [B.n[0] + B.u[0] * t + B.v[0] * p, B.n[1] + B.u[1] * t + B.v[1] * p]; };
    let p = 0;
    if (view === 's') {
      // 앞쪽(+p)에서 거꾸로 찾아 띠가 칠해진 마지막 점
      p = 0;
      for (let q = B.half; q > 0; q -= B.W * 0.02) {
        const [hx, hy] = at(q); const X = (a * hx + b * hy + cc) * K; const Y = (dd * hx + e * hy + f) * K;
        const i = Math.round(Y - 2) * w + Math.round(X);
        if (i > 0 && i < w * h && mask[i] !== -1) { p = q - B.W * 0.1; break; }
      }
    }
    const [hx, hy] = at(p);
    pend = { x: a * hx + b * hy + cc, y: dd * hx + e * hy + f, w: c.pend.w * B.W * scale, squash: view === 's' ? 0.7 : 1 };
  }
  return { canvas: cv, pend };
}

/** 펜던트 그림: 아이템 정면 그림에서 잘라 내요 */
export function pendantCanvas(item: Img, c: Collar): HTMLCanvasElement {
  const [x0, y0, x1, y1] = c.pend!.crop;
  const sx = item.width * x0; const sy = item.height * y0; const sw = item.width * (x1 - x0); const sh = item.height * (y1 - y0);
  const cv = document.createElement('canvas'); cv.width = Math.round(sw); cv.height = Math.round(sh);
  cv.getContext('2d')!.drawImage(item, sx, sy, sw, sh, 0, 0, sw, sh);
  return cv;
}
