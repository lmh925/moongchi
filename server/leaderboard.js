// 이번 주 랭킹: 놀이마다 이번 주 최고 기록을 모아요. 매주 월요일(한국 시간)에 새로 시작해요.
import crypto from 'node:crypto';
import { LEADERBOARD, CONTEST } from '../shared/data.js';
import { kstDate, HOUR, contestTierFor, contestNext } from '../shared/rules.js';
import { GameError } from './game.js';

// 한국 시간 기준 그 주 월요일 날짜 (YYYY-MM-DD)
export function weekKey(now) {
  const k = new Date(now + 9 * HOUR);
  const day = (k.getUTCDay() + 6) % 7; // 월=0
  return kstDate(now - day * 24 * HOUR);
}

export class Leaderboard {
  constructor(db, { game, friends, safety, progress }) {
    this.db = db;
    this.game = game;
    this.friends = friends;
    this.safety = safety;
    this.progress = progress;
  }

  now() { return this.game.now(); }

  submit(userId, game, score) {
    if (!LEADERBOARD.games[game]) return null;
    score = Math.max(0, Math.floor(Number(score) || 0));
    if (!score) return null;
    const week = weekKey(this.now());
    const prev = this.db.prepare('SELECT best FROM scores WHERE user_id = ? AND game = ? AND week = ?').get(userId, game, week)?.best ?? 0;
    if (score > prev) {
      const d = this.game.loadDog(userId);
      const dog = d ? { name: d.name, breed: d.breed, stage: d.stage, equip: d.equip } : null;
      this.db.prepare(`INSERT INTO scores (user_id, game, week, best, dog, updated_at) VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, game, week) DO UPDATE SET best = excluded.best, dog = excluded.dog, updated_at = excluded.updated_at`)
        .run(userId, game, week, score, JSON.stringify(dog), this.now());
    }
    const best = Math.max(prev, score);
    const contest = this.promote(userId, game, score);
    return { best, newBest: score > prev, game, ...contest };
  }

  // 🏆 대회 등급: 한 판 점수가 목표를 넘으면 올라가요 (내려가지 않아요). 오를 때마다 선물
  tierOf(userId, game) {
    const row = this.db.prepare('SELECT tier, best FROM contest_tiers WHERE user_id = ? AND game = ?').get(userId, game);
    if (row) return row;
    // 대회 등급이 생기기 전 기록이 있으면 그 최고 기록으로 처음 등급을 정해요 (선물 없이)
    const best = this.db.prepare('SELECT MAX(best) AS b FROM scores WHERE user_id = ? AND game = ?').get(userId, game)?.b ?? 0;
    if (!best || !CONTEST.targets[game]) return { tier: 0, best: 0 };
    const tier = contestTierFor(game, best);
    this.db.prepare('INSERT OR IGNORE INTO contest_tiers (user_id, game, tier, best, updated_at) VALUES (?, ?, ?, ?, ?)').run(userId, game, tier, best, this.now());
    return { tier, best };
  }

  promote(userId, game, score) {
    if (!CONTEST.targets[game]) return {};
    const cur = this.tierOf(userId, game);
    const reached = contestTierFor(game, score);
    const tier = Math.max(cur.tier, reached);
    this.db.prepare(`INSERT INTO contest_tiers (user_id, game, tier, best, updated_at) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(user_id, game) DO UPDATE SET tier = excluded.tier, best = MAX(best, excluded.best), updated_at = excluded.updated_at`)
      .run(userId, game, tier, Math.max(cur.best, score), this.now());
    const promoted = [];
    for (let t = cur.tier + 1; t <= tier; t++) {
      const T = CONTEST.tiers[t];
      if (T.coins) this.game.addCoins(userId, T.coins);
      if (T.tickets) this.db.prepare('UPDATE users SET gacha_tickets = gacha_tickets + ? WHERE id = ?').run(T.tickets, userId);
      promoted.push({ tier: t, name: T.name, emoji: T.emoji, coins: T.coins ?? 0, tickets: T.tickets ?? 0 });
    }
    const events = promoted.length ? [{ type: 'contestUp', game, contest: CONTEST.contests[game], ...promoted[promoted.length - 1], all: promoted }] : [];
    if (tier === CONTEST.tiers.length - 1 && cur.tier < tier) events.push(...(this.progress?.track(userId, 'champion') ?? []));
    return { tier, next: contestNext(game, tier), promoted, events };
  }

  // 놀이마다 내 등급 (놀이 탭·대회 화면용)
  tiers(userId) {
    return Object.fromEntries(Object.keys(CONTEST.targets).map((g) => {
      const t = this.tierOf(userId, g);
      return [g, { tier: t.tier, best: t.best, next: contestNext(g, t.tier) }];
    }));
  }

  rankOf(userId, game, week) {
    const mine = this.db.prepare('SELECT best, updated_at FROM scores WHERE user_id = ? AND game = ? AND week = ?').get(userId, game, week);
    if (!mine) return null;
    // 같은 점수면 먼저 세운 기록이 앞이에요
    return 1 + this.db.prepare('SELECT COUNT(*) AS n FROM scores WHERE game = ? AND week = ? AND (best > ? OR (best = ? AND updated_at < ?))')
      .get(game, week, mine.best, mine.best, mine.updated_at).n;
  }

  row(r, rank, viewerId) {
    return { rank, userId: r.user_id, nickname: r.nickname, score: r.best, dog: r.dog ? JSON.parse(r.dog) : null, me: r.user_id === viewerId };
  }

  board(userId, game, scope = 'friends') {
    if (!LEADERBOARD.games[game]) throw new GameError('그런 놀이는 없어요.');
    const week = weekKey(this.now());
    const hidden = new Set(this.safety ? this.safety.blockedBy(userId) : []);
    let list;
    scope = 'friends'; // 전체 공개 순위는 없애고 친구끼리만 봐요
    if (scope === 'all') {
      list = this.db.prepare(`SELECT s.*, u.nickname FROM scores s JOIN users u ON u.id = s.user_id WHERE s.game = ? AND s.week = ?
        ORDER BY s.best DESC, s.updated_at ASC LIMIT ?`).all(game, week, LEADERBOARD.top + hidden.size)
        .filter((r) => !hidden.has(r.user_id)).slice(0, LEADERBOARD.top);
    } else {
      const ids = [userId, ...this.friends.friendIds(userId)];
      list = this.db.prepare(`SELECT s.*, u.nickname FROM scores s JOIN users u ON u.id = s.user_id WHERE s.game = ? AND s.week = ?
        AND s.user_id IN (${ids.map(() => '?').join(',')}) ORDER BY s.best DESC, s.updated_at ASC`).all(game, week, ...ids);
    }
    const mine = this.db.prepare('SELECT best FROM scores WHERE user_id = ? AND game = ? AND week = ?').get(userId, game, week);
    const my = this.tierOf(userId, game);
    return {
      week, game, scope,
      entries: list.map((r, i) => ({ ...this.row(r, i + 1, userId), tier: this.tierOf(r.user_id, game).tier })),
      mine: mine ? { score: mine.best } : null,
      contest: { tier: my.tier, best: my.best, next: contestNext(game, my.tier) },
      endsAt: Date.parse(`${week}T00:00:00+09:00`) + 7 * 24 * HOUR,
    };
  }

  // 지난주 1~3등 선물 (/me 때마다 확인, 한 번만)
  rewardLastWeek(userId) {
    return []; // 대회 등급으로 바뀌어서 1~3등 선물은 더 주지 않아요 (아래는 예전 방식)
    // eslint-disable-next-line no-unreachable
    const last = weekKey(this.now() - 7 * 24 * HOUR);
    const events = [];
    for (const game of Object.keys(LEADERBOARD.games)) {
      const rank = this.rankOf(userId, game, last);
      if (!rank || rank > LEADERBOARD.rewards.length) continue;
      const done = this.db.prepare('INSERT OR IGNORE INTO lb_rewards (user_id, game, week) VALUES (?, ?, ?)').run(userId, game, last).changes;
      if (!done) continue;
      const coins = LEADERBOARD.rewards[rank - 1];
      this.progress.sendMail(userId, 'letter', {
        from: '멍뭉 운동회', title: `지난주 ${LEADERBOARD.games[game].name} ${rank}등!`,
        body: `축하해요! 지난주 ${LEADERBOARD.games[game].name} 전체 랭킹 ${rank}등이에요. 이번 주에도 즐겁게 놀아요!`, coins,
      });
      events.push({ type: 'mail', from: '멍뭉 운동회' }, ...this.progress.track(userId, 'champion'));
    }
    return events;
  }

  // 합동 줄넘기는 브라우저에서만 도는 놀이라, 시작 시각을 받아 두고 콤보가 말이 되는지 확인해요
  ropeStart(userId) {
    const id = crypto.randomBytes(10).toString('hex');
    this.db.prepare("INSERT INTO minigames (id, user_id, started_at, type) VALUES (?, ?, ?, 'rope')").run(id, userId, this.now());
    return { ropeId: id };
  }

  ropeFinish(userId, ropeId, combo) {
    const row = this.db.prepare("SELECT * FROM minigames WHERE id = ? AND user_id = ? AND type = 'rope'").get(String(ropeId), userId);
    if (!row || row.finished) throw new GameError('이미 끝난 놀이예요.');
    this.db.prepare('UPDATE minigames SET finished = 1 WHERE id = ?').run(row.id);
    const seconds = (this.now() - row.started_at) / 1000;
    const possible = Math.floor(seconds / LEADERBOARD.ropeSecondsPerCombo);
    const safe = Math.min(LEADERBOARD.ropeMaxCombo, possible, Math.max(0, Math.floor(Number(combo) || 0)));
    return this.submit(userId, 'rope', safe);
  }
}
