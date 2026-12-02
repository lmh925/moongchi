// 🔧 개발용 조회 API (읽기 전용): 개발자가 서버 밖에서 실제 데이터를 보고 게임을 고칠 수 있게
// - 열쇠: 환경 변수 DEV_READ_TOKEN (운영자 코드와 따로). 요청 머리에 "Authorization: Bearer <토큰>". 없으면 이 주소들은 아예 없는 척해요.
// - DB를 "읽기 전용"으로 따로 열어서, SQL을 보내도 고치기·지우기는 SQLite가 막아요.
// - 비밀번호(PIN) 해시·소금·로그인 토큰 칸은 결과에서 빼요. 한 번에 최대 1000줄.
// - 누가 무엇을 조회했는지 서버 기록(로그)에 남겨요.
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { GameError } from './game.js';

const SECRET_COL = /(^|_)(pin_hash|pin_salt|token_hash|hash|salt|secret|token)$/i;
const MAX_ROWS = 1000;

function clean(row) {
  const out = {};
  for (const [k, v] of Object.entries(row)) if (!SECRET_COL.test(k)) out[k] = typeof v === 'bigint' ? Number(v) : v;
  return out;
}

export function installDevApi(api, { dbFile, db, stats, limiter, wrap, log = console }) {
  const devOnly = (req, res, next) => {
    const token = process.env.DEV_READ_TOKEN;
    if (!token) return res.status(404).json({ error: '없는 주소예요.' });
    const got = String(req.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
    const a = Buffer.from(got); const b = Buffer.from(token);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.status(401).json({ error: '개발 열쇠가 맞지 않아요.' });
    next();
  };
  // 읽기 전용 연결 (메모리 DB로 도는 테스트에서는 같은 연결을 쓰되, SELECT만 받아요)
  let ro = null;
  const reader = () => {
    if (dbFile === ':memory:') return db;
    ro ??= new DatabaseSync(dbFile, { readOnly: true });
    return ro;
  };
  const run = (sql, params = []) => {
    const q = String(sql ?? '').trim().replace(/;\s*$/, '');
    if (!q) throw new GameError('SQL을 보내 주세요.');
    if (q.includes(';')) throw new GameError('한 번에 한 문장만 보낼 수 있어요.');
    if (!/^(select|with|pragma\s+table_info|explain)\b/i.test(q)) throw new GameError('조회(SELECT)만 할 수 있어요.');
    const st = reader().prepare(q);
    const rows = [];
    for (const r of st.iterate(...(Array.isArray(params) ? params : []))) {
      rows.push(clean(r));
      if (rows.length >= MAX_ROWS) break;
    }
    return { rows, count: rows.length, truncated: rows.length >= MAX_ROWS };
  };
  const audit = (req, what) => log.info?.(`[dev] ${new Date().toISOString()} ${req.ip} ${what}`.slice(0, 500));

  api.get('/dev/ping', limiter(120, 10 * 60_000), devOnly, wrap(() => ({ ok: true, readOnly: dbFile !== ':memory:' })));
  // 표와 칸 목록
  api.get('/dev/schema', limiter(120, 10 * 60_000), devOnly, wrap((req) => {
    audit(req, 'schema');
    const tables = run("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").rows.map((t) => t.name);
    return Object.fromEntries(tables.map((t) => [t, run(`PRAGMA table_info(${JSON.stringify(t)})`).rows.map((c) => `${c.name} ${c.type}`.trim())]));
  }));
  // 한눈에 보기: 가입·접속·견종·레벨·코인
  api.get('/dev/overview', limiter(120, 10 * 60_000), devOnly, wrap((req) => {
    audit(req, 'overview');
    const now = Date.now(); const day = 86_400_000;
    const one = (sql, ...p) => run(sql, p).rows[0];
    return {
      at: now,
      users: one('SELECT COUNT(*) AS n FROM users').n,
      dogs: one('SELECT COUNT(*) AS n FROM dogs').n,
      active: { d1: one('SELECT COUNT(*) AS n FROM users WHERE last_seen >= ?', now - day).n, d7: one('SELECT COUNT(*) AS n FROM users WHERE last_seen >= ?', now - 7 * day).n, d30: one('SELECT COUNT(*) AS n FROM users WHERE last_seen >= ?', now - 30 * day).n },
      breeds: run('SELECT d.breed, COUNT(*) AS n, SUM(CASE WHEN u.last_seen >= ? THEN 1 ELSE 0 END) AS active30 FROM dogs d JOIN users u ON u.id = d.user_id GROUP BY d.breed ORDER BY active30 DESC, n DESC', [now - 30 * day]).rows,
      levels: run('SELECT level, COUNT(*) AS n FROM dogs GROUP BY level ORDER BY level').rows,
      coins: one('SELECT MIN(coins) AS min, AVG(coins) AS avg, MAX(coins) AS max, SUM(coins) AS sum FROM users'),
      signups: run('SELECT date((created_at + 32400000) / 1000, \'unixepoch\') AS day, COUNT(*) AS n FROM users WHERE created_at >= ? GROUP BY day ORDER BY day', [now - 30 * day]).rows,
    };
  }));
  // 놀이 통계 (관리자 화면과 같은 것)
  api.get('/dev/play-stats', limiter(120, 10 * 60_000), devOnly, wrap((req) => { audit(req, 'play-stats'); return stats.report(Math.min(90, Math.max(1, Number(req.query.days) || 7))); }));
  // 자유 조회: { sql, params }
  api.post('/dev/sql', limiter(300, 10 * 60_000), devOnly, wrap((req) => {
    audit(req, `sql ${String(req.body?.sql ?? '').replace(/\s+/g, ' ')}`);
    try { return run(req.body?.sql, req.body?.params); } catch (err) { throw err instanceof GameError ? err : new GameError(`SQL 오류: ${err.message}`); }
  }));
}
