// 🏃 멍뭉런 화면 (HTML): 출발 준비(맵·단계·출발 아이템) · 달리는 중 버튼(점프·슬라이드·그만) · 이어 달리기 · 결과
// 규칙·보상은 서버와 예전 웹 게임과 같아요: /minigame/start · /minigame/revive · /minigame/finish
import { sfx, device, store } from '@platform';
import { bus } from '../bus';
import { post } from '../net/api';
import { applyMe, getMe, artBreed, serverNow } from '../state';
import { enterLandscape, exitLandscape } from './orient';
import { handleEvents } from './events';
import type { RunHud, RunResult, RunStart } from '../game/RunScene';
// @ts-ignore — 서버와 함께 쓰는 규칙
import { RUNNER, RUN_BOOSTERS, RUN_REVIVE, RULES, MINI_STAGES, TREATS, SCHOOL_BOOSTS } from '@shared/data.js';
// @ts-ignore
import { runnerEnergy, runnerLevel, runnerMaps, unlockedStage, stageTargets, kstDate } from '@shared/rules.js';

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

type MapInfo = { name: string; desc: string; level: number; best: number };
const MAPS = RUNNER.maps as Record<string, MapInfo>;
const BOOST = RUN_BOOSTERS as Record<string, { name: string; emoji: string; desc: string; price: number }>;

let toast: (m: string) => void = () => {};
let openPanel: (title: string, body: HTMLElement) => void = () => {};
let closePanel: () => void = () => {};
let hud: HTMLElement | null = null;
let live: { gameId: string; best: number; bestDist: number; stage: number } | null = null;
let picked = new Set<string>();

export function installRunnerUi(opts: { toast: (m: string) => void; openPanel: (t: string, b: HTMLElement) => void; closePanel: () => void }) {
  ({ toast, openPanel, closePanel } = opts);
  bus.on('run:open', () => openReady());
  bus.on('run:hud', (d) => drawHud(d as RunHud));
  bus.on('run:portrait', (p) => hud?.classList.toggle('portrait', !!p));
  bus.on('run:offer', (d) => offerRevive(d as { n: number; reason: string; free: boolean }));
  bus.on('run:end', (r) => { void finish(r as RunResult); });
}

// ---------- 지금 상태 ----------
function info() {
  const me = getMe(); const u = me?.user ?? {}; const r = u.runner ?? {};
  const now = serverNow();
  const plays = u.minigameDate === kstDate(now) ? u.minigamePlays ?? 0 : 0;
  return {
    coins: u.coins ?? 0, runner: r, best: r.best ?? 0, bestDist: r.bestDist ?? 0,
    energy: runnerEnergy(r, now) as { n: number; max: number; nextAt: number | null },
    lv: runnerLevel(r.xp ?? 0) as { level: number; into: number; need: number },
    maps: runnerMaps(r) as string[],
    stars: (u.stageStars?.run ?? []) as number[],
    playsLeft: Math.max(0, RULES.minigame.dailyPlays - plays),
    school: !!me?.dog?.school || !!me?.dog?.atSchool,
    effects: me?.dog?.effects ?? {},
  };
}
const mins = (ms: number) => Math.max(1, Math.ceil(ms / 60000));

// ---------- 출발 준비 ----------
export function openReady() {
  let map = store.get<string>('mm.runMap', 'meadow');
  let stage = store.get<number>('mm.runStage', 1);
  const body = h('div', { class: 'run-ready' });
  const draw = () => {
    const I = info();
    if (!I.maps.includes(map)) map = 'meadow';
    const open = unlockedStage(I.stars) as number;
    stage = Math.min(Math.max(1, stage), open);
    const cost = [...picked].reduce((a, k) => a + (BOOST[k]?.price ?? 0), 0);
    const block = I.school ? '강아지가 학교에 갔어요. 돌아오면 달려요!'
      : I.playsLeft <= 0 ? '오늘은 충분히 놀았어요! 내일 또 달려요.'
      : I.energy.n <= 0 ? `강아지가 쉬는 중이에요. ${mins((I.energy.nextAt ?? 0) - serverNow())}분 뒤에 1판이 차요.`
      : cost > I.coins ? '뼈다귀가 모자라요. 출발 아이템을 빼 볼까요?' : '';
    const nextMap = Object.entries(MAPS).find(([id]) => !I.maps.includes(id));
    body.replaceChildren(
      h('div', { class: 'run-stat' },
        h('span', { class: 'energy' }, ...Array.from({ length: I.energy.max }, (_, i) => h('i', { class: i < I.energy.n ? 'on' : '' })),
          I.energy.n < I.energy.max && I.energy.nextAt ? h('small', {}, ` ${mins(I.energy.nextAt - serverNow())}분 뒤 +1`) : null),
        h('span', {}, `🏆 ${I.best}개 · ${I.bestDist}m`)),
      h('div', { class: 'run-lv' }, h('b', {}, `달리기 Lv ${I.lv.level}`), h('span', { class: 'bar' }, h('i', { style: `width:${Math.round((I.lv.into / I.lv.need) * 100)}%` })),
        nextMap ? h('small', {}, `다음 맵 ${nextMap[1].name}: Lv ${nextMap[1].level} 또는 간식 ${nextMap[1].best}개`) : null),
      h('div', { class: 'run-maps' }, ...Object.entries(MAPS).map(([id, m]) => {
        const ok = I.maps.includes(id);
        return h('button', { class: `run-map ${map === id ? 'on' : ''} ${ok ? '' : 'lock'}`, onclick: () => { if (!ok) { toast(`🔒 달리기 Lv ${m.level} 또는 간식 ${m.best}개를 모으면 열려요`); return; } sfx.tap(); map = id; store.set('mm.runMap', id); draw(); } },
          h('img', { src: `assets/run/${id}_far.webp`, alt: '' }), h('b', {}, ok ? m.name : `🔒 ${m.name}`));
      })),
      h('div', { class: 'run-stages' }, ...Array.from({ length: MINI_STAGES.count }, (_, i) => {
        const n = i + 1; const st = I.stars[i] ?? 0; const ok = n <= open;
        return h('button', { class: `run-stage ${stage === n ? 'on' : ''}`, disabled: !ok, onclick: () => { sfx.tap(); stage = n; store.set('mm.runStage', n); draw(); } },
          h('b', {}, ok ? String(n) : '🔒'), h('small', {}, ok ? '★'.repeat(st) + '☆'.repeat(3 - st) : ''));
      })),
      h('p', { class: 'note' }, `${stage}단계 별: 간식 ${(stageTargets('run', stage) as number[]).join(' · ')}개`),
      h('div', { class: 'run-boosts' }, ...Object.entries(BOOST).map(([k, b]) => h('button', {
        class: `run-boost ${picked.has(k) ? 'on' : ''}`, onclick: () => { sfx.tap(); if (picked.has(k)) picked.delete(k); else picked.add(k); draw(); },
      }, h('img', { src: `assets/run/item_${k}.webp`, alt: '' }), h('b', {}, b.name), h('small', {}, b.desc), h('span', { class: 'price' }, `🦴${b.price}`)))),
      ...(block ? [h('p', { class: 'run-block' }, block)] : []),
      h('button', { class: 'cafe-btn primary run-go', disabled: !!block, onclick: () => void go(map, stage) }, cost ? `🏃 출발! (🦴${cost})` : '🏃 출발!'),
      h('p', { class: 'note' }, `오늘 놀이 ${I.playsLeft}판 남음 · 500m마다 보물 상자 · 2000m 결승선`));
  };
  draw();
  openPanel('🏃 멍뭉런', body);
}

async function go(map: string, stage: number) {
  enterLandscape(); // 버튼을 누른 그 순간에 (브라우저 규칙)
  sfx.tap();
  const I = info();
  try {
    const start = await post('/minigame/start', { type: 'run', stage, boosters: [...picked] });
    const me = getMe();
    if (me?.user) {
      if (start.coinsLeft != null) me.user.coins = start.coinsLeft;
      if (start.runEnergy) me.user.runner = { ...(me.user.runner ?? {}), energy: { date: kstDate(serverNow()), n: start.runEnergy.n, at: start.runEnergy.at } };
      me.user.minigameDate = kstDate(serverNow()); me.user.minigamePlays = RULES.minigame.dailyPlays - start.playsLeft;
      bus.emit('me:changed');
    }
    picked = new Set();
    live = { gameId: start.gameId, best: I.best, bestDist: I.bestDist, stage: start.stage };
    closePanel();
    showHud(map);
    document.body.classList.add('in-run');
    const boosters: string[] = start.boosters ?? [];
    bus.emit('goto', { scene: 'run', data: {
      gameId: start.gameId, breed: artBreed(), map, speed: start.speed ?? 1, boosters, effects: I.effects, best: I.best,
      revive: { max: RUN_REVIVE.max, canFree: boosters.includes('revive') || !!I.effects.runnerFreeRevive },
    } satisfies RunStart });
  } catch (err) { exitLandscape(); sfx.error(); toast((err as Error).message); }
}

// ---------- 달리는 중 ----------
let els: { hp: HTMLElement; fever: HTMLElement; score: HTMLElement; dist: HTMLElement; dog: HTMLElement; chips: HTMLElement } | null = null;
function showHud(map: string) {
  hud?.remove();
  const hold = (b: HTMLElement, on: () => void, off?: () => void) => {
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); b.setPointerCapture((e as PointerEvent).pointerId); b.classList.add('down'); on(); });
    const up = () => { b.classList.remove('down'); off?.(); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  };
  const slide = h('button', { class: 'run-btn slide', 'aria-label': '슬라이드' }, h('img', { src: 'assets/run/item_btn_slide.webp', alt: '' }));
  const jump = h('button', { class: 'run-btn jump', 'aria-label': '점프' }, h('img', { src: 'assets/run/item_btn_jump.webp', alt: '' }));
  hold(slide, () => bus.emit('run:slide', true), () => bus.emit('run:slide', false));
  hold(jump, () => bus.emit('run:jump'));
  const quit = h('button', { class: 'f-quit', onclick: (e: Event) => {
    const b = e.currentTarget as HTMLElement;
    if (b.dataset.sure) { bus.emit('run:quit'); return; }
    b.dataset.sure = '1'; b.textContent = '정말 그만?';
    setTimeout(() => { delete b.dataset.sure; b.textContent = '그만'; }, 2500);
  } }, '그만');
  els = {
    hp: h('i'), fever: h('i'), score: h('b', { class: 'run-score' }, '0'), dist: h('i'), dog: h('img', { src: `assets/dogs/${artBreed()}/pose_front.webp`, alt: '' }), chips: h('span', { class: 'run-chips' }),
  };
  hud = h('div', { class: 'forest-hud run-hud' },
    h('div', { class: 'run-top' },
      h('div', { class: 'run-bars' },
        h('span', { class: 'run-hp' }, h('em', {}, '💗'), h('span', { class: 'bar' }, els.hp)),
        h('span', { class: 'run-fever' }, h('em', {}, '🔥'), h('span', { class: 'bar' }, els.fever))),
      h('span', { class: 'run-count' }, h('img', { class: 'coin', alt: '' }), els.score),
      els.chips, quit),
    h('div', { class: 'run-track' }, h('span', { class: 'line' }, els.dist), els.dog, h('img', { class: 'flag', src: 'assets/run/finish_flag.webp', alt: '' })),
    slide, jump,
    h('div', { class: 'run-rotate' }, h('div', { class: 'phone' }, '📱'), h('b', {}, '폰을 옆으로 돌려 주세요!'), h('small', {}, '멍뭉런은 가로로 달려요')),
    h('div', { class: 'run-revive', hidden: true }));
  (hud.querySelector('.run-count .coin') as HTMLImageElement).src = `assets/run/${map}_coin.webp`;
  document.getElementById('ui')!.append(hud);
}

function drawHud(d: RunHud) {
  if (!els) return;
  const p = Math.max(0, d.hp / d.maxHp);
  els.hp.style.width = `${p * 100}%`;
  els.hp.className = p > 0.5 ? '' : p > 0.25 ? 'mid' : 'low';
  els.fever.style.width = `${d.fever}%`;
  els.fever.classList.toggle('on', d.feverOn);
  els.score.textContent = String(d.score);
  const k = Math.min(1, d.meters / RUNNER.finishM);
  els.dist.style.width = `${k * 100}%`;
  els.dog.style.left = `${k * 100}%`;
  const chips = [d.shield > 0 ? '🛡️' : '', d.magnet ? '🧲' : '', d.dash ? '🚀' : ''].filter(Boolean).join(' ');
  if (els.chips.textContent !== chips) els.chips.textContent = chips;
}

// 🪽 이어 달리기: 넘어지면 6초 동안 물어봐요
function offerRevive(d: { n: number; reason: string; free: boolean }) {
  const box = hud?.querySelector('.run-revive') as HTMLElement | null;
  if (!box || !live) return;
  const price = d.free ? 0 : RUN_REVIVE.prices[d.n];
  let left = 6;
  const count = h('b', { class: 'rv-count' }, String(left));
  const msg = h('small', {}, price ? `뼈다귀 ${price}개로 이어서 달려요 (가진 뼈다귀 ${getMe()?.user?.coins ?? 0})` : '🪽 천사 날개로 공짜!');
  const close = () => { clearInterval(timer); box.hidden = true; };
  const no = () => { close(); bus.emit('run:no-revive'); };
  const timer = window.setInterval(() => { left -= 1; count.textContent = String(left); if (left <= 0) no(); }, 1000);
  const yesB = h('button', { class: 'cafe-btn primary', onclick: async () => {
    clearInterval(timer); (yesB as HTMLButtonElement).disabled = true;
    try {
      const r = await post('/minigame/revive', { gameId: live!.gameId });
      const me = getMe(); if (me?.user && r.coinsLeft != null) me.user.coins = r.coinsLeft;
      close(); bus.emit('run:revive');
    } catch (err) { msg.textContent = (err as Error).message; sfx.error(); (yesB as HTMLButtonElement).disabled = false; }
  } }, price ? `🪽 이어 달리기 (🦴${price})` : '🪽 이어 달리기 (공짜)');
  box.replaceChildren(h('div', { class: 'panel' }, h('p', { class: 'rv-why' }, d.reason), h('p', { class: 'rv-q' }, '이어서 달릴까요?'), count, msg,
    h('div', { class: 'row' }, h('button', { class: 'cafe-btn', onclick: no }, '그만할래요'), yesB)));
  box.hidden = false;
}

// ---------- 결과 ----------
const chestLabel = (c: any) => (c.kind === 'coins' ? `🦴 ${c.coins}` : c.kind === 'treat' ? `🍪 ${(TREATS as Record<string, { name: string }>)[c.treat]?.name ?? '간식'}` : c.kind === 'boost' ? `🚌 ${(SCHOOL_BOOSTS as Record<string, { name: string }>)[c.boost]?.name ?? '버스표'}` : `💗 ${c.hearts}`);

async function finish(run: RunResult) {
  const L = live; live = null;
  hud?.remove(); hud = null; els = null;
  document.body.classList.remove('in-run');
  exitLandscape();
  bus.emit('goto', 'room');
  if (!L) return;
  try {
    const res = await post('/minigame/finish', { gameId: L.gameId, score: run.score, dist: run.dist });
    applyMe(res);
    bus.emit('me:changed');
    const r = res.result;
    const best = Math.max(L.best, run.score);
    const newBest = run.score > L.best && L.best > 0;
    sfx.cheer(); if (run.finished || newBest) device.haptic('big');
    const runEv = (r.events ?? []).filter((e: any) => e.type === 'runLevel' || e.type === 'runMap');
    openPanel(run.finished ? '🏁 완주했어요!' : newBest ? '🎉 새 최고 기록!' : '🏃 멍뭉런 결과', h('div', { class: 'serve-result run-result' },
      h('div', { class: 'stars' }, '★'.repeat(r.stars ?? 0) + '☆'.repeat(3 - (r.stars ?? 0))),
      h('div', { class: 'run-stats' },
        h('div', {}, h('b', {}, `${run.score}`), h('small', {}, '간식')),
        h('div', {}, h('b', {}, `${r.dist ?? run.dist}m`), h('small', {}, '거리')),
        h('div', {}, h('b', {}, `+${r.coins}`), h('small', {}, '뼈다귀')),
        h('div', {}, h('b', {}, `+${r.exp ?? 0}`), h('small', {}, '경험치'))),
      h('p', { class: 'note' }, `${r.stage}단계 · 최고 기록 ${best}개 · ${Math.max(L.bestDist, r.dist ?? 0)}m`),
      r.newStars ? h('p', { class: 'lvup' }, `⭐ 새 별 ${r.newStars}개! 🦴+${r.starReward?.coins ?? 0}${r.starReward?.tickets ? ` · 뽑기권 +${r.starReward.tickets}` : ''}`) : null,
      r.unlocked ? h('p', { class: 'lvup' }, `🔓 ${r.unlocked}단계가 열렸어요!`) : null,
      r.challenge ? h('p', { class: 'lvup' }, '📅 오늘의 도전 성공! 뽑기권 +1') : null,
      ...runEv.map((e: any) => h('p', { class: 'lvup' }, e.type === 'runLevel' ? `🏃 달리기 Lv ${e.level}!` : `🗺️ 새 맵 "${e.name}"이 열렸어요!`)),
      r.chests?.length ? h('div', { class: 'run-chests' }, h('b', {}, `🎁 보물 상자 ${r.chests.length}개!`),
        h('div', { class: 'row' }, ...r.chests.map((c: any, i: number) => h('span', { class: 'chest', style: `animation-delay:${i * 0.25}s` }, h('i', {}, '🎁'), h('small', {}, chestLabel(c))))))
        : h('p', { class: 'note' }, '500m를 달리면 보물 상자를 받아요!'),
      h('div', { class: 'row-btns' },
        h('button', { class: 'cafe-btn primary', onclick: () => { closePanel(); openReady(); } }, '🔁 또 달리기'),
        h('button', { class: 'cafe-btn', onclick: () => closePanel() }, '좋아요'))));
    await handleEvents(res.events);
  } catch (err) { toast((err as Error).message); }
}
