// ☕ 가게 거리 타이쿤 (새 앱): 내 가게를 키우고, 꺼 둔 동안 쌓인 매출을 정산하고, 직접 영업(바리스타 직업)을 해요.
// 웹 게임의 카페(cafe.js)와는 따로 저장해요 (웹 카페는 그대로).
import crypto from 'node:crypto';
import { SHOPS, JOBS, CAFE_MENU } from '../shared/data.js';
import { kstDate } from '../shared/rules.js';
import { GameError } from './game.js';
import { tx } from './db.js';

export function jobLevel(job, xp = 0) {
  const L = JOBS[job].levels;
  let level = 1;
  while (level < L.length && xp >= L[level]) level += 1;
  return { level, into: xp - L[level - 1], need: level < L.length ? L[level] - L[level - 1] : 0, perk: JOBS[job].perks[level - 1] };
}

export class Shops {
  constructor(db, { game }) {
    this.db = db;
    this.game = game;
    const cols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
    if (!cols.includes('shops')) db.exec("ALTER TABLE users ADD COLUMN shops TEXT NOT NULL DEFAULT '{}'");
    db.exec(`CREATE TABLE IF NOT EXISTS shop_serves (
      id TEXT PRIMARY KEY, user_id INTEGER NOT NULL, shop TEXT NOT NULL, started_at INTEGER NOT NULL, finished INTEGER NOT NULL DEFAULT 0
    )`);
  }

  now() { return this.game.now(); }

  get(userId) {
    const raw = JSON.parse(this.db.prepare('SELECT shops FROM users WHERE id = ?').get(userId)?.shops ?? '{}');
    const cafe = { open: false, up: { tables: 1, kitchen: 1, decor: 1 }, bank: 0, guests: 0, at: null, served: 0, ...(raw.cafe ?? {}) };
    return { cafe, jobs: { barista: 0, ...(raw.jobs ?? {}) }, day: raw.day ?? { date: null, serves: 0 } };
  }

  save(userId, s) { this.db.prepare('UPDATE users SET shops = ? WHERE id = ?').run(JSON.stringify(s), userId); }

  // 꺼 둔 동안 쌓인 손님·매출 (최대 8시간분)
  accrue(s) {
    const c = s.cafe;
    const now = this.now();
    if (!c.open || !c.at) { c.at = now; return; }
    const I = SHOPS.cafe.idle;
    const hours = Math.min(I.maxHours, (now - c.at) / 3600_000);
    const perHour = I.baseGuests + I.guestsPerTable * (c.up.tables - 1);
    const perGuest = (I.baseCoins + I.coinsPerKitchen * (c.up.kitchen - 1)) * (1 + I.decorBonus * (c.up.decor - 1));
    const maxGuests = perHour * I.maxHours;
    const guests = Math.min(maxGuests - c.guests, perHour * hours);
    if (guests > 0) { c.guests += guests; c.bank += guests * perGuest; }
    c.at = now;
  }

  view(userId) {
    const s = this.get(userId);
    this.accrue(s);
    this.save(userId, s);
    const c = s.cafe;
    const I = SHOPS.cafe.idle;
    const lv = this.game.loadDog(userId)?.level ?? 1;
    return {
      cafe: {
        open: c.open, unlocked: lv >= SHOPS.cafe.needLevel, needLevel: SHOPS.cafe.needLevel, up: c.up,
        bank: Math.floor(c.bank), guests: Math.floor(c.guests), full: c.guests >= (I.baseGuests + I.guestsPerTable * (c.up.tables - 1)) * I.maxHours - 0.01,
        perHour: I.baseGuests + I.guestsPerTable * (c.up.tables - 1),
        menu: this.menuFor(c),
        served: c.served,
      },
      jobs: { barista: jobLevel('barista', s.jobs.barista) },
      serveLeft: Math.max(0, SHOPS.cafe.serve.dailyRewarded - (s.day.date === kstDate(this.now()) ? s.day.serves : 0)),
    };
  }

  menuFor(c) {
    const n = SHOPS.cafe.serve.menuByTables[c.up.tables - 1] ?? 3;
    return Object.keys(CAFE_MENU).slice(0, n);
  }

  // 가게 열기 (처음 한 번): 유대 Lv2부터
  open(userId) {
    const lv = this.game.loadDog(userId)?.level ?? 1;
    if (lv < SHOPS.cafe.needLevel) throw new GameError(`강아지가 Lv ${SHOPS.cafe.needLevel}이 되면 카페를 열 수 있어요.`);
    return tx(this.db, () => {
      const s = this.get(userId);
      if (!s.cafe.open) { s.cafe.open = true; s.cafe.at = this.now(); }
      this.save(userId, s);
      return this.view(userId);
    });
  }

  // 정산: 쌓인 매출을 코인으로
  collect(userId) {
    return tx(this.db, () => {
      const s = this.get(userId);
      if (!s.cafe.open) throw new GameError('먼저 카페를 열어요!');
      this.accrue(s);
      const coins = Math.floor(s.cafe.bank);
      const guests = Math.floor(s.cafe.guests);
      if (coins <= 0) throw new GameError('아직 손님이 오는 중이에요. 조금 뒤에 정산해요!');
      s.cafe.bank -= coins;
      s.cafe.guests = 0;
      s.cafe.served += guests;
      this.save(userId, s);
      this.game.addCoins(userId, coins);
      return { coins, guests, view: this.view(userId) };
    });
  }

  // 업그레이드: 코인으로 한 단계씩
  upgrade(userId, key) {
    const U = SHOPS.cafe.upgrades[key];
    if (!U) throw new GameError('그런 업그레이드는 없어요.');
    return tx(this.db, () => {
      const s = this.get(userId);
      if (!s.cafe.open) throw new GameError('먼저 카페를 열어요!');
      this.accrue(s);
      const cur = s.cafe.up[key];
      if (cur >= U.max) throw new GameError('이미 최고 단계예요!');
      const cost = U.cost[cur];
      if (this.game.getUser(userId).coins < cost) throw new GameError('뼈다귀 코인이 부족해요.');
      this.game.addCoins(userId, -cost);
      s.cafe.up[key] = cur + 1;
      this.save(userId, s);
      return { key, level: cur + 1, cost, view: this.view(userId) };
    });
  }

  // ☕ 직접 영업 (바리스타): 시작 → 손님 주문대로 메뉴 고르기 → 끝
  serveStart(userId) {
    const s = this.get(userId);
    if (!s.cafe.open) throw new GameError('먼저 카페를 열어요!');
    const id = crypto.randomBytes(10).toString('hex');
    this.db.prepare('INSERT INTO shop_serves (id, user_id, shop, started_at) VALUES (?, ?, ?, ?)').run(id, userId, 'cafe', this.now());
    const job = jobLevel('barista', s.jobs.barista);
    const S = SHOPS.cafe.serve;
    return { serveId: id, customers: S.customers, level: job.level, maxTier: S.tierByLevel[job.level - 1] ?? 3, menu: this.menuFor(s.cafe) };
  }

  // results: [{ score: 0~100, tier: 1~3 }, …] 손님마다 만족도와 주문 난이도
  serveFinish(userId, serveId, results = []) {
    const r = tx(this.db, () => {
      const row = this.db.prepare("SELECT * FROM shop_serves WHERE id = ? AND user_id = ? AND shop = 'cafe'").get(String(serveId), userId);
      if (!row || row.finished) throw new GameError('이미 끝난 영업이에요.');
      this.db.prepare('UPDATE shop_serves SET finished = 1 WHERE id = ?').run(row.id);
      const S = SHOPS.cafe.serve;
      const s = this.get(userId);
      const before = jobLevel('barista', s.jobs.barista);
      const maxTier = S.tierByLevel[before.level - 1] ?? 3;
      // 걸린 시간만큼만 손님을 인정해요 (손님 한 명에 최소 8초)
      const elapsed = this.now() - row.started_at;
      const possible = Math.min(S.customers, Math.floor(elapsed / S.minMsPerCustomer));
      const list = (Array.isArray(results) ? results : []).slice(0, possible).map((x) => ({
        score: Math.max(0, Math.min(100, Math.round(Number(x?.score) || 0))),
        tier: Math.max(1, Math.min(maxTier, Math.floor(Number(x?.tier) || 1))), // 레벨보다 어려운 주문은 인정하지 않아요
      }));
      const avg = list.length ? list.reduce((a, x) => a + x.score, 0) / S.customers : 0; // 못 맞은 손님은 0점
      const stars = S.stars.filter((t) => avg >= t).length;
      const today = kstDate(this.now());
      if (s.day.date !== today) s.day = { date: today, serves: 0 };
      const rewarded = s.day.serves < S.dailyRewarded;
      s.day.serves += 1;
      // 팁: 주문 난이도별 기본 팁 × 만족도 × (1 + 레벨 보너스) × 콤보
      const lvMul = 1 + S.levelBonus * (before.level - 1);
      const decor = 1 + SHOPS.cafe.idle.decorBonus * (s.cafe.up.decor - 1);
      let combo = 0; let tipsRaw = 0; let bestCombo = 0;
      for (const x of list) {
        combo = x.score >= 90 ? combo + 1 : 0;
        bestCombo = Math.max(bestCombo, combo);
        const comboMul = 1 + Math.min(0.5, S.comboBonus * Math.max(0, combo - 1));
        tipsRaw += S.tierTip[x.tier] * (x.score / 100) * comboMul;
      }
      const tips = rewarded ? Math.round((tipsRaw * lvMul + S.starCoins[stars]) * decor) : 0;
      const xp = rewarded ? Math.round(list.reduce((a, x) => a + (x.score / 100) * (2 + x.tier), 0)) : 0;
      s.jobs.barista += xp;
      const after = jobLevel('barista', s.jobs.barista);
      s.cafe.served += list.length;
      this.save(userId, s);
      if (tips) this.game.addCoins(userId, tips);
      return { served: list.length, avg: Math.round(avg), stars, tips, xp, bestCombo, rewarded, levelMul: lvMul, job: after, levelUp: after.level > before.level ? after : null };
    });
    // 강아지 유대 경험치도 조금 (트랜잭션 밖에서)
    r.events = r.rewarded && r.served > 0 ? this.game.grant(userId, { exp: Math.min(20, 4 + r.served * 2) }) : [];
    r.view = this.view(userId);
    return r;
  }
}
