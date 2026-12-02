import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.js';
import { Game } from '../server/game.js';
import { Auth } from '../server/auth.js';
import { runnerLevel, runnerMaps, runnerEnergy, useRunnerEnergy } from '../shared/rules.js';
import { RUNNER } from '../shared/data.js';

test('멍뭉런 레벨 곡선과 맵 열리는 조건', () => {
  assert.equal(runnerLevel(0).level, 1);
  assert.equal(runnerLevel(149).level, 1);
  assert.equal(runnerLevel(150).level, 2);
  assert.ok(runnerLevel(100000).level > 20, '끝없이 올라가요');
  assert.deepEqual(runnerMaps({}), ['meadow']);
  assert.deepEqual(runnerMaps({ xp: 400 }), ['meadow', 'beach'], '많이 하면 (런 Lv3)');
  assert.deepEqual(runnerMaps({ best: 200 }), ['meadow', 'beach', 'snow'], '잘하면 (최고 기록)');
});

test('멍뭉런을 하면 런 경험치가 쌓이고, 새 맵이 열리면 알려 줘요', () => {
  let now = Date.UTC(2026, 8, 27, 3);
  const db = openDb(':memory:');
  const game = new Game(db, { now: () => now, rng: () => 0 });
  const auth = new Auth(db, { now: () => now });
  const { userId } = auth.signup('달리기', '1234');
  game.createDog(userId, { name: '콩', breed: 'corgi', personality: 'hyper' });
  const play = (score) => {
    const { gameId } = game.startMinigame(userId, 'run');
    now += 30_000;
    return game.finishMinigame(userId, gameId, score).events;
  };
  let ev = play(50);
  assert.equal(game.getUser(userId).runner.xp, RUNNER.xpPerRun + 50);
  assert.ok(!ev.some((e) => e.type === 'runMap'));
  ev = play(120); // 최고 기록 120 → 바닷가
  assert.ok(ev.some((e) => e.type === 'runLevel' && e.level === 2));
  assert.deepEqual(ev.filter((e) => e.type === 'runMap').map((e) => e.map), ['beach']);
  const r = game.getUser(userId).runner;
  assert.deepEqual([r.best, r.plays], [120, 2]);
});

test('멍뭉런 출발 아이템은 코인으로 사고, 달린 거리만큼 보물 상자를 받아요', async () => {
  const { RUN_BOOSTERS, RUN_CHESTS } = await import('../shared/data.js');
  let now = Date.UTC(2026, 8, 27, 3);
  const db = openDb(':memory:');
  const game = new Game(db, { now: () => now, rng: () => 0.1 });
  const auth = new Auth(db, { now: () => now });
  const { userId } = auth.signup('부스터', '1234');
  game.createDog(userId, { name: '콩', breed: 'corgi', personality: 'hyper' });
  const coins0 = game.getUser(userId).coins;
  const s = game.startMinigame(userId, 'run', { boosters: ['hp', 'magnet', 'hp', 'nope'] });
  assert.deepEqual(s.boosters, ['hp', 'magnet']);
  assert.equal(game.getUser(userId).coins, coins0 - RUN_BOOSTERS.hp.price - RUN_BOOSTERS.magnet.price);
  db.prepare('UPDATE users SET coins = 0 WHERE id = ?').run(userId);
  assert.throws(() => game.startMinigame(userId, 'run', { boosters: ['dash'] }), /부족/);
  // 60초 동안 1300m → 상자 2개 (거리는 1초에 26m까지만 인정)
  now += 60_000;
  const r = game.finishMinigame(userId, s.gameId, 40, { dist: 1300 });
  assert.equal(r.dist, 1300);
  assert.equal(r.chests.length, Math.floor(1300 / RUN_CHESTS.everyM));
  assert.equal(game.getUser(userId).runner.bestDist, 1300);
  const s2 = game.startMinigame(userId, 'run');
  now += 10_000;
  const r2 = game.finishMinigame(userId, s2.gameId, 10, { dist: 99999 });
  assert.equal(r2.dist, 10 * RUN_CHESTS.maxSpeedM, '너무 먼 거리는 인정하지 않아요');
  assert.equal(r2.chests.length, 0);
});

test('멍뭉런 이어 달리기: 천사 날개면 첫 번째 공짜, 그다음은 코인, 한 판에 두 번까지', async () => {
  const { RUN_BOOSTERS, RUN_REVIVE } = await import('../shared/data.js');
  const now = Date.UTC(2026, 8, 27, 3);
  const db = openDb(':memory:');
  const game = new Game(db, { now: () => now, rng: () => 0.5 });
  const auth = new Auth(db, { now: () => now });
  const { userId } = auth.signup('이어달리기', '1234');
  game.createDog(userId, { name: '콩', breed: 'corgi', personality: 'hyper' });
  db.prepare('UPDATE users SET coins = 200 WHERE id = ?').run(userId);
  const s = game.startMinigame(userId, 'run', { boosters: ['revive'] });
  assert.equal(game.getUser(userId).coins, 200 - RUN_BOOSTERS.revive.price);
  const a = game.reviveRun(userId, s.gameId);
  assert.equal(a.free, true); assert.equal(a.cost, 0);
  const b = game.reviveRun(userId, s.gameId);
  assert.equal(b.cost, RUN_REVIVE.prices[1]);
  assert.throws(() => game.reviveRun(userId, s.gameId), /더 이어/);
  // 날개가 없으면 첫 번째부터 코인
  const s2 = game.startMinigame(userId, 'run');
  const c = game.reviveRun(userId, s2.gameId);
  assert.equal(c.cost, RUN_REVIVE.prices[0]);
  db.prepare('UPDATE users SET coins = 0 WHERE id = ?').run(userId);
  assert.throws(() => game.reviveRun(userId, s2.gameId), /부족/);
});

test('멍뭉런 체력: 하루 5판, 1시간마다 1판 충전, 다음 날이면 가득', () => {
  let now = Date.UTC(2026, 8, 27, 3); // 한국 시간 낮 12시
  const db = openDb(':memory:');
  const game = new Game(db, { now: () => now, rng: () => 0 });
  const auth = new Auth(db, { now: () => now });
  const { userId } = auth.signup('체력', '1234');
  game.createDog(userId, { name: '콩', breed: 'corgi', personality: 'hyper' });
  const play = () => { const { gameId } = game.startMinigame(userId, 'run'); now += 30_000; game.finishMinigame(userId, gameId, 10); };
  for (let i = 0; i < RUNNER.energy.max; i++) play();
  assert.equal(runnerEnergy(game.getUser(userId).runner, now).n, 0);
  assert.throws(() => game.startMinigame(userId, 'run'), /지쳤어요/, '체력이 없으면 못 달려요');
  // 간식 받기는 따로 (체력과 상관없이)
  assert.doesNotThrow(() => game.startMinigame(userId, 'catch'));
  now += RUNNER.energy.regenMs; // 1시간 뒤 1판 충전
  assert.equal(runnerEnergy(game.getUser(userId).runner, now).n, 1);
  play();
  assert.throws(() => game.startMinigame(userId, 'run'), /지쳤어요/);
  now = Date.UTC(2026, 8, 27, 16); // 한국 날짜가 바뀌면 (새벽 1시) 가득
  assert.equal(runnerEnergy(game.getUser(userId).runner, now).n, RUNNER.energy.max);
  assert.doesNotThrow(() => game.startMinigame(userId, 'run'));
});

test('멍뭉런 체력 계산: 처음엔 가득, 쓰면 그때부터 충전 시계', () => {
  const now = Date.UTC(2026, 8, 27, 3);
  assert.deepEqual(runnerEnergy({}, now), { n: 5, max: 5, at: now, nextAt: null });
  const used = useRunnerEnergy({}, now);
  assert.equal(used.n, 4);
  const e = runnerEnergy({ energy: used }, now + 30 * 60_000);
  assert.equal(e.n, 4);
  assert.equal(e.nextAt, now + RUNNER.energy.regenMs);
  assert.equal(runnerEnergy({ energy: used }, now + RUNNER.energy.regenMs).n, 5);
  assert.equal(useRunnerEnergy({ energy: { ...used, n: 0, at: now } }, now + 1000), null);
  assert.ok(RUNNER.finishM > 0 && RUNNER.finishBonus > 0, '결승선이 있어요');
});
