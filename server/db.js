import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { levelFromExp } from '../shared/rules.js';
import { TALENTS, TALENT_PERSONALITY, RETIRED_ITEMS } from '../shared/data.js';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nickname TEXT NOT NULL UNIQUE COLLATE NOCASE,
  pin_hash TEXT NOT NULL,
  pin_salt TEXT NOT NULL,
  friend_code TEXT NOT NULL UNIQUE,
  coins INTEGER NOT NULL DEFAULT 0,
  owned TEXT NOT NULL DEFAULT '[]',
  room TEXT NOT NULL DEFAULT '{}',
  last_daily TEXT,
  minigame_date TEXT,
  minigame_plays INTEGER NOT NULL DEFAULT 0,
  fail_count INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS dogs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  breed TEXT NOT NULL,
  personality TEXT NOT NULL,
  fullness REAL NOT NULL,
  cleanliness REAL NOT NULL,
  affection REAL NOT NULL,
  fluff REAL NOT NULL DEFAULT 0,
  exp INTEGER NOT NULL DEFAULT 0,
  stage INTEGER NOT NULL DEFAULT 0,
  tricks TEXT NOT NULL DEFAULT '[]',
  equip TEXT NOT NULL DEFAULT '{}',
  school TEXT,
  born_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  data TEXT NOT NULL,
  read INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS reports_user ON reports(user_id, created_at);
CREATE TABLE IF NOT EXISTS friendships (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  friend_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, friend_id)
);
CREATE TABLE IF NOT EXISTS friend_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  from_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  UNIQUE (from_id, to_id)
);
CREATE TABLE IF NOT EXISTS minigames (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  started_at INTEGER NOT NULL,
  finished INTEGER NOT NULL DEFAULT 0,
  type TEXT NOT NULL DEFAULT 'catch'
);
CREATE TABLE IF NOT EXISTS blocks (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, blocked_id)
);
CREATE TABLE IF NOT EXISTS abuse_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reporter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  place TEXT,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS plaza_bans (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  until INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS bonds (
  a INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  b INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  points INTEGER NOT NULL DEFAULT 0,
  day TEXT,
  day_points INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (a, b)
);
`;

export function openDb(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  // 이전 버전 DB 업그레이드 (없는 칸만 추가해요)
  const ensure = (table, col, def) => {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
    if (!cols.includes(col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
  };
  ensure('minigames', 'type', "TEXT NOT NULL DEFAULT 'catch'");
  ensure('users', 'gacha_date', 'TEXT');
  ensure('users', 'train_progress', "TEXT NOT NULL DEFAULT '{}'");
  ensure('users', 'gacha_tickets', 'INTEGER NOT NULL DEFAULT 0');
  db.exec(`CREATE TABLE IF NOT EXISTS contest_tiers (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    game TEXT NOT NULL, tier INTEGER NOT NULL DEFAULT 0, best INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, game)
  )`);
  ensure('minigames', 'stage', 'INTEGER NOT NULL DEFAULT 1');
  // 친구 두 단계: 'code' = 친구 코드를 주고받은 진짜 친구(글자 채팅 가능), 'village' = 마을에서 만나 터치로 맺은 친구
  ensure('users', 'door', "TEXT NOT NULL DEFAULT 'friends'"); // 우리 집 문: friends(친구만, 기본) | all(모두) | locked(잠금)
  ensure('friendships', 'kind', "TEXT NOT NULL DEFAULT 'code'");
  ensure('friend_requests', 'kind', "TEXT NOT NULL DEFAULT 'code'");
  ensure('users', 'stage_stars', "TEXT NOT NULL DEFAULT '{}'"); // 놀이마다 단계별 별 { run: [3,1,…], catch: […] }
  ensure('users', 'challenge_day', 'TEXT'); // 오늘의 도전을 마친 날
  ensure('users', 'level_gifts', "TEXT NOT NULL DEFAULT '[]'"); // 아직 안 고른 레벨업 선물 (레벨 목록)
  ensure('users', 'gacha_since', "TEXT NOT NULL DEFAULT '{}'"); // 천장: 마지막 레어 이상·전설 뒤로 뽑은 횟수
  ensure('dogs', 'level', 'INTEGER NOT NULL DEFAULT 0'); // 보상을 받은 마지막 레벨 (0 = 아직 옮기기 전)
  ensure('dogs', 'talents', "TEXT NOT NULL DEFAULT '{}'");
  ensure('dogs', 'talent_day', "TEXT NOT NULL DEFAULT '{}'");
  ensure('dogs', 'title', 'TEXT');
  ensure('users', 'quest', "TEXT NOT NULL DEFAULT '{}'");
  ensure('users', 'stamps', 'INTEGER NOT NULL DEFAULT 0');
  ensure('users', 'stats', "TEXT NOT NULL DEFAULT '{}'");
  ensure('users', 'badges', "TEXT NOT NULL DEFAULT '[]'");
  ensure('users', 'showcase', "TEXT NOT NULL DEFAULT '[]'");
  ensure('users', 'seen_breeds', "TEXT NOT NULL DEFAULT '[]'");
  ensure('users', 'last_seen', 'INTEGER');
  ensure('users', 'letter_at', 'INTEGER');
  ensure('users', 'boosts', "TEXT NOT NULL DEFAULT '{}'");
  ensure('dogs', 'special', 'TEXT');
  ensure('dogs', 'base_breed', 'TEXT');
  ensure('dogs', 'original', 'INTEGER NOT NULL DEFAULT 0');
  ensure('users', 'active_dog', 'INTEGER');
  ensure('users', 'kibble', 'INTEGER NOT NULL DEFAULT 6');
  ensure('users', 'kibble_at', 'INTEGER');
  ensure('users', 'treats', "TEXT NOT NULL DEFAULT '{}'");
  ensure('users', 'runner', "TEXT NOT NULL DEFAULT '{}'");
  ensure('dogs', 'poop', "TEXT NOT NULL DEFAULT '{}'");
  ensure('dogs', 'parents', 'TEXT');
  db.exec(`CREATE TABLE IF NOT EXISTS scores (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    game TEXT NOT NULL,
    week TEXT NOT NULL,
    best INTEGER NOT NULL,
    dog TEXT,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, game, week)
  );
  CREATE INDEX IF NOT EXISTS scores_board ON scores(game, week, best DESC);
  CREATE TABLE IF NOT EXISTS lb_rewards (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    game TEXT NOT NULL,
    week TEXT NOT NULL,
    PRIMARY KEY (user_id, game, week)
  );`);
  ensure('dogs', 'kids', 'INTEGER NOT NULL DEFAULT 0');
  ensure('dogs', 'special_gift', 'INTEGER NOT NULL DEFAULT 0');
  ensure('dogs', 'train', "TEXT NOT NULL DEFAULT '{}'");
  ensure('users', 'ask', "TEXT NOT NULL DEFAULT '{}'");
  ensure('users', 'hearts', 'INTEGER NOT NULL DEFAULT 0');
  ensure('users', 'hearts_total', 'INTEGER NOT NULL DEFAULT 0');
  ensure('users', 'places', "TEXT NOT NULL DEFAULT '[]'");
  ensure('users', 'yard', "TEXT NOT NULL DEFAULT '{}'");
  ensure('users', 'sets', "TEXT NOT NULL DEFAULT '[]'");
  ensure('users', 'taste_day', "TEXT NOT NULL DEFAULT '{}'");
  ensure('dogs', 'tastes', "TEXT NOT NULL DEFAULT '{}'");
  ensure('users', 'cafe', "TEXT NOT NULL DEFAULT '{}'");
  ensure('users', 'spa', "TEXT NOT NULL DEFAULT '{}'");
  ensure('users', 'dreams', "TEXT NOT NULL DEFAULT '{}'");
  db.exec(`CREATE TABLE IF NOT EXISTS news (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS news_user ON news(user_id, created_at);`);
  ensure('minigames', 'course', 'TEXT');
  ensure('minigames', 'exam', 'TEXT');
  db.exec(`CREATE TABLE IF NOT EXISTS wishes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    from_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    to_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    from_dog INTEGER NOT NULL,
    to_dog INTEGER,
    status TEXT NOT NULL DEFAULT 'pending',
    baby TEXT,
    created_at INTEGER NOT NULL,
    arrives_at INTEGER,
    delivered INTEGER NOT NULL DEFAULT 0
  );`);
  ensure('abuse_reports', 'resolved', 'INTEGER NOT NULL DEFAULT 0');
  ensure('users', 'trade_locks', "TEXT NOT NULL DEFAULT '{}'");
  allowManyDogs(db);
  db.exec(`CREATE INDEX IF NOT EXISTS dogs_user ON dogs(user_id);
  CREATE TABLE IF NOT EXISTS trades (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    from_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    to_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    give TEXT NOT NULL,
    ask TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at INTEGER NOT NULL,
    done_at INTEGER
  );
  CREATE INDEX IF NOT EXISTS trades_to ON trades(to_id, status);
  CREATE INDEX IF NOT EXISTS trades_from ON trades(from_id, status);`);
  ensure('users', 'boost_day', "TEXT NOT NULL DEFAULT '{}'");
  ensure('minigames', 'revives', 'INTEGER NOT NULL DEFAULT 0');
  ensure('dogs', 'birthday', 'TEXT'); // 'MM-DD'
  ensure('dogs', 'bday_year', 'INTEGER NOT NULL DEFAULT 0'); // 마지막으로 생일을 축하한 해
  ensure('dogs', 'bday_count', 'INTEGER NOT NULL DEFAULT 0');
  ensure('dogs', 'bday_changed', 'INTEGER');
  ensure('minigames', 'boosters', "TEXT NOT NULL DEFAULT '[]'");
  db.exec(`CREATE TABLE IF NOT EXISTS mail (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    data TEXT NOT NULL,
    opened INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS mail_user ON mail(user_id, created_at);`);
  migrateLevels(db);
  retireItems(db);
  return db;
}

// 예전 DB는 한 계정에 강아지 한 마리만 둘 수 있었어요(user_id UNIQUE). 둘째 입양을 위해 표를 다시 만들어요.
function allowManyDogs(db) {
  const row = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'dogs'").get();
  if (!row || !/user_id INTEGER NOT NULL UNIQUE/.test(row.sql)) return;
  const sql = row.sql.replace('user_id INTEGER NOT NULL UNIQUE', 'user_id INTEGER NOT NULL').replace(/CREATE TABLE (IF NOT EXISTS )?"?dogs"?/, 'CREATE TABLE dogs_new');
  const cols = db.prepare('PRAGMA table_info(dogs)').all().map((c) => c.name).join(', ');
  db.exec('PRAGMA foreign_keys = OFF; BEGIN');
  try {
    db.exec(sql);
    db.exec(`INSERT INTO dogs_new (${cols}) SELECT ${cols} FROM dogs; DROP TABLE dogs; ALTER TABLE dogs_new RENAME TO dogs;`);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  } finally {
    db.exec('PRAGMA foreign_keys = ON');
  }
}

// 레벨이 생기기 전부터 함께한 강아지: 지금 경험치만큼 레벨을 매기고(보상은 이미 받은 셈),
// 그동안 함께한 만큼 재능도 조금 채워 줘요.
export function migrateLevels(db) {
  const rows = db.prepare('SELECT id, exp, personality FROM dogs WHERE level = 0').all();
  const upd = db.prepare('UPDATE dogs SET level = ?, talents = ? WHERE id = ?');
  for (const r of rows) {
    const level = levelFromExp(r.exp);
    const fav = TALENT_PERSONALITY[r.personality];
    const talents = Object.fromEntries(Object.keys(TALENTS).map((k) => [k, Math.min(80, Math.floor((level - 1) * (k === fav ? 2.5 : 1.5)))]));
    upd.run(level, JSON.stringify(talents), r.id);
  }
}

// 그만 쓰는 아이템(RETIRED_ITEMS): 가방·입은 옷·기다리는 교환에서 빼고, 대신 선물을 우편으로 보내요.
// 다 뺀 다음에는 남은 게 없어서 몇 번을 다시 돌려도 같아요.
export function retireItems(db, now = Date.now()) {
  const ids = Object.keys(RETIRED_ITEMS);
  const has = (txt) => ids.some((id) => txt.includes(`"${id}"`));
  const users = db.prepare('SELECT id, owned FROM users').all().filter((u) => has(u.owned));
  const dogs = db.prepare('SELECT id, user_id, equip FROM dogs').all().filter((d) => has(d.equip));
  const trades = db.prepare("SELECT id, give, ask FROM trades WHERE status = 'pending'").all().filter((t) => has(t.give) || has(t.ask));
  if (!users.length && !dogs.length && !trades.length) return;
  tx(db, () => {
    for (const d of dogs) {
      const eq = JSON.parse(d.equip);
      for (const [slot, id] of Object.entries(eq)) if (RETIRED_ITEMS[id]) eq[slot] = null;
      db.prepare('UPDATE dogs SET equip = ? WHERE id = ?').run(JSON.stringify(eq), d.id);
    }
    for (const t of trades) db.prepare("UPDATE trades SET status = 'cancelled', done_at = ? WHERE id = ?").run(now, t.id);
    const mail = db.prepare('INSERT INTO mail (user_id, kind, data, created_at) VALUES (?, ?, ?, ?)');
    for (const u of users) {
      const owned = JSON.parse(u.owned);
      const gone = owned.filter((id) => RETIRED_ITEMS[id]);
      const keep = owned.filter((id) => !RETIRED_ITEMS[id]);
      for (const id of gone) {
        const r = RETIRED_ITEMS[id];
        const item = r.item && !keep.includes(r.item) ? r.item : null;
        mail.run(u.id, 'notice', JSON.stringify({
          from: '멍뭉고치', title: `${r.name} 대신 선물이에요`,
          body: item ? `${r.name}(이)가 새 모습으로 바뀌었어요. 편지를 열면 받을 수 있어요! 🎁` : `${r.name}(은)는 이제 입을 수 없게 됐어요. 미안한 마음을 담아 뼈다귀를 보내요. 편지를 열어 받아 주세요! 🦴`,
          ...(item ? { item } : { coins: r.coins ?? 50 }),
        }), now);
      }
      db.prepare('UPDATE users SET owned = ? WHERE id = ?').run(JSON.stringify(keep), u.id);
    }
  });
}

// BEGIN/COMMIT 헬퍼
export function tx(db, fn) {
  db.exec('BEGIN');
  try {
    const out = fn();
    db.exec('COMMIT');
    return out;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
