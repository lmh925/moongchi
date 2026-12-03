// 🛡️ 멍뭉 디펜스 화면 (HTML): 스테이지 고르기 · 판 위 버튼(강아지 카드·웨이브·폭탄·빠르기) · 강아지 강화/되팔기 · 결과
import { sfx, device } from '@platform';
import { bus } from '../bus';
import { api, post } from '../net/api';
import { applyMe, artFor } from '../state';
import type { DefenseRun, DefenseReport, Helper } from '../game/DefenseScene';
// @ts-ignore — 서버와 함께 쓰는 규칙
import { DEFENSE, FOREST } from '@shared/data.js';
// @ts-ignore
import { defenseStage, defenseTowersFor } from '@shared/rules.js';

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, unknown> = {}, ...kids: (Node | string | null | false | undefined)[]) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'class') n.className = String(v);
    else if (k === 'style') n.setAttribute('style', String(v));
    else n.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of kids) if (c != null && c !== false) n.append(c instanceof Node ? c : document.createTextNode(c));
  return n;
};
const TD = DEFENSE.towers as Record<string, { name: string; cost: number; unlock: number; desc: string }>;
const AREAS = DEFENSE.areas as { id: string; name: string; emoji: string; monsters: string[]; boss: string }[];
const MAPS = DEFENSE.maps as Record<string, { name: string }>;
const LOOK = FOREST.monsters as Record<string, { name: string; emoji: string; desc: string }>;

let toast: (m: string) => void = () => {};
let openPanel: (title: string, body: HTMLElement) => void = () => {};
let closePanel: () => void = () => {};
let run: DefenseRun | null = null;
let hud: HTMLElement | null = null;
let area = 0;

export function installDefenseUi(opts: { toast: (m: string) => void; openPanel: (t: string, b: HTMLElement) => void; closePanel: () => void }) {
  ({ toast, openPanel, closePanel } = opts);
  bus.on('defense:open', () => { void openDefense(); });
  bus.on('def:hud', (d) => drawHud(d as Hud));
  bus.on('def:tower', (d) => showTower(d as TowerInfo | null));
  bus.on('def:select-clear', () => selectCard(null));
  bus.on('def:helper-used', () => { const c = els?.cards.querySelector('.def-card.helper') as HTMLButtonElement | null; if (c) { c.disabled = true; c.classList.add('done'); } selectCard(null); });
  bus.on('def:end', (r) => { void finish(r as DefenseReport); });
}

// ---------- 스테이지 고르기 ----------
async function openDefense() {
  let v: any;
  try { v = await api('/defense'); } catch (err) { toast((err as Error).message); return; }
  area = Math.min(area, Math.floor((v.maxOpen - 1) / 10));
  const draw = () => {
    const A = AREAS[area];
    const body = h('div', { class: 'def-entry' },
      !v.unlocked ? h('p', { class: 'note' }, `강아지가 Lv ${v.needLevel}이 되면 간식 창고를 지킬 수 있어요.`) : null,
      h('p', { class: 'forest-lead' }, '장난꾸러기 몬스터가 길을 따라 간식 창고로 와요! 길가에 강아지 친구들을 세워 막아요. 내 강아지는 누른 곳으로 달려가 "멍!"'),
      h('div', { class: 'def-tabs' }, ...AREAS.map((a, i) => h('button', {
        class: `def-tab${i === area ? ' on' : ''}`, disabled: v.maxOpen <= i * 10,
        onclick: () => { area = i; sfx.tab?.(); closePanel(); draw(); },
      }, v.maxOpen > i * 10 ? `${a.emoji} ${a.name}` : `🔒 ${a.name}`))),
      h('div', { class: 'def-stages' }, ...Array.from({ length: 10 }, (_, k) => {
        const n = area * 10 + k + 1;
        const st = defenseStage(n);
        const stars = v.stars[n] ?? 0;
        const open = n <= v.maxOpen && v.unlocked;
        return h('button', { class: `def-stage${open ? '' : ' locked'}${st.boss ? ' boss' : ''}`, disabled: !open, onclick: () => start(n) },
          h('b', {}, open ? (st.boss ? '👑' : String(k + 1)) : '🔒'),
          h('small', {}, MAPS[st.map].name),
          h('span', { class: 'st' }, '★'.repeat(stars) + '☆'.repeat(3 - stars)));
      })),
      h('div', { class: 'def-team' }, h('b', {}, '강아지 친구'), ...Object.entries(TD).map(([k, t]) => {
        const ok = v.maxOpen >= t.unlock;
        return h('span', { class: `def-mini${ok ? '' : ' locked'}`, title: t.desc },
          h('img', { src: `assets/dogs/${k}/pose_front.webp`, alt: '' }), h('small', {}, ok ? t.name : `${t.unlock}단계에서`));
      })),
      h('div', { class: 'forest-foot' },
        h('span', {}, `⭐ ${v.totalStars} · ${v.runsLeft ? `오늘 보상 ${v.runsLeft}판 남았어요` : '오늘 보상은 다 받았어요 (처음 별 보너스는 받아요)'}`),
        h('button', { class: 'cafe-btn', onclick: () => openCodex(v.codex) }, `📖 몬스터 친구 ${Object.keys(v.codex).length}`)));
    openPanel(`🛡️ 간식 창고를 지켜라!`, body);
    void A;
  };
  draw();
}

function openCodex(codex: Record<string, number>) {
  const ids = [...new Set(AREAS.flatMap((a) => [...a.monsters, a.boss]))];
  openPanel('📖 몬스터 친구 도감', h('div', { class: 'forest-codex' }, ...ids.map((id) => {
    const n = codex[id] ?? 0; const m = LOOK[id];
    return h('div', { class: `codex-card${n ? '' : ' unknown'}` }, h('span', { class: 'em' }, n ? m.emoji : '❓'), h('b', {}, n ? m.name : '???'), h('small', {}, n ? `${m.desc} · ${n}번 친구` : '아직 못 만났어요'));
  })));
}

// 📣 시작 전에 친구 강아지를 부를지 골라요 (친구가 없으면 바로 시작)
async function start(stage: number) {
  let helpers: (Helper & { available: boolean })[] = [];
  try { helpers = (await api('/defense/helpers')).helpers; } catch { /* 친구 목록을 못 받으면 혼자 해요 */ }
  if (!helpers.length) { await begin(stage, null); return; }
  const body = h('div', { class: 'def-helpers' },
    h('p', { class: 'forest-lead' }, '친구 강아지를 한 마리 부를 수 있어요! 무료로 한 자리에 서서 도와줘요. 판을 깨면 그 친구에게 고마움 편지(🦴)가 가요. 같은 친구는 하루 한 번이에요.'),
    ...helpers.map((x) => h('button', {
      class: `def-helper card puff${x.available ? '' : ' used'}`, disabled: !x.available,
      onclick: () => { void begin(stage, x.id); },
    },
    h('img', { src: `assets/dogs/${artFor(x.breed)}/pose_front.webp`, alt: '' }),
    h('span', { class: 'tx' }, h('b', {}, `${x.nickname}네 ${x.dogName}`), h('small', {}, x.available ? `Lv ${x.level} · ${TD[x.tower]?.name ?? ''} 기술 · 힘 ×${x.power}` : '오늘 도와줬어요. 내일 또 불러요!')),
    h('span', { class: 'tag' }, x.available ? '📣 부르기' : '💤'))),
    h('button', { class: 'cafe-btn', onclick: () => { void begin(stage, null); } }, '혼자 할래요'));
  openPanel(`📣 ${stage}단계 · 친구 강아지 부르기`, body);
}

async function begin(stage: number, helperId: number | null) {
  try { run = await post('/defense/start', { stage, helperId }); } catch (err) { toast((err as Error).message); return; }
  closePanel();
  sfx.open?.();
  buildHud(run!);
  bus.emit('goto', { scene: 'defense', data: { run } });
}

// ---------- 판 위 버튼 ----------
interface Hud { lives: number; coins: number; wave: number; waves: number; state: string; breakT: number; speed: number; skill: number; left: number }
interface TowerInfo { key: string; name: string; lvl: number; desc: string; up: number | null; sell: number; x: number; y: number; T: number; helper?: boolean }
let els: { top: HTMLElement; cards: HTMLElement; wave: HTMLButtonElement; skill: HTMLElement; speed: HTMLButtonElement; pop: HTMLElement } | null = null;
let coinsNow = 0;
let picked: string | null = null;

function selectCard(k: string | null) {
  picked = k;
  els?.cards.querySelectorAll('.def-card').forEach((c) => c.classList.toggle('on', (c as HTMLElement).dataset.k === k));
}

function buildHud(r: DefenseRun) {
  hud?.remove();
  picked = null;
  const helperCard = r.helper ? h('button', {
    class: 'def-card helper', 'data-k': 'helper',
    onclick: (e: Event) => { if ((e.currentTarget as HTMLButtonElement).disabled) return; const nk = picked === 'helper' ? null : 'helper'; selectCard(nk); bus.emit('def:select', nk ?? ''); sfx.tap?.(); },
  }, h('img', { src: `assets/dogs/${artFor(r.helper.breed)}/pose_front.webp`, alt: '' }), h('small', {}, r.helper.dogName), h('b', {}, '📣 무료')) : null;
  const cards = h('div', { class: 'def-cards' }, helperCard, ...(r.towers ?? defenseTowersFor(r.stage)).map((k: string) => h('button', {
    class: 'def-card', 'data-k': k,
    onclick: () => { const nk = picked === k ? null : k; selectCard(nk); bus.emit('def:select', nk ?? ''); sfx.tap?.(); },
  }, h('img', { src: `assets/dogs/${k}/pose_front.webp`, alt: '' }), h('small', {}, TD[k].name.split(' ').at(-1)!), h('b', {}, `🦴${TD[k].cost}`))));
  const wave = h('button', { class: 'def-wave', onclick: () => { bus.emit('def:next'); sfx.tap?.(); } }) as HTMLButtonElement;
  const skill = h('button', { class: 'fb def-skill' }, h('span', { class: 'em' }, '💥'), h('small', {}, '멍멍 폭탄'), h('i', { class: 'cdv' }));
  skill.addEventListener('pointerdown', (e) => { e.preventDefault(); bus.emit('def:skill'); });
  const speed = h('button', { class: 'def-speed', onclick: () => bus.emit('def:speed') }, '▶ ×1') as HTMLButtonElement;
  const top = h('div', { class: 'def-info' });
  const pop = h('div', { class: 'def-pop' });
  pop.style.display = 'none';
  els = { top, cards, wave, skill, speed, pop };
  hud = h('div', { class: 'forest-hud def-hud' },
    h('div', { class: 'f-top' }, top, speed,
      h('button', { class: 'f-quit', onclick: (e: Event) => {
        const b = e.currentTarget as HTMLElement;
        if (b.dataset.sure) { bus.emit('def:quit'); return; }
        b.dataset.sure = '1'; b.textContent = '정말 나가요?';
        setTimeout(() => { delete b.dataset.sure; b.textContent = '나가기'; }, 2500);
      } }, '나가기')),
    pop,
    h('div', { class: 'def-bottom' }, cards, h('div', { class: 'def-side' }, skill, wave)),
    h('div', { class: 'f-tip def-tip' }, '강아지 카드를 고르고 🐾 자리를 눌러 세워요 · 빈 땅을 누르면 내 강아지가 달려가요'));
  document.getElementById('ui')!.append(hud);
  setTimeout(() => hud?.querySelector('.def-tip')?.remove(), 7000);
}

function drawHud(d: Hud) {
  if (!els) return;
  coinsNow = d.coins;
  els.top.replaceChildren(h('b', { class: 'def-lives' }, h('img', { src: 'assets/food/cookie.webp', alt: '간식' }), ` ${d.lives}`), h('span', {}, `🦴 ${d.coins}`), h('span', {}, `🌊 ${d.wave}/${d.waves}`), ...(d.state === 'wave' ? [h('span', {}, `👾 ${d.left}`)] : []));
  els.speed.textContent = d.speed > 1 ? '⏩ ×2' : '▶ ×1';
  els.speed.classList.toggle('on', d.speed > 1);
  const w = els.wave;
  w.disabled = d.state === 'wave' || d.state === 'over';
  w.textContent = d.state === 'ready' ? '▶ 시작!' : d.state === 'break' ? `다음 웨이브 ${d.breakT}초 · 지금 부르면 🦴+${DEFENSE.earlyBonus}` : d.state === 'wave' ? `웨이브 ${d.wave} 막는 중…` : '끝!';
  w.classList.toggle('pulse', d.state === 'ready');
  const v = Math.max(0, Math.min(1, d.skill));
  els.skill.classList.toggle('cool', v > 0);
  (els.skill.querySelector('.cdv') as HTMLElement).style.background = v > 0 ? `conic-gradient(rgba(40,25,20,.55) ${v * 360}deg, transparent 0)` : 'none';
  els.cards.querySelectorAll('.def-card:not(.helper)').forEach((c) => c.classList.toggle('poor', coinsNow < TD[(c as HTMLElement).dataset.k!].cost));
}

function showTower(t: TowerInfo | null) {
  if (!els) return;
  const pop = els.pop;
  if (!t) { pop.style.display = 'none'; return; }
  pop.replaceChildren(
    h('b', {}, `${t.name} ${'★'.repeat(t.lvl)}`), h('small', {}, t.desc),
    t.helper ? h('small', {}, '친구 강아지는 이번 판 끝까지 함께해요. 깨면 친구에게 고마움 편지가 가요!') : h('div', { class: 'row' },
      t.up != null ? h('button', { class: 'cafe-btn primary', disabled: coinsNow < t.up, onclick: () => { bus.emit('def:upgrade'); } }, `강화 🦴${t.up}`) : h('span', { class: 'note' }, '최고 단계!'),
      h('button', { class: 'cafe-btn', onclick: () => { bus.emit('def:sell'); } }, `돌려보내기 +${t.sell}`)));
  pop.style.display = '';
  const W = window.innerWidth;
  pop.style.left = `${Math.max(8, Math.min(W - 228, t.x - 110))}px`;
  pop.style.top = `${Math.max(60, t.y - t.T * 2.6)}px`;
}

// ---------- 결과 ----------
async function finish(rep: DefenseReport) {
  const r0 = run; run = null;
  hud?.remove(); hud = null; els = null;
  if (!r0) { bus.emit('goto', 'town'); return; }
  try {
    const res = await post('/defense/finish', { runId: r0.runId, report: { waves: rep.waves, lives: rep.lives, friends: rep.friends } });
    applyMe(res);
    const r = res.result;
    bus.emit('goto', 'town');
    if (r.cleared) { sfx.cheer(); device.haptic('big'); }
    const fr = Object.entries(r.friends as Record<string, number>);
    openPanel(r.cleared ? '🛡️ 창고를 지켰어요!' : rep.reason === 'quit' ? '🛡️ 그만했어요' : '😢 간식을 다 먹혔어요', h('div', { class: 'serve-result forest-result' },
      h('div', { class: 'stars' }, '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars)),
      h('p', { class: 'big' }, `${r.stage}단계 · 웨이브 ${r.waves}/${r.total} · 남은 간식 🍪${r.lives}`),
      fr.length ? h('div', { class: 'f-friends' }, ...fr.map(([id, n]) => h('span', {}, `${LOOK[id]?.emoji ?? '❓'} ×${n}`))) : null,
      r.coins ? h('div', { class: 'tip-box' }, h('b', {}, `🦴 +${r.coins}`), h('small', {}, [r.play ? `판 보상 ${r.play}` : '', r.bonus ? `처음 별 보너스 ${r.bonus}` : ''].filter(Boolean).join(' · ')), r.exp ? h('small', {}, `강아지 경험치 +${r.exp} · 똑똑·튼튼 재능이 자랐어요`) : null)
        : h('p', { class: 'note' }, r.rewarded ? '다음엔 별을 받아 봐요!' : '오늘 보상은 다 받았어요. 처음 받는 별 보너스는 언제나 받아요!'),
      r.thanked ? h('p', {}, `📣 ${r.thanked.nickname}에게 고마움 편지를 보냈어요 (🦴+${r.thanked.coins}) · 친밀도가 올랐어요`) : null,
      r.next ? h('p', { class: 'lvup' }, `🔓 ${r.next}단계가 열렸어요!`) : null,
      r.challenge ? h('p', { class: 'lvup' }, '📅 오늘의 도전 성공! 뽑기권 +1') : null,
      h('div', { class: 'row-btns' },
        r.next ? h('button', { class: 'cafe-btn primary', onclick: () => { closePanel(); void start(r.next); } }, `▶ ${r.next}단계`) : null,
        h('button', { class: r.next ? 'cafe-btn' : 'cafe-btn primary', onclick: () => { closePanel(); void start(r.stage); } }, '🔁 다시'),
        h('button', { class: 'cafe-btn', onclick: () => { closePanel(); void openDefense(); } }, '단계 고르기'))));
  } catch (err) { toast((err as Error).message); bus.emit('goto', 'town'); }
}
