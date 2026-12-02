import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { io as ioClient } from 'socket.io-client';
import { createServer } from '../server/index.js';
import { TOWN } from '../shared/data.js';

const { server } = createServer({ dbFile: ':memory:', rateLimit: false });
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}`;
const sockets = [];
after(() => { sockets.forEach((s) => s.close()); server.close(); });

async function call(path, { token, body } = {}) {
  const res = await fetch(`${base}/api${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
}
let n = 0;
async function player() {
  n += 1;
  const { data } = await call('/signup', { body: { nickname: `마을${'가나다라마바사아'[n]}`, pin: '1234', consent: true } });
  await call('/dog', { token: data.token, body: { name: `멍${n}`, breed: 'corgi', personality: 'sweet' } });
  const socket = ioClient(base, { auth: { token: data.token }, transports: ['websocket'] });
  sockets.push(socket);
  await new Promise((r) => socket.on('connect', r));
  const me = await call('/me', { token: data.token });
  return { socket, token: data.token, id: me.data.user.id, code: me.data.user.friendCode };
}
const emit = (s, ev, msg = {}) => new Promise((r) => s.emit(ev, msg, r));
const once = (s, ev) => new Promise((r) => s.once(ev, r));

test('멍뭉 마을: 같이 들어오면 서로 보이고 집 터가 달라요, 움직이면 위치가 가요', async () => {
  const a = await player(); const b = await player();
  const ja = await emit(a.socket, 'town:join');
  assert.equal(ja.ok, true);
  const seen = once(a.socket, 'town:enter');
  const jb = await emit(b.socket, 'town:join', { near: a.id });
  assert.equal(jb.channel, ja.channel, '친구 근처로');
  assert.equal(jb.members.length, 1);
  assert.notEqual(jb.me.plot, ja.me.plot);
  assert.equal((await seen).userId, b.id);
  const snap = once(a.socket, 'town:snap');
  b.socket.emit('town:pos', { x: 500, y: 900, dir: -1, moving: true });
  const [p] = await snap;
  assert.deepEqual(p.slice(0, 4), [b.id, 500, 900, -1]);
  b.socket.emit('town:pos', { x: 99999, y: -5 });
  // 터치 친구 신청 → 수락하면 마을 친구, 집 구경은 문 설정대로
  const fr = await emit(b.socket, 'town:friend', { userId: a.id });
  assert.equal(fr.status, 'sent');
  assert.equal((await call(`/house/${a.id}`, { token: b.token })).data.ok, false, '친구만 들어올 수 있는 집');
  await emit(a.socket, 'town:friend', { userId: b.id });
  const house = (await call(`/house/${a.id}`, { token: b.token })).data;
  assert.equal(house.ok, true);
  assert.ok(house.dog.name);
  await call('/house/door', { token: a.token, body: { door: 'locked' } });
  assert.equal((await call(`/house/${a.id}`, { token: b.token })).data.ok, false, '잠긴 집');
  // 차단하면 서로 안 보여요
  const gone = once(a.socket, 'town:exit');
  await emit(a.socket, 'town:block', { userId: b.id });
  assert.equal((await gone).userId, b.id);
});

test('멍뭉 마을: 마을에 없는 친구 집도 빈 터에 보여요', async () => {
  const a = await player(); const c = await player();
  await call('/friends/request', { token: a.token, body: { code: c.code } });
  const reqs = (await call('/friends', { token: c.token })).data.incoming;
  await call('/friends/respond', { token: c.token, body: { requestId: reqs[0].id, accept: true } });
  const ja = await emit(a.socket, 'town:join', { channel: 99 });
  const h = ja.houses.find((x) => x.userId === c.id);
  assert.ok(h, '친구 집');
  assert.equal(h.offline, true);
  assert.ok(h.plot >= 0 && h.plot < TOWN.plots.length);
  assert.notEqual(h.plot, ja.me.plot);
});
