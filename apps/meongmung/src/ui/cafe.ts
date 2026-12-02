// ☕ 카페 화면의 버튼과 바리스타 놀이 (HTML): 열기 · 정산 · 업그레이드 · 직접 영업
import { sfx, device } from '@platform';
import { bus } from '../bus';
import { api, post } from '../net/api';
import { applyMe } from '../state';
import { runShift } from './barista';
// @ts-ignore — 서버와 함께 쓰는 메뉴·가게 규칙
import { SHOPS } from '@shared/data.js';

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, unknown> = {}, ...kids: (Node | string | null | false)[]) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'class') n.className = String(v);
    else n.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of kids) if (c != null && c !== false) n.append(c instanceof Node ? c : document.createTextNode(c));
  return n;
};
const UP = SHOPS.cafe.upgrades as Record<string, { name: string; emoji: string; max: number; cost: number[]; desc: string }>;

let panel: HTMLElement | null = null;
let view: any = null;
let toast: (m: string) => void = () => {};
let openPanel: (title: string, body: HTMLElement) => void = () => {};
let closePanel: () => void = () => {};

export function installCafeUi(opts: { toast: (m: string) => void; openPanel: (t: string, b: HTMLElement) => void; closePanel: () => void }) {
  ({ toast, openPanel, closePanel } = opts);
  bus.on('cafe:enter', () => { void refresh(); });
}

async function refresh() {
  try { view = await api('/shops'); } catch (err) { toast((err as Error).message); return; }
  bus.emit('cafe:view', view.cafe);
  render();
}

function render() {
  panel?.remove();
  if (!document.body.classList.contains('in-cafe')) return;
  const c = view.cafe;
  const job = view.jobs.barista;
  panel = h('div', { class: 'cafe-panel puff' },
    !c.open
      ? h('div', { class: 'cafe-row' },
        h('p', {}, c.unlocked ? '내 카페를 열어 볼까요? 손님이 오면 매출이 쌓여요!' : `강아지가 Lv ${c.needLevel}이 되면 카페를 열 수 있어요.`),
        h('button', { class: 'cafe-btn primary', disabled: !c.unlocked, onclick: async () => { try { const v = await post('/shops/cafe/open'); view = v; sfx.cheer(); toast('☕ 카페 문을 열었어요!'); bus.emit('cafe:view', view.cafe); render(); } catch (err) { toast((err as Error).message); } } }, '☕ 카페 열기'))
      : h('div', {},
        h('div', { class: 'cafe-info' },
          h('span', {}, `👥 손님 ${c.guests}명${c.full ? ' (가득!)' : ''}`),
          h('span', {}, `🦴 매출 ${c.bank}`),
          h('span', {}, `${job.level >= 2 ? '🎽' : '☕'} 바리스타 Lv ${job.level}`)),
        h('div', { class: 'cafe-row' },
          h('button', { class: 'cafe-btn primary', disabled: c.bank <= 0, onclick: collect }, `🦴 정산${c.bank ? ` +${c.bank}` : ''}`),
          h('button', { class: 'cafe-btn', onclick: startServe }, `☕ 직접 영업${view.serveLeft ? ` (${view.serveLeft})` : ''}`),
          h('button', { class: 'cafe-btn', onclick: openUpgrades }, '🛠️ 키우기')),
        h('p', { class: 'cafe-hint' }, `시간마다 손님 ${c.perHour}명 · 꺼 둬도 8시간까지 쌓여요`)));
  document.getElementById('ui')!.append(panel);
}

export function leaveCafe() { panel?.remove(); panel = null; }

async function collect() {
  try {
    const res = await post('/shops/cafe/collect');
    applyMe(res);
    view = res.result.view;
    sfx.coin(); device.haptic('good');
    toast(`🦴 손님 ${res.result.guests}명 · 코인 +${res.result.coins} 정산했어요!`);
    bus.emit('cafe:view', view.cafe);
    render();
  } catch (err) { toast((err as Error).message); }
}

function openUpgrades() {
  const c = view.cafe;
  const body = h('div', {}, ...Object.entries(UP).map(([k, u]) => {
    const lv = c.up[k]; const max = lv >= u.max;
    return h('button', {
      class: 'card puff', disabled: max,
      onclick: async () => {
        try {
          const res = await post('/shops/cafe/upgrade', { key: k });
          applyMe(res); view = res.result.view;
          sfx.cheer(); toast(`${u.emoji} ${u.name} ${res.result.level}단계!`);
          bus.emit('cafe:view', view.cafe); render(); closePanel(); openUpgrades();
        } catch (err) { toast((err as Error).message); }
      },
    }, h('span', { class: 'em' }, u.emoji), h('span', { class: 'tx' }, h('b', {}, `${u.name} ${lv}/${u.max}단계`), h('small', {}, u.desc)), h('span', { class: 'tag' }, max ? '최고!' : `🦴 ${u.cost[lv]}`));
  }), h('p', { class: 'note' }, '테이블이 늘면 손님도 늘지만, 직접 영업 메뉴도 많아져서 조금 어려워져요.'));
  openPanel('🛠️ 카페 키우기', body);
}

// ---------- ☕ 바리스타 직접 영업: 주문 읽기 → 레시피대로 손으로 만들기 (ui/barista.ts) ----------
let serving = false;
async function startServe() {
  if (serving) return;
  let st: { serveId: string; customers: number; level: number; maxTier: number; menu: string[] };
  try { st = await post('/shops/cafe/serve/start'); } catch (err) { toast((err as Error).message); return; }
  serving = true;
  panel?.remove();
  let shift;
  try { shift = await runShift({ customers: st.customers, level: st.level, maxTier: st.maxTier, menu: st.menu }); } finally { serving = false; }
  try {
    const res = await post('/shops/cafe/serve/finish', { serveId: st.serveId, results: shift.results });
    applyMe(res);
    const r = res.result;
    view = r.view;
    if (r.stars) sfx.cheer();
    const faces = shift.results.map((x) => (x.score >= 90 ? '😍' : x.score >= 70 ? '😊' : x.score >= 40 ? '😐' : x.score > 0 ? '😢' : '😡')).join(' ');
    openPanel('☕ 영업 끝!', h('div', { class: 'serve-result' },
      h('div', { class: 'stars' }, '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars)),
      h('p', { class: 'faces' }, faces),
      h('p', {}, `평균 만족도 ${r.avg} · 최고 콤보 ${r.bestCombo}${shift.angry ? ` · 화난 손님 ${shift.angry}` : ''}`),
      r.rewarded
        ? h('div', { class: 'tip-box' },
          h('b', {}, `팁 🦴 +${r.tips}`),
          h('small', {}, `바리스타 Lv ${r.job.level - (r.levelUp ? 1 : 0)} 보너스 ×${r.levelMul.toFixed(2)} · 경험치 +${r.xp}`),
          h('small', {}, '어려운 주문 ⭐ · Perfect 콤보일수록 팁이 커져요'))
        : h('p', { class: 'note' }, '오늘 팁은 다 받았어요. 연습은 언제든 좋아요!'),
      r.levelUp ? h('p', { class: 'lvup' }, `🎉 바리스타 Lv ${r.levelUp.level}! ${r.levelUp.perk ? `새 도구: ${r.levelUp.perk}` : ''} — 이제 더 어렵고, 팁도 더 커요!`) : null,
      h('button', { class: 'cafe-btn primary', onclick: () => { closePanel(); void startServe(); } }, '☕ 한 판 더')));
    bus.emit('cafe:view', view.cafe);
    render();
  } catch (err) { toast((err as Error).message); render(); }
}
