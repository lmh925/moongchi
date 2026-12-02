import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.js';
import { Auth } from '../server/auth.js';
import { Stats } from '../server/stats.js';

test('놀이 통계: 기능별 횟수·아이 수, 놀이 시간, 접속한 아이, 재방문율', () => {
  let now = Date.UTC(2026, 11, 1, 3);
  const db = openDb(':memory:');
  const auth = new Auth(db, { now: () => now });
  const a = auth.signup('통계하나', '1234').userId;
  const b = auth.signup('통계둘', '1234').userId;
  const stats = new Stats(db, { now: () => now, flushMs: 0 });

  stats.hit(a, 'POST /dog/action', { action: 'feed' });
  stats.hit(a, 'POST /dog/action', { action: 'feed' });
  stats.hit(b, 'POST /dog/action', { action: 'pet' });
  stats.hit(a, 'POST /minigame/start', { type: 'run' });
  now += 90_000;
  stats.hit(a, 'POST /minigame/finish', { gameId: 'x', score: 3 });
  stats.hit(b, 'room:move', {}); // 이동 신호는 세지 않아요
  stats.hit(b, 'plaza:join', {});
  now += 120_000;
  stats.disconnect(b); // 연결이 끊기면 놀이터 시간을 마무리해요
  assert.equal(stats.clientPlay(a, 'photobooth', 45_000), true);
  assert.equal(stats.clientPlay(a, 'hack', 1), false, '정해진 놀이만 받아요');

  // 다음 날 a만 다시 와요 → D1 재방문 50%
  now += 86_400_000;
  stats.hit(a, 'POST /gacha', {});
  const r = stats.report(7);
  const f = Object.fromEntries(r.features.map((x) => [x.key, x]));
  assert.deepEqual([f['POST /dog/action:feed'].uses, f['POST /dog/action:feed'].users], [2, 1]);
  assert.equal(f['POST /dog/action:pet'].users, 1);
  assert.equal(f['room:move'], undefined);
  assert.equal(f['POST /minigame/start:run'].uses, 1);
  const t = Object.fromEntries(r.times.map((x) => [x.game, x]));
  assert.equal(t['minigame:run'].avgSec, 90);
  assert.equal(t.plaza.avgSec, 120);
  assert.equal(t.photobooth.avgSec, 45);
  assert.equal(r.activeUsers, 2);
  assert.equal(r.retention.d1, 50);
  assert.equal(r.dau.length, 2);
  // 같은 날 여러 번 저장해도 합쳐져요
  stats.hit(a, 'POST /gacha', {});
  assert.equal(stats.report(7).features.find((x) => x.key === 'POST /gacha').uses, 2);
});

test('놀이 통계: 계정을 지우면 그 아이 기록도 지우고, 아이별 기록은 90일 뒤 지워요', () => {
  let now = Date.UTC(2026, 11, 1, 3);
  const db = openDb(':memory:');
  const auth = new Auth(db, { now: () => now });
  const a = auth.signup('지울아이', '1234').userId;
  const stats = new Stats(db, { now: () => now, flushMs: 0 });
  stats.hit(a, 'POST /gacha', {});
  stats.flush();
  stats.forget(a);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM usage_users').get().n, 0);
  assert.equal(stats.report(7).features[0].uses, 1, '합계 숫자는 남아요');
  stats.hit(a, 'POST /gacha', {});
  stats.flush();
  now += 91 * 86_400_000;
  stats.hit(a, 'POST /equip', {});
  stats.flush();
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM usage_users WHERE key = 'POST /gacha'").get().n, 0);
});
