// 👉 처음 온 날 따라하기 (코치 마크)
// 화면을 살짝 어둡게 하고 한 곳만 밝혀서 손가락이 콕콕 가리켜요.
// 따라 누르면 다음 단계로, 언제든 "건너뛰기". 설정에서 다시 볼 수 있어요.
import { sfx } from '@platform';
import { bus } from '../bus';

type Rect = { left: number; top: number; width: number; height: number };
export interface Step {
  text: string;
  /** 가리킬 곳: 화면 요소, 또는 (강아지처럼) 게임 속 위치 */
  target?: () => Element | Rect | null;
  /** click: 가리킨 것을 누르면 / next: "좋아요!" 버튼 / bus:이름: 게임에서 그 일이 생기면 */
  wait: 'click' | 'next' | `bus:${string}`;
  /** 게임 화면(방)을 누를 수 있게 해요 (강아지 누르기·바닥 걷기) */
  canvas?: boolean;
  /** 따라 한 뒤 다음 단계까지 기다리는 시간 */
  after?: number;
}

const h = (tag: string, cls: string, text = '') => { const n = document.createElement(tag); n.className = cls; if (text) n.textContent = text; return n; };

let active: { finish: (skipped: boolean) => void } | null = null;
export const tutorialRunning = () => !!active;
export const stopTutorial = () => active?.finish(true);

export function runTutorial(steps: Step[], onDone?: (skipped: boolean) => void) {
  if (active) return;
  const veil = h('div', 'coach-veil');
  const hole = h('div', 'coach-hole');
  const finger = h('div', 'coach-finger', '👆');
  finger.setAttribute('aria-hidden', 'true');
  const card = h('div', 'coach-card');
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-live', 'polite');
  veil.append(hole);
  document.body.append(veil, finger, card);

  let i = -1;
  let step: Step | null = null;
  let waiting = false; // 따라 하고 다음 단계를 기다리는 중
  let unlisten: (() => void) | null = null;

  const rectOf = (): Rect | null => {
    if (!step?.target || waiting) return null;
    const t = step.target();
    if (!t) return null;
    if (t instanceof Element) return t.isConnected ? t.getBoundingClientRect() : null;
    return t;
  };

  const place = () => {
    // 따라 한 뒤에는 잠깐 다 걷어서 강아지가 반응하는 걸 볼 수 있게 해요
    veil.hidden = waiting; card.hidden = waiting;
    if (waiting) { finger.hidden = true; return; }
    const r = rectOf();
    if (!r) {
      Object.assign(hole.style, { left: '50%', top: '40%', width: '0px', height: '0px' });
      finger.hidden = true;
      card.style.top = '34%'; card.style.bottom = '';
      return;
    }
    const pad = 8;
    Object.assign(hole.style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
    finger.hidden = false;
    const vh = window.innerHeight;
    const below = r.top + r.height / 2 < vh * 0.55;
    // 아래쪽 버튼은 손가락이 위에서, 위쪽은 아래에서 가리켜요
    finger.textContent = below ? '👆' : '👇';
    finger.style.left = `${Math.max(8, Math.min(window.innerWidth - 52, r.left + r.width / 2 - 20))}px`;
    finger.style.top = below ? `${r.top + r.height - 4}px` : `${r.top - 52}px`;
    if (below) { card.style.top = `${Math.min(vh - 190, r.top + r.height + 56)}px`; card.style.bottom = ''; }
    else { card.style.bottom = `${Math.max(12, vh - r.top + 60)}px`; card.style.top = ''; }
  };

  // 따라하기 중에는 가리킨 것과 설명 카드만 누를 수 있어요
  const guard = (e: Event) => {
    const t = e.target as Element;
    if (card.contains(t)) return;
    if (!waiting && step) {
      const tg = step.target?.();
      if (tg instanceof Element && tg.contains(t)) return;
      if (step.canvas && t instanceof HTMLCanvasElement) return;
    }
    e.preventDefault();
    e.stopPropagation();
  };
  const evs = ['pointerdown', 'pointerup', 'click', 'touchstart'];
  evs.forEach((ev) => document.addEventListener(ev, guard, true));

  const finish = (skipped: boolean) => {
    clearInterval(timer);
    unlisten?.();
    evs.forEach((ev) => document.removeEventListener(ev, guard, true));
    window.removeEventListener('resize', place);
    veil.remove(); finger.remove(); card.remove();
    active = null;
    onDone?.(skipped);
  };

  const btn = (label: string, cls: string, fn: () => void) => {
    const b = h('button', `puff ${cls}`, label) as HTMLButtonElement;
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  };

  const next = () => {
    unlisten?.(); unlisten = null;
    waiting = false;
    i++;
    if (i >= steps.length) { finish(false); return; }
    step = steps[i];
    const last = i === steps.length - 1;
    const dots = h('div', 'dots');
    steps.forEach((_, k) => dots.append(h('i', k <= i ? 'on' : '')));
    const row = h('div', 'row');
    const right = h('div', 'btns');
    if (step.wait === 'next') right.append(btn(last ? '시작!' : '좋아요!', 'primary', () => { sfx.tap(); next(); }));
    if (!(last && step.wait === 'next')) right.append(btn('건너뛰기', 'ghost', () => { sfx.close(); finish(true); }));
    row.append(dots, right);
    card.replaceChildren(h('div', 'step', `따라하기 ${i + 1} / ${steps.length}`), h('p', '', step.text), row);
    card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop');
    sfx.open();
    place();

    const go = () => { unlisten?.(); unlisten = null; waiting = true; place(); setTimeout(next, step?.after ?? 1300); };
    if (step.wait === 'click') {
      const t = step.target?.();
      if (t instanceof Element) {
        t.addEventListener('click', go, { once: true });
        unlisten = () => t.removeEventListener('click', go);
      }
    } else if (step.wait.startsWith('bus:')) {
      const off = bus.on(step.wait.slice(4), go);
      unlisten = () => { off(); };
    }
  };

  window.addEventListener('resize', place);
  const timer = window.setInterval(place, 200); // 강아지가 움직여도 따라가요
  active = { finish };
  next();
}
