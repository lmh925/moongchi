// Art Lab — 통합 게임 미리보기 무대. 세 스타일(A/B 벡터 리그, C 픽셀 시트)을 같은 방·같은 행동 로직으로 돌린다.
import { Rig, Animator } from './lib/rig.js';
import { STYLES } from './lib/styles.js';

export const BREEDS = { corgi: '웰시코기', shiba: '시바견', maltese: '말티즈', poodle: '토이푸들', chihuahua: '치와와' };
export const STYLE_NAMES = { A: 'A 간결한 손그림', B: 'B 프리미엄 손그림', C: 'C 코지 픽셀' };
const BG_LAYERS = { outside: 0, wall: 1, window: 2, floor: 3, shadow: 4 };
const el = (tag, css, parent) => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (parent) parent.append(e); return e; };
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export async function loadRig(breed) { const m = await import(`./rigs/${breed}.js`); return new Rig(m.default); }
export async function loadPixelDog(breed) {
  const meta = await (await fetch(new URL(`./pixel/dogs/${breed}.json`, import.meta.url))).json();
  const img = new Image(); img.src = new URL(`./pixel/dogs/${breed}.png`, import.meta.url).href; await img.decode();
  return { meta, img };
}

/** 리그의 애니메이션 목록에서 상태 그래프를 만든다 (앉기·눕기는 전환 클립을 거쳐서). */
export function graphFor(rig) {
  const A = rig.def.anims, has = (n) => !!A[n], states = {}, paths = {};
  for (const n in A) if (n !== 'blink' && n !== 'tail_wag' && n !== 'breathe') states[n] = { anim: n };
  const oneShot = (n, next) => { if (has(n)) Object.assign(states[n], { next, interruptible: false }); };
  oneShot('sit_down', 'sit_idle'); oneShot('stand_up', 'idle'); oneShot('lie_down', 'sleep_idle'); oneShot('wake_up', 'idle');
  for (const n of ['head_tilt', 'ear_twitch', 'sniff', 'yawn', 'stretch', 'shake_body', 'scratch', 'jump']) if (has(n) && !A[n].loop) states[n].next = 'idle';
  const route = (a, b, via) => { if (via.every(has)) paths[`${a}>${b}`] = via; };
  if (has('sit_idle')) { route('idle', 'sit_idle', ['sit_down', 'sit_idle']); for (const t of ['idle', 'walk', 'happy', 'eat', 'run']) route('sit_idle', t, ['stand_up', t]); }
  if (has('sleep_idle')) { route('idle', 'sleep_idle', ['lie_down', 'sleep_idle']); for (const t of ['idle', 'walk', 'happy', 'eat', 'run']) route('sleep_idle', t, ['wake_up', t]); if (has('sit_idle')) { route('sit_idle', 'sleep_idle', ['stand_up', 'lie_down', 'sleep_idle']); route('sleep_idle', 'sit_idle', ['wake_up', 'sit_down', 'sit_idle']); } }
  // 걷기·기쁨 등 다른 상태에서 바로 앉거나 누울 때도 반드시 전환 클립을 거친다 (다리 그림이 겹쳐 어긋나 보이던 버그)
  for (const from of Object.keys(states)) {
    if (['idle', 'sit_idle', 'sleep_idle', 'sit_down', 'stand_up', 'lie_down', 'wake_up'].includes(from)) continue;
    if (has('sit_idle')) route(from, 'sit_idle', ['sit_down', 'sit_idle']);
    if (has('sleep_idle')) route(from, 'sleep_idle', ['lie_down', 'sleep_idle']);
  }
  const overlays = {};
  if (has('blink')) overlays.blink = { anim: 'blink', every: [2.2, 5.5] };
  for (const s of ['sleep_idle', 'lie_down', 'wake_up', 'happy']) if (states[s]) states[s].noOverlay = ['blink'];
  return { initial: 'idle', fade: 0.16, states, paths, overlays };
}

// ── 강아지 보기(View): 벡터 리그 ─────────────────────────────────────────────────────────────
class RigDog {
  constructor(rig, style, stage) {
    this.rig = rig; this.style = style; this.scale = ({ maltese: 0.46, poodle: 0.46, chihuahua: 0.5 })[rig.def.name] || 0.4; this.kind = 'rig'; // 소형견은 화면에서 너무 작아지지 않게 조금 키운다
    const g = graphFor(rig);
    if (!rig.def.anims.sit_down) for (const n of ['sit_idle', 'sleep_idle', 'lie_idle']) if (g.states[n]) g.states[n].fade = 0;
    this.anim = new Animator(rig, g, { stage }); this.noTransitions = !rig.def.anims.sit_down;
    const [w, h] = rig.def.size; this.w = w * this.scale; this.h = h * this.scale; this.ground = rig.def.ground * this.scale;
    this.canvas = document.createElement('canvas'); this.dpr = Math.min(3, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.w * this.dpr); this.canvas.height = Math.round(this.h * this.dpr);
    this.canvas.style.cssText = `position:absolute;width:${this.w}px;height:${this.h}px;pointer-events:auto;cursor:pointer`;
    this.ctx = this.canvas.getContext('2d');
  }
  has(n) { return !!this.anim.g.states[n]; }
  request(n) { if (this.has(n)) this.anim.go(n); }
  get state() { return this.anim.state; }
  settled(n) { return this.anim.state === n && !this.anim.queue.length; }
  /** 화면 px/초: 걷기 한 주기 동안 stride만큼 나아가야 발이 미끄러지지 않는다. */
  speed(n = 'walk') { const a = this.rig.def.anims[n]; return a ? ((a.stride || 60) * this.scale) / a.dur : 40; }
  update(dt) { this.anim.update(dt); }
  draw(dir) {
    const c = this.ctx, k = this.scale * this.dpr; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (dir < 0) c.setTransform(-k, 0, 0, k, this.canvas.width, 0); else c.setTransform(k, 0, 0, k, 0, 0);
    this.rig.draw(c, this.anim.pose(), { style: STYLES[this.style], styleTag: this.style });
  }
  place(x, y) { this.canvas.style.left = x - this.w / 2 + 'px'; this.canvas.style.top = y - this.ground + 'px'; }
}

// ── 강아지 보기(View): 픽셀 스프라이트 시트 ───────────────────────────────────────────────────
const PX_ALIAS = { sit_idle: ['sit_idle', 'sit'], sleep_idle: ['sleep_idle', 'sleep', 'lie'], sit_down: ['sit_down'], stand_up: ['stand_up'], lie_down: ['lie_down'], wake_up: ['wake_up'], eat: ['eat', 'happy'], happy: ['happy'], idle: ['idle'], walk: ['walk'], run: ['run', 'walk'] };
class PixelDog {
  constructor({ meta, img }) {
    this.meta = meta; this.img = img; this.kind = 'pixel'; this.zoom = 2; [this.cw, this.ch] = meta.cell;
    this.w = this.cw * this.zoom; this.h = this.ch * this.zoom; this.ground = (meta.ground ?? this.ch - 2) * this.zoom;
    this.canvas = document.createElement('canvas'); this.canvas.width = this.cw; this.canvas.height = this.ch;
    this.canvas.style.cssText = `position:absolute;width:${this.w}px;height:${this.h}px;image-rendering:pixelated;pointer-events:auto;cursor:pointer`;
    this.ctx = this.canvas.getContext('2d'); this.ctx.imageSmoothingEnabled = false;
    this.cur = this.res('idle'); this.t = 0; this.queue = []; this.target = 'idle';
  }
  res(n) { for (const k of PX_ALIAS[n] || [n]) if (this.meta.anims[k]) return k; return null; }
  has(n) { return !!this.res(n); }
  request(n) {
    if (!this.has(n) || this.target === n) return; const from = this.target; this.target = n; const q = [];
    if (from === 'sit_idle' && this.has('stand_up')) q.push('stand_up'); if (from === 'sleep_idle' && this.has('wake_up')) q.push('wake_up');
    if (n === 'sit_idle' && this.has('sit_down')) q.push('sit_down'); if (n === 'sleep_idle' && this.has('lie_down')) q.push('lie_down');
    q.push(n); this.queue = q.map((x) => this.res(x)); this._next();
  }
  _next() { this.cur = this.queue.shift(); this.t = 0; }
  get state() { return this.queue.length ? '(transition)' : this.target; }
  settled(n) { return this.target === n && !this.queue.length; }
  speed() { return this.meta.anims[this.res('walk')]?.speed ?? (this.meta.stride ? (this.meta.stride * this.zoom * (this.meta.anims.walk.fps || 8)) / this.meta.anims.walk.frames : 36); }
  update(dt) {
    this.t += dt; if (!this.queue.length) return;
    const a = this.meta.anims[this.cur], dur = a.frames / (a.fps || 8);
    if (a.loop === false ? this.t >= dur : true) this._next(); // 전환 클립은 끝까지, 반복 클립은 바로 넘어간다
  }
  draw(dir) {
    const a = this.meta.anims[this.cur]; let f = Math.floor(this.t * (a.fps || 8)); f = a.loop === false ? Math.min(a.frames - 1, f) : f % a.frames;
    const c = this.ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.cw, this.ch); if (dir < 0) c.setTransform(-1, 0, 0, 1, this.cw, 0);
    c.drawImage(this.img, ((a.start || 0) + f) * this.cw, a.row * this.ch, this.cw, this.ch, 0, 0, this.cw, this.ch);
  }
  place(x, y) { const z = this.zoom; this.canvas.style.left = Math.round((x - this.w / 2) / z) * z + 'px'; this.canvas.style.top = Math.round((y - this.ground) / z) * z + 'px'; }
}

// ── 방 ────────────────────────────────────────────────────────────────────────────────────────
async function buildRoom(stage, style, { night, variants = {} }) {
  const nodes = []; let walk, interact;
  const add = (d, node, k) => {
    const z = d.layer in BG_LAYERS ? BG_LAYERS[d.layer] : d.layer === 'light' ? (d.depth < 0 ? 5 : 6000) : d.layer === 'fg' && !(d.depth > 0 && d.depth < 9000) ? 5000 : d.depth < 0 ? 6 : 1000 + Math.round(d.depth * k);
    node.style.position = 'absolute'; node.style.left = d.x * k + 'px'; node.style.top = d.y * k + 'px'; node.style.width = d.w * k + 'px'; node.style.height = d.h * k + 'px'; node.style.zIndex = z; node.style.pointerEvents = 'none';
    node.dataset.layer = d.layer; node.dataset.id = d.id; stage.append(node); nodes.push({ d, node });
  };
  if (style === 'C') {
    const base = new URL('./pixel/room/', import.meta.url), man = await (await fetch(new URL('manifest.json', base))).json();
    for (const it of man.items) {
      const file = (night && it.night) || it.file; if (!file) continue; const when = it.when || it.meta?.when || (it.layer === 'light' ? (/night|moon|lamp/.test(it.id) ? 'night' : 'day') : null); if (when === 'night' && !night) continue; if (when === 'day' && night) continue;
      const img = el('img', 'image-rendering:pixelated;max-width:none'); img.src = new URL(file, base).href; img.alt = ''; add(it, img, man.scale || 2);
    }
    const k = man.scale || 2, s = (p) => ({ x: p.x * k, y: p.y * k });
    walk = { x0: man.walk.x0 * k, x1: man.walk.x1 * k, y0: man.walk.y0 * k, y1: man.walk.y1 * k }; interact = Object.fromEntries(Object.entries(man.interact).map(([n, p]) => [n, s(p)]));
  } else {
    const env = await import('./env/index.js');
    for (const d of env.roomDrawables(style, { night, ...variants })) { const n = el('div'); n.innerHTML = d.svg; const s = n.firstElementChild; if (s) { s.style.display = 'block'; s.style.width = '100%'; s.style.height = '100%'; } add(d, n, 1); }
    walk = env.WALK_AREA; interact = env.INTERACT;
  }
  return { nodes, walk, interact };
}

/**
 * mountStage(root, { style:'A'|'B'|'C', breed, night, stage:'puppy'|'junior'|undefined, hud:true, auto:true })
 * → { dog, room, act(name), setLayer(layer, on), destroy(), onState(fn) }
 */
export async function mountStage(root, opt = {}) {
  const { style = 'A', breed = 'corgi', night = false, hud = true, auto = true } = opt;
  root.innerHTML = '';
  const stage = el('div', `position:relative;width:390px;height:844px;overflow:hidden;background:#e9dcc6;touch-action:manipulation;user-select:none;-webkit-user-select:none`, root);
  stage.className = 'stage style-' + style;
  let alive = true; const errors = [];
  let room = { nodes: [], walk: { x0: 40, x1: 350, y0: 560, y1: 740 }, interact: {} };
  try { room = await buildRoom(stage, style, opt); } catch (e) { errors.push('방: ' + e.message); }
  let view = null;
  try { view = style === 'C' ? new PixelDog(await loadPixelDog(breed)) : new RigDog(await loadRig(breed), style, opt.stage); } catch (e) { errors.push('강아지: ' + e.message); }
  if (errors.length) el('div', 'position:absolute;left:8px;right:8px;top:100px;z-index:9000;background:#fff8;padding:8px;border-radius:8px;font:12px/1.4 sans-serif;color:#7a2e1e', stage).textContent = '아직 준비되지 않은 에셋: ' + errors.join(' · ');

  const W = room.walk, dog = { x: (W.x0 + W.x1) / 2, y: (W.y0 + W.y1) / 2 + 20, dir: 1, view, activity: 'idle', listeners: [] };
  const I = room.interact, say = (t) => dog.listeners.forEach((f) => f(t));
  let plan = null, wait = 1.5;
  // 행동 계획: [이동 지점] → 상태 요청 → 유지 시간 → idle 복귀
  const ACTS = {
    wander: () => ({ to: { x: rand(W.x0 + 30, W.x1 - 30), y: rand(W.y0 + 10, Math.min(W.y1, 725)) }, then: 'idle', hold: rand(1.2, 3) }),
    sit: () => ({ then: 'sit_idle', hold: rand(4, 7) }),
    eat: () => ({ to: I.bowl && { x: I.bowl.x - 38, y: I.bowl.y }, face: 1, then: 'eat', hold: 3.6, after: 'happy', afterHold: 1.6 }),
    play: () => ({ to: I.ball && { x: I.ball.x - 30, y: I.ball.y }, face: 1, then: 'happy', hold: 2.6 }),
    pet: () => ({ then: 'happy', hold: 2.2 }),
    sleep: () => ({ to: I.bed && { x: I.bed.x, y: I.bed.y }, then: 'sleep_idle', hold: rand(7, 11) }),
  };
  const start = (name) => { if (!view) return; const p = ACTS[name](); p.name = name; p.phase = 'leave'; plan = p; dog.activity = name; say(name); };
  const act = (name) => { if (ACTS[name]) start(name); };
  function step(dt) {
    if (!view) return;
    if (!plan) { wait -= dt; if (wait <= 0 && auto) start(pick(night ? ['sleep', 'sleep', 'wander', 'sit'] : ['wander', 'wander', 'wander', 'sit', 'eat', 'play', 'sleep'])); }
    else if (plan.phase === 'leave') { // 앉거나 누운 상태면 먼저 일어난다
      view.request(plan.to ? 'walk' : 'idle'); if (view.settled(plan.to ? 'walk' : 'idle')) plan.phase = plan.to ? 'move' : 'do';
      if (!plan.to && view.settled('idle')) plan.phase = 'do';
    } else if (plan.phase === 'move') {
      const dx = plan.to.x - dog.x, dy = plan.to.y - dog.y, d = Math.hypot(dx, dy), v = view.speed('walk') * dt;
      if (Math.abs(dx) > 2) dog.dir = dx > 0 ? 1 : -1;
      if (d <= v) { dog.x = plan.to.x; dog.y = plan.to.y; plan.phase = 'do'; if (plan.face) dog.dir = plan.face; } else { dog.x += (dx / d) * v; dog.y += (dy / d) * v * 0.8; }
    } else if (plan.phase === 'do') { view.request(view.has(plan.then) ? plan.then : 'idle'); plan.t = plan.hold; plan.phase = 'hold'; }
    else if (plan.phase === 'hold') { plan.t -= dt; if (plan.t <= 0) { if (plan.after && view.has(plan.after)) { view.request(plan.after); plan.t = plan.afterHold; plan.after = null; } else { view.request('idle'); plan.phase = 'end'; } } }
    else if (plan.phase === 'end') { if (view.settled('idle')) { plan = null; dog.activity = 'idle'; wait = rand(0.8, 2.5); say('idle'); } }
    view.update(dt); view.draw(dog.dir); view.place(dog.x, dog.y); view.canvas.style.zIndex = 1000 + Math.round(dog.y) + (style !== 'C' && plan && plan.name === 'sleep' && plan.phase !== 'move' && plan.phase !== 'leave' ? 40 : 0); // 침대 안에 누우면 침대 테두리보다 앞
  }
  if (view) { stage.append(view.canvas); view.canvas.addEventListener('pointerdown', () => { if (!plan || plan.phase === 'hold' && plan.name !== 'eat') act('pet'); }); }

  let hudApi = null;
  if (hud) try {
    const ui = await import('./ui/hud.js');
    const layer = el('div', 'position:absolute;inset:0;z-index:8000;pointer-events:none', stage);
    hudApi = ui.mountHUD(layer, { theme: style, dog: { name: breed === 'corgi' ? '보리' : breed === 'shiba' ? '모찌' : '구름', breed: BREEDS[breed], level: 3, stage: '성장기' }, coins: 1280, hearts: 24, gauges: { hunger: 0.72, mood: 0.9, energy: 0.55 },
      onAction: (n) => act({ feed: 'eat', food: 'eat', play: 'play', pet: 'pet', sleep: 'sleep', sit: 'sit' }[n] || n) });
  } catch (e) { /* UI 모듈이 아직 없으면 무대만 */ }

  let last = performance.now();
  const loop = (now) => { if (!alive) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; try { step(dt); } catch (e) { console.error(e); alive = false; } requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  return {
    dog, room, stage, hud: hudApi, act, errors,
    onState(fn) { dog.listeners.push(fn); },
    setLayer(layer, on) { for (const { d, node } of room.nodes) if (d.layer === layer) node.hidden = !on; },
    /** 검수용: 고정 시간만큼 건너뛰기 */ tick(sec, dt = 1 / 60) { for (let t = 0; t < sec; t += dt) step(dt); },
    destroy() { alive = false; hudApi?.destroy?.(); root.innerHTML = ''; },
  };
}
