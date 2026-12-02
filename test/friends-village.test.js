import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.js';
import { Game } from '../server/game.js';
import { Auth } from '../server/auth.js';
import { Friends } from '../server/friends.js';

function setup() {
  let now = Date.UTC(2026, 11, 2, 3);
  const db = openDb(':memory:');
  const game = new Game(db, { now: () => now, rng: () => 0 });
  const auth = new Auth(db, { now: () => now });
  const friends = new Friends(db, game);
  const user = (n) => auth.signup(n, '1234').userId;
  return { db, game, friends, user, advance: (ms) => { now += ms; } };
}

test('마을 친구: 터치로 신청 → 수락하면 친구, 글자 채팅은 진짜 친구만', () => {
  const { game, friends, user } = setup();
  const a = user('마을하나'); const b = user('마을둘');
  assert.equal(friends.requestVillage(a, b).status, 'sent');
  const req = friends.list(b).incoming[0];
  assert.equal(req.kind, 'village');
  friends.respond(b, req.id, true);
  assert.equal(friends.areFriends(a, b), true, '같이 놀기·집 구경은 돼요');
  assert.equal(friends.areRealFriends(a, b), false, '글자 채팅은 안 돼요');
  const f = friends.list(a).friends[0];
  assert.equal(f.kind, 'village');
  assert.equal(f.friendCode, null, '마을 친구에게는 친구 코드를 보여 주지 않아요');
  // 친구 코드를 주고받으면 진짜 친구로
  friends.request(a, game.getUser(b).friendCode);
  const up = friends.list(b).incoming[0];
  assert.equal(up.kind, 'code');
  friends.respond(b, up.id, true);
  assert.equal(friends.areRealFriends(a, b), true);
  assert.equal(friends.areRealFriends(b, a), true);
});

test('마을 친구 신청: 서로 누르면 바로 친구, 하루 10번까지', () => {
  const { friends, user, advance } = setup();
  const a = user('서로하나'); const b = user('서로둘');
  friends.requestVillage(a, b);
  assert.equal(friends.requestVillage(b, a).status, 'friends');
  assert.throws(() => friends.requestVillage(a, b), /벌써 친구/);
  const others = Array.from({ length: 11 }, (_, i) => user(`많이${i}`));
  for (let i = 0; i < 10; i++) friends.requestVillage(a, others[i]);
  assert.throws(() => friends.requestVillage(a, others[10]), /많이 보냈어요/);
  advance(24 * 3600_000);
  assert.equal(friends.requestVillage(a, others[10]).status, 'sent', '다음 날엔 다시 돼요');
});

test('우리 집 문: 친구만(기본) · 모두 · 잠금', async () => {
  const { game, friends, user } = setup();
  const owner = user('집주인'); const pal = user('놀러온'); const stranger = user('처음본');
  friends.requestVillage(pal, owner);
  friends.requestVillage(owner, pal);
  const can = (u) => game.canEnterHouse(u, owner, { areFriends: friends.areFriends(u, owner) }).ok;
  assert.equal(game.getUser(owner).door, 'friends');
  assert.deepEqual([can(owner), can(pal), can(stranger)], [true, true, false]);
  game.setDoor(owner, 'all');
  assert.equal(can(stranger), true);
  game.setDoor(owner, 'locked');
  assert.deepEqual([can(owner), can(pal)], [true, false]);
  assert.throws(() => game.setDoor(owner, 'open-sesame'));
});
