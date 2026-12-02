// 🔧 개발용 읽기 전용 조회 API
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createServer } from '../server/index.js';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'devapi-'));
const { server } = createServer({ dbFile: path.join(dir, 'dev.db') });
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}`;
after(() => { server.close(); delete process.env.DEV_READ_TOKEN; fs.rmSync(dir, { recursive: true, force: true }); });

async function call(p, { token, body } = {}) {
  const res = await fetch(`${base}/api${p}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
}

test('개발 열쇠: 없으면 주소가 없는 척, 틀리면 401, 맞으면 조회', async () => {
  delete process.env.DEV_READ_TOKEN;
  assert.equal((await call('/dev/ping', { token: 'x' })).status, 404);
  process.env.DEV_READ_TOKEN = 'dev-secret-123';
  assert.equal((await call('/dev/ping', { token: 'nope' })).status, 401);
  const ok = await call('/dev/ping', { token: 'dev-secret-123' });
  assert.equal(ok.status, 200);
  assert.equal(ok.data.readOnly, true);
});

test('개발 조회: 닉네임은 보이고 PIN 해시·로그인 토큰은 빠져요, 고치기·지우기는 막혀요', async () => {
  process.env.DEV_READ_TOKEN = 'dev-secret-123';
  const t = 'dev-secret-123';
  const su = await call('/signup', { body: { nickname: '개발확인', pin: '1234', consent: true } });
  await call('/dog', { token: su.data.token, body: { name: '콩', breed: 'shiba', personality: 'sweet' } });
  const u = await call('/dev/sql', { token: t, body: { sql: 'SELECT * FROM users WHERE nickname = ?', params: ['개발확인'] } });
  assert.equal(u.status, 200);
  assert.equal(u.data.rows[0].nickname, '개발확인');
  assert.equal(u.data.rows[0].pin_hash, undefined);
  assert.equal(u.data.rows[0].pin_salt, undefined);
  const s = await call('/dev/sql', { token: t, body: { sql: 'SELECT * FROM sessions' } });
  assert.ok(s.data.rows.every((r) => r.token_hash === undefined));
  for (const sql of ['DELETE FROM users', 'UPDATE users SET coins = 9999', 'SELECT 1; DELETE FROM users', "INSERT INTO users (nickname) VALUES ('x')"]) {
    const r = await call('/dev/sql', { token: t, body: { sql } });
    assert.equal(r.status, 400, sql);
  }
  // 읽기 전용 연결이라 WITH로 몰래 써도 막혀요
  const sneaky = await call('/dev/sql', { token: t, body: { sql: 'WITH x AS (SELECT 1) DELETE FROM users' } });
  assert.equal(sneaky.status, 400);
  assert.equal((await call('/dev/sql', { token: t, body: { sql: 'SELECT COUNT(*) AS n FROM users' } })).data.rows[0].n, 1);
  const o = await call('/dev/overview', { token: t });
  assert.equal(o.data.users, 1);
  assert.deepEqual(o.data.breeds.map((b) => b.breed), ['shiba']);
  const sc = await call('/dev/schema', { token: t });
  assert.ok(sc.data.users.some((c) => c.startsWith('nickname')));
});
