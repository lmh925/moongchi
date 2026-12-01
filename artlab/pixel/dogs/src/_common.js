// Shared helpers for the pixel rigs.
import fs from 'node:fs';
const pal = JSON.parse(fs.readFileSync(new URL('../palette.json', import.meta.url), 'utf8'));
export const PAL = pal.colors;
export const OVAL = (cx, cy, rx, ry) => `M ${cx - rx} ${cy} C ${cx - rx} ${cy - ry * 1.33}, ${cx + rx} ${cy - ry * 1.33}, ${cx + rx} ${cy} C ${cx + rx} ${cy + ry * 1.33}, ${cx - rx} ${cy + ry * 1.33}, ${cx - rx} ${cy} Z`;
export const std = {};
/** Load hand-authored ASCII grids from grids/<file>.txt. Sections start with "# name"; returns {name:[rows]}. */
export function grids(file) {
  const out = {}; let cur = null;
  for (const ln of fs.readFileSync(new URL('./grids/' + file + '.txt', import.meta.url), 'utf8').split('\n')) {
    if (ln.startsWith('# ')) { cur = ln.slice(2).trim().split(/\s+/)[0]; out[cur] = []; } else if (ln.startsWith('//') || !ln.length) continue; else if (cur) out[cur].push(ln);
  }
  for (const k in out) { const w = out[k][0].length; out[k].forEach((r, i) => { if (r.length !== w) throw new Error(`${file}:${k} row ${i} has width ${r.length}, expected ${w}`); }); }
  return out;
}

const inout = (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));
/** One leg of a pixel walk: planted for `duty` of the cycle (paw sweeps back at constant speed), lifted exactly 1px in swing. */
export function gait(i, n, phase, swing, U, duty = 0.625) {
  const u = (((i / n + phase) % 1) + 1) % 1;
  if (u < duty - 1e-9) return { r: +(-swing + (2 * swing * u) / duty).toFixed(2), y: 0 };
  const e = (u - duty) / (1 - duty);
  return { r: +(swing - 2 * swing * inout(e)).toFixed(2), y: Math.sin(Math.PI * e) > 0.5 ? -U : 0 };
}
const isS = (k) => /\.s[xy]?$/.test(k);
export const merge = (...o) => { const ch = {}, flags = {}; for (const x of o) { if (!x) continue; for (const k in x.ch || {}) ch[k] = isS(k) ? (ch[k] == null ? 1 : ch[k]) * x.ch[k] : (ch[k] || 0) + x.ch[k]; Object.assign(flags, x.flags || {}); } return { ch, flags }; };
const LEGS = ['legNH', 'legNF', 'legFH', 'legFF'];

/**
 * Standard pose-to-pose animation set shared by all pixel dogs. Offsets are whole pixels (multiples of U) so a part that
 * only translates is rasterised identically in every frame. c = per-breed config:
 *   swing (deg), phases {leg:phase}, tailWag (deg), tailIdle (deg), sit/lie/crouch/lieUp: {ch, flags} pose presets,
 *   breath: body channel deltas for the inhale frame of sleep, extra(anim, i) → {ch, flags} per-frame additions.
 */
export function stdFrames(U, c = {}) {
  const S = c.swing ?? 20, ph = c.phases || { legNH: 0, legNF: 0.75, legFH: 0.5, legFF: 0.25 }, wag = c.tailWag ?? 24, ti = c.tailIdle ?? 8;
  const X = (a, i) => (c.extra ? c.extra(a, i, U) : null);
  const idle = [0, 1, 2, 3].map((i) => merge({ ch: { 'head.y': i >= 2 ? U : 0, 'tail.r': [0, -ti, 0, ti][i] } }, X('idle', i)));
  const walk = Array.from({ length: 8 }, (_, i) => {
    const bob = i % 4 === 1 ? U : 0, ch = { 'body.y': bob, 'head.y': (i % 4 === 2 ? U : 0) - bob, 'tail.r': [ti, 0, -ti, 0][i % 4] };
    for (const l of LEGS) { const g = gait(i, 8, ph[l], S, U); ch[l + '.r'] = g.r; ch[l + '.y'] = g.y - bob; }
    return merge({ ch }, X('walk', i));
  });
  const happy = [0, 1, 2, 3].map((i) => merge({ ch: { 'head.y': i % 2 ? -U : 0, 'tail.r': [-wag, 0, wag, 0][i] }, flags: { eyes: 'happy', mouth: 'open' } }, X('happy', i)));
  const sit = c.sit || {}, lie = c.lie || {}, crouch = c.crouch || {};
  const sit_down = [merge(crouch, X('sit_down', 0)), merge(sit, { ch: { 'head.y': U } }, X('sit_down', 1)), merge(sit, X('sit_down', 2))];
  const sit_idle = [0, 1, 2, 3].map((i) => merge(sit, { ch: { 'head.y': i >= 2 ? U : 0, 'tail.r': [0, -ti, 0, ti][i] } }, X('sit_idle', i)));
  const lie_down = [merge(crouch, { ch: { 'head.y': 2 * U } }, X('lie_down', 0)), merge(lie, c.lieUp, X('lie_down', 1)), merge(lie, { flags: { eyes: 'closed' } }, X('lie_down', 2))];
  const sleep = [0, 1, 2, 3].map((i) => merge(lie, { flags: { eyes: 'closed' } }, i === 1 || i === 2 ? { ch: c.breath || {} } : null, { ch: { 'head.y': i >= 2 ? -U : 0 } }, X('sleep', i)));
  return {
    idle: { fps: 4, loop: true, frames: idle },
    walk: { fps: 12, loop: true, frames: walk },
    blink: { fps: 8, loop: false, frames: [merge({ flags: { eyes: 'closed' } }, X('blink', 0))] },
    happy: { fps: 10, loop: true, frames: happy },
    sit_down: { fps: 8, loop: false, frames: sit_down },
    sit_idle: { fps: 4, loop: true, frames: sit_idle },
    lie_down: { fps: 8, loop: false, frames: lie_down },
    sleep: { fps: 3, loop: true, frames: sleep },
  };
}


// ── vector rig → pixel rig ──────────────────────────────────────────────────────────────────
import { pathToFileURL } from 'node:url';
const { Rig } = await import(pathToFileURL('/home/user/game-art-toolkit/runtime/rig.js').href);
const FACE = /^(eye|mouth|tongue|nose|blush|shadow|brow._sad|tear)/;

/**
 * Derive a pixel rig from an A/B vector rig def (rigs/<breed>.js):
 *  - drops outline-only, style-B-only and face parts (the face is a pixel stamp), remaps fills to master-palette names,
 *  - keeps chosen stroke parts as ~1px shade lines (opt.strokes: {id|'*': paletteName}),
 *  - tags every part on the head subtree with hd:vec so a hand-pixelled head (hd:px) can replace it,
 *  - appends opt.parts (ramp-coloured clip shapes = pixel shading),
 *  - samples the rig's own sit / lie poses and feeds them to stdFrames.
 */
export function fromRig(base, opt) {
  const bones = base.bones, headTree = new Set();
  const under = (b) => { for (let x = b; x; x = bones[x].parent) if (x === 'head') return true; return false; };
  for (const b in bones) if (under(b)) headTree.add(b);
  const parts = [];
  for (const p of base.parts) {
    if (p.only || FACE.test(p.id) || (opt.drop && opt.drop.test(p.id))) continue;
    const q = { id: p.id, bone: p.bone, z: p.z, d: p.d, clip: p.clip };
    const stroke = !p.fill || p.fill === 'none';
    if (stroke) { const c = (opt.strokes || {})[p.id] || (opt.strokes || {})['*']; if (!c) continue; q.fill = 'none'; q.stroke = c; q.lw = 1; q.cap = 'butt'; }
    else { q.fill = opt.colors[p.fill] || p.fill; if (!PAL[q.fill]) throw new Error(`${base.name}: part ${p.id} fill ${p.fill} has no palette mapping`); }
    const v = [].concat(p.v || []);
    if (headTree.has(p.bone)) v.push('hd:vec');
    if (v.length) q.v = v;
    parts.push(q);
  }
  for (const p of opt.parts || []) parts.push(headTree.has(p.bone) ? { ...p, v: [].concat(p.v || [], 'hd:vec') } : p);
  const rig = new Rig(base);
  const sample = (a, u) => { if (!base.anims[a]) return null; const p = rig.pose([{ anim: a, u }]); const ch = {}; for (const k in p.ch) if (Math.abs(p.ch[k] - (isS(k) ? 1 : 0)) > 1e-3 && !/^(ear|topknot|muzzle|jaw)/.test(k) && k !== 'head.r') ch[k] = +p.ch[k].toFixed(2); return { ch, flags: { pose: p.flags.pose } }; };
  const sit = sample('sit_idle', 0), lie = sample('sleep_idle', 0) || sample('lie_idle', 0);
  const [vx, vy, vw] = opt.view;
  return {
    name: base.name, label: base.label, size: base.size, ground: base.ground, palette: PAL, bones, parts,
    flags: { ...base.flags, hd: 'px' },
    px: {
      view: { default: opt.view, ...(opt.views || {}) }, lw: opt.lw, anchors: { headO: ['head', ...bones.head.p], ...(opt.anchors || {}) }, stamps: opt.stamps, patches: opt.patches,
      frames: (U) => ({
        hero: { fps: 1, frames: [{}] },
        ...stdFrames(U, { sit, lie, crouch: sample('sit_down', 0.45) || {}, lieUp: opt.lieUp ? opt.lieUp(U) : null, ...(opt.anim ? opt.anim(U, { sit, lie }) : {}) }),
      }),
    },
  };
}
