// 🛠️ 운영자 도구 1차: 사용자 찾기·자세히 보기(접속 기록 포함), 조치(PIN 초기화·코인·닉네임·이용 정지·계정 삭제), 운영 기록
// - 모든 조치는 admin_log에 남아요 (언제 · 무엇을 · 누구에게 · 왜).
// - 이용 정지 중인 친구는 로그인·접속이 안 되고, 이유와 끝나는 때를 보여 줘요.
import crypto from 'node:crypto';
import { checkNickname } from './filter.js';
import { GameError } from './game.js';
import { levelFromExp, kstDate } from '../shared/rules.js';

const DAY = 86_400_000;

export class Admin {
  constructor(db, { game, auth, stats, friends, hub, safety, now = () => Date.now() }) {
    Object.assign(this, { db, game, auth, stats, friends, hub, safety, now });
    const cols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
    if (!cols.includes('suspended_until')) db.exec('ALTER TABLE users ADD COLUMN suspended_until INTEGER NOT NULL DEFAULT 0');
    if (!cols.includes('suspend_reason')) db.exec('ALTER TABLE users ADD COLUMN suspend_reason TEXT');
    db.exec(`CREATE TABLE IF NOT EXISTS admin_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, action TEXT NOT NULL,
      user_id INTEGER, nickname TEXT, detail TEXT, ip TEXT
    );
    CREATE INDEX IF NOT EXISTS admin_log_user ON admin_log(user_id, at);`);
  }

  log(action, user, detail = {}, ip = null) {
    this.db.prepare('INSERT INTO admin_log (at, action, user_id, nickname, detail, ip) VALUES (?, ?, ?, ?, ?, ?)')
      .run(this.now(), action, user?.id ?? null, user?.nickname ?? null, JSON.stringify(detail), ip);
  }

  user(id) {
    const u = this.db.prepare('SELECT id, nickname, coins, created_at, last_seen, suspended_until, suspend_reason, locked_until, friend_code FROM users WHERE id = ?').get(Number(id));
    if (!u) throw new GameError('없는 계정이에요.', 404);
    return u;
  }

  // 이용 정지 중이면 { until, reason }
  suspension(userId) {
    const r = this.db.prepare('SELECT suspended_until, suspend_reason FROM users WHERE id = ?').get(userId);
    return r && r.suspended_until > this.now() ? { until: r.suspended_until, reason: r.suspend_reason ?? '' } : null;
  }

  // ---------- 찾기 ----------
  // sort: recent(최근 접속) · new(최근 가입) · coins · name
  listUsers({ q = '', sort = 'recent', limit = 50, offset = 0 } = {}) {
    const order = { recent: 'COALESCE(u.last_seen, 0) DESC', new: 'u.created_at DESC', coins: 'u.coins DESC', name: 'u.nickname COLLATE NOCASE' }[sort] ?? 'COALESCE(u.last_seen, 0) DESC';
    const term = String(q).trim();
    const where = term ? (/^#?\d+$/.test(term) ? 'WHERE u.id = ?' : 'WHERE u.nickname LIKE ? OR u.friend_code = ?') : '';
    const args = term ? (/^#?\d+$/.test(term) ? [Number(term.replace('#', ''))] : [`%${term}%`, term.toUpperCase()]) : [];
    const lim = Math.max(1, Math.min(200, Number(limit) || 50)); const off = Math.max(0, Number(offset) || 0);
    const rows = this.db.prepare(`SELECT u.id, u.nickname, u.coins, u.created_at, u.last_seen, u.suspended_until,
        (SELECT COUNT(*) FROM friendships f WHERE f.user_id = u.id) AS friends,
        (SELECT COUNT(*) FROM abuse_reports r WHERE r.target_id = u.id) AS reported
      FROM users u ${where} ORDER BY ${order} LIMIT ? OFFSET ?`).all(...args, lim, off);
    const total = this.db.prepare(`SELECT COUNT(*) AS n FROM users u ${where}`).get(...args).n;
    const dogs = this.db.prepare('SELECT name, breed, exp FROM dogs WHERE user_id = ? ORDER BY id');
    const now = this.now();
    return {
      total,
      users: rows.map((u) => ({ ...u, suspended: u.suspended_until > now, dogs: dogs.all(u.id).map((d) => ({ name: d.name, breed: d.breed, level: levelFromExp(d.exp) })) })),
    };
  }

  // ---------- 자세히 ----------
  detail(id) {
    const u = this.user(id);
    const now = this.now();
    this.stats?.flush();
    const dogs = this.db.prepare('SELECT id, name, breed, personality, exp, stage, born_at FROM dogs WHERE user_id = ? ORDER BY id').all(u.id)
      .map((d) => ({ ...d, level: levelFromExp(d.exp) }));
    const friendRows = this.db.prepare(`SELECT u.id, u.nickname, f.created_at FROM friendships f JOIN users u ON u.id = f.friend_id WHERE f.user_id = ? ORDER BY u.nickname`).all(u.id);
    // 접속 기록: 날짜별(최근 90일), 그날 쓴 기능 수
    const days = this.db.prepare('SELECT day FROM active_days WHERE user_id = ? ORDER BY day DESC LIMIT 90').all(u.id).map((r) => r.day);
    const usage = this.db.prepare('SELECT day, key FROM usage_users WHERE user_id = ? AND day >= ? ORDER BY day DESC').all(u.id, kstDate(now - 30 * DAY));
    const byDay = {};
    for (const r of usage) (byDay[r.day] ??= []).push(r.key);
    const reportsAgainst = this.db.prepare(`SELECT r.reason, r.place, r.created_at, u.nickname AS reporter FROM abuse_reports r JOIN users u ON u.id = r.reporter_id WHERE r.target_id = ? ORDER BY r.created_at DESC LIMIT 30`).all(u.id);
    const reportsMade = this.db.prepare('SELECT COUNT(*) AS n FROM abuse_reports WHERE reporter_id = ?').get(u.id).n;
    const plazaBan = this.db.prepare('SELECT until FROM plaza_bans WHERE user_id = ?').get(u.id)?.until ?? null;
    const log = this.db.prepare('SELECT at, action, detail FROM admin_log WHERE user_id = ? ORDER BY at DESC LIMIT 30').all(u.id).map((r) => ({ ...r, detail: JSON.parse(r.detail ?? '{}') }));
    const sessions = this.db.prepare('SELECT COUNT(*) AS n FROM sessions WHERE user_id = ?').get(u.id).n;
    return {
      user: { ...u, suspended: u.suspended_until > now, locked: u.locked_until > now, sessions },
      online: this.hub?.isOnline?.(u.id) ?? false,
      dogs, friends: friendRows,
      access: { lastSeen: u.last_seen, days, byDay },
      reports: { against: reportsAgainst, made: reportsMade, plazaBanUntil: plazaBan && plazaBan > now ? plazaBan : null },
      log,
    };
  }

  // ---------- 조치 ----------
  // PIN 초기화: 새 4자리를 만들어 운영자에게 보여 주고, 다른 기기 로그인은 모두 끊어요
  resetPin(id, { reason = '', ip } = {}) {
    const u = this.user(id);
    const pin = String(crypto.randomInt(0, 10000)).padStart(4, '0');
    this.auth.setPin(u.id, pin);
    this.hub?.disconnectUser?.(u.id);
    this.log('resetPin', u, { reason }, ip);
    return { pin };
  }

  coins(id, amount, { reason = '', ip } = {}) {
    const u = this.user(id);
    const n = Math.trunc(Number(amount) || 0);
    if (!n || Math.abs(n) > 100_000) throw new GameError('코인은 1 ~ 100,000 사이로 넣어 주세요 (빼려면 -).');
    if (!String(reason).trim()) throw new GameError('왜 주는지(빼는지) 이유를 적어 주세요.');
    this.game.addCoins(u.id, n);
    const after = this.user(u.id).coins;
    this.log('coins', u, { amount: n, before: u.coins, after, reason }, ip);
    this.hub?.emitToUser?.(u.id, 'me:refresh', {});
    return { before: u.coins, after };
  }

  rename(id, nickname, { reason = '', ip } = {}) {
    const u = this.user(id);
    const nick = checkNickname(nickname);
    if (!nick.ok) throw new GameError(nick.reason);
    const taken = this.db.prepare('SELECT id FROM users WHERE nickname = ? AND id <> ?').get(nick.nickname, u.id);
    if (taken) throw new GameError('이미 누가 쓰고 있는 닉네임이에요.');
    this.db.prepare('UPDATE users SET nickname = ? WHERE id = ?').run(nick.nickname, u.id);
    this.log('rename', u, { from: u.nickname, to: nick.nickname, reason }, ip);
    this.hub?.emitToUser?.(u.id, 'me:refresh', {});
    return { nickname: nick.nickname };
  }

  suspend(id, hours, { reason = '', ip } = {}) {
    const u = this.user(id);
    const h = Math.max(1, Math.min(24 * 365, Number(hours) || 24));
    if (!String(reason).trim()) throw new GameError('정지 이유를 적어 주세요 (아이에게 보여요).');
    const until = this.now() + h * 3600_000;
    this.db.prepare('UPDATE users SET suspended_until = ?, suspend_reason = ? WHERE id = ?').run(until, String(reason).slice(0, 200), u.id);
    this.hub?.disconnectUser?.(u.id);
    this.log('suspend', u, { hours: h, until, reason }, ip);
    return { until };
  }

  unsuspend(id, { ip } = {}) {
    const u = this.user(id);
    this.db.prepare('UPDATE users SET suspended_until = 0, suspend_reason = NULL WHERE id = ?').run(u.id);
    this.log('unsuspend', u, {}, ip);
  }

  unlock(id, { ip } = {}) {
    const u = this.user(id);
    this.db.prepare('UPDATE users SET fail_count = 0, locked_until = 0 WHERE id = ?').run(u.id);
    this.log('unlock', u, {}, ip);
  }

  // 계정 삭제 (되돌릴 수 없어요): 닉네임을 한 번 더 적어야 지워요
  remove(id, confirmNickname, { reason = '', ip } = {}) {
    const u = this.user(id);
    if (String(confirmNickname ?? '').trim() !== u.nickname) throw new GameError('확인용 닉네임이 달라요.');
    if (!String(reason).trim()) throw new GameError('지우는 이유를 적어 주세요.');
    const friendIds = this.friends?.friendIds(u.id) ?? [];
    this.hub?.disconnectUser?.(u.id);
    this.db.prepare('DELETE FROM users WHERE id = ?').run(u.id);
    this.stats?.forget(u.id);
    for (const f of friendIds) this.hub?.emitToUser?.(f, 'friends:changed', {});
    this.log('delete', u, { reason, coins: u.coins }, ip);
  }

  // ---------- 운영 기록 · 접속 ----------
  history({ limit = 100 } = {}) {
    return this.db.prepare('SELECT * FROM admin_log ORDER BY at DESC LIMIT ?').all(Math.max(1, Math.min(500, Number(limit) || 100)))
      .map((r) => ({ ...r, detail: JSON.parse(r.detail ?? '{}') }));
  }

  // 날짜별 접속자 · 새 가입 (최근 days일)
  access(days = 30) {
    this.stats?.flush();
    const now = this.now();
    const from = kstDate(now - (days - 1) * DAY);
    const active = new Map(this.db.prepare('SELECT day, COUNT(*) AS n FROM active_days WHERE day >= ? GROUP BY day').all(from).map((r) => [r.day, r.n]));
    const signups = new Map(this.db.prepare(`SELECT date((created_at + 32400000) / 1000, 'unixepoch') AS day, COUNT(*) AS n FROM users WHERE created_at >= ? GROUP BY day`).all(now - days * DAY).map((r) => [r.day, r.n]));
    const out = [];
    for (let i = days - 1; i >= 0; i--) { const d = kstDate(now - i * DAY); out.push({ day: d, active: active.get(d) ?? 0, signups: signups.get(d) ?? 0 }); }
    return { days: out, recordsFrom: this.db.prepare('SELECT MIN(day) AS d FROM active_days').get().d };
  }
}
