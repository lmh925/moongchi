// 🛠️ 운영자 도구 1차: 사용자 찾기·자세히·PIN 초기화·코인·닉네임·이용 정지·계정 삭제·운영 기록·접속 기록
import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { io as ioClient } from 'socket.io-client';
import { createServer } from '../server/index.js';

const { server } = createServer({ dbFile: ':memory:', rateLimit: false });
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}`;
before(() => { process.env.ADMIN_CODE = 'admin-1234'; });
after(() => { server.close(); delete process.env.ADMIN_CODE; });

async function call(p, { token, body, admin } = {}) {
  const res = await fetch(`${base}/api${p}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...(admin ? { 'x-admin-code': 'admin-1234' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
}
async function kid(nickname) {
  const { data } = await call('/signup', { body: { nickname, pin: '1234', consent: true } });
  await call('/dog', { token: data.token, body: { name: `${nickname}멍`, breed: 'corgi', personality: 'sweet' } });
  return data;
}

test('운영자 코드 없이는 사용자 관리를 쓸 수 없어요', async () => {
  assert.equal((await call('/admin/users')).status, 401);
});

test('사용자 찾기 · 자세히 보기 (강아지 레벨, 친구, 접속 기록)', async () => {
  const a = await kid('관리찾기');
  await call('/me', { token: a.token });
  const list = await call('/admin/users?q=관리', { admin: true });
  assert.equal(list.status, 200);
  const u = list.data.users.find((x) => x.nickname === '관리찾기');
  assert.ok(u);
  assert.equal(u.dogs[0].breed, 'corgi');
  assert.ok(u.dogs[0].level >= 1);
  assert.equal(u.pin_hash, undefined);
  const byId = await call(`/admin/users?q=%23${u.id}`, { admin: true });
  assert.equal(byId.data.users[0].id, u.id);
  const d = await call(`/admin/users/${u.id}`, { admin: true });
  assert.equal(d.data.user.nickname, '관리찾기');
  assert.ok(Array.isArray(d.data.access.days));
  assert.equal(d.data.dogs.length, 1);
  assert.equal((await call('/admin/users/999999', { admin: true })).status, 404);
});

test('PIN 초기화: 새 PIN으로만 로그인, 예전 로그인은 끊겨요 · 운영 기록에 남아요', async () => {
  const a = await kid('핀잊음');
  const { data: list } = await call('/admin/users?q=핀잊음', { admin: true });
  const id = list.users[0].id;
  const r = await call(`/admin/users/${id}/pin`, { admin: true, body: { reason: '부모님 요청' } });
  assert.match(r.data.pin, /^\d{4}$/);
  assert.equal((await call('/me', { token: a.token })).status, 401, '예전 로그인은 끊겨요');
  if (r.data.pin !== '1234') assert.equal((await call('/login', { body: { nickname: '핀잊음', pin: '1234' } })).status, 401);
  assert.equal((await call('/login', { body: { nickname: '핀잊음', pin: r.data.pin } })).status, 200);
  const log = await call('/admin/log', { admin: true });
  assert.ok(log.data.log.some((l) => l.action === 'resetPin' && l.user_id === id && l.detail.reason === '부모님 요청'));
});

test('코인 지급·회수 (이유 필수, 0 아래로는 안 내려가요) · 닉네임 변경', async () => {
  const a = await kid('코인받기');
  const { data: list } = await call('/admin/users?q=코인받기', { admin: true });
  const id = list.users[0].id;
  assert.equal((await call(`/admin/users/${id}/coins`, { admin: true, body: { amount: 50 } })).status, 400, '이유가 없으면 안 돼요');
  const g = await call(`/admin/users/${id}/coins`, { admin: true, body: { amount: 50, reason: '오류 보상' } });
  assert.equal(g.data.after, g.data.before + 50);
  const t = await call(`/admin/users/${id}/coins`, { admin: true, body: { amount: -999999, reason: '테스트' } });
  assert.equal(t.status, 400, '한도 밖');
  const t2 = await call(`/admin/users/${id}/coins`, { admin: true, body: { amount: -99999, reason: '회수' } });
  assert.equal(t2.data.after, 0);
  const rn = await call(`/admin/users/${id}/rename`, { admin: true, body: { nickname: '새이름이', reason: '부적절한 이름' } });
  assert.equal(rn.data.nickname, '새이름이');
  assert.equal((await call('/me', { token: a.token })).data.user.nickname, '새이름이');
  assert.equal((await call(`/admin/users/${id}/rename`, { admin: true, body: { nickname: '관리찾기' } })).status, 400, '이미 있는 닉네임');
});

test('이용 정지: API·로그인·소켓 모두 막히고 이유가 보여요, 풀면 다시 돼요', async () => {
  const a = await kid('정지대상');
  const { data: list } = await call('/admin/users?q=정지대상', { admin: true });
  const id = list.users[0].id;
  assert.equal((await call(`/admin/users/${id}/suspend`, { admin: true, body: { hours: 24 } })).status, 400, '이유 필수');
  await call(`/admin/users/${id}/suspend`, { admin: true, body: { hours: 24, reason: '욕설' } });
  const me = await call('/me', { token: a.token });
  assert.equal(me.status, 403);
  assert.match(me.data.error, /욕설/);
  const login = await call('/login', { body: { nickname: '정지대상', pin: '1234' } });
  assert.equal(login.status, 403);
  const sock = ioClient(base, { auth: { token: a.token }, transports: ['websocket'], reconnection: false });
  const err = await new Promise((r) => sock.on('connect_error', (e) => r(e.message)));
  assert.equal(err, 'suspended');
  sock.close();
  await call(`/admin/users/${id}/unsuspend`, { admin: true, body: {} });
  assert.equal((await call('/me', { token: a.token })).status, 200);
});

test('계정 삭제: 확인용 닉네임과 이유가 있어야 지워지고, 기록이 남아요 · 날짜별 접속', async () => {
  await kid('지울계정');
  const { data: list } = await call('/admin/users?q=지울계정', { admin: true });
  const id = list.users[0].id;
  assert.equal((await call(`/admin/users/${id}/delete`, { admin: true, body: { confirm: '다른이름', reason: '요청' } })).status, 400);
  assert.equal((await call(`/admin/users/${id}/delete`, { admin: true, body: { confirm: '지울계정', reason: '부모님 요청' } })).status, 200);
  assert.equal((await call(`/admin/users/${id}`, { admin: true })).status, 404);
  const log = await call('/admin/log', { admin: true });
  assert.ok(log.data.log.some((l) => l.action === 'delete' && l.nickname === '지울계정'));
  const acc = await call('/admin/access?days=7', { admin: true });
  assert.equal(acc.data.days.length, 7);
  assert.ok(acc.data.days.at(-1).signups >= 1);
});
