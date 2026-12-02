import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.js';
import { Game } from '../server/game.js';
import { Auth } from '../server/auth.js';
import { Shops, jobLevel } from '../server/shops.js';
import { SHOPS } from '../shared/data.js';

function setup() {
  let now = Date.UTC(2026, 11, 2, 3);
  const db = openDb(':memory:');
  const game = new Game(db, { now: () => now, rng: () => 0 });
  const auth = new Auth(db, { now: () => now });
  const shops = new Shops(db, { game });
  const { userId } = auth.signup('사장님', '1234');
  game.createDog(userId, { name: '콩', breed: 'corgi', personality: 'sweet' });
  return { db, game, shops, userId, advance: (ms) => { now += ms; } };
}

test('카페 타이쿤: Lv2부터 열고, 꺼 둔 동안 손님·매출이 쌓이고(8시간까지), 정산하면 코인', () => {
  const { db, game, shops, userId, advance } = setup();
  assert.throws(() => shops.open(userId), /Lv 2/);
  db.prepare('UPDATE dogs SET exp = 100, level = 3 WHERE user_id = ?').run(userId);
  shops.open(userId);
  assert.throws(() => shops.collect(userId), /손님이 오는 중/);
  advance(2 * 3600_000);
  const I = SHOPS.cafe.idle;
  let v = shops.view(userId).cafe;
  assert.equal(v.guests, I.baseGuests * 2);
  assert.equal(v.bank, I.baseGuests * 2 * I.baseCoins);
  const coins0 = game.getUser(userId).coins;
  const r = shops.collect(userId);
  assert.equal(game.getUser(userId).coins, coins0 + r.coins);
  advance(30 * 3600_000); // 오래 꺼 둬도 8시간분까지만
  v = shops.view(userId).cafe;
  assert.equal(v.guests, I.baseGuests * I.maxHours);
  assert.equal(v.full, true);
});

test('카페 업그레이드: 코인으로 테이블을 늘리면 손님이 더 와요, 최고 단계까지', () => {
  const { db, game, shops, userId, advance } = setup();
  db.prepare('UPDATE dogs SET exp = 100, level = 3 WHERE user_id = ?').run(userId);
  db.prepare('UPDATE users SET coins = 5000 WHERE id = ?').run(userId);
  shops.open(userId);
  const r = shops.upgrade(userId, 'tables');
  assert.equal(r.level, 2);
  assert.equal(game.getUser(userId).coins, 5000 - SHOPS.cafe.upgrades.tables.cost[1]);
  advance(3600_000);
  assert.equal(shops.view(userId).cafe.guests, SHOPS.cafe.idle.baseGuests + SHOPS.cafe.idle.guestsPerTable);
  for (let i = 2; i < SHOPS.cafe.upgrades.tables.max; i++) shops.upgrade(userId, 'tables');
  assert.throws(() => shops.upgrade(userId, 'tables'), /최고 단계/);
  assert.equal(shops.view(userId).cafe.menu.length, SHOPS.cafe.serve.menuByTables[4]);
  db.prepare('UPDATE users SET coins = 0 WHERE id = ?').run(userId);
  assert.throws(() => shops.upgrade(userId, 'kitchen'), /부족/);
});

test('바리스타 직접 영업: 걸린 시간만큼만 인정, 별·팁·직업 경험치, 하루 5판까지 보상', () => {
  const { db, game, shops, userId, advance } = setup();
  db.prepare('UPDATE dogs SET exp = 100, level = 3 WHERE user_id = ?').run(userId);
  shops.open(userId);
  const S = SHOPS.cafe.serve;
  let st = shops.serveStart(userId);
  advance(5000);
  let r = shops.serveFinish(userId, st.serveId, 999);
  assert.equal(r.served, Math.floor(5000 / S.minMsPerServe), '말이 안 되는 숫자는 줄여요');
  assert.throws(() => shops.serveFinish(userId, st.serveId, 1), /이미 끝난/);
  st = shops.serveStart(userId);
  advance(S.seconds * 1000);
  const coins = game.getUser(userId).coins;
  r = shops.serveFinish(userId, st.serveId, S.stars[2]);
  assert.equal(r.stars, 3);
  assert.equal(r.tips, S.stars[2] * S.tipPerServe + S.starCoins[3]);
  assert.equal(game.getUser(userId).coins, coins + r.tips);
  assert.ok(r.job.level >= 1);
  assert.equal(jobLevel('barista', 20).level, 2);
  for (let i = 0; i < 3; i++) { st = shops.serveStart(userId); advance(60_000); shops.serveFinish(userId, st.serveId, 10); }
  st = shops.serveStart(userId); advance(60_000);
  r = shops.serveFinish(userId, st.serveId, 10);
  assert.equal(r.rewarded, false, '6번째부터는 보상 없이 연습');
  assert.equal(r.tips, 0);
});
