// 🏘️ 멍뭉 마을 (새 앱): 한 마을(채널)에 20명, 들어온 사람마다 집 터 하나.
// 놀이터(plaza.js)와 같은 안전 규칙: 서로 차단한 사이는 안 보이고, 신고가 쌓이면 못 들어와요. 글자 채팅은 없어요.
import { TOWN, STICKERS, PHRASES, EMOTES } from '../shared/data.js';
import { levelFromExp } from '../shared/rules.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, Number(v) || 0));

export class TownHub {
  constructor(io, { game, friends, safety, onFriend = null }) {
    this.io = io;
    this.game = game;
    this.friends = friends;
    this.safety = safety;
    this.onFriend = onFriend;
    this.channels = new Map(); // id -> { id, members: Map<userId, member> }
    this.ticker = setInterval(() => this.tick(), 1000 / TOWN.posHz);
    this.ticker.unref?.();
  }

  bind(socket) {
    const { userId } = socket.data;
    const ack = (fn) => (typeof fn === 'function' ? fn : () => {});
    socket.on('town:join', (msg, cb) => ack(cb)(this.join(socket, msg ?? {})));
    socket.on('town:leave', () => this.leave(socket));
    socket.on('town:pos', (msg) => {
      const m = this.member(socket);
      if (!m) return;
      const now = Date.now();
      if (now - m.lastPos < 1000 / (TOWN.posHz * 2)) return;
      m.lastPos = now;
      m.x = clamp(msg?.x, 0, TOWN.worldW);
      m.y = clamp(msg?.y, 0, TOWN.worldH);
      m.dir = msg?.dir === -1 ? -1 : 1;
      m.moving = !!msg?.moving;
      m.dirty = true;
    });
    socket.on('town:sticker', (msg) => {
      const m = this.member(socket);
      if (!m || !STICKERS[msg?.id] || !this.gate(m, 1200)) return;
      this.broadcast(m, 'town:bubble', { userId, kind: 'sticker', value: msg.id }, true);
    });
    socket.on('town:phrase', (msg) => {
      const m = this.member(socket);
      const text = PHRASES[msg?.index];
      if (!m || !text || !this.gate(m, 1200)) return;
      this.broadcast(m, 'town:bubble', { userId, kind: 'text', value: text }, true);
    });
    socket.on('town:emote', (msg) => {
      const m = this.member(socket);
      const emote = EMOTES[msg?.kind];
      if (!m || !emote || !this.gate(m, 700)) return;
      if (emote.level > 1 && levelFromExp(this.game.loadDog(userId)?.exp ?? 0) < emote.level) return;
      this.broadcast(m, 'town:emote', { userId, kind: msg.kind }, true);
    });
    // 터치로 친구 신청 (마을 친구) · 차단 · 신고 — 놀이터와 같은 규칙
    socket.on('town:friend', (msg, cb) => {
      const target = Number(msg?.userId);
      try {
        if (this.safety.isBlocked(userId, target)) throw new Error('친구 신청을 보낼 수 없어요.');
        const res = this.friends.requestVillage(userId, target);
        this.onFriend?.(userId, res.target.id, res.status);
        ack(cb)({ ok: true, status: res.status, nickname: res.target.nickname });
      } catch (err) { ack(cb)({ ok: false, reason: err.message }); }
    });
    socket.on('town:block', (msg, cb) => {
      const target = Number(msg?.userId);
      try { this.safety.block(userId, target); this.hidePair(userId, target); ack(cb)({ ok: true }); } catch (err) { ack(cb)({ ok: false, reason: err.message }); }
    });
    socket.on('town:report', (msg, cb) => {
      const target = Number(msg?.userId);
      try {
        const res = this.safety.report(userId, target, msg?.reason, 'town');
        this.hidePair(userId, target);
        if (res.banned) this.kickUser(target, '신고가 여러 번 들어와서 오늘은 마을에 들어갈 수 없어요.');
        ack(cb)({ ok: true });
      } catch (err) { ack(cb)({ ok: false, reason: err.message }); }
    });
    socket.on('disconnect', () => this.leave(socket));
  }

  // ---------- 들어가기 · 나가기 ----------
  pickChannel(userId, { channel, near } = {}) {
    const fits = (id) => (this.channels.get(id)?.members.size ?? 0) < TOWN.cap;
    if (near) { // 친구가 있는 마을로
      for (const c of this.channels.values()) if (c.members.has(Number(near)) && fits(c.id)) return c.id;
    }
    if (channel && this.channels.has(Number(channel)) && fits(Number(channel))) return Number(channel);
    const friendIds = new Set(this.friends.friendIds(userId));
    const list = [...this.channels.values()].filter((c) => fits(c.id))
      .map((c) => ({ id: c.id, n: c.members.size, f: [...c.members.keys()].filter((id) => friendIds.has(id)).length }))
      .sort((a, b) => b.f - a.f || b.n - a.n);
    if (list.length) return list[0].id;
    let id = 1;
    while (this.channels.has(id)) id += 1;
    return id;
  }

  join(socket, msg) {
    const { userId } = socket.data;
    if (this.safety.bannedUntil(userId)) return { ok: false, reason: '신고가 여러 번 들어와서 지금은 마을에 들어갈 수 없어요. 내일 다시 와 주세요.' };
    const { dog } = this.game.refreshDog(userId);
    if (!dog) return { ok: false, reason: '강아지가 없어요.' };
    this.leave(socket);
    for (const c of this.channels.values()) { // 다른 창에서 마을에 있었다면 내보내요
      const old = c.members.get(userId);
      if (old) { const s = this.io.sockets.sockets.get(old.socketId); if (s) { this.leave(s); s.emit('town:kicked', { reason: '다른 창에서 마을에 들어갔어요.' }); } }
    }
    const id = this.pickChannel(userId, msg);
    if (!this.channels.has(id)) this.channels.set(id, { id, members: new Map() });
    const ch = this.channels.get(id);
    const used = new Set([...ch.members.values()].map((m) => m.plot));
    const plot = TOWN.plots.findIndex((_, i) => !used.has(i));
    const user = this.game.getUser(userId);
    const m = {
      userId, socketId: socket.id, nickname: user.nickname, dog: this.game.plazaDog(dog), door: user.door ?? 'friends', plot,
      hidden: new Set(this.hiddenFor(userId)),
      x: TOWN.spawn.x + (Math.random() - 0.5) * 80, y: TOWN.spawn.y + (Math.random() - 0.5) * 60, dir: 1, moving: false, lastPos: 0, lastEmote: 0,
    };
    ch.members.set(userId, m);
    socket.data.town = id;
    socket.join(`town:${id}`);
    this.broadcast(m, 'town:enter', this.view(m, null));
    const others = [...ch.members.values()].filter((o) => o.userId !== userId && !m.hidden.has(o.userId));
    return { ok: true, channel: id, me: this.view(m, userId), members: others.map((o) => this.view(o, userId)), houses: this.friendHouses(userId, ch, m) };
  }

  leave(socket) {
    const id = socket.data.town;
    if (id === undefined) return;
    const ch = this.channels.get(id);
    const m = ch?.members.get(socket.data.userId);
    if (m && m.socketId === socket.id) {
      ch.members.delete(socket.data.userId);
      this.broadcast(m, 'town:exit', { userId: m.userId }, false, ch);
      if (!ch.members.size) this.channels.delete(id);
    }
    socket.leave(`town:${id}`);
    delete socket.data.town;
  }

  kickUser(userId, reason) {
    for (const c of this.channels.values()) {
      const m = c.members.get(userId);
      if (!m) continue;
      const s = this.io.sockets.sockets.get(m.socketId);
      if (s) { this.leave(s); s.emit('town:kicked', { reason }); }
    }
  }

  // 마을에 없는 친구 집도 빈 터에 보여 줘요 (들어가서 구경하고 선물을 두고 올 수 있어요). 나에게만 보여요
  friendHouses(userId, ch, me) {
    const present = new Set(ch.members.keys());
    const used = new Set([...ch.members.values()].map((m) => m.plot));
    const free = TOWN.plots.map((_, i) => i).filter((i) => !used.has(i));
    const out = [];
    for (const f of this.friends.list(userId).friends) {
      if (present.has(f.id) || me.hidden.has(f.id) || !free.length) continue;
      const u = this.game.getUser(f.id);
      out.push({ userId: f.id, nickname: f.nickname, dog: f.dog ? this.game.plazaDog(this.game.loadDog(f.id)) : null, door: u?.door ?? 'friends', plot: free.shift(), kind: f.kind, offline: true });
    }
    return out;
  }

  member(socket) {
    const m = this.channels.get(socket.data.town)?.members.get(socket.data.userId);
    return m && m.socketId === socket.id ? m : null;
  }

  view(m, viewerId) {
    return {
      userId: m.userId, nickname: m.nickname, dog: m.dog, x: m.x, y: m.y, dir: m.dir, moving: m.moving, plot: m.plot, door: m.door,
      friend: viewerId ? this.friends.areFriends(viewerId, m.userId) && viewerId !== m.userId : false,
    };
  }

  gate(m, gap) {
    const now = Date.now();
    if (now - m.lastEmote < gap) return false;
    m.lastEmote = now;
    return true;
  }

  hiddenFor(userId) {
    const mine = this.safety.blockedBy(userId);
    const theirs = this.safety.db.prepare('SELECT user_id FROM blocks WHERE blocked_id = ?').all(userId).map((r) => r.user_id);
    return [...new Set([...mine, ...theirs])];
  }

  // 같은 마을 사람에게 보내되, 서로 차단한 사이에는 보내지 않아요. enter 는 받는 사람마다 친구 표시가 달라요
  broadcast(from, event, payload, includeSelf = false, chan = null) {
    const ch = chan ?? [...this.channels.values()].find((c) => c.members.get(from.userId) === from);
    if (!ch) return;
    for (const o of ch.members.values()) {
      if (o.userId === from.userId && !includeSelf) continue;
      if (from.hidden.has(o.userId) || o.hidden.has(from.userId)) continue;
      const s = this.io.sockets.sockets.get(o.socketId);
      if (!s) continue;
      s.emit(event, event === 'town:enter' ? this.view(from, o.userId) : payload);
    }
  }

  hidePair(a, b) {
    for (const c of this.channels.values()) {
      const ma = c.members.get(a); const mb = c.members.get(b);
      ma?.hidden.add(b); mb?.hidden.add(a);
      if (ma && mb) {
        this.io.sockets.sockets.get(ma.socketId)?.emit('town:exit', { userId: b });
        this.io.sockets.sockets.get(mb.socketId)?.emit('town:exit', { userId: a });
      }
    }
  }

  // 강아지 모습이 바뀌면 (옷 갈아입기 등) 마을에도 알려요
  dogChanged(userId) {
    for (const c of this.channels.values()) {
      const m = c.members.get(userId);
      if (!m) continue;
      const { dog } = this.game.refreshDog(userId);
      m.dog = this.game.plazaDog(dog);
      this.broadcast(m, 'town:dog', { userId, dog: m.dog }, true);
    }
  }

  tick() {
    for (const ch of this.channels.values()) {
      const moved = [...ch.members.values()].filter((m) => m.dirty);
      if (!moved.length) continue;
      for (const m of moved) m.dirty = false;
      const packed = moved.map((m) => [m.userId, Math.round(m.x), Math.round(m.y), m.dir, m.moving ? 1 : 0]);
      for (const o of ch.members.values()) {
        const list = packed.filter((p) => p[0] !== o.userId && !o.hidden.has(p[0]));
        if (list.length) this.io.sockets.sockets.get(o.socketId)?.volatile.emit('town:snap', list);
      }
    }
  }
}
