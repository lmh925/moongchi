// 🏘️ 멍뭉 마을 (공동 마을): 위에서 내려다보는 지도, 한 마을에 20명, 모두의 집이 집 터에 있어요.
// 지금은 임시 그림(도형)이에요. Codex 마을 그림이 나오면 바꿔 끼워요.
import Phaser from 'phaser';
import { sfx } from '@platform';
import { bus } from '../bus';
import { getSocket } from '../net/api';
import { ART_BREEDS, artFor, getMe } from '../state';
// @ts-ignore — 서버와 함께 쓰는 마을 배치
import { TOWN } from '@shared/data.js';

const T = TOWN as {
  worldW: number; worldH: number; speed: number; posHz: number; spawn: { x: number; y: number };
  square: { x: number; y: number; r: number }; plots: { x: number; y: number }[]; roads: { x: number; y: number; w: number; h: number }[];
  places: { id: string; name: string; emoji: string; x: number; y: number }[];
};

export interface TownDog { name: string; breed: string; stage?: number }
export interface Member { userId: number; nickname: string; dog: TownDog | null; x: number; y: number; dir: number; moving?: boolean; plot: number; door?: string; friend?: boolean; offline?: boolean; kind?: string }

interface Avatar { m: Member; box: Phaser.GameObjects.Container; img: Phaser.GameObjects.Image; tx: number; ty: number; bob: number }

const breedKey = (b?: string) => artFor(b);
const AVATAR_H = 64;
// 🐾 마을 주민 (카페 손님 동물들이 마을에 살아요). 빈 터를 채워요
const RESIDENTS = [
  { name: '고양이', emoji: '🐱', wall: 0xffe2c4, roof: 0x7aa7d9, line: '"생선 냄새 나는 날엔 꼭 놀러 와!"' },
  { name: '토끼', emoji: '🐰', wall: 0xfff0f5, roof: 0xf49ab8, line: '"당근 머핀 같이 먹을래?"' },
  { name: '햄스터', emoji: '🐹', wall: 0xfff3d6, roof: 0xe7a95b, line: '"쿠키 부스러기 모으는 중이야!"' },
  { name: '오리', emoji: '🦆', wall: 0xe7f6ff, roof: 0x6fbf73, line: '"꽥! 우유 배달 왔어요~"' },
  { name: '펭귄', emoji: '🐧', wall: 0xeef4ff, roof: 0x5b7bd6, line: '"딸기 케이크는 시원해야 제맛!"' },
  { name: '판다', emoji: '🐼', wall: 0xf3f3f3, roof: 0x6b6b6b, line: '"대나무 차 한 잔 할래?"' },
  { name: '여우', emoji: '🦊', wall: 0xfff1e0, roof: 0xe06b3c, line: '"푸딩 만드는 법 알려 줄까?"' },
  { name: '부엉이', emoji: '🦉', wall: 0xf1e6d8, roof: 0x8a6a4a, line: '"밤에 별 보러 오렴, 부엉부엉."' },
];
const HOUSE_COLORS = [0xf7b267, 0x9ad0ec, 0xf4a6c1, 0xb8e0a6, 0xd9b8f0, 0xffd97a, 0xa6d8d0, 0xf2c6a0];

export class TownScene extends Phaser.Scene {
  dpr = 1;
  me!: Avatar;
  others = new Map<number, Avatar>();
  houses = new Map<number, Phaser.GameObjects.Container>(); // plot → 집
  target: { x: number; y: number } | null = null;
  lastSend = 0;
  off: (() => void)[] = [];

  constructor() { super('town'); }

  preload() {
    for (const b of ART_BREEDS) this.load.image(`face_${b}`, `assets/dogs/${b}/pose_front.webp`);
  }

  create() {
    this.dpr = this.game.registry.get('dpr') ?? 1;
    const cam = this.cameras.main;
    cam.setZoom(this.dpr).setBackgroundColor('#bfe3a6').setBounds(0, 0, T.worldW, T.worldH);
    this.drawWorld();

    const me = getMe();
    const myDog: TownDog = me?.dog ? { name: me.dog.name, breed: me.dog.breed } : { name: '', breed: 'corgi' };
    this.me = this.makeAvatar({ userId: me?.user?.id ?? 0, nickname: me?.user?.nickname ?? '', dog: myDog, x: T.spawn.x, y: T.spawn.y, dir: 1, plot: -1 }, true);
    cam.startFollow(this.me.box, true, 0.12, 0.12);

    // 바닥 누르기 → 그리로 걸어가요
    this.input.on('pointerdown', (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (over.length) return; // 강아지·집을 누른 건 따로
      this.target = { x: Phaser.Math.Clamp(p.worldX, 20, T.worldW - 20), y: Phaser.Math.Clamp(p.worldY, 40, T.worldH - 20) };
      this.pawMark(this.target.x, this.target.y);
      sfx.tap();
    });

    this.join();
    this.events.once('shutdown', () => {
      getSocket()?.emit('town:leave');
      this.off.forEach((f) => f());
    });
    bus.emit('scene:ready');
  }

  // ---------- 서버 ----------
  async join() {
    const s = getSocket();
    if (!s) return;
    const on = (ev: string, fn: (...a: any[]) => void) => { s.on(ev, fn); this.off.push(() => s.off(ev, fn)); };
    on('town:enter', (m: Member) => this.upsert(m));
    on('town:exit', ({ userId }: { userId: number }) => this.removeMember(userId));
    on('town:snap', (list: [number, number, number, number, number][]) => {
      for (const [id, x, y, dir, moving] of list) {
        const a = this.others.get(id);
        if (a) { a.tx = x; a.ty = y; a.m.dir = dir; a.m.moving = !!moving; }
      }
    });
    on('town:emote', ({ userId }: { userId: number }) => { const a = userId === this.me.m.userId ? this.me : this.others.get(userId); if (a) this.hop(a); });
    on('town:bubble', ({ userId, kind, value }: { userId: number; kind: string; value: string }) => {
      const a = userId === this.me.m.userId ? this.me : this.others.get(userId);
      if (a) this.bubble(a, kind === 'sticker' ? '💬' : value);
    });
    on('town:dog', ({ userId, dog }: { userId: number; dog: TownDog }) => { const a = this.others.get(userId); if (a) { a.m.dog = dog; this.setFace(a); } });
    on('town:kicked', ({ reason }: { reason: string }) => bus.emit('toast', reason));
    const res = await s.emitWithAck('town:join', {});
    if (!res?.ok) { bus.emit('toast', res?.reason ?? '마을에 들어갈 수 없어요.'); return; }
    bus.emit('town:joined', { channel: res.channel });
    this.me.m.plot = res.me.plot;
    this.placeHouse(res.me, true);
    for (const m of res.members) this.upsert(m);
    for (const h of res.houses) this.placeHouse(h, false);
    // 내 집 앞에서 시작해요
    const p = T.plots[res.me.plot];
    if (p) { this.me.box.setPosition(p.x, p.y + 60); this.send(true); }
  }

  send(force = false) {
    const now = this.time.now;
    if (!force && now - this.lastSend < 1000 / T.posHz) return;
    this.lastSend = now;
    getSocket()?.emit('town:pos', { x: Math.round(this.me.box.x), y: Math.round(this.me.box.y), dir: this.me.m.dir, moving: !!this.target });
  }

  upsert(m: Member) {
    const a = this.others.get(m.userId);
    if (a) { Object.assign(a.m, m); a.tx = m.x; a.ty = m.y; this.setFace(a); }
    else this.others.set(m.userId, this.makeAvatar(m, false));
    this.placeHouse(m, false);
  }

  removeMember(userId: number) {
    const a = this.others.get(userId);
    if (!a) return;
    a.box.destroy();
    this.others.delete(userId);
    const h = [...this.houses.entries()].find(([, c]) => c.getData('owner') === userId);
    if (h) { h[1].destroy(); this.houses.delete(h[0]); this.emptyPlot(h[0]); }
  }

  // ---------- 그리기 (임시 그림) ----------
  drawWorld() {
    const g = this.add.graphics().setDepth(-1000);
    g.fillStyle(0xbfe3a6).fillRect(0, 0, T.worldW, T.worldH);
    // 잔디 무늬
    for (let i = 0; i < 260; i++) { const x = (i * 97) % T.worldW; const y = (i * 151) % T.worldH; g.fillStyle(i % 3 ? 0xaed693 : 0xcdeab8).fillEllipse(x, y, 14, 6); }
    // 길 (집 터와 겹치지 않게 shared TOWN.roads 그대로)
    g.fillStyle(0xf1dcb2);
    for (const r of T.roads) g.fillRoundedRect(r.x, r.y, r.w, r.h, 18);
    // 광장
    g.fillStyle(0xf6e7c8).fillCircle(T.square.x, T.square.y, T.square.r);
    g.lineStyle(6, 0xe3c896).strokeCircle(T.square.x, T.square.y, T.square.r);
    g.fillStyle(0x9fd6ff).fillCircle(T.square.x, T.square.y, 46);
    g.lineStyle(6, 0x7a5a50, 0.5).strokeCircle(T.square.x, T.square.y, 46);
    // 나무 몇 그루
    for (const [x, y] of [[40, 300], [920, 300], [40, 1300], [920, 1300], [330, 1000], [630, 1000], [400, 360], [560, 360], [400, 1260], [560, 1260]]) {
      g.fillStyle(0x8a5a34).fillRect(x - 5, y, 10, 22);
      g.fillStyle(0x6cbf5a).fillCircle(x, y - 6, 26);
      g.fillStyle(0x86d474).fillCircle(x - 8, y - 14, 12);
    }
    // 공용 장소 표지판 (지금은 표지판만)
    for (const p of T.places) {
      const box = this.add.container(p.x, p.y).setDepth(p.y);
      box.add(this.add.rectangle(0, 0, 112, 46, 0xfffaf0).setStrokeStyle(4, 0x7a5a50));
      box.add(this.add.text(0, 0, `${p.emoji} ${p.name}`, { fontFamily: 'Jua', fontSize: '20px', color: '#4a3330' }).setOrigin(0.5));
      box.setSize(112, 46).setInteractive({ useHandCursor: true }).on('pointerdown', () => { sfx.tap(); if (p.id === 'cafe') bus.emit('goto', 'cafe'); else if (p.id === 'forest') bus.emit('forest:open'); else if (p.id === 'defense') bus.emit('defense:open'); else if (p.id === 'school') bus.emit('school:open'); else bus.emit('toast', `${p.emoji} ${p.name}은(는) 곧 열려요!`); });
    }
    this.drawPaths(g);
    T.plots.forEach((_, i) => this.emptyPlot(i));
  }

  // 빈 터: 뒤쪽 터부터 주민 동물이 살아요 (사람이 들어오면 그 터를 비켜 줘요). 나머지는 빈 집 터
  emptyPlot(i: number) {
    const p = T.plots[i];
    const ri = T.plots.length - 1 - i;
    const r = RESIDENTS[ri];
    const c = this.add.container(p.x, p.y - 50).setDepth(p.y - 60);
    if (r) {
      const g = this.add.graphics();
      g.fillStyle(0x000000, 0.1).fillEllipse(0, 52, 120, 16);
      g.fillStyle(r.wall).fillRoundedRect(-48, -14, 96, 62, 10);
      g.lineStyle(4, 0x4a3330).strokeRoundedRect(-48, -14, 96, 62, 10);
      g.fillStyle(r.roof).fillRoundedRect(-58, -46, 116, 36, 18);
      g.lineStyle(4, 0x4a3330).strokeRoundedRect(-58, -46, 116, 36, 18);
      g.fillStyle(0x8a5429).fillRoundedRect(-12, 18, 24, 30, 10);
      c.add(g);
      c.add(this.add.text(0, -26, r.emoji, { fontSize: '26px' }).setOrigin(0.5));
      c.add(this.add.text(0, 62, `${r.emoji} ${r.name}네`, { fontFamily: 'Jua', fontSize: '15px', color: '#4a3330', backgroundColor: '#fffaf0', padding: { x: 6, y: 2 } }).setOrigin(0.5, 0));
      c.setSize(120, 140).setInteractive({ useHandCursor: true }).on('pointerdown', () => { sfx.tap(); bus.emit('toast', `${r.emoji} ${r.name}네 집이에요. ${r.line}`); });
    } else {
      c.add(this.add.rectangle(0, 0, 120, 90, 0xd8eec8).setStrokeStyle(3, 0xa8c99a));
      c.add(this.add.text(0, 0, '빈 집 터', { fontFamily: 'Jua', fontSize: '16px', color: '#7a9a6a' }).setOrigin(0.5));
    }
    c.setData('empty', true);
    this.houses.set(i, c);
  }

  // 집 문에서 가장 가까운 큰길까지 오솔길
  drawPaths(g: Phaser.GameObjects.Graphics) {
    g.lineStyle(26, 0xeedcb4, 1);
    for (const p of T.plots) {
      let best: { x: number; y: number; d: number } | null = null;
      for (const r of T.roads) {
        const x = Phaser.Math.Clamp(p.x, r.x + 6, r.x + r.w - 6); const y = Phaser.Math.Clamp(p.y, r.y + 6, r.y + r.h - 6);
        const d = Math.hypot(x - p.x, y - p.y);
        if (!best || d < best.d) best = { x, y, d };
      }
      if (!best) continue;
      g.lineBetween(p.x, p.y - 4, p.x, best.y); g.lineBetween(p.x, best.y, best.x, best.y);
      g.fillStyle(0xeedcb4).fillCircle(p.x, best.y, 13);
    }
  }

  placeHouse(m: Member, mine: boolean) {
    if (m.plot == null || m.plot < 0 || !T.plots[m.plot]) return;
    // 같은 친구 집이 다른 터에 있으면 (마을에 없을 때 보여 준 집) 비워요
    for (const [i, c] of [...this.houses.entries()]) {
      if (i !== m.plot && c.getData('owner') === m.userId) { c.destroy(); this.houses.delete(i); this.emptyPlot(i); }
    }
    this.houses.get(m.plot)?.destroy();
    const p = T.plots[m.plot];
    const color = HOUSE_COLORS[m.userId % HOUSE_COLORS.length];
    const c = this.add.container(p.x, p.y - 50).setDepth(p.y - 60);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.12).fillEllipse(0, 52, 130, 18);
    g.fillStyle(color).fillRoundedRect(-55, -20, 110, 70, 8);
    g.lineStyle(4, 0x4a3330).strokeRoundedRect(-55, -20, 110, 70, 8);
    g.fillStyle(0xc8645a).fillTriangle(-68, -18, 68, -18, 0, -66);
    g.lineStyle(4, 0x4a3330).strokeTriangle(-68, -18, 68, -18, 0, -66);
    g.fillStyle(0x8a5429).fillRoundedRect(-14, 14, 28, 36, 6); // 문
    g.fillStyle(0xe6f6ff).fillRect(-44, -6, 22, 18).fillRect(22, -6, 22, 18); // 창문
    c.add(g);
    const lock = m.door === 'locked' ? ' 🔒' : '';
    c.add(this.add.text(0, 66, `${mine ? '🏠 우리 집' : `${m.nickname}네`}${lock}${m.offline ? ' 💤' : ''}`, {
      fontFamily: 'Jua', fontSize: '16px', color: '#4a3330', backgroundColor: mine ? '#ffe39a' : '#fffaf0', padding: { x: 6, y: 2 },
    }).setOrigin(0.5, 0));
    if (m.offline) c.setAlpha(0.8);
    c.setData('owner', m.userId);
    c.setSize(140, 150).setInteractive({ useHandCursor: true }).on('pointerdown', () => {
      sfx.tap();
      bus.emit('town:house', { userId: m.userId, nickname: m.nickname, mine });
    });
    this.houses.set(m.plot, c);
  }

  makeAvatar(m: Member, mine: boolean): Avatar {
    const box = this.add.container(m.x, m.y).setDepth(m.y);
    box.add(this.add.ellipse(0, 2, 46, 12, 0x000000, 0.18));
    const img = this.add.image(0, 0, `face_${breedKey(m.dog?.breed)}`).setOrigin(0.5, 1);
    img.setScale(AVATAR_H / img.height);
    box.add(img);
    box.add(this.add.text(0, 6, mine ? `${m.dog?.name ?? ''} (나)` : `${m.dog?.name ?? ''}${m.friend ? ' 💞' : ''}`, {
      fontFamily: 'Jua', fontSize: '14px', color: '#4a3330', backgroundColor: mine ? '#ffe1ea' : '#ffffffcc', padding: { x: 5, y: 1 },
    }).setOrigin(0.5, 0));
    box.setSize(56, AVATAR_H + 24);
    if (!mine) {
      box.setInteractive(new Phaser.Geom.Rectangle(-28, -AVATAR_H, 56, AVATAR_H + 24), Phaser.Geom.Rectangle.Contains)
        .on('pointerdown', () => { sfx.tap(); bus.emit('town:dog', { ...m }); });
    }
    return { m, box, img, tx: m.x, ty: m.y, bob: Math.random() * 6 };
  }

  setFace(a: Avatar) {
    const key = `face_${breedKey(a.m.dog?.breed)}`;
    if (a.img.texture.key !== key) { a.img.setTexture(key); a.img.setScale(AVATAR_H / a.img.height); }
  }

  hop(a: Avatar) {
    this.tweens.add({ targets: a.img, y: -18, duration: 160, yoyo: true, ease: 'Quad.easeOut' });
  }

  bubble(a: Avatar, text: string) {
    const t = this.add.text(a.box.x, a.box.y - AVATAR_H - 12, text, { fontFamily: 'Jua', fontSize: '16px', color: '#4a3330', backgroundColor: '#ffffff', padding: { x: 8, y: 4 } })
      .setOrigin(0.5, 1).setDepth(1e5);
    this.tweens.add({ targets: t, y: t.y - 16, alpha: 0, delay: 1800, duration: 500, onComplete: () => t.destroy() });
  }

  pawMark(x: number, y: number) {
    const t = this.add.text(x, y, '🐾', { fontSize: '22px' }).setOrigin(0.5).setDepth(y - 1).setAlpha(0.8);
    this.tweens.add({ targets: t, alpha: 0, scale: 1.4, duration: 700, onComplete: () => t.destroy() });
  }

  update(_t: number, dtMs: number) {
    const dt = Math.min(0.05, dtMs / 1000);
    // 나: 목표까지 걸어가요
    if (this.target) {
      const dx = this.target.x - this.me.box.x; const dy = this.target.y - this.me.box.y;
      const d = Math.hypot(dx, dy);
      const step = T.speed * dt;
      if (d <= step) { this.me.box.setPosition(this.target.x, this.target.y); this.target = null; this.send(true); }
      else {
        this.me.box.x += (dx / d) * step; this.me.box.y += (dy / d) * step;
        if (Math.abs(dx) > 2) this.me.m.dir = dx < 0 ? -1 : 1;
        this.send();
      }
    }
    this.animate(this.me, !!this.target, dt);
    // 다른 친구들: 받은 위치로 부드럽게
    for (const a of this.others.values()) {
      const dx = a.tx - a.box.x; const dy = a.ty - a.box.y;
      const k = Math.min(1, dt * 8);
      a.box.x += dx * k; a.box.y += dy * k;
      this.animate(a, !!a.m.moving || Math.hypot(dx, dy) > 2, dt);
    }
  }

  animate(a: Avatar, moving: boolean, dt: number) {
    a.box.setDepth(a.box.y);
    a.img.setFlipX(a.m.dir < 0);
    if (moving) { a.bob += dt * 14; a.img.y = -Math.abs(Math.sin(a.bob)) * 6; }
    else if (a.img.y !== 0 && !this.tweens.isTweening(a.img)) a.img.y = 0;
  }
}
