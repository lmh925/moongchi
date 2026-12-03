// 👒 옷 아이템 입히기: 견종 그림마다 미리 찾아 둔 머리 자리(wear.json)에 아이템 그림을 얹어요
// - wear.json (tools/art/wear_anchors.py): pts = 머리 그림 위 자리(정수리·눈·목), frames = 프레임마다 머리 그림 → 프레임 변환
// - 아이템 그림은 assets/wear/<id>_f.webp(정면) · <id>_s.webp(옆, 오른쪽을 봐요)
// - 머리 자리를 못 찾은 프레임(엎드려 먹기·구르기 같은 짧은 동작)에서는 잠깐 숨겨요

export type WearSlot = 'head' | 'face' | 'neck' | 'body';
export type View = 'f' | 's' | 'b';
type Pts = { crown: number[]; hatW: number; eye: number[]; eyeW: number; neck: number[]; neckW: number };
export interface WearData { pts: { front: Pts; side: Pts }; frames: Record<string, [View, number, number, number, number, number, number]> }

/** a: 아이템 그림에서 자리에 맞출 점(0~1), w: 자리 폭에 곱할 값, off: 자리 폭 단위로 옮기기 */
interface Fit { a: [number, number]; w: number; off?: [number, number] }
interface WearArt { slot: WearSlot; f: Fit; s: Fit }

// 그림이 있는 아이템 (늘어나면 여기에 더해요). 같은 그림을 쓰는 아이템은 ART_ALIAS 로 이어요
const hat = (w: number, ay = 0.88, sw = w): WearArt => ({ slot: 'head', f: { a: [0.5, ay], w }, s: { a: [0.5, ay], w: sw } });
const band = (w: number, ay: number, sw: number): WearArt => ({ slot: 'head', f: { a: [0.5, ay], w }, s: { a: [0.5, ay], w: sw } });
const pin = (w: number): WearArt => ({ slot: 'head', f: { a: [0.5, 0.6], w, off: [0.26, 0.08] }, s: { a: [0.5, 0.55], w: w * 0.6, off: [-0.08, 0.1] } });
const glasses = (w = 1.0): WearArt => ({ slot: 'face', f: { a: [0.5, 0.5], w }, s: { a: [0.84, 0.5], w: 1.9 } });
const neck = (w: number, ay: number, sw = w): WearArt => ({ slot: 'neck', f: { a: [0.5, ay], w }, s: { a: [0.5, ay + 0.05], w: sw } });
export const WEAR_ART: Record<string, WearArt> = {
  // 모자
  crown: hat(0.62, 0.9, 0.6), strawberry: hat(0.95, 0.78, 0.9), wizard: hat(1.05, 0.84, 1.0), bear_hat: hat(0.95, 0.8),
  santa: hat(1.0, 0.8, 1.05), pirate: hat(1.1, 0.85), hw_pumpkin_hat: hat(0.9, 0.82), hw_witch_hat: hat(1.15, 0.86, 1.1),
  straw_hat: hat(1.25, 0.82, 1.2), tr_grad_cap: hat(1.0, 0.85), tr_detective_hat: hat(1.0, 0.82), bd_party_hat: hat(0.5, 0.95, 0.45),
  sp_explorer_hat: hat(1.15, 0.82), sp_captain_cap: hat(0.95, 0.85), sp_propeller_hat: hat(0.9, 0.85),
  // 머리띠·화관·링
  cat_ears: band(1.15, 0.85, 0.45), bunny_ears: band(0.95, 0.9, 0.35), flower: band(1.1, 0.7, 0.9), xm_antlers: band(1.25, 0.9, 0.5),
  tr_headband: band(1.1, 0.6, 1.0), halo: band(0.8, 0.95, 0.7),
  // 머리핀
  ribbon: { slot: 'head', f: { a: [0.5, 0.6], w: 0.62, off: [0.26, 0.08] }, s: { a: [0.5, 0.55], w: 0.3, off: [-0.08, 0.1] } },
  sprout: { slot: 'head', f: { a: [0.5, 0.92], w: 0.22 }, s: { a: [0.5, 0.92], w: 0.2 } },
  clover: pin(0.34), sp_cloud_pin: pin(0.45), sp_jelly_pin: pin(0.34),
  // 안경
  round_glasses: glasses(), heart_glasses: glasses(1.05), star_glasses: glasses(1.1), sunglasses: glasses(1.05), tr_star_shades: glasses(1.15),
  // 목
  bandana: neck(1.1, 0.18, 1.15), bib: neck(1.0, 0.12), bell: neck(1.0, 0.3), scarf: neck(1.2, 0.2), pearl: neck(1.0, 0.25),
  bowtie: neck(0.7, 0.4, 0.4), medal: neck(0.9, 0.08), hw_bat_bow: neck(0.8, 0.4, 0.45), xm_holly: neck(1.0, 0.25), xm_bell: neck(1.0, 0.3),
  tr_heart_scarf: neck(1.2, 0.2), tr_rainbow_medal: neck(0.9, 0.08), sp_heart_locket: neck(0.9, 0.08),
};
/** 같은 그림을 쓰는 아이템 */
const ART_ALIAS: Record<string, string> = { xm_santa_hat: 'santa' };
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
  const v: 'f' | 's' = view === 's' ? 's' : 'f';
  const P = view === 's' ? data.pts.side : data.pts.front;
  const fit = art[v];
  const [pt, width] = art.slot === 'head' ? [P.crown, P.hatW] : art.slot === 'face' ? [P.eye, P.eyeW] : [P.neck, P.neckW];
  const px = pt[0] + (fit.off?.[0] ?? 0) * width; const py = pt[1] + (fit.off?.[1] ?? 0) * width;
  const [a, b, c, d, e, f] = m;
  const scale = Math.hypot(b, e);
  const flip = a * e - b * d < 0;
  const rot = Math.atan2(-b, e);
  const w = width * fit.w * scale;
  const t = texSize(v);
  // 그림의 맞출 점이 자리에 오도록: 그림 가운데를 옮겨 둬요 (돌리기·뒤집기 포함)
  const dx = (0.5 - fit.a[0]) * w * (flip ? -1 : 1); const dy = (0.5 - fit.a[1]) * w * (t.h / t.w);
  const X = a * px + b * py + c; const Y = d * px + e * py + f;
  const cos = Math.cos(rot); const sin = Math.sin(rot);
  return { x: X + dx * cos - dy * sin, y: Y + dx * sin + dy * cos, w, rot, flip, v };
}

export const SLOT_ORDER: WearSlot[] = ['body', 'neck', 'face', 'head'];
