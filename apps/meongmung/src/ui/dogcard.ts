// 🐶 강아지 카드: 레벨 · 재능(오각형) · 개인기 · 칭호 · 다음 레벨 선물 · 이름 바꾸기
// 🎪 개인기 창: 배운 개인기를 누르면 강아지가 바로 보여 줘요.
import { sfx } from '@platform';
import { bus } from '../bus';
import { getMe, applyMe, artBreed } from '../state';
import { post } from '../net/api';
import { h, josa } from './dom';
import { pickLevelGifts } from './events';
// @ts-ignore — 서버와 함께 쓰는 데이터·규칙
import * as DATA from '@shared/data.js';
// @ts-ignore
import { levelRewards } from '@shared/rules.js';

type Any = Record<string, any>;
const TALENTS = DATA.TALENTS as Record<string, { name: string; color: string; desc: string }>;
const TALENT_STEPS = DATA.TALENT_STEPS as number[];
const TALENT_PERKS = DATA.TALENT_PERKS as Record<string, { stage: number; text: string }[]>;
const TITLES = DATA.TITLES as Record<string, Any>;
const TRICKS = DATA.TRICKS as Record<string, { name: string; desc: string; stage: number }>;
const SPECIALS = DATA.SPECIALS as Record<string, Any>;
const SPECIAL_TRICKS = DATA.SPECIAL_TRICKS as Record<string, { name: string; desc: string }>;
const BREEDS = DATA.BREEDS as Record<string, { name: string }>;
const PERSONALITIES = DATA.PERSONALITIES as Record<string, { name: string; emoji: string }>;
const STAGES = DATA.STAGES as { name: string }[];
const EMOTES = DATA.EMOTES as Record<string, { name: string }>;
const TRAIN_COURSES = (DATA as Any).TRAIN_COURSES as Record<string, { name: string }> | undefined;
const RENAME_PRICE = DATA.RENAME_PRICE as number;
const TALENT_ICON: Record<string, string> = { strong: '💪', smart: '📚', kind: '💗', charm: '✨', curious: '🍀' };
const KEYS = Object.keys(TALENTS);

export interface CardUi { toast: (m: string) => void; close: () => void; reopen: () => void }

const section = (title: string, ...kids: (Node | null)[]) => h('section', { class: 'dc-sec' }, h('h3', {}, title), ...kids);

// ⭐ 오각형 재능 그래프 (단계 1~10)
function radar(stages: Record<string, number>) {
  const S = 150; const c = S / 2; const R = 54;
  const pt = (i: number, r: number) => { const a = -Math.PI / 2 + (i / KEYS.length) * Math.PI * 2; return [c + Math.cos(a) * r, c + 6 + Math.sin(a) * r]; };
  const poly = (f: (k: string) => number) => KEYS.map((k, i) => pt(i, f(k)).map((v) => v.toFixed(1)).join(',')).join(' ');
  const val = (k: string) => R * (0.14 + 0.86 * ((stages[k] ?? 1) - 1) / 9);
  const grid = [1, 0.66, 0.33].map((f) => `<polygon points="${poly(() => R * f)}" fill="${f === 1 ? '#fff8ec' : 'none'}" stroke="rgba(74,51,48,${f === 1 ? '.6' : '.18'})" stroke-width="${f === 1 ? 2 : 1}"/>`).join('');
  const axes = KEYS.map((_, i) => { const [x, y] = pt(i, R); return `<line x1="${c}" y1="${c + 6}" x2="${x}" y2="${y}" stroke="rgba(74,51,48,.15)"/>`; }).join('');
  const dots = KEYS.map((k, i) => { const [x, y] = pt(i, val(k)); return `<circle cx="${x}" cy="${y}" r="4" fill="${TALENTS[k].color}" stroke="#fff" stroke-width="1.5"/>`; }).join('');
  const icons = KEYS.map((k, i) => { const [x, y] = pt(i, R + 15); return `<text x="${x}" y="${y + 6}" text-anchor="middle" font-size="16">${TALENT_ICON[k]}</text>`; }).join('');
  const box = h('div', { class: 'dc-radar' });
  box.innerHTML = `<svg viewBox="0 0 ${S} ${S + 6}" width="${S}" height="${S + 6}" aria-hidden="true">${grid}${axes}<polygon points="${poly(val)}" fill="rgba(255,111,145,.45)" stroke="#e0507f" stroke-width="2"/>${dots}${icons}</svg>`;
  return box;
}

function talentRow(k: string, points: number, stage: number) {
  const t = TALENTS[k];
  const cur = TALENT_STEPS[stage - 1] ?? 0; const next = TALENT_STEPS[stage];
  const pct = next === undefined ? 100 : Math.round(((points - cur) / (next - cur)) * 100);
  const perks = TALENT_PERKS[k] ?? [];
  return h('div', { class: 'dc-talent' },
    h('div', { class: 'dc-thead' }, h('span', { class: 'ic' }, TALENT_ICON[k]), h('b', {}, t.name),
      h('span', { class: 'st', style: { background: t.color } }, `${stage}단계`),
      h('span', { class: 'bar' }, h('i', { style: { width: `${Math.max(4, pct)}%`, background: t.color } }))),
    h('small', {}, t.desc),
    perks.length ? h('div', { class: 'perks' }, ...perks.map((p) => h('span', { class: stage >= p.stage ? 'on' : '' }, `${p.stage}단계 · ${p.text}`))) : null);
}

/** 🎪 개인기 목록 (누르면 강아지가 보여 줘요) */
export function trickList(ui: Pick<CardUi, 'close' | 'toast'>) {
  const dog = getMe()?.dog;
  if (!dog) return h('div', {});
  const known: string[] = dog.tricks ?? [];
  const show = (id: string, name: string) => { sfx.tap(); ui.close(); setTimeout(() => bus.emit('trick', { id, name }), 250); };
  const sp = dog.special ? SPECIALS[dog.special] : null;
  const spTrick = sp ? SPECIAL_TRICKS[sp.trick] : null;
  return h('div', { class: 'dc-tricks' },
    spTrick ? h('button', { class: 'puff trick special', onclick: () => show(sp!.trick, spTrick.name) }, h('b', {}, `✨ ${spTrick.name}`), h('small', {}, spTrick.desc)) : null,
    ...Object.entries(TRICKS).map(([id, t]) => known.includes(id)
      ? h('button', { class: 'puff trick', onclick: () => show(id, t.name) }, h('b', {}, t.name), h('small', {}, t.desc))
      : h('button', { class: 'puff trick lock', onclick: () => { sfx.error(); ui.toast(t.stage > dog.stage ? `${STAGES[t.stage]?.name ?? ''}${josa(STAGES[t.stage]?.name ?? '', '이', '가')} 되면 배울 수 있어요` : '멍뭉 학교에서 배울 수 있어요 📚'); } },
        h('b', {}, '???'), h('small', {}, t.stage > dog.stage ? `🔒 ${STAGES[t.stage]?.name}` : '🔒 학교에서 배워요'))),
    h('p', { class: 'note' }, `배운 개인기 ${known.length} / ${Object.keys(TRICKS).length}`));
}

function titlePicker(dog: Any, ui: CardUi) {
  const owned: string[] = dog.titles ?? [];
  const need = (t: Any) => (t.talent ? `${TALENTS[t.talent].name} ${t.stage}단계` : t.cert ? `${TRAIN_COURSES?.[t.cert]?.name ?? ''} 자격증` : t.parent ? '아기 강아지' : t.special ? '스페셜 친구' : `Lv ${t.level}`);
  return h('div', { class: 'dc-titles' }, ...Object.entries(TITLES)
    .filter(([id, t]) => !(t.special || t.parent) || owned.includes(id))
    .map(([id, t]) => {
      const has = owned.includes(id);
      const on = dog.titleName === t.name;
      return h('button', {
        class: `puff ttl ${on ? 'on' : ''} ${has ? '' : 'lock'}`,
        onclick: async () => {
          if (!has) { sfx.error(); ui.toast(`🔒 ${need(t)}이 되면 얻어요`); return; }
          try { applyMe(await post('/dog/title', { title: on ? null : id })); sfx.sparkle(); ui.toast(on ? '칭호를 뗐어요.' : `"${t.name}" 칭호를 달았어요!`); ui.reopen(); bus.emit('me:changed'); } catch (err) { ui.toast((err as Error).message); }
        },
      }, has ? t.name : '???', h('small', {}, has ? (on ? '다는 중' : '') : need(t)));
    }));
}

function nextGift(level: number) {
  const r = levelRewards(level + 1);
  const chips = [
    r.gift ? '🎁 선물 셋 중 하나' : null,
    ...r.titles.map((t: string) => `🏷️ 칭호 "${TITLES[t].name}"`),
    ...r.emotes.map((e: string) => `🐾 몸짓 "${EMOTES[e]?.name ?? e}"`),
    r.frame ? '🖼️ 새 이름표 테두리' : null,
  ].filter(Boolean) as string[];
  return h('div', { class: 'reward-chips' }, h('span', { class: 'reward-chip lv' }, `Lv ${level + 1}`), ...chips.map((c) => h('span', { class: 'reward-chip' }, c)));
}

function renameBox(dog: Any, ui: CardUi) {
  const input = h('input', { class: 'field', maxlength: 8, value: dog.name, 'aria-label': '새 이름' }) as HTMLInputElement;
  const box = h('div', { class: 'dc-rename', hidden: true }, input,
    h('button', {
      class: 'puff primary', onclick: async () => {
        try { applyMe(await post('/dog/rename', { name: input.value.trim() })); sfx.cheer(); ui.toast(`이제 "${getMe().dog.name}"이에요!`); ui.reopen(); bus.emit('me:changed'); } catch (err) { sfx.error(); ui.toast((err as Error).message); }
      },
    }, `바꾸기 🦴${RENAME_PRICE}`));
  const open = h('button', { class: 'link', onclick: () => { box.hidden = false; open.hidden = true; input.focus(); input.select(); } }, '✏️ 이름 바꾸기');
  return h('div', {}, open, box);
}

/** 우리 강아지 카드 */
export function dogCard(ui: CardUi) {
  const me = getMe(); const dog = me?.dog;
  if (!dog) return h('div', {});
  const p = PERSONALITIES[dog.personality];
  const sp = dog.special ? SPECIALS[dog.special] : null;
  const pct = Math.round(((dog.levelInto ?? 0) / Math.max(1, dog.levelNeed ?? 1)) * 100);
  const gifts: number[] = me.user?.levelGifts ?? [];
  const bday = typeof dog.birthday === 'string' ? `🎂 ${Number(dog.birthday.slice(0, 2))}월 ${Number(dog.birthday.slice(3))}일` : null;
  return h('div', { class: 'dog-card' },
    h('div', { class: 'dc-top' },
      h('img', { class: 'dc-img', src: `assets/dogs/${artBreed()}/pose_front.webp`, alt: '' }),
      h('div', { class: 'dc-who' },
        h('div', { class: 'name' }, h('b', {}, dog.name), h('span', { class: `lv frame-${dog.frame ?? 0}` }, `Lv ${dog.level}`)),
        dog.titleName ? h('span', { class: `dc-title frame-${dog.frame ?? 0}` }, dog.titleName) : null,
        sp ? h('span', { class: 'dc-special' }, dog.original ? `👑 원조 ${sp.name}` : `✨ ${sp.label}`) : null,
        h('small', {}, `${BREEDS[dog.breed]?.name ?? ''} · ${p ? `${p.emoji} ${p.name}` : ''} · ${STAGES[dog.stage]?.name ?? ''}`),
        bday ? h('small', {}, bday) : null)),
    h('div', { class: 'dc-level' }, h('span', { class: 'bar' }, h('i', { style: { width: `${pct}%` } })), h('small', {}, `다음 레벨까지 ${Math.max(0, (dog.levelNeed ?? 0) - (dog.levelInto ?? 0))}`)),
    gifts.length ? h('button', { class: 'puff dc-gift', onclick: async () => { ui.close(); await pickLevelGifts(); } }, `🎁 아직 안 고른 레벨 선물이 ${gifts.length}개 있어요!`) : null,
    section('🎪 개인기', trickList(ui)),
    section('✨ 재능', h('div', { class: 'dc-talents' }, radar(dog.talentStages ?? {}),
      h('div', { class: 'rows' }, ...KEYS.map((k) => talentRow(k, dog.talents?.[k] ?? 0, dog.talentStages?.[k] ?? 1)))),
      h('p', { class: 'note' }, '재능은 절대 줄어들지 않아요. 재능마다 하루에 오를 수 있는 양이 있어요.')),
    section('🏷️ 칭호', titlePicker(dog, ui)),
    section('🎁 다음 레벨 선물', nextGift(dog.level)),
    renameBox(dog, ui));
}
