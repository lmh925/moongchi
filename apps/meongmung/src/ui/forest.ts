// 🌲 탐험 숲 화면 (HTML): 들어가기(구역·시작 층·도감) · 전투 중 하트/버튼 · 강화 고르기 · 결과
import { sfx, device } from '@platform';
import { bus } from '../bus';
import { api, post } from '../net/api';
import { applyMe } from '../state';
import type { RunInfo, ForestReport } from '../game/ForestScene';
// @ts-ignore — 서버와 함께 쓰는 탐험 숲 규칙
import { FOREST } from '@shared/data.js';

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
const MONS = FOREST.monsters as Record<string, { name: string; emoji: string; desc: string; boss?: boolean }>;
const UPS = FOREST.upgrades as Record<string, { name: string; emoji: string; desc: string }>;

let toast: (m: string) => void = () => {};
let openPanel: (title: string, body: HTMLElement) => void = () => {};
let closePanel: () => void = () => {};
let run: RunInfo | null = null;
let hud: HTMLElement | null = null;

export function installForestUi(opts: { toast: (m: string) => void; openPanel: (t: string, b: HTMLElement) => void; closePanel: () => void }) {
  ({ toast, openPanel, closePanel } = opts);
  bus.on('forest:open', () => { void openForest(); });
  bus.on('forest:hud', (d) => drawHud(d as Hud));
  bus.on('forest:pick', (d) => showPick(d as { choices: string[]; floor: number; checkpoint: boolean; start?: boolean }));
  bus.on('forest:end', (r) => { void finish(r as ForestReport); });
}

// ---------- 들어가기 ----------
async function openForest() {
  let v: any;
  try { v = await api('/forest'); } catch (err) { toast((err as Error).message); return; }
  const st = v.stats;
  const found = Object.keys(v.codex).length;
  const body = h('div', { class: 'forest-entry' },
    !v.unlocked ? h('p', { class: 'note' }, `강아지가 Lv ${v.needLevel}이 되면 탐험 숲에 갈 수 있어요. 지금은 어떤 곳인지 구경만!`) : null,
    h('p', { class: 'forest-lead' }, '장난꾸러기 몬스터를 "멍!" 짖기 · 박치기 · 빙글로 이기면, 펑! 착해져서 친구가 돼요.'),
    h('div', { class: 'forest-stats' },
      h('span', {}, `💗 하트 ${st.hearts}칸`), h('span', {}, `⚡ 기술 ${Math.round((1 - st.cooldown) * 100)}% 빨리`),
      h('span', {}, `🦴 코인 +${Math.round((st.coinBonus - 1) * 100)}%`), h('span', {}, `🎁 보물 ${Math.round(st.treasure * 100)}%`),
      st.regen ? h('span', {}, '🌿 층마다 회복') : null),
    h('small', { class: 'note' }, '재능이 자랄수록 탐험이 쉬워져요: 튼튼=하트 · 똑똑=기술 · 다정=회복 · 멋짐=코인 · 호기심=보물'),
    ...v.zones.map((z: any) => h('div', { class: `forest-zone${z.open ? '' : ' locked'}` },
      h('span', { class: 'em' }, z.open ? z.emoji : '🔒'),
      h('span', { class: 'tx' }, h('b', {}, z.name), h('small', {}, z.cleared ? `보스 이김! 최고 ${z.best}층` : z.open ? (z.best ? `최고 ${z.best}층` : '처음 가 봐요') : '앞 구역 보스를 이기면 열려요')),
      h('span', { class: 'go' }, ...(z.open && v.unlocked ? z.starts.map((f: number) => h('button', { class: 'cafe-btn primary', onclick: () => start(z.id, f) }, f === 1 ? '1층부터' : `${f}층부터`)) : [])))),
    h('div', { class: 'forest-foot' },
      h('span', {}, v.runsLeft ? `오늘 보상 ${v.runsLeft}판 남았어요` : '오늘 보상은 다 받았어요 (연습은 돼요)'),
      h('button', { class: 'cafe-btn', onclick: () => openCodex(v.codex) }, `📖 몬스터 친구 ${found}/${Object.keys(MONS).length}`)));
  openPanel('🌲 탐험 숲', body);
}

function openCodex(codex: Record<string, number>) {
  openPanel('📖 몬스터 친구 도감', h('div', { class: 'forest-codex' }, ...Object.entries(MONS).map(([id, m]) => {
    const n = codex[id] ?? 0;
    return h('div', { class: `codex-card${n ? '' : ' unknown'}${m.boss ? ' boss' : ''}` },
      h('span', { class: 'em' }, n ? m.emoji : '❓'), h('b', {}, n ? m.name : '???'), h('small', {}, n ? `${m.desc} · ${n}번 친구` : m.boss ? '보스' : '아직 못 만났어요'));
  })));
}

async function start(zone: string, from: number) {
  try { run = await post('/forest/start', { zone, from }); } catch (err) { toast((err as Error).message); return; }
  closePanel();
  sfx.open?.();
  buildHud();
  bus.emit('goto', { scene: 'forest', data: { run } });
}

// ---------- 전투 화면 ----------
interface Hud { hearts: number; max: number; coins: number; friends: number; zone: string; emoji: string; floor: number; left: number; cd: { bark: number; dash: number; spin: number }; boss: { name: string; hp: number; max: number } | null }
let els: { hearts: HTMLElement; info: HTMLElement; boss: HTMLElement; btn: Record<string, HTMLElement> } | null = null;

function buildHud() {
  hud?.remove();
  const btn = (k: string, label: string, em: string) => {
    const b = h('button', { class: `fb fb-${k}` }, h('span', { class: 'em' }, em), h('small', {}, label), h('i', { class: 'cdv' }));
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); bus.emit('forest:act', k); });
    return b;
  };
  const b = { bark: btn('bark', '멍!', '📣'), dash: btn('dash', '박치기', '💨'), spin: btn('spin', '빙글', '🌀') };
  els = { hearts: h('div', { class: 'f-hearts' }), info: h('div', { class: 'f-info' }), boss: h('div', { class: 'f-boss' }), btn: b };
  hud = h('div', { class: 'forest-hud' },
    h('div', { class: 'f-top' }, els.hearts, els.info,
      h('button', { class: 'f-quit', onclick: (e: Event) => {
        // 한 번 더 누르면 나가요 (실수로 나가지 않게)
        const b = e.currentTarget as HTMLElement;
        if (b.dataset.sure) { bus.emit('forest:quit'); return; }
        b.dataset.sure = '1'; b.textContent = '정말 나가요?';
        setTimeout(() => { delete b.dataset.sure; b.textContent = '나가기'; }, 2500);
      } }, '나가기'), els.boss),
    h('div', { class: 'f-btns' }, b.dash, b.spin, b.bark),
    h('div', { class: 'f-tip' }, '빈 곳을 꾹 누르고 끌면 움직여요'));
  document.getElementById('ui')!.append(hud);
  setTimeout(() => hud?.querySelector('.f-tip')?.remove(), 5000);
}

function drawHud(d: Hud) {
  if (!els) return;
  const full = Math.floor(d.hearts / 2); const half = d.hearts % 2; const total = d.max / 2;
  els.hearts.replaceChildren(...Array.from({ length: total }, (_, i) => h('span', { class: `ht ${i < full ? 'full' : i === full && half ? 'half' : 'empty'}` })));
  els.info.replaceChildren(h('b', {}, `${d.emoji} ${d.floor}층`), h('span', {}, `👾 ${d.left}`), h('span', {}, `💗 ${d.friends}`), h('span', {}, `🦴 ${d.coins}`));
  els.boss.style.display = d.boss ? '' : 'none';
  if (d.boss) els.boss.replaceChildren(h('b', {}, d.boss.name), h('div', { class: 'bar' }, h('i', { style: `width:${(d.boss.hp / d.boss.max) * 100}%` })));
  for (const k of ['bark', 'dash', 'spin'] as const) {
    const v = Math.max(0, Math.min(1, d.cd[k]));
    const b = els.btn[k];
    b.classList.toggle('cool', v > 0);
    (b.querySelector('.cdv') as HTMLElement).style.background = v > 0 ? `conic-gradient(rgba(40,25,20,.55) ${v * 360}deg, transparent 0)` : 'none';
  }
}

function showPick(d: { choices: string[]; floor: number; checkpoint: boolean; start?: boolean }) {
  const veil = h('div', { class: 'f-pick' },
    h('b', { class: 'f-pick-title' }, d.start ? `🚩 ${d.floor + 1}층부터 출발!` : `${d.floor}층 통과!`),
    d.checkpoint ? h('p', { class: 'f-cp' }, `🚩 체크포인트! 다음엔 ${d.floor + 1}층부터 시작할 수 있어요`) : null,
    h('p', {}, '강화를 하나 골라요 (이번 탐험에만)'),
    h('div', { class: 'f-cards' }, ...d.choices.map((k) => h('button', {
      class: 'f-card puff',
      onclick: () => { sfx.sparkle?.(); device.haptic('good'); veil.remove(); bus.emit('forest:picked', k); },
    }, h('span', { class: 'em' }, UPS[k].emoji), h('b', {}, UPS[k].name), h('small', {}, UPS[k].desc)))));
  hud?.append(veil);
}

// ---------- 결과 ----------
async function finish(rep: ForestReport) {
  const r0 = run; run = null;
  hud?.remove(); hud = null; els = null;
  if (!r0) { bus.emit('goto', 'town'); return; }
  try {
    const res = await post('/forest/finish', { runId: r0.runId, report: rep });
    applyMe(res);
    const r = res.result;
    bus.emit('goto', 'town');
    if (r.boss) sfx.cheer();
    const fr = Object.entries(r.friends as Record<string, number>);
    openPanel(r.boss ? '🏆 보스를 이겼어요!' : rep.reason === 'tired' ? '😴 지쳤어요, 집에서 쉬어요' : '🌲 탐험 끝!', h('div', { class: 'serve-result forest-result' },
      h('p', { class: 'big' }, `${r.floors}층 통과${r.newBest ? ` · 🎉 최고 ${r.newBest}층!` : ''}`),
      fr.length ? h('div', { class: 'f-friends' }, ...fr.map(([id, n]) => h('span', {}, `${MONS[id]?.emoji ?? '❓'} ×${n}`))) : h('p', { class: 'note' }, '이번엔 친구를 못 만났어요.'),
      r.rewarded ? h('div', { class: 'tip-box' }, h('b', {}, `🦴 +${r.coins}`), h('small', {}, r.exp ? `강아지 경험치 +${r.exp} · 튼튼·호기심 재능이 자랐어요${r.treasures ? ` · 보물 ${r.treasures}개` : ''}` : '층을 깨면 경험치와 재능도 자라요'))
        : h('p', { class: 'note' }, '오늘 보상은 다 받았어요. 연습 탐험이었어요!'),
      r.nextZone ? h('p', { class: 'lvup' }, `🔓 새 구역 "${r.nextZone}"이 열렸어요!`) : null,
      h('button', { class: 'cafe-btn primary', onclick: () => { closePanel(); void openForest(); } }, '🌲 다시 탐험')));
  } catch (err) { toast((err as Error).message); bus.emit('goto', 'town'); }
}
