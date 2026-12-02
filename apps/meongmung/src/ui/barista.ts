// ☕ 바리스타 직접 영업 ('좋은 피자, 위대한 피자'처럼): 손님 주문을 읽고, 레시피대로 손으로 만들어요.
// - 단계마다 손 기술: 붓기(꾹 눌렀다 선에서 떼기) · 굽기(노릇할 때 꺼내기) · 타이밍(바늘이 가운데일 때) · 펌프(정확한 횟수) · 토핑(주문대로 올리기)
// - 주문 난이도: 1 쉬움(선·구역이 보여요) · 2 보통(조건이 붙어요) · 3 특별(선이 안 보이고, 수수께끼 같은 주문)
// - 바리스타 레벨이 오를수록 구역이 좁아지고, 바늘·불이 빨라지고, 손님이 덜 기다려 줘요 (대신 팁이 커져요)
// 결과: 손님마다 만족도(0~100)와 주문 난이도 → 서버가 팁을 계산해요.
import { sfx, device } from '@platform';
import { bus } from '../bus';
// @ts-ignore — 서버와 함께 쓰는 메뉴·손님
import { CAFE_MENU, CAFE_GUESTS } from '@shared/data.js';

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
const MENU = CAFE_MENU as Record<string, { name: string; emoji: string }>;
const GUESTS = Object.values(CAFE_GUESTS as Record<string, { name: string; emoji: string; rare?: boolean }>).filter((g) => !g.rare);

// ---------- 난이도 (바리스타 레벨 1~8) ----------
export function difficulty(lv: number) {
  const l = Math.max(1, Math.min(8, lv)) - 1;
  return {
    pourTol: 0.06 - 0.005 * l, // 붓기: 선에서 이만큼 안이면 Perfect
    pourSpeed: 0.32 + 0.03 * l, // 1초에 컵의 몇 %가 차는지 (누를수록 빨라져요)
    heatSec: 6 - 0.3 * l, // 굽기: 다 탈 때까지 걸리는 시간
    heatZone: 0.2 - 0.012 * l, // 노릇한 구역 폭
    needleSec: 1.7 - 0.11 * l, // 바늘이 한 번 왕복하는 시간
    needleZone: 0.14 - 0.011 * l, // 가운데 구역 (반쪽 폭, -1~1 기준)
    patience: 50 - 2 * l, // 손님이 기다려 주는 시간(초, 쉬운 주문 기준)
  };
}
type Diff = ReturnType<typeof difficulty>;

// ---------- 레시피 단계 ----------
interface Placed { L: string[]; R: string[] }
type Step =
  | { kind: 'pour'; label: string; color: string; target: number; hidden: boolean; cup: string }
  | { kind: 'heat'; label: string; food: string; zone: [number, number]; hidden: boolean; verb: string }
  | { kind: 'needle'; label: string; taps: number; icon: string; verb: string }
  | { kind: 'count'; label: string; icon: string; n: number; verb: string }
  | { kind: 'topping'; label: string; base: string; palette: string[]; check: (p: Placed) => number };

export interface Order { menu: string; tier: number; text: string; steps: Step[]; guest: { name: string; emoji: string; age: number } }

const TOP: Record<string, { name: string; fruit?: boolean; red?: boolean }> = {
  '🍓': { name: '딸기', fruit: true, red: true },
  '🍒': { name: '체리', fruit: true, red: true },
  '🫐': { name: '블루베리', fruit: true },
  '🍌': { name: '바나나', fruit: true },
  '🍫': { name: '초코' },
  '🥜': { name: '땅콩' },
  '🥕': { name: '당근' },
  '🦴': { name: '뼈다귀 쿠키' },
  '🧈': { name: '버터' },
};
const josa = (w: string, a: string, b: string) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c <= 11171 && c % 28 ? a : b; };
const pick = <T>(a: T[], r: () => number) => a[Math.floor(r() * a.length)];
const shuffle = <T>(a: T[], r: () => number) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const all = (p: Placed) => [...p.L, ...p.R];
const cnt = (arr: string[], t: string) => arr.filter((x) => x === t).length;
const clamp = (x: number) => Math.max(0, Math.min(100, Math.round(x)));

// 토핑 주문: 난이도마다 다른 조건 → [주문 문구, 채점]
function toppingRule(palette: string[], tier: number, r: () => number): [string, (p: Placed) => number] {
  const [a, b, c] = shuffle(palette, r);
  const A = TOP[a].name; const B = TOP[b].name;
  if (tier <= 1) {
    const n = 2 + Math.floor(r() * 2);
    return [`${A} ${n}개`, (p) => { const x = all(p); return clamp(100 - 35 * Math.abs(cnt(x, a) - n) - 25 * (x.length - cnt(x, a))); }];
  }
  if (tier === 2) {
    if (r() < 0.5) {
      return [`${A} 많이(4개 이상), ${B}${josa(B, '은', '는')} 빼고`, (p) => { const x = all(p); return clamp(Math.min(4, cnt(x, a)) * 25 - (cnt(x, b) ? 60 : 0)); }];
    }
    const C = TOP[c].name;
    return [`${A} 2개, ${C} 2개`, (p) => { const x = all(p); return clamp(100 - 25 * Math.abs(cnt(x, a) - 2) - 25 * Math.abs(cnt(x, c) - 2) - 20 * (x.length - cnt(x, a) - cnt(x, c))); }];
  }
  // 특별 주문: 수수께끼처럼
  const kind = pick(['half', 'fruit', 'allbut', 'red'].filter((k) => k !== 'red' || palette.filter((t) => TOP[t].red).length >= 2).filter((k) => k !== 'fruit' || palette.filter((t) => TOP[t].fruit).length >= 2), r);
  if (kind === 'half') {
    const half = (arr: string[], t: string) => (arr.length >= 2 && arr.every((x) => x === t) ? 50 : arr.includes(t) ? 20 : 0);
    return [`반은 ${A}, 반은 ${B}!`, (p) => clamp(Math.max(half(p.L, a) + half(p.R, b), half(p.L, b) + half(p.R, a)))];
  }
  if (kind === 'fruit') {
    return ['과일만 잔뜩(5개 이상)', (p) => { const x = all(p); const fr = x.filter((t) => TOP[t].fruit).length; return clamp(Math.min(5, fr) * 20 - (x.length - fr) * 40); }];
  }
  if (kind === 'red') {
    return ['빨간 것만 4개', (p) => { const x = all(p); const red = x.filter((t) => TOP[t].red).length; return clamp(100 - 30 * Math.abs(red - 4) - 40 * (x.length - red)); }];
  }
  const rest = palette.filter((t) => t !== b);
  return [`${B}만 빼고 다 하나씩`, (p) => { const x = all(p); const ok = rest.filter((t) => cnt(x, t) === 1).length; return clamp((ok / rest.length) * 100 - (cnt(x, b) ? 50 : 0) - 15 * rest.filter((t) => cnt(x, t) > 1).length); }];
}

// 붓기: 쉬움은 선이 보이고, 특별 주문은 선 없이 눈대중으로
function pourMod(tier: number, r: () => number, what: string): { text: string; target: number; hidden: boolean } {
  if (tier <= 1) return { text: '', target: 0.8, hidden: false };
  if (tier === 2) return pick([{ text: `${what} 반 컵`, target: 0.5, hidden: false }, { text: `${what} 가득`, target: 0.9, hidden: false }], r);
  return pick([
    { text: `${what} 딱 반만 (선 없이!)`, target: 0.5, hidden: true },
    { text: `${what} 3분의 2 (선 없이!)`, target: 0.67, hidden: true },
    { text: `${what} 넘치기 직전까지 (선 없이!)`, target: 0.94, hidden: true },
  ], r);
}
// 굽기: 보통은 바삭하게/촉촉하게, 특별은 구역이 안 보이고 색으로만
function heatMod(tier: number, r: () => number, d: Diff, crisp: string, soft: string): { text: string; zone: [number, number]; hidden: boolean } {
  const w = d.heatZone;
  const mid: [number, number] = [0.55 - w / 2, 0.55 + w / 2];
  if (tier <= 1) return { text: '', zone: mid, hidden: false };
  const m = pick([{ text: crisp, c: 0.72 }, { text: soft, c: 0.4 }, { text: '', c: 0.55 }], r);
  return { text: m.text, zone: [m.c - w / 2, m.c + w / 2], hidden: tier >= 3 };
}

// 메뉴마다 레시피 (주문 난이도·레벨에 따라 단계와 조건이 달라져요)
export function makeOrder(menu: string, tier: number, lv: number, r: () => number = Math.random): Order {
  const d = difficulty(lv);
  const guest = { ...pick(GUESTS, r), age: 2 + Math.floor(r() * 4) };
  const name = MENU[menu]?.name ?? menu;
  const parts: string[] = [];
  const steps: Step[] = [];
  const add = (t: string) => { if (t) parts.push(t); };
  const countStep = (icon: string, what: string, verb: string) => {
    if (tier <= 1) return;
    if (tier === 2) { const n = 1 + Math.floor(r() * 3); add(`${what} ${n}번`); steps.push({ kind: 'count', label: `${what} ${n}번`, icon, n, verb }); return; }
    const m = pick([
      { text: `${what}${josa(what, '은', '는')} 제 나이만큼 (${guest.age}살)`, n: guest.age },
      { text: `${what}${josa(what, '은', '는')} 빼 주세요`, n: 0 },
      { text: `${what}${josa(what, '은', '는')} 손가락 브이 ✌️ 만큼`, n: 2 },
    ], r);
    add(m.text); steps.push({ kind: 'count', label: m.text, icon, n: m.n, verb });
  };
  const art = () => { if (lv >= 3 && tier >= 2 && r() < 0.6) { add('하트 그림 💗'); steps.push({ kind: 'needle', label: '라떼 아트: 바늘이 가운데일 때 두 번!', taps: 2, icon: '💗', verb: '그리기' }); } };

  switch (menu) {
    case 'milk': {
      const p = pourMod(tier, r, '우유'); add(p.text);
      steps.push({ kind: 'pour', label: '우유 붓기', color: '#fffdf6', target: p.target, hidden: p.hidden, cup: '🥛' });
      const hm = heatMod(tier, r, d, '뜨끈하게', '미지근하게'); add(hm.text);
      steps.push({ kind: 'heat', label: '데우기', food: '🥛', zone: hm.zone, hidden: hm.hidden, verb: '불 끄기' });
      countStep('🍯', '꿀', '꿀 넣기'); art();
      break;
    }
    case 'tea': {
      const p = pourMod(tier, r, '물'); add(p.text);
      steps.push({ kind: 'pour', label: '뜨거운 물 붓기', color: '#cfe8c4', target: p.target, hidden: p.hidden, cup: '🍵' });
      const hm = heatMod(tier, r, d, '진하게', '연하게'); add(hm.text);
      steps.push({ kind: 'heat', label: '찻잎 우리기', food: '🍵', zone: hm.zone, hidden: hm.hidden, verb: '찻잎 빼기' });
      countStep('🧊', '얼음', '얼음 넣기');
      break;
    }
    case 'cookie': case 'carrot': {
      const food = menu === 'cookie' ? '🍪' : '🧁';
      const hm = heatMod(tier, r, d, '바삭하게', '촉촉하게'); add(hm.text);
      steps.push({ kind: 'heat', label: '오븐에 굽기', food, zone: hm.zone, hidden: hm.hidden, verb: '꺼내기' });
      const pal = menu === 'cookie' ? ['🍫', '🍓', '🥜', '🦴'] : ['🥕', '🥜', '🫐', '🍫'];
      const [t, check] = toppingRule(pal, tier, r); add(`토핑: ${t}`);
      steps.push({ kind: 'topping', label: `토핑: ${t}`, base: food, palette: pal, check });
      break;
    }
    case 'cake': {
      const p = pourMod(tier, r, '생크림'); add(p.text);
      steps.push({ kind: 'pour', label: '생크림 짜기', color: '#fff9fb', target: p.target, hidden: p.hidden, cup: '🎂' });
      const pal = ['🍓', '🫐', '🍌', '🍫', '🍒'];
      const [t, check] = toppingRule(pal, tier, r); add(`토핑: ${t}`);
      steps.push({ kind: 'topping', label: `토핑: ${t}`, base: '🍰', palette: pal, check });
      break;
    }
    case 'pudding': {
      const p = pourMod(tier, r, '캐러멜'); add(p.text);
      steps.push({ kind: 'pour', label: '캐러멜 붓기', color: '#d99a4e', target: p.target, hidden: p.hidden, cup: '🍮' });
      const hm = heatMod(tier, r, d, '탱글하게', '말랑하게'); add(hm.text);
      steps.push({ kind: 'heat', label: '찌기', food: '🍮', zone: hm.zone, hidden: hm.hidden, verb: '꺼내기' });
      if (tier >= 2) { const pal = ['🍒', '🍓', '🫐']; const [t, check] = toppingRule(pal, Math.min(tier, 2), r); add(`토핑: ${t}`); steps.push({ kind: 'topping', label: `토핑: ${t}`, base: '🍮', palette: pal, check }); }
      break;
    }
    case 'pancake': {
      steps.push({ kind: 'pour', label: '반죽 붓기', color: '#f6dca0', target: tier >= 3 ? 0.6 : 0.6, hidden: tier >= 3, cup: '🥣' });
      if (tier >= 3) add('반죽은 선 없이 적당히');
      const hm = heatMod(tier, r, d, '바삭하게', '폭신하게'); add(hm.text);
      steps.push({ kind: 'heat', label: '굽기', food: '🥞', zone: hm.zone, hidden: hm.hidden, verb: '불 끄기' });
      steps.push({ kind: 'needle', label: '뒤집기: 바늘이 가운데일 때!', taps: 1, icon: '🥞', verb: '뒤집기' });
      countStep('🍯', '시럽', '시럽 뿌리기');
      const pal = ['🍓', '🍌', '🫐', '🧈'];
      const [t, check] = toppingRule(pal, tier, r); add(`토핑: ${t}`);
      steps.push({ kind: 'topping', label: `토핑: ${t}`, base: '🥞', palette: pal, check });
      break;
    }
    case 'fish': default: {
      const hm = heatMod(tier, r, d, '바삭하게', '부드럽게'); add(hm.text);
      steps.push({ kind: 'heat', label: '앞면 굽기', food: '🐟', zone: hm.zone, hidden: hm.hidden, verb: '그만 굽기' });
      steps.push({ kind: 'needle', label: '뒤집기: 바늘이 가운데일 때!', taps: 1, icon: '🐟', verb: '뒤집기' });
      steps.push({ kind: 'heat', label: '뒷면 굽기', food: '🐟', zone: hm.zone, hidden: hm.hidden, verb: '그만 굽기' });
      countStep('🍋', '레몬즙', '레몬 짜기');
      break;
    }
  }
  const text = parts.length ? `${name} 주세요! ${parts.join(' · ')}` : `${name} 하나 주세요!`;
  return { menu, tier, text, steps, guest };
}

// ---------- 손 기술 (단계 하나) ----------
interface Ctx { stage: HTMLElement; d: Diff; cleanups: (() => void)[]; hint: (t: string) => void }
const raf = (ctx: Ctx, f: (dt: number) => boolean | void) => {
  let last = performance.now(); let id = 0; let on = true;
  const loop = (t: number) => { if (!on) return; const dt = Math.min(0.05, (t - last) / 1000); last = t; if (f(dt) === false) return; id = requestAnimationFrame(loop); };
  id = requestAnimationFrame(loop);
  ctx.cleanups.push(() => { on = false; cancelAnimationFrame(id); });
};

function pour(s: Extract<Step, { kind: 'pour' }>, ctx: Ctx): Promise<number> {
  return new Promise((done) => {
    let v = 0; let held = false; let t = 0; let over = false; let finished = false;
    const fill = h('div', { class: 'bg-fill', style: `background:${s.color}` });
    const line = h('div', { class: `bg-line${s.hidden ? ' hidden' : ''}`, style: `bottom:${s.target * 100}%` });
    const ticks = h('div', { class: 'bg-ticks' }, ...[0.25, 0.5, 0.75].map((y) => h('i', { style: `bottom:${y * 100}%` })));
    const cup = h('div', { class: 'bg-cup' }, fill, s.hidden ? ticks : null, line, h('span', { class: 'bg-cup-em' }, s.cup));
    const btn = h('button', { class: 'bg-act big' }, '꾹 누르기');
    ctx.stage.replaceChildren(h('div', { class: 'bg-pour' }, cup), btn);
    ctx.hint(s.hidden ? '선이 안 보여요! 눈대중으로 맞춰요. 손을 떼면 끝!' : '꾹 누르고 있다가, 점선에 닿으면 손을 떼요!');
    const finish = () => {
      if (finished || (!held && !over)) return;
      finished = true; held = false;
      ctx.cleanups.forEach((f) => f()); ctx.cleanups.length = 0;
      line.classList.remove('hidden');
      const dd = Math.abs(v - s.target); const tol = ctx.d.pourTol;
      done(over ? 0 : dd <= tol ? 100 : dd <= tol * 2 ? 75 : dd <= tol * 4 ? 45 : 15);
    };
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); if (v > 0) return; held = true; btn.classList.add('on'); device.haptic('light'); });
    btn.addEventListener('pointerup', finish);
    btn.addEventListener('pointerleave', () => { if (held) finish(); });
    btn.addEventListener('pointercancel', () => { if (held) finish(); });
    raf(ctx, (dt) => {
      if (!held) return;
      t += dt;
      v += ctx.d.pourSpeed * (1 + 0.7 * t) * dt; // 누를수록 콸콸
      if (v >= 1) { v = 1; over = true; fill.style.height = '100%'; cup.classList.add('spill'); sfx.error?.(); finish(); return false; }
      fill.style.height = `${v * 100}%`;
    });
  });
}

function heat(s: Extract<Step, { kind: 'heat' }>, ctx: Ctx): Promise<number> {
  return new Promise((done) => {
    let v = 0; let ended = false;
    const [a, b] = s.zone;
    const bar = h('div', { class: 'bg-heat' },
      h('div', { class: `bg-zone${s.hidden ? ' hidden' : ''}`, style: `left:${a * 100}%;width:${(b - a) * 100}%` }),
      h('div', { class: 'bg-mark' }));
    const food = h('div', { class: 'bg-food' }, s.food);
    const fire = h('div', { class: 'bg-fire' }, '🔥🔥🔥');
    const btn = h('button', { class: 'bg-act big' }, s.verb);
    ctx.stage.replaceChildren(h('div', { class: 'bg-oven' }, food, fire), bar, btn);
    ctx.hint(s.hidden ? '구역이 안 보여요! 색을 보고 딱 좋을 때 눌러요.' : '막대가 초록 구역에 들어왔을 때 눌러요! 늦으면 타요.');
    const mark = bar.querySelector('.bg-mark') as HTMLElement;
    const end = () => {
      if (ended) return; ended = true;
      ctx.cleanups.forEach((f) => f()); ctx.cleanups.length = 0;
      bar.querySelector('.bg-zone')!.classList.remove('hidden');
      const c = (a + b) / 2; const w = b - a;
      if (v > b) food.classList.add('burnt');
      done(v >= a && v <= b ? (Math.abs(v - c) <= w / 4 ? 100 : 80) : v < a ? Math.max(0, 55 - (a - v) * 250) : Math.max(0, 40 - (v - b) * 300));
    };
    btn.addEventListener('click', end);
    raf(ctx, (dt) => {
      v += dt / ctx.d.heatSec;
      if (v >= 1) { v = 1; end(); return false; }
      mark.style.left = `${v * 100}%`;
      // 굽는 색: 하얗게 → 노릇 → 까맣게
      food.style.filter = `sepia(${Math.min(1, v * 1.4)}) saturate(${1 + v * 2}) brightness(${v < 0.8 ? 1.05 - v * 0.15 : 0.93 - (v - 0.8) * 3})`;
    });
  });
}

function needle(s: Extract<Step, { kind: 'needle' }>, ctx: Ctx): Promise<number> {
  return new Promise((done) => {
    let t = Math.random(); const scores: number[] = []; let pos = 0;
    const z = ctx.d.needleZone;
    const gauge = h('div', { class: 'bg-gauge' },
      h('div', { class: 'bg-gz', style: `left:${50 - z * 50}%;width:${z * 100}%` }),
      h('div', { class: 'bg-gz2', style: `left:${50 - z * 100}%;width:${z * 200}%` }),
      h('div', { class: 'bg-needle' }));
    const n = gauge.querySelector('.bg-needle') as HTMLElement;
    const pic = h('div', { class: 'bg-food' }, s.icon);
    const left = h('small', { class: 'bg-left' }, s.taps > 1 ? `${s.taps}번 남았어요` : '');
    const btn = h('button', { class: 'bg-act big' }, `${s.verb}!`);
    ctx.stage.replaceChildren(pic, gauge, left, btn);
    ctx.hint('바늘이 왔다 갔다! 초록 가운데에 있을 때 눌러요.');
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const d = Math.abs(pos);
      const sc = d <= z ? 100 : d <= z * 2 ? 70 : 25;
      scores.push(sc); device.haptic('tap');
      pop(gauge, sc >= 90 ? 'Perfect!' : sc >= 65 ? 'Good' : 'Miss', sc);
      pic.classList.remove('flip'); void pic.offsetWidth; pic.classList.add('flip');
      if (scores.length >= s.taps) {
        ctx.cleanups.forEach((f) => f()); ctx.cleanups.length = 0;
        setTimeout(() => done(scores.reduce((a, x) => a + x, 0) / scores.length), 350);
      } else left.textContent = `${s.taps - scores.length}번 남았어요`;
    });
    raf(ctx, (dt) => {
      t += dt / ctx.d.needleSec;
      pos = Math.sin(t * Math.PI * 2);
      n.style.left = `${50 + pos * 50}%`;
    });
  });
}

function count(s: Extract<Step, { kind: 'count' }>, ctx: Ctx): Promise<number> {
  return new Promise((done) => {
    let k = 0;
    const tray = h('div', { class: 'bg-tray' });
    const pump = h('button', { class: 'bg-act' }, `${s.icon} ${s.verb}`);
    const ok = h('button', { class: 'bg-act primary' }, '다 넣었어요');
    ctx.stage.replaceChildren(h('div', { class: 'bg-order-mini' }, s.label), tray, h('div', { class: 'bg-row' }, pump, ok));
    ctx.hint('주문을 잘 읽고 정확한 횟수만큼! (빼 달라면 바로 "다 넣었어요")');
    pump.addEventListener('click', () => { k += 1; tray.append(h('span', { class: 'bg-drop' }, s.icon)); sfx.tap?.(); device.haptic('tap'); });
    ok.addEventListener('click', () => { const dd = Math.abs(k - s.n); done(dd === 0 ? 100 : dd === 1 ? 50 : 0); });
  });
}

function topping(s: Extract<Step, { kind: 'topping' }>, ctx: Ctx): Promise<number> {
  return new Promise((done) => {
    let sel = s.palette[0];
    const placed: Placed = { L: [], R: [] };
    const plate = h('div', { class: 'bg-plate' }, h('span', { class: 'bg-base' }, s.base), h('i', { class: 'bg-half' }));
    const pal = h('div', { class: 'bg-pal' }, ...s.palette.map((t) => h('button', { class: `bg-top${t === sel ? ' on' : ''}`, 'data-t': t, onclick: (e: Event) => {
      sel = t; pal.querySelectorAll('.bg-top').forEach((b) => b.classList.toggle('on', (b as HTMLElement).dataset.t === t)); void e;
    } }, t, h('small', {}, TOP[t].name))));
    const ok = h('button', { class: 'bg-act primary' }, '완성!');
    ctx.stage.replaceChildren(h('div', { class: 'bg-order-mini' }, s.label), plate, pal, ok);
    ctx.hint('토핑을 고르고 접시를 톡! 잘못 올린 건 다시 누르면 빠져요. 왼쪽·오른쪽 반쪽도 봐요.');
    plate.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).classList.contains('bg-put')) return;
      const r = plate.getBoundingClientRect();
      const x = e.clientX - r.left; const y = e.clientY - r.top;
      const side: 'L' | 'R' = x < r.width / 2 ? 'L' : 'R';
      if (placed.L.length + placed.R.length >= 12) return;
      const t = sel;
      placed[side].push(t);
      const em = h('span', { class: 'bg-put', style: `left:${(x / r.width) * 100}%;top:${(y / r.height) * 100}%` }, t);
      em.addEventListener('pointerdown', (ev) => {
        ev.stopPropagation();
        const i = placed[side].indexOf(t);
        if (i >= 0) placed[side].splice(i, 1);
        em.remove();
      });
      plate.append(em); sfx.tap?.(); device.haptic('tap');
    });
    ok.addEventListener('click', () => done(s.check(placed)));
  });
}

// 판정 글씨
function pop(at: HTMLElement, text: string, score: number) {
  const p = h('div', { class: `bg-pop ${score >= 90 ? 'perfect' : score >= 65 ? 'good' : 'miss'}` }, text);
  at.append(p);
  setTimeout(() => p.remove(), 800);
}
export const grade = (s: number) => (s >= 90 ? 'Perfect!' : s >= 65 ? 'Good' : 'Miss');

// ---------- 영업 한 판 ----------
export interface ShiftResult { results: { score: number; tier: number }[]; angry: number; bestCombo: number }

export function runShift(opts: { customers: number; level: number; maxTier: number; menu: string[] }): Promise<ShiftResult> {
  const d = difficulty(opts.level);
  const results: { score: number; tier: number }[] = [];
  let angry = 0; let combo = 0; let bestCombo = 0;
  const root = h('div', { class: 'bg-root' });
  const top = h('div', { class: 'bg-top-bar' });
  const ticket = h('div', { class: 'bg-ticket' });
  const guestEl = h('div', { class: 'bg-guest' });
  const patience = h('div', { class: 'bg-pat' }, h('i'));
  const dots = h('div', { class: 'bg-dots' });
  const hintEl = h('div', { class: 'bg-hint' });
  const stage = h('div', { class: 'bg-stage' });
  root.classList.add('pre');
  root.append(top, h('div', { class: 'bg-customer' }, guestEl, h('div', { class: 'bg-ticket-wrap' }, ticket, patience)), dots, hintEl, stage);
  document.getElementById('ui')!.append(root);
  document.body.classList.add('serving');
  const drawTop = () => top.replaceChildren(
    h('span', {}, `👥 ${Math.min(results.length + 1, opts.customers)}/${opts.customers}`),
    h('span', {}, `😡 ${angry}/3`),
    h('span', { class: combo >= 2 ? 'hot' : '' }, `🔥 콤보 ${combo}`),
    h('span', {}, `☕ Lv ${opts.level}`));
  const tierName = ['', '쉬움', '보통', '특별 ⭐'];
  const pickTier = () => {
    const w = opts.maxTier >= 3 ? [0.2, 0.4, 0.4] : opts.maxTier === 2 ? [0.4, 0.6] : [1];
    let x = Math.random(); for (let i = 0; i < w.length; i++) { x -= w[i]; if (x <= 0) return i + 1; } return w.length;
  };

  const serveOne = async (): Promise<number> => {
    const tier = pickTier();
    const order = makeOrder(opts.menu[Math.floor(Math.random() * opts.menu.length)], tier, opts.level);
    guestEl.replaceChildren(h('span', { class: 'bg-g-em' }, order.guest.emoji), h('small', {}, `${order.guest.name} · ${order.guest.age}살`));
    ticket.replaceChildren(h('b', { class: `bg-tier t${tier}` }, tierName[tier]), h('span', { class: 'bg-menu-em' }, MENU[order.menu]?.emoji ?? '☕'), h('p', {}, order.text));
    guestEl.classList.remove('leave', 'happy', 'angry'); void guestEl.offsetWidth; guestEl.classList.add('enter');
    drawTop();
    // 기다려 주는 시간: 어려운 주문일수록 조금 더 기다려 줘요
    const total = (d.patience + (tier - 1) * 10) * 1000;
    const startT = performance.now();
    let angryNow = false;
    const patFill = patience.firstElementChild as HTMLElement;
    const patTimer = setInterval(() => {
      const left = 1 - (performance.now() - startT) / total;
      patFill.style.width = `${Math.max(0, left) * 100}%`;
      patFill.className = left < 0.25 ? 'low' : left < 0.5 ? 'mid' : '';
      if (left <= 0) angryNow = true;
    }, 100);
    const scores: number[] = [];
    try {
      for (let i = 0; i < order.steps.length; i++) {
        const st = order.steps[i];
        dots.replaceChildren(...order.steps.map((x, j) => h('span', { class: j < i ? 'done' : j === i ? 'now' : '' }, `${j + 1}. ${x.label.split(':')[0]}`)));
        stage.classList.remove('locked');
        const ctx: Ctx = { stage, d, cleanups: [], hint: (t) => { hintEl.textContent = t; } };
        const angryP = new Promise<null>((res) => { const c = setInterval(() => { if (angryNow) { clearInterval(c); res(null); } }, 100); ctx.cleanups.push(() => clearInterval(c)); });
        const stepP = (st.kind === 'pour' ? pour(st, ctx) : st.kind === 'heat' ? heat(st, ctx) : st.kind === 'needle' ? needle(st, ctx) : st.kind === 'count' ? count(st, ctx) : topping(st, ctx));
        const sc = await Promise.race([stepP, angryP]);
        ctx.cleanups.forEach((f) => f());
        if (sc == null) break;
        scores.push(sc);
        stage.classList.add('locked');
        pop(stage, grade(sc), sc);
        if (sc >= 90) { sfx.sparkle?.(); device.haptic('good'); } else if (sc >= 65) sfx.coin(); else { sfx.error?.(); device.haptic('light'); }
        await wait(650);
      }
    } finally { clearInterval(patTimer); }
    if (angryNow && scores.length < order.steps.length) {
      angry += 1; combo = 0;
      guestEl.classList.add('angry');
      stage.replaceChildren(h('div', { class: 'bg-react' }, '😡', h('p', {}, '너무 오래 기다렸어요…')));
      sfx.error?.();
      results.push({ score: 0, tier });
      bus.emit('cafe:serve', { ok: false });
      await wait(1300);
      return 0;
    }
    const score = Math.round(scores.reduce((a, x) => a + x, 0) / Math.max(1, scores.length));
    combo = score >= 90 ? combo + 1 : 0;
    bestCombo = Math.max(bestCombo, combo);
    results.push({ score, tier });
    const face = score >= 90 ? '😍' : score >= 70 ? '😊' : score >= 40 ? '😐' : '😢';
    const say = score >= 90 ? '완벽해요! 단골 할래요!' : score >= 70 ? '맛있어요!' : score >= 40 ? '음… 괜찮아요.' : '주문이랑 달라요…';
    guestEl.classList.add(score >= 70 ? 'happy' : 'angry');
    stage.replaceChildren(h('div', { class: 'bg-react' }, face, h('b', {}, `만족도 ${score}`), h('p', {}, say), combo >= 2 ? h('p', { class: 'bg-combo' }, `🔥 ${combo}콤보! 팁 +${Math.min(50, (combo - 1) * 10)}%`) : null));
    hintEl.textContent = '';
    bus.emit('cafe:serve', { ok: score >= 70 });
    if (score >= 90) sfx.cheer();
    await wait(1500);
    return score;
  };

  return (async () => {
    try {
      // 시작 안내
      stage.replaceChildren(h('div', { class: 'bg-react' }, '☕', h('b', {}, '영업 시작!'), h('p', {}, `손님 ${opts.customers}명 · 화난 손님 3명이면 끝나요`), h('p', { class: 'bg-small' }, opts.maxTier >= 3 ? '특별 주문 ⭐은 선이 안 보여요. 팁이 제일 커요!' : opts.maxTier === 2 ? '보통 주문은 조건을 잘 읽어요!' : '레벨이 오르면 어려운 주문이 오고, 팁도 커져요.')));
      drawTop();
      await wait(1800);
      root.classList.remove('pre');
      while (results.length < opts.customers && angry < 3) await serveOne();
    } finally {
      root.remove();
      document.body.classList.remove('serving');
    }
    return { results, angry, bestCombo };
  })();
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
