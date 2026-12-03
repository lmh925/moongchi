import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb, retireItems } from '../server/db.js';
import { Game } from '../server/game.js';
import { Auth } from '../server/auth.js';
import { Friends } from '../server/friends.js';
import { Progress } from '../server/progress.js';
import { ITEMS } from '../shared/data.js';

test('그만 쓰는 아이템(안경): 가방·입은 옷에서 빼고 대신 선물을 우편으로 보내요', () => {
  const db = openDb(':memory:');
  const game = new Game(db, { now: () => Date.UTC(2026, 11, 3), rng: () => 0 });
  const auth = new Auth(db, {});
  game.progress = new Progress(db, { game, friends: new Friends(db, game), rng: () => 0 });
  const { userId } = auth.signup('안경왕', '1234');
  const { userId: other } = auth.signup('친구', '1234');
  game.createDog(userId, { name: '콩', breed: 'corgi', personality: 'hyper' });
  const owned = [...game.getUser(userId).owned, 'round_glasses', 'sunglasses', 'tr_star_shades', 'crown'];
  db.prepare('UPDATE users SET owned = ? WHERE id = ?').run(JSON.stringify(owned), userId);
  db.prepare("UPDATE dogs SET equip = ? WHERE user_id = ?").run(JSON.stringify({ face: 'sunglasses', head: 'crown' }), userId);
  db.prepare("INSERT INTO trades (from_id, to_id, give, ask, created_at) VALUES (?, ?, ?, ?, 0)").run(userId, other, '["round_glasses"]', '["bell"]');
  const coins = game.getUser(userId).coins;

  retireItems(db);
  retireItems(db); // 다시 돌려도 같아요
  const u = game.getUser(userId);
  assert.ok(!u.owned.some((id) => /glasses|star_shades/.test(id)));
  assert.ok(u.owned.includes('crown'));
  assert.equal(JSON.parse(db.prepare('SELECT equip FROM dogs WHERE user_id = ?').get(userId).equip).face, null);
  assert.equal(db.prepare('SELECT status FROM trades').get().status, 'cancelled');
  const mail = game.progress.listMail(userId).filter((m) => m.kind === 'notice');
  assert.equal(mail.length, 3);
  for (const m of mail) game.progress.openMail(userId, m.id);
  const after = game.getUser(userId);
  assert.equal(after.coins, coins + 40 + 80);
  assert.ok(after.owned.includes('tr_star_crown') && ITEMS.tr_star_crown);
  // 예전에 보낸 선물 편지에 안경이 들어 있어도 대신 선물로 받아요
  game.progress.sendMail(userId, 'gift', { title: '선물', body: '', from: '친구', item: 'heart_glasses' });
  const g = game.progress.listMail(userId).find((m) => m.kind === 'gift');
  game.progress.openMail(userId, g.id);
  assert.equal(game.getUser(userId).coins, coins + 40 + 80 + 80);
});
