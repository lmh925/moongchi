// 🔑 타이틀 화면: 웹 게임과 같은 계정(닉네임 + 숫자 4자리)으로 들어와요.
// - 이미 들어와 있으면 "시작하기" 한 번 (이때 소리도 켜져요)
// - 이 기기에서 들어왔던 친구는 "빠른 로그인"으로 닉네임 없이 숫자만 눌러요 (웹 게임과 같은 목록)
// - 처음이면 가입하고 강아지를 데려와요
import { sfx, unlockAudio, playBgm } from '@platform';
import { post, setToken, getToken } from '../net/api';
import { ART_BREEDS, applyMe, loadMe, artFor, getMe } from '../state';
// @ts-ignore — 서버와 함께 쓰는 견종·성격 목록
import { BREEDS, PERSONALITIES } from '@shared/data.js';

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, unknown> = {}, ...kids: (Node | string | null | false | undefined)[]) => {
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

// ---------- 빠른 로그인 목록 (웹 게임과 같은 저장 이름) ----------
// 비밀번호는 저장하지 않아요. 닉네임과 강아지 모습만 기억해요.
const ACCOUNTS_KEY = 'meongmung.accounts';
interface Saved { nickname: string; breed?: string | null; stage?: number; dogName?: string | null }
function savedAccounts(): Saved[] {
  try {
    const list = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) ?? '[]');
    return Array.isArray(list) ? list.filter((a) => a && typeof a.nickname === 'string') : [];
  } catch { return []; }
}
function writeAccounts(list: Saved[]) {
  try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list.slice(0, 4))); } catch { /* 저장소를 못 써도 괜찮아요 */ }
}
export function rememberAccount(me: any) {
  if (!me?.user?.nickname) return;
  const old = savedAccounts().find((a) => a.nickname === me.user.nickname) as Record<string, unknown> | undefined;
  const entry = { ...old, nickname: me.user.nickname, breed: me.dog?.breed ?? null, stage: me.dog?.stage ?? 0, equip: me.dog?.equip ?? null, dogName: me.dog?.name ?? null };
  writeAccounts([entry, ...savedAccounts().filter((a) => a.nickname !== entry.nickname)]);
}
const forgetAccount = (nickname: string) => writeAccounts(savedAccounts().filter((a) => a.nickname !== nickname));

const dogImg = (breed?: string | null, cls = '') => h('img', { class: cls, src: `assets/dogs/${artFor(breed)}/pose_front.webp`, alt: '' });

// 로그인이 끝나고 강아지까지 있으면 resolve 돼요
export function showLogin(): Promise<void> {
  return new Promise((resolve) => {
    const me = getMe();
    const signedIn = !!(getToken() && me?.dog);

    // 🌄 배경 + 로고 + 뛰노는 강아지들 (화면이 바뀌어도 그대로)
    const pool = [...ART_BREEDS].sort(() => Math.random() - 0.5);
    const trio = signedIn ? [pool[0], me.dog.breed, pool[1]] : pool.slice(0, 3);
    const stage = h('div', { class: 'title-dogs', 'aria-hidden': 'true' }, ...trio.map((b, i) => dogImg(b, `t-dog d${i}${signedIn && i === 1 ? ' mine' : ''}`)));
    const panel = h('div', { class: 'title-panel' });
    const root = h('div', { class: 'title' },
      h('div', { class: 'title-logo' },
        h('div', { class: 'plate' }, h('img', { src: 'assets/title/title_plate.webp', alt: '' }), h('h1', {}, '멍뭉고치')),
        h('p', {}, '강아지와 함께 크는 우리 마을')),
      // 하늘에 반짝이 (빈 하늘이 심심하지 않게)
      h('div', { class: 'title-sky', 'aria-hidden': 'true' }, ...[[12, 26, 0], [84, 22, 0.8], [22, 40, 1.6], [76, 37, 2.2], [52, 31, 1.1], [92, 44, 2.9]].map(([x, y, d]) =>
        h('i', { style: `left:${x}%;top:${y}%;animation-delay:${d}s` }, '✦'))),
      stage, panel,
      h('a', { class: 'title-privacy', href: '/privacy.html', target: '_blank', rel: 'noopener' }, '개인정보처리방침'));
    // 그림이 오면 배경으로 (없으면 하늘·풀밭 색)
    const bg = new Image();
    bg.onload = () => { root.style.backgroundImage = `url(${bg.src})`; };
    bg.src = 'assets/title/title_bg.webp';
    document.body.append(root);

    // 첫 터치에 소리 켜고 타이틀 노래 (브라우저 규칙)
    const music = () => { unlockAudio(); void playBgm('title'); };
    root.addEventListener('pointerdown', music, { once: true, capture: true });
    // 강아지를 누르면 멍!
    stage.addEventListener('click', (e) => {
      const img = (e.target as HTMLElement).closest('img');
      if (!img) return;
      sfx.tap?.();
      img.classList.remove('boing'); void img.offsetWidth; img.classList.add('boing');
    });
    stage.style.pointerEvents = 'auto';

    const done = () => {
      rememberAccount(getMe());
      root.classList.add('bye');
      setTimeout(() => { root.remove(); resolve(); }, 350);
    };
    const err = h('p', { class: 'login-err', role: 'alert' });
    const fail = (e: unknown) => { sfx.error?.(); err.textContent = (e as Error).message; };
    const card = (title: string | null, ...kids: (Node | null | false)[]) => {
      err.textContent = '';
      panel.replaceChildren(h('div', { class: 'login-card puff pop' }, title ? h('h2', {}, title) : null, ...kids, err));
      root.classList.toggle('form', !!title); // 첫 화면이 아니면 강아지는 숨기고 로고는 그대로
    };

    // ---------- 첫 화면 ----------
    const start = () => {
      if (getToken() && getMe()?.dog) {
        const d = getMe().dog;
        return card(null,
          h('p', { class: 'title-hello' }, `${getMe().user.nickname}의 ${d.name}`, h('small', {}, '기다리고 있어요!')),
          h('button', { class: 'big puff primary go', onclick: () => { sfx.cheer?.(); done(); } }, '▶ 시작하기'),
          h('button', { class: 'link', onclick: logout }, '다른 친구로 들어가기'));
      }
      const quick = savedAccounts();
      card(null,
        quick.length ? h('div', { class: 'tq' },
          h('p', { class: 'tq-label' }, '빠른 로그인'),
          h('div', { class: 'tq-list' }, ...quick.map((a) => h('div', { class: 'tq-acc' },
            h('button', { class: 'tq-pick puff', onclick: () => { sfx.tap?.(); account('login', a.nickname); } },
              dogImg(a.breed), h('span', {}, a.nickname)),
            h('button', { class: 'tq-x', 'aria-label': `${a.nickname} 지우기`, onclick: () => askForget(a.nickname) }, '✕'))))) : null,
        h('button', { class: 'big puff primary', onclick: () => { sfx.tap?.(); account('signup'); } }, '처음 왔어요!'),
        h('button', { class: 'big puff', onclick: () => { sfx.tap?.(); account('login'); } }, quick.length ? '다른 닉네임으로 들어가기' : '다시 왔어요'));
    };

    const askForget = (nickname: string) => card('이 기기에서 지울까요?',
      h('p', { class: 'title-note' }, `빠른 로그인에서 "${nickname}"을(를) 지워요. 강아지는 그대로 있어요!`),
      h('button', { class: 'big puff', onclick: start }, '그대로 둘래요'),
      h('button', { class: 'big puff primary', onclick: () => { forgetAccount(nickname); start(); } }, '지우기'));

    const logout = async () => {
      try { await post('/logout'); } catch { /* 이미 끝난 열쇠여도 괜찮아요 */ }
      setToken(null);
      start();
    };

    // ---------- 닉네임 + 숫자 4자리 ----------
    const account = (mode: 'signup' | 'login', nickname = '') => {
      let pin = '';
      const nick = h('input', { class: 'field', placeholder: '닉네임', maxlength: 10, autocomplete: 'username', value: nickname }) as HTMLInputElement;
      const dots = h('div', { class: 'pin-dots', 'aria-label': '숫자 4자리' });
      const consent = h('input', { type: 'checkbox' }) as HTMLInputElement;
      const submit = h('button', { class: 'big puff primary', disabled: true, onclick: () => go() }, mode === 'signup' ? '시작하기' : '들어가기') as HTMLButtonElement;
      const ok = () => nick.value.trim().length >= 2 && pin.length === 4 && (mode === 'login' || consent.checked);
      const sync = () => {
        dots.replaceChildren(...[0, 1, 2, 3].map((i) => h('i', { class: i < pin.length ? 'on' : '' })));
        submit.disabled = !ok();
      };
      const press = (k: string) => {
        sfx.tap?.();
        if (k === '⌫') pin = pin.slice(0, -1);
        else if (pin.length < 4) pin += k;
        sync();
        // 들어가기는 숫자 4개를 다 누르면 바로
        if (mode === 'login' && pin.length === 4 && ok()) void go();
      };
      const pad = h('div', { class: 'pin-pad' }, ...['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k) =>
        k ? h('button', { class: `puff ${k === '⌫' ? 'del' : ''}`, 'aria-label': k === '⌫' ? '지우기' : k, onclick: () => press(k) }, k) : h('span')));
      let busy = false;
      const go = async () => {
        if (busy || !ok()) return;
        busy = true; submit.disabled = true;
        try {
          const res = await post(mode === 'signup' ? '/signup' : '/login', { nickname: nick.value.trim(), pin, consent: mode === 'signup' ? true : undefined });
          setToken(res.token);
          const me = await loadMe();
          rememberAccount(me);
          if (mode === 'signup') return remember(pin);
          if (me.dog) done(); else adopt();
        } catch (e) { fail(e); pin = ''; sync(); } finally { busy = false; }
      };
      nick.addEventListener('input', sync);
      consent.addEventListener('change', sync);
      card(mode === 'signup' ? '처음 왔구나! 반가워요' : nickname ? `${nickname}, 다시 와 줘서 고마워요!` : '다시 와 줘서 고마워요!',
        h('p', { class: 'title-note' }, mode === 'signup'
          ? '친구들이 부를 닉네임과, 나만 아는 숫자 4개를 정해요. 진짜 이름·전화번호는 쓰지 마세요!'
          : '숫자 4자리를 눌러요.'),
        nickname ? null : nick, dots, pad,
        mode === 'signup' ? h('label', { class: 'consent' }, consent, ' 보호자와 함께 ', h('a', { href: '/privacy.html', target: '_blank', rel: 'noopener' }, '개인정보처리방침'), '을 읽었어요') : null,
        mode === 'signup' ? submit : null,
        h('button', { class: 'link', onclick: start }, '← 처음으로'));
      sync();
      if (!nickname) nick.focus();
    };

    // 가입하면 숫자 4자리를 한 번 더 보여 줘요
    const remember = (pin: string) => card('비밀번호를 꼭 기억해요!',
      h('p', { class: 'title-note' }, '다음에 올 때 필요해요.'),
      h('p', { class: 'pin-show' }, pin),
      h('p', { class: 'title-note' }, '보호자에게 알려 두면 잊어버려도 걱정 없어요.'),
      h('button', { class: 'big puff primary', onclick: () => (getMe()?.dog ? done() : adopt()) }, '기억했어요!'));

    // ---------- 🐾 첫 강아지 데려오기 ----------
    const adopt = () => {
      let breed = ART_BREEDS[0];
      const name = h('input', { class: 'field', placeholder: '강아지 이름', maxlength: 8 }) as HTMLInputElement;
      const grid = h('div', { class: 'breed-grid' });
      const draw = () => grid.replaceChildren(...ART_BREEDS.map((b) => h('button', {
        class: `breed puff ${b === breed ? 'on' : ''}`, onclick: () => { breed = b; sfx.tap?.(); draw(); },
      }, h('img', { src: `assets/dogs/${b}/pose_front.webp`, alt: '' }), h('small', {}, (BREEDS as any)[b]?.name ?? b))));
      draw();
      card('어떤 강아지를 데려올까요?', grid, name,
        h('button', { class: 'big puff primary', onclick: async () => {
          err.textContent = '';
          try {
            const keys = Object.keys(PERSONALITIES);
            const res = await post('/dog', { name: name.value.trim(), breed, personality: keys[Math.floor(Math.random() * keys.length)] });
            applyMe(res);
            sfx.cheer?.();
            done();
          } catch (e) { fail(e); }
        } }, '우리 집으로!'));
    };

    if (getToken() && getMe() && !getMe().dog) adopt(); else start();
  });
}
