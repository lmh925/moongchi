// 📊 놀이 통계: 아이들이 실제로 무엇을 얼마나 하는지 (어떤 놀이를 남기고 다듬을지 정하는 근거)
// - 기능을 쓸 때마다 "하루 · 기능" 단위로 횟수와 쓴 아이 수만 세요. 무엇을 했는지 내용(글·점수 상세)은 남기지 않아요.
// - 놀이 시간: 시작 → 끝 짝이 있는 놀이는 걸린 시간을 더해서 평균을 내요.
// - 요청마다 DB에 쓰지 않고 메모리에 모았다가 1분마다 한 번에 저장해요.
const kstDay = (t) => new Date(t + 9 * 3600_000).toISOString().slice(0, 10);

// 너무 자주 오는 신호(이동·입력)는 세지 않아요
const SKIP_EVENTS = new Set(['room:move', 'plaza:pos', 'town:pos', 'coop:input', 'party:grab', 'soccer:kick', 'friends:online', 'disconnect']);
// 시작 → 끝 짝 (같은 아이의 같은 놀이)
const PAIRS = {
  'POST /minigame/start': { game: (b) => `minigame:${b?.type ?? 'catch'}`, end: 'POST /minigame/finish' },
  'POST /training/start': { game: () => 'training', end: 'POST /training/finish' },
  'POST /rope/start': { game: () => 'rope', end: 'POST /rope/finish' },
  'plaza:join': { game: () => 'plaza', end: 'plaza:leave' },
  'POST /defense/start': { game: (b) => `defense:${b?.stage ?? ''}`, end: 'POST /defense/finish' },
  'POST /lesson/start': { game: (b) => `lesson:${b?.subject ?? ''}`, end: 'POST /lesson/finish' },
  'POST /forest/start': { game: (b) => `forest:${b?.zone ?? ''}`, end: 'POST /forest/finish' },
  'POST /shops/cafe/serve/start': { game: () => 'barista', end: 'POST /shops/cafe/serve/finish' },
};
const ENDS = { 'POST /minigame/finish': 'minigame', 'POST /training/finish': 'training', 'POST /rope/finish': 'rope', 'plaza:leave': 'plaza', 'POST /forest/finish': 'forest', 'POST /defense/finish': 'defense', 'POST /shops/cafe/serve/finish': 'barista' };
// 같은 경로라도 종류를 나눠서 세요 (밥·빗질·쓰다듬기, 어떤 장소, 어떤 협동 놀이 …)
const DETAIL = {
  'POST /minigame/start': (b) => b?.type,
  'POST /dog/action': (b) => b?.action,
  'POST /training/start': (b) => b?.course,
  'POST /place/open': (b) => b?.id,
  'POST /school': (b) => b?.course,
  'coop:queue': (b) => b?.game ?? b?.kind,
};
const KEEP_DAYS = 90;
const MAX_PLAY_MS = 30 * 60_000; // 30분이 넘게 걸린 짝은 중간에 나간 것으로 보고 시간을 세지 않아요

export class Stats {
  constructor(db, { now = () => Date.now(), flushMs = 60_000 } = {}) {
    this.db = db;
    this.now = now;
    db.exec(`
      CREATE TABLE IF NOT EXISTS usage_daily (
        day TEXT NOT NULL, key TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, ms INTEGER NOT NULL DEFAULT 0, timed INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (day, key)
      );
      CREATE TABLE IF NOT EXISTS usage_users (
        day TEXT NOT NULL, key TEXT NOT NULL, user_id INTEGER NOT NULL, PRIMARY KEY (day, key, user_id)
      );
      CREATE TABLE IF NOT EXISTS active_days (
        day TEXT NOT NULL, user_id INTEGER NOT NULL, PRIMARY KEY (day, user_id)
      );`);
    this.buf = new Map(); // `${day}\t${key}` → { n, ms, timed, users:Set }
    this.active = new Set(); // `${day}\t${userId}`
    this.pending = new Map(); // `${userId}\t${game}` → 시작 시각
    if (flushMs) {
      this.timer = setInterval(() => this.flush(), flushMs);
      this.timer.unref?.();
    }
  }

  bump(userId, key, ms = 0) {
    const day = kstDay(this.now());
    const k = `${day}\t${key}`;
    let b = this.buf.get(k);
    if (!b) { b = { n: 0, ms: 0, timed: 0, users: new Set() }; this.buf.set(k, b); }
    if (ms) { b.ms += ms; b.timed += 1; } else b.n += 1;
    if (userId) b.users.add(userId);
  }

  // 기능 하나를 썼어요 (HTTP 경로나 소켓 신호 이름)
  hit(userId, name, body) {
    if (!userId || SKIP_EVENTS.has(name)) return;
    this.active.add(`${kstDay(this.now())}\t${userId}`);
    const d = DETAIL[name]?.(body);
    const key = d ? `${name}:${String(d).slice(0, 24)}` : name;
    this.bump(userId, key);
    const t = this.now();
    const pair = PAIRS[name];
    if (pair) this.pending.set(`${userId}\t${ENDS[pair.end]}`, { t, game: pair.game(body) });
    const endOf = ENDS[name];
    if (endOf) {
      const p = this.pending.get(`${userId}\t${endOf}`);
      if (p) {
        this.pending.delete(`${userId}\t${endOf}`);
        const ms = t - p.t;
        if (ms > 0 && ms <= MAX_PLAY_MS) this.bump(userId, `time:${p.game}`, ms);
      }
    }
  }

  // 화면에서만 하는 놀이(네컷 사진 등)는 앱이 끝날 때 알려 줘요
  clientPlay(userId, game, ms) {
    const ok = ['photobooth', 'jumprope_solo', 'album', 'runner_rest'];
    if (!ok.includes(game)) return false;
    this.hit(userId, `client:${game}`);
    const t = Math.round(Number(ms));
    if (t > 0 && t <= MAX_PLAY_MS) this.bump(userId, `time:${game}`, t);
    return true;
  }

  // 연결이 끊기면 놀이터에 있던 시간을 마무리해요
  disconnect(userId) {
    if (this.pending.has(`${userId}\tplaza`)) this.hit(userId, 'plaza:leave');
  }

  flush() {
    if (!this.buf.size && !this.active.size) return;
    const up = this.db.prepare(`INSERT INTO usage_daily (day, key, n, ms, timed) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(day, key) DO UPDATE SET n = n + excluded.n, ms = ms + excluded.ms, timed = timed + excluded.timed`);
    const uu = this.db.prepare('INSERT OR IGNORE INTO usage_users (day, key, user_id) VALUES (?, ?, ?)');
    const ad = this.db.prepare('INSERT OR IGNORE INTO active_days (day, user_id) VALUES (?, ?)');
    this.db.exec('BEGIN');
    try {
      for (const [k, b] of this.buf) {
        const [day, key] = k.split('\t');
        up.run(day, key, b.n, b.ms, b.timed);
        for (const u of b.users) uu.run(day, key, u);
      }
      for (const k of this.active) { const [day, u] = k.split('\t'); ad.run(day, Number(u)); }
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
    this.buf.clear();
    this.active.clear();
    // 누가 썼는지(아이별 기록)는 90일이 지나면 지워요. 기능별 합계 숫자만 남아요
    const old = kstDay(this.now() - KEEP_DAYS * 86_400_000);
    if (old !== this.lastPurge) {
      this.lastPurge = old;
      this.db.prepare('DELETE FROM usage_users WHERE day < ?').run(old);
      this.db.prepare('DELETE FROM active_days WHERE day < ?').run(old);
    }
    // 오래 끝나지 않은 짝은 버려요
    const cut = this.now() - MAX_PLAY_MS;
    for (const [k, p] of this.pending) if (p.t < cut) this.pending.delete(k);
  }

  // 관리자 화면용: 최근 days일 동안 기능별 횟수 · 쓴 아이 수 · 평균 시간, 날마다 접속한 아이 수, 재방문율
  report(days = 7) {
    this.flush();
    const today = kstDay(this.now());
    const from = kstDay(this.now() - (days - 1) * 86_400_000);
    const rows = this.db.prepare(`SELECT key, SUM(n) AS n, SUM(ms) AS ms, SUM(timed) AS timed FROM usage_daily WHERE day >= ? AND day <= ? GROUP BY key`).all(from, today);
    const users = new Map(this.db.prepare(`SELECT key, COUNT(DISTINCT user_id) AS u FROM usage_users WHERE day >= ? AND day <= ? GROUP BY key`).all(from, today).map((r) => [r.key, r.u]));
    const features = rows.filter((r) => !r.key.startsWith('time:')).map((r) => ({ key: r.key, uses: r.n, users: users.get(r.key) ?? 0 }));
    const times = rows.filter((r) => r.key.startsWith('time:') && r.timed > 0).map((r) => ({ game: r.key.slice(5), plays: r.timed, avgSec: Math.round(r.ms / r.timed / 1000), users: users.get(r.key) ?? 0 }));
    features.sort((a, b) => b.users - a.users || b.uses - a.uses);
    times.sort((a, b) => b.plays - a.plays);
    const dau = this.db.prepare('SELECT day, COUNT(*) AS n FROM active_days WHERE day >= ? GROUP BY day ORDER BY day').all(from);
    const activeUsers = this.db.prepare('SELECT COUNT(DISTINCT user_id) AS n FROM active_days WHERE day >= ?').get(from).n;
    // 재방문율: 가입한 날 기준으로 다음 날(D1) · 7일째(D7)에 다시 온 비율 (최근 30일 가입자)
    const cohort = this.db.prepare(`SELECT u.id, u.created_at FROM users u WHERE u.created_at >= ?`).all(this.now() - 30 * 86_400_000);
    const has = this.db.prepare('SELECT 1 FROM active_days WHERE user_id = ? AND day = ?');
    let d1n = 0; let d1 = 0; let d7n = 0; let d7 = 0;
    for (const c of cohort) {
      const d1day = kstDay(c.created_at + 86_400_000); const d7day = kstDay(c.created_at + 7 * 86_400_000);
      if (d1day <= today) { d1n++; if (has.get(c.id, d1day)) d1++; }
      if (d7day <= today) { d7n++; if (has.get(c.id, d7day)) d7++; }
    }
    const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);
    return { from, to: today, days, activeUsers, dau, features, times, retention: { d1: pct(d1, d1n), d1Base: d1n, d7: pct(d7, d7n), d7Base: d7n } };
  }

  // 계정을 지우면 그 아이의 사용 기록도 지워요
  forget(userId) {
    for (const b of this.buf.values()) b.users.delete(userId);
    for (const k of [...this.active]) if (k.endsWith(`\t${userId}`)) this.active.delete(k);
    for (const k of [...this.pending.keys()]) if (k.startsWith(`${userId}\t`)) this.pending.delete(k);
    this.db.prepare('DELETE FROM usage_users WHERE user_id = ?').run(userId);
    this.db.prepare('DELETE FROM active_days WHERE user_id = ?').run(userId);
  }

  stop() { clearInterval(this.timer); this.flush(); }
}
