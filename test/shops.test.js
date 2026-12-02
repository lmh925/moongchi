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

test('바리스타 직접 영업: 손님마다 만족도·난이도, 걸린 시간만큼 인정, 어려운 주문·높은 레벨·콤보일수록 팁이 커요', () => {
  const { db, game, shops, userId, advance } = setup();
  db.prepare('UPDATE dogs SET exp = 100, level = 3 WHERE user_id = ?').run(userId);
  shops.open(userId);
  const S = SHOPS.cafe.serve;
  const perfect = (tier) => Array.from({ length: S.customers }, () => ({ score: 100, tier }));
  // 너무 빨리 끝내면 시간만큼만 인정
  let st = shops.serveStart(userId);
  assert.equal(st.maxTier, 1, '레벨 1은 쉬운 주문만');
  advance(S.minMsPerCustomer * 2);
  let r = shops.serveFinish(userId, st.serveId, perfect(1));
  assert.equal(r.served, 2);
  assert.throws(() => shops.serveFinish(userId, st.serveId, []), /이미 끝난/);
  const setXp = (xp) => {
    const v = JSON.parse(db.prepare('SELECT shops FROM users WHERE id = ?').get(userId).shops);
    v.jobs.barista = xp; v.day = { date: null, serves: 0 };
    db.prepare('UPDATE users SET shops = ? WHERE id = ?').run(JSON.stringify(v), userId);
  };
  // 레벨 1인데 특별 주문(3)을 보내도 쉬운 주문으로만 쳐요
  setXp(0);
  st = shops.serveStart(userId); advance(S.minMsPerCustomer * S.customers);
  const easy = shops.serveFinish(userId, st.serveId, perfect(3));
  setXp(0);
  st = shops.serveStart(userId); advance(S.minMsPerCustomer * S.customers);
  const easy2 = shops.serveFinish(userId, st.serveId, perfect(1));
  assert.equal(easy.tips, easy2.tips, '레벨보다 어려운 난이도는 인정 안 해요');
  assert.equal(easy.stars, 3);
  assert.ok(easy.bestCombo >= S.customers);
  // 레벨이 높으면 같은 결과라도 팁이 더 커요 (레벨 보너스 + 더 어려운 주문)
  setXp(200);
  st = shops.serveStart(userId); assert.equal(st.maxTier, 3);
  advance(S.minMsPerCustomer * S.customers);
  const hard = shops.serveFinish(userId, st.serveId, perfect(3));
  assert.ok(hard.tips > easy2.tips * 2, `어려울수록 보상이 커요 (${hard.tips} > ${easy2.tips})`);
  // 만족도가 낮으면 별·팁도 줄어요, 하루 5판 넘으면 연습
  st = shops.serveStart(userId); advance(S.minMsPerCustomer * S.customers);
  const meh = shops.serveFinish(userId, st.serveId, Array.from({ length: S.customers }, () => ({ score: 50, tier: 3 })));
  assert.equal(meh.stars, 0);
  assert.ok(meh.tips < hard.tips);
  for (let i = 0; i < 3; i++) { st = shops.serveStart(userId); advance(60_000); shops.serveFinish(userId, st.serveId, perfect(1)); }
  st = shops.serveStart(userId); advance(60_000);
  r = shops.serveFinish(userId, st.serveId, perfect(1));
  assert.equal(r.rewarded, false);
  assert.equal(r.tips, 0);
  assert.equal(jobLevel('barista', 20).level, 2);
});
