// 🔑 처음 화면: 웹 게임과 같은 계정(닉네임 + 숫자 4자리)으로 들어와요. 처음이면 가입하고 강아지를 데려와요.
import { sfx, unlockAudio } from '@platform';
import { post, setToken } from '../net/api';
import { ART_BREEDS, applyMe, loadMe } from '../state';
// @ts-ignore — 서버와 함께 쓰는 견종·성격 목록
import { BREEDS, PERSONALITIES } from '@shared/data.js';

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

// 로그인이 끝나고 강아지까지 있으면 resolve 돼요
export function showLogin(): Promise<void> {
  return new Promise((resolve) => {
    const root = h('div', { class: 'login' });
    document.body.append(root);
    const done = () => { root.remove(); resolve(); };
    const err = h('p', { class: 'login-err', role: 'alert' });
    const fail = (e: unknown) => { sfx.error?.(); err.textContent = (e as Error).message; };

    const card = (title: string, ...kids: (Node | null)[]) => root.replaceChildren(h('div', { class: 'login-card puff' }, h('h1', {}, '🐶 멍뭉고치'), h('h2', {}, title), ...kids, err));

    const start = () => card('어서 와요!',
      h('button', { class: 'big puff primary', onclick: () => { unlockAudio(); account('signup'); } }, '처음 왔어요!'),
      h('button', { class: 'big puff', onclick: () => { unlockAudio(); account('login'); } }, '다시 왔어요 (웹 게임 계정도 돼요)'));

    const account = (mode: 'signup' | 'login') => {
      err.textContent = '';
      const nick = h('input', { class: 'field', placeholder: '닉네임', maxlength: 10, autocomplete: 'username' }) as HTMLInputElement;
      const pin = h('input', { class: 'field', placeholder: '숫자 4자리', inputmode: 'numeric', maxlength: 4, type: 'password', autocomplete: mode === 'login' ? 'current-password' : 'new-password' }) as HTMLInputElement;
      const consent = h('input', { type: 'checkbox' }) as HTMLInputElement;
      const go = async () => {
        err.textContent = '';
        try {
          if (mode === 'signup' && !consent.checked) throw new Error('보호자와 함께 개인정보처리방침을 읽고 체크해 주세요.');
          const res = await post(mode === 'signup' ? '/signup' : '/login', { nickname: nick.value.trim(), pin: pin.value, consent: mode === 'signup' ? true : undefined });
          setToken(res.token);
          const me = await loadMe();
          if (me.dog) done(); else adopt();
        } catch (e) { fail(e); }
      };
      card(mode === 'signup' ? '처음 왔어요' : '다시 왔어요', nick, pin,
        mode === 'signup' ? h('label', { class: 'consent' }, consent, ' 보호자와 함께 개인정보처리방침을 읽었어요') : null,
        h('button', { class: 'big puff primary', onclick: go }, mode === 'signup' ? '가입하기' : '들어가기'),
        h('button', { class: 'link', onclick: start }, '← 처음으로'));
      nick.focus();
    };

    // 🐾 첫 강아지 데려오기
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

    start();
  });
}
