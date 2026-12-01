// game-art-toolkit — puppet rig runtime (MIT). Zero dependencies; runs in browsers and Node.
//
// A rig definition is ONE coherent drawing in rest-pose world coordinates, cut into parts that are
// attached to bones. Bones only carry a pivot; animation tracks are deltas from the rest pose.
//
// def = {
//   name, size:[w,h], ground:y, facing:1,
//   palette: { key:'#hex', ... },
//   style:   { line:'#5a3a2e', lw:5 }                    // defaults, overridable per render
//   bones:   { id:{ p:[x,y], parent:'id'|undefined } }    // p = pivot in rest-pose world coords
//   parts:   [ { id, bone, z, g, d, fill, line, lw, clip, o, v, only, cap } ]
//              g    outline group: neighbouring parts (after z-sort) sharing g get ONE fused outline
//              line false = no outline; a colour/palette key overrides the default line colour
//              fill 'none' + stroke = open line (mouth, crease); `stroke` palette key/colour
//              clip id of another part — drawn clipped inside it (markings, shading)
//              v    'flag:value' — only drawn when flags[flag]===value (eye/mouth/leg variants).
//                   'flag:a|b' matches either value; an array of conditions must ALL match.
//              only style tag(s) e.g. 'B' or ['B','C'] — only drawn for those styles
//   flags:   { eyes:'open', mouth:'closed', ... }          // defaults
//   stages:  { puppy:{ 'head.s':1.2, 'legFL.sy':.8, ... } } // optional growth presets (rest offsets)
//   anims:   { walk:{ dur:.8, loop:true, tracks:{ 'legFL.r':[[0,20],[.5,-20,'sine'],[1,20]] },
//                     flags:{ eyes:[[0,'open'],[.9,'closed']] }, events:[[.25,'step']] } }
// }
// Track channels: r (deg), x, y (px), sx, sy, s (uniform). Key = [t 0..1, value, easeIntoThisKey].

export const EASE = {
  linear: (t) => t,
  sine: (t) => 0.5 - 0.5 * Math.cos(Math.PI * t),
  in: (t) => t * t,
  out: (t) => 1 - (1 - t) * (1 - t),
  inout: (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)),
  back: (t) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  bounce: (t) => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; },
  step: () => 0,
};

export function sampleTrack(keys, t) {
  if (!keys.length) return 0;
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (t <= b[0]) {
      const u = (t - a[0]) / (b[0] - a[0] || 1);
      return a[1] + (b[1] - a[1]) * (EASE[b[2] || 'sine'] || EASE.sine)(u);
    }
  }
  return keys[keys.length - 1][1];
}
function sampleFlag(keys, t) { let v = keys[0][1]; for (const k of keys) if (t >= k[0]) v = k[1]; return v; }

const ID = [1, 0, 0, 1, 0, 0];
const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
const CH = { r: 0, x: 0, y: 0, sx: 1, sy: 1, s: 1 };

export class Rig {
  constructor(def) {
    this.def = def;
    this.order = [];
    const seen = new Set();
    const visit = (id) => { if (seen.has(id)) return; const b = def.bones[id]; if (!b) throw new Error('unknown bone ' + id); if (b.parent) visit(b.parent); seen.add(id); this.order.push(id); };
    Object.keys(def.bones).forEach(visit);
    this.parts = def.parts.map((p, i) => ({ ...p, _i: i })).sort((a, b) => (a.z || 0) - (b.z || 0) || a._i - b._i);
    for (const p of this.parts) if (!def.bones[p.bone]) throw new Error(`part ${p.id}: unknown bone ${p.bone}`);
    this.byId = Object.fromEntries(this.parts.map((p) => [p.id, p]));
  }

  /** Empty pose (rest). */
  rest(stage) {
    const pose = { ch: {}, flags: { ...(this.def.flags || {}) }, events: [] };
    const st = stage && this.def.stages && this.def.stages[stage];
    if (st) for (const k in st) pose.ch[k] = st[k];
    return pose;
  }

  /** Evaluate one animation at normalised time u (0..1) into delta channels. */
  evalAnim(name, u) {
    const a = this.def.anims[name];
    if (!a) throw new Error('unknown anim ' + name);
    const out = { ch: {}, flags: {} };
    for (const k in a.tracks || {}) out.ch[k] = sampleTrack(a.tracks[k], u);
    for (const k in a.flags || {}) out.flags[k] = sampleFlag(a.flags[k], u);
    return out;
  }

  /** layers: [{anim, t (seconds) | u (0..1), w=1}] — deltas are summed on top of the stage rest pose. */
  pose(layers, stage) {
    const pose = this.rest(stage);
    for (const L of [].concat(layers)) {
      const a = this.def.anims[L.anim];
      if (!a) throw new Error('unknown anim ' + L.anim);
      let u = L.u != null ? L.u : (L.t || 0) / a.dur;
      u = a.loop ? ((u % 1) + 1) % 1 : Math.max(0, Math.min(1, u));
      const e = this.evalAnim(L.anim, u), w = L.w == null ? 1 : L.w;
      for (const k in e.ch) {
        const c = k.slice(k.lastIndexOf('.') + 1), base = CH[c];
        if (base === 1) pose.ch[k] = (pose.ch[k] == null ? 1 : pose.ch[k]) * (1 + (e.ch[k] - 1) * w);
        else pose.ch[k] = (pose.ch[k] || 0) + e.ch[k] * w;
      }
      if (w >= 0.5) Object.assign(pose.flags, e.flags);
    }
    return pose;
  }

  /** Linear blend of two poses (crossfade between states). */
  static mix(a, b, w) {
    const out = { ch: {}, flags: w < 0.5 ? a.flags : b.flags, events: [] };
    for (const k of new Set([...Object.keys(a.ch), ...Object.keys(b.ch)])) {
      const d = CH[k.slice(k.lastIndexOf('.') + 1)];
      const va = a.ch[k] == null ? d : a.ch[k], vb = b.ch[k] == null ? d : b.ch[k];
      out.ch[k] = va + (vb - va) * w;
    }
    return out;
  }

  matrices(pose) {
    const M = {};
    for (const id of this.order) {
      const b = this.def.bones[id], g = (c) => { const v = pose.ch[id + '.' + c]; return v == null ? CH[c] : v; };
      const r = (g('r') * Math.PI) / 180, s = g('s'), sx = g('sx') * s, sy = g('sy') * s, c = Math.cos(r), n = Math.sin(r);
      const [px, py] = b.p;
      // T(p + t) · R · S · T(-p)
      const L = [c * sx, n * sx, -n * sy, c * sy, 0, 0];
      L[4] = px + g('x') - (L[0] * px + L[2] * py);
      L[5] = py + g('y') - (L[1] * px + L[3] * py);
      M[id] = mul(b.parent ? M[b.parent] : ID, L);
    }
    return M;
  }

  /** Flat display list: [{d, m, fill, stroke, lw, clip:{d,m}, o, cap}] in paint order. */
  displayList(pose, opt = {}) {
    const def = this.def, st = { ...(def.style || {}), ...(opt.style || {}) }, tag = opt.styleTag;
    const pal = { ...def.palette, ...(opt.palette || {}) };
    const col = (c) => (c == null ? c : pal[c] || c);
    const M = this.matrices(pose), lw = st.lw == null ? 5 : st.lw, line = col(st.line || '#5a3a2e');
    const vis = (p) => {
      if (p.only && ![].concat(p.only).includes(tag)) return false;
      if (p.not && [].concat(p.not).includes(tag)) return false;
      if (p.v) for (const c of [].concat(p.v)) { const [f, v] = c.split(':'); if (!v.split('|').includes(pose.flags[f])) return false; }
      return true;
    };
    const parts = this.parts.filter(vis), out = [];
    for (let i = 0; i < parts.length;) {
      let j = i;
      const g = parts[i].g;
      if (g != null) while (j + 1 < parts.length && parts[j + 1].g === g) j++;
      const batch = parts.slice(i, j + 1);
      // pass 1: outer outlines (drawn behind fills, so only the outside half shows → fused silhouette)
      if (st.outline !== false) for (const p of batch) {
        if (p.line === false || p.clip || !p.fill || p.fill === 'none') continue;
        const w = lw * (p.lw == null ? 1 : p.lw) * 2;
        if (w > 0) out.push({ d: p.d, m: M[p.bone], stroke: col(p.line && p.line !== true ? p.line : line), lw: w, join: 'round', cap: 'round' });
      }
      // pass 2: fills, clipped overlays, open strokes
      for (const p of batch) {
        const it = { d: p.d, m: M[p.bone], o: p.o };
        if (p.clip) { const c = this.byId[p.clip]; if (!c) throw new Error(`part ${p.id}: unknown clip ${p.clip}`); it.clip = { d: c.d, m: M[c.bone] }; }
        if (p.fill && p.fill !== 'none') it.fill = col(p.fill);
        if (!p.fill || p.fill === 'none' || p.stroke) { it.stroke = col(p.stroke || line); it.lw = lw * (p.lw == null ? 1 : p.lw); it.cap = p.cap || 'round'; it.join = 'round'; }
        out.push(it);
      }
      i = j + 1;
    }
    return out;
  }

  /** SVG markup for a pose. opt: {style, styleTag, palette, scale, pad, flip, bg, filter, defs} */
  toSVG(pose, opt = {}) {
    const [w, h] = this.def.size, s = opt.scale || 1, items = this.displayList(pose, opt);
    let defs = opt.defs || '', body = '', n = 0;
    const f = (v) => +v.toFixed(3);
    for (const it of items) {
      let a = `d="${it.d}" transform="matrix(${it.m.map(f).join(' ')})"`;
      a += it.fill ? ` fill="${it.fill}"` : ' fill="none"';
      if (it.stroke) a += ` stroke="${it.stroke}" stroke-width="${f(it.lw)}" stroke-linecap="${it.cap || 'round'}" stroke-linejoin="round"`;
      if (it.o != null) a += ` opacity="${it.o}"`;
      if (it.clip) { const id = `c${opt.uid || ''}${n++}`; defs += `<clipPath id="${id}"><path d="${it.clip.d}" transform="matrix(${it.clip.m.map(f).join(' ')})"/></clipPath>`; body += `<g clip-path="url(#${id})"><path ${a}/></g>`; } else body += `<path ${a}/>`;
    }
    const flip = opt.flip ? ` transform="translate(${w} 0) scale(-1 1)"` : '';
    const filt = opt.filter ? ` filter="url(#${opt.filter})"` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w * s}" height="${h * s}" viewBox="0 0 ${w} ${h}">${defs ? `<defs>${defs}</defs>` : ''}${opt.bg ? `<rect width="${w}" height="${h}" fill="${opt.bg}"/>` : ''}<g${flip}${filt}>${body}</g></svg>`;
  }

  /** Canvas 2D drawing. Caches Path2D objects. ctx is expected to be already translated/scaled. */
  draw(ctx, pose, opt = {}) {
    const cache = (this._p2d ||= new Map());
    const P = (d) => { let p = cache.get(d); if (!p) cache.set(d, (p = new Path2D(d))); return p; };
    for (const it of this.displayList(pose, opt)) {
      ctx.save();
      if (it.clip) { ctx.save(); ctx.transform(...it.clip.m); ctx.clip(P(it.clip.d)); ctx.restore(); }
      ctx.transform(...it.m);
      if (it.o != null) ctx.globalAlpha *= it.o;
      if (it.fill) { ctx.fillStyle = it.fill; ctx.fill(P(it.d)); }
      if (it.stroke) { ctx.strokeStyle = it.stroke; ctx.lineWidth = it.lw; ctx.lineCap = it.cap || 'round'; ctx.lineJoin = 'round'; ctx.stroke(P(it.d)); }
      ctx.restore();
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Animation state machine with crossfades, one-shot chains, priorities and interrupt rules.
//
// graph = {
//   initial:'idle', fade:0.15,
//   states:{ idle:{anim:'idle'}, sit_down:{anim:'sit_down', next:'sit_idle'}, sit_idle:{anim:'sit_idle'},
//            eat:{anim:'eat', priority:2, interruptible:false, next:'happy'} },
//   paths:{ 'sit_idle>walk':['stand_up','walk'], 'idle>sit_idle':['sit_down','sit_idle'] },   // routing
//   overlays:{ blink:{anim:'blink', every:[2.5,5.5]}, breathe:{anim:'breathe', loop:true} },
// }
export class Animator {
  constructor(rig, graph, opt = {}) {
    this.rig = rig; this.g = graph; this.stage = opt.stage; this.rand = opt.random || Math.random;
    this.state = graph.initial; this.t = 0; this.queue = []; this.prev = null; this.fadeT = 0;
    this.speed = 1; this.listeners = []; this.ov = {};
    for (const k in graph.overlays || {}) this.ov[k] = { t: 0, wait: this._wait(graph.overlays[k]), on: !!graph.overlays[k].loop };
  }
  _wait(o) { return o.every ? o.every[0] + this.rand() * (o.every[1] - o.every[0]) : 0; }
  on(fn) { this.listeners.push(fn); return this; }
  _emit(type, data) { for (const f of this.listeners) f(type, data); }
  _anim(s) { return this.rig.def.anims[this.g.states[s].anim]; }
  /** Request a state. Returns false if refused by priority/interrupt rules. */
  go(target, { force = false } = {}) {
    const cur = this.g.states[this.state], tgt = this.g.states[target];
    if (!tgt) throw new Error('unknown state ' + target);
    if (target === this.state && !this.queue.length) return true;
    if (!force && cur.interruptible === false && (tgt.priority || 0) <= (cur.priority || 0)) { this.queue = [target]; return false; }
    const route = (this.g.paths && this.g.paths[this.state + '>' + target]) || [target];
    this.queue = route.slice(1);
    this._enter(route[0]);
    return true;
  }
  _enter(s) {
    this.prev = { state: this.state, t: this.t };
    this.fadeT = this.g.states[s].fade ?? this.g.fade ?? 0.15;
    this.fadeLeft = this.fadeT;
    this.state = s; this.t = 0;
    this._emit('enter', s);
  }
  update(dt) {
    const a = this._anim(this.state), st = this.g.states[this.state];
    const before = this.t;
    this.t += dt * this.speed * (st.speed || 1);
    for (const [u, name] of a.events || []) { const b0 = before / a.dur, b1 = this.t / a.dur; const k0 = Math.floor(b0 - u), k1 = Math.floor(b1 - u); if (k1 > k0 && (a.loop || k1 === 0)) this._emit('event', name); }
    if (this.fadeLeft > 0) this.fadeLeft -= dt;
    if (!a.loop && this.t >= a.dur) {
      this._emit('complete', this.state);
      const nxt = this.queue.length ? this.queue.shift() : st.next;
      if (nxt) this._enter(nxt); else this.t = a.dur;
    } else if (a.loop && this.queue.length && !st.hold) {
      this._enter(this.queue.shift());
    }
    for (const k in this.ov) {
      const o = this.ov[k], cfg = this.g.overlays[k], oa = this.rig.def.anims[cfg.anim];
      if (cfg.loop) { o.t += dt; continue; }
      if (o.on) { o.t += dt; if (o.t >= oa.dur) { o.on = false; o.wait = this._wait(cfg); } } else { o.wait -= dt; if (o.wait <= 0) { o.on = true; o.t = 0; } }
    }
  }
  _layers(state, t) {
    const L = [{ anim: this.g.states[state].anim, t }];
    const block = this.g.states[state].noOverlay || [];
    for (const k in this.ov) { const o = this.ov[k]; if (o.on && !block.includes(k)) L.push({ anim: this.g.overlays[k].anim, t: o.t }); }
    return L;
  }
  pose() {
    const cur = this.rig.pose(this._layers(this.state, this.t), this.stage);
    if (this.prev && this.fadeLeft > 0 && this.fadeT > 0) {
      const old = this.rig.pose(this._layers(this.prev.state, this.prev.t), this.stage);
      // 그림 세트가 바뀌는 플래그(pose)가 서로 다르면 섞지 않는다 — 섞으면 한쪽 자세의 뼈대에 다른 쪽 그림이 얹혀 어긋나 보인다
      if ((old.flags.pose || 'stand') !== (cur.flags.pose || 'stand')) return cur;
      return Rig.mix(old, cur, EASE.sine(1 - this.fadeLeft / this.fadeT));
    }
    return cur;
  }
}
