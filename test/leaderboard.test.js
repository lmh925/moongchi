import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.js';
import { Game } from '../server/game.js';
import { Auth } from '../server/auth.js';
import { Friends } from '../server/friends.js';
import { Safety } from '../server/safety.js';
import { Progress } from '../server/progress.js';
import { Leaderboard, weekKey } from '../server/leaderboard.js';
import { LEADERBOARD, CONTEST } from '../shared/data.js';

const DAY = 24 * 3600_000;

function setup() {
  let now = Date.UTC(2026, 8, 23, 3); // 2026-09-23 수요일 정오 (한국)
  const clock = { now: () => now, advance: (ms) => { now += ms; } };
  const db = openDb(':memory:');
  const game = new Game(db, { now: clock.now, rng: () => 0 });
  const auth = new Auth(db, { now: clock.now });
  const friends = new Friends(db, game);
  const safety = new Safety(db, { now: clock.now });
  const progress = new Progress(db, { game, friends, rng: () => 0 });
  game.progress = progress;
  const lb = new Leaderboard(db, { game, friends, safety, progress });
  const user = (nick) => {
    const { userId } = auth.signup(nick, '1234');
    game.createDog(userId, { name: `${nick}멍`, breed: 'corgi', personality: 'sweet' });
    return userId;
  };
  const befriend = (a, b) => {
    friends.request(a, game.getUser(b).friendCode);
    friends.respond(b, friends.list(b).incoming[0].id, true);
  };
  return { db, lb, clock, user, befriend, safety, progress };
}

test('이번 주는 한국 시간 월요일부터 시작해요', () => {
  assert.equal(weekKey(Date.UTC(2026, 8, 23, 3)), '2026-09-21');
  assert.equal(weekKey(Date.UTC(2026, 8, 20, 14, 59)), '2026-09-14'); // 일요일 밤 11:59 (한국)
  assert.equal(weekKey(Date.UTC(2026, 8, 20, 15, 0)), '2026-09-21'); // 월요일 0시 (한국)
});

test('최고 기록만 남고, 랭킹은 친구끼리만 보여요 (전체 공개 순위 없음)', () => {
  const { lb, user, befriend } = setup();
  const a = user('가람'); const b = user('나래'); const c = user('다온');
  befriend(a, b);
  assert.equal(lb.submit(a, 'run', 0), null);
  let r = lb.submit(a, 'run', 30);
  assert.deepEqual([r.best, r.newBest], [30, true]);
  r = lb.submit(a, 'run', 12);
  assert.deepEqual([r.best, r.newBest], [30, false], '낮은 점수는 기록을 덮지 않아요');
  lb.submit(b, 'run', 40);
  lb.submit(c, 'run', 50);
  const board = lb.board(a, 'run', 'all'); // 전체를 달라고 해도 친구만
  assert.deepEqual(board.entries.map((e) => e.nickname), ['나래', '가람']);
  assert.equal(board.entries[1].me, true);
  assert.equal(board.entries[0].dog.name, '나래멍');
  assert.deepEqual(board.mine, { score: 30 });
  assert.equal(lb.board(a, 'catch').entries.length, 0, '놀이마다 따로');
  assert.throws(() => lb.board(a, 'nope'));
});

test('대회 등급: 목표 점수를 넘으면 누구나 올라가고, 내려가지 않고, 오를 때마다 선물', () => {
  const { lb, user, db } = setup();
  const a = user('등급이');
  const coins0 = db.prepare('SELECT coins FROM users WHERE id = ?').get(a).coins;
  const [bronze, silver, gold] = CONTEST.targets.run;
  let r = lb.submit(a, 'run', bronze - 1);
  assert.equal(r.tier, 0);
  assert.equal(r.next.target, bronze);
  r = lb.submit(a, 'run', gold); // 한 번에 두 등급 넘게
  assert.equal(r.tier, 3);
  assert.deepEqual(r.promoted.map((p) => p.name), ['동', '은', '금']);
  assert.ok(r.events.some((e) => e.type === 'contestUp'));
  const coins = db.prepare('SELECT coins, gacha_tickets AS t FROM users WHERE id = ?').get(a);
  assert.equal(coins.coins, coins0 + CONTEST.tiers[1].coins + CONTEST.tiers[2].coins + CONTEST.tiers[3].coins);
  assert.equal(coins.t, CONTEST.tiers[3].tickets);
  r = lb.submit(a, 'run', silver); // 낮은 점수여도 등급은 그대로
  assert.equal(r.tier, 3);
  assert.equal(r.promoted.length, 0);
  assert.equal(lb.tiers(a).run.tier, 3);
  assert.equal(lb.tiers(a).catch.tier, 0, '놀이마다 따로');
});

test('다음 주에는 기록이 새로 시작하고, 1~3등 선물은 더 주지 않아요', () => {
  const { lb, user, clock, progress } = setup();
  const ids = ['하나', '두리'].map(user);
  ids.forEach((id, i) => lb.submit(id, 'catch', 100 - i));
  clock.advance(7 * DAY);
  assert.equal(lb.board(ids[0], 'catch').entries.length, 0, '새 주는 비어 있어요');
  assert.equal(lb.rewardLastWeek(ids[0]).length, 0);
  assert.equal(progress.listMail(ids[0]).filter((m) => m.from === '멍뭉 운동회').length, 0);
  assert.equal(lb.tiers(ids[0]).catch.tier, 4, '등급은 다음 주에도 그대로');
});

test('합동 줄넘기 콤보는 논 시간만큼만 인정해요', () => {
  const { lb, user, clock } = setup();
  const a = user('줄넘기');
  const { ropeId } = lb.ropeStart(a);
  clock.advance(9000); // 9초 → 최대 10콤보
  assert.equal(lb.ropeFinish(a, ropeId, 999).best, 10);
  assert.throws(() => lb.ropeFinish(a, ropeId, 5), /이미 끝난/);
  const two = lb.ropeStart(a);
  clock.advance(60_000);
  const r = lb.ropeFinish(a, two.ropeId, 25);
  assert.deepEqual([r.best, r.newBest, r.game], [25, true, 'rope']);
});

test('대회 등급이 생기기 전 기록으로 처음 등급을 정해요', () => {
  const { lb, user, db } = setup();
  const a = user('옛날이');
  db.prepare("INSERT INTO scores (user_id, game, week, best, dog, updated_at) VALUES (?, 'run', '2026-09-07', ?, 'null', 0)").run(a, CONTEST.targets.run[1]);
  assert.equal(lb.tiers(a).run.tier, 2);
  const coins = db.prepare('SELECT coins FROM users WHERE id = ?').get(a).coins;
  const r = lb.submit(a, 'run', 1);
  assert.equal(r.tier, 2);
  assert.equal(r.promoted.length, 0, '예전 기록은 선물 없이 등급만');
  assert.equal(db.prepare('SELECT coins FROM users WHERE id = ?').get(a).coins, coins);
});
