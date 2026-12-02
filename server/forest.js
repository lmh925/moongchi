// 🌲 탐험 숲 (새 앱): 판을 시작하면 서버가 기록표를 만들고, 끝나면 깬 층·친구가 된 몬스터·주운 코인을 검사해서 보상해요.
// - 하루 3판까지 보상(그다음은 연습), 강아지 Lv 10부터.
// - 걸린 시간보다 많은 층, 층마다 나올 수 있는 수보다 많은 몬스터, 그 구역에 없는 몬스터, 너무 많은 코인은 인정하지 않아요.
import crypto from 'node:crypto';
import { FOREST } from '../shared/data.js';
import { kstDate, forestFloor, forestStats, forestStarts } from '../shared/rules.js';
import { GameError } from './game.js';
import { tx } from './db.js';

const ZONE_IDS = FOREST.zones.map((z) => z.id);

export class Forest {
  constructor(db, { game }) {
    this.db = db;
    this.game = game;
    const cols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
    if (!cols.includes('forest')) db.exec("ALTER TABLE users ADD COLUMN forest TEXT NOT NULL DEFAULT '{}'");
    db.exec(`CREATE TABLE IF NOT EXISTS forest_runs (
      id TEXT PRIMARY KEY, user_id INTEGER NOT NULL, zone TEXT NOT NULL, from_floor INTEGER NOT NULL,
      started_at INTEGER NOT NULL, rewarded INTEGER NOT NULL DEFAULT 1, finished INTEGER NOT NULL DEFAULT 0
    )`);
  }

  now() { return this.game.now(); }

  get(userId) {
    const raw = JSON.parse(this.db.prepare('SELECT forest FROM users WHERE id = ?').get(userId)?.forest ?? '{}');
    return {
      best: Object.fromEntries(ZONE_IDS.map((z) => [z, raw.best?.[z] ?? 0])),
      codex: raw.codex ?? {},
      day: raw.day ?? { date: null, runs: 0 },
      runs: raw.runs ?? 0,
    };
  }

  save(userId, f) { this.db.prepare('UPDATE users SET forest = ? WHERE id = ?').run(JSON.stringify(f), userId); }

  runsLeft(f) { return Math.max(0, FOREST.dailyRuns - (f.day.date === kstDate(this.now()) ? f.day.runs : 0)); }

  view(userId) {
    const f = this.get(userId);
    const dog = this.game.loadDog(userId);
    const level = dog?.level ?? 1;
    return {
      unlocked: level >= FOREST.needLevel, needLevel: FOREST.needLevel,
      runsLeft: this.runsLeft(f),
      zones: FOREST.zones.map((z, i) => ({
        id: z.id, name: z.name, emoji: z.emoji, best: f.best[z.id],
        open: i === 0 || f.best[FOREST.zones[i - 1].id] >= FOREST.floors,
        cleared: f.best[z.id] >= FOREST.floors,
        starts: forestStarts(f.best[z.id]),
      })),
      codex: f.codex,
      stats: forestStats(dog?.talents ?? {}),
    };
  }

  start(userId, zone, from = 1) {
    const v = this.view(userId);
    if (!v.unlocked) throw new GameError(`강아지가 Lv ${FOREST.needLevel}이 되면 탐험 숲에 갈 수 있어요.`);
    const z = v.zones.find((x) => x.id === zone);
    if (!z) throw new GameError('없는 곳이에요.');
    if (!z.open) throw new GameError('앞 구역의 보스를 먼저 이겨요!');
    const start = Math.floor(Number(from) || 1);
    if (!z.starts.includes(start)) throw new GameError('아직 거기서 시작할 수 없어요.');
    const f = this.get(userId);
    const today = kstDate(this.now());
    if (f.day.date !== today) f.day = { date: today, runs: 0 };
    const rewarded = f.day.runs < FOREST.dailyRuns;
    if (rewarded) f.day.runs += 1; // 시작할 때 한 판을 써요 (중간에 나가도)
    this.save(userId, f);
    const id = crypto.randomBytes(10).toString('hex');
    this.db.prepare('INSERT INTO forest_runs (id, user_id, zone, from_floor, started_at, rewarded) VALUES (?, ?, ?, ?, ?, ?)')
      .run(id, userId, zone, start, this.now(), rewarded ? 1 : 0);
    return { runId: id, zone, from: start, rewarded, stats: v.stats, runsLeft: this.runsLeft(f) };
  }

  // report: { floors: 깬 층 수, friends: { 몬스터: 마리 }, coins, treasures, boss: 보스를 이겼는지 }
  finish(userId, runId, report = {}) {
    const r = tx(this.db, () => {
      const run = this.db.prepare('SELECT * FROM forest_runs WHERE id = ? AND user_id = ?').get(String(runId), userId);
      if (!run || run.finished) throw new GameError('이미 끝난 탐험이에요.');
      this.db.prepare('UPDATE forest_runs SET finished = 1 WHERE id = ?').run(run.id);
      const zi = ZONE_IDS.indexOf(run.zone);
      const zone = FOREST.zones[zi];
      const elapsed = this.now() - run.started_at;
      // 깬 층: 남은 층 수 · 걸린 시간 안에서만
      const maxFloors = FOREST.floors - run.from_floor + 1;
      const floors = Math.max(0, Math.min(maxFloors, Math.floor(elapsed / FOREST.minMsPerFloor), Math.floor(Number(report.floors) || 0)));
      const lastFloor = run.from_floor + floors - 1; // 마지막으로 깬 층
      const boss = !!report.boss && lastFloor >= FOREST.floors;
      // 몬스터 친구: 깬 층 + 지금 층에서 나올 수 있는 만큼만, 그 구역 몬스터만
      let cap = 0;
      for (let fl = run.from_floor; fl <= Math.min(FOREST.floors, lastFloor + 1); fl++) cap += forestFloor(zi, fl).count;
      const allowed = new Set([...zone.monsters]);
      const friends = {};
      let total = 0;
      for (const [id, n] of Object.entries(report.friends ?? {})) {
        if (!allowed.has(id)) continue;
        const k = Math.max(0, Math.min(cap - total, Math.floor(Number(n) || 0)));
        if (k) { friends[id] = k; total += k; }
      }
      if (boss) friends[zone.boss] = 1;
      const treasures = Math.max(0, Math.min((floors + 1) * FOREST.maxTreasurePerFloor, Math.floor(Number(report.treasures) || 0)));
      const dog = this.game.loadDog(userId);
      const stats = forestStats(dog?.talents ?? {});
      const maxCoins = Math.ceil((total * FOREST.coinsPerFriend[1] + treasures * FOREST.treasureCoins) * stats.coinBonus);
      const coins = run.rewarded ? Math.max(0, Math.min(maxCoins, Math.floor(Number(report.coins) || 0))) : 0;
      const f = this.get(userId);
      for (const [id, n] of Object.entries(friends)) f.codex[id] = (f.codex[id] ?? 0) + n;
      const before = f.best[run.zone];
      f.best[run.zone] = Math.max(before, lastFloor);
      f.runs += 1;
      this.save(userId, f);
      if (coins) this.game.addCoins(userId, coins);
      const firstBoss = boss && before < FOREST.floors;
      const exp = run.rewarded ? floors * FOREST.expPerFloor + (boss ? FOREST.bossExp : 0) : 0;
      return {
        floors, lastFloor, friends, coins, treasures, boss, firstBoss, rewarded: !!run.rewarded, exp,
        newBest: f.best[run.zone] > before ? f.best[run.zone] : null,
        nextZone: firstBoss && FOREST.zones[zi + 1] ? FOREST.zones[zi + 1].name : null,
      };
    });
    // 강아지 경험치 · 튼튼/호기심 재능 (트랜잭션 밖에서)
    r.events = r.exp ? this.game.grant(userId, { exp: r.exp, talents: FOREST.talentGain }) : [];
    r.view = this.view(userId);
    return r;
  }
}
