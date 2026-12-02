// 🛡️ 멍뭉 디펜스 (새 앱): 스테이지를 시작하면 서버가 기록표를 만들고, 끝나면 버틴 웨이브·남은 간식·친구가 된 몬스터를 검사해서 보상해요.
// - 스테이지는 깬 다음 것까지만 열려요. 하루 5판까지 코인·경험치, 별을 처음 받을 때 보너스는 언제나.
// - 걸린 시간보다 많은 웨이브, 남은 간식보다 많은 별, 나올 수 있는 수보다 많은 몬스터는 인정하지 않아요.
import crypto from 'node:crypto';
import { DEFENSE } from '../shared/data.js';
import { kstDate, defenseStage, defenseMonsterCap, defenseStars, defenseTowersFor, DEFENSE_STAGES } from '../shared/rules.js';
import { GameError } from './game.js';
import { tx } from './db.js';

export class Defense {
  constructor(db, { game }) {
    this.db = db;
    this.game = game;
    const cols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
    if (!cols.includes('defense')) db.exec("ALTER TABLE users ADD COLUMN defense TEXT NOT NULL DEFAULT '{}'");
    db.exec(`CREATE TABLE IF NOT EXISTS defense_runs (
      id TEXT PRIMARY KEY, user_id INTEGER NOT NULL, stage INTEGER NOT NULL,
      started_at INTEGER NOT NULL, rewarded INTEGER NOT NULL DEFAULT 1, finished INTEGER NOT NULL DEFAULT 0
    )`);
  }

  now() { return this.game.now(); }

  get(userId) {
    const raw = JSON.parse(this.db.prepare('SELECT defense FROM users WHERE id = ?').get(userId)?.defense ?? '{}');
    return { stars: raw.stars ?? {}, codex: raw.codex ?? {}, day: raw.day ?? { date: null, runs: 0 }, plays: raw.plays ?? 0 };
  }

  save(userId, d) { this.db.prepare('UPDATE users SET defense = ? WHERE id = ?').run(JSON.stringify(d), userId); }

  runsLeft(d) { return Math.max(0, DEFENSE.dailyRewarded - (d.day.date === kstDate(this.now()) ? d.day.runs : 0)); }

  // 깬 스테이지 바로 다음까지 열려요
  maxOpen(d) {
    let n = 1;
    while (n < DEFENSE_STAGES && (d.stars[n] ?? 0) > 0) n += 1;
    return n;
  }

  view(userId) {
    const d = this.get(userId);
    const level = this.game.loadDog(userId)?.level ?? 1;
    return {
      unlocked: level >= DEFENSE.needLevel, needLevel: DEFENSE.needLevel,
      runsLeft: this.runsLeft(d), maxOpen: this.maxOpen(d), stars: d.stars, codex: d.codex,
      totalStars: Object.values(d.stars).reduce((a, b) => a + b, 0),
    };
  }

  start(userId, stage) {
    const v = this.view(userId);
    if (!v.unlocked) throw new GameError(`강아지가 Lv ${DEFENSE.needLevel}이 되면 간식 창고를 지킬 수 있어요.`);
    const n = Math.floor(Number(stage) || 0);
    if (n < 1 || n > DEFENSE_STAGES) throw new GameError('없는 스테이지예요.');
    if (n > v.maxOpen) throw new GameError('앞 스테이지를 먼저 깨요!');
    const d = this.get(userId);
    const today = kstDate(this.now());
    if (d.day.date !== today) d.day = { date: today, runs: 0 };
    const rewarded = d.day.runs < DEFENSE.dailyRewarded;
    if (rewarded) d.day.runs += 1;
    this.save(userId, d);
    const id = crypto.randomBytes(10).toString('hex');
    this.db.prepare('INSERT INTO defense_runs (id, user_id, stage, started_at, rewarded) VALUES (?, ?, ?, ?, ?)').run(id, userId, n, this.now(), rewarded ? 1 : 0);
    return { runId: id, stage: n, rewarded, runsLeft: this.runsLeft(d), towers: defenseTowersFor(n), best: d.stars[n] ?? 0 };
  }

  // report: { waves: 버틴 웨이브 수, lives: 남은 간식, friends: { 몬스터: 마리 } }
  finish(userId, runId, report = {}) {
    const r = tx(this.db, () => {
      const run = this.db.prepare('SELECT * FROM defense_runs WHERE id = ? AND user_id = ?').get(String(runId), userId);
      if (!run || run.finished) throw new GameError('이미 끝난 판이에요.');
      this.db.prepare('UPDATE defense_runs SET finished = 1 WHERE id = ?').run(run.id);
      const st = defenseStage(run.stage);
      const elapsed = this.now() - run.started_at;
      const waves = Math.max(0, Math.min(st.waves.length, Math.floor(elapsed / DEFENSE.minMsPerWave), Math.floor(Number(report.waves) || 0)));
      const cleared = waves === st.waves.length;
      const lives = Math.max(0, Math.min(DEFENSE.lives, Math.floor(Number(report.lives) || 0)));
      const stars = cleared ? defenseStars(lives) : 0;
      // 친구가 된 몬스터: 나온 웨이브(+지금 웨이브) 안에서, 그 지역 몬스터만
      const A = DEFENSE.areas[st.area];
      const allowed = new Set([...A.monsters, A.boss]);
      let cap = defenseMonsterCap(st, Math.min(st.waves.length, waves + 1));
      const friends = {};
      for (const [id, n] of Object.entries(report.friends ?? {})) {
        if (!allowed.has(id)) continue;
        const k = Math.max(0, Math.min(cap, Math.floor(Number(n) || 0)));
        if (k) { friends[id] = k; cap -= k; }
      }
      if (friends[A.boss] && !(st.boss && cleared)) delete friends[A.boss];
      const d = this.get(userId);
      const before = d.stars[run.stage] ?? 0;
      const newStars = Math.max(0, stars - before);
      if (stars > before) d.stars[run.stage] = stars;
      for (const [id, n] of Object.entries(friends)) d.codex[id] = (d.codex[id] ?? 0) + n;
      d.plays += 1;
      this.save(userId, d);
      const R = DEFENSE.reward;
      const play = run.rewarded ? Math.round((R.base + R.perStage * run.stage) * (cleared ? stars / 3 : waves / st.waves.length / 2)) : 0;
      const bonus = newStars * R.starFirst;
      const coins = play + bonus;
      if (coins) this.game.addCoins(userId, coins);
      const exp = run.rewarded ? R.exp + stars * R.expPerStar : 0;
      return { stage: run.stage, waves, total: st.waves.length, cleared, lives, stars, newStars, coins, play, bonus, exp, friends, rewarded: !!run.rewarded, next: cleared && run.stage < DEFENSE_STAGES && before === 0 ? run.stage + 1 : null };
    });
    r.events = r.exp ? this.game.grant(userId, { exp: r.exp, talents: DEFENSE.talentGain }) : [];
    r.view = this.view(userId);
    return r;
  }
}
