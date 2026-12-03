// 🥣 밥·간식 창: 사료 그릇(시간마다 다시 채워져요) · 가지고 있는 간식 주기 · 간식 가게
import { sfx, device } from '@platform';
import { bus } from '../bus';
import { getMe, applyMe, serverNow } from '../state';
import { post } from '../net/api';
import { h } from './dom';
// @ts-ignore — 서버와 함께 쓰는 데이터
import * as DATA from '@shared/data.js';

type Treat = { name: string; price: number; fullness: number; affection: number; fav: string[] };
const TREATS = DATA.TREATS as Record<string, Treat>;
const FOOD = DATA.FOOD as { kibbleMax: number };
const TASTES = DATA.TASTES as { faces: string[]; names: string[] };
const TREAT_RULES = DATA.TREAT_RULES as { maxHold: number };

export const foodImg = (id: string, cls = '') => h('img', { class: `food-img ${cls}`, src: `assets/food/${id}.webp`, alt: '' });

const left = (ms: number) => {
  const m = Math.max(1, Math.ceil(ms / 60000));
  return m >= 60 ? `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ''}` : `${m}분`;
};

export interface FoodUi { toast: (m: string) => void; close: () => void; reopen: () => void }

export function foodSheet(ui: FoodUi) {
  const me = getMe();
  const dog = me?.dog; const user = me?.user;
  if (!dog) return h('div', {});
  const food = me.food ?? { n: 0, nextAt: null };
  const tastes: Record<string, number> = dog.tastes ?? {};
  const owned = Object.entries(TREATS).filter(([id]) => (user.treats?.[id] ?? 0) > 0);

  const give = async (id: string) => {
    try {
      const res = await post('/dog/treat', { id });
      applyMe(res);
      ui.close();
      bus.emit('treat', { name: TREATS[id].name, rating: res.result?.rating ?? 1, fav: !!res.result?.fav });
      setTimeout(() => bus.emit('events', res.events ?? []), 2400);
    } catch (err) { sfx.error(); ui.toast((err as Error).message); }
  };
  const buy = async (id: string) => {
    try { applyMe(await post('/shop/treat', { id })); sfx.coin(); device.haptic('tap'); ui.reopen(); bus.emit('me:changed'); } catch (err) { sfx.error(); ui.toast((err as Error).message); }
  };
  const face = (id: string) => (tastes[id] !== undefined ? TASTES.faces[tastes[id]] : '❔');

  return h('div', { class: 'food' },
    h('div', { class: 'kibble-box' },
      foodImg('kibble', 'big'),
      h('div', { class: 'kb-info' },
        h('div', { class: 'kb-dots' }, ...Array.from({ length: FOOD.kibbleMax }, (_, i) => h('i', { class: i < food.n ? 'on' : '' }))),
        h('b', {}, food.n ? `사료 ${food.n}번 남았어요` : '사료가 다 떨어졌어요!'),
        h('small', {}, food.nextAt ? `한 번 더 채워지기까지 ${left(food.nextAt - serverNow())}` : '그릇이 가득 찼어요'),
        h('button', { class: 'puff primary', disabled: !food.n, onclick: () => { ui.close(); setTimeout(() => (document.querySelector('.care .feed') as HTMLButtonElement | null)?.click(), 200); } }, '사료 주기'))),
    h('h3', {}, '🍪 가지고 있는 간식'),
    owned.length
      ? h('div', { class: 'treat-grid' }, ...owned.map(([id, t]) => h('button', { class: 'puff treat', onclick: () => give(id) },
        foodImg(id), h('b', {}, t.name), h('small', {}, `${user.treats[id]}개 · ${face(id)}`))))
      : h('p', { class: 'note' }, '아직 간식이 없어요. 아래 간식 가게에서 사 보세요!'),
    h('h3', {}, `🛒 간식 가게 `, h('small', {}, `🦴 ${user.coins}`)),
    h('div', { class: 'treat-grid' }, ...Object.entries(TREATS).map(([id, t]) => h('button', { class: 'puff treat shop', onclick: () => buy(id) },
      foodImg(id), h('b', {}, t.name), h('small', {}, `배부름 +${t.fullness} · 사랑 +${t.affection}`), h('span', { class: 'price' }, `🦴 ${t.price}`)))),
    h('p', { class: 'note' }, `강아지마다 좋아하는 간식이 달라요. 줘 봐야 알 수 있어요! ❔ 아직 몰라요 · ${TASTES.faces.map((f, i) => `${f} ${TASTES.names[i]}`).join(' · ')} · 간식은 ${TREAT_RULES.maxHold}개까지 가질 수 있어요.`));
}
