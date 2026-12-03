// 🎉 가운데 뜨는 창 (레벨 업·선물 고르기·성장 같은 축하 장면)
// 버튼을 누르면 그 버튼의 key로 끝나요. 여러 개가 오면 차례로 보여 줘요.
import { sfx, unlockAudio } from '@platform';
import { h } from './dom';

export interface PopupButton { key: string; label: string; kind?: 'primary' | 'ghost' }
export interface PopupOpts { title: string; body: Node | ((close: (key: string) => void) => Node); buttons?: PopupButton[]; className?: string; confetti?: boolean }

let chain: Promise<unknown> = Promise.resolve();

export function popup(opts: PopupOpts): Promise<string> {
  const run = () => new Promise<string>((resolve) => {
    unlockAudio();
    let closed = false;
    const close = (key: string) => {
      if (closed) return; closed = true;
      card.classList.add('out');
      wrap.classList.add('out');
      setTimeout(() => wrap.remove(), 180);
      resolve(key);
    };
    const buttons = opts.buttons ?? [{ key: 'ok', label: '좋아요!', kind: 'primary' }];
    const card = h('div', { class: `pop-card ${opts.className ?? ''}`, role: 'dialog', 'aria-modal': 'true' },
      h('h2', {}, opts.title),
      typeof opts.body === 'function' ? opts.body(close) : opts.body,
      buttons.length ? h('div', { class: 'pop-btns' }, ...buttons.map((b) => h('button', { class: `puff ${b.kind ?? 'primary'}`, onclick: () => { sfx.tap(); close(b.key); } }, b.label))) : null);
    const wrap = h('div', { class: 'pop-wrap' }, opts.confetti ? confetti() : null, card);
    document.body.append(wrap);
  });
  const p = chain.then(run);
  chain = p.catch(() => {});
  return p;
}

export function confetti(n = 36) {
  const box = h('div', { class: 'pop-confetti', 'aria-hidden': 'true' });
  const colors = ['#ff6f91', '#ffd23f', '#5b8cff', '#3fb58a', '#b07cff', '#ff9a3c'];
  for (let i = 0; i < n; i++) {
    box.append(h('i', { style: { left: `${Math.random() * 100}%`, background: colors[i % colors.length], animationDelay: `${Math.random() * 0.8}s`, animationDuration: `${1.8 + Math.random() * 1.4}s`, transform: `rotate(${Math.random() * 360}deg)` } }));
  }
  return box;
}
