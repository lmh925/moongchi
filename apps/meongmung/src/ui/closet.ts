// 👗 꾸미기 (강아지): 위에 강아지 정면 모습 + 입은 옷, 아래에 자리별(모자·목걸이·옷) 가진 아이템
// 누르면 바로 입어요. 입은 걸 다시 누르면 벗어요. 방에 있는 강아지도 같이 바뀌어요.
import { sfx, device } from '@platform';
import { bus } from '../bus';
import { getMe, applyMe, artBreed } from '../state';
import { post } from '../net/api';
import { h } from './dom';
import { WEAR_ART, SLOT_ORDER, placeWear, wearLayers, wearUrl, hasWearArt, artId, placeOnHead, breedHatUrl, BREED_HAT_BREEDS, type BreedHats, type WearData, type Mat } from '../game/wear';
import { COLLARS, hasCollar, paintCollar, pendantCanvas } from '../game/collar';
import { OUTFITS, hasOutfit, paintTorso, torsoLines } from '../game/clothes';
// @ts-ignore — 서버와 함께 쓰는 데이터
import * as DATA from '@shared/data.js';

type Item = { name: string; slot: string; stage: number; rarity: string };
const ITEMS = DATA.ITEMS as Record<string, Item>;
const STAGES = DATA.STAGES as { name: string }[];
const SLOTS: [string, string, string][] = [['head', '👒', '모자'], ['neck', '🧣', '목걸이'], ['body', '👕', '옷']];
const RARITY_CLASS: Record<string, string> = { rare: 'rare', epic: 'epic' };
const SLOT_EMOJI: Record<string, string> = Object.fromEntries(SLOTS.map(([k, e]) => [k, e]));

const wearCache: Record<string, Promise<WearData | null>> = {};
const loadWear = (breed: string) => (wearCache[breed] ??= fetch(`assets/dogs/${breed}/wear.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null));
const imgCache: Record<string, Promise<HTMLImageElement | null>> = {};
const hatsCache: Record<string, Promise<BreedHats | null>> = {};
/** 견종별로 다시 그린 모자 (있는 견종만) */
const loadHats = (breed: string) => (hatsCache[breed] ??= BREED_HAT_BREEDS.includes(breed) ? fetch(`assets/wear/breed/${breed}/hats.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null) : Promise.resolve(null));
const loadImg = (url: string) => (imgCache[url] ??= new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = url; }));

/** 강아지 정면 그림 + 입은 옷 (그림 좌표를 % 로 바꿔 얹어요) */
export async function dressedDog(equip: Record<string, string>, cls = '') {
  const breed = artBreed();
  const box = h('div', { class: `dressed ${cls}` });
  const base = h('img', { src: `assets/dogs/${breed}/pose_front.webp`, alt: '' }) as HTMLImageElement;
  box.append(base);
  const [wear, dog, head] = await Promise.all([loadWear(breed), loadImg(`assets/dogs/${breed}/pose_front.webp`), loadImg(`assets/dogs/${breed}/hf_neutral.webp`)]);
  const fr = wear?.frames.pose_front;
  if (!wear || !fr || !dog || !head) return box;
  const m = fr.slice(1) as Mat;
  const over = (c: HTMLCanvasElement) => { c.className = 'acc'; Object.assign(c.style, { left: '0', top: '0', width: '100%' }); box.append(c); };
  // 몸 옷: 몸통에 무늬를 칠해요
  const cloth = Object.values(equip).find(hasOutfit);
  if (cloth) {
    const lines = torsoLines(wear, fr[0], m, dog.height, dog.height - 1);
    over(paintTorso({ img: dog, head: { img: head, m }, neckY: lines.neckY, legY: lines.legY }, OUTFITS[cloth]));
  }
  // 목걸이: 목에 띠를 칠하고 펜던트를 매달아요
  const collar = Object.values(equip).find(hasCollar);
  if (collar) {
    const c = COLLARS[collar];
    const r = paintCollar({ img: dog, head, m }, wear, fr[0], c);
    over(r.canvas);
    const art = c.pend && r.pend ? await loadImg(wearUrl(collar, 'f')) : null;
    if (art && r.pend) {
      const pc = pendantCanvas(art, c); const ph = r.pend.w * pc.height / pc.width;
      pc.className = 'acc';
      Object.assign(pc.style, { left: `${((r.pend.x - r.pend.w / 2) / dog.width) * 100}%`, top: `${((r.pend.y - ph * 0.08) / dog.height) * 100}%`, width: `${(r.pend.w / dog.width) * 100}%` });
      box.append(pc);
    }
  }
  const ids = (Object.values(equip).filter(hasWearArt) as string[]).sort((a, b) => SLOT_ORDER.indexOf(WEAR_ART[a].slot) - SLOT_ORDER.indexOf(WEAR_ART[b].slot));
  const hats = await loadHats(breed);
  for (const id of ids) {
    // 견종별 모자: 머리 그림과 같은 좌표라 머리 변환 그대로 얹어요 (앞뒤 가림은 그림에 들어 있어요)
    const key = `${artId(id)}_f`; const at = hats?.[key];
    const bh = at ? await loadImg(breedHatUrl(breed, key)) : null;
    if (at && bh) {
      const q = placeOnHead(m, at[0], at[1]);
      const c = document.createElement('canvas'); c.width = bh.width; c.height = bh.height; c.getContext('2d')!.drawImage(bh, 0, 0);
      c.className = 'acc';
      Object.assign(c.style, {
        left: `${(q.x / dog.width) * 100}%`, top: `${(q.y / dog.height) * 100}%`, width: `${((bh.width * q.scale) / dog.width) * 100}%`,
        transformOrigin: '0 0', transform: `rotate(${q.rot}rad)${q.flip ? ' scaleX(-1)' : ''}`,
      });
      box.append(c); continue;
    }
    const art = await loadImg(wearUrl(id, 'f'));
    if (!art) continue;
    const p = placeWear(wear, fr[0], m, id, () => ({ w: art.width, h: art.height }));
    if (!p) continue;
    // 뒤 조각은 강아지 그림 앞(DOM 순서상 먼저), 앞 조각은 맨 뒤에 넣어요 → 머리 뒤로 숨는 부분이 생겨요
    const L = wearLayers(wear, 'f', id, art, head);
    const hgt = p.w * (art.height / art.width);
    const style = {
      left: `${((p.x - p.w / 2) / dog.width) * 100}%`, top: `${((p.y - hgt / 2) / dog.height) * 100}%`, width: `${(p.w / dog.width) * 100}%`,
      transform: `rotate(${p.rot}rad)${p.flip ? ' scaleX(-1)' : ''}`,
    };
    for (const [c, front] of [[L.back, false], [L.front, true]] as const) {
      c.className = 'acc'; Object.assign(c.style, style);
      if (front) box.append(c); else box.insertBefore(c, base);
    }
  }
  return box;
}

export interface ClosetUi { toast: (m: string) => void }

export function closetWear(ui: ClosetUi) {
  let slot = 'head';
  const root = h('div', { class: 'closet' });
  const stage = h('div', { class: 'closet-stage' });
  const tabs = h('div', { class: 'seg' });
  const grid = h('div', { class: 'wear-grid' });
  root.append(stage, tabs, grid);

  const drawDog = async () => { const d = await dressedDog(getMe()?.dog?.equip ?? {}); stage.replaceChildren(d); };
  const draw = () => {
    const me = getMe(); const dog = me?.dog; const owned: string[] = me?.user?.owned ?? [];
    const equip: Record<string, string> = dog?.equip ?? {};
    tabs.replaceChildren(...SLOTS.map(([k, em, name]) => h('button', { class: `puff ${slot === k ? 'on' : ''}`, onclick: () => { sfx.tab(); slot = k; draw(); } }, `${em} ${name}`)));
    const mine = owned.filter((id) => ITEMS[id]?.slot === slot);
    grid.replaceChildren(
      ...(equip[slot] ? [h('button', { class: 'puff wear-cell off', onclick: () => void wear(null) }, h('span', { class: 'em' }, '🙅'), h('b', {}, '벗기'))] : []),
      ...mine.map((id) => {
        const it = ITEMS[id]; const on = equip[slot] === id; const young = (dog?.stage ?? 0) < it.stage;
        return h('button', { class: `puff wear-cell ${on ? 'on' : ''} ${RARITY_CLASS[it.rarity] ?? ''} ${young ? 'locked' : ''}`, onclick: () => (young ? ui.toast(`${STAGES[it.stage]?.name ?? '더 크면'}(으)로 자라면 입을 수 있어요.`) : void wear(on ? null : id)) },
          hasWearArt(id) || hasCollar(id) ? h('img', { src: wearUrl(id, 'f'), alt: '' }) : h('span', { class: 'em' }, SLOT_EMOJI[slot]),
          h('b', {}, it.name), on ? h('span', { class: 'tag' }, '입었어요') : null);
      }),
      ...(mine.length ? [] : [h('p', { class: 'note' }, '아직 이 자리에 입을 게 없어요. 상점·뽑기·선물로 모아 보세요!')]));
  };
  const wear = async (id: string | null) => {
    try {
      const res = await post('/equip', { slot, itemId: id });
      applyMe(res); sfx.tap(); device.haptic('tap');
      bus.emit('me:changed');
      if (res.events?.length) bus.emit('events', res.events);
      draw(); void drawDog();
    } catch (err) { sfx.error(); ui.toast((err as Error).message); }
  };
  draw(); void drawDog();
  return root;
}
