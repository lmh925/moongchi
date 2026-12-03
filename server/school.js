// 🏫 새 멍뭉 학교 (새 앱): 오늘의 시간표 + 과목 미니게임
// - 과목을 고르면 서버가 수업 기록표를 만들고, 끝나면 점수(0~100)를 검사해서 도장·보상을 줘요.
// - 점수 상한은 논 시간 비율이에요 (fullSeconds를 다 놀아야 100점까지 인정).
// - 하루 수업 횟수는 예전 훈련 수업과 합쳐서 SCHOOL.dailyLimit.
// - 오늘의 시간표 과목은 그날 처음 들을 때 보상 1.5배, 4교시를 다 들으면 하교 보너스.
// - 음악 시간에 금색 음표를 맞히면 새 개인기를 배워요 (예전 명령 훈련과 같은 진행도 trainProgress).
import crypto from 'node:crypto';
import { SCHOOL, SCHOOL_SUBJECTS, TRICKS, RULES } from '../shared/data.js';
import { kstDate, schoolLevel, schoolTimetable, schoolStamp, learnableTricks, talentEffects, expFor } from '../shared/rules.js';
import { GameError } from './game.js';
import { tx } from './db.js';

export class School {
  constructor(db, { game }) {
    this.db = db;
    this.game = game;
  }

  now() { return this.game.now(); }

  // dog.train.school 안에 과목 기록을 둬요
  state(dog) {
    const s = dog.train?.school ?? {};
    return { xp: s.xp ?? {}, best: s.best ?? {}, great: s.great ?? {}, day: s.day ?? { date: null, done: {} }, lessons: s.lessons ?? 0 };
  }

  today(st) {
    const date = kstDate(this.now());
    return st.day.date === date ? st.day : { date, done: {} };
  }

  left(userId) { return Math.max(0, SCHOOL.dailyLimit - this.game.trainingsToday(userId)); }

  trickInfo(userId, dog) {
    const target = learnableTricks(dog)[0] ?? null;
    return {
      target, targetName: target ? TRICKS[target].name : null,
      progress: target ? (this.game.getUser(userId).trainProgress[target] ?? 0) : 0,
      need: talentEffects(dog.talents, dog.special).learnHits,
    };
  }

  view(userId) {
    const dog = this.game.loadDog(userId);
    if (!dog) throw new GameError('강아지가 없어요.', 404);
    const st = this.state(dog);
    const day = this.today(st);
    const table = schoolTimetable(day.date);
    const subjects = Object.fromEntries(Object.entries(SCHOOL_SUBJECTS).map(([id, S]) => [id, {
      open: !!S.open, ...schoolLevel(st.xp[id] ?? 0), best: st.best[id] ?? 0, great: st.great[id] ?? 0,
    }]));
    return {
      timetable: table.map((id) => ({ subject: id, stamp: day.done[id] ?? null })),
      dayDone: table.length > 0 && table.every((id) => day.done[id]),
      left: this.left(userId), limit: SCHOOL.dailyLimit,
      subjects, tricks: dog.tricks, ...this.trickInfo(userId, dog),
    };
  }

  start(userId, subject) {
    const S = SCHOOL_SUBJECTS[subject];
    if (!S) throw new GameError('그런 과목은 없어요.');
    if (!S.open) throw new GameError(`${S.name} 시간은 곧 열려요!`);
    const { dog } = this.game.refreshDog(userId);
    if (!dog) throw new GameError('강아지가 없어요.', 404);
    if (dog.school) throw new GameError(`${dog.name}(은)는 예전 학교에 가 있어요. 먼저 데리러 가요!`);
    if (this.left(userId) <= 0) throw new GameError('오늘은 수업을 많이 했어요! 내일 또 와요.');
    const st = this.state(dog);
    const day = this.today(st);
    const id = crypto.randomBytes(12).toString('hex');
    this.db.prepare("INSERT INTO minigames (id, user_id, started_at, type, course) VALUES (?, ?, ?, 'lesson', ?)").run(id, userId, this.now(), subject);
    const inTimetable = schoolTimetable(day.date).includes(subject) && !day.done[subject];
    return {
      lessonId: id, subject, ...schoolLevel(st.xp[subject] ?? 0), best: st.best[subject] ?? 0, inTimetable,
      left: this.left(userId), tricks: dog.tricks, stage: dog.stage,
      ...(subject === 'music' ? this.trickInfo(userId, dog) : {}),
    };
  }

  // quit: 중간에 그만두기. 0점으로 그만두면 오늘 횟수를 돌려줘요.
  finish(userId, lessonId, { score, targetHits = 0, quit = false } = {}) {
    const r = tx(this.db, () => {
      const row = this.db.prepare("SELECT * FROM minigames WHERE id = ? AND user_id = ? AND type = 'lesson'").get(String(lessonId), userId);
      if (!row || row.finished) throw new GameError('이미 끝난 수업이에요.');
      const subject = row.course;
      const S = SCHOOL_SUBJECTS[subject];
      const elapsed = this.now() - row.started_at;
      const cap = elapsed < SCHOOL.minSeconds * 1000 ? 0 : Math.floor((100 * elapsed) / (SCHOOL.fullSeconds * 1000));
      const pts = Math.max(0, Math.min(100, cap, Math.floor(Number(score) || 0)));
      if (pts === 0 && (quit || elapsed < SCHOOL.minSeconds * 1000)) {
        this.db.prepare("UPDATE minigames SET finished = 1, type = 'lesson_quit' WHERE id = ?").run(row.id);
        return { subject, quit: true, refunded: true, score: 0, coins: 0, exp: 0, events: [] };
      }
      this.db.prepare('UPDATE minigames SET finished = 1 WHERE id = ?').run(row.id);
      const now = this.now();
      const dog = this.game.loadDog(userId);
      const st = this.state(dog);
      const day = this.today(st);
      const stamp = schoolStamp(pts);
      const great = stamp.id === 'great';
      const table = schoolTimetable(day.date);
      const period = table.includes(subject) && !day.done[subject];
      const boost = period ? SCHOOL.timetableBoost : 1;
      const before = schoolLevel(st.xp[subject] ?? 0).level;
      const p10 = pts / 10;
      let coins = Math.round(p10 * SCHOOL.coinsPer10 * boost) + (great ? SCHOOL.greatCoins : 0);
      const exp = expFor(dog, Math.round(p10 * SCHOOL.expPer10 * boost));
      dog.exp += exp;
      dog.affection = Math.min(RULES.statMax, dog.affection + Math.min(8, Math.round(p10)));
      const talentGain = Math.round((Math.ceil(pts / 20) + (before - 1)) * boost);
      const events = [...this.game.addTalents(dog, { [S.talent]: talentGain }, now), ...this.game.checkGrowth(dog, now)];
      st.xp[subject] = (st.xp[subject] ?? 0) + 1 + (great ? 1 : 0);
      if (great) st.great[subject] = (st.great[subject] ?? 0) + 1;
      const newBest = pts > (st.best[subject] ?? 0);
      if (newBest) st.best[subject] = pts;
      st.lessons += 1;
      const level = schoolLevel(st.xp[subject]).level;
      if (level > before) events.push({ type: 'subjectLevel', subject, name: S.name, level });
      // 오늘의 시간표
      let dayDone = false;
      if (period) {
        day.done[subject] = stamp.id;
        dayDone = table.every((id) => day.done[id]);
        if (dayDone) coins += SCHOOL.dayCoins;
      }
      st.day = day;
      // 🎵 음악: 새 개인기 배우기
      let learned = null;
      const trick = subject === 'music' ? this.trickInfo(userId, dog) : null;
      const hits = Math.max(0, Math.min(SCHOOL.learnCap, Math.floor(Number(targetHits) || 0)));
      if (trick?.target && hits > 0 && pts > 0) {
        const user = this.game.getUser(userId);
        const progress = (user.trainProgress[trick.target] ?? 0) + hits;
        if (progress >= trick.need) {
          dog.tricks.push(trick.target);
          learned = trick.target;
          delete user.trainProgress[trick.target];
        } else user.trainProgress[trick.target] = progress;
        this.db.prepare('UPDATE users SET train_progress = ? WHERE id = ?').run(JSON.stringify(user.trainProgress), userId);
      }
      this.game.saveDog(dog);
      this.db.prepare('UPDATE dogs SET train = ? WHERE id = ?').run(JSON.stringify({ ...dog.train, school: st }), dog.id);
      this.game.addCoins(userId, coins);
      return {
        subject, score: pts, stamp: stamp.id, stampName: stamp.name, newBest, best: st.best[subject],
        period, boosted: boost > 1, coins, exp, talent: S.talent, talentGain, level,
        day: { done: table.filter((id) => day.done[id]).length, total: table.length, complete: dayDone, dayCoins: dayDone ? SCHOOL.dayCoins : 0 },
        learned, learnedName: learned ? TRICKS[learned].name : null,
        trick: trick?.target ? { target: trick.target, name: trick.targetName, progress: learned ? trick.need : (this.game.getUser(userId).trainProgress[trick.target] ?? 0), need: trick.need } : null,
        events,
      };
    });
    if (r.refunded) return r;
    r.events.push(...this.game.track(userId, 'train', 1, { course: r.subject }));
    if (r.stamp === 'great') r.events.push(...this.game.track(userId, 'trainPerfect'));
    if (r.day.complete) r.events.push(...this.game.track(userId, 'school'));
    r.left = this.left(userId);
    return r;
  }
}
