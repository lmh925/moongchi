// 🏆 멍뭉 대회: 순위 대신 등급. 목표 점수만 넘으면 누구나 올라가고, 내려가지 않아요. 친구끼리 이번 주 기록을 봐요.
import { LEADERBOARD, CONTEST } from '../shared/data.js';
import { el, modal, toast } from './ui.js';
import { dogPortrait } from './sprites.js';
import { breedOf } from '../shared/rules.js';
import { sfx } from './audio.js';

const view = { game: 'run' };
const tierOf = (t) => CONTEST.tiers[t] ?? CONTEST.tiers[0];

function left(endsAt, now) {
  const h = Math.max(0, Math.ceil((endsAt - now) / 3600_000));
  return h >= 24 ? `${Math.floor(h / 24)}일 ${h % 24}시간` : `${h}시간`;
}

function entryRow(e, unit) {
  const d = e.dog && breedOf(e.dog.breed) ? e.dog : null;
  const T = tierOf(e.tier ?? 0);
  return el('li', { class: `lb-row ${e.me ? 'me' : ''}` },
    el('span', { class: 'lb-rank', title: T.name }, T.emoji),
    d ? el('img', { class: 'pixel', src: dogPortrait(d.breed, d.stage ?? 0, { equip: d.equip ?? undefined }), alt: '' }) : el('span', { class: 'lb-noimg' }),
    el('span', { class: 'lb-name' }, el('b', {}, e.nickname), d ? el('small', {}, `${d.name} · ${T.name}`) : el('small', {}, T.name)),
    el('span', { class: 'lb-score' }, `${e.score}${unit}`));
}

// 등급 사다리: 지금 등급과 다음 목표
function ladder(game, c, unit) {
  const targets = CONTEST.targets[game];
  return el('div', { class: 'contest-ladder' }, CONTEST.tiers.map((T, i) => el('div', { class: `rung ${i <= c.tier ? 'on' : ''} ${i === c.tier ? 'now' : ''}` },
    el('span', { class: 'rung-emoji' }, T.emoji),
    el('b', {}, T.name),
    el('small', {}, i === 0 ? '시작' : `${targets[i - 1]}${unit}`))));
}

export async function openLeaderboard({ api, now }) {
  const body = el('div', { class: 'lb' });
  const render = async () => {
    let b;
    try { b = await api(`/leaderboard?game=${view.game}`); } catch (err) { toast(err.message, 'bad'); return; }
    const g = LEADERBOARD.games[view.game];
    const c = b.contest ?? { tier: 0, best: 0, next: null };
    const T = tierOf(c.tier);
    body.replaceChildren(
      el('div', { class: 'segmented' }, Object.keys(CONTEST.targets).map((k) => el('button', {
        class: view.game === k ? 'on' : '', onclick: () => { view.game = k; sfx.tap(); render(); },
      }, LEADERBOARD.games[k].name))),
      el('div', { class: 'contest-me' },
        el('span', { class: 'contest-badge' }, T.emoji),
        el('div', {},
          el('b', {}, `${CONTEST.contests[view.game]} · ${T.name} 등급`),
          el('small', {}, c.next ? `한 판에 ${c.next.target}${g.unit}을 넘으면 ${c.next.emoji} ${c.next.name}!` : '최고 등급 챔피언이에요! 👑'),
          c.next ? el('div', { class: 'machine-bar' }, el('i', { style: { width: `${Math.min(100, Math.round((c.best / c.next.target) * 100))}%` } })) : null,
          el('small', { class: 'muted' }, `내 최고 기록 ${c.best}${g.unit}`))),
      ladder(view.game, c, g.unit),
      el('div', { class: 'section-title' }, `친구들의 이번 주 기록 (${left(b.endsAt, now())} 남음)`),
      b.entries.length
        ? el('ol', { class: 'lb-list' }, b.entries.map((e) => entryRow(e, g.unit)))
        : el('p', { class: 'help center' }, '이번 주에는 아직 기록이 없어요. 제일 먼저 기록을 세워 봐요!'),
      el('p', { class: 'hint center' }, '목표 점수만 넘으면 누구나 다음 등급! 등급은 내려가지 않고, 오를 때마다 선물을 받아요.'));
  };
  modal({ title: '🏆 멍뭉 대회', className: 'lb-modal', body, buttons: [{ label: '닫기' }] });
  await render();
}

// 놀이가 끝난 뒤: 등급이 오르면 축하 창, 아니면 다음 등급까지 알려 줘요
export async function lbToast(lb) {
  if (!lb) return;
  const g = LEADERBOARD.games[lb.game];
  if (lb.promoted?.length) {
    const top = lb.promoted[lb.promoted.length - 1];
    const coins = lb.promoted.reduce((a, p) => a + p.coins, 0);
    const tickets = lb.promoted.reduce((a, p) => a + p.tickets, 0);
    sfx.cheer();
    await new Promise((resolve) => modal({
      title: `${top.emoji} ${top.name} 등급!`, className: 'celebrate',
      body: el('div', { class: 'center' },
        el('div', { class: 'place-big' }, top.emoji),
        el('p', {}, `${CONTEST.contests[lb.game]}에서 ${top.name} 등급이 됐어요!`),
        el('p', {}, [coins ? `뼈다귀 코인 +${coins}` : null, tickets ? `뽑기권 +${tickets}` : null].filter(Boolean).join(' · ')),
        lb.next ? el('p', { class: 'hint' }, `다음 목표: 한 판에 ${lb.next.target}${g?.unit ?? ''} → ${lb.next.emoji} ${lb.next.name}`) : el('p', { class: 'hint' }, '최고 등급이에요! 👑')),
      buttons: [{ label: '야호!', onClick: () => resolve() }],
      dismissable: false,
    }));
    return;
  }
  if (!lb.newBest) return;
  toast(`✨ ${g?.name ?? ''} 이번 주 최고 기록 ${lb.best}${g?.unit ?? ''}!${lb.next ? ` ${lb.next.emoji} ${lb.next.name}까지 ${Math.max(0, lb.next.target - lb.best)}${g?.unit ?? ''}` : ''}`, 'good');
}
