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
const merge = (...o) => { const ch = {}, flags = {}; for (const x of o) { if (!x) continue; for (const k in x.ch || {}) ch[k] = (ch[k] || 0) + x.ch[k]; Object.assign(flags, x.flags || {}); } return { ch, flags }; };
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
