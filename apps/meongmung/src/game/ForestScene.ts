// 🌲 탐험 숲 (귀여운 전투): 조이스틱으로 움직이고 "멍!" 짖기 · 박치기 · 빙글 기술로 장난꾸러기 몬스터를 착하게 만들어요.
// - 몬스터 힘이 다 빠지면 "펑!" 하고 하트가 되어 친구 도감에 모여요 (피·쓰러짐 없음)
// - 층을 깨면 포털 → 강화 3개 중 1개 → 다음 층. 5층마다 체크포인트, 10층은 보스
// - 하트가 다 닳으면 "지쳤어요" → 지금까지 깬 층·친구·코인은 지켜요
// 그림은 임시(이모지·도형). 버튼·하트·강화 고르기는 HTML(ui/forest.ts)이 맡아요.
import Phaser from 'phaser';
import { sfx, device } from '@platform';
import { bus } from '../bus';
import { getMe, artBreed } from '../state';
import { Dog, preloadDog } from './Dog';
// @ts-ignore — 서버와 함께 쓰는 탐험 숲 규칙
import { FOREST } from '@shared/data.js';
// @ts-ignore
import { forestFloor } from '@shared/rules.js';

type MDef = { name: string; emoji: string; hp: number; speed: number; move: string; shot?: string; burst?: number; boss?: boolean };
interface Mon {
  id: string; def: MDef; o: Phaser.GameObjects.Container; face: Phaser.GameObjects.Text; mark: Phaser.GameObjects.Text; bar: Phaser.GameObjects.Graphics;
  x: number; y: number; vx: number; vy: number; r: number; hp: number; max: number; speed: number;
  state: string; t: number; cd: number; friend: boolean; hitBy: number; kx: number; ky: number; dir: [number, number]; flash: number; minion?: boolean;
}
interface Shot { o: Phaser.GameObjects.Text; x: number; y: number; vx: number; vy: number; life: number }
interface Coin { o: Phaser.GameObjects.Text; x: number; y: number; ready: number }
export interface RunInfo { runId: string; zone: string; from: number; rewarded: boolean; stats: { hearts: number; cooldown: number; regen: number; coinBonus: number; treasure: number } }
export interface ForestReport { floors: number; friends: Record<string, number>; coins: number; treasures: number; boss: boolean; reason: 'tired' | 'quit' | 'win' }

const MONS = FOREST.monsters as Record<string, MDef>;
const ZONES = FOREST.zones as { id: string; name: string; emoji: string; ground: number; dark: number; prop: string; monsters: string[]; boss: string; power: number }[];
const UPS = FOREST.upgrades as Record<string, { name: string; emoji: string; desc: string }>;
const BASE_CD = { bark: 0.75, dash: 1.8, spin: 6 };

export class ForestScene extends Phaser.Scene {
  dpr = 1;
  run!: RunInfo;
  zi = 0;
  floor = 1;
  cleared = 0;
  hearts = 6; maxHearts = 6; // 반 칸 단위
  coins = 0; treasures = 0; friends: Record<string, number> = {}; boss = false;
  up = { barkRange: 1, barkPower: 1, dashCd: 1, spinCd: 1, magnet: 46, speed: 1, double: false };
  cd = { bark: 0, dash: 0, spin: 0 };
  dog!: Dog;
  dx = 0; dy = 0; // 강아지 위치
  face: [number, number] = [0, -1];
  mons: Mon[] = [];
  shots: Shot[] = [];
  coinObjs: Coin[] = [];
  props: { x: number; y: number; r: number }[] = [];
  layer!: Phaser.GameObjects.Container;
  ground!: Phaser.GameObjects.Graphics;
  fx!: Phaser.GameObjects.Graphics;
  portal: Phaser.GameObjects.Text | null = null;
  chest: { o: Phaser.GameObjects.Text; x: number; y: number } | null = null;
  dashT = 0; dashId = 0; spinT = 0; spinTick = 0; invuln = 0;
  paused = true; over = false; lying = false;
  joy = { id: -1, bx: 0, by: 0, x: 0, y: 0 };
  joyG!: Phaser.GameObjects.Graphics;
  keys: Record<string, Phaser.Input.Keyboard.Key> = {};
  hudT = 0;
  rings: { x: number; y: number; r: number; max: number; t: number }[] = [];
  off: (() => void)[] = [];
  field = { x0: 16, y0: 120, x1: 0, y1: 0 };

  constructor() { super('forest'); }

  init(data: { run?: RunInfo }) {
    this.run = data.run!;
    this.zi = Math.max(0, ZONES.findIndex((z) => z.id === this.run.zone));
    this.floor = this.run.from;
    this.cleared = 0; this.coins = 0; this.treasures = 0; this.friends = {}; this.boss = false;
    this.maxHearts = this.run.stats.hearts * 2; this.hearts = this.maxHearts;
    this.up = { barkRange: 1, barkPower: 1, dashCd: 1, spinCd: 1, magnet: 46, speed: 1, double: false };
    this.cd = { bark: 0, dash: 0, spin: 0 };
    this.mons = []; this.shots = []; this.coinObjs = []; this.rings = [];
    this.over = false; this.paused = true; this.lying = false;
  }

  preload() {
    const b = artBreed();
    preloadDog(this, b);
    for (const n of ['pose_lie', 'cheer']) this.load.image(`${b}:${n}`, `assets/dogs/${b}/${n}.webp`);
  }

  get W() { return this.scale.width / this.dpr; }
  get H() { return this.scale.height / this.dpr; }
  get zone() { return ZONES[this.zi]; }
  txt(x: number, y: number, s: string, size: number, style: Phaser.Types.GameObjects.Text.TextStyle = {}) {
    return this.add.text(x, y, s, { fontSize: `${size}px`, fontFamily: 'Jua', resolution: this.dpr, ...style }).setOrigin(0.5);
  }

  create() {
    this.dpr = this.game.registry.get('dpr') ?? 1;
    this.cameras.main.setZoom(this.dpr).setOrigin(0, 0).setBackgroundColor('#2f4a2a');
    this.field = { x0: 16, y0: 112, x1: this.W - 16, y1: this.H - 24 };
    this.ground = this.add.graphics().setDepth(-10);
    this.layer = this.add.container(0, 0);
    this.fx = this.add.graphics().setDepth(1e5);
    this.joyG = this.add.graphics().setDepth(2e5);
    this.dx = this.W / 2; this.dy = this.field.y1 - 60;
    this.dog = new Dog(this, this.dx, this.dy, artBreed(), 56);
    this.dog.setEquip(getMe()?.dog?.equip);
    this.input.addPointer(2);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { if (this.joy.id < 0) { this.joy = { id: p.id, bx: p.x / this.dpr, by: p.y / this.dpr, x: 0, y: 0 }; } });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.id !== this.joy.id) return;
      let x = p.x / this.dpr - this.joy.bx; let y = p.y / this.dpr - this.joy.by;
      const d = Math.hypot(x, y); const R = 46;
      if (d > R) { x = (x / d) * R; y = (y / d) * R; }
      this.joy.x = x / R; this.joy.y = y / R;
    });
    const release = (p: Phaser.Input.Pointer) => { if (p.id === this.joy.id) this.joy = { id: -1, bx: 0, by: 0, x: 0, y: 0 }; };
    this.input.on('pointerup', release);
    this.input.on('pointerupoutside', release);
    const kb = this.input.keyboard;
    if (kb) this.keys = kb.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE,J,K,L') as Record<string, Phaser.Input.Keyboard.Key>;
    kb?.on('keydown-SPACE', () => this.act('bark')); kb?.on('keydown-J', () => this.act('bark'));
    kb?.on('keydown-K', () => this.act('dash')); kb?.on('keydown-L', () => this.act('spin'));
    this.off.push(bus.on('forest:act', (a) => this.act(a as string)));
    this.off.push(bus.on('forest:picked', (k) => this.pickUpgrade(k as string)));
    this.off.push(bus.on('forest:quit', () => this.finish('quit')));
    this.events.once('shutdown', () => { this.off.forEach((f) => f()); this.off = []; });
    // 체크포인트에서 시작하면 강화를 하나 먼저 골라요 (1~5층에서 모은 힘 대신)
    if (this.run.from > 1) { this.startFloor(); this.paused = true; this.floor -= 1; this.offerUpgrades(true); }
    else this.startFloor();
    bus.emit('scene:ready');
  }

  // ---------- 층 만들기 ----------
  startFloor() {
    for (const m of this.mons) m.o.destroy();
    for (const s of this.shots) s.o.destroy();
    for (const c of this.coinObjs) c.o.destroy();
    this.portal?.destroy(); this.portal = null;
    this.chest?.o.destroy(); this.chest = null;
    this.mons = []; this.shots = []; this.coinObjs = []; this.props = [];
    this.layer.removeAll(true);
    const { x0, y0, x1, y1 } = this.field;
    const z = this.zone;
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    // 땅: 구역 색 + 풀/돌 무늬 + 가장자리 덤불
    const g = this.ground.clear();
    g.fillStyle(z.dark).fillRect(0, 0, this.W, this.H);
    g.fillStyle(z.ground).fillRoundedRect(x0 - 6, y0 - 6, x1 - x0 + 12, y1 - y0 + 12, 26);
    g.fillStyle(z.dark, 0.5);
    for (let i = 0; i < 40; i++) g.fillEllipse(rnd(x0, x1), rnd(y0, y1), rnd(6, 16), rnd(3, 7));
    for (let x = x0 - 10; x < x1 + 20; x += 34) {
      this.layer.add(this.txt(x, y0 - 14, z.prop, 26).setDepth(y0 - 14));
    }
    // 장애물 (나무·버섯·수정): 가운데 길은 비워요
    const n = 4 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const px = Math.random() < 0.5 ? rnd(x0 + 30, this.W / 2 - 60) : rnd(this.W / 2 + 60, x1 - 30);
      const py = rnd(y0 + 80, y1 - 140);
      if (this.props.some((p) => Math.hypot(p.x - px, p.y - py) < 70)) continue;
      this.props.push({ x: px, y: py, r: 18 });
      const sh = this.add.ellipse(px, py + 4, 40, 14, 0x000000, 0.15).setDepth(py - 1);
      this.layer.add([sh, this.txt(px, py - 14, z.prop, 40).setDepth(py)]);
    }
    // 강아지는 아래 가운데에서 시작
    this.dx = this.W / 2; this.dy = y1 - 50;
    // 몬스터
    const info = forestFloor(this.zi, this.floor) as { count: number; boss: boolean };
    if (info.boss) this.spawn(z.boss, this.W / 2, y0 + 130);
    for (let i = 0; i < info.count; i++) {
      let mx = 0; let my = 0; let tries = 0;
      do { mx = rnd(x0 + 30, x1 - 30); my = rnd(y0 + 30, y1 - 200); tries++; } while (tries < 20 && (Math.hypot(mx - this.dx, my - this.dy) < 220 || this.props.some((p) => Math.hypot(p.x - mx, p.y - my) < 40)));
      this.spawn(z.monsters[Math.floor(Math.random() * z.monsters.length)], mx, my, info.boss);
    }
    // 숨은 보물 상자 (호기심 재능)
    if (!info.boss && Math.random() < this.run.stats.treasure) {
      const cx = rnd(x0 + 30, x1 - 30); const cy = rnd(y0 + 20, y0 + 120);
      this.chest = { o: this.txt(cx, cy, '🎁', 30).setDepth(cy).setAlpha(0.85), x: cx, y: cy };
      this.tweens.add({ targets: this.chest.o, scale: 1.12, duration: 500, yoyo: true, repeat: -1 });
    }
    this.banner(`${z.emoji} ${z.name} ${this.floor}층${info.boss ? ' · 보스!' : ''}`);
    this.paused = false;
    this.emitHud(true);
  }

  spawn(id: string, x: number, y: number, minion = false) {
    const def = MONS[id];
    const big = !!def.boss;
    const pow = this.zone.power;
    const hp = Math.max(1, Math.round(def.hp * pow * (1 + 0.05 * (this.floor - 1))));
    const size = big ? 70 : 36;
    const face = this.txt(0, -size / 2, def.emoji, size);
    const mark = this.txt(size * 0.45, -size - 4, '💢', big ? 26 : 16);
    const bar = this.add.graphics();
    const sh = this.add.ellipse(0, 0, size * 0.9, size * 0.28, 0x000000, 0.18);
    const o = this.add.container(x, y, [sh, face, mark, bar]).setScale(0.1);
    this.tweens.add({ targets: o, scale: 1, duration: 350, ease: 'Back.easeOut' });
    const m: Mon = { id, def, o, face, mark, bar, x, y, vx: 0, vy: 0, r: big ? 32 : 16, hp, max: hp, speed: def.speed * (1 + 0.1 * (pow - 1)) * (1 + 0.02 * this.floor), state: 'idle', t: Math.random(), cd: 1 + Math.random() * 1.5, friend: false, hitBy: -1, kx: 0, ky: 0, dir: [0, 1], flash: 0, minion };
    this.mons.push(m);
    return m;
  }

  banner(s: string) {
    const t = this.txt(this.W / 2, this.H * 0.42, s, 30, { color: '#ffffff', stroke: '#4a3330', strokeThickness: 7 }).setDepth(3e5).setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, y: t.y - 10, duration: 300, yoyo: true, hold: 900, onComplete: () => t.destroy() });
  }

  float(x: number, y: number, s: string, color = '#ffffff', size = 20) {
    const t = this.txt(x, y, s, size, { color, stroke: '#4a3330', strokeThickness: 5 }).setDepth(2.5e5);
    this.tweens.add({ targets: t, y: y - 36, alpha: 0, duration: 700, onComplete: () => t.destroy() });
  }

  // ---------- 기술 ----------
  act(a: string) {
    if (this.paused || this.over) return;
    const k = this.run.stats.cooldown;
    if (a === 'bark' && this.cd.bark <= 0) {
      this.cd.bark = BASE_CD.bark * k;
      this.bark();
      if (this.up.double) this.time.delayedCall(260, () => { if (!this.paused) this.bark(); });
    } else if (a === 'dash' && this.cd.dash <= 0) {
      this.cd.dash = BASE_CD.dash * k * this.up.dashCd;
      this.dashT = 0.22; this.dashId += 1;
      sfx.tap?.(); device.haptic('light');
    } else if (a === 'spin' && this.cd.spin <= 0) {
      this.cd.spin = BASE_CD.spin * k * this.up.spinCd;
      this.spinT = 0.75; this.spinTick = 0;
      sfx.sparkle?.(); device.haptic('good');
    }
  }

  bark() {
    const R = 78 * this.up.barkRange;
    this.rings.push({ x: this.dx, y: this.dy - 20, r: 10, max: R, t: 0 });
    this.float(this.dx + this.face[0] * 20, this.dy - 70, '멍!', '#ffcf3a', 22);
    sfx.bark?.(); device.haptic('tap');
    for (const m of this.mons) {
      if (m.friend) continue;
      const d = Math.hypot(m.x - this.dx, m.y - (this.dy - 10));
      if (d < R + m.r) this.hit(m, this.up.barkPower, 220);
    }
    // 짖으면 날아오던 것도 사라져요
    for (const s of this.shots) if (Math.hypot(s.x - this.dx, s.y - this.dy) < R) s.life = 0;
  }

  hit(m: Mon, n: number, push: number) {
    if (m.friend) return;
    m.hp -= n; m.flash = 0.15;
    const d = Math.hypot(m.x - this.dx, m.y - this.dy) || 1;
    const kb = m.def.boss ? push * 0.25 : push;
    m.kx = ((m.x - this.dx) / d) * kb; m.ky = ((m.y - this.dy) / d) * kb;
    this.float(m.x, m.y - m.r * 2.2, m.hp <= 0 ? '펑!' : '콩!', m.hp <= 0 ? '#ff7aa8' : '#ffffff', m.hp <= 0 ? 24 : 16);
    if (m.hp <= 0) this.befriend(m);
  }

  befriend(m: Mon) {
    m.friend = true;
    m.mark.setText('💗');
    m.bar.clear();
    sfx.coin(); device.haptic('good');
    if (m.def.boss) this.boss = true;
    else this.friends[m.id] = (this.friends[m.id] ?? 0) + 1;
    // 간식 코인을 떨어뜨려요
    const [a, b] = FOREST.coinsPerFriend as [number, number];
    const n = m.def.boss ? 12 : a + Math.floor(Math.random() * (b - a + 1));
    for (let i = 0; i < n; i++) this.dropCoin(m.x, m.y);
    // 폴짝폴짝 뛰다가 숲으로 돌아가요
    this.tweens.add({ targets: m.face, y: m.face.y - 16, duration: 180, yoyo: true, repeat: 2 });
    this.tweens.add({ targets: m.o, alpha: 0, delay: 900, duration: 500 });
    if (m.def.boss) this.cameras.main.shake(300, 0.006);
    this.emitHud(true);
  }

  dropCoin(x: number, y: number) {
    const o = this.txt(x, y, '🦴', 16).setDepth(y);
    const c: Coin = { o, x: x + (Math.random() - 0.5) * 60, y: y + (Math.random() - 0.5) * 40, ready: 0.4 };
    c.x = Phaser.Math.Clamp(c.x, this.field.x0 + 8, this.field.x1 - 8); c.y = Phaser.Math.Clamp(c.y, this.field.y0 + 8, this.field.y1 - 8);
    this.tweens.add({ targets: o, x: c.x, y: c.y, duration: 350, ease: 'Quad.easeOut' });
    this.coinObjs.push(c);
  }

  hurt(fromX: number, fromY: number) {
    if (this.invuln > 0 || this.dashT > 0 || this.over || this.paused) return;
    this.hearts -= 1;
    this.invuln = 1.1;
    const d = Math.hypot(this.dx - fromX, this.dy - fromY) || 1;
    this.dx += ((this.dx - fromX) / d) * 26; this.dy += ((this.dy - fromY) / d) * 26;
    this.float(this.dx, this.dy - 70, '아야!', '#ff8aa0', 20);
    sfx.error?.(); device.haptic('big');
    this.cameras.main.shake(140, 0.004);
    this.emitHud(true);
    if (this.hearts <= 0) this.finish('tired');
  }

  // ---------- 한 프레임 ----------
  update(_t: number, dms: number) {
    const dt = Math.min(0.05, dms / 1000);
    this.drawJoy();
    if (this.paused) { this.dog.mood = 'idle'; this.dog.update(dt, false); if (this.lying) this.dog.showFrame('pose_lie'); return; }
    for (const k of ['bark', 'dash', 'spin'] as const) this.cd[k] = Math.max(0, this.cd[k] - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    // 이동 입력: 조이스틱 + 키보드
    let ix = this.joy.x; let iy = this.joy.y;
    const K = this.keys;
    if (K.A?.isDown || K.LEFT?.isDown) ix -= 1;
    if (K.D?.isDown || K.RIGHT?.isDown) ix += 1;
    if (K.W?.isDown || K.UP?.isDown) iy -= 1;
    if (K.S?.isDown || K.DOWN?.isDown) iy += 1;
    const il = Math.hypot(ix, iy);
    if (il > 1) { ix /= il; iy /= il; }
    if (il > 0.15) this.face = [ix / Math.max(il, 1e-3), iy / Math.max(il, 1e-3)];
    let sp = 150 * this.up.speed;
    let vx = ix * sp; let vy = iy * sp;
    if (this.dashT > 0) { this.dashT -= dt; sp = 560; vx = this.face[0] * sp; vy = this.face[1] * sp; }
    this.dx += vx * dt; this.dy += vy * dt;
    [this.dx, this.dy] = this.collide(this.dx, this.dy, 16);
    // 강아지 모습
    const moving = il > 0.15 || this.dashT > 0;
    const dog = this.dog;
    dog.setPosition(this.dx, this.dy);
    if (moving) {
      dog.mood = 'walk';
      dog.walkKind = Math.abs(this.face[1]) > Math.abs(this.face[0]) * 1.2 ? (this.face[1] > 0 ? 'front' : 'back') : 'side';
      if (Math.abs(this.face[0]) > 0.2) dog.facing = this.face[0] > 0 ? 1 : -1;
      if (this.dashT > 0) dog.t += dt; // 박치기는 발이 더 빨라요
    } else dog.mood = 'idle';
    dog.update(dt, false);
    if (this.spinT > 0) {
      this.spinT -= dt; this.spinTick -= dt;
      dog.view.rotation = (0.75 - this.spinT) * Math.PI * 4;
      if (this.spinTick <= 0) {
        this.spinTick = 0.18;
        this.rings.push({ x: this.dx, y: this.dy - 20, r: 58, max: 60, t: 0.15 });
        for (const m of this.mons) if (!m.friend && Math.hypot(m.x - this.dx, m.y - (this.dy - 10)) < 62 + m.r) this.hit(m, 1, 140);
      }
    }
    dog.setAlpha(this.invuln > 0 ? (Math.floor(this.invuln * 12) % 2 ? 0.35 : 1) : 1);

    this.updateMons(dt);
    this.updateShots(dt);
    this.updateCoins(dt);
    // 보물 상자
    if (this.chest && Math.hypot(this.chest.x - this.dx, this.chest.y - this.dy) < 30) {
      this.treasures += 1;
      for (let i = 0; i < 5; i++) this.dropCoin(this.chest.x, this.chest.y);
      this.coins += FOREST.treasureCoins - 5;
      this.float(this.chest.x, this.chest.y - 30, '보물 발견!', '#ffd34d', 22);
      sfx.cheer(); device.haptic('big');
      this.chest.o.destroy(); this.chest = null;
    }
    // 층 깨기 → 포털
    const left = this.mons.filter((m) => !m.friend).length;
    if (!left && !this.portal && !this.over) this.floorClear();
    if (this.portal && Math.hypot(this.portal.x - this.dx, this.portal.y + 10 - this.dy) < 34) this.enterPortal();
    this.drawFx(dt);
    this.hudT -= dt;
    if (this.hudT <= 0) this.emitHud();
  }

  collide(x: number, y: number, r: number): [number, number] {
    const f = this.field;
    for (const p of this.props) {
      const d = Math.hypot(x - p.x, y - p.y); const min = p.r + r * 0.8;
      if (d < min && d > 0) { x = p.x + ((x - p.x) / d) * min; y = p.y + ((y - p.y) / d) * min; }
    }
    return [Phaser.Math.Clamp(x, f.x0 + r, f.x1 - r), Phaser.Math.Clamp(y, f.y0 + r, f.y1 - 4)];
  }

  updateMons(dt: number) {
    for (const m of this.mons) {
      if (m.friend) { m.o.setPosition(m.x, m.y).setDepth(m.y); continue; }
      const ddx = this.dx - m.x; const ddy = (this.dy - 10) - m.y;
      const dist = Math.hypot(ddx, ddy) || 1;
      const ux = ddx / dist; const uy = ddy / dist;
      m.t += dt; m.cd -= dt;
      let vx = 0; let vy = 0;
      switch (m.def.move) {
        case 'chase': vx = ux * m.speed; vy = uy * m.speed; break;
        case 'shoot': {
          const s = dist < 130 ? -1 : dist > 200 ? 1 : 0;
          vx = (ux * s + -uy * 0.5) * m.speed; vy = (uy * s + ux * 0.5) * m.speed;
          if (m.cd <= 0) { m.cd = 2.4 - Math.min(0.8, this.floor * 0.05); this.fire(m, ux, uy); }
          break;
        }
        case 'hop': {
          if (m.state !== 'jump' && m.t > 0.8) { m.state = 'jump'; m.t = 0; const a = Math.atan2(uy, ux) + (Math.random() - 0.5) * 1.6; m.dir = [Math.cos(a), Math.sin(a)]; }
          if (m.state === 'jump') { vx = m.dir[0] * m.speed * 2.6; vy = m.dir[1] * m.speed * 2.6; m.face.y = -18 - Math.sin(Math.min(1, m.t / 0.45) * Math.PI) * 14; if (m.t > 0.45) { m.state = 'rest'; m.t = 0; } }
          break;
        }
        case 'dash': {
          if (m.state === 'wind') { m.face.x = Math.sin(m.t * 60) * 3; if (m.t > 0.6) { m.state = 'go'; m.t = 0; m.face.x = 0; } }
          else if (m.state === 'go') { vx = m.dir[0] * m.speed * 5.5; vy = m.dir[1] * m.speed * 5.5; if (m.t > 0.38) { m.state = 'rest'; m.t = 0; } }
          else if (m.state === 'rest') { if (m.t > 0.9) { m.state = 'walk'; m.t = 0; } }
          else { vx = ux * m.speed * 0.6; vy = uy * m.speed * 0.6; if (dist < 190 && m.t > 1) { m.state = 'wind'; m.t = 0; m.dir = [ux, uy]; } }
          break;
        }
        case 'boss': this.bossAi(m, ux, uy, dt); vx = m.vx; vy = m.vy; break;
      }
      // 맞고 밀려나기
      vx += m.kx; vy += m.ky; m.kx *= Math.pow(0.02, dt); m.ky *= Math.pow(0.02, dt);
      m.x += vx * dt; m.y += vy * dt;
      [m.x, m.y] = this.collide(m.x, m.y, m.r);
      m.o.setPosition(m.x, m.y).setDepth(m.y);
      m.flash = Math.max(0, m.flash - dt);
      m.face.setAlpha(m.flash > 0 ? 0.4 : 1);
      if (vx) m.face.setScale(vx > 0 ? -1 : 1, 1); // 이모지는 왼쪽을 봐요
      // 힘 막대
      m.bar.clear();
      if (m.hp < m.max && !m.def.boss) {
        const w = 30; m.bar.fillStyle(0x4a3330, 0.6).fillRoundedRect(-w / 2, 4, w, 5, 2).fillStyle(0xff7aa8).fillRoundedRect(-w / 2, 4, (w * m.hp) / m.max, 5, 2);
      }
      // 부딪힘
      if (dist < m.r + 18) {
        if (this.dashT > 0 && m.hitBy !== this.dashId) { m.hitBy = this.dashId; this.hit(m, 2, 320); }
        else this.hurt(m.x, m.y);
      }
    }
  }

  bossAi(m: Mon, ux: number, uy: number, _dt: number) {
    const phases = ['chase', 'spray', 'summon', 'rest'];
    if (m.state === 'idle') { m.state = 'chase'; m.t = 0; }
    const next = () => { m.state = phases[(phases.indexOf(m.state) + 1) % phases.length]; m.t = 0; m.cd = 0; };
    m.vx = 0; m.vy = 0;
    if (m.state === 'chase') { m.vx = ux * m.speed; m.vy = uy * m.speed; if (m.t > 3) next(); }
    else if (m.state === 'spray') {
      m.face.x = Math.sin(m.t * 40) * 2;
      if (m.cd <= 0) {
        m.cd = 0.55;
        const n = this.zi === 1 ? 10 : this.zi === 2 ? 7 : 5;
        const base = Math.atan2(uy, ux);
        for (let i = 0; i < n; i++) {
          const a = this.zi === 1 ? (i / n) * Math.PI * 2 + m.t : base + (i - (n - 1) / 2) * 0.32;
          this.fire(m, Math.cos(a), Math.sin(a), 130);
        }
      }
      if (m.t > 1.7) { m.face.x = 0; next(); }
    } else if (m.state === 'summon') {
      const minions = this.mons.filter((x) => !x.friend && !x.def.boss).length;
      if (minions < 3) {
        for (let i = 0; i < 2; i++) this.spawn(this.zone.monsters[Math.floor(Math.random() * this.zone.monsters.length)], m.x + (i ? 50 : -50), m.y + 30, true);
        this.float(m.x, m.y - 90, '얘들아!', '#ffffff', 20);
      }
      next();
    } else if (m.t > 1) next();
  }

  fire(m: Mon, ux: number, uy: number, speed = 150) {
    const burst = m.def.burst ?? 1;
    const dirs: [number, number][] = burst > 1 && !m.def.boss
      ? Array.from({ length: burst }, (_, i) => { const a = (i / burst) * Math.PI * 2 + m.t; return [Math.cos(a), Math.sin(a)]; })
      : [[ux, uy]];
    for (const [x, y] of dirs) {
      const o = this.txt(m.x, m.y - 18, m.def.shot ?? '•', 18).setDepth(1e4);
      this.shots.push({ o, x: m.x, y: m.y - 18, vx: x * speed, vy: y * speed, life: 4 });
    }
  }

  updateShots(dt: number) {
    const f = this.field;
    for (const s of this.shots) {
      s.life -= dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.o.setPosition(s.x, s.y).setRotation(s.o.rotation + dt * 6);
      if (s.x < f.x0 || s.x > f.x1 || s.y < f.y0 - 20 || s.y > f.y1 + 10) s.life = 0;
      if (s.life > 0 && Math.hypot(s.x - this.dx, s.y - (this.dy - 22)) < 20) { s.life = 0; this.hurt(s.x, s.y); }
      if (s.life <= 0) s.o.destroy();
    }
    this.shots = this.shots.filter((s) => s.life > 0);
  }

  updateCoins(dt: number) {
    for (const c of this.coinObjs) {
      c.ready -= dt;
      if (c.ready > 0) continue;
      const d = Math.hypot(this.dx - c.x, this.dy - 16 - c.y);
      if (d < this.up.magnet) {
        c.x += ((this.dx - c.x) / d) * 380 * dt; c.y += ((this.dy - 16 - c.y) / d) * 380 * dt;
        c.o.setPosition(c.x, c.y);
      }
      if (d < 20) { this.coins += 1; c.ready = 99; c.o.destroy(); sfx.tap?.(); }
    }
    this.coinObjs = this.coinObjs.filter((c) => c.ready < 50);
  }

  floorClear() {
    this.cleared += 1;
    if (this.run.stats.regen) this.hearts = Math.min(this.maxHearts, this.hearts + this.run.stats.regen);
    for (const s of this.shots) s.o.destroy();
    this.shots = [];
    if (this.boss) { this.finish('win'); return; }
    const px = this.W / 2; const py = this.field.y0 + 26;
    this.portal = this.txt(px, py, '🌀', 46).setDepth(py);
    this.tweens.add({ targets: this.portal, angle: 360, duration: 1600, repeat: -1 });
    this.banner(this.floor % FOREST.checkpointEvery === 0 ? '체크포인트! 포털로 가요' : '다 친구가 됐어요! 포털로 가요');
    sfx.cheer(); this.dog.hopT = 0;
    this.emitHud(true);
  }

  enterPortal() {
    // 바닥에 남은 코인은 다 주워요
    for (const c of this.coinObjs) { this.coins += 1; c.o.destroy(); }
    this.coinObjs = [];
    this.paused = true;
    this.portal?.destroy(); this.portal = null;
    this.offerUpgrades(false);
  }

  offerUpgrades(atStart: boolean) {
    const keys = Object.keys(UPS).filter((k) => k !== 'heal' || this.hearts < this.maxHearts).filter((k) => k !== 'double' || !this.up.double);
    const choices = Phaser.Utils.Array.Shuffle(keys).slice(0, 3);
    bus.emit('forest:pick', { choices, floor: this.floor, start: atStart, checkpoint: !atStart && this.floor % FOREST.checkpointEvery === 0 && this.floor < FOREST.floors });
  }

  pickUpgrade(k: string) {
    if (!this.paused || this.over) return;
    const u = this.up;
    if (k === 'barkRange') u.barkRange *= 1.3;
    else if (k === 'barkPower') u.barkPower += 1;
    else if (k === 'dashCd') u.dashCd *= 0.7;
    else if (k === 'spinCd') u.spinCd *= 0.7;
    else if (k === 'heart') { this.maxHearts += 2; this.hearts = this.maxHearts; }
    else if (k === 'heal') this.hearts = Math.min(this.maxHearts, this.hearts + 4);
    else if (k === 'magnet') u.magnet = Math.max(u.magnet, 140);
    else if (k === 'speed') u.speed *= 1.15;
    else if (k === 'double') u.double = true;
    this.floor += 1;
    this.startFloor();
  }

  finish(reason: ForestReport['reason']) {
    if (this.over) return;
    this.over = true; this.paused = true;
    for (const c of this.coinObjs) { this.coins += 1; c.o.destroy(); }
    this.coinObjs = [];
    if (reason === 'tired') { this.lying = true; this.float(this.dx, this.dy - 70, '지쳤어요…', '#ffffff', 22); }
    if (reason === 'win') { this.banner('보스가 친구가 됐어요!'); this.dog.hopT = 0; this.dog.hopBig = true; }
    const report: ForestReport = { floors: this.cleared, friends: this.friends, coins: Math.floor(this.coins * this.run.stats.coinBonus), treasures: this.treasures, boss: this.boss, reason };
    this.time.delayedCall(reason === 'quit' ? 100 : 1600, () => bus.emit('forest:end', report));
  }

  // ---------- 그리기 ----------
  drawFx(dt: number) {
    const g = this.fx.clear();
    for (const r of this.rings) {
      r.t += dt;
      const k = Math.min(1, r.t / 0.25);
      const rad = r.r + (r.max - r.r) * k;
      g.lineStyle(5 * (1 - k) + 1, 0xffe27a, 1 - k).strokeCircle(r.x, r.y, rad);
    }
    this.rings = this.rings.filter((r) => r.t < 0.25);
    if (this.dashT > 0) { g.fillStyle(0xffffff, 0.5); for (let i = 1; i < 4; i++) g.fillCircle(this.dx - this.face[0] * i * 14, this.dy - 20 - this.face[1] * i * 14, 7 - i); }
  }

  drawJoy() {
    const g = this.joyG.clear();
    if (this.joy.id < 0) return;
    g.fillStyle(0xffffff, 0.18).fillCircle(this.joy.bx, this.joy.by, 50).lineStyle(3, 0xffffff, 0.5).strokeCircle(this.joy.bx, this.joy.by, 50);
    g.fillStyle(0xffffff, 0.75).fillCircle(this.joy.bx + this.joy.x * 46, this.joy.by + this.joy.y * 46, 22);
  }

  emitHud(now = false) {
    if (!now && this.hudT > 0) return;
    this.hudT = 0.1;
    const k = this.run.stats.cooldown;
    const boss = this.mons.find((m) => m.def.boss);
    bus.emit('forest:hud', {
      hearts: this.hearts, max: this.maxHearts, coins: Math.floor(this.coins * this.run.stats.coinBonus),
      friends: Object.values(this.friends).reduce((a, b) => a + b, 0) + (this.boss ? 1 : 0),
      zone: this.zone.name, emoji: this.zone.emoji, floor: this.floor,
      left: this.mons.filter((m) => !m.friend).length,
      cd: { bark: this.cd.bark / (BASE_CD.bark * k), dash: this.cd.dash / (BASE_CD.dash * k * this.up.dashCd), spin: this.cd.spin / (BASE_CD.spin * k * this.up.spinCd) },
      boss: boss ? { name: boss.def.name, hp: Math.max(0, boss.hp), max: boss.max } : null,
    });
  }
}
