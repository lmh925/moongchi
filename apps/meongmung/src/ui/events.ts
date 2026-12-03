// 📣 서버가 알려 주는 일들(레벨 업·재능·성장·약속 완료)을 보여 줘요
// 레벨 업 → 축하 창 → 🎁 선물 셋 중 하나 고르기 (안 고르면 강아지 카드에 남아 있어요)
import { sfx, device } from '@platform';
import { bus } from '../bus';
import { getMe, applyMe, artBreed } from '../state';
import { post } from '../net/api';
import { h, josa } from './dom';
import { popup } from './popup';
// @ts-ignore — 서버와 함께 쓰는 규칙
import { levelGiftOptions } from '@shared/rules.js';
// @ts-ignore
import * as DATA from '@shared/data.js';
const TRICKS = DATA.TRICKS as Record<string, { name: string; desc: string; stage: number }>;
const EMOTES = DATA.EMOTES as Record<string, { name: string }>;

const toast = (m: string) => bus.emit('toast', m);
type Ev = Record<string, any>;

// 한 번에 여러 레벨이 오르면 하나로 모아요
function merge(events: Ev[]) {
  const out: Ev[] = [];
  for (const ev of events) {
    const prev = out[out.length - 1];
    if (ev.type === 'levelUp' && prev?.type === 'levelUp') {
      const a = prev.rewards ?? {}; const b = ev.rewards ?? {};
      out[out.length - 1] = { ...ev, from: prev.from ?? prev.level, rewards: { ...b, emotes: [...(a.emotes ?? []), ...(b.emotes ?? [])], frame: Math.max(a.frame ?? 0, b.frame ?? 0), hourglass: (a.hourglass ?? 0) + (b.hourglass ?? 0) }, titleNames: [...(prev.titleNames ?? []), ...(ev.titleNames ?? [])] };
    } else out.push(ev);
  }
  return out;
}

export async function handleEvents(events: Ev[] = []) {
  for (const ev of merge(events)) {
    if (ev.type === 'mail') { sfx.open(); toast(`💌 ${ev.from}${josa(ev.from ?? '', '이가', '가')} 편지를 남겼어요! ✉️ 우편함을 열어 보세요.`); bus.emit('me:changed'); }
    if (ev.type === 'questDone') { sfx.cheer(); toast(`📋 약속 완료! "${ev.text}" 🦴+${ev.coins ?? 0}${ev.hearts ? ` 💗+${ev.hearts}` : ''}`); }
    if (ev.type === 'levelUp') { await levelUp(ev); await pickLevelGifts(); }
    if (ev.type === 'talentUp') await talentUp(ev);
    if (ev.type === 'grew') await grew(ev);
  }
}

const chip = (em: string, text: string) => h('span', { class: 'reward-chip' }, em, ' ', text);

async function levelUp(ev: Ev) {
  const name = getMe()?.dog?.name ?? '강아지';
  const r = ev.rewards ?? {};
  sfx.cheer(); device.haptic('big');
  const chips = [
    r.gift ? chip('🎁', '선물 셋 중 하나 고르기') : null,
    ...(ev.titleNames ?? []).map((t: string) => chip('🏷️', `칭호 "${t}"`)),
    ...(r.emotes ?? []).map((e: string) => chip('🐾', `몸짓 "${EMOTES[e]?.name ?? e}"`)),
    r.frame ? chip('🖼️', '새 이름표 테두리') : null,
  ].filter(Boolean) as HTMLElement[];
  await popup({
    title: '레벨 업!', className: 'lvup', confetti: true,
    body: h('div', {},
      h('div', { class: 'lvup-stage' }, h('i', { class: 'rays' }), h('img', { src: `assets/dogs/${artBreed()}/pose_front.webp`, alt: '' }), h('b', { class: 'stamp' }, `Lv ${ev.level}!`)),
      h('p', {}, `${name}${josa(name, '이가', '가')} 한 뼘 더 멋져졌어요!`),
      chips.length ? h('div', { class: 'reward-chips' }, ...chips) : null),
    buttons: [{ key: 'ok', label: '신난다!' }],
  });
}

/** 🎁 받지 않은 레벨업 선물을 하나씩 골라요. "나중에"를 누르면 멈춰요. */
export async function pickLevelGifts() {
  for (;;) {
    const level = [...(getMe()?.user?.levelGifts ?? [])].sort((a: number, b: number) => a - b)[0];
    if (!level) return;
    const opts = levelGiftOptions(level) as { key: string; emoji: string; name: string; n: number }[];
    const unit = (k: string) => (k === 'ticket' ? '장' : '개');
    const picked = await popup({
      title: `🎁 Lv ${level} 선물을 골라요!`, className: 'gift-pick',
      body: (close) => h('div', {},
        h('p', {}, '하나만 고를 수 있어요. 무엇이 좋을까요?'),
        h('div', { class: 'gift-opts' }, ...opts.map((o) => h('button', { class: 'puff gift-opt', onclick: () => close(o.key) },
          h('span', { class: 'em' }, o.emoji), h('b', {}, o.name), h('small', {}, `${o.n}${unit(o.key)}`))))),
      buttons: [{ key: 'later', label: '나중에 고를래요', kind: 'ghost' }],
    });
    if (picked === 'later') { toast('선물은 강아지 카드에서 언제든 고를 수 있어요 🎁'); return; }
    try {
      const res = await post('/level/gift', { level, pick: picked });
      applyMe(res);
      const g = res.result.gift;
      sfx.coin(); device.haptic('good');
      toast(`${g.emoji} ${g.name} ${g.n}${unit(picked)}${picked === 'ticket' ? '을' : '를'} 받았어요!`);
      bus.emit('me:changed');
    } catch (err) { toast((err as Error).message); return; }
  }
}

async function talentUp(ev: Ev) {
  if (!ev.perks?.length && !ev.titleNames?.length) { sfx.sparkle(); toast(`✨ ${ev.name} 재능 ${ev.stage}단계!`); return; }
  sfx.cheer();
  await popup({
    title: `✨ ${ev.name} 재능 ${ev.stage}단계!`,
    body: h('div', {},
      ...(ev.perks ?? []).map((p: string) => h('p', {}, `새 능력: ${p}`)),
      ...(ev.titleNames ?? []).map((n: string) => h('p', {}, `새 칭호 "${n}"을(를) 얻었어요! 강아지 카드에서 달 수 있어요.`))),
  });
}

async function grew(ev: Ev) {
  const name = getMe()?.dog?.name ?? '강아지';
  sfx.cheer(); device.haptic('big');
  const trick = ev.trick ? TRICKS[ev.trick] : null;
  await popup({
    title: '쑥쑥 자랐어요!', className: 'lvup', confetti: true,
    body: h('div', {},
      h('div', { class: 'lvup-stage' }, h('i', { class: 'rays' }), h('img', { src: `assets/dogs/${artBreed()}/pose_front.webp`, alt: '' }), h('b', { class: 'stamp' }, ev.stageName)),
      h('p', {}, `${name}${josa(name, '이가', '가')} ${ev.stageName}${josa(ev.stageName, '이', '가')} 되었어요!`),
      trick ? h('div', { class: 'reward-chips' }, chip('🎪', `새 개인기 "${trick.name}"`)) : null),
    buttons: [{ key: 'ok', label: '최고야!' }],
  });
  if (trick) bus.emit('trick', { id: ev.trick, name: trick.name });
}
