// 🛡️ 멍뭉 디펜스: 간식 창고를 지켜라!
// - 몬스터는 구불구불한 길(맵마다 다름)을 따라 창고로 와요. 풀숲 칸에서는 숨어서 안 보여요 (황구·내 강아지만 찾아요)
// - 길가 자리(🐾)에 강아지 친구를 세워요: 포메(짖기·느리게) · 코기(공) · 진돗개(앙!) · 비숑(비눗방울) · 말티즈(간식) · 시바(구멍) · 푸들(응원) · 황구(멀리)
// - 내 강아지(영웅)는 누른 곳으로 달려가 자동으로 "멍!", 급할 땐 "멍멍 폭탄"
// - 몬스터가 창고에 닿으면 간식을 먹어요. 다 먹히면 끝. 남은 간식으로 별 1~3
// 그림: 강아지는 견종 그림, 몬스터·지형은 임시(이모지·도형). 버튼·카드는 HTML(ui/defense.ts)
import Phaser from 'phaser';
import { sfx, device } from '@platform';
import { bus } from '../bus';
import { getMe, artBreed, artFor, getPet } from '../state';
import { Dog, preloadDog } from './Dog';
// @ts-ignore — 서버와 함께 쓰는 규칙
import { DEFENSE, FOREST } from '@shared/data.js';
// @ts-ignore
import { defenseStage, defenseStars } from '@shared/rules.js';

const PILE_FOOD = ['cookie', 'bone', 'jerky', 'kibble'];

type MDef = { hp: number; speed: number; eat: number; coins: number; split?: number; fly?: boolean; heal?: number; dash?: boolean; armor?: number; boss?: boolean };
type TDef = { name: string; kind: string; cost: number; unlock: number; dmg?: number[]; range?: number[]; rate?: number[]; slow?: number[]; splash?: number; coins?: number[]; stun?: number[]; boost?: number[]; desc: string };
const MD = DEFENSE.monsters as Record<string, MDef>;
const TD = DEFENSE.towers as Record<string, TDef>;
const LOOK = FOREST.monsters as Record<string, { name: string; emoji: string }>;
const AREAS = DEFENSE.areas as { id: string; name: string; emoji: string; grass: number; grass2: number; path: number; deco: string; monsters: string[]; boss: string; power: number }[];
const MAPS = DEFENSE.maps as Record<string, { name: string; paths: number[][][]; bushes: number[][]; water: number[][] }>;

interface Path { pts: { x: number; y: number }[]; len: number[]; total: number }
interface Mon {
  id: string; def: MDef; path: number; d: number; hp: number; max: number; speed: number;
  slow: number; slowT: number; stun: number; revealed: number; dashT: number; dashCd: number; healT: number; mini: boolean; dead: boolean;
  o: Phaser.GameObjects.Container; face: Phaser.GameObjects.Text; bar: Phaser.GameObjects.Graphics; x: number; y: number; hidden: boolean;
}
interface Tower { id: number; key: string; lvl: number; cx: number; cy: number; x: number; y: number; cd: number; o: Phaser.GameObjects.Container; spent: number; holes: number; mult: number; helper?: boolean }
interface Proj { o: Phaser.GameObjects.Text; x: number; y: number; t: Mon; dmg: number; speed: number; kind: string; tw: Tower }
interface Hole { o: Phaser.GameObjects.Text; path: number; d: number; dmg: number; stun: number; life: number; tw: Tower }
export interface Helper { id: number; nickname: string; dogName: string; breed: string; level: number; tower: string; tier: number; power: number }
export interface DefenseRun { runId: string; stage: number; rewarded: boolean; towers: string[]; best: number; helper?: Helper | null }
export interface DefenseReport { waves: number; lives: number; friends: Record<string, number>; won: boolean; reason: 'win' | 'lose' | 'quit' }

export class DefenseScene extends Phaser.Scene {
  dpr = 1;
  run!: DefenseRun;
  st!: { stage: number; area: number; s: number; map: string; waves: { groups: { id: string; n: number }[]; hp: number }[]; boss: boolean };
  T = 40; ox = 0; oy = 96;
  paths: Path[] = [];
  pathCells = new Set<string>();
  bushCells = new Set<string>();
  waterCells = new Set<string>();
  slots = new Set<string>();
  mons: Mon[] = []; towers: Tower[] = []; projs: Proj[] = []; holes: Hole[] = [];
  queue: { id: string; path: number; hp: number }[] = [];
  spawnT = 0;
  wave = 0; wavesDone = 0; state: 'ready' | 'wave' | 'break' | 'over' = 'ready'; breakT = 0;
  lives = DEFENSE.lives; coins = DEFENSE.startCoins;
  friends: Record<string, number> = {};
  speedMul = 1;
  selected: string | null = null;
  focus: Tower | null = null;
  hero!: Dog; hx = 0; hy = 0; htx = 0; hty = 0; heroCd = 0; skillCd = 0; heroDmg = 2;
  fx!: Phaser.GameObjects.Graphics;
  rangeG!: Phaser.GameObjects.Graphics;
  layer!: Phaser.GameObjects.Container;
  nextId = 1; hudT = 0; helperUsed = false;
  gates: { box: Phaser.GameObjects.Container; warn: Phaser.GameObjects.Text; x: number; y: number }[] = [];
  pile: Phaser.GameObjects.Image[] = [];
  storeBox!: Phaser.GameObjects.Container;
  store = { x: 0, y: 0 };
  off: (() => void)[] = [];

  constructor() { super('defense'); }

  init(data: { run?: DefenseRun }) {
    this.run = data.run!;
    this.st = defenseStage(this.run.stage);
    this.mons = []; this.towers = []; this.projs = []; this.holes = []; this.queue = [];
    this.wave = 0; this.wavesDone = 0; this.state = 'ready'; this.breakT = 0;
    this.lives = DEFENSE.lives; this.coins = DEFENSE.startCoins; this.friends = {};
    this.speedMul = 1; this.selected = null; this.focus = null; this.skillCd = 0; this.heroCd = 0; this.helperUsed = false;
    this.pathCells = new Set(); this.bushCells = new Set(); this.waterCells = new Set(); this.slots = new Set();
  }

  preload() {
    const b = artBreed();
    preloadDog(this, b);
    for (const k of Object.keys(TD)) this.load.image(`tw_${k}`, `assets/dogs/${k}/pose_sit.webp`);
    for (const f of PILE_FOOD) if (!this.textures.exists(`food:${f}`)) this.load.image(`food:${f}`, `assets/food/${f}.webp`);
    if (this.run.helper) this.load.image('hp_img', `assets/dogs/${artFor(this.run.helper.breed)}/pose_sit.webp`);
  }

  get W() { return this.scale.width / this.dpr; }
  get H() { return this.scale.height / this.dpr; }
  get area() { return AREAS[this.st.area]; }
  get map() { return MAPS[this.st.map]; }
  txt(x: number, y: number, s: string, size: number, style: Phaser.Types.GameObjects.Text.TextStyle = {}) {
    return this.add.text(x, y, s, { fontSize: `${size}px`, fontFamily: 'Jua', resolution: this.dpr, ...style }).setOrigin(0.5);
  }
  cellX(c: number) { return this.ox + (c + 0.5) * this.T; }
  cellY(r: number) { return this.oy + (r + 0.5) * this.T; }

  create() {
    this.dpr = this.game.registry.get('dpr') ?? 1;
    const C = DEFENSE.cols; const R = DEFENSE.rows;
    this.oy = 92;
    this.T = Math.floor(Math.min(this.W / C, (this.H - this.oy - 132) / R));
    this.ox = Math.round((this.W - C * this.T) / 2);
    this.cameras.main.setZoom(this.dpr).setOrigin(0, 0).setBackgroundColor(Phaser.Display.Color.IntegerToColor(this.area.grass2).rgba);
    this.layer = this.add.container(0, 0);
    this.buildMap();
    this.rangeG = this.add.graphics().setDepth(5);
    this.fx = this.add.graphics().setDepth(1e5);
    // 내 강아지 (영웅): 창고 앞에서 시작
    const end = this.paths[0].pts.at(-1)!;
    this.hx = this.htx = end.x + this.T * 2.2; this.hy = this.hty = end.y - this.T * 0.6;
    this.hero = new Dog(this, this.hx, this.hy, artBreed(), this.T * 1.15);
    this.hero.setEquip(getMe()?.dog?.equip);
    const lv = getPet().level;
    this.heroDmg = DEFENSE.hero.dmg[Math.min(2, Math.floor(lv / 10))];
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.tap(p.x / this.dpr, p.y / this.dpr));
    this.off.push(bus.on('def:select', (k) => { this.selected = (k as string) || null; this.focus = null; bus.emit('def:tower', null); this.drawRange(); }));
    this.off.push(bus.on('def:upgrade', () => this.upgrade()));
    this.off.push(bus.on('def:sell', () => this.sell()));
    this.off.push(bus.on('def:next', () => this.callWave()));
    this.off.push(bus.on('def:skill', () => this.skill()));
    this.off.push(bus.on('def:speed', () => { this.speedMul = this.speedMul === 1 ? 2 : 1; this.emitHud(true); }));
    this.off.push(bus.on('def:quit', () => this.end('quit')));
    this.events.once('shutdown', () => { this.off.forEach((f) => f()); this.off = []; });
    this.emitHud(true);
    this.banner(`${this.area.emoji} ${this.run.stage}. ${this.map.name}`);
    bus.emit('scene:ready');
  }

  // ---------- 맵 ----------
  buildMap() {
    const C = DEFENSE.cols; const R = DEFENSE.rows; const T = this.T;
    const A = this.area; const M = this.map;
    const key = (c: number, r: number) => `${c},${r}`;
    for (const [c, r] of M.water) this.waterCells.add(key(c, r));
    for (const [c, r] of M.bushes) this.bushCells.add(key(c, r));
    // 길: 칸 목록 + 픽셀 꺾은선
    this.paths = M.paths.map((pl) => {
      const pts = pl.map(([c, r]) => ({ x: this.cellX(c), y: this.cellY(r) }));
      // 몬스터는 맵 가장자리의 굴에서 나와서, 창고 문(맵 안쪽 끝)으로 들어가요
      const inside = (q: { x: number; y: number }) => ({ x: Phaser.Math.Clamp(q.x, this.ox + T * 0.35, this.ox + C * T - T * 0.35), y: Phaser.Math.Clamp(q.y, this.oy + T * 0.35, this.oy + R * T - T * 0.75) });
      pts[0] = inside(pts[0]);
      pts[pts.length - 1] = inside(pts[pts.length - 1]);
      for (let i = 1; i < pl.length; i++) {
        const [a, b] = [pl[i - 1], pl[i]];
        const dc = Math.sign(b[0] - a[0]); const dr = Math.sign(b[1] - a[1]);
        for (let c = a[0], r = a[1]; ; c += dc, r += dr) { if (c >= 0 && c < C && r >= 0 && r < R) this.pathCells.add(key(c, r)); if (c === b[0] && r === b[1]) break; }
      }
      const len = [0];
      for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
      return { pts, len, total: len.at(-1)! };
    });
    // 자리: 길 바로 옆 칸 (물·길이 아닌 곳)
    for (const k of this.pathCells) {
      const [c, r] = k.split(',').map(Number);
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc; const nr = r + dr; const nk = key(nc, nr);
        if (nc < 0 || nc >= C || nr < 0 || nr >= R || this.pathCells.has(nk) || this.waterCells.has(nk)) continue;
        this.slots.add(nk);
      }
    }
    // 창고(길 끝)·굴(길 시작) 자리에는 강아지를 못 세워요
    {
      const e0 = this.paths[0].pts.at(-1)!; const sy0 = e0.y + T * 0.35;
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (Math.abs(this.cellX(c) - e0.x) < T * 1.6 && this.cellY(r) > sy0 - T * 1.9) this.slots.delete(key(c, r));
      for (const p of this.paths) { const cc = this.cellOf(p.pts[0].x, p.pts[0].y); for (const [dc, dr] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) this.slots.delete(key(cc.c + dc, cc.r + dr)); }
    }
    const g = this.add.graphics().setDepth(-10);
    // 풀밭 체크 무늬
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) g.fillStyle((r + c) % 2 ? A.grass : A.grass2).fillRect(this.ox + c * T, this.oy + r * T, T, T);
    // 개울
    for (const k of this.waterCells) {
      const [c, r] = k.split(',').map(Number);
      g.fillStyle(0x8fd3f0).fillRect(this.ox + c * T, this.oy + r * T + 3, T, T - 6);
      g.lineStyle(2, 0xffffff, 0.7).lineBetween(this.ox + c * T + 6, this.oy + r * T + T / 2, this.ox + c * T + T / 2, this.oy + r * T + T / 2 - 4);
    }
    // 길 (흙길 테두리 + 안쪽)
    for (const p of this.paths) {
      for (const [w, col] of [[T * 0.86, 0x000000], [T * 0.74, A.path]] as [number, number][]) {
        g.lineStyle(w, col, col === 0 ? 0.12 : 1);
        g.beginPath(); g.moveTo(p.pts[0].x, p.pts[0].y);
        for (const q of p.pts.slice(1)) g.lineTo(q.x, q.y);
        g.strokePath();
        for (const q of p.pts) g.fillStyle(col, col === 0 ? 0.12 : 1).fillCircle(q.x, q.y, w / 2);
      }
    }
    // 다리 (길이 개울을 지나는 곳)
    for (const k of this.pathCells) if (this.waterCells.has(k)) {
      const [c, r] = k.split(',').map(Number);
      const x = this.ox + c * T; const y = this.oy + r * T;
      g.fillStyle(0xb07a4a).fillRect(x + 2, y + 2, T - 4, T - 4);
      for (let i = 1; i < 4; i++) g.lineStyle(2, 0x8a5a32).lineBetween(x + 2, y + (i * T) / 4, x + T - 2, y + (i * T) / 4);
    }
    // 자리 표시 (발바닥)
    for (const k of this.slots) {
      const [c, r] = k.split(',').map(Number);
      g.fillStyle(0xffffff, 0.35).fillCircle(this.cellX(c), this.cellY(r), T * 0.34);
      this.layer.add(this.txt(this.cellX(c), this.cellY(r), '🐾', T * 0.32).setAlpha(0.45).setDepth(-5));
    }
    // 꾸밈 (자리·길이 아닌 빈 칸)
    let i = 0;
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const k = key(c, r);
      if (this.pathCells.has(k) || this.slots.has(k) || this.waterCells.has(k)) continue;
      if (this.paths.some((p) => Math.hypot(p.pts[0].x - this.cellX(c), p.pts[0].y - this.cellY(r)) < T * 1.6)) continue; // 굴 옆은 비워요
      if ((c * 7 + r * 3 + this.st.stage) % 3 === 0) { this.layer.add(this.txt(this.cellX(c), this.cellY(r) - T * 0.15, i++ % 3 ? A.deco : '🌼', T * (i % 3 ? 0.7 : 0.4)).setDepth(this.cellY(r))); }
    }
    // 풀숲 (몬스터 위에 덮여요)
    for (const k of this.bushCells) {
      const [c, r] = k.split(',').map(Number);
      const x = this.cellX(c); const y = this.cellY(r);
      const b = this.add.graphics().setDepth(y + T * 0.6);
      b.fillStyle(0x4f9a3c, 0.95);
      for (const [dx, dy, rr] of [[-0.28, 0.12, 0.3], [0.28, 0.12, 0.3], [0, -0.1, 0.34], [-0.12, 0.3, 0.26], [0.16, 0.3, 0.26]]) b.fillCircle(x + dx * T, y + dy * T, rr * T);
      b.fillStyle(0x6cbf52, 1);
      for (const [dx, dy, rr] of [[-0.2, 0, 0.16], [0.18, -0.06, 0.14], [0.02, 0.18, 0.12]]) b.fillCircle(x + dx * T, y + dy * T, rr * T);
    }
    // 몬스터 굴 (입구): 바위 더미 + 까만 굴 + 보라 빛, 표지판
    this.gates = [];
    for (const p of this.paths) {
      const a = p.pts[0]; const b = p.pts[1];
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const ux = (b.x - a.x) / d; const uy = (b.y - a.y) / d;
      const gx = a.x - ux * T * 0.15; const gy = a.y - uy * T * 0.15;
      const gg = this.add.graphics();
      const glow = this.add.graphics();
      glow.fillStyle(0xb07cff, 0.35).fillCircle(0, 0, T * 0.75);
      gg.fillStyle(0x000000, 0.18).fillEllipse(0, T * 0.35, T * 1.6, T * 0.4);
      gg.fillStyle(0x8c8378).fillCircle(-T * 0.45, T * 0.05, T * 0.38).fillCircle(T * 0.45, T * 0.05, T * 0.38).fillCircle(0, -T * 0.22, T * 0.48);
      gg.fillStyle(0xa79e92).fillCircle(-T * 0.3, -T * 0.2, T * 0.2).fillCircle(T * 0.25, -T * 0.35, T * 0.16);
      gg.fillStyle(0x2b1f2e).fillEllipse(0, T * 0.12, T * 0.72, T * 0.62).fillRect(-T * 0.36, T * 0.12, T * 0.72, T * 0.24);
      const eyes = this.txt(0, T * 0.08, '👀', T * 0.3).setAlpha(0.85);
      const sign = this.txt(0, -T * 0.78, '몬스터 굴', Math.round(T * 0.26), { color: '#ffffff', backgroundColor: '#6b4a3a', padding: { x: 4, y: 1 } });
      const box = this.add.container(gx, gy, [glow, gg, eyes, sign]).setDepth(5);
      this.tweens.add({ targets: glow, alpha: 0.35, scale: 1.15, duration: 900, yoyo: true, repeat: -1 });
      this.tweens.add({ targets: eyes, alpha: 0.2, duration: 1600, yoyo: true, repeat: -1, hold: 1200 });
      const side = gx < this.ox + (C * T) / 2 ? 1 : -1; // 굴 옆 빈 쪽에 알림
      const warn = this.txt(gx + side * T * 1.15, gy + T * 0.1, '', Math.round(T * 0.3), { color: '#ffffff', backgroundColor: '#e0567a', padding: { x: 5, y: 2 } }).setOrigin(side > 0 ? 0 : 1, 0.5).setDepth(2.4e5).setVisible(false);
      this.tweens.add({ targets: warn, y: warn.y - 4, duration: 500, yoyo: true, repeat: -1 });
      this.gates.push({ box, warn, x: gx, y: gy });
    }
    // 간식 창고: 길 끝(문)에 크게, 남은 간식만큼 간식 더미
    const e = this.paths[0].pts.at(-1)!;
    const sx = e.x; const sy = e.y + T * 0.35; // 문 아래 끝
    const sg = this.add.graphics();
    sg.fillStyle(0x000000, 0.18).fillEllipse(sx, sy + 2, T * 2.9, T * 0.5);
    sg.fillStyle(0xfff1d6).fillRoundedRect(sx - T * 1.25, sy - T * 1.15, T * 2.5, T * 1.15, 6);
    sg.lineStyle(3, 0x6b4a3a).strokeRoundedRect(sx - T * 1.25, sy - T * 1.15, T * 2.5, T * 1.15, 6);
    sg.fillStyle(0xe0675a).fillTriangle(sx - T * 1.5, sy - T * 1.05, sx + T * 1.5, sy - T * 1.05, sx, sy - T * 1.9);
    sg.lineStyle(3, 0x8a3a30).strokeTriangle(sx - T * 1.5, sy - T * 1.05, sx + T * 1.5, sy - T * 1.05, sx, sy - T * 1.9);
    sg.fillStyle(0x8a5a3a).fillRoundedRect(sx - T * 0.38, sy - T * 0.8, T * 0.76, T * 0.8, { tl: 14, tr: 14, bl: 0, br: 0 });
    sg.fillStyle(0xffd34d).fillCircle(sx + T * 0.22, sy - T * 0.38, 2.5);
    sg.fillStyle(0xbfe3ff).fillRect(sx - T * 1.05, sy - T * 0.85, T * 0.45, T * 0.38).fillRect(sx + T * 0.6, sy - T * 0.85, T * 0.45, T * 0.38);
    const ssign = this.txt(sx, sy - T * 1.38, '간식 창고', Math.round(T * 0.28), { color: '#ffffff', backgroundColor: '#6b4a3a', padding: { x: 4, y: 1 } });
    // 간식 더미: 창고 양옆에 쿠키·개껌·육포·사료를 쌓아요 (아랫줄 먼저, 남은 간식이 줄면 위에서부터 사라져요)
    const spots: [number, number][] = [[-1.62, 0], [1.62, 0], [-1.98, 0.02], [1.98, 0.02], [-1.8, -0.3], [1.8, -0.3], [-1.72, -0.58], [1.72, -0.58]];
    this.pile = spots.map(([dx, dy], i) => {
      const im = this.add.image(sx + dx * T, sy - T * 0.18 + dy * T, `food:${PILE_FOOD[i % PILE_FOOD.length]}`);
      im.setScale((T * 0.58) / Math.max(im.width, im.height)).setAngle(((i * 37) % 30) - 15);
      return im;
    });
    this.storeBox = this.add.container(0, 0, [sg, ssign, ...this.pile]).setDepth(sy);
    this.store = { x: sx, y: sy };
    this.layer.addAt(g, 0); // 땅은 맨 아래 (꾸밈·자리·창고가 그 위에)
  }

  posAt(p: Path, d: number) {
    const L = p.len;
    let i = 1; while (i < L.length - 1 && L[i] < d) i++;
    const k = Phaser.Math.Clamp((d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]), 0, 1);
    const a = p.pts[i - 1]; const b = p.pts[i];
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dx: Math.sign(b.x - a.x) };
  }
  cellOf(x: number, y: number) { return { c: Math.floor((x - this.ox) / this.T), r: Math.floor((y - this.oy) / this.T) }; }

  banner(s: string) {
    const t = this.txt(this.W / 2, this.H * 0.42, s, 28, { color: '#ffffff', stroke: '#4a3330', strokeThickness: 7 }).setDepth(3e5).setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, y: t.y - 10, duration: 300, yoyo: true, hold: 1000, onComplete: () => t.destroy() });
  }
  float(x: number, y: number, s: string, color = '#ffffff', size = 16) {
    const t = this.txt(x, y, s, size, { color, stroke: '#4a3330', strokeThickness: 4 }).setDepth(2.5e5);
    this.tweens.add({ targets: t, y: y - 26, alpha: 0, duration: 700, onComplete: () => t.destroy() });
  }

  // ---------- 누르기: 자리 → 세우기/고르기, 그 밖 → 내 강아지 이동 ----------
  tap(x: number, y: number) {
    if (this.state === 'over') return;
    const { c, r } = this.cellOf(x, y);
    const k = `${c},${r}`;
    const tw = this.towers.find((t) => t.cx === c && t.cy === r);
    if (tw) { this.focus = tw; this.selected = null; bus.emit('def:select-clear'); this.emitTower(); this.drawRange(); sfx.tap?.(); return; }
    if (this.slots.has(k) && this.selected === 'helper') { this.placeHelper(c, r); return; }
    if (this.slots.has(k) && this.selected) { this.place(this.selected, c, r); return; }
    this.focus = null; bus.emit('def:tower', null); this.drawRange();
    if (this.slots.has(k) && !this.selected) { bus.emit('toast', '아래에서 세울 강아지를 먼저 골라요!'); return; }
    if (y < this.oy || y > this.oy + DEFENSE.rows * this.T) return;
    this.htx = Phaser.Math.Clamp(x, this.ox + 10, this.ox + DEFENSE.cols * this.T - 10);
    this.hty = Phaser.Math.Clamp(y + this.T * 0.3, this.oy + 20, this.oy + DEFENSE.rows * this.T);
    this.float(this.htx, this.hty - 10, '📍', '#ffffff', 16);
  }

  // 📣 친구 강아지: 무료로 한 번, 견종 기술 · 친구 강아지 레벨만큼 세게
  placeHelper(c: number, r: number) {
    const h = this.run.helper;
    if (!h || this.helperUsed) return;
    this.helperUsed = true;
    this.selected = null;
    const tw = this.place(h.tower, c, r, { helper: h });
    if (tw) { this.float(tw.x, tw.y - this.T * 1.1, `${h.dogName} 도우러 왔어요!`, '#ffe27a', 15); sfx.cheer(); }
    bus.emit('def:helper-used');
    this.drawRange();
  }

  place(key: string, c: number, r: number, opts: { helper?: Helper } = {}) {
    const d = TD[key];
    const cost = opts.helper ? 0 : d.cost;
    if (this.coins < cost) { bus.emit('toast', `간식 코인이 ${cost - this.coins}개 모자라요`); sfx.error?.(); return null; }
    if (this.towers.some((t) => t.cx === c && t.cy === r)) return null;
    this.coins -= cost;
    const x = this.cellX(c); const y = this.cellY(r);
    const img = this.add.image(0, this.T * 0.42, opts.helper ? 'hp_img' : `tw_${key}`).setOrigin(0.5, 1);
    img.setScale((this.T * 1.05) / img.height);
    const sh = this.add.ellipse(0, this.T * 0.4, this.T * 0.7, this.T * 0.22, 0x000000, 0.18);
    const star = this.txt(0, this.T * 0.48, '', this.T * 0.26, { color: '#ffcf3a', stroke: '#4a3330', strokeThickness: 3 });
    const o = this.add.container(x, y, [sh, img, star]).setDepth(y + this.T * 0.42).setScale(0.2);
    this.tweens.add({ targets: o, scale: 1, duration: 260, ease: 'Back.easeOut' });
    const tw: Tower = { id: this.nextId++, key, lvl: opts.helper ? opts.helper.tier : 0, cx: c, cy: r, x, y, cd: 0.3, o, spent: cost, holes: 0, mult: opts.helper?.power ?? 1, helper: !!opts.helper };
    if (opts.helper) { star.setText('📣').setY(-this.T * 0.75); const ring = this.add.ellipse(0, this.T * 0.4, this.T * 0.9, this.T * 0.3).setStrokeStyle(3, 0xffcf3a); o.addAt(ring, 0); }
    this.towers.push(tw);
    sfx.coin(); device.haptic('good');
    if (!opts.helper) this.float(x, y - this.T * 0.6, d.name, '#ffffff', 13);
    this.emitHud(true);
    return tw;
  }

  upgrade() {
    const tw = this.focus; if (!tw || tw.helper) return;
    const d = TD[tw.key];
    if (tw.lvl >= 2) return;
    const cost = Math.round(d.cost * DEFENSE.upgradeCost[tw.lvl]);
    if (this.coins < cost) { bus.emit('toast', `간식 코인이 ${cost - this.coins}개 모자라요`); sfx.error?.(); return; }
    this.coins -= cost; tw.spent += cost; tw.lvl += 1;
    (tw.o.list[2] as Phaser.GameObjects.Text).setText('★'.repeat(tw.lvl));
    this.tweens.add({ targets: tw.o, scale: 1.2, duration: 120, yoyo: true });
    sfx.sparkle?.(); device.haptic('good');
    this.emitTower(); this.drawRange(); this.emitHud(true);
  }

  sell() {
    const tw = this.focus; if (!tw || tw.helper) return;
    this.coins += Math.floor(tw.spent * DEFENSE.sellBack);
    tw.o.destroy();
    this.towers = this.towers.filter((t) => t !== tw);
    this.holes = this.holes.filter((h) => { if (h.tw === tw) h.o.destroy(); return h.tw !== tw; });
    this.focus = null; bus.emit('def:tower', null); this.drawRange(); this.emitHud(true);
  }

  emitTower() {
    const tw = this.focus; if (!tw) return;
    const d = TD[tw.key];
    const cam = this.cameras.main;
    const h = tw.helper ? this.run.helper : null;
    bus.emit('def:tower', {
      key: tw.key, name: h ? `📣 ${h.nickname}네 ${h.dogName}` : d.name, lvl: tw.lvl, desc: h ? `Lv ${h.level} · ${d.desc} · 힘 ×${tw.mult}` : d.desc, helper: !!h,
      up: !h && tw.lvl < 2 ? Math.round(d.cost * DEFENSE.upgradeCost[tw.lvl]) : null, sell: Math.floor(tw.spent * DEFENSE.sellBack),
      x: (tw.x - cam.scrollX), y: (tw.y - cam.scrollY), T: this.T,
    });
  }

  drawRange() {
    const g = this.rangeG.clear();
    const tw = this.focus;
    if (tw) {
      const rg = TD[tw.key].range?.[tw.lvl];
      if (rg) g.fillStyle(0xffffff, 0.18).fillCircle(tw.x, tw.y, rg * this.T).lineStyle(2, 0xffffff, 0.7).strokeCircle(tw.x, tw.y, rg * this.T);
    }
    if (this.selected) for (const k of this.slots) {
      if (this.towers.some((t) => `${t.cx},${t.cy}` === k)) continue;
      const [c, r] = k.split(',').map(Number);
      g.lineStyle(2, 0xffffff, 0.9).strokeCircle(this.cellX(c), this.cellY(r), this.T * 0.36);
    }
  }

  // ---------- 웨이브 ----------
  callWave() {
    if (this.state === 'over' || this.state === 'wave') return;
    if (this.state === 'break' && this.breakT > 1) { this.coins += DEFENSE.earlyBonus; this.float(this.W / 2, this.oy + 30, `빨리 부르기 🦴+${DEFENSE.earlyBonus}`, '#ffe27a', 16); }
    this.wave += 1;
    const w = this.st.waves[this.wave - 1];
    // 여러 무리를 번갈아 섞어서, 길이 둘이면 번갈아 나와요
    const lists = w.groups.map((g) => Array.from({ length: g.n }, () => g.id));
    this.queue = [];
    let pi = 0;
    while (lists.some((l) => l.length)) for (const l of lists) if (l.length) {
      const id = l.shift()!;
      const def = MD[id];
      const hp = def.boss ? def.hp * this.area.power * (1 + 0.05 * (this.st.s - 1)) : def.hp * w.hp;
      this.queue.push({ id, path: pi++ % this.paths.length, hp });
    }
    // 보스는 맨 뒤에
    this.queue.sort((a, b) => Number(!!MD[a.id].boss) - Number(!!MD[b.id].boss));
    this.state = 'wave'; this.spawnT = 0;
    this.banner(this.wave === this.st.waves.length ? (this.st.boss ? '마지막 웨이브 · 보스!' : '마지막 웨이브!') : `웨이브 ${this.wave}`);
    sfx.open?.();
    this.emitHud(true);
  }

  spawn(q: { id: string; path: number; hp: number }, d = 0, mini = false) {
    const def = MD[q.id];
    const size = def.boss ? this.T * 1.3 : this.T * (mini ? 0.45 : 0.68);
    const face = this.txt(0, -size * 0.45, LOOK[q.id]?.emoji ?? '👾', size);
    const bar = this.add.graphics();
    const sh = this.add.ellipse(0, 0, size * 0.8, size * 0.24, 0x000000, 0.18);
    const o = this.add.container(0, 0, [sh, face, bar]);
    const m: Mon = {
      id: q.id, def, path: q.path, d, hp: q.hp, max: q.hp, speed: def.speed * (mini ? 1.25 : 1),
      slow: 1, slowT: 0, stun: 0, revealed: 0, dashT: 0, dashCd: 2 + Math.random() * 2, healT: 2, mini, dead: false, o, face, bar, x: 0, y: 0, hidden: false,
    };
    this.mons.push(m);
    return m;
  }

  damage(m: Mon, n: number, reveal = false) {
    if (m.dead) return;
    const dmg = Math.max(1, n - (m.def.armor ?? 0));
    m.hp -= dmg;
    if (reveal) m.revealed = 2;
    m.face.setAlpha(0.5); this.time.delayedCall(80, () => m.face.active && m.face.setAlpha(m.hidden ? 0.25 : 1));
    if (m.hp <= 0) this.kill(m);
  }

  kill(m: Mon) {
    m.dead = true;
    this.coins += m.mini ? 1 : m.def.coins;
    this.friends[m.id] = (this.friends[m.id] ?? 0) + 1;
    this.float(m.x, m.y - this.T * 0.7, m.def.boss ? '펑! 친구가 됐어요!' : '펑!💗', '#ff7aa8', m.def.boss ? 20 : 14);
    sfx.coin();
    if (m.def.boss) { this.cameras.main.shake(300, 0.006); device.haptic('big'); }
    // 말랑 젤리는 작은 젤리 둘로
    if (m.def.split && !m.mini) for (let i = 0; i < m.def.split; i++) {
      const s = this.spawn({ id: m.id, path: m.path, hp: Math.max(2, m.max * 0.3) }, Math.max(0, m.d - 6 - i * 10), true);
      s.revealed = m.revealed;
    }
    this.tweens.add({ targets: m.o, alpha: 0, y: m.o.y - 14, duration: 450, onComplete: () => m.o.destroy() });
  }

  // ---------- 한 프레임 ----------
  update(_t: number, dms: number) {
    const real = Math.min(0.05, dms / 1000);
    this.updateHero(real); // 내 강아지는 빠르기 버튼과 상관없이
    if (this.state === 'over') return;
    const dt = real * this.speedMul;
    this.skillCd = Math.max(0, this.skillCd - dt);
    if (this.state === 'break') { this.breakT -= dt; if (this.breakT <= 0) this.callWave(); }
    if (this.state === 'wave' && this.queue.length) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) { const q = this.queue.shift()!; this.spawn(q); this.spawnT = MD[q.id].boss ? 1.5 : 0.75; }
    }
    this.updateMons(dt);
    this.updateTowers(dt);
    this.updateProjs(dt);
    this.updateHoles(dt);
    this.mons = this.mons.filter((m) => !m.dead);
    if (this.state === 'wave' && !this.queue.length && !this.mons.length) {
      this.wavesDone = this.wave;
      if (this.wave >= this.st.waves.length) { this.end('win'); return; }
      this.coins += DEFENSE.waveBonus;
      this.state = 'break'; this.breakT = 10;
      this.float(this.W / 2, this.oy + 40, `웨이브 끝! 🦴+${DEFENSE.waveBonus}`, '#ffe27a', 18);
    }
    this.hudT -= real;
    if (this.hudT <= 0) this.emitHud();
  }

  updateMons(dt: number) {
    const T = this.T;
    for (const m of this.mons) {
      if (m.dead) continue;
      m.slowT -= dt; if (m.slowT <= 0) m.slow = 1;
      m.revealed = Math.max(0, m.revealed - dt);
      let sp = m.speed * T * m.slow;
      if (m.stun > 0) { m.stun -= dt; sp = 0; }
      if (m.def.dash) { m.dashCd -= dt; if (m.dashCd <= 0) { m.dashT = 0.4; m.dashCd = 3; } if (m.dashT > 0) { m.dashT -= dt; sp *= 3; } }
      if (m.def.heal) { m.healT -= dt; if (m.healT <= 0) { m.healT = 2; for (const o of this.mons) if (!o.dead && o !== m && Math.hypot(o.x - m.x, o.y - m.y) < T * 1.3 && o.hp < o.max) { o.hp = Math.min(o.max, o.hp + m.def.heal); this.float(o.x, o.y - T * 0.6, '+', '#7ad27a', 14); } } }
      m.d += sp * dt;
      const p = this.paths[m.path];
      if (m.d >= p.total) {
        m.dead = true;
        this.lives = Math.max(0, this.lives - m.def.eat);
        this.float(this.store.x, this.store.y - T * 2.1, `냠! 간식 -${m.def.eat}`, '#ff8aa0', 18);
        this.snatch(m.x, m.y);
        this.tweens.add({ targets: this.storeBox, x: 3, duration: 50, yoyo: true, repeat: 3, onComplete: () => this.storeBox.setX(0) });
        this.updatePile();
        sfx.error?.(); device.haptic('light'); this.cameras.main.shake(120, 0.003);
        m.o.destroy();
        this.emitHud(true);
        if (this.lives <= 0) { this.end('lose'); return; }
        continue;
      }
      const pos = this.posAt(p, m.d);
      m.x = pos.x; m.y = pos.y;
      const { c, r } = this.cellOf(m.x, m.y);
      m.hidden = !m.def.fly && this.bushCells.has(`${c},${r}`) && m.revealed <= 0;
      m.o.setPosition(m.x, m.y + T * 0.25).setDepth(m.y + T * 0.25);
      if (m.face.alpha > 0.45) m.face.setAlpha(m.hidden ? 0.25 : 1);
      if (pos.dx) m.face.setScale(pos.dx > 0 ? -1 : 1, 1);
      m.face.y = -T * (m.def.boss ? 0.6 : 0.3) - Math.abs(Math.sin(m.d / 9)) * 3 - (m.def.fly ? T * 0.25 : 0);
      const w = m.def.boss ? T * 1.2 : T * 0.6;
      m.bar.clear();
      if (m.hp < m.max && !m.hidden) m.bar.fillStyle(0x4a3330, 0.6).fillRoundedRect(-w / 2, -T * (m.def.boss ? 1.45 : 0.85), w, 5, 2).fillStyle(0xff7aa8).fillRoundedRect(-w / 2, -T * (m.def.boss ? 1.45 : 0.85), (w * Math.max(0, m.hp)) / m.max, 5, 2);
      if (m.stun > 0) m.bar.fillStyle(0xffe27a).fillCircle(0, -T * 0.95, 3);
    }
  }

  targetFor(tw: Tower, range: number, seeHidden = false) {
    let best: Mon | null = null;
    for (const m of this.mons) {
      if (m.dead || (m.hidden && !seeHidden)) continue;
      if (Math.hypot(m.x - tw.x, m.y - tw.y) > range) continue;
      if (!best || m.d > best.d) best = m; // 창고에 제일 가까운 몬스터부터
    }
    return best;
  }

  updateTowers(dt: number) {
    const T = this.T;
    for (const tw of this.towers) {
      const d = TD[tw.key]; const L = tw.lvl;
      // 응원 푸들이 근처에 있으면 더 빨리
      let boost = 0;
      for (const o of this.towers) if (o !== tw && o.key === 'poodle' && Math.hypot(o.x - tw.x, o.y - tw.y) <= TD.poodle.range![o.lvl] * T) boost = Math.max(boost, TD.poodle.boost![o.lvl]);
      tw.cd -= dt * (1 + boost);
      if (tw.cd > 0 || d.kind === 'cheer') continue;
      const range = (d.range?.[L] ?? 0) * T;
      switch (d.kind) {
        case 'treat': {
          const gain = Math.round(d.coins![L] * tw.mult); this.coins += gain; tw.cd = d.rate![L];
          this.float(tw.x, tw.y - T * 0.6, `🦴+${gain}`, '#ffe27a', 14);
          this.bounce(tw);
          break;
        }
        case 'bark': {
          const hit = this.mons.filter((m) => !m.dead && !m.hidden && Math.hypot(m.x - tw.x, m.y - tw.y) <= range);
          if (!hit.length) break;
          tw.cd = d.rate![L];
          for (const m of hit) { m.slow = 1 - d.slow![L]; m.slowT = 1.3; this.damage(m, Math.round(d.dmg![L] * tw.mult)); }
          this.ring(tw.x, tw.y, range, 0xffe27a);
          this.float(tw.x, tw.y - T * 0.7, '왈!', '#ffffff', 13); this.bounce(tw);
          break;
        }
        case 'ball': case 'bubble': {
          const t = this.targetFor(tw, range); if (!t) break;
          tw.cd = d.rate![L];
          const o = this.txt(tw.x, tw.y - T * 0.3, d.kind === 'ball' ? '🎾' : '🫧', T * 0.34).setDepth(1e4);
          this.projs.push({ o, x: tw.x, y: tw.y - T * 0.3, t, dmg: Math.round(d.dmg![L] * tw.mult), speed: (d.kind === 'ball' ? 7 : 4.5) * T, kind: d.kind, tw });
          this.bounce(tw);
          break;
        }
        case 'bite': case 'howl': {
          const t = this.targetFor(tw, range, d.kind === 'howl'); if (!t) break;
          tw.cd = d.rate![L];
          this.damage(t, Math.round(d.dmg![L] * tw.mult), d.kind === 'howl');
          if (d.kind === 'bite') this.float(t.x, t.y - T * 0.5, '앙!', '#ffffff', 14);
          else { this.fx.lineStyle(3, 0xffe27a, 0.9).lineBetween(tw.x, tw.y - T * 0.3, t.x, t.y - T * 0.3); this.time.delayedCall(90, () => this.fx.clear()); this.float(tw.x, tw.y - T * 0.7, '아우~', '#ffffff', 13); }
          this.bounce(tw); sfx.tap?.();
          break;
        }
        case 'dig': {
          if (tw.holes >= 2) break;
          const t = this.targetFor(tw, range); if (!t) break;
          tw.cd = d.rate![L]; tw.holes += 1;
          const hd = Math.min(this.paths[t.path].total - 4, t.d + T * 0.8);
          const pos = this.posAt(this.paths[t.path], hd);
          const o = this.txt(pos.x, pos.y + T * 0.1, '🕳️', T * 0.5).setDepth(pos.y - 1);
          this.holes.push({ o, path: t.path, d: hd, dmg: Math.round(d.dmg![L] * tw.mult), stun: d.stun![L], life: 8, tw });
          this.bounce(tw);
          break;
        }
      }
    }
  }

  bounce(tw: Tower) { this.tweens.add({ targets: tw.o, y: tw.y - 4, duration: 90, yoyo: true }); }
  ring(x: number, y: number, r: number, color: number) {
    const g = this.add.graphics().setDepth(9e4);
    const o = { k: 0 };
    this.tweens.add({ targets: o, k: 1, duration: 260, onUpdate: () => { g.clear().lineStyle(4 * (1 - o.k) + 1, color, 1 - o.k).strokeCircle(x, y, r * (0.3 + 0.7 * o.k)); }, onComplete: () => g.destroy() });
  }

  updateProjs(dt: number) {
    const T = this.T;
    for (const p of this.projs) {
      const tx = p.t.x; const ty = p.t.y - T * 0.3;
      const dd = Math.hypot(tx - p.x, ty - p.y);
      const step = p.speed * dt;
      if (dd <= step || p.t.dead) {
        if (!p.t.dead || p.kind === 'bubble') {
          if (p.kind === 'bubble') {
            const d = TD.bichon;
            for (const m of this.mons) if (!m.dead && Math.hypot(m.x - tx, m.y - (ty + T * 0.3)) <= d.splash! * T) { this.damage(m, p.dmg); m.slow = 1 - d.slow![p.tw.lvl]; m.slowT = 1.6; }
            this.ring(tx, ty, d.splash! * T, 0x9fdcff);
          } else this.damage(p.t, p.dmg);
        }
        p.o.destroy(); p.t = null as unknown as Mon;
        continue;
      }
      p.x += ((tx - p.x) / dd) * step; p.y += ((ty - p.y) / dd) * step;
      p.o.setPosition(p.x, p.y).setRotation(p.o.rotation + dt * 10);
    }
    this.projs = this.projs.filter((p) => p.t);
  }

  updateHoles(dt: number) {
    for (const h of this.holes) {
      h.life -= dt;
      const m = this.mons.find((x) => !x.dead && x.path === h.path && !x.def.fly && Math.abs(x.d - h.d) < this.T * 0.3);
      if (m) { this.damage(m, h.dmg); m.stun = h.stun; this.float(m.x, m.y - this.T * 0.6, '쿵!', '#ffffff', 14); h.life = 0; }
      if (h.life <= 0) { h.o.destroy(); h.tw.holes -= 1; }
    }
    this.holes = this.holes.filter((h) => h.life > 0);
  }

  updateHero(dt: number) {
    const T = this.T;
    const dx = this.htx - this.hx; const dy = this.hty - this.hy;
    const d = Math.hypot(dx, dy);
    const h = this.hero;
    if (d > 3) {
      const step = Math.min(d, DEFENSE.hero.speed * T * dt);
      this.hx += (dx / d) * step; this.hy += (dy / d) * step;
      h.mood = 'walk';
      h.walkKind = Math.abs(dy) > Math.abs(dx) * 1.2 ? (dy > 0 ? 'front' : 'back') : 'side';
      if (Math.abs(dx) > 2) h.facing = dx > 0 ? 1 : -1;
    } else h.mood = 'idle';
    h.setPosition(this.hx, this.hy);
    h.update(dt, false);
    h.setDepth(this.hy);
    if (this.state === 'over') return;
    this.heroCd -= dt * this.speedMul;
    if (this.heroCd <= 0) {
      let best: Mon | null = null; let bd = DEFENSE.hero.range * T;
      for (const m of this.mons) { if (m.dead) continue; const md = Math.hypot(m.x - this.hx, m.y - (this.hy - T * 0.3)); if (md < bd) { bd = md; best = m; } }
      if (best) {
        this.heroCd = DEFENSE.hero.rate;
        this.damage(best, this.heroDmg, true);
        this.ring(this.hx, this.hy - T * 0.4, T * 0.6, 0xffffff);
        this.float(this.hx, this.hy - T * 1.3, '멍!', '#ffcf3a', 15);
        if (Math.abs(best.x - this.hx) > 2) h.facing = best.x > this.hx ? 1 : -1;
      }
    }
  }

  skill() {
    if (this.skillCd > 0 || this.state === 'over') return;
    this.skillCd = DEFENSE.hero.skillCd;
    const T = this.T; const R = DEFENSE.hero.skillRange * T;
    this.ring(this.hx, this.hy - T * 0.3, R, 0xffcf3a);
    this.ring(this.hx, this.hy - T * 0.3, R * 0.7, 0xffffff);
    this.float(this.hx, this.hy - T * 1.5, '멍멍 폭탄!', '#ffcf3a', 20);
    this.cameras.main.shake(160, 0.004);
    sfx.bark?.(); device.haptic('big');
    this.hero.hopT = 0;
    for (const m of this.mons) if (!m.dead && Math.hypot(m.x - this.hx, m.y - (this.hy - T * 0.3)) <= R) {
      m.d = Math.max(0, m.d - T * 0.8); m.stun = 0.6;
      this.damage(m, DEFENSE.hero.skillDmg, true);
    }
    this.emitHud(true);
  }

  end(reason: DefenseReport['reason']) {
    if (this.state === 'over') return;
    this.state = 'over';
    const won = reason === 'win';
    if (won) { this.banner(`창고를 지켰어요! ${'★'.repeat(defenseStars(this.lives))}`); sfx.cheer(); this.hero.hopT = 0; this.hero.hopBig = true; }
    else if (reason === 'lose') this.banner('간식을 다 먹혔어요…');
    const report: DefenseReport = { waves: this.wavesDone, lives: this.lives, friends: this.friends, won, reason };
    this.emitHud(true);
    this.time.delayedCall(reason === 'quit' ? 50 : 1800, () => bus.emit('def:end', report));
  }

  updatePile() {
    const n = Math.ceil((this.lives / DEFENSE.lives) * this.pile.length);
    this.pile.forEach((t, i) => t.setVisible(i < n));
  }

  /** 몬스터가 간식을 하나 집어 가요: 쿠키가 창고에서 몬스터 쪽으로 휙 날아가 사라져요 */
  snatch(mx: number, my: number) {
    const T = this.T;
    const im = this.add.image(this.store.x, this.store.y - T * 0.6, 'food:cookie').setDepth(2.4e5);
    im.setScale((T * 0.55) / Math.max(im.width, im.height));
    const s0 = im.scale;
    this.tweens.add({ targets: im, x: mx, y: my - T * 0.9, angle: 200, scale: s0 * 0.6, duration: 420, ease: 'Quad.easeOut',
      onComplete: () => this.tweens.add({ targets: im, alpha: 0, scale: s0 * 0.2, duration: 220, onComplete: () => im.destroy() }) });
  }

  // 굴 위 알림: 기다리는 동안엔 다음 웨이브 몬스터, 나오는 중엔 ⚠️
  updateGates() {
    const next = this.st.waves[this.wave];
    for (const [i, g] of this.gates.entries()) {
      if (this.state === 'wave' && this.queue.some((q) => q.path === i)) { g.warn.setText('⚠️ 나와요!').setVisible(true); continue; }
      if ((this.state === 'ready' || this.state === 'break') && next && i === 0) {
        g.warn.setText(`다음: ${next.groups.map((x) => `${LOOK[x.id]?.emoji ?? '👾'}${x.n}`).join(' ')}`).setVisible(true);
        continue;
      }
      g.warn.setVisible(false);
    }
  }

  emitHud(now = false) {
    if (!now && this.hudT > 0) return;
    this.hudT = 0.15;
    this.updateGates();
    bus.emit('def:hud', {
      lives: this.lives, coins: this.coins, wave: this.wave, waves: this.st.waves.length, state: this.state,
      breakT: Math.ceil(this.breakT), speed: this.speedMul, skill: this.skillCd / DEFENSE.hero.skillCd,
      left: this.queue.length + this.mons.filter((m) => !m.dead).length,
    });
  }
}
