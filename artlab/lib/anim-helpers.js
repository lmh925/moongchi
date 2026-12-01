// Helpers for authoring animation tracks procedurally (MIT).
import { EASE } from './rig.js';

/** Sample fn(u) at n+1 points → linear keys. Use for cyclic motion with phase offsets. */
export const keys = (fn, n = 16) => Array.from({ length: n + 1 }, (_, i) => [i / n, +fn(i / n).toFixed(3), 'linear']);
export const wrap = (u) => ((u % 1) + 1) % 1;
export const wave = (amp, phase = 0, freq = 1, bias = 0) => keys((u) => bias + amp * Math.sin(2 * Math.PI * (u * freq + phase)), 16 * Math.max(1, Math.round(freq)));

/**
 * One leg of a walk/run cycle for a side-view character FACING RIGHT (forward = negative rotation).
 * phase 0..1 shifts the leg in the cycle; duty = fraction of the cycle the paw is planted.
 * During stance the paw travels back at constant speed (so it does not slide when the body moves at
 * stride/duty per cycle); during swing it lifts and reaches forward with ease-in-out.
 */
export function legCycle(phase, { swing = 20, lift = 8, duty = 0.6, n = 24 } = {}) {
  const r = (u0) => { const u = wrap(u0 + phase); if (u < duty) return -swing + (2 * swing * u) / duty; return swing - 2 * swing * EASE.inout((u - duty) / (1 - duty)); };
  const y = (u0) => { const u = wrap(u0 + phase); return u < duty ? 0 : -lift * Math.sin((Math.PI * (u - duty)) / (1 - duty)); };
  return { r: keys(r, n), y: keys(y, n) };
}

/** Merge {bone:{channel:keys}} maps into a flat tracks object {'bone.channel': keys}. */
export function tracks(map) {
  const out = {};
  for (const b in map) for (const c in map[b]) out[`${b}.${c}`] = map[b][c];
  return out;
}
/** Constant-value key list (hold a pose for a whole clip). */
export const hold = (v) => [[0, v], [1, v]];
