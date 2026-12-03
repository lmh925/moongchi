// 🐶 강아지 상태: 기존 서버(웹 게임과 같은 계정)에서 받아와요.
// 화면은 getPet()으로 지금 모습을 읽고, 돌봄은 care()로 서버에 보내요.
// 수치가 시간에 따라 줄어드는 계산은 웹 게임과 같은 규칙(shared/rules.js)을 써요.
// @ts-ignore — 서버와 함께 쓰는 순수 JS 규칙
import { applyDecay } from '@shared/rules.js';
import { api, post } from './net/api';
import { bus } from './bus';

export type Stat = 'fullness' | 'cleanliness' | 'affection';
export type Care = 'feed' | 'brush' | 'pet';

export interface Pet {
  name: string;
  breed: string;
  stage: 0 | 1 | 2; // 아기 · 꼬마 · 어른
  level: number;
  exp: number; // 이번 레벨에서 모은 경험치
  expNeed: number; // 다음 레벨까지 필요한 경험치
  coins: number;
  hearts: number;
  fullness: number;
  cleanliness: number;
  affection: number;
  at: number;
  quests: Record<string, boolean>;
}

export interface Quest { id: string; text: string; emoji: string; done: boolean }

// 앱에 그림이 있는 견종 (없으면 코기 그림을 잠깐 써요)
export const ART_BREEDS = ['corgi', 'bichon', 'pomeranian', 'poodle', 'maltese', 'shiba', 'jindo', 'jindo_hwang', 'yorkie', 'border_collie', 'samoyed', 'bipoo'];
// 입양으로 고를 수 있는 견종 (그림이 있고, 스페셜 전용이 아닌 견종 — 요크셔는 스페셜 친구 바탕 그림이에요)
const ADOPTABLE = new Set(['corgi', 'bichon', 'pomeranian', 'poodle', 'maltese', 'shiba', 'jindo', 'jindo_hwang', 'border_collie', 'samoyed']);
export const ADOPT_BREEDS = ART_BREEDS.filter((b) => ADOPTABLE.has(b));

let me: any = null; // 서버 /me 응답 그대로
let speed = 1;
let offset = 0; // 서버 시각 - 기기 시각

export const serverNow = () => Date.now() + offset;
export const getMe = () => me;

export function applyMe(res: any) {
  if (!res?.user) return;
  me = res;
  if (res.speed) speed = res.speed;
  if (res.serverNow) offset = res.serverNow - Date.now();
  bus.emit('me:applied', res);
}

export async function loadMe() {
  applyMe(await api('/me'));
  return me;
}

// 스페셜 친구는 바탕 견종 그림을 써요 (미니비숑 → 비숑, 요크셔 친구들 → 요크셔 …)
const SPECIAL_BASE: Record<string, string> = { mini_bichon: 'bichon', big_maltese: 'maltese', yorkie_kiriku: 'yorkie', yorkie_gun: 'yorkie', yorkie_pichu: 'yorkie', bipoo_kiki: 'bipoo' };
export function artFor(breed?: string | null): string {
  const b = SPECIAL_BASE[breed ?? ''] ?? breed ?? 'corgi';
  return ART_BREEDS.includes(b) ? b : 'corgi';
}
export function artBreed(): string { return artFor(me?.dog?.breed); }

export function getPet(): Pet {
  const dog = me?.dog;
  if (!dog) return { name: '', breed: 'corgi', stage: 0, level: 1, exp: 0, expNeed: 1, coins: 0, hearts: 0, fullness: 50, cleanliness: 50, affection: 50, at: Date.now(), quests: {} };
  const shown = applyDecay(dog, serverNow(), speed);
  const quests = Object.fromEntries(getQuests().map((q) => [q.id, q.done]));
  return {
    name: dog.name, breed: dog.breed, stage: dog.stage, level: dog.level, exp: dog.levelInto ?? 0, expNeed: dog.levelNeed ?? 1,
    coins: me.user.coins, hearts: me.asks?.hearts ?? 0,
    fullness: shown.fullness, cleanliness: shown.cleanliness, affection: shown.affection, at: Date.now(), quests,
  };
}
export const tick = getPet;
export const expForNext = () => getPet().expNeed;

// 📋 오늘의 약속 (서버가 정해 줘요)
export function getQuests(): Quest[] {
  const q = me?.progress?.quest;
  if (!q) return [];
  return q.list.map((x: any, i: number) => ({ id: `${i}`, text: x.text, emoji: x.done ? '✅' : '📋', done: !!x.done }));
}
export const QUESTS = { get length() { return getQuests().length; } };

export interface CareResult { ok: boolean; reason?: string; gain: number; coins: number; exp: number; levelUp: boolean; quest?: string; events?: any[] }

const ACTION: Record<Care, string> = { feed: 'feed', brush: 'brush', pet: 'pet' };
const STAT: Record<Care, Stat> = { feed: 'fullness', brush: 'cleanliness', pet: 'affection' };

export async function care(kind: Care): Promise<CareResult> {
  const before = getPet()[STAT[kind]];
  try {
    const res = await post('/dog/action', { action: ACTION[kind] });
    applyMe(res);
    const r = res.result ?? {};
    if (r.refusal) return { ok: false, reason: r.refusal, gain: 0, coins: 0, exp: 0, levelUp: false };
    const events = res.events ?? [];
    const quest = events.find((e: any) => e.type === 'questDone');
    return {
      ok: true, gain: Math.round(getPet()[STAT[kind]] - before), coins: r.coins ?? 0, exp: r.exp ?? 0,
      levelUp: events.some((e: any) => e.type === 'levelUp'), quest: quest?.text, events,
    };
  } catch (err) {
    return { ok: false, reason: (err as Error).message, gain: 0, coins: 0, exp: 0, levelUp: false };
  }
}
