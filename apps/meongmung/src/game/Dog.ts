// 🐶 강아지 (A안 그림): 부품 리그 + Codex로 만든 자세 프레임으로 움직여요
// - 쉬기: 몸(머리·꼬리 뺀 그림)이 숨 쉬고, 머리가 한 박자 늦게 따라오고, 꼬리가 흔들리고, 가끔 눈을 깜빡여요
// - 걷기: 옆 6프레임 / 다가오기·멀어지기 6프레임 (방 안에서 앞뒤로 움직일 때)
// - 밥·쓰담·빗질·폴짝·잠: 견종마다 같은 이름의 프레임 그림
// 견종 그림은 public/assets/dogs/<견종>/ 에 있고, 모든 견종이 같은 파일 이름을 써요 (tools/art/breed_build.py)
import Phaser from 'phaser';
import { INK } from './room';
import { OUTFITS, hasOutfit, paintTorso, torsoLines } from './clothes';
import { COLLARS, hasCollar, paintCollar, pendantCanvas } from './collar';
import { WEAR_ART, artId, SLOT_ORDER, placeWear, wearLayers, placeOnHead, breedHatTex, breedHatUrl, BREED_HAT_BREEDS, type BreedHats, wearTex, wearUrl, hasWearArt, type WearData, type WearSlot, type Mat, WEAR_OPEN } from './wear';

export type DogMood = 'idle' | 'walk' | 'eat' | 'brush' | 'pet' | 'hop' | 'sleep' | 'trick';

/** 개인기 한 장면: 그림(f), 시간(ms), 높이(dy, 위로 +), 방향 뒤집기 */
export interface TrickStep { f: string; ms: number; dy?: number; flip?: boolean }
const seq = (frames: string[], ms: number, times = 1, dy = 0): TrickStep[] => Array.from({ length: times }, () => frames.map((f) => ({ f, ms, dy }))).flat();
/** 개인기 동작 (모든 견종 같은 그림 이름) */
export const TRICK_MOVES: Record<string, TrickStep[]> = {
  sit: [{ f: 'pose_sit', ms: 1800 }],
  paw: [{ f: 'pose_sit', ms: 400 }, { f: 'paw', ms: 1500 }],
  spin: seq(['walk_2', 't_front', 'walk_2', 't_back'], 120, 3).map((st, i) => ({ ...st, flip: i % 4 === 2 })),
  jump: [{ f: 'j_crouch', ms: 220 }, { f: 'j_up', ms: 140, dy: 40 }, { f: 'j_peak', ms: 260, dy: 90 }, { f: 'j_fall', ms: 140, dy: 40 }, { f: 'j_land', ms: 300 }],
  bow: [{ f: 'bow', ms: 1600 }],
  roll: [{ f: 'pose_lie', ms: 250 }, ...seq(['roll_1', 'roll_2', 'roll_3', 'roll_4'], 130, 2), { f: 'pose_lie', ms: 300 }],
  dance: seq(['dance_1', 'dance_2'], 230, 4).map((st, i) => ({ ...st, dy: i % 2 ? 10 : 0 })),
  bang: [{ f: 'startled', ms: 350 }, { f: 'dead', ms: 1800 }],
  sing: [{ f: 'pose_sit', ms: 300 }, { f: 'howl', ms: 1900 }],
  // ✨ 스페셜 개인기
  cloudroll: seq(['roll_1', 'roll_2', 'roll_3', 'roll_4'], 110, 4),
  bighug: [{ f: 'hind', ms: 400 }, { f: 'highfive', ms: 1500 }],
  sniff: [...seq(['sniff_1', 'sniff_2'], 260, 3), { f: 'proud', ms: 900 }],
  salute: [{ f: 'pose_sit', ms: 300 }, { f: 'paw', ms: 400 }, { f: 'proud', ms: 1300 }],
  propeller: [{ f: 'beg', ms: 400 }, { f: 'beg', ms: 300, dy: 30 }, { f: 'beg', ms: 500, dy: 60 }, { f: 'beg', ms: 300, dy: 30 }, { f: 'cheer', ms: 400 }],
  jellypaw: [{ f: 'side_lie', ms: 400 }, { f: 'pet_belly', ms: 1800 }],
};
const TRICK_FRAMES = [...new Set(Object.values(TRICK_MOVES).flat().map((st) => st.f))];
export interface Needs { fullness: number; cleanliness: number; affection: number }

const NEED_AT = 38;

type Part = { x: number; y: number; w: number; h: number };
type Frame = { w: number; h: number; bottom: number };
interface Rig {
  ground: number; bodyBox: [number, number];
  parts: Record<string, Part>; poses: Record<string, Part>; walk: Part[];
  pivots: { neck: [number, number]; tail: [number, number]; breath: [number, number] };
  [group: string]: unknown;
}

// 모든 견종 공통 그림 이름
const PARTS = ['body', 'tail', 'head_neutral', 'head_blink', 'head_happy', 'head_sleepy', 'head_surprised', 'head_sad', 'hf_neutral'];
const FRAMES = [
  'walk_1', 'walk_2', 'walk_3', 'walk_4', 'walk_5', 'walk_6',
  'wf_1', 'wf_2', 'wf_3', 'wf_4', 'wf_5', 'wf_6', 'wb_1', 'wb_2', 'wb_3', 'wb_4', 'wb_5', 'wb_6',
  'pet_1', 'pet_2', 'pet_belly', 'eat_1', 'eat_2', 'sleep_1', 'sleep_2', 'cheer', 'shake_1', 'shake_2', 'shake_3',
  't_front', 't_back', 'pose_sit', 'pose_lie',
];
const ALL_FRAMES = () => [...new Set([...FRAMES, ...TRICK_FRAMES])];
const FRAME_GROUPS = ['turn', 'walk_front', 'walk_back', 'petted', 'run', 'jump', 'act', 'k_care', 'k_rest', 'k_tricks1', 'k_tricks2', 'k_play', 'k_bath'];

/** 장면 preload()에서 불러요: 견종 그림과 리그 정보 */
export function preloadDog(scene: Phaser.Scene, breed: string) {
  const base = `assets/dogs/${breed}/`;
  scene.load.json(`${breed}:rig`, `${base}rig.json`);
  scene.load.json(`${breed}:wear`, `${base}wear.json`);
  for (const id of new Set(Object.keys(WEAR_ART).map(artId))) for (const v of ['f', 's'] as const) if (!scene.textures.exists(wearTex(id, v))) scene.load.image(wearTex(id, v), wearUrl(id, v));
  // 목걸이 펜던트는 정면 그림에서 잘라 써요
  for (const id of Object.keys(COLLARS)) if (COLLARS[id].pend && !scene.textures.exists(wearTex(id, 'f'))) scene.load.image(wearTex(id, 'f'), wearUrl(id, 'f'));
  for (const n of [...PARTS, ...ALL_FRAMES()]) scene.load.image(`${breed}:${n}`, `${base}${n}.webp`);
  // 견종별 모자 그림 (있는 견종만)
  if (BREED_HAT_BREEDS.includes(breed) && !scene.cache.json.exists(`${breed}:hats`)) {
    scene.load.once(`filecomplete-json-${breed}:hats`, (_k: string, _t: string, data: BreedHats) => {
      for (const key of Object.keys(data)) scene.load.image(`bhat:${breed}:${key}`, breedHatUrl(breed, key));
    });
    scene.load.json(`${breed}:hats`, `assets/wear/breed/${breed}/hats.json`);
  }
}

export class Dog extends Phaser.GameObjects.Container {
  /** 누르기 판정 (RoomScene에서 pointerdown을 걸어요) */
  img: Phaser.GameObjects.Rectangle;
  view: Phaser.GameObjects.Container;
  tail: Phaser.GameObjects.Image;
  torso!: Phaser.GameObjects.Image;
  head: Phaser.GameObjects.Image;
  frame: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Ellipse;
  bubble: Phaser.GameObjects.Container;
  bubbleIcon: Phaser.GameObjects.Text;
  bubbleImg: Phaser.GameObjects.Image | null;
  zzz: Phaser.GameObjects.Text;
  stink: Phaser.GameObjects.Graphics;
  mood: DogMood = 'idle';
  facing = 1;
  target: { x: number; y: number } | null = null;
  onArrive: (() => void) | null = null;
  moodUntil = 0;
  baseScale = 1;
  t = 0;
  needs: Needs = { fullness: 100, cleanliness: 100, affection: 100 };
  speed = 120;
  breed: string;
  rig: Rig;
  cx: number;
  gy: number;
  blinkAt = 2;
  blinkUntil = 0;
  walkKind: 'side' | 'front' | 'back' = 'side';
  hopT = -1;
  /** 입은 옷: 자리 → 아이템 id */
  equip: Record<string, string> = {};
  wear: WearData | null;
  accs: Record<WearSlot, Phaser.GameObjects.Image>;
  /** 아이템 통 그림 (강아지 뒤): 머리·목 뒤로 숨는 부분은 강아지 그림이 덮어요 */
  accsBack: Record<WearSlot, Phaser.GameObjects.Image>;
  /** 몸 옷 (쉬기 리그 몸 위 / 프레임 그림 위) */
  clothRig: Phaser.GameObjects.Image;
  clothFrame: Phaser.GameObjects.Image;
  /** 목걸이: 목에 칠한 띠 (리그 몸 위 / 프레임 그림 위) + 매단 펜던트 */
  collarRig: Phaser.GameObjects.Image;
  collarFrame: Phaser.GameObjects.Image;
  pend: Phaser.GameObjects.Image;
  curFrame = '';

  constructor(scene: Phaser.Scene, x: number, y: number, breed: string, height: number) {
    super(scene, x, y);
    this.breed = breed;
    this.rig = scene.cache.json.get(`${breed}:rig`) as Rig;
    const R = this.rig;
    this.cx = (R.bodyBox[0] + R.bodyBox[1]) / 2;
    this.gy = R.ground;
    const dogH = this.gy - R.parts.head_neutral.y; // 발끝에서 머리 꼭대기까지 (리그 좌표)
    this.baseScale = height / dogH;
    const k = (n: string) => `${breed}:${n}`;
    // 부품: 리그 좌표 → 강아지 발밑 가운데가 (0,0)
    const place = (img: Phaser.GameObjects.Image, p: Part, pivot?: [number, number]) => {
      if (pivot) {
        img.setOrigin((pivot[0] - p.x) / p.w, (pivot[1] - p.y) / p.h);
        img.setPosition(pivot[0] - this.cx, pivot[1] - this.gy);
      } else img.setOrigin(0, 0).setPosition(p.x - this.cx, p.y - this.gy);
      return img;
    };
    this.tail = place(scene.add.image(0, 0, k('tail')), R.parts.tail, R.pivots.tail);
    const bodyImg = place(scene.add.image(0, 0, k('body')), R.parts.body);
    // 숨쉬기는 바닥 기준으로 부풀어야 해서, 몸은 원점을 발밑으로 옮겨요
    bodyImg.setOrigin(0.5, 1).setPosition(R.parts.body.x + R.parts.body.w / 2 - this.cx, R.parts.body.y + R.parts.body.h - this.gy);
    this.torso = bodyImg;
    this.head = place(scene.add.image(0, 0, k('head_neutral')), R.parts.head_neutral, R.pivots.neck);
    this.frame = scene.add.image(0, 0, k('walk_1')).setOrigin(0.5, 1).setVisible(false);
    this.wear = (scene.cache.json.get(`${breed}:wear`) as WearData | undefined) ?? null;
    const acc = () => scene.add.image(0, 0, '__DEFAULT').setVisible(false);
    this.accs = { body: acc(), neck: acc(), face: acc(), head: acc() };
    this.accsBack = { body: acc(), neck: acc(), face: acc(), head: acc() };
    this.clothRig = acc(); this.clothFrame = acc();
    this.collarRig = acc(); this.collarFrame = acc(); this.pend = acc();
    // 순서: 아이템 뒤 조각·꼬리·몸·몸옷·(프레임·몸옷)·목·머리·안경·모자 — 쉬는 자세에선 목걸이가 머리 밑으로 가요
    const B = this.accsBack;
    this.view = scene.add.container(0, 0, [B.body, B.neck, B.face, B.head, this.tail, this.torso, this.clothRig, this.collarRig, this.frame, this.clothFrame, this.collarFrame, this.accs.neck, this.head, this.pend, this.accs.body, this.accs.face, this.accs.head]).setScale(this.baseScale);

    const bw = (R.bodyBox[1] - R.bodyBox[0]) * this.baseScale;
    this.shadow = scene.add.ellipse(0, 0, bw * 0.8, 22, 0x5a3a28, 0.18);
    this.stink = scene.add.graphics();
    // 생각 풍선 (배고파요 🥣 / 심심해요 💗)
    const r = 24;
    const bg = scene.add.graphics();
    bg.fillStyle(0xffffff).fillCircle(0, 0, r).lineStyle(3, INK).strokeCircle(0, 0, r);
    bg.fillStyle(0xffffff).fillCircle(-20, 26, 7).lineStyle(3, INK).strokeCircle(-20, 26, 7);
    bg.fillStyle(0xffffff).fillCircle(-30, 38, 4).lineStyle(2, INK).strokeCircle(-30, 38, 4);
    const res = scene.game.registry.get('dpr') ?? 1;
    this.bubbleIcon = scene.add.text(0, 1, '🥣', { fontSize: '26px', resolution: res }).setOrigin(0.5);
    this.bubbleImg = scene.textures.exists('food:kibble') ? scene.add.image(0, 0, 'food:kibble').setDisplaySize(34, 34).setVisible(false) : null;
    this.bubble = scene.add.container(0, 0, [bg, this.bubbleIcon, ...(this.bubbleImg ? [this.bubbleImg] : [])]).setVisible(false);
    this.zzz = scene.add.text(0, 0, 'z z z', { fontFamily: 'Jua', fontSize: '22px', color: '#5a6ab0', stroke: '#ffffff', strokeThickness: 5, resolution: res }).setOrigin(0, 1).setVisible(false);
    // 누르기 판정: 몸 전체를 덮는 보이지 않는 사각형
    this.img = scene.add.rectangle(0, -height / 2, bw * 0.95, height, 0xffffff, 0.001);
    this.add([this.shadow, this.stink, this.view, this.img, this.bubble, this.zzz]);
    scene.add.existing(this);
    this.img.setInteractive();
  }

  get headY() { return -(this.gy - this.rig.parts.head_neutral.y) * this.baseScale * 0.82; }

  walkTo(x: number, y: number, then?: () => void) {
    if (this.mood === 'sleep') this.mood = 'idle';
    this.target = { x, y };
    this.onArrive = then ?? null;
    this.mood = 'walk';
    const dx = x - this.x; const dy = y - this.y;
    this.walkKind = Math.abs(dy) > Math.abs(dx) * 0.9 ? (dy > 0 ? 'front' : 'back') : 'side';
    if (Math.abs(dx) > 4) this.facing = dx > 0 ? 1 : -1;
  }

  act(m: DogMood, ms: number) {
    this.mood = m;
    this.moodUntil = this.t + ms / 1000;
    this.target = null;
  }

  /** 개인기! 끝나면 쉬기로 돌아가요 */
  trick: TrickStep[] | null = null;
  trickT = 0;
  perform(id: string) {
    const moves = TRICK_MOVES[id];
    if (!moves) return 0;
    this.trick = moves; this.trickT = 0; this.target = null; this.hopT = -1;
    this.mood = 'trick';
    const total = moves.reduce((a, st) => a + st.ms, 0);
    this.moodUntil = this.t + total / 1000;
    return total;
  }

  /** 폴짝! 신나서 뛰어올라요 */
  hop(big = false) {
    this.hopT = 0;
    this.hopBig = big;
  }
  hopBig = false;

  setNeeds(n: Needs) { this.needs = n; }

  private info(n: string): Frame | null {
    for (const g of FRAME_GROUPS) {
      const grp = this.rig[g] as Record<string, Frame> | undefined;
      if (grp?.[n]) return grp[n];
    }
    return null;
  }

  /** 프레임 그림 하나로 보여 줘요 (발밑 가운데 기준) */
  showFrame(n: string) {
    this.curFrame = n;
    const k = `${this.breed}:${n}`;
    this.frame.setTexture(k);
    const f = this.info(n);
    if (n.startsWith('walk_')) {
      const p = this.rig.walk[Number(n.slice(5)) - 1];
      this.frame.setOrigin(0, 0).setPosition(p.x - this.cx, p.y - this.gy);
    } else if (n.startsWith('pose_')) {
      const p = this.rig.poses[n.slice(5)];
      this.frame.setOrigin(0, 0).setPosition(p.x - this.cx, p.y - this.gy);
    } else {
      const h = f?.h ?? this.frame.height;
      const bottom = f?.bottom ?? h - 1;
      this.frame.setOrigin(0.5, (bottom + 1) / h).setPosition(0, 0);
    }
    this.frame.setVisible(true);
    this.tail.setVisible(false); this.torso.setVisible(false); this.head.setVisible(false);
  }

  private showRig(face: string) {
    this.frame.setVisible(false);
    this.tail.setVisible(true); this.torso.setVisible(true); this.head.setVisible(true);
    this.head.setTexture(`${this.breed}:head_${face}`);
  }

  update(dt: number, sleepy: boolean) {
    this.t += dt;
    const t = this.t;
    if (this.mood === 'walk' && this.target) {
      const dx = this.target.x - this.x; const dy = this.target.y - this.y;
      const d = Math.hypot(dx, dy);
      if (d < 3) {
        this.mood = 'idle';
        const cb = this.onArrive; this.onArrive = null; this.target = null;
        cb?.();
      } else {
        const step = Math.min(d, this.speed * dt);
        this.x += (dx / d) * step; this.y += (dy / d) * step;
        if (Math.abs(dx) > 2 && this.walkKind === 'side') this.facing = dx > 0 ? 1 : -1;
      }
    } else if (this.mood !== 'idle' && this.mood !== 'walk' && this.mood !== 'sleep' && t > this.moodUntil) {
      this.mood = 'idle';
    }
    // 깜빡임 예약
    if (t > this.blinkAt) { this.blinkUntil = t + 0.13; this.blinkAt = t + 2.2 + Math.random() * 3.5; if (Math.random() < 0.25) this.blinkAt = t + 0.28; }

    const s = this.baseScale;
    this.view.setScale(s * this.facing, s);
    this.view.y = 0; this.view.rotation = 0;
    this.torso.setScale(1, 1); this.head.rotation = 0; this.head.y = this.rig.pivots.neck[1] - this.gy; this.tail.rotation = 0;
    const fr = (names: string[], ms: number) => names[Math.floor((t * 1000) / ms) % names.length];
    switch (this.mood) {
      case 'walk': {
        const n = Math.floor(t * 9.5) % 6 + 1;
        if (this.walkKind === 'front') this.showFrame(`wf_${n}`);
        else if (this.walkKind === 'back') this.showFrame(`wb_${n}`);
        else this.showFrame(`walk_${n}`);
        break;
      }
      case 'eat': this.showFrame(fr(['eat_1', 'eat_2'], 280)); break;
      case 'pet': this.showFrame(fr(['pet_1', 'pet_2'], 260)); break;
      case 'brush': this.showRig('happy'); this.tail.rotation = Math.sin(t * 20) * 0.4; break;
      case 'sleep': this.showFrame(fr(['sleep_1', 'sleep_2'], 1100)); break;
      case 'trick': {
        this.trickT += dt * 1000;
        let left = this.trickT;
        const steps = this.trick ?? [];
        const st = steps.find((x) => (left -= x.ms) < 0) ?? steps[steps.length - 1];
        if (st) {
          this.showFrame(st.f);
          this.view.y = -(st.dy ?? 0);
          if (st.flip) this.view.setScale(-s * this.facing, s);
        }
        break;
      }
      default: {
        // 쉬기: 숨쉬기(몸) → 머리가 한 박자 늦게, 꼬리 살랑, 가끔 깜빡
        const face = t < this.blinkUntil ? 'blink' : (sleepy ? 'sleepy' : 'neutral');
        this.showRig(face);
        this.torso.setScale(1, 1 + Math.sin(t * 2.4) * 0.012);
        this.head.y = this.rig.pivots.neck[1] - this.gy + Math.sin(t * 2.4 - 0.9) * 2.2;
        this.tail.rotation = Math.sin(t * 5) * 0.12;
      }
    }
    // 폴짝 (모든 모습 위에 얹어요)
    if (this.hopT >= 0) {
      this.hopT += dt;
      const k = this.hopT / 0.5;
      if (k >= 1) this.hopT = -1;
      else {
        this.view.y = -Math.sin(Math.PI * k) * (this.hopBig ? 60 : 34);
        if (this.mood === 'idle') this.showFrame('cheer');
      }
    }
    this.syncWear();
    this.shadow.setScale(1 + this.view.y / 120, 1);
    // 밤엔 침대에서 쿨쿨
    this.zzz.setVisible(this.mood === 'sleep');
    if (this.mood === 'sleep') {
      this.zzz.setPosition(this.facing * 30, this.headY + 30 - Math.sin(t * 1.4) * 4);
      this.zzz.setAlpha(0.6 + Math.sin(t * 2) * 0.4);
    }
    this.drawNeeds(t);
    this.setDepth(this.y);
  }

  setEquip(eq: Record<string, string> | null | undefined) { this.equip = { ...(eq ?? {}) }; this.syncWear(); }

  /** 옷 아이템을 지금 모습(쉬기 리그 또는 프레임 그림)의 머리 자리에 맞춰요 */
  syncWear() {
    for (const a of [...Object.values(this.accs), ...Object.values(this.accsBack)]) a.setVisible(false);
    this.clothRig.setVisible(false); this.clothFrame.setVisible(false);
    this.collarRig.setVisible(false); this.collarFrame.setVisible(false); this.pend.setVisible(false);
    if (!this.wear || !WEAR_OPEN) return;
    this.syncCloth();
    this.syncCollar();
    const ids = (Object.values(this.equip).filter(hasWearArt) as string[]).sort((a, b) => SLOT_ORDER.indexOf(WEAR_ART[a].slot) - SLOT_ORDER.indexOf(WEAR_ART[b].slot));
    if (!ids.length) return;
    let view: 's' | 'f' | 'b' = 's'; let m: Mat = [1, 0, 0, 0, 1, 0]; let ox: number; let oy: number;
    if (this.frame.visible) {
      const fr = this.wear.frames[this.curFrame];
      if (!fr) return; // 머리 자리를 모르는 동작: 잠깐 숨겨요
      view = fr[0]; m = fr.slice(1) as Mat;
      ox = this.frame.x - this.frame.originX * this.frame.width; oy = this.frame.y - this.frame.originY * this.frame.height;
    } else {
      // 쉬는 자세: 머리 그림이 목을 축으로 살짝 돌아요 → 그 돌림까지 넣은 변환
      const H = this.head; const cs = Math.cos(H.rotation); const sn = Math.sin(H.rotation); const sx = H.scaleX; const sy = H.scaleY;
      const px = H.originX * H.width; const py = H.originY * H.height;
      m = [cs * sx, -sn * sy, H.x - (cs * px * sx - sn * py * sy), sn * sx, cs * sy, H.y - (sn * px * sx + cs * py * sy)];
      ox = 0; oy = 0;
    }
    const tex = this.scene.textures;
    const hats = this.scene.cache.json.get(`${this.breed}:hats`) as BreedHats | undefined;
    for (const id of ids) {
      const slot = WEAR_ART[id].slot;
      // 견종별 모자 그림이 있으면 그걸 머리와 같은 변환으로 얹어요 (앞뒤 가림이 그림에 이미 들어 있어요)
      const hv = view === 's' ? 's' : 'f';
      const bh = hats?.[`${artId(id)}_${hv}`];
      if (bh && tex.exists(breedHatTex(this.breed, id, hv))) {
        const q = placeOnHead(m, bh[0], bh[1]);
        this.accs[slot].setTexture(breedHatTex(this.breed, id, hv)).setOrigin(0, 0).setPosition(ox + q.x, oy + q.y).setRotation(q.rot)
          .setScale(q.flip ? -q.scale : q.scale, q.scale).setVisible(true);
        continue;
      }
      const size = (v: 'f' | 's') => { const src = tex.get(wearTex(id, v)).getSourceImage() as { width: number; height: number }; return { w: src.width, h: src.height }; };
      const p = placeWear(this.wear, view, m, id, size);
      if (!p || !tex.exists(wearTex(id, p.v))) continue;
      // 뒤: 통 그림 / 앞: 머리 앞에 보이는 조각만
      const key = `wear:${this.breed}:${hv}${p.v}:${artId(id)}`;
      if (!tex.exists(`${key}:f`)) {
        const head = `${this.breed}:${hv === 's' ? 'head_neutral' : 'hf_neutral'}`;
        if (!tex.exists(head)) continue;
        const src = (k: string) => tex.get(k).getSourceImage() as HTMLImageElement;
        const L = wearLayers(this.wear, hv, id, src(wearTex(id, p.v)), src(head));
        tex.addCanvas(`${key}:b`, L.back); tex.addCanvas(`${key}:f`, L.front);
      }
      const k = p.w / tex.get(`${key}:f`).getSourceImage().width;
      for (const [img, layer] of [[this.accsBack[slot], 'b'], [this.accs[slot], 'f']] as const) {
        img.setTexture(`${key}:${layer}`).setOrigin(0.5).setPosition(ox + p.x, oy + p.y).setRotation(p.rot).setScale(p.flip ? -k : k, k).setVisible(true);
      }
    }
  }

  /** 몸 옷: 지금 그림의 몸통을 옷 색·무늬로 칠한 그림을 얹어요 (처음 한 번 만들고 캐시) */
  private syncCloth() {
    const id = Object.values(this.equip).find(hasOutfit);
    if (!this.wear || !id) return;
    const tex = this.scene.textures;
    const src = (k: string) => tex.get(k).getSourceImage() as HTMLImageElement;
    if (this.frame.visible) {
      const fr = this.wear.frames[this.curFrame];
      if (!fr) return;
      const key = `cloth:${this.breed}:${this.curFrame}:${id}`;
      if (!tex.exists(key)) {
        const img = src(`${this.breed}:${this.curFrame}`);
        const m = fr.slice(1) as Mat;
        const lines = torsoLines(this.wear, fr[0], m, img.height, img.height - 1);
        const headKey = `${this.breed}:${fr[0] === 's' ? 'head_neutral' : 'hf_neutral'}`;
        if (fr[0] !== 's' && !tex.exists(headKey)) return;
        tex.addCanvas(key, paintTorso({ img, head: { img: src(headKey), m }, neckY: lines.neckY, legY: lines.legY }, OUTFITS[id!]));
      }
      this.clothFrame.setTexture(key).setOrigin(this.frame.originX, this.frame.originY).setPosition(this.frame.x, this.frame.y).setScale(2).setVisible(true);
    } else {
      const key = `cloth:${this.breed}:rig:${id}`;
      if (!tex.exists(key)) {
        const b = this.rig.parts.body; const neck = this.rig.pivots.neck[1] - b.y;
        tex.addCanvas(key, paintTorso({ img: src(`${this.breed}:body`), head: null, neckY: neck - 6, legY: neck + (b.h - neck) * 0.62 }, OUTFITS[id!]));
      }
      this.clothRig.setTexture(key).setOrigin(this.torso.originX, this.torso.originY).setPosition(this.torso.x, this.torso.y)
        .setScale(2 * this.torso.scaleX, 2 * this.torso.scaleY).setVisible(true);
    }
  }

  /** 목걸이: 목에 띠를 칠하고(프레임마다 한 번 만들어 캐시) 펜던트를 매달아요 */
  private syncCollar() {
    const id = Object.values(this.equip).find(hasCollar);
    if (!this.wear || !id) return;
    const c = COLLARS[id];
    const tex = this.scene.textures;
    const src = (k: string) => tex.get(k).getSourceImage() as HTMLImageElement;
    const frameMode = this.frame.visible;
    const fr = frameMode ? this.wear.frames[this.curFrame] : null;
    if (frameMode && !fr) return;
    const view = fr ? fr[0] : 's';
    const headKey = `${this.breed}:${view === 's' ? 'head_neutral' : 'hf_neutral'}`;
    if (!tex.exists(headKey)) return;
    const key = `collar:${this.breed}:${frameMode ? this.curFrame : 'rig'}:${id}`;
    let pend = this.collarPend.get(key);
    if (!tex.exists(key)) {
      let r;
      if (fr) r = paintCollar({ img: src(`${this.breed}:${this.curFrame}`), head: src(headKey), m: fr.slice(1) as Mat }, this.wear, view, c);
      else {
        const b = this.rig.parts.body; const hp = this.rig.parts.head_neutral;
        r = paintCollar({ img: src(`${this.breed}:body`), head: src(headKey), m: [1, 0, hp.x - b.x, 0, 1, hp.y - b.y] }, this.wear, 's', c);
      }
      tex.addCanvas(key, r.canvas);
      pend = view === 'b' ? null : r.pend; // 뒷모습에선 펜던트가 안 보여요
      this.collarPend.set(key, pend);
    }
    // 띠 그림 자리·크기는 몸 옷과 같아요 (절반 크기로 만들어 2배)
    let toX: (x: number) => number; let toY: (y: number) => number; let k: number;
    if (fr) {
      this.collarFrame.setTexture(key).setOrigin(this.frame.originX, this.frame.originY).setPosition(this.frame.x, this.frame.y).setScale(2).setVisible(true);
      const ox = this.frame.x - this.frame.originX * this.frame.width; const oy = this.frame.y - this.frame.originY * this.frame.height;
      toX = (x) => ox + x; toY = (y) => oy + y; k = 1;
    } else {
      const t = this.torso; const b = this.rig.parts.body;
      this.collarRig.setTexture(key).setOrigin(t.originX, t.originY).setPosition(t.x, t.y).setScale(2 * t.scaleX, 2 * t.scaleY).setVisible(true);
      toX = (x) => t.x + (x - t.originX * b.w) * t.scaleX; toY = (y) => t.y + (y - t.originY * b.h) * t.scaleY; k = t.scaleX;
    }
    if (!pend || !c.pend) return;
    const pk = `pend:${artId(id)}`;
    if (!tex.exists(pk)) {
      if (!tex.exists(wearTex(id, 'f'))) return;
      tex.addCanvas(pk, pendantCanvas(src(wearTex(id, 'f')), c));
    }
    const pw = this.pend.setTexture(pk).width;
    const sc = (pend.w * k) / pw;
    this.pend.setOrigin(0.5, 0.08).setPosition(toX(pend.x), toY(pend.y)).setRotation(0).setScale(sc * pend.squash, sc).setVisible(true);
  }
  private collarPend = new Map<string, { x: number; y: number; w: number; squash: number } | null>();

  private drawNeeds(t: number) {
    const n = this.needs;
    this.stink.clear();
    if (n.cleanliness < NEED_AT && this.mood !== 'sleep') {
      // 꼬질꼬질: 냄새 물결 + 파리 한 마리
      const hy = this.headY + 20;
      this.stink.lineStyle(3, 0x8fae5a, 0.85);
      for (const dx of [-22, 0, 22]) {
        const w = Math.sin(t * 4 + dx) * 4;
        this.stink.beginPath();
        this.stink.moveTo(dx + w, hy);
        this.stink.lineTo(dx - w, hy - 10);
        this.stink.lineTo(dx + w, hy - 20);
        this.stink.strokePath();
      }
      const fx = Math.cos(t * 3.2) * 46; const fy = hy + 10 + Math.sin(t * 6.4) * 12;
      this.stink.fillStyle(0x3a2f36).fillCircle(fx, fy, 3.5);
      this.stink.fillStyle(0xdfeeff, 0.9).fillEllipse(fx - 2, fy - 4, 6, 4).fillEllipse(fx + 2, fy - 4, 6, 4);
    }
    const icon = n.fullness < NEED_AT ? '🥣' : n.affection < NEED_AT ? '💗' : null;
    const show = !!icon && this.mood !== 'sleep' && this.mood !== 'eat' && Math.floor((t + 1) / 4) % 2 === 0;
    this.bubble.setVisible(show);
    if (show) {
      const kib = icon === '🥣' && !!this.bubbleImg;
      this.bubbleImg?.setVisible(kib);
      this.bubbleIcon.setText(kib ? '' : icon!);
      this.bubble.setPosition(this.facing * 64, this.headY - 20 + Math.sin(t * 3) * 3);
    }
  }
}
