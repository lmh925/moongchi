// 🏃 멍뭉런 규칙 (그림과 상관없는 계산만): 예전 웹 게임(public/js/runner.js)과 같은 숫자로 옮겼어요
// 단위는 예전 화면 픽셀 그대로예요: 화면 높이 144, 땅 GROUND=122, 10 = 1m. 그리는 쪽(RunScene)이 화면 크기에 맞춰 키워요.
// @ts-ignore — 서버와 함께 쓰는 규칙
import { RUNNER } from '@shared/data.js';

export const H = 144;
export const GROUND = 122;
export const GRAVITY = 760;
export const JUMP_V = -270;
export const DOUBLE_V = -235;
export const STAGE_M = 300; // 구간 길이 (m)
export const FINISH_M: number = RUNNER.finishM;
export const FEVER = { perBone: 3, perStar: 12, secs: 6 };
const HP = {
  drain: (t: number, stage: number) => 1.3 + Math.min(1.2, t / 100) + (stage - 1) * 0.06,
  hit: 14,
  heartEvery: (stage: number) => 9 + 0.8 * (stage - 1),
  heart: (stage: number) => Math.max(26, 35 - 1.5 * (stage - 1)),
};

export type ObsType = 'hydrant' | 'box' | 'tower' | 'laundry' | 'bird';
export interface Obs { type: ObsType; x: number; c?: number; vx?: number; hit?: boolean; id: number }
export interface Item { x: number; y: number; kind: 'bone' | 'star' | 'heart'; taken?: boolean; id: number }
export interface Pit { x: number; w: number; bridged?: boolean; id: number }
export interface Plat { x: number; w: number; h: number; id: number }
export interface Box { x: number; y: number; w: number; h: number }

/** 장애물 부딪힘 상자 (그림은 이 상자에 맞춰 그려요) */
export const OBS_BOX: Record<ObsType, (o: Obs) => Box> = {
  hydrant: (o) => ({ x: o.x + 1, y: GROUND - 16, w: 12, h: 16 }),
  box: (o) => ({ x: o.x + 1, y: GROUND - 15, w: 14, h: 15 }),
  tower: (o) => ({ x: o.x + 1, y: GROUND - 32, w: 14, h: 32 }),
  laundry: (o) => ({ x: o.x, y: GROUND - 40, w: 34, h: 25 }),
  bird: (o) => ({ x: o.x, y: GROUND - 23, w: 12, h: 8 }),
};
export const OBS_W: Record<ObsType, number> = { hydrant: 14, box: 16, tower: 16, laundry: 34, bird: 12 };

export interface RunEffects { runnerHp?: number; runnerMagnet?: boolean; runnerTough?: boolean; runnerStars?: number; runnerJumps?: number; runnerShield?: number }
export interface RunOpts { width: number; speed: number; boosters: string[]; effects: RunEffects; best: number; seed?: number; dogX?: number }

/** 소리·연출을 그리는 쪽에 알려요 */
export type RunEvent =
  | { e: 'jump'; n: number } | { e: 'land' } | { e: 'slide' } | { e: 'bone' } | { e: 'star'; x: number; y: number; n: number } | { e: 'heart'; x: number; y: number }
  | { e: 'hurt' } | { e: 'shield' } | { e: 'over'; reason: string } | { e: 'finish' } | { e: 'stage'; stage: number } | { e: 'fever' } | { e: 'best' } | { e: 'bounce' } | { e: 'revive' };

const hit = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export class RunSim {
  W: number; DOG_X: number;
  maxHp: number;
  fx: { magnet: boolean; tough: boolean; stars: number; jumps: number };
  shield: number;
  t = 0; dist = 0; speed = 95; hp: number; score = 0; y = 0; vy = 0; jumps = 0; sliding = false; slideHeld = false;
  hurtT = 0; items: Item[] = []; obs: Obs[] = []; pits: Pit[] = []; plats: Plat[] = []; onPlat: Plat | null = null; falling = false; inPit = false;
  nextChunk = 30; nextHeart = 9; countdown = 3; over = false; overT = 0; reason = ''; finished = false; quit = false;
  stage = 1; fever: number; feverT = 0; dashT: number; magnetT: number; newBest = false; revives = 0;
  events: RunEvent[] = [];
  private seed: number; private uid = 1; private stageMul: number; private best: number;

  constructor(o: RunOpts) {
    this.W = o.width; this.DOG_X = o.dogX ?? (o.width >= 280 ? 92 : 52);
    this.stageMul = o.speed; this.best = o.best;
    this.seed = o.seed ?? (Date.now() % 100000) + 7;
    const ef = o.effects ?? {};
    this.maxHp = 100 + (ef.runnerHp ?? 0) + (o.boosters.includes('hp') ? 40 : 0);
    this.hp = this.maxHp;
    this.fx = { magnet: !!ef.runnerMagnet, tough: !!ef.runnerTough, stars: ef.runnerStars ?? 1, jumps: ef.runnerJumps ?? 2 };
    this.shield = ef.runnerShield ?? 0;
    this.fever = o.boosters.includes('fever') ? 50 : 0;
    this.dashT = o.boosters.includes('dash') ? 4 : 0;
    this.magnetT = o.boosters.includes('magnet') ? 20 : 0;
  }

  rnd() { this.seed = (this.seed * 16807) % 2147483647; return (this.seed & 0xffff) / 0x10000; }
  get meters() { return Math.min(FINISH_M, Math.floor(this.dist / 10)); }
  invincible() { return this.feverT > 0 || this.dashT > 0; }
  dogBox(): Box { const h = this.sliding ? 12 : 24; return { x: this.DOG_X - 10, y: GROUND - h + this.y, w: 20, h }; }

  jump() {
    if (this.over || this.countdown > 0) return;
    if (this.jumps < this.fx.jumps) {
      this.vy = this.jumps === 0 ? JUMP_V : DOUBLE_V;
      this.jumps += 1; this.sliding = false; this.onPlat = null;
      this.events.push({ e: 'jump', n: this.jumps });
    }
  }
  slide(on: boolean) {
    this.slideHeld = on;
    if (on && this.jumps === 0 && !this.over && this.countdown <= 0) { if (!this.sliding) this.events.push({ e: 'slide' }); this.sliding = true; }
    if (!on) this.sliding = false;
  }
  /** 그만하기: 이어 달리기 없이 끝나요 */
  stop() { this.quit = true; this.gameOver('그만 달렸어요'); }

  private gameOver(reason: string) {
    if (this.over) return;
    this.over = true; this.overT = 0; this.reason = reason;
    this.feverT = 0; this.fever = Math.min(this.fever, 99);
    this.events.push({ e: 'over', reason });
  }
  /** 이어 달리기 (서버에서 허락받은 뒤) */
  revive() {
    this.revives += 1;
    if (this.inPit) { this.inPit = false; this.falling = true; }
    this.over = false; this.overT = 0; this.reason = '';
    this.hp = Math.max(this.hp, this.maxHp * 0.6);
    this.hurtT = 2.5;
    // 바로 앞의 장애물과 구멍은 치워 줘요 (다시 시작하자마자 부딪히지 않게)
    this.obs = this.obs.filter((o) => o.x > this.W + 40);
    for (const p of this.pits) if (p.x < this.W + 40) p.bridged = true;
    if (this.y > 0 || this.falling) { this.y = -46; this.vy = 0; this.falling = false; this.jumps = 1; }
    this.countdown = 1.5;
    this.events.push({ e: 'revive' });
  }
  private hurt(amount: number) {
    this.hurtT = 1.2;
    if (this.shield > 0) { this.shield -= 1; this.events.push({ e: 'shield' }); return; }
    this.hp -= this.fx.tough ? amount / 2 : amount;
    this.events.push({ e: 'hurt' });
    if (this.hp <= 0) { this.hp = 0; this.gameOver('체력이 다 떨어졌어요'); }
  }
  private overPit() { return this.pits.some((p) => !p.bridged && this.DOG_X > p.x + 3 && this.DOG_X < p.x + p.w - 3); }

  update(dt: number) {
    this.t += dt;
    if (this.countdown > 0) { this.countdown -= dt; return; }
    if (this.over) { this.overT += dt; this.speed = this.inPit ? 0 : Math.max(0, this.speed - 200 * dt); }
    else {
      const stage = 1 + Math.floor(this.dist / 10 / STAGE_M);
      if (stage > this.stage) { this.stage = stage; this.events.push({ e: 'stage', stage }); }
      if (this.dist / 10 >= FINISH_M && !this.finished) {
        this.finished = true; this.score += RUNNER.finishBonus;
        this.over = true; this.overT = 0; this.reason = '🏁 결승선 도착! 완주했어요';
        this.feverT = 0; this.fever = Math.min(this.fever, 99);
        this.events.push({ e: 'finish' });
      }
      const base = Math.min(230 * this.stageMul, (95 + (this.stage - 1) * 14 + ((this.dist / 10) % STAGE_M) * 0.02) * this.stageMul);
      this.speed = base * (this.feverT > 0 ? 1.25 : 1) * (this.dashT > 0 ? 1.6 : 1);
      if (!this.over) {
        this.hp -= HP.drain(this.t, this.stage) * dt;
        if (this.hp <= 0) { this.hp = 0; this.gameOver('헥헥… 체력이 다 떨어졌어요'); }
      }
    }
    if (this.feverT > 0) {
      this.feverT -= dt; this.fever = Math.max(0, (this.feverT / FEVER.secs) * 100);
      if (this.feverT <= 0) this.fever = 0;
    }
    if (this.dashT > 0) this.dashT -= dt;
    if (this.magnetT > 0) this.magnetT -= dt;
    const dx = this.speed * dt;
    this.dist += dx;
    const X = this.DOG_X;
    // 물리: 2층 발판 → 땅 (구멍이면 빠져요)
    const prevY = this.y;
    this.vy += GRAVITY * dt;
    this.y += this.vy * dt;
    if (this.onPlat) {
      const p = this.onPlat;
      if (X < p.x - 4 || X > p.x + p.w + 4) { this.onPlat = null; this.jumps = Math.max(this.jumps, 1); } else { this.y = -p.h; this.vy = 0; }
    }
    if (!this.onPlat && this.vy >= 0) {
      for (const p of this.plats) {
        if (X >= p.x - 4 && X <= p.x + p.w + 4 && prevY <= -p.h + 1 && this.y >= -p.h) {
          this.y = -p.h; this.vy = 0; this.onPlat = p;
          if (this.jumps > 0) this.events.push({ e: 'land' });
          this.jumps = 0; break;
        }
      }
    }
    if (!this.onPlat && this.y >= 0) {
      if (this.inPit) { this.y = Math.min(this.y, 90); this.vy = Math.min(this.vy, 200); } else if (this.overPit() && !(this.over && !this.falling)) {
        if (!this.falling) { this.falling = true; this.jumps = Math.max(this.jumps, 1); }
        if (this.invincible() && this.y > 10) { // 피버·부스트 중에는 구름을 타고 퐁! 튀어 올라요
          for (const p of this.pits) if (X > p.x - 10 && X < p.x + p.w + 10) p.bridged = true;
          this.vy = JUMP_V; this.falling = false; this.jumps = 1; this.events.push({ e: 'bounce' });
        } else if (this.y > 40) {
          this.events.push({ e: 'hurt' }); this.gameOver('구멍에 쏙 빠졌어요!'); this.inPit = true; this.speed = 0;
        }
      } else {
        if (this.jumps > 0 || this.falling) this.events.push({ e: 'land' });
        this.y = 0; this.vy = 0; this.jumps = 0; this.falling = false;
        if (this.slideHeld && !this.sliding) this.sliding = true;
      }
    }
    // 새 구간 만들기
    this.nextChunk -= dx;
    if (this.nextChunk <= 0 && !this.over) {
      const k = Math.max(1, this.speed / (this.feverT > 0 ? 1.25 : 1) / (this.dashT > 0 ? 1.6 : 1) / 95);
      const c = this.makeChunk(this.W + 10, k);
      this.items.push(...c.items); this.obs.push(...c.obs); this.pits.push(...c.pits); this.plats.push(...c.plats);
      this.nextChunk = c.len + (Math.max(30, 60 - this.stage * 4) + this.rnd() * 40) * k;
    }
    this.nextHeart -= dt;
    if (this.nextHeart <= 0 && !this.over) { this.items.push({ x: this.W + 20, y: GROUND - 44, kind: 'heart', id: this.uid++ }); this.nextHeart = HP.heartEvery(this.stage) + this.rnd() * 4; }
    for (const it of this.items) it.x -= dx;
    for (const o of this.obs) o.x -= dx + (o.vx ?? 0) * dt;
    for (const p of this.pits) p.x -= dx;
    for (const p of this.plats) p.x -= dx;
    // 자석: 스페셜 능력 · 간식 자석 아이템 · 피버
    if ((this.fx.magnet || this.magnetT > 0 || this.feverT > 0) && !this.over) {
      const r = this.feverT > 0 ? 60 : 36;
      for (const it of this.items) {
        if (it.kind === 'heart') continue;
        const mx = X - it.x; const my = GROUND - 12 + this.y - it.y;
        if (mx * mx + my * my < r * r) { it.x += mx * Math.min(1, 6 * dt); it.y += my * Math.min(1, 6 * dt); }
      }
    }
    this.items = this.items.filter((it) => it.x > -20 && !it.taken);
    this.obs = this.obs.filter((o) => o.x > -100);
    this.pits = this.pits.filter((p) => p.x + p.w > -40);
    this.plats = this.plats.filter((p) => p.x + p.w > -40);
    if (this.hurtT > 0) this.hurtT -= dt;
    if (!this.over) {
      const box = this.dogBox();
      for (const it of this.items) {
        if (!hit(box, { x: it.x - 5, y: it.y - 5, w: 10, h: 10 })) continue;
        it.taken = true;
        const mult = this.feverT > 0 ? 2 : 1;
        if (it.kind === 'bone') { this.score += mult; this.events.push({ e: 'bone' }); if (!this.feverT) this.fever = Math.min(100, this.fever + FEVER.perBone); }
        if (it.kind === 'star') { this.score += 10 * mult; this.events.push({ e: 'star', x: it.x, y: it.y, n: 10 * mult }); if (!this.feverT) this.fever = Math.min(100, this.fever + FEVER.perStar); }
        if (it.kind === 'heart') { this.hp = Math.min(this.maxHp, this.hp + HP.heart(this.stage)); this.events.push({ e: 'heart', x: it.x, y: it.y }); }
      }
      if (this.fever >= 100 && this.feverT <= 0) { this.feverT = FEVER.secs; this.events.push({ e: 'fever' }); }
      if (!this.newBest && this.best > 0 && this.score > this.best) { this.newBest = true; this.events.push({ e: 'best' }); }
      if (this.hurtT <= 0 && !this.invincible()) {
        for (const o of this.obs) {
          if (!o.hit && hit(box, OBS_BOX[o.type](o))) { o.hit = true; this.hurt(HP.hit); break; }
        }
      }
    }
  }

  // ---------- 패턴 (구간이 올라갈수록 어려운 모양이 섞여요) ----------
  // k: 빨라진 만큼 가로 간격을 늘려요. 그래야 어느 구간에서든 장애물 사이 '시간'이 똑같아요
  private makeChunk(x: number, k: number) {
    const c = this.buildChunk(x);
    const sx = (v: number) => x + (v - x) * k;
    for (const o of [...c.items, ...c.obs, ...c.pits]) o.x = sx(o.x);
    for (const p of c.plats) { p.x = sx(p.x); p.w *= k; }
    c.len *= k;
    return c;
  }
  private buildChunk(x: number) {
    const items: Item[] = []; const obs: Obs[] = []; const pits: Pit[] = []; const plats: Plat[] = [];
    const id = () => this.uid++;
    const bone = (bx: number, by: number) => items.push({ x: bx, y: by, kind: 'bone', id: id() });
    const stage = this.stage; const rnd = () => this.rnd();
    if (this.feverT > 0) { // 피버: 간식이 세 줄로 쏟아져요
      for (let i = 0; i < 10; i++) for (const h of [12, 40, 68]) bone(x + i * 12, GROUND - h);
      return { items, obs, pits, plats, len: 120 };
    }
    const hard = Math.min(1, (stage - 1) / 5);
    const pool: [string, number][] = [['line', 3], ['hydrant', 3], ['laundry', 2], ['tower', 1 + hard * 2], ['boxes', 2], ['plat', 2]];
    if (stage >= 2) pool.push(['pit', 2 + hard * 2]);
    if (stage >= 3) pool.push(['bird', 1.5 + hard * 2], ['platPit', 1 + hard]);
    const total = pool.reduce((a, [, w]) => a + w, 0);
    let r = rnd() * total; let kind = pool[0][0];
    for (const [kk, w] of pool) { r -= w; if (r < 0) { kind = kk; break; } }
    let len = 110;
    if (kind === 'line') { for (let i = 0; i < 7; i++) bone(x + i * 14, GROUND - 12); len = 98; }
    if (kind === 'hydrant') { obs.push({ type: 'hydrant', x: x + 42, id: id() }); for (let i = 0; i < 7; i++) bone(x + 12 + i * 12, GROUND - 14 - Math.sin((i / 6) * Math.PI) * 38); }
    if (kind === 'laundry') { obs.push({ type: 'laundry', x: x + 30, id: id() }); for (let i = 0; i < 6; i++) bone(x + 20 + i * 11, GROUND - 7); }
    if (kind === 'tower') { obs.push({ type: 'tower', x: x + 50, c: Math.floor(rnd() * 3), id: id() }); for (let i = 0; i < 8; i++) bone(x + 14 + i * 12, GROUND - 16 - Math.sin((i / 7) * Math.PI) * 62); len = 130; }
    if (kind === 'boxes') {
      // 두 상자는 '한 번에 넘을 만큼 붙어 있거나' '하나 넘고 착지할 틈이 있게' 떨어져 있어요
      const near = rnd() < 0.3 + hard * 0.3;
      const x2 = near ? x + 40 : x + 124;
      obs.push({ type: 'box', x: x + 20, c: Math.floor(rnd() * 3), id: id() }, { type: 'box', x: x2, c: Math.floor(rnd() * 3), id: id() });
      for (let i = 0; i < 4; i++) bone(x + 8 + i * 10, GROUND - 26 - i * 4);
      len = x2 - x + 60;
    }
    if (kind === 'pit') {
      const w = Math.min(50, 30 + stage * 3);
      pits.push({ x: x + 40, w, id: id() });
      for (let i = 0; i < 6; i++) bone(x + 30 + i * ((w + 20) / 5), GROUND - 16 - Math.sin((i / 5) * Math.PI) * 36);
      len = 90 + w;
    }
    if (kind === 'plat' || kind === 'platPit') {
      const h = 36 + Math.floor(rnd() * 10);
      plats.push({ x: x + 24, w: 84, h, id: id() });
      for (let i = 0; i < 6; i++) bone(x + 32 + i * 13, GROUND - h - 10);
      if (kind === 'platPit') { pits.push({ x: x + 40, w: 52, id: id() }); len = 130; } else { obs.push({ type: 'hydrant', x: x + 60, id: id() }); len = 120; }
    }
    if (kind === 'bird') { obs.push({ type: 'bird', x: x + 50, vx: 30 + hard * 20, id: id() }); for (let i = 0; i < 6; i++) bone(x + 30 + i * 11, GROUND - 7); len = 120; }
    if (rnd() < 0.25 * this.fx.stars) items.push({ x: x + len / 2, y: GROUND - 74, kind: 'star', id: id() });
    return { items, obs, pits, plats, len };
  }
}
