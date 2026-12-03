// ⚙️ 설정: 소리 · 우리 집 문 · 내 정보 · 따라하기 다시 보기 · 로그아웃 · 계정 지우기
// 계정 지우기는 비밀번호(숫자 4개)를 한 번 더 눌러야 하고, 되돌릴 수 없어요.
import { sfx, device, getVolume, setVolume } from '@platform';
import { getMe } from '../state';
import { post, setToken, serverUrl } from '../net/api';
import { h, josa } from './dom';
import { popup } from './popup';
import { forgetAccount } from './login';

export interface SettingsUi { toast: (m: string) => void; close: () => void; tutorial: () => void }

const DOORS: [string, string, string][] = [
  ['friends', '🐾 친구만', '친구만 우리 집에 들어올 수 있어요.'],
  ['all', '🏘️ 모두', '이제 마을 누구나 우리 집에 놀러 올 수 있어요.'],
  ['locked', '🔒 잠금', '문을 잠갔어요. 아무도 들어올 수 없어요.'],
];

export function settingsSheet(ui: SettingsUi) {
  const me = getMe();
  const user = me?.user ?? {};
  const v = getVolume();
  const slider = (k: 'bgm' | 'sfx', label: string) => h('label', { class: 'row' }, label,
    h('input', { type: 'range', min: 0, max: 100, step: 5, value: Math.round(v[k] * 100), 'aria-label': `${label} 크기`, oninput: (e: Event) => setVolume({ [k]: +(e.target as HTMLInputElement).value / 100 }), onchange: () => sfx.coin() }));

  // 🚪 우리 집 문
  const door = h('div', { class: 'seg' });
  const drawDoor = () => door.replaceChildren(...DOORS.map(([k, label, msg]) => h('button', {
    class: `puff ${(user.door ?? 'friends') === k ? 'on' : ''}`,
    onclick: async () => {
      try { await post('/house/door', { door: k }); user.door = k; sfx.tap(); drawDoor(); ui.toast(msg); } catch (err) { sfx.error(); ui.toast((err as Error).message); }
    },
  }, label)));
  drawDoor();

  return h('div', { class: 'settings' },
    h('section', {}, h('h3', {}, '🔊 소리'),
      slider('bgm', '🎵 배경음'), slider('sfx', '🔔 효과음'),
      h('label', { class: 'row' }, '📳 진동', h('input', { type: 'checkbox', checked: device.hapticOn, onchange: (e: Event) => { device.setHaptic((e.target as HTMLInputElement).checked); device.haptic('good'); } }))),
    h('section', {}, h('h3', {}, '🚪 우리 집 문'), door,
      h('p', { class: 'note' }, '처음에는 "친구만"이에요. 마을 친구와 진짜 친구 모두 들어올 수 있어요.')),
    h('section', {}, h('h3', {}, '🙋 내 정보'),
      h('div', { class: 'kv' }, h('span', {}, '닉네임'), h('b', {}, user.nickname ?? '')),
      h('div', { class: 'kv' }, h('span', {}, '친구 코드'), h('b', { class: 'code' }, user.friendCode ?? '')),
      h('p', { class: 'note' }, '친구 코드는 진짜 친구에게만 알려 주세요. 강아지는 오래 못 놀아 줘도 아프거나 떠나지 않아요. 조금 시무룩해지니 자주 놀러 와 주세요!')),
    h('button', { class: 'big puff', onclick: () => { ui.close(); setTimeout(ui.tutorial, 350); } }, '👉 따라하기 다시 보기'),
    h('button', { class: 'big puff', onclick: () => void logout() }, '🚪 로그아웃'),
    h('p', { class: 'legal' },
      h('a', { href: serverUrl('/privacy.html'), target: '_blank', rel: 'noopener' }, '개인정보처리방침'), ' · ',
      h('button', { class: 'link danger', onclick: () => void deleteAccount(ui) }, '계정 지우기')));
}

/** 로그아웃: 처음 화면으로 돌아가요 (빠른 로그인 목록에는 남아 있어요) */
async function logout() {
  const ok = await popup({
    title: '로그아웃할까요?',
    body: h('p', {}, '다시 들어올 때 닉네임과 숫자 4개가 필요해요. 잘 기억하고 있나요?'),
    buttons: [{ key: 'no', label: '그대로 있을래요', kind: 'ghost' }, { key: 'yes', label: '로그아웃' }],
  });
  if (ok !== 'yes') return;
  try { await post('/logout'); } catch { /* 이미 끝난 열쇠여도 괜찮아요 */ }
  setToken(null);
  location.reload();
}

/** 계정 지우기: 비밀번호를 한 번 더 넣어야 해요 */
async function deleteAccount(ui: SettingsUi) {
  const nickname = getMe()?.user?.nickname ?? '';
  const dogName = getMe()?.dog?.name ?? '강아지';
  let pin = '';
  let done = false;
  await popup({
    title: '계정을 지울까요?', className: 'danger-pop',
    body: (close) => {
      const dots = h('div', { class: 'pin-dots', 'aria-label': '숫자 4자리' });
      const go = h('button', { class: 'puff danger', disabled: true }, '정말 지우기') as HTMLButtonElement;
      const sync = () => { dots.replaceChildren(...[0, 1, 2, 3].map((i) => h('i', { class: i < pin.length ? 'on' : '' }))); go.disabled = pin.length !== 4; };
      const press = (k: string) => { sfx.tap(); if (k === '⌫') pin = pin.slice(0, -1); else if (pin.length < 4) pin += k; sync(); };
      go.addEventListener('click', async () => {
        go.disabled = true;
        try {
          await post('/account/delete', { pin });
          done = true; close('deleted');
        } catch (err) { sfx.error(); ui.toast((err as Error).message); pin = ''; sync(); }
      });
      sync();
      return h('div', {},
        h('p', {}, `${dogName}${josa(dogName, '과', '와')} 아이템·친구·편지가 `, h('b', {}, '모두 사라지고 되돌릴 수 없어요.')),
        h('p', { class: 'note' }, '꼭 보호자와 함께 결정해 주세요. 계속하려면 비밀번호 숫자 4개를 눌러요.'),
        dots,
        h('div', { class: 'pin-pad' }, ...['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k) =>
          k ? h('button', { class: `puff ${k === '⌫' ? 'del' : ''}`, 'aria-label': k === '⌫' ? '지우기' : k, onclick: () => press(k) }, k) : h('span', {}))),
        h('div', { class: 'pop-btns' }, h('button', { class: 'puff ghost', onclick: () => close('no') }, '그만두기'), go));
    },
    buttons: [],
  });
  if (!done) return;
  forgetAccount(nickname);
  setToken(null);
  ui.close();
  await popup({ title: '계정을 지웠어요', body: h('p', {}, '그동안 함께해 줘서 고마웠어요. 🐾'), buttons: [{ key: 'ok', label: '처음으로' }] });
  location.reload();
}
