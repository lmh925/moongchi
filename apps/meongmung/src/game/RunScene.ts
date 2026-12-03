// 🏃 멍뭉런 화면 (가로): 규칙은 runner/sim.ts, 여기서는 그림·소리·입력만
// 화면 높이 = 규칙 단위 144 → s배로 키워 그려요. 위쪽 HUD·버튼은 HTML (ui/runner.ts)
import Phaser from 'phaser';
import { sfx, device, playBgm } from '@platform';
import { bus } from '../bus';
import { RunSim, GROUND, H, FINISH_M, OBS_W, type Obs, type RunEffects } from './runner/sim';

export interface RunStart {
  gameId: string; breed: string; map: string; speed: number; boosters: string[]; effects: RunEffects; best: number;
  revive: { max: number; canFree: boolean };
}
export interface RunResult { score: number; dist: number; newBest: boolean; revives: number; finished: boolean; quit: boolean }
export interface RunHud { hp: number; maxHp: number; fever: number; feverOn: boolean; score: number; meters: number; shield: number; magnet: boolean; dash: boolean }

const RUN = ['run_1', 'run_2', 'run_3', 'run_4', 'run_5', 'run_6'];
const DOG_FRAMES = [...RUN, 'j_up', 'j_peak', 'j_fall', 'j_land', 'slide_1', 'slide_2', 'hurt', 'cheer', 'walk_1'];
const MAP_OBJ = ['big', 'tower', 'boxes', 'line', 'bird1', 'bird2', 'step', 'coin', 'hole_l', 'hole_r'];
const ITEMS = ['star', 'heart', 'shield', 'dust', 'magnet', 'spark1', 'fever'];
const VIEW_H = 176; // 화면에 보이는 높이 (규칙 단위): 규칙 화면 144 + 아래 흙
const DOG_H = 34; // 서 있는 강아지 키 (규칙 단위)
/** 장애물 그림: 그림 폭(규칙 단위)과 바닥에서 띄우기 */
const OBS_ART: Record<Obs['type'], { key: string; w: number; lift?: number }> = {
  hydrant: { key: 'big', w: 19 }, box: { key: 'boxes', w: 18 }, tower: { key: 'tower', w: 18 }, laundry: { key: 'line', w: 58, lift: 15 }, bird: { key: 'bird1', w: 19, lift: 13 },
};

export class RunScene extends Phaser.Scene {
  cfg!: RunStart;
  sim!: RunSim;
  s = 1; // 규칙 단위 → 화면 픽셀
  sun!: Phaser.GameObjects.Graphics;
  far!: Phaser.GameObjects.TileSprite; near!: Phaser.GameObjects.TileSprite; ground!: Phaser.GameObjects.TileSprite;
  world!: Phaser.GameObjects.Container;
  pitG!: Phaser.GameObjects.Graphics;
  dog!: Phaser.GameObjects.Image; dogK = 1;
  fx!: Phaser.GameObjects.Container;
  feverTint!: Phaser.GameObjects.Rectangle;
  pool = new Map<string, Phaser.GameObjects.Image>(); // 장애물·간식·발판 그림 (id별)
  bits: { o: Phaser.GameObjects.GameObject & { setPosition: (x: number, y: number) => unknown; setAlpha: (a: number) => unknown }; x: number; y: number; vy: number; age: number; life: number; scroll: boolean }[] = [];
  banner?: Phaser.GameObjects.Text; bannerT = 0;
  count?: Phaser.GameObjects.Text;
  finishArch?: Phaser.GameObjects.Image; finishFloor?: Phaser.GameObjects.TileSprite;
  hudT = 0; ended = false; offer: 'none' | 'open' | 'no' = 'none'; endT = 0; portrait = false; animT = 0;
  off: (() => void)[] = [];

  constructor() { super('run'); }

  init(data: RunStart) { this.cfg = data; this.ended = false; this.offer = 'none'; this.endT = 0; this.bits = []; this.pool.clear(); this.off = []; this.finishArch = undefined; this.finishFloor = undefined; }

  preload() {
    const { map, breed } = this.cfg;
    for (const l of ['far', 'near', 'ground']) this.load.image(`run:${map}_${l}`, `assets/run/${map}_${l}.webp`);
    for (const n of MAP_OBJ) this.load.image(`run:${map}_${n}`, `assets/run/${map}_${n}.webp`);
    for (const n of ITEMS) this.load.image(`run:item_${n}`, `assets/run/item_${n}.webp`);
    for (const n of ['arch', 'floor', 'flag', 'conf1', 'conf2', 'conf3', 'conf4']) this.load.image(`run:finish_${n}`, `assets/run/finish_${n}.webp`);
    for (const n of DOG_FRAMES) if (!this.textures.exists(`${breed}:${n}`)) this.load.image(`${breed}:${n}`, `assets/dogs/${breed}/${n}.webp`);
  }

  create() {
    const { map } = this.cfg;
    this.far = this.add.tileSprite(0, 0, 10, 10, `run:${map}_far`).setOrigin(0, 0);
    this.sun = this.add.graphics();
    this.near = this.add.tileSprite(0, 0, 10, 10, `run:${map}_near`).setOrigin(0, 0);
    this.feverTint = this.add.rectangle(0, 0, 10, 10, 0xff8a3c, 0).setOrigin(0, 0);
    this.ground = this.add.tileSprite(0, 0, 10, 10, `run:${map}_ground`).setOrigin(0, 0);
    this.world = this.add.container(0, 0);
    this.pitG = this.add.graphics();
    this.world.add(this.pitG);
    this.dog = this.add.image(0, 0, `${this.cfg.breed}:walk_1`).setOrigin(0.5, 1);
    this.dogK = DOG_H / this.textures.get(`${this.cfg.breed}:walk_1`).getSourceImage().height;
    this.fx = this.add.container(0, 0);
    this.layout();
    this.sim = new RunSim({ width: this.scale.width / this.s, speed: this.cfg.speed, boosters: this.cfg.boosters, effects: this.cfg.effects, best: this.cfg.best });
    this.world.add(this.dog);
    this.world.add(this.fx);
    this.count = this.add.text(0, 0, '3', { fontFamily: 'Jua', color: '#fff' }).setOrigin(0.5).setDepth(10);
    this.banner = this.add.text(0, 0, '', { fontFamily: 'Jua', color: '#fff' }).setOrigin(0.5).setDepth(10).setAlpha(0);
    this.layout();

    // 입력: 화면 누르기 = 점프, 키보드 (HTML 버튼은 bus로 와요)
    this.input.on('pointerdown', () => this.sim.jump());
    const kb = this.input.keyboard;
    kb?.on('keydown', (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) this.sim.jump();
      if (['ArrowDown', 'KeyS'].includes(e.code)) this.sim.slide(true);
    });
    kb?.on('keyup', (e: KeyboardEvent) => { if (['ArrowDown', 'KeyS'].includes(e.code)) this.sim.slide(false); });
    this.off.push(
      bus.on('run:jump', () => this.sim.jump()),
      bus.on('run:slide', (on) => this.sim.slide(!!on)),
      bus.on('run:quit', () => { if (this.sim.over) this.end(); else this.sim.stop(); }),
      bus.on('run:revive', () => { this.offer = 'none'; this.sim.revive(); }),
      bus.on('run:no-revive', () => { this.offer = 'no'; this.endT = 0.4; }),
    );
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => { this.off.forEach((f) => f()); this.scale.off('resize', this.layout, this); });
    void playBgm(`run_${map}`);
    bus.emit('scene:ready');
  }

  /** 화면 크기에 맞춰 층 배치 (가로로 돌렸을 때 다시 불려요) */
  layout() {
    const W = this.scale.width; const Hp = this.scale.height;
    this.portrait = Hp > W;
    bus.emit('run:portrait', this.portrait);
    // 땅 아래로 흙을 넉넉히 (VIEW_H): 점프·슬라이드 버튼이 흙 위에 와서 강아지를 가리지 않아요
    this.s = Hp / VIEW_H;
    const s = this.s;
    const farTex = this.textures.get(`run:${this.cfg.map}_far`).getSourceImage();
    const gTex = this.textures.get(`run:${this.cfg.map}_ground`).getSourceImage();
    // 먼 배경: 땅 바로 아래까지 · 가까운 풍경: 같은 크기로 바닥을 땅에 맞춰요
    const fh = (GROUND + 6) * s;
    const fk = fh / farTex.height;
    this.far.setPosition(0, 0).setSize(W, fh).setTileScale(fk, fk);
    // 해는 하나만 (배경 그림에서는 지웠어요): 하늘 오른쪽 위에 가만히
    const r = Hp * 0.065; const sg = this.sun.clear().setPosition(W * 0.8, fh * 0.3);
    for (const [k, a] of [[2.6, 0.12], [1.8, 0.2], [1.3, 0.35]] as const) sg.fillStyle(0xfff3c2, a).fillCircle(0, 0, r * k);
    sg.fillStyle(0xfff0a8, 1).fillCircle(0, 0, r);
    this.near.setPosition(0, (GROUND + 4) * s - farTex.height * fk).setSize(W, farTex.height * fk).setTileScale(fk, fk);
    this.feverTint.setSize(W, Hp);
    // 땅 띠: 풀 윗면이 땅 높이에, 아래 흙은 화면 끝까지
    const gh = (VIEW_H - GROUND + 4) * s; const gk = gh / gTex.height; // 위아래로 반복되지 않게 딱 맞춰요
    this.ground.setPosition(0, (GROUND - 4) * s).setSize(W, gh).setTileScale(gk, gk);
    this.world.setScale(s);
    if (this.sim) { this.sim.W = W / s; }
    const m = Math.min(W, Hp); // 글자 크기는 짧은 쪽에 맞춰요 (돌려도 알맞게)
    this.count?.setPosition(W / 2, Hp * 0.4).setFontSize(Math.round(m * 0.2)).setStroke('#6b3d1f', m * 0.025);
    this.banner?.setPosition(W / 2, Hp * 0.2).setFontSize(Math.round(m * 0.08)).setStroke('#6b3d1f', m * 0.016);
  }

  update(_t: number, dms: number) {
    if (this.portrait || this.ended) return;
    const dt = Math.min(0.05, dms / 1000);
    const sim = this.sim;
    sim.update(dt);
    for (const ev of sim.events.splice(0)) this.onEvent(ev);
    this.draw(dt);
    // 끝: 이어 달리기를 물어보거나, 잠깐 보여 주고 끝내요
    if (sim.over) {
      const canRevive = !sim.quit && !sim.finished && sim.revives < this.cfg.revive.max;
      if (canRevive && this.offer === 'none' && sim.overT > 0.7) {
        this.offer = 'open';
        bus.emit('run:offer', { n: sim.revives, reason: sim.reason, free: sim.revives === 0 && this.cfg.revive.canFree });
      }
      if (!canRevive || this.offer === 'no') {
        this.endT += dt;
        if (this.endT > (sim.finished ? 2.6 : sim.quit ? 0.2 : 1.4)) this.end();
      }
    }
    this.hudT -= dt;
    if (this.hudT <= 0) {
      this.hudT = 0.1;
      bus.emit('run:hud', { hp: sim.hp, maxHp: sim.maxHp, fever: sim.fever, feverOn: sim.feverT > 0, score: sim.score, meters: sim.meters, shield: sim.shield, magnet: sim.fx.magnet || sim.magnetT > 0, dash: sim.dashT > 0 } satisfies RunHud);
    }
  }

  end() {
    if (this.ended) return;
    this.ended = true;
    const s = this.sim;
    bus.emit('run:end', { score: s.score, dist: s.meters, newBest: s.newBest, revives: s.revives, finished: s.finished, quit: s.quit } satisfies RunResult);
  }

  onEvent(ev: RunSim['events'][number]) {
    switch (ev.e) {
      case 'jump': sfx.jump(ev.n); break;
      case 'land': sfx.land(); this.dust(3); break;
      case 'slide': sfx.slide(); break;
      case 'bone': sfx.bone(); break;
      case 'star': sfx.sparkle(); this.pop(`+${ev.n}`, ev.x, ev.y); break;
      case 'heart': sfx.pet(); this.pop('체력 UP', ev.x, ev.y); break;
      case 'hurt': sfx.hurt(); device.haptic('light'); this.pop('아야!', this.sim.DOG_X, GROUND - 40 + this.sim.y); this.cameras.main.shake(160, 0.006); break;
      case 'shield': sfx.sparkle(); this.pop('방패!', this.sim.DOG_X, GROUND - 40 + this.sim.y); break;
      case 'bounce': sfx.jump(1); this.pop('퐁!', this.sim.DOG_X, GROUND - 30); break;
      case 'over': sfx.over(); break;
      case 'finish': sfx.cheer(); device.haptic('big'); this.say('🏁 결승선 도착!'); this.confetti(); break;
      case 'stage': sfx.cheer(); this.say(`구간 ${ev.stage}! 결승선까지 ${Math.max(0, FINISH_M - (ev.stage - 1) * 300)}m`); break;
      case 'fever': sfx.cheer(); device.haptic('good'); this.say('🔥 피버 타임! 🔥'); break;
      case 'best': sfx.sparkle(); this.say('🎉 최고 기록 경신!'); break;
      case 'revive': sfx.cheer(); this.say('🪽 다시 달려요!'); break;
    }
  }

  say(text: string) { this.banner?.setText(text).setAlpha(1).setScale(0.6); this.bannerT = 1.8; this.tweens.add({ targets: this.banner, scale: 1, duration: 260, ease: 'Back.Out' }); }

  pop(text: string, x: number, y: number) {
    const t = this.add.text(x, y, text, { fontFamily: 'Jua', fontSize: '9px', color: '#fff', stroke: '#6b3d1f', strokeThickness: 2.4, resolution: this.s * 2 }).setOrigin(0.5);
    this.fx.add(t);
    this.bits.push({ o: t, x, y, vy: -18, age: 0, life: 0.9, scroll: false });
  }

  dust(n: number) {
    for (let i = 0; i < n; i++) {
      const im = this.add.image(0, 0, 'run:item_dust').setDisplaySize(9, 9 * 0.78).setAlpha(0.8);
      this.fx.add(im);
      this.bits.push({ o: im, x: this.sim.DOG_X - 8 + i * 5, y: GROUND - 3 + this.sim.y, vy: -6, age: 0, life: 0.4, scroll: true });
    }
  }

  confetti() {
    for (let i = 0; i < 40; i++) {
      const im = this.add.image(0, 0, `run:finish_conf${1 + (i % 4)}`).setDisplaySize(4, 4).setRotation(Math.random() * 6);
      this.fx.add(im);
      this.bits.push({ o: im, x: this.sim.DOG_X - 60 + Math.random() * 160, y: -10 - Math.random() * 40, vy: 30 + Math.random() * 30, age: 0, life: 3, scroll: false });
    }
  }

  /** 규칙 상태를 그림으로 */
  draw(dt: number) {
    const sim = this.sim; const s = this.s; const map = this.cfg.map;
    // 배경 층: 멀수록 천천히
    const sc = (ts: Phaser.GameObjects.TileSprite, k: number) => { ts.tilePositionX = (sim.dist * k * s) / ts.tileScaleX; };
    sc(this.far, 0.15); sc(this.near, 0.6); sc(this.ground, 1);
    this.feverTint.setAlpha(sim.feverT > 0 ? 0.12 + 0.05 * Math.sin(sim.t * 10) : 0);
    // 구멍: 땅을 덮어 까맣게 + 양쪽 낭떠러지 그림
    const g = this.pitG; g.clear();
    const seen = new Set<string>();
    for (const p of sim.pits) {
      g.fillStyle(0x3a2414, 1).fillRect(p.x, GROUND - 4, p.w, VIEW_H - GROUND + 8);
      g.fillStyle(0x1a0f08, 1).fillRect(p.x + 3, GROUND + 6, p.w - 6, VIEW_H - GROUND);
      const gh = VIEW_H - GROUND + 4;
      const L = this.img(`pl${p.id}`, `run:${map}_hole_l`); const R = this.img(`pr${p.id}`, `run:${map}_hole_r`);
      const lw = gh * (L.width / L.height); const rw = gh * (R.width / R.height);
      L.setDisplaySize(lw, gh).setOrigin(1, 0).setPosition(p.x + 4, GROUND - 4);
      R.setDisplaySize(rw, gh).setOrigin(0, 0).setPosition(p.x + p.w - 4, GROUND - 4);
      seen.add(`pl${p.id}`); seen.add(`pr${p.id}`);
      if (p.bridged) { const c = this.img(`pc${p.id}`, 'run:item_dust'); c.setDisplaySize(p.w + 12, 12).setOrigin(0, 0.5).setPosition(p.x - 6, GROUND - 2); seen.add(`pc${p.id}`); }
    }
    for (const p of sim.plats) {
      const im = this.img(`pf${p.id}`, `run:${map}_step`);
      im.setDisplaySize(p.w + 6, 14).setOrigin(0, 0.12).setPosition(p.x - 3, GROUND - p.h);
      seen.add(`pf${p.id}`);
    }
    for (const o of sim.obs) {
      const a = OBS_ART[o.type]; const key = o.type === 'bird' ? `${map}_bird${Math.floor(sim.t * 6) % 2 ? 2 : 1}` : `${map}_${a.key}`;
      const im = this.img(`o${o.id}`, `run:${key}`);
      if (o.type === 'bird') im.setTexture(`run:${key}`);
      const w = a.w; const h = w * (im.height / im.width);
      im.setDisplaySize(w, h).setOrigin(0.5, 1).setPosition(o.x + OBS_W[o.type] / 2, GROUND - (a.lift ?? 0) + (o.type === 'bird' ? h * 0.15 : 0));
      if (o.type === 'laundry') { // 빨랫줄 기둥은 땅까지
        const pg = this.pitG; pg.fillStyle(0x6b3d1f, 1);
        for (const px of [o.x + 17 - w * 0.47, o.x + 17 + w * 0.45]) pg.fillRect(px - 1.3, GROUND - 17, 2.6, 17);
      }
      seen.add(`o${o.id}`);
    }
    for (const it of sim.items) {
      const key = it.kind === 'bone' ? `run:${map}_coin` : `run:item_${it.kind}`;
      const im = this.img(`i${it.id}`, key);
      const w = it.kind === 'bone' ? 11 : it.kind === 'star' ? 14 : 13;
      im.setDisplaySize(w, w * (im.height / im.width)).setOrigin(0.5).setPosition(it.x, it.y + Math.sin(sim.t * 5 + it.id) * (it.kind === 'bone' ? 0 : 1.5));
      seen.add(`i${it.id}`);
    }
    for (const [k, im] of this.pool) if (!seen.has(k)) { im.destroy(); this.pool.delete(k); }
    // 결승선: 2000m 지점에 아치와 체크무늬 바닥
    const fx = sim.DOG_X + (FINISH_M * 10 - sim.dist);
    if (fx < sim.W + 80) {
      if (!this.finishArch) {
        this.finishFloor = this.add.tileSprite(0, 0, 10, 10, 'run:finish_floor').setOrigin(0, 0.5);
        this.finishArch = this.add.image(0, 0, 'run:finish_arch').setOrigin(0.5, 1);
        this.world.addAt([this.finishFloor, this.finishArch], 1);
      }
      const arch = this.finishArch!; const aw = 64; arch.setDisplaySize(aw, aw * (arch.height / arch.width)).setPosition(fx, GROUND + 2);
      this.finishFloor!.setSize(220, 6).setTileScale(6 / 89, 6 / 89).setPosition(fx - 6, GROUND - 1);
    }
    // 강아지
    this.animT += dt * (sim.speed / 95);
    let frame = 'walk_1';
    if (sim.over && sim.finished) frame = 'cheer';
    else if (sim.over && !sim.inPit && sim.speed < 5) frame = 'hurt';
    else if (sim.sliding) frame = Math.floor(sim.t * 8) % 2 ? 'slide_2' : 'slide_1';
    else if (sim.jumps > 0 || sim.falling || sim.y < -1) frame = sim.vy < -90 ? 'j_up' : sim.vy < 90 ? 'j_peak' : 'j_fall';
    else if (sim.countdown > 0) frame = 'walk_1';
    else frame = RUN[Math.floor(this.animT * 12) % RUN.length];
    this.dog.setTexture(`${this.cfg.breed}:${frame}`).setScale(this.dogK).setPosition(sim.DOG_X + 2, GROUND + 1 + sim.y);
    this.dog.setAlpha(sim.hurtT > 0 && !sim.over ? (Math.floor(sim.t * 14) % 2 ? 0.35 : 1) : 1);
    this.dog.setAngle(sim.dashT > 0 ? -6 : 0);
    // 방패·자석 표시
    const sh = this.img('shield', 'run:item_shield'); seen.add('shield');
    sh.setVisible(sim.shield > 0).setDisplaySize(9, 9).setPosition(sim.DOG_X - 16, GROUND - 30 + sim.y);
    const mg = this.img('magnet', 'run:item_magnet');
    mg.setVisible(!sim.over && (sim.fx.magnet || sim.magnetT > 0)).setDisplaySize(9, 9 * (mg.height / mg.width)).setPosition(sim.DOG_X + 16, GROUND - 32 + sim.y);
    // 튀는 조각들
    for (const b of this.bits) {
      b.age += dt; b.y += b.vy * dt; if (b.scroll) b.x -= sim.speed * dt * 0.6;
      b.o.setPosition(b.x, b.y); b.o.setAlpha(Math.max(0, 1 - b.age / b.life));
    }
    this.bits = this.bits.filter((b) => { if (b.age < b.life) return true; b.o.destroy(); return false; });
    // 글자
    if (this.bannerT > 0) { this.bannerT -= dt; if (this.bannerT <= 0) this.tweens.add({ targets: this.banner, alpha: 0, duration: 250 }); }
    if (this.count) {
      if (sim.countdown > 0) this.count.setVisible(true).setText(String(Math.ceil(sim.countdown)));
      else if (this.count.visible) { this.count.setVisible(false); this.say('출발!'); }
    }
  }

  /** id별 그림 하나 (없으면 만들어요) */
  img(key: string, tex: string) {
    let im = this.pool.get(key);
    if (!im) { im = this.add.image(0, 0, tex); this.world.addAt(im, 1); this.pool.set(key, im); }
    return im;
  }
}
