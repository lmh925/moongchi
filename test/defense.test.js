import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.js';
import { Game } from '../server/game.js';
import { Auth } from '../server/auth.js';
import { Defense } from '../server/defense.js';
import { Friends } from '../server/friends.js';
import { Bonds } from '../server/bonds.js';
import { Progress } from '../server/progress.js';
import { DEFENSE } from '../shared/data.js';
import { defenseStage, defenseMonsterCap, defenseStars, defenseTowersFor, DEFENSE_STAGES } from '../shared/rules.js';

function setup() {
  let now = Date.UTC(2026, 11, 2, 3);
  const db = openDb(':memory:');
  const game = new Game(db, { now: () => now, rng: () => 0 });
  const auth = new Auth(db, { now: () => now });
  const defense = new Defense(db, { game });
  const { userId } = auth.signup('수비대장', '1234');
  game.createDog(userId, { name: '콩', breed: 'corgi', personality: 'sweet' });
  db.prepare('UPDATE dogs SET exp = 99999, level = 5 WHERE user_id = ?').run(userId);
  return { db, game, defense, userId, advance: (ms) => { now += ms; } };
}

test('디펜스 규칙: 30스테이지, 맵 길이 맵 안에, 뒤로 갈수록 웨이브·몬스터·체력이 늘고 10번째는 보스', () => {
  assert.equal(DEFENSE_STAGES, 30);
  for (const [id, m] of Object.entries(DEFENSE.maps)) {
    for (const path of m.paths) for (let i = 1; i < path.length; i++) {
      const [a, b] = [path[i - 1], path[i]];
      assert.ok(a[0] === b[0] || a[1] === b[1], `${id}: 길은 가로·세로로만`);
    }
  }
  const s1 = defenseStage(1); const s9 = defenseStage(9); const s10 = defenseStage(10); const s25 = defenseStage(25);
  assert.equal(s1.waves.length, 6);
  assert.ok(s9.waves.length > s1.waves.length);
  assert.equal(s10.boss, true);
  assert.ok(s10.waves.at(-1).groups.some((g) => g.id === 'raccoon'));
  assert.ok(s25.waves[0].hp > s1.waves[0].hp);
  assert.ok(defenseMonsterCap(s10, 3) < defenseMonsterCap(s10, 6));
  assert.deepEqual([0, 1, 9, 10, 17, 18, 20].map(defenseStars), [0, 1, 1, 2, 2, 3, 3]);
  assert.deepEqual(defenseTowersFor(1), ['pomeranian', 'corgi']);
  assert.ok(defenseTowersFor(14).includes('jindo_hwang'));
});

test('디펜스: Lv3부터, 깬 다음 스테이지까지만 열리고, 별·시간·몬스터 수를 검사해요', () => {
  const { db, game, defense, userId, advance } = setup();
  db.prepare('UPDATE dogs SET level = 2 WHERE user_id = ?').run(userId);
  assert.throws(() => defense.start(userId, 1), /Lv 3/);
  db.prepare('UPDATE dogs SET level = 5 WHERE user_id = ?').run(userId);
  assert.throws(() => defense.start(userId, 2), /앞 스테이지/);
  // 너무 빨리 끝내면 웨이브를 다 인정하지 않아서 못 깬 판
  let st = defense.start(userId, 1);
  advance(DEFENSE.minMsPerWave * 2);
  let r = defense.finish(userId, st.runId, { waves: 6, lives: 20, friends: { squirrel: 999, golem: 2 } });
  assert.equal(r.waves, 2);
  assert.equal(r.cleared, false);
  assert.equal(r.stars, 0);
  assert.equal(r.friends.golem, undefined, '다른 지역 몬스터는 안 돼요');
  assert.equal(r.friends.squirrel, defenseMonsterCap(defenseStage(1), 3));
  assert.throws(() => defense.finish(userId, st.runId, {}), /이미 끝난/);
  // 제대로 깨면 별 + 처음 별 보너스, 다음 스테이지가 열려요
  st = defense.start(userId, 1);
  advance(60_000 * 5);
  const c0 = game.getUser(userId).coins;
  r = defense.finish(userId, st.runId, { waves: 6, lives: 12 });
  assert.equal(r.cleared, true);
  assert.equal(r.stars, 2);
  assert.equal(r.newStars, 2);
  assert.equal(r.bonus, 2 * DEFENSE.reward.starFirst);
  assert.equal(game.getUser(userId).coins, c0 + r.coins);
  assert.equal(r.next, 2);
  assert.equal(r.view.maxOpen, 2);
  // 같은 스테이지 별 3개: 새 별 1개만 보너스
  st = defense.start(userId, 1); advance(60_000 * 5);
  r = defense.finish(userId, st.runId, { waves: 6, lives: 99 });
  assert.equal(r.lives, DEFENSE.lives);
  assert.equal(r.stars, 3);
  assert.equal(r.newStars, 1);
  assert.equal(r.next, null);
});

test('디펜스: 하루 5판까지 코인·경험치, 그다음은 처음 별 보너스만', () => {
  const { defense, userId, advance } = setup();
  for (let i = 0; i < DEFENSE.dailyRewarded; i++) { const st = defense.start(userId, 1); defense.finish(userId, st.runId, {}); }
  const st = defense.start(userId, 1);
  assert.equal(st.rewarded, false);
  advance(60_000 * 5);
  const r = defense.finish(userId, st.runId, { waves: 6, lives: 20 });
  assert.equal(r.play, 0);
  assert.equal(r.exp, 0);
  assert.equal(r.bonus, 3 * DEFENSE.reward.starFirst, '처음 별은 연습 판이어도 받아요');
});

test('📣 친구 강아지 부르기: 친구만, 같은 친구는 하루 한 번, 견종 기술·레벨 힘, 깨면 친구에게 고마움 편지·친밀도', () => {
  let now = Date.UTC(2026, 11, 2, 3);
  const db = openDb(':memory:');
  const game = new Game(db, { now: () => now, rng: () => 0 });
  const auth = new Auth(db, { now: () => now });
  const friends = new Friends(db, game);
  const progress = new Progress(db, { game, friends });
  game.progress = progress;
  const bonds = new Bonds(db, { now: () => now });
  const defense = new Defense(db, { game, friends, bonds });
  const me = auth.signup('부르는아이', '1234').userId;
  const pal = auth.signup('도와줄친구', '1234').userId;
  const stranger = auth.signup('모르는아이', '1234').userId;
  game.createDog(me, { name: '콩', breed: 'corgi', personality: 'sweet' });
  game.createDog(pal, { name: '키리', breed: 'border_collie', personality: 'sweet' });
  game.createDog(stranger, { name: '몰라', breed: 'shiba', personality: 'sweet' });
  db.prepare('UPDATE dogs SET exp = 99999, level = 5').run();
  for (const [a, b] of [[me, pal], [pal, me]]) db.prepare("INSERT INTO friendships (user_id, friend_id, created_at, kind) VALUES (?, ?, ?, 'code')").run(a, b, now);
  const list = defense.helpers(me);
  assert.equal(list.length, 1);
  assert.equal(list[0].nickname, '도와줄친구');
  assert.equal(list[0].tower, 'pomeranian', '보더콜리는 짖기(몰이)');
  assert.ok(list[0].power > 1);
  assert.equal(list[0].available, true);
  assert.throws(() => defense.start(me, 1, stranger), /친구만/);
  const st = defense.start(me, 1, pal);
  assert.equal(st.helper.dogName, '키리');
  assert.equal(defense.helpers(me)[0].available, false);
  assert.throws(() => defense.start(me, 1, pal), /오늘 이미/);
  now += 60_000 * 5;
  const r = defense.finish(me, st.runId, { waves: 6, lives: 20 });
  assert.equal(r.thanked.nickname, '도와줄친구');
  const mail = progress.listMail(pal);
  assert.equal(mail[0].kind, 'defenseHelp');
  assert.equal(mail[0].coins, DEFENSE.helper.thanksCoins);
  assert.equal(bonds.get(me, pal).points, 3, '친밀도 +3');
  // 못 깬 판이면 편지는 안 가요, 다음 날엔 다시 부를 수 있어요
  now += 24 * 3600_000;
  const st2 = defense.start(me, 1, pal);
  now += DEFENSE.minMsPerWave;
  const r2 = defense.finish(me, st2.runId, { waves: 1, lives: 3 });
  assert.equal(r2.thanked, null);
  assert.equal(progress.listMail(pal).length, 1);
});
