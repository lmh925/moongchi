// 👕 몸 옷: 강아지 그림의 몸통(머리·다리 뺀 부분)을 옷 색·무늬로 칠해요
// - 머리 자리는 wear.json(머리 그림 → 프레임 변환)으로 정확히 알아서 머리를 빼요
// - 목 아래 ~ 다리 위까지만 칠하고, 그림의 진한 선과 음영은 그대로 살려요
// - 프레임마다 처음 보일 때 한 번 만들어(절반 크기) 캐시에 둬요
import type { WearData, Mat } from './wear';

type RGB = [number, number, number];
export interface Outfit { kind: 'solid' | 'stripe' | 'dots' | 'vstripe' | 'rainbow'; a: RGB; b?: RGB; size?: number }

const hex = (s: string): RGB => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const O = (kind: Outfit['kind'], a: string, b?: string, size?: number): Outfit => ({ kind, a: hex(a), b: b ? hex(b) : undefined, size });

/** 몸 옷 무늬 (아이템 id → 색·무늬) */
export const OUTFITS: Record<string, Outfit> = {
  body_stripe: O('stripe', '#5aa0e6', '#fbf7f0', 14),
  body_hoodie: O('solid', '#ffb3c8'),
  body_raincoat: O('solid', '#ffd23f'),
  body_overall: O('solid', '#4f7fc4'),
  body_sweater: O('dots', '#e0505a', '#ffffff', 22),
  body_dress: O('dots', '#ff9ec0', '#fff3a0', 20),
  body_tutu: O('solid', '#ffc4dc'),
  body_hanbok: O('rainbow', '#ff6f6f'),
  body_tuxedo: O('solid', '#3a3440'),
  body_princess: O('dots', '#c9a6ff', '#ffe27a', 18),
  body_bee: O('stripe', '#ffc83d', '#3a3036', 18),
  body_dino: O('dots', '#7cc46a', '#a8e08f', 26),
  body_ladybug: O('dots', '#e8443c', '#2e2a2e', 22),
  body_shark: O('solid', '#7fa3c8'),
  body_hero: O('solid', '#4f6fd8'),
  body_angel: O('solid', '#fffaf0'),
  body_santa: O('solid', '#d8403c'),
  body_witch: O('solid', '#8a5ac8'),
  hw_ghost: O('solid', '#f4f4fb'),
  hw_pumpkin_suit: O('vstripe', '#ff9a3c', '#f07f22', 16),
  hw_vampire: O('solid', '#2e2a36'),
  hw_skeleton: O('stripe', '#2e2a36', '#f4f0e6', 12),
  hw_bat: O('solid', '#5a4870'),
  xm_elf: O('stripe', '#4cae5a', '#e0505a', 16),
  xm_tree: O('dots', '#3f9a52', '#ffd23f', 20),
  xm_rudolph: O('solid', '#a8714a'),
  xm_snowman: O('dots', '#ffffff', '#3a3440', 26),
  xm_sweater: O('stripe', '#d8403c', '#3f9a52', 16),
};
export const hasOutfit = (id?: string | null) => !!id && !!OUTFITS[id];

const RAINBOW: RGB[] = ['#ff6f6f', '#ffb347', '#ffe066', '#7ed67e', '#6fb6ff', '#b48cff'].map(hex);

function colorAt(o: Outfit, x: number, y: number): RGB {
  const s = o.size ?? 16;
  switch (o.kind) {
    case 'stripe': return Math.floor(y / s) % 2 ? o.b! : o.a;
    case 'vstripe': return Math.floor(x / s) % 2 ? o.b! : o.a;
    case 'rainbow': return RAINBOW[Math.floor(y / 12) % RAINBOW.length];
    case 'dots': {
      const cy = Math.floor(y / s); const cx = Math.floor((x + (cy % 2) * s / 2) / s);
      const dx = x + (cy % 2) * s / 2 - (cx + 0.5) * s; const dy = y - (cy + 0.5) * s;
      return dx * dx + dy * dy < (s * 0.24) ** 2 ? o.b! : o.a;
    }
    default: return o.a;
  }
}

export interface TorsoSrc {
  img: CanvasImageSource & { width: number; height: number };
  /** 머리를 뺄 때 쓰는 머리 그림과 변환 (쉬기 리그 몸 그림은 머리가 없어서 null) */
  head: { img: CanvasImageSource & { width: number; height: number }; m: Mat } | null;
  neckY: number; // 이 위는 칠하지 않아요 (그림 좌표)
  legY: number; // 이 아래는 다리
}

const K = 0.5; // 절반 크기로 만들어요

/** 옷 입힌 몸통 그림(투명 바탕)을 만들어요. 크기는 원래 그림의 절반 */
export function paintTorso(src: TorsoSrc, outfit: Outfit): HTMLCanvasElement {
  const w = Math.max(1, Math.round(src.img.width * K)); const h = Math.max(1, Math.round(src.img.height * K));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(src.img, 0, 0, w, h);
  const im = g.getImageData(0, 0, w, h); const d = im.data;
  // 머리 가리개 (조금 넓게: 여러 번 비켜 그려요)
  let head: Uint8ClampedArray | null = null;
  if (src.head) {
    const hc = document.createElement('canvas'); hc.width = w; hc.height = h;
    const hg = hc.getContext('2d', { willReadFrequently: true })!;
    const [a, b, c, dd, e, f] = src.head.m;
    for (const [ox, oy] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]]) {
      hg.setTransform(a * K, dd * K, b * K, e * K, c * K + ox, f * K + oy);
      hg.drawImage(src.head.img, 0, 0);
    }
    head = hg.getImageData(0, 0, w, h).data;
  }
  const top = src.neckY * K; const leg = src.legY * K;
  const mask = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    if (y < top || y >= leg) continue;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] < 128) continue;
      if (head && head[i + 3] > 40) continue;
      mask[y * w + x] = 1;
    }
  }
  // 가장자리 다듬기: 이웃이 거의 없는 점은 빼요
  const out = g.createImageData(w, h); const o = out.data;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      if (!mask[p]) continue;
      const n = mask[p - 1] + mask[p + 1] + mask[p - w] + mask[p + w];
      const i = p * 4;
      const lum = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;
      if (n < 4) { o[i] = 74; o[i + 1] = 51; o[i + 2] = 48; o[i + 3] = 255; continue; } // 옷 가장자리 선
      if (lum < 0.35) { o[i] = d[i]; o[i + 1] = d[i + 1]; o[i + 2] = d[i + 2]; o[i + 3] = 255; continue; } // 원래 선
      const c = colorAt(outfit, x / K, y / K);
      const k = 0.55 + 0.45 * Math.min(1, lum * 1.15);
      o[i] = c[0] * k; o[i + 1] = c[1] * k; o[i + 2] = c[2] * k; o[i + 3] = 255;
    }
  }
  g.putImageData(out, 0, 0);
  return cv;
}

/** 프레임 그림에서 목·다리 높이를 정해요 (wear.json 머리 변환 + 그림 크기) */
export function torsoLines(wear: WearData, view: 'f' | 's' | 'b', m: Mat, imgH: number, bottom: number) {
  const P = view === 's' ? wear.pts.side : wear.pts.front;
  const neckY = m[3] * P.neck[0] + m[4] * P.neck[1] + m[5];
  return { neckY: neckY - 6, legY: neckY + (bottom - neckY) * (view === 's' ? 0.62 : view === 'b' ? 0.48 : 0.7), imgH };
}
