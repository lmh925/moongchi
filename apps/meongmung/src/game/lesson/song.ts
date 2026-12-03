// 🎵 음악 시간 노래 + 악보 만들기 (순수 함수)
// - 반주: 도-라-파-솔(C·Am·F·G) 네 마디 반복, 북·작은북·찰찰이·베이스·화음
// - 음표: 칸(lane)마다 그 마디 화음의 음을 하나씩 맡아요 → 어느 칸을 눌러도 노래와 어울려요
// - 뒤로 갈수록 음표가 촘촘해지고, 중간중간 "기다려!" 음표(누르면 안 돼요)
// - 금색 음표: 오늘 배우는 개인기 칸 (goldLane)
import type { Inst } from '@platform';

export type NoteKind = 'n' | 'gold' | 'wait';
export interface Note { t: number; lane: number; kind: NoteKind; midi: number }
export interface SongEvent { t: number; inst: Inst; midi: number; dur: number; vol: number }
export interface Song { bpm: number; spb: number; countIn: number; notes: Note[]; events: SongEvent[]; end: number }

const CHORDS = [
  [48, 52, 55, 60], // C: 도 미 솔 도
  [45, 48, 52, 57], // Am: 라 도 미 라
  [41, 45, 48, 53], // F: 파 라 도 파
  [43, 47, 50, 55], // G: 솔 시 레 솔
];
export const BARS = 16;

export function rngFrom(seed: number) {
  let h = (seed >>> 0) || 1;
  return () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; };
}

export function makeSong({ lanes, goldLane = -1, level = 1, seed = 1 }: { lanes: number; goldLane?: number; level?: number; seed?: number }): Song {
  const rnd = rngFrom(seed);
  const bpm = 92 + (Math.max(1, Math.min(5, level)) - 1) * 7;
  const spb = 60 / bpm;
  const countIn = 4 * spb;
  const at = (bar: number, b: number) => countIn + (bar * 4 + b) * spb;
  const notes: Note[] = [];
  const events: SongEvent[] = [];
  const ev = (t: number, inst: Inst, midi = 60, dur = 0.2, vol = 1) => events.push({ t, inst, midi, dur, vol });

  // 하나 둘 셋 넷
  for (let b = 0; b < 4; b++) ev(b * spb, 'hat', 60, 0.05, 1.6);
  for (let bar = 0; bar < BARS; bar++) {
    const ch = CHORDS[bar % 4];
    // 반주
    for (const m of ch.slice(0, 3)) ev(at(bar, 0), 'pad', m + 12, 4 * spb, 0.8);
    ev(at(bar, 0), 'bass', ch[0] - 12, spb * 1.6); ev(at(bar, 2), 'bass', ch[0] - 12, spb * 1.6);
    ev(at(bar, 0), 'kick'); ev(at(bar, 2), 'kick');
    if (bar >= 4) { ev(at(bar, 1), 'snare'); ev(at(bar, 3), 'snare'); }
    if (bar >= 2) for (let e = 0; e < 8; e++) ev(at(bar, e / 2), 'hat', 60, 0.04, e % 2 ? 0.6 : 1);
    // 이 마디 음표 자리 (박자 단위)
    const sec = Math.floor(bar / 4);
    let slots = sec === 0 ? [0, 2] : [0, 1, 2, 3];
    if (sec >= 2) {
      const p8 = sec === 2 ? 0.15 + level * 0.05 : 0.25 + level * 0.07;
      for (const x of [0.5, 1.5, 2.5, 3.5]) if (rnd() < p8) slots.push(x);
      slots = slots.sort((a, b) => a - b);
    }
    // 기다려! (5·10·14번째 마디 셋째 박): 그 자리 음표 대신
    const waitAt = bar === 5 || bar === 10 || bar === 14 ? 2 : -1;
    if (waitAt >= 0) slots = slots.filter((x) => x < waitAt - 0.01 || x > waitAt + 1.01);
    for (const x of slots) {
      const prev = notes.at(-1);
      let lane: number;
      if (goldLane >= 0 && rnd() < 0.24) lane = goldLane;
      else {
        lane = Math.floor(rnd() * lanes);
        if (prev && lane === prev.lane && rnd() < 0.6) lane = (lane + 1 + Math.floor(rnd() * (lanes - 1))) % lanes;
      }
      const midi = ch[Math.min(3, lane + (lanes < 4 ? 1 : 0))] + 24;
      notes.push({ t: at(bar, x), lane, kind: lane === goldLane ? 'gold' : 'n', midi });
      ev(at(bar, x), 'lead', midi, Math.min(spb * 0.9, 0.35), 0.45);
    }
    if (waitAt >= 0) notes.push({ t: at(bar, waitAt), lane: -1, kind: 'wait', midi: 0 });
  }
  // 끝: 으뜸화음 + 쨍
  const tEnd = at(BARS, 0);
  for (const m of CHORDS[0]) ev(tEnd, 'bell', m + 24, 1.6, 0.7);
  ev(tEnd, 'kick'); ev(tEnd, 'snare', 60, 0.2, 1.4);
  notes.sort((a, b) => a.t - b.t);
  return { bpm, spb, countIn, notes, events: events.sort((a, b) => a.t - b.t), end: tEnd + 1.6 };
}
