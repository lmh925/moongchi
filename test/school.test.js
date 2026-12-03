import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.js';
import { Game } from '../server/game.js';
import { Auth } from '../server/auth.js';
import { School } from '../server/school.js';
import { SCHOOL, SCHOOL_SUBJECTS } from '../shared/data.js';
import { schoolTimetable, schoolStamp, schoolLevel, kstDate } from '../shared/rules.js';

function setup() {
  let now = Date.UTC(2026, 11, 3, 3);
  const db = openDb(':memory:');
  const game = new Game(db, { now: () => now, rng: () => 0 });
  const auth = new Auth(db, { now: () => now });
  const school = new School(db, { game });
  const { userId } = auth.signup('학생이', '1234');
  game.createDog(userId, { name: '콩', breed: 'corgi', personality: 'sweet' });
  return { db, game, school, userId, advance: (ms) => { now += ms; }, now: () => now };
}

test('학교 규칙: 시간표는 열린 과목 중에서 날마다 정해지고, 도장은 점수로', () => {
  const open = Object.keys(SCHOOL_SUBJECTS).filter((k) => SCHOOL_SUBJECTS[k].open);
  const t = schoolTimetable('2026-12-03');
  assert.equal(t.length, Math.min(open.length, SCHOOL.periods));
  assert.ok(t.every((id) => SCHOOL_SUBJECTS[id].open));
  assert.deepEqual(schoolTimetable('2026-12-03'), t, '같은 날은 같은 시간표');
  assert.deepEqual([0, 59, 60, 84, 85, 100].map((n) => schoolStamp(n).id), ['try', 'try', 'good', 'good', 'great', 'great']);
  assert.equal(schoolLevel(0).level, 1);
  assert.equal(schoolLevel(SCHOOL.xp[4]).level, 5);
});

test('음악 수업: 점수는 논 시간만큼만, 시간표 과목은 1.5배, 금색 음표로 개인기 배우기', () => {
  const { game, school, userId, advance } = setup();
  const v = school.view(userId);
  assert.ok(v.timetable.some((p) => p.subject === 'music'));
  assert.ok(v.target, '배울 개인기가 있어요');
  const coins0 = game.getUser(userId).coins;
  const a = school.start(userId, 'music');
  assert.equal(a.inTimetable, true);
  assert.equal(a.target, v.target);
  advance(15_000); // 15초 → 최대 50점
  const r = school.finish(userId, a.lessonId, { score: 100, targetHits: 2 });
  assert.equal(r.score, 50);
  assert.equal(r.stamp, 'try');
  assert.equal(r.boosted, true);
  assert.equal(r.coins, Math.round(5 * SCHOOL.coinsPer10 * SCHOOL.timetableBoost) + (r.day.complete ? SCHOOL.dayCoins : 0));
  assert.equal(game.getUser(userId).coins, coins0 + r.coins);
  assert.equal(r.trick.progress, 2);
  assert.equal(r.learned, null);
  assert.throws(() => school.finish(userId, a.lessonId, { score: 10 }), /이미 끝난/);

  // 두 번째: 오래 놀면 100점까지, 시간표 보너스는 그날 처음만
  const b = school.start(userId, 'music');
  assert.equal(b.inTimetable, false);
  advance(40_000);
  const r2 = school.finish(userId, b.lessonId, { score: 95, targetHits: 99 });
  assert.equal(r2.score, 95);
  assert.equal(r2.stamp, 'great');
  assert.equal(r2.boosted, false);
  assert.equal(r2.coins, Math.round(9.5 * SCHOOL.coinsPer10) + SCHOOL.greatCoins);
  assert.equal(r2.day.dayCoins, 0, '하교 보너스는 하루 한 번');
  assert.equal(r2.learned, v.target, '진행도가 차면 바로 배워요');
  assert.ok(game.loadDog(userId).tricks.includes(v.target));
  assert.equal(school.view(userId).subjects.music.best, 95);
});

test('0점으로 그만두면 횟수를 돌려받고, 하루 수업은 예전 훈련과 합쳐서 셈', () => {
  const { game, school, userId, advance } = setup();
  const a = school.start(userId, 'music');
  assert.equal(school.view(userId).left, SCHOOL.dailyLimit - 1);
  advance(3000);
  assert.equal(school.finish(userId, a.lessonId, { score: 0, quit: true }).refunded, true);
  assert.equal(school.view(userId).left, SCHOOL.dailyLimit);
  game.startTraining(userId, { course: 'agility' });
  assert.equal(school.view(userId).left, SCHOOL.dailyLimit - 1);
  assert.throws(() => school.start(userId, 'nope'), /그런 과목/);
  const closed = Object.keys(SCHOOL_SUBJECTS).find((k) => !SCHOOL_SUBJECTS[k].open);
  if (closed) assert.throws(() => school.start(userId, closed), /곧 열려요/);
});

test('시간표를 다 들으면 하교 보너스, 다음 날은 새 시간표', () => {
  const { school, userId, advance, now } = setup();
  const table = schoolTimetable(kstDate(now()));
  let last = null;
  for (const id of table) {
    const s = school.start(userId, id);
    advance(35_000);
    last = school.finish(userId, s.lessonId, { score: 70 });
  }
  assert.equal(last.day.complete, true);
  assert.equal(last.day.dayCoins, SCHOOL.dayCoins);
  assert.equal(school.view(userId).dayDone, true);
  advance(24 * 3600_000);
  assert.equal(school.view(userId).dayDone, false);
  assert.ok(school.view(userId).timetable.every((p) => p.stamp === null));
});
