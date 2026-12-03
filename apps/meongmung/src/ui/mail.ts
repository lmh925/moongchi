// ✉️ 우편함: 강아지가 쓴 편지 · 선물 · 특별 캡슐 · 친구가 도와준 소식
// 편지를 열면 편지지가 펼쳐지고, 들어 있던 선물을 받아요.
import { sfx, device } from '@platform';
import { bus } from '../bus';
import { applyMe, artFor } from '../state';
import { api, post } from '../net/api';
import { h } from './dom';
import { popup } from './popup';
// @ts-ignore — 서버와 함께 쓰는 데이터
import * as DATA from '@shared/data.js';

type Mail = { id: number; kind: string; opened: boolean; createdAt: number; title: string; body: string; from: string; breed?: string; coins?: number; item?: string; boost?: string; hearts?: number };
const ITEMS = DATA.ITEMS as Record<string, { name: string; rarity: string }>;
const SCHOOL_BOOSTS = DATA.SCHOOL_BOOSTS as Record<string, { name: string }>;
const RARITY: Record<string, string> = { common: '일반', rare: '레어', epic: '전설' };
const KIND_EMOJI: Record<string, string> = { notice: '📢', bdayNotice: '🎂', bdayCheer: '🎉', cafeHelp: '☕', defenseHelp: '🛡️', baby: '🍼' };

export const mailImg = (n: string, cls = '') => h('img', { class: `mail-img ${cls}`, src: `assets/mail/${n}.webp`, alt: '' });

const when = (t: number) => {
  const d = new Date(t); const now = new Date();
  const days = Math.round((new Date(now.toDateString()).getTime() - new Date(d.toDateString()).getTime()) / 864e5);
  return days === 0 ? '오늘' : days === 1 ? '어제' : days < 7 ? `${days}일 전` : `${d.getMonth() + 1}월 ${d.getDate()}일`;
};

export interface MailUi { toast: (m: string) => void; close: () => void }

/** 우편함 목록 (불러오는 동안 "편지 가져오는 중") */
export function mailSheet(ui: MailUi) {
  const box = h('div', { class: 'mailbox' }, h('p', { class: 'note' }, '📮 편지를 가져오는 중…'));
  let mail: Mail[] = [];
  const render = () => box.replaceChildren(...(mail.length
    ? mail.map((m) => h('button', { class: `puff mail-item ${m.opened ? '' : 'new'}`, onclick: () => void open(m) },
      KIND_EMOJI[m.kind] ? h('span', { class: 'mail-em' }, KIND_EMOJI[m.kind]) : mailImg(m.kind === 'capsule' ? 'capsule' : m.opened ? 'open' : 'closed'),
      h('span', { class: 'tx' }, h('b', {}, m.title), h('small', {}, `${m.from} · ${when(m.createdAt)}`)),
      !m.opened ? h('span', { class: 'tag new' }, 'NEW') : (m.coins || m.item || m.hearts || m.boost) ? h('span', { class: 'tag' }, '받음') : null))
    : [h('div', { class: 'mail-empty' }, mailImg('mailbox'), h('p', { class: 'note' }, '아직 편지가 없어요. 강아지가 곧 편지를 쓸 거예요! 💌'))]));
  const open = async (m: Mail) => {
    if (m.kind === 'baby') { ui.toast('아기 강아지 선물은 예전 멍뭉고치에서 열 수 있어요.'); return; }
    let res: any;
    try { res = await post(`/mail/${m.id}/open`); } catch (err) { ui.toast((err as Error).message); return; }
    const first = !m.opened;
    m.opened = true; render();
    applyMe(res); bus.emit('me:changed');
    await letter(m, res.result ?? {}, first);
    if (res.events?.length) bus.emit('events', res.events);
  };
  api('/mail').then((r) => { mail = r.mail ?? []; render(); }).catch((err) => { box.replaceChildren(h('p', { class: 'note' }, (err as Error).message)); });
  return box;
}

async function letter(m: Mail, r: any, first: boolean) {
  // 🎁 특별 캡슐: 그 자리에서 열어요
  if (m.kind === 'capsule' && r.capsule) {
    sfx.cheer(); device.haptic('big');
    const c = r.capsule; const it = c.itemId ? ITEMS[c.itemId] : null;
    await popup({
      title: '🎁 특별 캡슐!', className: 'lvup', confetti: true,
      body: h('div', {},
        h('div', { class: 'lvup-stage' }, h('i', { class: 'rays' }), mailImg('capsule', 'capsule-pop')),
        h('p', {}, m.body),
        h('div', { class: 'reward-chips' },
          it ? h('span', { class: 'reward-chip' }, `✨ ${it.name} (${RARITY[c.rarity] ?? ''})`) : null,
          c.duplicate && c.refund ? h('span', { class: 'reward-chip' }, `🦴 ${c.refund} (이미 다 모았어요)`) : null,
          m.boost && SCHOOL_BOOSTS[m.boost] ? h('span', { class: 'reward-chip' }, `⏳ ${SCHOOL_BOOSTS[m.boost].name}`) : null),
        h('p', { class: 'note' }, '받은 옷은 꾸미기에서 입힐 수 있어요.')),
      buttons: [{ key: 'ok', label: '최고야!' }],
    });
    return;
  }
  const gifts = [
    m.coins ? `🦴 코인 ${m.coins}` : null,
    m.item ? `✨ ${ITEMS[m.item]?.name ?? '선물'}${r.duplicate ? ' (이미 있어서 🦴 10으로)' : ''}` : null,
    m.boost && SCHOOL_BOOSTS[m.boost] ? `⏳ ${SCHOOL_BOOSTS[m.boost].name}` : null,
    m.hearts ? `💗 ${m.hearts}` : null,
  ].filter(Boolean) as string[];
  sfx.open();
  if (first && gifts.length) setTimeout(() => sfx.coin(), 500);
  await popup({
    title: m.title, className: 'letter',
    body: h('div', { class: 'paper' },
      m.breed ? h('img', { class: 'letter-dog', src: `assets/dogs/${artFor(m.breed)}/pose_front.webp`, alt: '' }) : KIND_EMOJI[m.kind] ? h('div', { class: 'letter-em' }, KIND_EMOJI[m.kind]) : null,
      h('p', { class: 'body' }, m.body),
      h('p', { class: 'sign' }, `- ${m.from} 🐾 ${when(m.createdAt)}`),
      gifts.length ? h('div', { class: 'gifts' }, h('small', {}, first ? '편지에 선물이 들어 있었어요!' : '받은 선물'), h('div', { class: 'reward-chips' }, ...gifts.map((g) => h('span', { class: 'reward-chip' }, g)))) : null),
    buttons: [{ key: 'ok', label: '고마워!' }],
  });
}
