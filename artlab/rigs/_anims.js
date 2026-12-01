// 멍뭉고치 — 표준 강아지 애니메이션 라이브러리 + 도형 헬퍼 (모든 견종 리그 공용).
//
//   import { standardAnims, blob, oval } from './_anims.js';
//   const anims = standardAnims({ bones, ...cfg });      // → def.anims 에 그대로 넣는다
//
// ── 리그가 지켜야 할 규약 ─────────────────────────────────────────────────────────────────────
// 본(필수): root, body(parent root), chest(parent body), head(parent chest), earN, earF(parent head),
//           tail(parent body), legNF, legFF, legNH, legFH (parent body).
//   · body 피벗은 엉덩이(고관절) 근처에 둔다 — 앉기/엎드리기는 body 를 이 점 기준으로 돌리고 내린다.
//   · 다리 본 피벗은 어깨/고관절. "피벗 바로 아래, y=ground" 인 점이 발바닥 접지점으로 취급된다
//     (IK 가 그 점을 지면에 고정). 발 그림은 그 점 주변에, 발바닥이 y=ground 에 평평하게 닿게 그린다.
//   · root 는 애니메이션이 건드리지 않는다(게임이 위치/좌우반전/성장 스케일에 사용).
// 본(선택 — 있으면 자동으로 쓰이고, 없으면 무시된다):
//   muzzle(parent head: 킁킁/먹기), jaw(parent head: 씹기), tail2(parent tail: 꼬리 끝 뒤따름),
//   legNF_lo, legFF_lo, legNH_lo, legFH_lo (parent 각 다리: 걸을 때 굽는 아랫다리),
//   shadow(parent root: 점프할 때 그림자 축소).
// 플래그(필수): eyes: open|closed|happy   mouth: closed|open   pose: stand|sit|lie
//   · cfg.sleepy:true 면 eyes:'sleepy' 파츠도 있다고 보고 졸린 눈을 쓴다(없으면 closed 로 대체).
// 자세별 대체 파츠(필수 id 는 없음 — v 태그만 지키면 된다):
//   · 서 있는 다리 파츠 → 앞다리 v:'pose:stand|sit' (앉아도 앞다리는 서 있다), 뒷다리 v:'pose:stand'
//   · 앉은 뒷다리: 본 legNH / legFH 에 v:'pose:sit' 파츠 (권장 id legNH_sit, legFH_sit)
//   · 엎드린 다리: 본 legNF / legFF / legNH / legFH 에 v:'pose:lie' 파츠 (권장 id <leg>_lie; 안 보이면 생략)
//   · 대체 파츠는 "최종 자세에서 캔버스에 보여야 할 위치 그대로"(발바닥 y=ground) 그린다.
//     애니메이션이 그 본을 월드(root 공간)에 고정하므로 몸이 숨쉬어도 발은 움직이지 않는다.
//     몸통의 최종 위치는 cfg.sit.body / cfg.lie.body 로 정하니, 렌더를 보며 그림 위치를 맞춘다.
//   · 성장 단계(stages)는 root.s / root.sx / head.s / muzzle.sx / ear.s / leg.sx 처럼 IK 에 영향 없는
//     채널로 만든다. body.sx·leg.sy 를 쓰면 앉기/엎드리기에서 발이 몇 px 뜬다.
//
// ── cfg (모든 값 선택, 기본값은 아래 DEF) ─────────────────────────────────────────────────────
//   bones   리그의 bones 객체(필수). ground 지면 y(기본 340).
//   sleepy  eyes:'sleepy' 파츠 보유 여부.
//   breath  { amp 가슴 스케일 진폭, head 머리 y 진폭(px) }
//   ears    { flop 0..2 귀 뒤따름 배율(선 귀 0.5, 늘어진 귀 1.5), twitch 귀 털기 각도 }
//   tail    { wag 흔들기 각도, idle 평소 흔들림 각도, sway 걷기 중 흔들림, lift 달릴 때 들림 각도,
//             hip 꼬리 흔들 때 엉덩이(몸통) 좌우 px }
//   walk    { dur 초/사이클, stride 사이클당 전진 px(게임 이동속도 = stride/dur), duty 접지 비율,
//             lift 발 들기 px, bob 몸 상하 px, pitch 몸 끄덕 각도, head 머리 끄덕 px,
//             knee 아랫다리 굽힘 각도(_lo 본), reach 앞발 중심 전방 오프셋 px }
//   run     { 같은 키 + gait:'trot'|'bound'(토끼뜀), headX 머리 전방 오프셋 px }
//   happy   { hop 점프 높이 px, dur }
//   sit     { body:{r,x,y}, chest:{r,y}, head:{r,x,y}, tail:{r,x,y}, frontDx 앞발 이동 px, dur }
//   lie     { body:{r,x,y}, chest:{r,y}, head:{r,x,y}, tail:{r,x,y}, earDrop 귀 처짐 각도, dur }
//   eat     { body:{r,y}, chest:{r,y}, head:{r,x,y}, ears 귀 젖힘 각도(음수 = 뒤로), bowlDx 그릇 중심(root 기준 x px; cfg.nose 를 주면 자동 계산) }
//   nose    기본 자세의 코끝 [x,y] — anims.eat.bowl = [dx,dy] (root 기준 그릇 중심) 계산에 사용.
//   sniff   { body:{r,y}, chest:{r,y}, head:{r,x,y}, ears }
//   ※ 큰 귀/긴 주둥이 견종은 머리 회전을 키우면 귀가 캔버스(400) 밖으로 나간다 — 회전 대신 head.y 로 내린다.
//   tilt    머리 갸웃 각도.
//
// ── 결과 ──────────────────────────────────────────────────────────────────────────────────────
//   idle* walk* run* happy* sit_idle* sleep_idle* eat* tail_wag* (루프)
//   blink ear_twitch head_tilt sniff sit_down stand_up lie_down wake_up (원샷; rest 에서 시작/끝나거나
//   다음 클립의 첫 포즈와 정확히 일치: sit_down→sit_idle→stand_up, lie_down→sleep_idle→wake_up)
//   walk.stride / run.stride = 사이클당 px (성견, root.s=1 기준. 성장 단계는 root.s 를 곱한다).
//   blink, tail_wag, ear_twitch 는 다른 클립 위에 겹쳐 재생(overlay) 가능.

// ═════════════════════════════════ 도형 헬퍼 ═════════════════════════════════
const f1 = (v) => +v.toFixed(1);
/**
 * 점 목록을 지나는 부드러운 곡선(Catmull-Rom → 베지어). 점 = [x, y] 또는 [x, y, 'c'](뾰족한 모서리)
 * 또는 [x, y, 숫자](그 점의 장력 배율; 0 = 모서리, 1 = 기본, 1.5 = 더 둥글게).
 */
export function blob(pts, { closed = true, dx = 0, dy = 0, sx = 1, sy = 1, ox = 0, oy = 0 } = {}) {
  const P = pts.map(([x, y, k]) => [ox + (x - ox) * sx + dx, oy + (y - oy) * sy + dy, k === 'c' ? 0 : k == null ? 1 : k]);
  const n = P.length, at = (i) => (closed ? P[((i % n) + n) % n] : P[Math.max(0, Math.min(n - 1, i))]);
  let d = `M ${f1(P[0][0])} ${f1(P[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1 = [p1[0] + ((p2[0] - p0[0]) / 6) * p1[2], p1[1] + ((p2[1] - p0[1]) / 6) * p1[2]];
    const c2 = [p2[0] - ((p3[0] - p1[0]) / 6) * p2[2], p2[1] - ((p3[1] - p1[1]) / 6) * p2[2]];
    d += ` C ${f1(c1[0])} ${f1(c1[1])}, ${f1(c2[0])} ${f1(c2[1])}, ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return d + (closed ? ' Z' : '');
}
/** 열린 곡선(주름·입·털결 선). */
export const curve = (pts, o = {}) => blob(pts, { ...o, closed: false });
/** 절대좌표 경로(M/L/C/Z; 소문자 상대 명령은 그대로 둠)를 dx,dy 만큼 옮긴다 — 리그 전체를 캔버스 안에서 옮길 때 사용. */
export function shiftPath(d, dx = 0, dy = 0) {
  let abs = true, i = 0;
  return d.replace(/([A-Za-z])|(-?\d*\.?\d+)/g, (m, cmd, num) => {
    if (cmd) { abs = cmd === cmd.toUpperCase(); i = 0; return cmd; }
    const v = +num + (abs ? (i % 2 ? dy : dx) : 0); i++; return String(f1(v));
  });
}
/** 타원. rot(도) 지정 가능. */
export function oval(cx, cy, rx, ry, rot = 0) {
  const k = 0.5523, c = Math.cos((rot * Math.PI) / 180), s = Math.sin((rot * Math.PI) / 180);
  const T = (x, y) => `${f1(cx + x * c - y * s)} ${f1(cy + x * s + y * c)}`;
  return `M ${T(-rx, 0)} C ${T(-rx, -ry * k)}, ${T(-rx * k, -ry)}, ${T(0, -ry)} C ${T(rx * k, -ry)}, ${T(rx, -ry * k)}, ${T(rx, 0)} C ${T(rx, ry * k)}, ${T(rx * k, ry)}, ${T(0, ry)} C ${T(-rx * k, ry)}, ${T(-rx, ry * k)}, ${T(-rx, 0)} Z`;
}

// ═════════════════════════════════ 포즈 수학 ═════════════════════════════════
const TAU = Math.PI * 2, DEG = 180 / Math.PI;
const base = (k) => { const c = k.slice(k.lastIndexOf('.') + 1); return c === 's' || c === 'sx' || c === 'sy' ? 1 : 0; };
const wrap = (u) => ((u % 1) + 1) % 1;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, w) => a + (b - a) * w;
const E = {
  lin: (t) => t, sine: (t) => 0.5 - 0.5 * Math.cos(Math.PI * t), in: (t) => t * t, out: (t) => 1 - (1 - t) * (1 - t),
  io: (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)),
  back: (t) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
};
/** 0..1 구간 진행도: u 가 a→b 로 갈 때 0→1 (ease 적용). */
const seg = (u, a, b, e = 'io') => E[e](clamp((u - a) / (b - a), 0, 1));
/** 종 모양: a 에서 올라가 b~c 유지, d 에서 0. */
const bell = (u, a, b, c, d, e = 'io') => seg(u, a, b, e) * (1 - seg(u, c, d, e));
const sin = (u, phase = 0, freq = 1) => Math.sin(TAU * (u * freq - phase));

/** {bone:{ch:v}} → {'bone.ch':v} */
function flat(map) { const o = {}; for (const b in map || {}) for (const c in map[b]) o[`${b}.${c}`] = map[b][c]; return o; }
/** 포즈 보간 (없는 채널은 기본값). */
function mixP(a, b, w) { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = base(k); o[k] = lerp(a[k] ?? d, b[k] ?? d, w); } return o; }
/** 포즈 더하기 (스케일은 곱). */
function addP(a, ...rest) { const o = { ...a }; for (const b of rest) for (const k in b) o[k] = base(k) ? (o[k] ?? 1) * b[k] : (o[k] ?? 0) + b[k]; return o; }

const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
const apply = (m, [x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const inv = (m) => { const d = m[0] * m[3] - m[1] * m[2]; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; };

function kit(bones, ground) {
  const local = (id, P) => {
    const g = (c) => P[`${id}.${c}`] ?? (c === 's' || c === 'sx' || c === 'sy' ? 1 : 0);
    const r = g('r') / DEG, s = g('s'), sx = g('sx') * s, sy = g('sy') * s, c = Math.cos(r), n = Math.sin(r), [px, py] = bones[id].p;
    const L = [c * sx, n * sx, -n * sy, c * sy, 0, 0];
    L[4] = px + g('x') - (L[0] * px + L[2] * py); L[5] = py + g('y') - (L[1] * px + L[3] * py);
    return L;
  };
  /** root 공간 기준 본 행렬 (root 자체는 제외). */
  const world = (id, P) => { let m = [1, 0, 0, 1, 0, 0]; const chain = []; for (let b = id; b && b !== 'root'; b = bones[b].parent) chain.unshift(b); for (const b of chain) m = mul(m, local(b, P)); return m; };
  const parentM = (id, P) => (bones[id].parent && bones[id].parent !== 'root' ? world(bones[id].parent, P) : [1, 0, 0, 1, 0, 0]);
  /**
   * 다리의 접지점(윗마디 피벗 바로 아래, y=ground)을 target 에 놓는다. 어깨는 몸에 붙어 있고 다리가 늘거나 줄어든다.
   * 아랫마디(<leg>_lo)가 있으면 그 마디를 bend(도, 발이 뒤로 접히는 방향) 만큼 굽히고, flat 비율만큼
   * 윗마디 기울기를 상쇄해 발바닥이 지면과 거의 평행하게 유지된다. 접지점 위치는 굽힘과 무관하게 정확하다.
   */
  const plant = (P, leg, target, min = 0.55, max = 1.3, bend = 0, flat = 0.3) => {
    if (!bones[leg]) return;
    const pm = parentM(leg, P), p = bones[leg].p, W = apply(pm, p), lo = bones[leg + '_lo'];
    const rho = Math.atan2(pm[1], pm[0]), ps = Math.hypot(pm[0], pm[1]);
    const dw = [(target[0] - W[0]) / ps, (target[1] - W[1]) / ps], cr = Math.cos(-rho), sr = Math.sin(-rho);
    const d = [dw[0] * cr - dw[1] * sr, dw[0] * sr + dw[1] * cr]; // 부모 좌표계 기준 목표 벡터
    let v = [0, ground - p[1]], delta = 0;
    if (lo) {
      delta = (bend - (1 - flat) * Math.atan2(-d[0], d[1]) * DEG) / DEG;
      const q = [p[0] - lo.p[0], ground - lo.p[1]], c = Math.cos(delta), n = Math.sin(delta);
      v = [lo.p[0] - p[0] + q[0] * c - q[1] * n, lo.p[1] - p[1] + q[0] * n + q[1] * c];
      P[`${leg}_lo.r`] = delta * DEG;
    }
    const sy = clamp(Math.sqrt(Math.max(1e-6, d[0] * d[0] + d[1] * d[1] - v[0] * v[0])) / v[1], min, max);
    P[`${leg}.r`] = (Math.atan2(d[1], d[0]) - Math.atan2(sy * v[1], v[0])) * DEG;
    P[`${leg}.sy`] = sy; P[`${leg}.sx`] = 1 / ps;
  };
  /** 본을 root 공간에 고정한다(자세별 대체 파츠용): 기본 자세 그림 + (dx,dy). */
  const pin = (P, id, dx = 0, dy = 0) => {
    if (!bones[id]) return;
    const pm = parentM(id, P), p = bones[id].p, q = apply(inv(pm), [p[0] + dx, p[1] + dy]);
    P[`${id}.r`] = -Math.atan2(pm[1], pm[0]) * DEG; P[`${id}.x`] = q[0] - p[0]; P[`${id}.y`] = q[1] - p[1];
    P[`${id}.s`] = 1 / Math.hypot(pm[0], pm[1]);
  };
  const paw = (leg) => [bones[leg].p[0], ground];
  return { plant, pin, paw, world };
}

/** fn(u) → 포즈 를 n+1 번 샘플해 선형 키 트랙으로 굽는다. */
function bake(fn, n, loop) {
  const S = Array.from({ length: n + 1 }, (_, i) => fn(loop && i === n ? 0 : i / n));
  const keysOf = new Set(); S.forEach((p) => Object.keys(p).forEach((k) => keysOf.add(k)));
  const tracks = {};
  for (const k of keysOf) {
    const d = base(k), vals = S.map((p) => +(p[k] ?? d).toFixed(3));
    if (vals.every((v) => Math.abs(v - d) < 1e-3)) continue;
    tracks[k] = vals.map((v, i) => [+(i / n).toFixed(4), v, 'linear']);
  }
  return tracks;
}

const DEF = {
  ground: 340, sleepy: false,
  breath: { amp: 0.014, head: 1.2 },
  ears: { flop: 0.6, twitch: 12 },
  tail: { wag: 24, idle: 4, sway: 8, lift: -10, hip: 1.2 },
  walk: { dur: 0.64, stride: 56, duty: 0.64, lift: 7, bob: 1.6, pitch: 1.0, head: 1.6, knee: 22, reach: 2 },
  run: { dur: 0.4, stride: 110, duty: 0.4, lift: 12, bob: 6, pitch: 3, head: 2, knee: 40, reach: 4, headX: 2, gait: 'trot' },
  happy: { hop: 12, dur: 0.52 },
  sit: { body: { r: -18, x: 0, y: 22 }, chest: { r: 0 }, head: { r: 12, x: 0, y: 0 }, tail: { r: 0 }, frontDx: 0, dur: 0.7 },
  lie: { body: { r: 0, x: 0, y: 26 }, chest: { r: 0, y: 0 }, head: { r: 8, x: 4, y: 12 }, tail: { r: 0 }, earDrop: 8, dur: 0.95 },
  eat: { body: { r: 5, y: 2 }, chest: { r: 8, y: 2 }, head: { r: 30, x: 4, y: 16 }, ears: -6, bowlDx: 150 },
  sniff: { body: { r: 4, y: 1 }, chest: { r: 7, y: 2 }, head: { r: 24, x: 6, y: 14 }, ears: -4 },
  tilt: -16,
};
const merge = (d, o) => { const out = { ...d }; for (const k in o || {}) out[k] = o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]) && d[k] && typeof d[k] === 'object' ? merge(d[k], o[k]) : o[k]; return out; };

const LEGS = ['legNH', 'legNF', 'legFH', 'legFF'];
const GAITS = {
  // 접지 시작 시각(사이클 내 위상). walk = 측대보 4박자: 가까운 뒷발 → 가까운 앞발 → 먼 뒷발 → 먼 앞발
  walk: { legNH: 0, legNF: 0.25, legFH: 0.5, legFF: 0.75 },
  trot: { legNH: 0, legFF: 0.04, legFH: 0.5, legNF: 0.54 },
  bound: { legNH: 0, legFH: 0.07, legNF: 0.42, legFF: 0.5 },
};

export function standardAnims(userCfg) {
  const cfg = merge(DEF, userCfg), bones = cfg.bones, G = cfg.ground;
  if (!bones) throw new Error('standardAnims: cfg.bones is required');
  const K = kit(bones, G), fl = cfg.ears.flop;
  const SLEEPY = cfg.sleepy ? 'sleepy' : 'closed';
  const plantAll = (P, legs = LEGS, min, max) => { for (const l of legs) K.plant(P, l, K.paw(l), min, max, 0, 1); return P; };
  const breathe = (u, k = 1, ph = 0) => ({ 'chest.sy': 1 + cfg.breath.amp * k * sin(u, ph), 'chest.sx': 1 + cfg.breath.amp * 0.5 * k * sin(u, ph), 'head.y': -cfg.breath.head * k * sin(u, ph + 0.08) });

  // ───────────── idle / overlays ─────────────
  const idle = {
    dur: 2.8, loop: true,
    tracks: bake((u) => addP(breathe(u), {
      'head.r': 0.8 * sin(u, 0.2), 'tail.r': cfg.tail.idle * sin(u, 0, 2), 'tail2.r': cfg.tail.idle * sin(u, 0.12, 2),
      'earN.r': 1.2 * fl * sin(u, 0.3), 'earF.r': 1.2 * fl * sin(u, 0.36),
    }), 28, true),
  };
  const blink = { dur: 0.16, tracks: {}, flags: { eyes: [[0, 'closed']] } };
  const tail_wag = {
    dur: 0.38, loop: true,
    tracks: bake((u) => ({
      'tail.r': cfg.tail.wag * sin(u), 'tail2.r': cfg.tail.wag * 0.7 * sin(u, 0.18), 'tail.sx': 1 + 0.05 * sin(u, 0.25, 2),
      'body.x': cfg.tail.hip * sin(u, 0.1), 'chest.x': -cfg.tail.hip * sin(u, 0.1),
    }), 12, true),
  };
  const ear_twitch = {
    dur: 0.42,
    tracks: bake((u) => { const a = cfg.ears.twitch * Math.sin(TAU * 2 * u) * (1 - u) * seg(u, 0, 0.1); return { 'earN.r': -a, 'earF.r': -a * 0.35 }; }, 14),
  };

  // ───────────── locomotion ─────────────
  function gaitClip(W, phases, isRun) {
    const a = (W.stride * W.duty) / 2; // 접지 중 발이 뒤로 가는 반폭
    const fn = (u) => {
      const P = {};
      // 몸: 사이클당 2번 출렁. 접지 중간에 가장 낮고, 발이 바뀔 때 가장 높다.
      const low = isRun ? W.duty / 2 : 0.11;
      const bobv = Math.cos(TAU * 2 * (u - low));
      P['body.y'] = isRun ? -W.bob * (0.5 - 0.5 * bobv) + W.bob * 0.25 : W.bob * bobv;
      P['body.r'] = isRun && W.gait === 'bound' ? -W.pitch * sin(u, -0.04) : W.pitch * Math.sin(TAU * 2 * (u - low - 0.1));
      P['chest.y'] = W.bob * 0.4 * Math.cos(TAU * 2 * (u - low - 0.06));
      P['head.y'] = W.head * Math.cos(TAU * 2 * (u - low - 0.13));
      P['head.r'] = (isRun ? -4 : 0) + W.head * 0.8 * Math.cos(TAU * 2 * (u - low - 0.18));
      if (W.headX) P['head.x'] = W.headX;
      const earA = (isRun ? 9 : 3.5) * fl + (isRun ? 3 : 1);
      P['earN.r'] = (isRun ? -8 * fl - 3 : 0) + earA * Math.cos(TAU * 2 * (u - low - 0.22));
      P['earF.r'] = (isRun ? -8 * fl - 3 : 0) + earA * Math.cos(TAU * 2 * (u - low - 0.27));
      P['tail.r'] = (isRun ? cfg.tail.lift : 0) + cfg.tail.sway * (isRun ? Math.cos(TAU * 2 * (u - low - 0.2)) : sin(u, 0.05));
      P['tail2.r'] = cfg.tail.sway * (isRun ? Math.cos(TAU * 2 * (u - low - 0.32)) : sin(u, 0.2));
      for (const leg of LEGS) {
        if (!bones[leg]) continue;
        const v = wrap(u - phases[leg]), front = leg.endsWith('F'), c = K.paw(leg);
        const cx = c[0] + (front ? W.reach : -W.reach * 0.5);
        let x, y, bend = 0;
        if (v < W.duty) { x = cx + a - (2 * a * v) / W.duty; y = G; } else {
          const s = (v - W.duty) / (1 - W.duty);
          // 발 떼기 → 앞으로: 처음엔 뒤에서 들어 올리고(peel), 끝에서 살짝 뻗은 뒤 내려놓는다.
          x = cx - a + 2 * a * E.io(s); y = G - W.lift * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.85)), 1.2);
          bend = W.knee * Math.sin(Math.PI * Math.pow(s, 0.75));
        }
        K.plant(P, leg, [x, y], 0.5, isRun ? 1.12 : 1.06, front ? bend : bend * 0.8, 0.3);
      }
      return P;
    };
    const ev = LEGS.map((l) => [phases[l], 'step']).sort((p, q) => p[0] - q[0]);
    return { dur: W.dur, loop: true, stride: W.stride, speed: +(W.stride / W.dur).toFixed(1), tracks: bake(fn, isRun ? 24 : 40, true), events: ev, ...(isRun ? { flags: { mouth: [[0, 'open']] } } : {}) };
  }
  const walk = gaitClip(cfg.walk, GAITS.walk, false);
  const run = gaitClip(cfg.run, GAITS[cfg.run.gait] || GAITS.trot, true);

  // ───────────── happy: 제자리 깡충 ─────────────
  const happy = {
    dur: cfg.happy.dur, loop: true, flags: { eyes: [[0, 'happy']], mouth: [[0, 'open']] }, events: [[0.62, 'land']],
    tracks: bake((u) => {
      const air = u < 0.62 ? Math.sin((Math.PI * u) / 0.62) : 0, sq = u >= 0.62 ? Math.sin((Math.PI * (u - 0.62)) / 0.38) : 0;
      const P = {
        'body.y': -cfg.happy.hop * air + 3 * sq, 'body.r': -3 * air + 1 * sq, 'chest.sy': 1 - 0.03 * sq + 0.02 * air,
        'head.r': -5 + 4 * sin(u, 0.2), 'head.y': 2.5 * sin(u, 0.18),
        'earN.r': 7 * fl * sin(u, 0.3) + 2 * sin(u, 0.3), 'earF.r': 7 * fl * sin(u, 0.36) + 2 * sin(u, 0.36),
        'tail.r': cfg.tail.wag * sin(u, 0, 2), 'tail2.r': cfg.tail.wag * 0.7 * sin(u, 0.09, 2),
        'shadow.sx': 1 - 0.12 * air,
      };
      plantAll(P, LEGS, 0.7, 1.0);
      // 공중에서 앞발을 살짝 모은다
      for (const l of ['legNF', 'legFF']) if (bones[l]) { P[`${l}.r`] = (P[`${l}.r`] || 0) - 14 * air; P[`${l}_lo.r`] = 30 * air; }
      for (const l of ['legNH', 'legFH']) if (bones[l]) { P[`${l}.r`] = (P[`${l}.r`] || 0) + 10 * air; P[`${l}_lo.r`] = 12 * air; }
      return P;
    }, 20, true),
  };

  // ───────────── sit ─────────────
  const SIT_BASE = flat({ body: cfg.sit.body, chest: cfg.sit.chest, head: cfg.sit.head, tail: cfg.sit.tail });
  const FRONT = ['legNF', 'legFF'], HIND = ['legNH', 'legFH'];
  const sitLegs = (P, w, pinned) => {
    for (const l of FRONT) if (bones[l]) { const c = K.paw(l); K.plant(P, l, [c[0] + cfg.sit.frontDx * w, G], 0.5, 1.6, 0, 1); }
    if (pinned) for (const l of HIND) K.pin(P, l); else plantAll(P, HIND, 0.35, 1.05);
    return P;
  };
  const sitExtra = (u) => addP(breathe(u, 0.9), { 'tail.r': cfg.tail.idle * sin(u, 0, 2), 'earN.r': 1.2 * fl * sin(u, 0.3), 'earF.r': 1.2 * fl * sin(u, 0.36), 'head.r': 0.8 * sin(u, 0.2) });
  const sitPose = (u) => sitLegs(addP(SIT_BASE, sitExtra(u)), 1, true);
  const SIT = addP(SIT_BASE, sitExtra(0)); // 전환 클립의 끝/시작 포즈 = sit_idle 의 첫 프레임
  const sit_idle = { dur: 3, loop: true, flags: { pose: [[0, 'sit']] }, tracks: bake(sitPose, 24, true) };
  const SWAP_SIT = 0.5;
  const sit_down = {
    dur: cfg.sit.dur, flags: { pose: [[0, 'stand'], [SWAP_SIT, 'sit']] }, events: [[0.7, 'sit']],
    tracks: bake((u) => {
      const ant = bell(u, 0, 0.14, 0.16, 0.34), w = seg(u, 0.14, 0.72), settle = bell(u, 0.66, 0.8, 0.8, 1, 'sine');
      const wHead = seg(u, 0.22, 0.9); // 머리는 한 박자 늦게 따라온다
      const P = mixP({}, SIT, w);
      for (const k of ['head.r', 'head.x', 'head.y']) P[k] = lerp(0, SIT[k] ?? 0, wHead);
      P['body.y'] = (P['body.y'] || 0) + 2 * ant + 2.5 * settle; P['head.y'] = (P['head.y'] || 0) + 3 * ant + 2 * settle; P['head.r'] = (P['head.r'] || 0) + 4 * ant;
      P['chest.sy'] = (P['chest.sy'] ?? 1) * (1 - 0.03 * settle);
      P['earN.r'] = (P['earN.r'] || 0) - 6 * fl * Math.sin(Math.PI * w) + 3 * fl * settle; P['earF.r'] = (P['earF.r'] || 0) - 5 * fl * Math.sin(Math.PI * w) + 3 * fl * settle;
      return sitLegs(P, w, u >= SWAP_SIT);
    }, 24),
  };
  const stand_up = {
    dur: +(cfg.sit.dur * 0.9).toFixed(2), flags: { pose: [[0, 'sit'], [0.42, 'stand']] },
    tracks: bake((u) => {
      const ant = bell(u, 0, 0.16, 0.18, 0.4), w = 1 - seg(u, 0.14, 0.78), over = bell(u, 0.7, 0.84, 0.84, 1, 'sine');
      const P = mixP({}, SIT, w);
      P['body.y'] = (P['body.y'] || 0) + 2 * ant - 2 * over; P['head.y'] = (P['head.y'] || 0) + 3 * ant - 1.5 * over; P['head.r'] = (P['head.r'] || 0) + 5 * ant;
      P['earN.r'] = (P['earN.r'] || 0) + 5 * fl * Math.sin(Math.PI * (1 - w)) * (1 - over); P['earF.r'] = (P['earF.r'] || 0) + 4 * fl * Math.sin(Math.PI * (1 - w)) * (1 - over);
      return sitLegs(P, w, u < 0.42);
    }, 22),
  };

  // ───────────── lie / sleep ─────────────
  const LIE_BASE = flat({ body: cfg.lie.body, chest: cfg.lie.chest, head: cfg.lie.head, tail: cfg.lie.tail });
  LIE_BASE['earN.r'] = cfg.lie.earDrop * -1; LIE_BASE['earF.r'] = cfg.lie.earDrop * 0.6;
  const lieLegs = (P, pinned) => { if (pinned) for (const l of LEGS) K.pin(P, l); else plantAll(P, LEGS, 0.3, 1.1); return P; };
  const sleepExtra = (u) => ({ 'chest.sy': 1 + cfg.breath.amp * 2.2 * sin(u), 'chest.sx': 1 + cfg.breath.amp * 0.6 * sin(u), 'body.sy': 1 + cfg.breath.amp * 1.2 * sin(u, 0.05), 'head.y': -1.4 * sin(u, 0.1), 'head.r': -0.8 * sin(u, 0.1), 'earN.r': 1.5 * fl * sin(u, 0.2), 'tail.r': 1.5 * sin(u, 0.3) });
  const sleepPose = (u) => lieLegs(addP(LIE_BASE, sleepExtra(u)), true);
  const LIE = addP(LIE_BASE, sleepExtra(0));
  const sleep_idle = { dur: 4.2, loop: true, flags: { pose: [[0, 'lie']], eyes: [[0, 'closed']] }, tracks: bake(sleepPose, 24, true) };
  const lie_down = {
    dur: cfg.lie.dur, flags: { pose: [[0, 'stand'], [0.5, 'lie']], eyes: [[0, 'open'], [0.62, SLEEPY], [0.9, 'closed']] }, events: [[0.6, 'flop']],
    tracks: bake((u) => {
      // 앞이 먼저 내려가고(인사 자세) 엉덩이가 따라 내려온다
      const wF = seg(u, 0.06, 0.52), wB = seg(u, 0.26, 0.7), w = (wF + wB) / 2, settle = bell(u, 0.62, 0.76, 0.76, 0.96, 'sine');
      const wHead = seg(u, 0.5, 0.98);
      const P = mixP({}, LIE, w);
      P['body.r'] = (P['body.r'] || 0) + 9 * (wF - wB);
      P['body.y'] = (P['body.y'] || 0) + 2 * settle;
      for (const k of ['head.r', 'head.x', 'head.y']) P[k] = lerp(0, LIE[k] ?? 0, wHead);
      P['head.r'] += -8 * (wF - wB); P['chest.sy'] = (P['chest.sy'] ?? 1) * (1 - 0.03 * settle);
      P['earN.r'] = lerp(0, LIE['earN.r'], wHead) - 5 * fl * Math.sin(Math.PI * w); P['earF.r'] = lerp(0, LIE['earF.r'], wHead) - 4 * fl * Math.sin(Math.PI * w);
      return lieLegs(P, u >= 0.5);
    }, 28),
  };
  const wake_up = {
    dur: +(cfg.lie.dur * 1.15).toFixed(2), flags: { pose: [[0, 'lie'], [0.6, 'stand']], eyes: [[0, 'closed'], [0.1, SLEEPY], [0.3, 'open'], [0.36, 'closed'], [0.42, 'open']] },
    tracks: bake((u) => {
      const wHead = 1 - seg(u, 0.04, 0.34), wF = 1 - seg(u, 0.3, 0.72), wB = 1 - seg(u, 0.42, 0.84), w = (wF + wB) / 2, over = bell(u, 0.78, 0.9, 0.9, 1, 'sine');
      const P = mixP({}, LIE, w);
      P['body.r'] = (P['body.r'] || 0) - 7 * (wB - wF);
      P['body.y'] = (P['body.y'] || 0) - 2 * over;
      for (const k of ['head.r', 'head.x', 'head.y', 'earN.r', 'earF.r']) P[k] = lerp(0, LIE[k] ?? 0, wHead);
      P['head.r'] += -5 * bell(u, 0.1, 0.34, 0.4, 0.8);
      P['earN.r'] += 4 * fl * Math.sin(Math.PI * (1 - w)) * (1 - over);
      return lieLegs(P, u < 0.6);
    }, 30),
  };

  // ───────────── eat / sniff / head tilt ─────────────
  const EAT = flat({ body: cfg.eat.body, chest: cfg.eat.chest, head: cfg.eat.head, earN: { r: cfg.eat.ears * 0.6 }, earF: { r: cfg.eat.ears } });
  // 그릇 위치: cfg.nose(기본 자세의 코끝 [x,y])가 있으면 먹는 자세의 코끝 바로 아래를 root 기준 px 로 알려준다.
  const noseAt = cfg.nose ? apply(K.world('head', EAT), cfg.nose) : null;
  const bowl = noseAt ? [Math.round(noseAt[0] - bones.root.p[0]) - 4, 0] : [cfg.eat.bowlDx, 0];
  const eat = {
    dur: 0.9, loop: true, bowl, flags: { mouth: [[0, 'open'], [0.22, 'closed'], [0.5, 'open'], [0.72, 'closed']] }, events: [[0.22, 'chomp'], [0.72, 'chomp']],
    tracks: bake((u) => {
      const ch = Math.abs(Math.sin(TAU * u)); // 한 사이클에 두 번 씹기
      const P = addP(EAT, { 'head.y': -3.5 * ch, 'head.r': -3 * ch, 'jaw.r': 8 * ch, 'muzzle.y': -0.8 * ch, 'chest.y': -0.8 * ch, 'earN.r': 3 * fl * sin(u, 0.2, 2), 'earF.r': 3 * fl * sin(u, 0.26, 2), 'tail.r': cfg.tail.wag * 0.5 * sin(u, 0, 2), 'tail2.r': cfg.tail.wag * 0.35 * sin(u, 0.1, 2) });
      return plantAll(P, LEGS, 0.5, 1.3);
    }, 20, true),
  };
  const SNIFF = flat({ body: cfg.sniff.body, chest: cfg.sniff.chest, head: cfg.sniff.head, earN: { r: cfg.sniff.ears * 0.6 }, earF: { r: cfg.sniff.ears } });
  const sniff = {
    dur: 1.7,
    tracks: bake((u) => {
      const w = bell(u, 0.02, 0.26, 0.74, 0.98), q = bell(u, 0.24, 0.3, 0.72, 0.78);
      const P = mixP({}, SNIFF, w);
      P['head.x'] = (P['head.x'] || 0) + 5 * q * sin(u, 0, 2); P['head.y'] = (P['head.y'] || 0) + 1.2 * q * sin(u, 0, 9);
      P['muzzle.y'] = -1.4 * q * sin(u, 0, 9); P['muzzle.r'] = -3 * q * sin(u, 0, 9);
      P['earN.r'] = 4 * fl * q * sin(u, 0.1, 2); P['tail.r'] = cfg.tail.idle * 2 * w * sin(u, 0, 4);
      return plantAll(P, LEGS, 0.5, 1.3);
    }, 51),
  };
  const head_tilt = {
    dur: 1.3,
    tracks: bake((u) => {
      const w = seg(u, 0.04, 0.24, 'back') * (1 - seg(u, 0.72, 0.96)), lag = seg(u, 0.1, 0.34, 'back') * (1 - seg(u, 0.78, 1));
      return { 'head.r': cfg.tilt * w, 'head.y': 1.5 * w, 'earN.r': -cfg.tilt * 0.25 * fl * (w - lag) * 4 + 3 * lag, 'earF.r': -cfg.tilt * 0.2 * fl * (w - lag) * 4 - 3 * lag, 'tail.r': 6 * lag };
    }, 26),
  };

  return { idle, walk, run, blink, tail_wag, happy, sit_down, sit_idle, stand_up, lie_down, sleep_idle, wake_up, eat, sniff, head_tilt, ear_twitch };
}

/** Animator 용 권장 상태 그래프 (lib/rig.js 의 Animator 참고). */
export const standardGraph = {
  initial: 'idle', fade: 0.15,
  states: {
    idle: { anim: 'idle' }, walk: { anim: 'walk' }, run: { anim: 'run' }, happy: { anim: 'happy' },
    eat: { anim: 'eat', fade: 0.3 }, sniff: { anim: 'sniff', next: 'idle' }, head_tilt: { anim: 'head_tilt', next: 'idle' },
    sit_down: { anim: 'sit_down', next: 'sit_idle', interruptible: false, fade: 0.08 }, sit_idle: { anim: 'sit_idle', fade: 0 },
    stand_up: { anim: 'stand_up', next: 'idle', interruptible: false, fade: 0 },
    lie_down: { anim: 'lie_down', next: 'sleep_idle', interruptible: false, fade: 0.08 }, sleep_idle: { anim: 'sleep_idle', fade: 0, noOverlay: ['blink', 'ear'] },
    wake_up: { anim: 'wake_up', next: 'idle', interruptible: false, fade: 0 },
  },
  paths: {
    'idle>sit_idle': ['sit_down', 'sit_idle'], 'walk>sit_idle': ['sit_down', 'sit_idle'],
    'sit_idle>idle': ['stand_up', 'idle'], 'sit_idle>walk': ['stand_up', 'walk'], 'sit_idle>run': ['stand_up', 'run'], 'sit_idle>happy': ['stand_up', 'happy'], 'sit_idle>eat': ['stand_up', 'eat'],
    'idle>sleep_idle': ['lie_down', 'sleep_idle'], 'walk>sleep_idle': ['lie_down', 'sleep_idle'], 'sit_idle>sleep_idle': ['stand_up', 'lie_down', 'sleep_idle'],
    'sleep_idle>idle': ['wake_up', 'idle'], 'sleep_idle>walk': ['wake_up', 'walk'], 'sleep_idle>happy': ['wake_up', 'happy'], 'sleep_idle>eat': ['wake_up', 'eat'], 'sleep_idle>sit_idle': ['wake_up', 'sit_down', 'sit_idle'],
  },
  overlays: { blink: { anim: 'blink', every: [2.4, 5.5] }, ear: { anim: 'ear_twitch', every: [5, 11] } },
};
