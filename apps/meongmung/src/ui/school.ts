// 🏫 멍뭉 학교 화면 (HTML): 오늘의 시간표 · 과목 · 수업 중 버튼 · 결과(도장)
// 서버: GET /lesson · POST /lesson/start · POST /lesson/finish (server/school.js)
import { sfx, device, playBgm } from '@platform';
import { bus } from '../bus';
import { api, post } from '../net/api';
import { applyMe, getMe, artBreed, serverNow } from '../state';
import { handleEvents } from './events';
import { homeTrack } from './hud';
import { TRICK_FRAME, type LessonResult, type LessonStart, type LessonLane } from '../game/LessonScene';
// @ts-ignore — 서버와 함께 쓰는 규칙
import { SCHOOL, SCHOOL_SUBJECTS, TRICKS, TALENTS } from '@shared/data.js';
import { h } from './dom';

type Subject = { name: string; emoji: string; talent: string; game: string; open: boolean; desc: string; teacher: { name: string; breed: string } };
const SUBJ = SCHOOL_SUBJECTS as Record<string, Subject>;
const TRICK = TRICKS as Record<string, { name: string; stage: number }>;
const TALENT = TALENTS as Record<string, { name: string }>;
type View = {
  timetable: { subject: string; stamp: string | null }[]; dayDone: boolean; left: number; limit: number;
  subjects: Record<string, { open: boolean; level: number; into: number; need: number; max: boolean; best: number; great: number }>;
  tricks: string[]; target: string | null; targetName: string | null; progress: number; need: number;
};
const STAMP: Record<string, string> = { great: '참 잘했어요', good: '잘했어요', try: '힘내요' };

let toast: (m: string) => void = () => {};
let openPanel: (title: string, body: HTMLElement) => void = () => {};
let closePanel: () => void = () => {};
let hud: HTMLElement | null = null;
let live: { lessonId: string; subject: string; back: string; target: string | null } | null = null;

export function installSchoolUi(opts: { toast: (m: string) => void; openPanel: (t: string, b: HTMLElement) => void; closePanel: () => void }) {
  ({ toast, openPanel, closePanel } = opts);
  bus.on('school:open', () => void openSchool());
  bus.on('lesson:end', (r) => { void finish(r as LessonResult); });
}

const stampEl = (id: string | null, small = false) => id
  ? h('span', { class: `stamp ${id} ${small ? 'small' : ''}` }, h('b', {}, STAMP[id] ?? ''))
  : null;

// ---------- 학교 (시간표) ----------
export async function openSchool() {
  let v: View;
  try { v = await api<View>('/lesson'); } catch (err) { toast((err as Error).message); return; }
  const me = getMe();
  const body = h('div', { class: 'school' });
  const d = new Date(serverNow() + 9 * 3600_000);
  // 시간표: 열린 과목 + 빈 교시는 "곧 열려요"로 채워요
  const closed = Object.keys(SUBJ).filter((k) => !SUBJ[k].open);
  const periods = [...v.timetable.map((p) => ({ ...p, soon: false })), ...closed.slice(0, Math.max(0, SCHOOL.periods - v.timetable.length)).map((s) => ({ subject: s, stamp: null, soon: true }))];
  body.append(
    me?.dog?.school ? h('div', { class: 'school-away' }, h('b', {}, `🎒 ${me.dog.name}(은)는 예전 학교에 가 있어요`),
      h('button', { class: 'cafe-btn primary', onclick: () => void pickUp() }, '데리러 가기')) : '',
    h('div', { class: 'timetable' },
      h('div', { class: 'tt-head' }, h('b', {}, '📋 오늘의 시간표'), h('small', {}, `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 · 시간표 과목은 보상 ×${SCHOOL.timetableBoost}`)),
      ...periods.map((p, i) => {
        const S = SUBJ[p.subject];
        return h('div', { class: `tt-row ${p.soon ? 'soon' : ''} ${p.stamp ? 'done' : ''}` },
          h('span', { class: 'tt-no' }, `${i + 1}교시`),
          h('span', { class: 'tt-name' }, `${S.emoji} ${S.name}`),
          p.soon ? h('small', {}, '곧 열려요') : p.stamp ? stampEl(p.stamp, true) : h('button', { class: 'cafe-btn primary small', onclick: () => void start(p.subject) }, '▶ 듣기'));
      }),
      v.dayDone ? h('p', { class: 'tt-done' }, '🎒 오늘 시간표 끝! 내일은 새 시간표예요') : h('p', { class: 'note' }, `시간표를 다 들으면 하교 보너스 🦴+${SCHOOL.dayCoins}`)),
    h('div', { class: 'subjects' }, ...Object.entries(SUBJ).map(([id, S]) => {
      const s = v.subjects[id];
      return h('div', { class: `subject ${S.open ? '' : 'lock'}` },
        h('div', { class: 'sj-top' }, h('span', { class: 'sj-em' }, S.emoji), h('div', {}, h('b', {}, S.name), h('small', {}, S.game))),
        S.open ? h('div', { class: 'sj-lv' }, h('small', {}, `Lv ${s.level}`), h('span', { class: 'bar' }, h('i', { style: `width:${s.max ? 100 : Math.round((s.into / Math.max(1, s.need)) * 100)}%` })), h('small', {}, s.best ? `최고 ${s.best}점` : '')) : null,
        h('p', {}, S.desc),
        h('small', { class: 'sj-talent' }, `${TALENT[S.talent]?.name ?? ''} 재능이 자라요`),
        S.open ? h('button', { class: 'cafe-btn', onclick: () => void start(id) }, '수업 듣기') : h('button', { class: 'cafe-btn', disabled: true }, '🔒 곧 열려요'));
    })),
    h('p', { class: 'school-trick' }, v.target ? `✨ 배우는 개인기: ${v.targetName} (${v.progress}/${v.need}) · 🎵 음악 시간 금색 음표로 배워요` : '🎉 지금 배울 수 있는 개인기를 다 배웠어요! 크면 새 개인기가 생겨요'),
    h('p', { class: 'note' }, `오늘 수업 ${v.left}번 남음 (하루 ${v.limit}번)`));
  openPanel('🏫 멍뭉 학교', body);
}

async function pickUp() {
  try { const res = await post('/school/leave'); applyMe(res); bus.emit('me:changed'); await handleEvents(res.events); void openSchool(); }
  catch (err) { toast((err as Error).message); }
}

// 개인기 칸: 배울 개인기 + 아는 개인기 (모자라면 지금 단계 개인기로 채워요), 최대 4칸
function makeLanes(stage: number, known: string[], target: string | null): { lanes: LessonLane[]; gold: number } {
  const order = Object.keys(TRICK).filter((k) => TRICK[k].stage <= stage && TRICK_FRAME[k]);
  const pick: string[] = [];
  if (target && TRICK_FRAME[target]) pick.push(target);
  for (const k of known) if (pick.length < 4 && !pick.includes(k) && TRICK_FRAME[k]) pick.push(k);
  for (const k of order) if (pick.length < 4 && !pick.includes(k)) pick.push(k);
  const lanes = order.filter((k) => pick.includes(k)).map((k) => ({ trick: k, name: TRICK[k].name, frame: TRICK_FRAME[k] }));
  return { lanes, gold: target ? lanes.findIndex((l) => l.trick === target) : -1 };
}

async function start(subject: string) {
  sfx.tap();
  try {
    const s = await post('/lesson/start', { subject });
    const S = SUBJ[subject];
    // 내 강아지와 선생님이 같은 견종이면 헷갈려요 → 다른 선생님
    const teacher = S.teacher.breed === artBreed() ? { ...S.teacher, breed: S.teacher.breed === 'bichon' ? 'maltese' : 'bichon' } : S.teacher;
    const { lanes, gold } = makeLanes(s.stage ?? 0, s.tricks ?? [], s.target ?? null);
    live = { lessonId: s.lessonId, subject, back: document.body.classList.contains('in-town') ? 'town' : 'room', target: s.target ?? null };
    closePanel();
    showHud(s.inTimetable);
    document.body.classList.add('in-run', 'in-lesson');
    bus.emit('goto', { scene: 'lesson', data: {
      lessonId: s.lessonId, subject, breed: artBreed(), teacher, lanes, goldLane: gold, level: s.level ?? 1, best: s.best ?? 0,
      target: s.target ? { name: s.targetName, progress: s.progress ?? 0, need: s.need ?? 3 } : null,
    } satisfies LessonStart });
  } catch (err) { sfx.error(); toast((err as Error).message); }
}

function showHud(period: boolean) {
  hud?.remove();
  const quit = h('button', { class: 'f-quit', onclick: (e: Event) => {
    const b = e.currentTarget as HTMLElement;
    if (b.dataset.sure) { bus.emit('lesson:quit'); return; }
    b.dataset.sure = '1'; b.textContent = '정말 그만?';
    setTimeout(() => { delete b.dataset.sure; b.textContent = '그만'; }, 2500);
  } }, '그만');
  hud = h('div', { class: 'lesson-hud' }, period ? h('span', { class: 'chip' }, `📋 시간표 ×${SCHOOL.timetableBoost}`) : null, quit);
  document.getElementById('ui')!.append(hud);
}

// ---------- 결과 ----------
async function finish(L: LessonResult) {
  const cur = live; live = null;
  hud?.remove(); hud = null;
  document.body.classList.remove('in-run', 'in-lesson');
  bus.emit('goto', cur?.back ?? 'room');
  void playBgm(homeTrack());
  if (!cur) return;
  try {
    const res = await post('/lesson/finish', { lessonId: cur.lessonId, score: L.score, targetHits: L.targetHits, quit: L.quit });
    applyMe(res);
    bus.emit('me:changed');
    const r = res.result;
    if (r.refunded) { toast('수업을 그만했어요. 오늘 횟수는 그대로예요!'); return; }
    const S = SUBJ[r.subject];
    if (r.stamp === 'great' || r.learned) { sfx.cheer(); device.haptic('big'); } else sfx.coin();
    const lvEv = (r.events ?? []).filter((e: any) => e.type === 'subjectLevel');
    openPanel(`${S.emoji} ${S.name} 시간 끝!`, h('div', { class: 'serve-result lesson-result' },
      h('div', { class: 'stamp-row' }, stampEl(r.stamp), h('div', { class: 'lr-score' }, h('b', {}, `${r.score}점`), r.newBest ? h('small', { class: 'best' }, '🎉 최고 기록!') : h('small', {}, `최고 ${r.best}점`))),
      h('div', { class: 'run-stats' },
        h('div', {}, h('b', {}, `${L.perfect}`), h('small', {}, 'PERFECT')),
        h('div', {}, h('b', {}, `${L.good}`), h('small', {}, 'GOOD')),
        h('div', {}, h('b', {}, `${L.miss}`), h('small', {}, 'MISS')),
        h('div', {}, h('b', {}, `${L.maxCombo}`), h('small', {}, '최고 콤보'))),
      h('div', { class: 'tip-box' }, h('b', {}, `🦴 +${r.coins}`),
        h('small', {}, [`경험치 +${r.exp}`, `${TALENT[r.talent]?.name ?? ''} +${r.talentGain}`, r.boosted ? `시간표 ×${SCHOOL.timetableBoost}` : ''].filter(Boolean).join(' · '))),
      r.learned ? h('p', { class: 'lvup' }, `🎉 새 개인기 "${r.learnedName}"을(를) 배웠어요! 집에서 보여 줘요`) : r.trick ? h('p', { class: 'note' }, `✨ ${r.trick.name} 배우는 중 ${r.trick.progress}/${r.trick.need}`) : null,
      ...lvEv.map((e: any) => h('p', { class: 'lvup' }, `${S.emoji} ${e.name} Lv ${e.level}!`)),
      r.day?.complete ? h('p', { class: 'lvup' }, `🎒 오늘 시간표 끝! 하교 보너스 🦴+${r.day.dayCoins}`) : r.period ? h('p', { class: 'note' }, `📋 오늘 시간표 ${r.day.done}/${r.day.total}`) : null,
      h('div', { class: 'row-btns' },
        r.left > 0 ? h('button', { class: 'cafe-btn primary', onclick: () => { closePanel(); void start(r.subject); } }, '🔁 한 번 더') : null,
        h('button', { class: 'cafe-btn', onclick: () => { closePanel(); void openSchool(); } }, '📋 시간표'),
        h('button', { class: 'cafe-btn', onclick: () => closePanel() }, '좋아요'))));
    await handleEvents(res.events);
  } catch (err) { toast((err as Error).message); }
}

