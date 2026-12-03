// 🏫 학교 수업 화면. 지금은 🎵 음악 시간(개인기 댄스 리듬)
// - 위: 교실 (칠판·선생님·내 강아지). 맞히면 강아지가 그 개인기를 해요
// - 아래: 개인기 칸 3~4줄. 음표가 내려와 동그라미에 닿을 때 톡! (PERFECT / GOOD / MISS)
// - 금색 음표 = 오늘 배우는 개인기, 빨간 "기다려!" 줄 = 누르면 안 돼요
// - 시계는 오디오 시계 (소리와 화면이 딱 맞게). 소리를 못 쓰면 화면 시계로
import Phaser from 'phaser';
import { sfx, device, beat, stopBgm } from '@platform';
import { bus } from '../bus';
import { makeSong, type Song, type Note } from './lesson/song';

export interface LessonLane { trick: string; name: string; frame: string }
export interface LessonStart {
  lessonId: string; subject: string; breed: string; teacher: { breed: string; name: string };
  lanes: LessonLane[]; goldLane: number; level: number; best: number;
  target: { name: string; progress: number; need: number } | null;
}
export interface LessonResult { score: number; targetHits: number; quit: boolean; perfect: number; good: number; miss: number; maxCombo: number }
export interface LessonHud { score: number; combo: number; progress: number }

/** 개인기 → 견종 그림 이름 */
export const TRICK_FRAME: Record<string, string> = {
  sit: 'pose_sit', paw: 'paw', spin: 't_back', jump: 'j_peak', bow: 'bow', roll: 'roll_2', dance: 'dance_1', bang: 'dead', sing: 'howl',
};
const LANE_COLORS = [0xff8a5c, 0x5b8cff, 0x3fb58a, 0xb07cff];
const PERFECT = 0.1; const GOOD = 0.2; const WAIT_WIN = 0.3;
const ink = '#4a3330';

type Live = { n: Note; i: number; done: boolean; o?: Phaser.GameObjects.Container };

export class LessonScene extends Phaser.Scene {
  cfg!: LessonStart;
  song!: Song;
  notes: Live[] = [];
  audioStart: number | null = null; perfStart = 0; scheduled = 0;
  ended = false; quitting = false;
  // 판정
  pts = 0; perfect = 0; good = 0; miss = 0; combo = 0; maxCombo = 0; targetHits = 0; learnedShown = false;
  // 배치
  W = 0; H = 0; x0 = 0; laneW = 0; yTop = 0; yHit = 0; r = 0; nr = 0; approach = 1.7; u = 1;
  bg!: Phaser.GameObjects.Graphics; lanesG!: Phaser.GameObjects.Graphics;
  dog!: Phaser.GameObjects.Image; dogH = 0; dogY = 0; dogX = 0; dogPoseT = 0;
  teacher!: Phaser.GameObjects.Image; teachH = 0; teachPoseT = 0;
  bubble!: Phaser.GameObjects.Container; bubbleText!: Phaser.GameObjects.Text; bubbleT = 0;
  board!: Phaser.GameObjects.Text;
  btns: Phaser.GameObjects.Container[] = []; btnRing: Phaser.GameObjects.Arc[] = [];
  comboText!: Phaser.GameObjects.Text; scoreText!: Phaser.GameObjects.Text; learnText!: Phaser.GameObjects.Text;
  barG!: Phaser.GameObjects.Graphics;
  pops: { o: Phaser.GameObjects.Text; age: number }[] = [];
  lastBeat = -1;
  off: (() => void)[] = [];

  constructor() { super('lesson'); }

  init(data: LessonStart) {
    this.cfg = data;
    Object.assign(this, { notes: [], audioStart: null, scheduled: 0, ended: false, quitting: false, pts: 0, perfect: 0, good: 0, miss: 0, combo: 0, maxCombo: 0, targetHits: 0, learnedShown: false, pops: [], btns: [], btnRing: [], lastBeat: -1, off: [] });
  }

  preload() {
    const { breed, teacher, lanes } = this.cfg;
    for (const f of new Set([...lanes.map((l) => l.frame), 'pose_front', 'pose_tilt', 'cheer', 'ready', 'startled'])) if (!this.textures.exists(`${breed}:${f}`)) this.load.image(`${breed}:${f}`, `assets/dogs/${breed}/${f}.webp`);
    for (const f of ['pose_sit', 'cheer', 'pose_front']) if (!this.textures.exists(`${teacher.breed}:${f}`)) this.load.image(`${teacher.breed}:${f}`, `assets/dogs/${teacher.breed}/${f}.webp`);
  }

  create() {
    const c = this.cfg;
    this.song = makeSong({ lanes: c.lanes.length, goldLane: c.goldLane, level: c.level, seed: Math.floor(Math.random() * 1e9) });
    this.notes = this.song.notes.map((n, i) => ({ n, i, done: false }));
    this.approach = 1.75 - (c.level - 1) * 0.08;
    this.bg = this.add.graphics();
    this.board = this.add.text(0, 0, '🎵 음악 시간', { fontFamily: 'Jua', color: '#ffffff' }).setOrigin(0.5);
    this.teacher = this.add.image(0, 0, `${c.teacher.breed}:pose_sit`).setOrigin(0.5, 1);
    this.dog = this.add.image(0, 0, `${c.breed}:ready`).setOrigin(0.5, 1);
    this.lanesG = this.add.graphics();
    this.barG = this.add.graphics();
    this.scoreText = this.add.text(0, 0, '0점', { fontFamily: 'Jua', color: ink }).setOrigin(0, 0);
    this.comboText = this.add.text(0, 0, '', { fontFamily: 'Jua', color: '#ff6f91' }).setOrigin(0.5).setDepth(5);
    this.learnText = this.add.text(0, 0, '', { fontFamily: 'Jua', color: '#b8860b', align: 'center' }).setOrigin(0.5).setDepth(5);
    this.bubbleText = this.add.text(0, 0, '', { fontFamily: 'Jua', color: ink, align: 'center' }).setOrigin(0.5);
    this.bubble = this.add.container(0, 0, [this.add.graphics(), this.bubbleText]).setDepth(6).setAlpha(0);
    this.c.lanes.forEach((l, i) => {
      const ring = this.add.circle(0, 0, 10, 0xffffff).setStrokeStyle(4, LANE_COLORS[i]);
      const pic = this.add.image(0, 0, `${c.breed}:${l.frame}`);
      const name = this.add.text(0, 0, l.name, { fontFamily: 'Jua', color: ink }).setOrigin(0.5, 0);
      const star = i === c.goldLane ? this.add.text(0, 0, '✨', { fontFamily: 'Jua' }).setOrigin(0.5) : null;
      const box = this.add.container(0, 0, [ring, pic, name, ...(star ? [star] : [])]).setDepth(3);
      this.btns.push(box); this.btnRing.push(ring);
    });
    this.layout();

    this.input.addPointer(3);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (p.y < this.yTop - this.r) return;
      const lane = Math.floor((p.x - this.x0) / this.laneW);
      if (lane >= 0 && lane < this.cfg.lanes.length) this.hit(lane);
    });
    const keys: Record<string, number> = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3, Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 };
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => { if (!e.repeat && keys[e.code] != null && keys[e.code] < this.cfg.lanes.length) this.hit(keys[e.code]); });
    this.off.push(bus.on('lesson:quit', () => this.finish(true)));
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => { this.off.forEach((f) => f()); this.scale.off('resize', this.layout, this); });

    stopBgm();
    const a = beat.now();
    if (a != null) this.audioStart = a + 0.8; else this.perfStart = performance.now() + 800;
    this.say('하나, 둘, 셋, 넷!', 2.2);
    bus.emit('scene:ready');
  }

  get c() { return this.cfg; }

  /** 노래 시각(초) */
  now(): number {
    const a = beat.now();
    if (a != null && this.audioStart != null) return a - this.audioStart - beat.latency();
    if (this.audioStart != null) return -1; // 소리가 잠깐 멈춤 (화면 꺼짐 등)
    return (performance.now() - this.perfStart) / 1000;
  }

  layout() {
    const W = this.scale.width; const H = this.scale.height;
    this.W = W; this.H = H;
    const m = Math.min(W, H); this.u = m / 400;
    const n = this.cfg.lanes.length;
    const hwW = Math.min(W * 0.94, H * 0.62);
    this.laneW = hwW / n; this.x0 = (W - hwW) / 2;
    this.yHit = H * 0.83; this.yTop = H > W ? H * 0.4 : H * 0.34;
    // 8분음표 두 개가 겹치지 않게 음표 크기를 맞춰요
    const pxPerSec = (this.yHit - this.yTop) / this.approach;
    this.r = Math.min(this.laneW * 0.4, H * 0.06);
    this.nr = Math.min(this.r * 0.82, (pxPerSec * (60 / (92 + (this.cfg.level - 1) * 7)) * 0.5) / 2.1);
    // 교실
    const g = this.bg.clear();
    g.fillStyle(0xfff1d6).fillRect(0, 0, W, H);
    g.fillStyle(0xf6dcae).fillRect(0, H * 0.33, W, H * 0.67);
    for (let i = 0; i < 9; i++) g.fillStyle(i % 2 ? 0xf0d09c : 0xf6dcae).fillRect(0, H * 0.33 + (i * H * 0.67) / 9, W, H * 0.67 / 9);
    g.fillStyle(0xd9b27c).fillRect(0, H * 0.33 - 6 * this.u, W, 6 * this.u);
    const bw = Math.min(W * 0.6, 330 * this.u); const bh = H * 0.13;
    g.fillStyle(0x8a5a34).fillRoundedRect(W / 2 - bw / 2 - 6 * this.u, H * 0.04 - 6 * this.u, bw + 12 * this.u, bh + 12 * this.u, 8 * this.u);
    g.fillStyle(0x2f6b4f).fillRoundedRect(W / 2 - bw / 2, H * 0.04, bw, bh, 6 * this.u);
    for (const [x, y, s] of [[0.12, 0.08, 1], [0.88, 0.12, 0.8], [0.1, 0.22, 0.7], [0.9, 0.26, 1]] as const) {
      g.fillStyle(0xffb3c7, 0.8).fillCircle(W * x, H * y, 7 * this.u * s);
      g.fillRect(W * x + 5 * this.u * s, H * y - 22 * this.u * s, 3 * this.u * s, 22 * this.u * s);
    }
    this.board.setPosition(W / 2, H * 0.04 + bh / 2).setFontSize(Math.round(m * 0.075));
    // 선생님 · 강아지
    const floorY = H > W ? H * 0.37 : H * 0.31;
    this.teachH = H * (H > W ? 0.15 : 0.13); this.dogH = H * (H > W ? 0.17 : 0.15);
    this.teacher.setPosition(H > W ? W * 0.16 : W / 2 - H * 0.55, floorY);
    this.dogX = H > W ? W * 0.6 : W / 2 + H * 0.5; this.dogY = floorY;
    this.dog.setPosition(this.dogX, this.dogY);
    this.fitDog(); this.fitTeacher();
    this.scoreText.setPosition(10 * this.u, 22 * this.u).setFontSize(Math.round(m * 0.055));
    this.comboText.setPosition(W / 2, H * 0.55).setFontSize(Math.round(m * 0.09)).setStroke('#ffffff', m * 0.018);
    this.learnText.setPosition(W / 2, this.yTop - 4 * this.u).setFontSize(Math.round(m * 0.045)).setStroke('#ffffff', m * 0.012);
    this.bubbleText.setFontSize(Math.round(m * 0.05));
    // 칸
    const lg = this.lanesG.clear();
    this.cfg.lanes.forEach((_, i) => {
      const x = this.x0 + i * this.laneW;
      lg.fillStyle(LANE_COLORS[i], i === this.cfg.goldLane ? 0.2 : 0.1).fillRoundedRect(x + this.laneW * 0.08, this.yTop - this.r, this.laneW * 0.84, this.yHit - this.yTop + this.r * 2, this.r * 0.6);
    });
    lg.lineStyle(3 * this.u, 0xffffff, 0.9).lineBetween(this.x0, this.yHit, this.x0 + this.laneW * this.cfg.lanes.length, this.yHit);
    this.btns.forEach((b, i) => {
      b.setPosition(this.laneX(i), this.yHit);
      const [ring, pic, name, star] = b.list as [Phaser.GameObjects.Arc, Phaser.GameObjects.Image, Phaser.GameObjects.Text, Phaser.GameObjects.Text?];
      ring.setRadius(this.r).setStrokeStyle(Math.max(3, this.r * 0.1), LANE_COLORS[i]);
      const src = pic.texture.getSourceImage() as HTMLImageElement;
      pic.setScale((this.r * 1.55) / Math.max(src.width, src.height));
      name.setPosition(0, this.r * 1.1).setFontSize(Math.round(Math.min(m * 0.045, this.laneW * 0.22)));
      star?.setPosition(this.r * 0.8, -this.r * 0.8).setFontSize(Math.round(this.r * 0.6));
    });
    for (const L of this.notes) if (L.o) { L.o.destroy(); L.o = undefined; }
  }

  laneX(i: number) { return this.x0 + (i + 0.5) * this.laneW; }
  fitDog() { const s = this.dog.texture.getSourceImage() as HTMLImageElement; this.dog.setScale(this.dogH / s.height); }
  fitTeacher() { const s = this.teacher.texture.getSourceImage() as HTMLImageElement; this.teacher.setScale(this.teachH / s.height); }

  say(text: string, secs = 1.4) {
    this.bubbleText.setText(text);
    const g = this.bubble.list[0] as Phaser.GameObjects.Graphics;
    const w = this.bubbleText.width + 24 * this.u; const hh = this.bubbleText.height + 14 * this.u;
    g.clear().fillStyle(0xffffff).fillRoundedRect(-w / 2, -hh / 2, w, hh, hh / 2).lineStyle(3 * this.u, 0x7a5a50).strokeRoundedRect(-w / 2, -hh / 2, w, hh, hh / 2);
    g.fillStyle(0xffffff).fillTriangle(-w * 0.3, hh / 2 - 2, -w * 0.3 + 14 * this.u, hh / 2 - 2, -w * 0.38, hh / 2 + 12 * this.u);
    this.bubble.setPosition(Math.max(w / 2 + 6, this.teacher.x + w * 0.3), this.teacher.y - this.teachH - hh / 2 - 6 * this.u).setAlpha(1);
    this.bubbleT = secs;
  }

  pop(text: string, x: number, y: number, color: string, size = 0.06) {
    const m = Math.min(this.W, this.H);
    const o = this.add.text(x, y, text, { fontFamily: 'Jua', color }).setOrigin(0.5).setFontSize(Math.round(m * size)).setStroke('#ffffff', m * 0.014).setDepth(7);
    this.pops.push({ o, age: 0 });
  }

  pose(frame: string, secs = 0.32) {
    const key = `${this.cfg.breed}:${frame}`;
    if (!this.textures.exists(key)) return;
    this.dog.setTexture(key); this.fitDog(); this.dogPoseT = secs;
    this.tweens.add({ targets: this.dog, y: this.dogY - this.dogH * (frame === 'j_peak' ? 0.35 : 0.08), duration: 90, yoyo: true, ease: 'Quad.easeOut' });
    if (frame === 't_back') this.dog.setFlipX(!this.dog.flipX);
  }

  teacherCheer(text: string) {
    this.teacher.setTexture(`${this.cfg.teacher.breed}:cheer`); this.fitTeacher(); this.teachPoseT = 0.9;
    this.say(text, 1.2);
  }

  // ---------- 판정 ----------
  hit(lane: number) {
    if (this.ended) return;
    const t = this.now();
    const ring = this.btnRing[lane];
    this.tweens.add({ targets: this.btns[lane], scale: { from: 0.88, to: 1 }, duration: 120 });
    ring.setFillStyle(0xfff6c2); this.time.delayedCall(90, () => ring.setFillStyle(0xffffff));
    // 기다려 중에 누르면 실패
    const w = this.notes.find((L) => !L.done && L.n.kind === 'wait' && Math.abs(L.n.t - t) <= WAIT_WIN);
    if (w) {
      w.done = true; this.judge('wait-miss', w);
      return;
    }
    let best: Live | null = null;
    for (const L of this.notes) {
      if (L.done || L.n.lane !== lane || L.n.kind === 'wait') continue;
      const d = Math.abs(L.n.t - t);
      if (d <= GOOD && (!best || d < Math.abs(best.n.t - t))) best = L;
      if (L.n.t - t > GOOD) break;
    }
    if (!best) return;
    best.done = true;
    this.judge(Math.abs(best.n.t - t) <= PERFECT ? 'perfect' : 'good', best);
  }

  judge(kind: 'perfect' | 'good' | 'miss' | 'wait-ok' | 'wait-miss', L: Live) {
    L.o?.destroy(); L.o = undefined;
    const lane = L.n.lane;
    const x = lane >= 0 ? this.laneX(lane) : this.W / 2;
    const y = this.yHit - this.r * 1.5;
    const ok = kind === 'perfect' || kind === 'good' || kind === 'wait-ok';
    if (kind === 'perfect' || kind === 'wait-ok') { this.perfect += 1; this.pts += 1; } else if (kind === 'good') { this.good += 1; this.pts += 0.6; } else this.miss += 1;
    if (ok) {
      this.combo += 1; this.maxCombo = Math.max(this.maxCombo, this.combo);
      if (lane >= 0) {
        this.pose(this.cfg.lanes[lane].frame);
        const a = beat.now(); if (a != null) beat.play('bell', a + 0.005, L.n.midi + 12, 0.25, 0.8);
        if (L.n.kind === 'gold') this.goldHit();
      }
      if (kind === 'wait-ok') { this.pop('꾹 참았어요!', x, y, '#3fb58a'); this.pose('pose_sit', 0.6); } else this.pop(kind === 'perfect' ? 'PERFECT' : 'GOOD', x, y, kind === 'perfect' ? '#ff8a00' : '#3f8bd9');
      if (this.combo % 10 === 0) { this.teacherCheer(['잘한다!', '최고예요!', '멋져요!', '박자 천재!'][(this.combo / 10 - 1) % 4]); sfx.bark(1.2); device.haptic('good'); }
    } else {
      this.combo = 0;
      if (kind === 'wait-miss') { this.pop('앗! 기다려야죠', x, y, '#e84a5f'); this.pose('startled', 0.6); sfx.error(); device.haptic('tap'); this.say('기다려~ 였어요!', 1.2); } else { this.pop('MISS', x, y, '#9a8a86', 0.05); this.pose('pose_tilt', 0.4); }
    }
    this.comboText.setText(this.combo >= 3 ? `${this.combo} 콤보!` : '');
    if (this.combo >= 3) this.tweens.add({ targets: this.comboText, scale: { from: 1.25, to: 1 }, duration: 140 });
    this.scoreText.setText(`${this.score()}점`);
  }

  goldHit() {
    const T = this.cfg.target;
    this.targetHits += 1;
    sfx.sparkle();
    if (!T) return;
    const cap = 3;
    const now = Math.min(T.need, T.progress + Math.min(cap, this.targetHits));
    if (now >= T.need && !this.learnedShown) { this.learnedShown = true; this.learnText.setText(`🎉 "${T.name}" 다 배웠어요!`); this.teacherCheer(`${T.name} 배웠어요!`); device.haptic('big'); }
    else if (!this.learnedShown) this.learnText.setText(`✨ ${T.name} 배우는 중 ${now}/${T.need}`);
    this.tweens.add({ targets: this.learnText, scale: { from: 1.2, to: 1 }, duration: 160 });
  }

  score() { const total = this.song.notes.length; return Math.round((100 * this.pts) / Math.max(1, total)); }

  // ---------- 매 프레임 ----------
  update(_t: number, dms: number) {
    const dt = Math.min(0.05, dms / 1000);
    const t = this.now();
    // 소리 예약 (0.25초 앞까지)
    if (this.audioStart != null) {
      const ev = this.song.events;
      while (this.scheduled < ev.length && ev[this.scheduled].t <= t + 0.3) {
        const e = ev[this.scheduled++];
        if (e.t >= t - 0.05) beat.play(e.inst, this.audioStart + e.t, e.midi, e.dur, e.vol);
      }
    }
    // 박자마다 강아지 들썩
    const b = Math.floor(t / this.song.spb);
    if (b !== this.lastBeat && t >= 0) {
      this.lastBeat = b;
      if (b < 4 && !this.ended) this.pop(['하나', '둘', '셋', '넷!'][b], this.W / 2, this.H * 0.55, ink, 0.08);
      if (this.dogPoseT <= 0) this.tweens.add({ targets: this.dog, scaleY: { from: this.dog.scaleX * 0.94, to: this.dog.scaleX }, duration: 160 });
      this.tweens.add({ targets: this.btnRing, alpha: { from: 0.75, to: 1 }, duration: 160 });
    }
    if (this.dogPoseT > 0 && (this.dogPoseT -= dt) <= 0) { this.dog.setTexture(`${this.cfg.breed}:ready`).setFlipX(false); this.fitDog(); }
    if (this.teachPoseT > 0 && (this.teachPoseT -= dt) <= 0) { this.teacher.setTexture(`${this.cfg.teacher.breed}:pose_sit`); this.fitTeacher(); }
    if (this.bubbleT > 0 && (this.bubbleT -= dt) <= 0) this.tweens.add({ targets: this.bubble, alpha: 0, duration: 200 });
    // 음표
    for (const L of this.notes) {
      if (L.done) continue;
      const dtN = L.n.t - t;
      if (dtN > this.approach) break;
      if (L.n.kind === 'wait') {
        if (dtN < -WAIT_WIN) { L.done = true; this.judge('wait-ok', L); continue; }
        if (!L.o) { L.o = this.makeWait(); if (dtN > 0.6) this.say('기다려!', 1.2); }
      } else {
        if (dtN < -GOOD) { L.done = true; this.judge('miss', L); continue; }
        if (!L.o) L.o = this.makeNote(L.n);
      }
      const y = this.yHit - (dtN / this.approach) * (this.yHit - this.yTop);
      L.o.setY(y).setAlpha(Math.min(1, (this.approach - dtN) * 4));
    }
    // 판정 글자
    for (const p of this.pops) { p.age += dt; p.o.setY(p.o.y - dt * 60 * this.u).setAlpha(1 - p.age / 0.7); }
    this.pops = this.pops.filter((p) => (p.age < 0.7 ? true : (p.o.destroy(), false)));
    // 진행 막대
    const prog = Math.max(0, Math.min(1, t / this.song.end));
    this.barG.clear().fillStyle(0xffffff, 0.7).fillRoundedRect(10 * this.u, 10 * this.u, this.W * 0.5, 8 * this.u, 4 * this.u)
      .fillStyle(0xff8a5c).fillRoundedRect(10 * this.u, 10 * this.u, Math.max(8 * this.u, this.W * 0.5 * prog), 8 * this.u, 4 * this.u);
    if (!this.ended && t > this.song.end) this.finish(false);
  }

  makeNote(n: Note) {
    const r = this.nr;
    const gold = n.kind === 'gold';
    const disc = this.add.circle(0, 0, r, gold ? 0xffd23f : LANE_COLORS[n.lane]).setStrokeStyle(Math.max(3, r * 0.14), gold ? 0xfff6c2 : 0xffffff);
    const pic = this.add.image(0, 0, `${this.cfg.breed}:${this.cfg.lanes[n.lane].frame}`);
    const src = pic.texture.getSourceImage() as HTMLImageElement;
    pic.setScale((r * 1.4) / Math.max(src.width, src.height));
    const kids: Phaser.GameObjects.GameObject[] = [disc, pic];
    if (gold) {
      const s = this.add.text(r * 0.75, -r * 0.75, '✨', { fontFamily: 'Jua' }).setOrigin(0.5).setFontSize(Math.round(r * 0.7));
      kids.push(s);
      this.tweens.add({ targets: disc, scale: { from: 1, to: 1.1 }, duration: 260, yoyo: true, repeat: -1 });
    }
    return this.add.container(this.laneX(n.lane), this.yTop, kids).setDepth(2);
  }

  makeWait() {
    const w = this.laneW * this.cfg.lanes.length; const hh = this.r * 0.9;
    const g = this.add.graphics().fillStyle(0xe84a5f, 0.9).fillRoundedRect(-w / 2, -hh / 2, w, hh, hh / 2).lineStyle(3 * this.u, 0xffffff).strokeRoundedRect(-w / 2, -hh / 2, w, hh, hh / 2);
    const t = this.add.text(0, 0, '✋ 기다려!', { fontFamily: 'Jua', color: '#ffffff' }).setOrigin(0.5).setFontSize(Math.round(hh * 0.62));
    return this.add.container(this.W / 2, this.yTop, [g, t]).setDepth(2);
  }

  finish(quit: boolean) {
    if (this.ended) return;
    this.ended = true;
    // 남은 음표는 놓친 걸로
    for (const L of this.notes) if (!L.done && quit) { L.done = true; this.miss += 1; }
    const res: LessonResult = { score: this.score(), targetHits: this.targetHits, quit, perfect: this.perfect, good: this.good, miss: this.miss, maxCombo: this.maxCombo };
    if (!quit) { this.say('수업 끝! 🔔', 2); sfx.cheer(); this.pose('cheer', 2); }
    this.time.delayedCall(quit ? 100 : 1500, () => bus.emit('lesson:end', res));
  }
}
