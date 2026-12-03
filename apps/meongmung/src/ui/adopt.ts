// 🐾 입양: 심리테스트로 운명의 강아지 만나기 → (마음에 안 들면) 직접 고르기 → 이름·생일 → 우리 집으로!
// - 결과로 나오는 견종은 새 앱에 그림이 있는 견종만 (ART_BREEDS)
// - 특별한 이름을 지어 주면 스페셜 친구로 변신해요 (서버가 이름을 보고 정해요)
import { sfx } from '@platform';
import { post } from '../net/api';
import { ADOPT_BREEDS as ART_BREEDS, applyMe, artFor } from '../state';
// @ts-ignore — 서버와 함께 쓰는 데이터·규칙
import { BREEDS, PERSONALITIES, QUIZ, SPECIALS } from '@shared/data.js';
// @ts-ignore
import { quizResult } from '@shared/rules.js';

type Kid = Node | string | null | false | undefined;
const h = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, unknown> = {}, ...kids: Kid[]) => {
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

const B = BREEDS as Record<string, { name: string; desc: string; special?: boolean }>;
const P = PERSONALITIES as Record<string, { name: string; emoji: string; desc: string }>;
const Q = QUIZ as { q: string; options: { text: string }[] }[];
const S = SPECIALS as Record<string, { name: string; breed: string; label: string; title: string; perk: string }>;
const dogImg = (breed: string, cls = '') => h('img', { class: cls, src: `assets/dogs/${artFor(breed)}/pose_front.webp`, alt: '' });

// 한국 시간 오늘 "MM-DD"
const todayMD = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(5, 10);
const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export interface AdoptUi {
  card: (title: string | null, ...kids: (Node | null | false)[]) => void; // 타이틀 화면의 카드 자리에 그려요
  fail: (e: unknown) => void;
}

// 강아지를 데려오면 resolve (서버 응답 그대로)
export function runAdopt(ui: AdoptUi): Promise<any> {
  return new Promise((resolve) => {
    const { card, fail } = ui;
    let answers: number[] = [];
    let chosen: { breed: string; personality: string } | null = null;
    let picked = false; // 직접 고른 강아지인지
    let birthday = todayMD();

    // ---------- 처음 ----------
    const intro = () => card('운명의 강아지를 찾아요!',
      h('div', { class: 'ad-intro' }, ...[0, 1, 2].map((i) => dogImg(ART_BREEDS[(i * 3) % ART_BREEDS.length], `ad-peek p${i}`))),
      h('p', { class: 'title-note' }, `질문 ${Q.length}개에 답하면 나랑 꼭 맞는 강아지를 만나요. 정답은 없어요!`),
      h('button', { class: 'big puff primary', onclick: () => { sfx.tap?.(); answers = []; ask(0); } }, '시작하기'),
      h('button', { class: 'link', onclick: () => { sfx.tap?.(); pick(); } }, '질문 없이 바로 고를래요'));

    // ---------- 질문 ----------
    const ask = (i: number) => {
      const q = Q[i];
      card(null,
        h('div', { class: 'ad-progress', 'aria-label': `${i + 1} / ${Q.length}` }, ...Q.map((_, j) => h('i', { class: j < i ? 'done' : j === i ? 'now' : '' }, '🐾'))),
        h('p', { class: 'ad-q' }, h('b', {}, `Q${i + 1}. `), q.q),
        h('div', { class: 'ad-options' }, ...q.options.map((o, j) => h('button', {
          class: 'puff ad-opt', onclick: () => {
            sfx.tap?.();
            answers[i] = j;
            if (i + 1 < Q.length) ask(i + 1); else reveal();
          },
        }, o.text))),
        i > 0 ? h('button', { class: 'link', onclick: () => ask(i - 1) }, '← 앞 질문') : null);
    };

    // ---------- 두근두근 → 결과 ----------
    const reveal = () => {
      chosen = quizResult(answers, Math.random, ART_BREEDS);
      picked = false;
      card(null, h('div', { class: 'ad-drum' }, h('span', {}, '💗'), h('p', {}, '두근두근… 운명의 강아지는?')));
      sfx.open?.();
      setTimeout(result, 1400);
    };

    const birthdayPicker = () => {
      const [m0, d0] = birthday.split('-').map(Number);
      const month = h('select', { class: 'field ad-sel', 'aria-label': '생일 달' }, ...Array.from({ length: 12 }, (_, i) => h('option', { value: i + 1, selected: i + 1 === m0 }, `${i + 1}월`))) as HTMLSelectElement;
      const day = h('select', { class: 'field ad-sel', 'aria-label': '생일 날' }) as HTMLSelectElement;
      const fill = () => {
        const m = Number(month.value); const keep = Number(day.value || d0);
        day.replaceChildren(...Array.from({ length: DAYS[m - 1] }, (_, i) => h('option', { value: i + 1, selected: i + 1 === Math.min(keep, DAYS[m - 1]) }, `${i + 1}일`)));
        birthday = `${String(m).padStart(2, '0')}-${String(day.value).padStart(2, '0')}`;
      };
      month.addEventListener('change', fill);
      day.addEventListener('change', () => { birthday = `${String(month.value).padStart(2, '0')}-${String(day.value).padStart(2, '0')}`; });
      fill();
      return h('label', { class: 'ad-bday' }, '🎂 생일', month, day);
    };

    const result = () => {
      const c = chosen!;
      const b = B[c.breed]; const p = P[c.personality];
      const name = h('input', { class: 'field', placeholder: '강아지 이름 (1~8글자)', maxlength: 8 }) as HTMLInputElement;
      const go = h('button', { class: 'big puff primary', onclick: () => submit(name.value.trim(), go as HTMLButtonElement) }, '우리 집으로!');
      card(picked ? '내가 고른 강아지예요!' : '운명의 강아지를 만났어요!',
        h('div', { class: 'ad-result' },
          dogImg(c.breed, 'ad-dog'),
          h('div', { class: 'ad-info' },
            h('b', {}, b.name),
            h('span', { class: 'ad-chip' }, `${p.emoji} ${p.name}`),
            h('small', {}, `${b.desc} ${p.desc}`))),
        name,
        h('p', { class: 'ad-hint' }, '✨ 특별한 이름을 지어 주면 깜짝 놀랄 일이 생길지도?'),
        birthdayPicker(),
        go,
        h('div', { class: 'ad-row' },
          h('button', { class: 'link', onclick: () => { sfx.tap?.(); answers = []; ask(0); } }, '↺ 다시 하기'),
          h('button', { class: 'link', onclick: () => { sfx.tap?.(); pick(); } }, '🐾 직접 고를래요')));
    };

    // ---------- 직접 고르기 ----------
    const pick = () => {
      let breed = chosen && ART_BREEDS.includes(chosen.breed) ? chosen.breed : ART_BREEDS[0];
      let personality = chosen?.personality ?? 'sweet';
      const body = h('div', { class: 'ad-pick' });
      const draw = () => body.replaceChildren(
        h('div', { class: 'ad-result small' }, dogImg(breed, 'ad-dog'), h('div', { class: 'ad-info' }, h('b', {}, B[breed].name), h('small', {}, B[breed].desc))),
        h('div', { class: 'breed-grid' }, ...ART_BREEDS.map((k) => h('button', {
          class: `breed puff ${k === breed ? 'on' : ''}`, 'aria-pressed': String(k === breed), onclick: () => { breed = k; sfx.tap?.(); draw(); },
        }, dogImg(k), h('small', {}, B[k].name)))),
        h('p', { class: 'ad-sub' }, '성격'),
        h('div', { class: 'ad-chips' }, ...Object.entries(P).map(([k, pp]) => h('button', {
          class: `ad-chip puff ${k === personality ? 'on' : ''}`, 'aria-pressed': String(k === personality), onclick: () => { personality = k; sfx.tap?.(); draw(); },
        }, `${pp.emoji} ${pp.name}`))),
        h('small', { class: 'title-note' }, P[personality].desc));
      draw();
      card('우리 강아지 고르기', body,
        h('button', { class: 'big puff primary', onclick: () => { sfx.tap?.(); chosen = { breed, personality }; picked = true; result(); } }, '이 친구로 할래요!'),
        answers.length ? h('button', { class: 'link', onclick: result }, '← 결과로 돌아가기') : h('button', { class: 'link', onclick: intro }, '← 심리테스트 할래요'));
    };

    // ---------- 데려오기 ----------
    let busy = false;
    const submit = async (name: string, btn: HTMLButtonElement) => {
      if (busy) return;
      if (!name) return fail(new Error('이름을 지어 주세요!'));
      busy = true; btn.disabled = true;
      try {
        const res = await post('/dog', { name, ...chosen, birthday });
        applyMe(res);
        const sp = (res.events ?? []).find((e: any) => e.type === 'special');
        if (sp && S[sp.key]) await special(sp.key, res.dog?.name ?? name);
        else await welcome(res.dog?.name ?? name, res.dog?.breed ?? chosen!.breed);
        resolve(res);
      } catch (e) { fail(e); } finally { busy = false; btn.disabled = false; }
    };

    // 🎉 환영
    const welcome = (name: string, breed: string) => new Promise<void>((done) => {
      sfx.cheer?.();
      card(`${name}(이)가 가족이 되었어요!`,
        h('div', { class: 'ad-welcome' }, h('div', { class: 'ad-confetti', 'aria-hidden': 'true' }, ...Array.from({ length: 16 }, (_, i) => h('i', { style: `--i:${i};left:${Math.round(Math.random() * 94)}%;animation-delay:${(Math.random() * .8).toFixed(2)}s` }))), dogImg(breed, 'ad-dog big')),
        h('p', { class: 'title-note' }, '매일 밥 주고, 빗질하고, 쓰다듬어 주면 쑥쑥 자라요!'),
        h('button', { class: 'big puff primary go', onclick: () => done() }, '함께 집으로 가자!'));
    });

    // ✨ 스페셜 친구 변신: 바탕 견종 → 반짝 → 스페셜 친구
    const special = (key: string, name: string) => new Promise<void>((done) => {
      const sp = S[key];
      const img = dogImg(chosen!.breed, 'ad-dog big');
      const line = h('p', { class: 'ad-q' }, '…어? 이 이름, 어디서 들어 본 것 같은데?');
      const btn = h('button', { class: 'big puff primary', hidden: true, onclick: () => done() }, '와아! 반가워!');
      const info = h('div', { class: 'ad-special', hidden: true },
        h('span', { class: 'ad-chip gold' }, `✨ ${sp.label}`),
        h('b', {}, sp.title),
        h('small', {}, sp.perk),
        h('small', {}, `"${sp.title}" 칭호와 전용 선물도 받았어요!`));
      card('어라라?', h('div', { class: 'ad-welcome' }, img), line, info, btn);
      sfx.open?.();
      setTimeout(() => { img.classList.add('poof'); sfx.sparkle?.(); }, 1200);
      setTimeout(() => {
        img.src = `assets/dogs/${artFor(sp.breed)}/pose_front.webp`;
        img.classList.remove('poof'); img.classList.add('shine');
        line.textContent = `${name}(이)가 스페셜 친구로 변신했어요!`;
        info.hidden = false; btn.hidden = false; sfx.cheer?.();
      }, 1900);
    });

    intro();
  });
}
