// 🧭 화면 위 메뉴 (HTML): 상단 프로필·재화, 왼쪽 빠른 아이콘, 게이지, 돌봄 버튼, 하단 메뉴, 올라오는 창
import { sfx, device, playBgm, getVolume, setVolume, unlockAudio, envAt } from '@platform';
import { bus } from '../bus';
import { getPet, care, tick, getQuests, artBreed, artFor, type Care, type Stat } from '../state';
import { api, getSocket } from '../net/api';
import { installCafeUi } from './cafe';
import { installForestUi } from './forest';
import { installDefenseUi } from './defense';
import { SHOP, CLOSET, GAMES, PLACES, DIARY } from './content';
import { runTutorial, tutorialRunning } from './tutorial';
import type Phaser from 'phaser';
import { dogCard, trickList } from './dogcard';
import { handleEvents } from './events';
import { foodSheet, foodImg } from './food';
import { mailSheet } from './mail';
import { getMe } from '../state';
// @ts-ignore — 서버와 함께 쓰는 견종 목록
import { BREEDS } from '@shared/data.js';
const BREED_NAME: Record<string, string> = Object.fromEntries(Object.entries(BREEDS as Record<string, { name: string }>).map(([k, v]) => [k, v.name]));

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
const $ = (s: string) => document.querySelector(s) as HTMLElement;

export const homeTrack = () => (envAt().night ? 'home_night' : 'home_day');

const STATS: [Stat, string, string][] = [['fullness', '🥣', '포만감'], ['cleanliness', '🫧', '청결도'], ['affection', '💗', '애정도']];
let prev: Record<string, number> = {};
let toastTimer = 0;

export function toast(msg: string) {
  const t = $('.toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => t.classList.remove('show'), 2200);
}

export function buildHud(root: HTMLElement) {
  const ring = `<svg width="44" height="44" viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" fill="none" stroke="#f3e3cf" stroke-width="5"/><circle id="lv-ring" cx="22" cy="22" r="19" fill="none" stroke="#f2a65a" stroke-width="5" stroke-linecap="round" stroke-dasharray="119.4" stroke-dashoffset="119.4"/></svg>`;
  const avatar = h('span', { class: 'avatar' });
  avatar.innerHTML = ring;
  avatar.append(h('img', { src: `assets/dogs/${artBreed()}/pose_front.webp`, alt: '' }));
  root.append(
    h('header', { class: 'top' },
      h('button', { class: 'profile puff', 'aria-label': '강아지 카드', onclick: () => openSheet('dog') }, avatar,
        h('span', { class: 'who' }, h('b', { id: 'pet-name' }), h('small', { id: 'pet-lv' })), h('i', { class: 'badge gift', id: 'gift-badge', hidden: true }, '🎁')),
      h('div', { class: 'right' },
        h('span', { class: 'pill puff', title: '뼈다귀 코인' }, h('span', { class: 'ic' }, '🦴'), h('span', { id: 'coins' })),
        h('span', { class: 'pill puff', title: '하트' }, h('span', { class: 'ic' }, '💗'), h('span', { id: 'hearts' })),
        h('button', { class: 'round puff', 'aria-label': '우편함', onclick: () => openSheet('mail') }, h('img', { class: 'hd-mail', src: 'assets/mail/closed.webp', alt: '' }), h('i', { class: 'badge', id: 'mail-badge', hidden: true })),
        h('button', { class: 'round puff', 'aria-label': '설정', onclick: () => openSheet('settings') }, '⚙️'))),
    h('aside', { class: 'quick' },
      h('button', { class: 'puff', onclick: () => openSheet('quests') }, '📋', h('span', {}, '할 일'), h('i', { class: 'badge', id: 'quest-badge' })),
      h('button', { class: 'puff', onclick: () => openSheet('event') }, '🎁', h('span', {}, '이벤트')),
      h('button', { class: 'puff', onclick: () => openSheet('shop') }, '🛒', h('span', {}, '상점'))),
    h('section', { class: 'dock' },
      h('div', { class: 'gauges' }, ...STATS.map(([k, ic, label]) => h('div', { class: `gauge puff ${k}`, 'aria-label': label },
        h('span', { class: 'ic' }, ic === '🥣' ? foodImg('kibble') : ic), h('div', { class: 'bar' }, h('i', { id: `bar-${k}` }))))),
      h('div', { class: 'care' },
        careBtn('feed', foodImg('kibble'), '밥'),
        h('button', { class: 'puff treat', 'aria-label': '간식', onclick: () => openSheet('food') }, foodImg('cookie'), h('small', {}, '간식')),
        careBtn('brush', '🫧', '빗질'), careBtn('pet', '💕', '쓰담'),
        h('button', { class: 'puff play', onclick: () => openSheet('tricks') }, '🎪', h('small', {}, '개인기'))),
      h('nav', { class: 'tabs', 'aria-label': '메뉴' },
        tab('home', '🏠', '집'), tab('village', '🗺️', '마을'), tab('closet', '👗', '꾸미기'), tab('play', '🎮', '놀이'), tab('diary', '📔', '다이어리'))),
    h('div', { class: 'veil', hidden: true, onclick: closeSheet }),
    h('section', { class: 'sheet', role: 'dialog', 'aria-modal': 'true' },
      h('div', { class: 'grab' }),
      h('header', {}, h('h2', { id: 'sheet-title' }), h('button', { class: 'round puff', 'aria-label': '닫기', onclick: closeSheet }, '✕')),
      h('div', { class: 'body', id: 'sheet-body' })),
    h('div', { class: 'toast puff' }),
  );
  refresh();
  setInterval(refresh, 1000);
  bus.on('dog:tap', () => { /* 나중에: 강아지 카드 열기 등 */ });
  bus.on('toast', (m) => toast(String(m)));
  bus.on('me:changed', () => refresh());
  bus.on('events', (ev) => void handleEvents(ev as never[]));
  bus.on('bowl:tap', () => openSheet('food'));
  installCafeUi({ toast, openPanel, closePanel: closeSheet });
  installForestUi({ toast, openPanel, closePanel: closeSheet });
  installDefenseUi({ toast, openPanel, closePanel: closeSheet });
  bus.on('town:dog', (d) => void townDog(d as TownMember));
  bus.on('town:house', (d) => townHouse(d as { userId: number; nickname: string; mine: boolean }));
  bus.on('visiting', (v) => {
    const vv = v as { owner: { nickname: string }; dog: { name: string } };
    toast(`🏠 ${vv.owner.nickname}네 집에 놀러 왔어요! ${vv.dog.name}(이)가 반겨요`);
  });
  root.append(h('button', { class: 'go-home puff', onclick: () => { sfx.tab(); closeSheet(); bus.emit('goto', 'town'); setTab('village'); } }, '🏘️ 마을로 돌아가기'));
}

function careBtn(kind: Care, icon: string | Node, label: string) {
  return h('button', {
    class: `puff ${kind}`, 'aria-label': label,
    onclick: async (ev: Event) => {
      unlockAudio();
      const btn = ev.currentTarget as HTMLButtonElement;
      if (btn.disabled) return;
      btn.disabled = true;
      const result = await care(kind);
      btn.disabled = false;
      if (!result.ok) {
        toast(result.reason ?? '지금은 못 해요.');
        if (kind === 'feed' && result.reason?.includes('사료')) setTimeout(() => openSheet('food'), 600);
        return;
      }
      bus.emit('care', { kind, result });
      if (result.events?.length) setTimeout(() => void handleEvents(result.events), 900);
      refresh();
    },
  }, icon, h('small', {}, label), kind === 'feed' ? h('i', { class: 'badge kb', id: 'kibble-badge' }) : null);
}

function tab(id: string, icon: string, label: string) {
  return h('button', {
    'data-tab': id, class: id === 'home' ? 'on' : '',
    onclick: () => {
      unlockAudio(); sfx.tab(); device.haptic('tap');
      if (id === 'home') { closeSheet(); bus.emit('goto', 'room'); setTab('home'); }
      else if (id === 'village') { closeSheet(); bus.emit('goto', 'town'); setTab('village'); void playBgm('village'); }
      else openSheet(id);
    },
  }, icon, h('span', {}, label));
}

export function refresh() {
  const p = tick();
  $('#pet-name').textContent = p.name;
  $('#pet-lv').textContent = `Lv ${p.level}`;
  $('#coins').textContent = String(p.coins);
  $('#hearts').textContent = String(p.hearts);
  const ring = document.getElementById('lv-ring');
  ring?.setAttribute('stroke-dashoffset', String(119.4 * (1 - p.exp / Math.max(1, p.expNeed))));
  for (const [k] of STATS) {
    const v = Math.round(p[k]);
    const bar = document.getElementById(`bar-${k}`)!;
    bar.style.width = `${v}%`;
    const g = bar.closest('.gauge')!;
    g.classList.toggle('low', v < 38);
    if (prev[k] !== undefined && v - prev[k] >= 3) { g.classList.remove('up'); void (g as HTMLElement).offsetWidth; g.classList.add('up'); }
    prev[k] = v;
  }
  const unread = getMe()?.progress?.unreadMail ?? 0;
  const mb = $('#mail-badge'); mb.hidden = !unread; mb.textContent = String(unread);
  const kb = $('#kibble-badge');
  const kn = getMe()?.food?.n;
  if (kb) { kb.textContent = String(kn ?? ''); kb.hidden = kn == null; kb.classList.toggle('empty', kn === 0); }
  ($('#gift-badge') as HTMLElement).hidden = !(getMe()?.user?.levelGifts?.length);
  const left = getQuests().filter((q) => !q.done).length;
  const qb = $('#quest-badge');
  qb.textContent = String(left);
  qb.hidden = left === 0;
  bus.emit('needs', { fullness: p.fullness, cleanliness: p.cleanliness, affection: p.affection });
}

// ---------- 올라오는 창 ----------
const MUSIC: Record<string, string> = { village: 'village', play: 'minigame', closet: 'home_day', shop: 'home_day' };

function openSheet(id: string, quiet = false) {
  unlockAudio();
  const content = SHEETS[id]?.();
  if (!content) return;
  if (!quiet) sfx.open();
  $('#sheet-title').textContent = content.title;
  $('#sheet-body').replaceChildren(content.body);
  const veil = $('.veil'); veil.hidden = false; requestAnimationFrame(() => veil.classList.add('open'));
  $('.sheet').classList.add('open');
  document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('on', (b as HTMLElement).dataset.tab === (['village', 'closet', 'play', 'diary'].includes(id) ? id : 'home')));
  if (MUSIC[id]) void playBgm(MUSIC[id]);
}

function setTab(id: string) {
  document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('on', (b as HTMLElement).dataset.tab === id));
}

// 아무 내용이나 올라오는 창으로 (마을에서 강아지·집을 눌렀을 때 등)
export function openPanel(title: string, body: HTMLElement) {
  unlockAudio();
  sfx.open();
  $('#sheet-title').textContent = title;
  $('#sheet-body').replaceChildren(body);
  const veil = $('.veil'); veil.hidden = false; requestAnimationFrame(() => veil.classList.add('open'));
  $('.sheet').classList.add('open');
}

function closeSheet() {
  if (!$('.sheet').classList.contains('open')) return;
  sfx.close();
  $('.sheet').classList.remove('open');
  const veil = $('.veil'); veil.classList.remove('open'); setTimeout(() => { veil.hidden = true; }, 200);
  setTab(document.body.classList.contains('in-town') ? 'village' : 'home');
  void playBgm(document.body.classList.contains('in-town') ? 'village' : homeTrack());
}

const card = (em: string, title: string, sub: string, right?: Node | string | null, onclick?: () => void, lock = false) =>
  h('button', { class: `card puff ${lock ? 'lock' : ''}`, onclick: () => { sfx.tap(); if (lock) toast('🔒 아직 잠겨 있어요'); else onclick?.(); } },
    h('span', { class: 'em' }, em), h('span', { class: 'tx' }, h('b', {}, title), h('small', {}, sub)), right ?? null);

const SHEETS: Record<string, () => { title: string; body: HTMLElement } | null> = {
  village: () => ({
    title: '🗺️ 멍뭉 마을',
    body: h('div', {}, h('p', { class: 'note' }, '다음 단계에서 강아지와 직접 걸어 다니는 마을로 바뀌어요. 이웃 주민의 부탁도 들어주고, 산책하며 조개·꽃을 주워 박물관에 기증해요.'),
      ...PLACES.map((p) => card(p.em, p.name, p.desc, p.lock ? h('span', { class: 'tag' }, `💗 ${p.hearts}`) : h('span', { class: 'tag' }, '가기'), () => toast(`${p.name}(으)로 가요! (곧 만나요)`), p.lock))),
  }),
  closet: () => {
    let tabId = 'wear';
    const body = h('div', {});
    const render = () => body.replaceChildren(
      h('div', { class: 'seg' },
        h('button', { class: `puff ${tabId === 'wear' ? 'on' : ''}`, onclick: () => { sfx.tab(); tabId = 'wear'; render(); } }, '👕 강아지'),
        h('button', { class: `puff ${tabId === 'room' ? 'on' : ''}`, onclick: () => { sfx.tab(); tabId = 'room'; render(); } }, '🛋️ 방')),
      h('p', { class: 'note' }, '그림이 도착하면 진짜 옷과 가구로 바뀌어요. 지금은 자리만 잡아 두었어요.'),
      h('div', { class: 'grid' }, ...CLOSET[tabId as 'wear' | 'room'].map((it) => h('button', { class: `cell puff ${it.owned ? 'owned' : ''}`, onclick: () => { sfx.tap(); toast(it.owned ? `${it.name} 입혀 보기 (곧!)` : `🦴 ${it.price}로 살 수 있어요`); } },
        it.em, h('b', {}, it.name), h('small', {}, it.owned ? '갖고 있어요' : `🦴 ${it.price}`)))));
    render();
    return { title: '👗 꾸미기', body };
  },
  play: () => ({
    title: '🎮 놀이',
    body: h('div', {}, ...GAMES.map((g) => card(g.em, g.name, g.desc, h('span', { class: 'tag' }, g.tag), () => { if (g.music) void playBgm(g.music); toast(`${g.name}: ${g.music ? '배경음 미리 듣기 중 🎵' : '곧 만나요!'}`); }))),
  }),
  diary: () => ({
    title: '📔 추억 다이어리',
    body: h('div', {}, h('p', { class: 'note' }, '알림장 · 일기 · 달력 · 배지 · 도감 · 앨범을 한 곳에 모았어요.'), ...DIARY.map((d) => card(d.em, d.name, d.desc))),
  }),
  quests: () => {
    return {
      title: '📋 오늘의 할 일',
      body: h('div', {}, ...getQuests().map((q) => h('div', { class: `check puff ${q.done ? 'done' : ''}` }, h('span', { class: 'box' }, q.done ? '✓' : ''), q.text)),
        h('p', { class: 'note' }, '셋 다 하면 도장 1개! 하루 빠져도 도장은 그대로예요. 7개 모으면 특별 선물 상자.')),
    };
  },
  shop: () => ({
    title: '🛒 상점',
    body: h('div', {}, h('p', { class: 'note' }, '🔒 결제 전에는 보호자 확인을 거쳐요. 무엇을 받는지 미리 보여 주고, 뽑기는 팔지 않아요.'),
      ...SHOP.map((s) => card(s.em, s.name, s.desc, h('span', { class: 'price puff' }, s.price), () => toast('보호자 확인 → Google Play 결제 (출시 버전에서 연결돼요)')))),
  }),
  event: () => ({
    title: '🎁 이벤트',
    body: h('div', {}, card('⛄', '눈 축제 (12월)', '눈사람 의상과 겨울 가구가 나와요. 창밖에 눈이 오면 특별 보상!'),
      card('📺', '광고 보고 코인 받기', '원할 때만 봐요. 하루 5번까지 🦴 +20', h('span', { class: 'tag' }, '보기'), async () => {
        toast('광고 재생 중… (웹 미리보기는 가짜 광고예요)');
        if (await device.showRewardedAd('coins')) { sfx.coin(); toast('🦴 +20 받았어요!'); }
      })),
  }),
  mail: () => ({ title: '✉️ 우편함', body: mailSheet({ toast, close: closeSheet }) }),
  dog: () => ({ title: '🐶 우리 강아지 카드', body: dogCard({ toast, close: closeSheet, reopen: () => { const b = $('#sheet-body'); const y = b.scrollTop; openSheet('dog', true); b.scrollTop = y; } }) }),
  food: () => ({ title: '🥣 밥과 간식', body: foodSheet({ toast, close: closeSheet, reopen: () => { const b = $('#sheet-body'); const y = b.scrollTop; openSheet('food', true); b.scrollTop = y; } }) }),
  tricks: () => ({ title: `🎪 ${getPet().name}의 개인기`, body: trickList({ toast, close: closeSheet }) }),
  settings: () => {
    const v = getVolume();
    const slider = (k: 'bgm' | 'sfx', label: string) => h('label', { class: 'row' }, label,
      h('input', { type: 'range', min: 0, max: 100, value: Math.round(v[k] * 100), oninput: (e: Event) => setVolume({ [k]: +(e.target as HTMLInputElement).value / 100 }), onchange: () => sfx.coin() }));
    return {
      title: '⚙️ 설정',
      body: h('div', {}, slider('bgm', '🎵 배경음'), slider('sfx', '🔔 효과음'),
        h('label', { class: 'row' }, '📳 진동', h('input', { type: 'checkbox', checked: device.hapticOn, onchange: (e: Event) => { device.setHaptic((e.target as HTMLInputElement).checked); device.haptic('good'); } })),
        h('button', { class: 'big puff', onclick: () => { closeSheet(); setTimeout(() => startTutorial(), 350); } }, '👉 따라하기 다시 보기'),
        h('p', { class: 'note' }, '시간 · 날씨 미리 보기: 주소 끝에 ?hour=22&weather=snow')),
    };
  },
};

// ---------- 🏘️ 마을: 강아지 · 집 누르기 ----------
interface TownMember { userId: number; nickname: string; dog: { name: string; breed: string } | null; friend?: boolean; door?: string }
const REPORT_REASONS: [string, string][] = [['mean', '나쁜 말이나 행동을 해요'], ['follow', '자꾸 따라다녀요'], ['spam', '스티커를 너무 많이 보내요'], ['other', '기타']];

async function townDog(m: TownMember) {
  const s = getSocket();
  // 친구인지 서버에 물어봐요 (방금 친구가 됐을 수도 있어요)
  try { m.friend = (await api('/friends')).friends.some((f: { id: number }) => f.id === m.userId); } catch { /* 그대로 */ }
  const act = async (ev: string, ok: (r: any) => string) => {
    const r = await s?.emitWithAck(ev, { userId: m.userId });
    toast(r?.ok ? ok(r) : (r?.reason ?? '지금은 할 수 없어요.'));
    if (r?.ok) closeSheet();
  };
  const body = h('div', {},
    h('div', { class: 'town-who' },
      h('img', { src: `assets/dogs/${artFor(m.dog?.breed)}/pose_front.webp`, alt: '' }),
      h('div', {}, h('b', {}, m.dog?.name ?? ''), h('small', {}, `${m.nickname}의 강아지 · ${BREED_NAME[m.dog?.breed ?? ''] ?? ''}`), m.friend ? h('span', { class: 'tag' }, '💞 친구') : null)),
    m.friend
      ? card('🏠', '집 구경 가기', '친구 집에 놀러 가요', null, () => townHouse({ userId: m.userId, nickname: m.nickname, mine: false }))
      : card('💞', '친구 추가', '상대가 수락하면 마을 친구가 돼요 (같이 놀기·집 구경·스티커)', null, () => void act('town:friend', (r) => (r.status === 'friends' ? `${r.nickname}(이)랑 마을 친구가 됐어요! 🏘️` : `${r.nickname}에게 친구 신청을 보냈어요!`))),
    card('👋', '반갑게 인사', '멍! 하고 손을 흔들어요', null, () => { s?.emit('town:emote', { kind: 'wave' }); s?.emit('town:sticker', { id: 'heart' }); closeSheet(); }),
    card('🚫', '차단', '서로 마을에서 안 보이게 돼요', null, () => void act('town:block', () => '차단했어요. 이제 서로 보이지 않아요.')),
    card('🚨', '신고', '불편했던 점을 알려 주세요', null, () => openPanel(`${m.nickname} 신고하기`, h('div', {},
      h('p', { class: 'note' }, '신고하면 서로 안 보이게 되고, 여러 명이 신고하면 그 친구는 잠시 마을에 못 와요.'),
      ...REPORT_REASONS.map(([k, label]) => card('📝', label, '', null, async () => {
        const r = await s?.emitWithAck('town:report', { userId: m.userId, reason: k });
        toast(r?.ok ? '신고했어요. 알려 줘서 고마워요!' : (r?.reason ?? '신고하지 못했어요.'));
        closeSheet();
      }))))));
  openPanel(`🐶 ${m.dog?.name ?? m.nickname}`, body);
}

async function townHouse(hh: { userId: number; nickname: string; mine: boolean }) {
  if (hh.mine) { closeSheet(); bus.emit('goto', 'room'); setTab('home'); return; }
  try {
    const r = await api(`/house/${hh.userId}`);
    const doorText: Record<string, string> = { friends: '🐾 친구만 들어올 수 있어요', all: '🏘️ 누구나 놀러 와도 돼요', locked: '🔒 문이 잠겨 있어요' };
    openPanel(`🏠 ${hh.nickname}네 집`, h('div', {},
      h('p', { class: 'note' }, doorText[r.door] ?? ''),
      r.ok
        ? card('🚪', '들어가기', `${r.dog?.name ?? ''}(이)가 기다려요`, null, () => { closeSheet(); bus.emit('goto', { scene: 'room', visit: { owner: r.owner, dog: r.dog } }); setTab('home'); })
        : h('p', { class: 'note' }, r.reason)));
  } catch (err) { toast((err as Error).message); }
}

// ---------- 👉 처음 온 날 따라하기 ----------
const josa = (w: string, a: string, b: string) => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b; };
const dogRect = () => {
  const g = (window as unknown as { __game?: Phaser.Game }).__game;
  const room = g?.scene.getScene('room') as unknown as { dogRect?: () => { left: number; top: number; width: number; height: number } | null } | undefined;
  return g?.scene.isActive('room') ? room?.dogRect?.() ?? null : null;
};

export function startTutorial(name = getPet().name) {
  if (tutorialRunning()) return;
  closeSheet();
  if (document.body.classList.contains('in-town') || document.body.classList.contains('visiting')) { bus.emit('goto', 'room'); setTab('home'); }
  const q = (s: string) => () => document.querySelector(s);
  runTutorial([
    { text: `${name}${josa(name, '이가', '가')} 우리 집에 왔어요! 🐶 처음이라 조금 떨린대요. 같이 돌봐 줄까요?`, wait: 'next' },
    { text: '먼저 반갑게 💕 쓰담을 눌러 봐요!', target: q('.care .pet'), wait: 'click', after: 1500 },
    { text: '털이 보송보송해지게 🫧 빗질도 해 줘요!', target: q('.care .brush'), wait: 'click', after: 1500 },
    { text: `${name}${josa(name, '을', '를')} 손가락으로 콕! 눌러 보세요. 바닥을 누르면 그리로 걸어가요.`, target: dogRect, wait: 'bus:dog:tap', canvas: true, after: 1200 },
    { text: '이 막대는 🥣 포만감 · 🫧 청결도 · 💗 애정도예요. 줄어들면 테두리가 빨개지고 콩닥콩닥 알려 줘요!', target: q('.gauges'), wait: 'next' },
    { text: '배고플 땐 🥣 밥! 눌러서 사료를 줘 봐요. 옆의 🍪 간식에서는 간식을 사고 줄 수 있어요.', target: q('.care .feed'), wait: 'click', after: 1800 },
    { text: '📋 할 일에는 오늘의 약속 3가지가 있어요. 눌러 봐요!', target: q('.quick button'), wait: 'click', after: 700 },
    { text: '셋 다 하면 도장 1개! 다 봤으면 ✕를 눌러 닫아요.', target: q('.sheet.open header button'), wait: 'click', after: 500 },
    { text: '🗺️ 마을에는 친구들의 집과 카페·디펜스가 있어요. 이제 마음껏 놀아요!', target: q('.tabs [data-tab="village"]'), wait: 'next' },
  ], (skipped) => {
    if (skipped) toast('따라하기는 ⚙️ 설정에서 다시 볼 수 있어요.');
    else { sfx.cheer(); device.haptic('good'); toast(`잘했어요! ${name}${josa(name, '이가', '가')} 기다릴게요 🐾`); }
  });
}
