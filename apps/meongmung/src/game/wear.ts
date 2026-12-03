// 👒 옷 아이템 입히기: 견종 그림마다 미리 찾아 둔 머리 자리(wear.json)에 아이템 그림을 얹어요
// - wear.json (tools/art/wear_anchors.py): pts = 머리 그림 위 자리(정수리·눈·목), frames = 프레임마다 머리 그림 → 프레임 변환
// - 아이템 그림은 assets/wear/<id>_f.webp(정면) · <id>_s.webp(옆, 오른쪽을 봐요)
// - 머리 자리를 못 찾은 프레임(엎드려 먹기·구르기 같은 짧은 동작)에서는 잠깐 숨겨요

/** 옷 입히기는 1.0 뒤 업데이트로 열어요 (RELEASE_PLAN 7번). 끄면 강아지에 아이템을 그리지 않고 꾸미기에 옷 칸도 안 보여요 */
export const WEAR_OPEN = false;

export type WearSlot = 'head' | 'face' | 'neck' | 'body';
export type View = 'f' | 's' | 'b';
type Pts = { crown: number[]; hatW: number; eye: number[]; eyeW: number; neck: number[]; neckW: number };
export interface WearData { pts: { front: Pts; side: Pts }; frames: Record<string, [View, number, number, number, number, number, number]> }

/** a: 아이템 그림에서 자리에 맞출 점(0~1), w: 자리 폭에 곱할 값, off: 자리 폭 단위로 옮기기 */
interface Fit { a: [number, number]; w: number; off?: [number, number] }
/** cover: 머리를 덮는 모자 (통째로 앞에) */
interface WearArt { slot: WearSlot; f: Fit; s: Fit; cover?: boolean }

// 그림이 있는 아이템 (늘어나면 여기에 더해요). 같은 그림을 쓰는 아이템은 ART_ALIAS 로 이어요
const hat = (w: number, ay = 0.88, sw = w): WearArt => ({ slot: 'head', cover: true, f: { a: [0.5, ay], w }, s: { a: [0.5, ay], w: sw } });
/** 귀 사이에 얹는 작은 모자 (머리 밖으로 나간 곳은 머리 뒤로) */
const topper = (w: number, ay = 0.9, sw = w): WearArt => ({ ...hat(w, ay, sw), cover: false });
const band = (w: number, ay: number, sw: number): WearArt => ({ slot: 'head', f: { a: [0.5, ay], w }, s: { a: [0.5, ay], w: sw } });
const pin = (w: number): WearArt => ({ slot: 'head', f: { a: [0.5, 0.6], w, off: [0.26, 0.08] }, s: { a: [0.5, 0.55], w: w * 0.8, off: [-0.02, 0.16] } });
export const WEAR_ART: Record<string, WearArt> = {
  // 모자
  crown: topper(0.62, 0.9, 0.6), strawberry: hat(0.95, 0.78, 0.9), wizard: hat(1.05, 0.84, 1.0), bear_hat: hat(0.95, 0.8),
  santa: hat(1.0, 0.8, 1.05), pirate: hat(1.1, 0.85), hw_pumpkin_hat: hat(0.9, 0.82), hw_witch_hat: hat(1.15, 0.86, 1.1),
  straw_hat: hat(1.25, 0.82, 1.2), tr_grad_cap: hat(1.0, 0.85), tr_detective_hat: hat(1.0, 0.82), bd_party_hat: topper(0.5, 0.95, 0.45),
  sp_explorer_hat: hat(1.15, 0.82), sp_captain_cap: hat(0.95, 0.85), sp_propeller_hat: hat(0.9, 0.85),
  // 머리띠·화관·링
  cat_ears: band(1.15, 0.85, 0.45), bunny_ears: band(0.95, 0.9, 0.35), flower: band(1.1, 0.7, 0.9), xm_antlers: band(1.25, 0.9, 0.5),
  tr_headband: band(1.1, 0.6, 1.0), halo: band(0.8, 0.95, 0.7),
  // 머리핀
  ribbon: { slot: 'head', f: { a: [0.5, 0.6], w: 0.62, off: [0.26, 0.08] }, s: { a: [0.5, 0.5], w: 0.24, off: [-0.02, 0.16] } },
  sprout: { slot: 'head', f: { a: [0.5, 0.92], w: 0.22 }, s: { a: [0.5, 0.92], w: 0.2 } },
  clover: pin(0.34), sp_cloud_pin: pin(0.45), sp_jelly_pin: pin(0.34),
  // 목걸이는 스티커가 아니라 목에 직접 칠해요 (collar.ts)
};
/** 같은 그림을 쓰는 아이템 */
const ART_ALIAS: Record<string, string> = { xm_santa_hat: 'santa', tr_star_crown: 'crown' };
for (const [k, v] of Object.entries(ART_ALIAS)) WEAR_ART[k] = WEAR_ART[v];
export const artId = (id: string) => ART_ALIAS[id] ?? id;
export const hasWearArt = (id?: string | null) => !!id && !!WEAR_ART[id];
export const wearTex = (id: string, v: 'f' | 's') => `wear:${artId(id)}_${v}`;
export const wearUrl = (id: string, v: 'f' | 's') => `assets/wear/${artId(id)}_${v}.webp`;

/** 머리 그림 좌표 → 프레임 좌표 변환 (2x3 행렬) */
export type Mat = [number, number, number, number, number, number];
export interface Placed { x: number; y: number; w: number; rot: number; flip: boolean; v: 'f' | 's' }

/** 아이템 하나를 어디에 얼마나 크게 놓을지 (프레임 픽셀 좌표). 못 놓으면 null */
export function placeWear(data: WearData, view: View, m: Mat, id: string, texSize: (v: 'f' | 's') => { w: number; h: number }): Placed | null {
  const art = WEAR_ART[id];
  if (!art) return null;
  if (view === 'b' && art.slot !== 'head') return null; // 뒷모습: 모자만
  const P = view === 's' ? data.pts.side : data.pts.front;
  const [a, b, c, d, e, f] = m;
  const flip = a * e - b * d < 0;
  const T = (x: number, y: number) => [a * x + b * y + c, d * x + e * y + f];
  const v: 'f' | 's' = view === 's' ? 's' : 'f';
  const fit = art[v];
  const [pt, width] = art.slot === 'head' ? [P.crown, P.hatW] : art.slot === 'face' ? [P.eye, P.eyeW] : [P.neck, P.neckW];
  const px = pt[0] + (fit.off?.[0] ?? 0) * width; const py = pt[1] + (fit.off?.[1] ?? 0) * width;
  const [X, Y] = T(px, py);
  return at(X, Y, width * fit.w * Math.hypot(b, e), Math.atan2(-b, e), flip, v);

  /** 그림의 맞출 점(fit.a)이 (X,Y)에 오도록 그림 가운데를 옮겨요 (돌리기·뒤집기 포함) */
  function at(X: number, Y: number, w: number, rot: number, flip: boolean, v: 'f' | 's'): Placed {
    const t = texSize(v); const fa = art[v].a;
    const dx = (0.5 - fa[0]) * w * (flip ? -1 : 1); const dy = (0.5 - fa[1]) * w * (t.h / t.w);
    const cos = Math.cos(rot); const sin = Math.sin(rot);
    return { x: X + dx * cos - dy * sin, y: Y + dx * sin + dy * cos, w, rot, flip, v };
  }
}

/**
 * 🐶 견종별 모자 그림: 그 견종 머리 그림에 직접 씌워 그린 모자 층 (tools/art/hat_trial.py)
 * 머리 그림과 같은 좌표라, 머리와 같은 변환으로 얹으면 돼요. 있으면 공용 그림 대신 써요.
 * assets/wear/breed/<견종>/hats.json = { "<아이템>_<s|f>": [머리 그림 좌표 x, y] }
 */
export const BREED_HAT_BREEDS = ['corgi', 'poodle'];
export type BreedHats = Record<string, [number, number]>;
export const breedHatTex = (breed: string, id: string, v: 'f' | 's') => `bhat:${breed}:${artId(id)}_${v}`;
export const breedHatUrl = (breed: string, key: string) => `assets/wear/breed/${breed}/${key}.webp`;
/** 머리 그림 좌표의 한 점(왼쪽 위)을 프레임 좌표로: 위치·돌리기·크기·뒤집기 */
export function placeOnHead(m: Mat, x0: number, y0: number) {
  const [a, b, c, d, e, f] = m;
  return { x: a * x0 + b * y0 + c, y: d * x0 + e * y0 + f, rot: Math.atan2(-b, e), scale: Math.hypot(b, e), flip: a * e - b * d < 0 };
}

export const SLOT_ORDER: WearSlot[] = ['body', 'neck', 'face', 'head'];

type Src = CanvasImageSource & { width: number; height: number };

/**
 * 아이템을 두 장으로 나눠요: back(강아지 뒤에 그려요) · front(강아지 앞에 그려요).
 * back 은 통 그림이라 머리 뒤·목 뒤로 숨는 부분은 강아지 그림이 덮어 줘요.
 * - 모자(cover): 통째로 앞 / 작은 모자·머리띠·핀: 머리 안쪽(가장자리 조금 빼고)만 앞
 * 머리 그림 기준이라 프레임이 달라도 견종·방향(정면/옆)마다 한 번만 만들면 돼요.
 */
export function wearLayers(data: WearData, view: 'f' | 's', id: string, item: Src, head: Src): { back: HTMLCanvasElement; front: HTMLCanvasElement } {
  const art = WEAR_ART[id];
  const iw = item.width; const ih = item.height;
  const canvas = () => { const c = document.createElement('canvas'); c.width = iw; c.height = ih; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(item, 0, 0); return { c, g }; };
  const B = canvas(); const F = canvas();
  if (art.cover) { B.g.clearRect(0, 0, iw, ih); return { back: B.c, front: F.c }; }
  // 머리 그림 좌표 → 아이템 그림 좌표
  const p = placeWear(data, view, [1, 0, 0, 0, 1, 0], id, () => ({ w: iw, h: ih }))!;
  const k = iw / p.w;
  const mc = document.createElement('canvas'); mc.width = iw; mc.height = ih;
  const mg = mc.getContext('2d', { willReadFrequently: true })!;
  mg.translate(iw / 2, ih / 2); mg.scale(k, k); mg.rotate(-p.rot); mg.translate(-p.x, -p.y);
  mg.drawImage(head, 0, 0);
  const md = mg.getImageData(0, 0, iw, ih).data;
  const inHead = (x: number, y: number) => x >= 0 && y >= 0 && x < iw && y < ih && md[(Math.floor(y) * iw + Math.floor(x)) * 4 + 3] > 100;
  const P = view === 's' ? data.pts.side : data.pts.front;
  // 가장자리에서 얼마나 안쪽이어야 앞에 보일지 (아이템 그림 픽셀)
  const r = P.hatW * 0.04 * k;
  const inner = (x: number, y: number) => inHead(x, y) && inHead(x - r, y) && inHead(x + r, y) && inHead(x, y - r) && inHead(x, y + r);
  const fd = F.g.getImageData(0, 0, iw, ih); const bd = B.g.getImageData(0, 0, iw, ih);
  for (let y = 0; y < ih; y++) for (let x = 0; x < iw; x++) {
    const i = (y * iw + x) * 4;
    if (!fd.data[i + 3]) continue;
    if (!inner(x, y)) fd.data[i + 3] = 0;
  }
  F.g.putImageData(fd, 0, 0); B.g.putImageData(bd, 0, 0);
  return { back: B.c, front: F.c };
}
