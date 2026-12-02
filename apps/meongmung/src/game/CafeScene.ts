// ☕ 내 애견 카페 (가게 거리 타이쿤): 업그레이드한 만큼 테이블·꾸미기가 늘어나고, 주민 손님이 앉아 있어요.
// 지금은 임시 그림(도형). 버튼과 바리스타 놀이는 HTML(ui/cafe.ts)이 맡아요.
import Phaser from 'phaser';
import { bus } from '../bus';
import { artBreed } from '../state';

const GUESTS = ['🐱', '🐰', '🐹', '🦆', '🐧', '🐼', '🦊', '🦉'];
export interface CafeView { open: boolean; up: { tables: number; kitchen: number; decor: number }; guests: number }

export class CafeScene extends Phaser.Scene {
  dpr = 1;
  layer!: Phaser.GameObjects.Container;
  view: CafeView | null = null;
  off: (() => void)[] = [];

  constructor() { super('cafe'); }

  preload() { this.load.image('cafe_dog', `assets/dogs/${artBreed()}/pose_front.webp`); }

  create() {
    this.dpr = this.game.registry.get('dpr') ?? 1;
    this.cameras.main.setZoom(this.dpr).setOrigin(0, 0).setBackgroundColor('#fff4e6');
    this.layer = this.add.container(0, 0);
    this.off.push(bus.on('cafe:view', (v) => { this.view = v as CafeView; this.draw(); }));
    this.off.push(bus.on('cafe:serve', (d) => this.serveFx(d as { ok: boolean })));
    this.events.once('shutdown', () => this.off.forEach((f) => f()));
    this.draw();
    bus.emit('cafe:enter');
    bus.emit('scene:ready');
  }

  get W() { return this.scale.width / this.dpr; }
  get H() { return this.scale.height / this.dpr; }

  draw() {
    this.layer.removeAll(true);
    const W = this.W; const H = this.H;
    const v = this.view ?? { open: false, up: { tables: 1, kitchen: 1, decor: 1 }, guests: 0 };
    const g = this.add.graphics();
    const wallH = H * 0.34;
    g.fillStyle(0xffe9d2).fillRect(0, 0, W, wallH);
    for (let x = 0; x < W; x += 28) g.fillStyle(0xffdcbc).fillRect(x, 0, 14, wallH);
    g.fillStyle(0xc98a5a).fillRect(0, wallH - 10, W, 10);
    g.fillStyle(0xe8c49a).fillRect(0, wallH, W, H - wallH);
    for (let y = wallH; y < H; y += 34) g.lineStyle(2, 0xd4ab7c).lineBetween(0, y, W, y);
    // 간판 · 메뉴판
    g.fillStyle(0x6b4a3a).fillRoundedRect(W / 2 - 110, 70, 220, 56, 14);
    this.layer.add(g);
    this.layer.add(this.add.text(W / 2, 98, `☕ 멍뭉 카페${v.open ? '' : ' (준비 중)'}`, { fontFamily: 'Jua', fontSize: '24px', color: '#fff4e6' }).setOrigin(0.5));
    // 꾸미기 단계만큼 화분·전구
    for (let i = 0; i < v.up.decor; i++) {
      const x = 24 + i * ((W - 48) / Math.max(1, v.up.decor - 1 || 1));
      this.layer.add(this.add.text(x, wallH - 26, i % 2 ? '💡' : '🪴', { fontSize: '28px' }).setOrigin(0.5));
    }
    // 테이블 (업그레이드한 만큼), 손님이 앉아 있어요
    const n = v.up.tables;
    const top = wallH + 40; const bottom = H * 0.62;
    const cols = Math.min(3, n);
    const rows = Math.ceil(n / cols);
    let guestLeft = Math.min(n * 2, Math.max(v.open ? 1 : 0, Math.ceil(v.guests / 3)));
    for (let i = 0; i < n; i++) {
      const cx = W * ((i % cols) + 1) / (cols + 1);
      const cy = top + (rows === 1 ? (bottom - top) / 2 : ((bottom - top) * Math.floor(i / cols)) / (rows - 1));
      const t = this.add.graphics();
      t.fillStyle(0x000000, 0.12).fillEllipse(cx, cy + 22, 90, 18);
      t.fillStyle(0xfffaf0).fillCircle(cx, cy, 32);
      t.lineStyle(4, 0x6b4a3a).strokeCircle(cx, cy, 32);
      t.fillStyle(0xd28a5a).fillCircle(cx - 48, cy + 6, 13).fillCircle(cx + 48, cy + 6, 13);
      this.layer.add(t);
      for (const side of [-1, 1]) {
        if (guestLeft <= 0) break;
        guestLeft -= 1;
        const e = this.add.text(cx + side * 48, cy - 10, GUESTS[(i * 2 + (side > 0 ? 1 : 0)) % GUESTS.length], { fontSize: '30px' }).setOrigin(0.5);
        this.tweens.add({ targets: e, y: e.y - 5, duration: 700 + i * 90, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.layer.add(e);
      }
    }
    // 카운터와 점장 강아지
    const cy = H * 0.7;
    const c = this.add.graphics();
    c.fillStyle(0x8a5a3a).fillRoundedRect(W * 0.1, cy, W * 0.8, 46, 12);
    c.fillStyle(0xa8714a).fillRoundedRect(W * 0.1, cy, W * 0.8, 14, 8);
    this.layer.add(c);
    const dog = this.add.image(W * 0.5, cy + 6, 'cafe_dog').setOrigin(0.5, 1);
    dog.setScale(Math.min(110, H * 0.15) / dog.height);
    this.layer.add(dog);
    this.layer.add(this.add.text(W * 0.5 + 60, cy - 70, '🧑‍🍳', { fontSize: '24px' }).setOrigin(0.5));
  }

  serveFx({ ok }: { ok: boolean }) {
    const t = this.add.text(this.W / 2, this.H * 0.55, ok ? '🦴 +1' : '😢', { fontFamily: 'Jua', fontSize: '26px', color: ok ? '#c78a3a' : '#d64560' }).setOrigin(0.5).setDepth(1e5);
    this.tweens.add({ targets: t, y: t.y - 40, alpha: 0, duration: 700, onComplete: () => t.destroy() });
  }
}
