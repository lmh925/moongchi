import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.js';
import { Game } from '../server/game.js';
import { Auth } from '../server/auth.js';
import { Forest } from '../server/forest.js';
import { FOREST } from '../shared/data.js';
import { forestFloor, forestStats, forestStarts } from '../shared/rules.js';

function setup() {
  let now = Date.UTC(2026, 11, 2, 3);
  const db = openDb(':memory:');
  const game = new Game(db, { now: () => now, rng: () => 0 });
  const auth = new Auth(db, { now: () => now });
  const forest = new Forest(db, { game });
  const { userId } = auth.signup('탐험가', '1234');
  game.createDog(userId, { name: '콩', breed: 'corgi', personality: 'sweet' });
  return { db, game, forest, userId, advance: (ms) => { now += ms; } };
}
const lv = (db, userId, level) => db.prepare('UPDATE dogs SET exp = 99999, level = ? WHERE user_id = ?').run(level, userId);

test('탐험 숲 규칙: 층마다 몬스터 수, 재능 능력치, 체크포인트', () => {
  assert.equal(forestFloor(0, 1).count, 3);
  assert.ok(forestFloor(2, 9).count > forestFloor(0, 9).count);
  assert.deepEqual(forestFloor(0, 10), { count: 2, boss: true });
  assert.equal(forestStats({}).hearts, 3);
  assert.equal(forestStats({ strong: 9999 }).hearts, 5);
  assert.ok(forestStats({ smart: 9999 }).cooldown < 1);
  assert.deepEqual(forestStarts(0), [1]);
  assert.deepEqual(forestStarts(7), [1, 6]);
  assert.deepEqual(forestStarts(10), [1, 6]);
});

test('탐험 숲: Lv10부터, 첫 구역만 열려 있고, 체크포인트 전에는 1층부터', () => {
  const { db, forest, userId } = setup();
  assert.throws(() => forest.start(userId, 'woods'), /Lv 10/);
  lv(db, userId, 10);
  const v = forest.view(userId);
  assert.equal(v.unlocked, true);
  assert.deepEqual(v.zones.map((z) => z.open), [true, false, false]);
  assert.throws(() => forest.start(userId, 'cave'), /보스를 먼저/);
  assert.throws(() => forest.start(userId, 'woods', 6), /시작할 수 없어요/);
  assert.throws(() => forest.start(userId, 'nope'), /없는 곳/);
});

test('탐험 숲 끝: 걸린 시간·나올 수 있는 몬스터·구역 몬스터·코인 한도 안에서만 인정, 도감·최고 층·보상', () => {
  const { db, game, forest, userId, advance } = setup();
  lv(db, userId, 10);
  let st = forest.start(userId, 'woods');
  assert.equal(st.rewarded, true);
  advance(FOREST.minMsPerFloor * 3);
  const coins0 = game.getUser(userId).coins;
  let r = forest.finish(userId, st.runId, { floors: 10, friends: { dust: 100, golem: 3 }, coins: 99999, treasures: 9, boss: true });
  assert.equal(r.floors, 3, '시간만큼만 층을 인정해요');
  assert.equal(r.boss, false);
  const cap = [1, 2, 3, 4].reduce((a, f) => a + forestFloor(0, f).count, 0);
  assert.equal(r.friends.dust, cap, '나올 수 있는 만큼만');
  assert.equal(r.friends.golem, undefined, '다른 구역 몬스터는 안 돼요');
  assert.ok(r.coins > 0 && r.coins < 99999);
  assert.equal(game.getUser(userId).coins, coins0 + r.coins);
  assert.equal(r.newBest, 3);
  assert.equal(r.exp, 3 * FOREST.expPerFloor);
  assert.equal(r.view.codex.dust, cap);
  assert.throws(() => forest.finish(userId, st.runId, {}), /이미 끝난/);
  // 5층을 깨면 6층부터 시작 가능, 10층 보스를 이기면 다음 구역이 열려요
  st = forest.start(userId, 'woods'); advance(FOREST.minMsPerFloor * 10);
  r = forest.finish(userId, st.runId, { floors: 10, friends: { squirrel: 5 }, coins: 10, boss: true });
  assert.equal(r.boss, true);
  assert.equal(r.firstBoss, true);
  assert.equal(r.friends.raccoon, 1);
  assert.equal(r.nextZone, '버섯 동굴');
  assert.deepEqual(r.view.zones.find((z) => z.id === 'woods').starts, [1, 6]);
  assert.equal(r.view.zones[1].open, true);
  // 6층부터 시작해서 5층을 깨면 보스 층까지
  st = forest.start(userId, 'woods', 6); advance(FOREST.minMsPerFloor * 10);
  r = forest.finish(userId, st.runId, { floors: 9, boss: true });
  assert.equal(r.floors, 5);
  assert.equal(r.boss, true);
  assert.equal(r.firstBoss, false);
});

test('탐험 숲: 하루 3판까지 보상, 그다음은 연습 (코인·경험치 없음, 도감은 모여요)', () => {
  const { db, forest, userId, advance } = setup();
  lv(db, userId, 10);
  for (let i = 0; i < FOREST.dailyRuns; i++) { const st = forest.start(userId, 'woods'); forest.finish(userId, st.runId, {}); }
  const st = forest.start(userId, 'woods');
  assert.equal(st.rewarded, false);
  assert.equal(st.runsLeft, 0);
  advance(FOREST.minMsPerFloor * 2);
  const r = forest.finish(userId, st.runId, { floors: 2, friends: { dust: 2 }, coins: 5 });
  assert.equal(r.coins, 0);
  assert.equal(r.exp, 0);
  assert.equal(r.view.codex.dust, 2);
  advance(24 * 3600_000);
  assert.equal(forest.view(userId).runsLeft, FOREST.dailyRuns);
});
