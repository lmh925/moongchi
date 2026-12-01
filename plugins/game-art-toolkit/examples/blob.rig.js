// Minimal rig used by the tests and as a format reference: a blob creature with ears that hops.
import { tracks, wave } from '../runtime/anim-helpers.js';
export default {
  name: 'blob', size: [400, 400], ground: 340,
  palette: { body: '#8FB1C4', bodyDark: '#6E93AB', eye: '#33262B', cheek: '#E8907A', shadow: '#5b3a2c' },
  bones: { root: { p: [200, 340] }, body: { p: [200, 340], parent: 'root' }, earL: { p: [160, 190], parent: 'body' }, earR: { p: [240, 190], parent: 'body' } },
  flags: { eyes: 'open' },
  parts: [
    { id: 'shadow', bone: 'root', z: -1, d: 'M 120 340 C 120 328, 280 328, 280 340 C 280 352, 120 352, 120 340 Z', fill: 'shadow', o: 0.15, line: false },
    { id: 'earL', bone: 'earL', g: 'b', d: 'M 142 200 C 128 160, 140 128, 158 120 C 176 140, 182 172, 178 200 Z', fill: 'body' },
    { id: 'earR', bone: 'earR', g: 'b', d: 'M 222 200 C 220 168, 228 138, 246 122 C 264 134, 270 166, 258 200 Z', fill: 'body' },
    { id: 'body', bone: 'body', g: 'b', d: 'M 110 270 C 108 212, 150 176, 202 176 C 256 176, 292 214, 290 272 C 288 318, 258 340, 200 340 C 140 340, 112 316, 110 270 Z', fill: 'body' },
    { id: 'shade', bone: 'body', g: 'b', clip: 'body', only: 'B', d: 'M 100 300 C 160 330, 250 326, 300 280 L 300 350 L 100 350 Z', fill: 'bodyDark', o: 0.6 },
    { id: 'eyeL', bone: 'body', z: 2, v: 'eyes:open', d: 'M 168 250 C 168 238, 182 238, 182 250 C 182 262, 168 262, 168 250 Z', fill: 'eye', line: false },
    { id: 'eyeR', bone: 'body', z: 2, v: 'eyes:open', d: 'M 220 250 C 220 238, 234 238, 234 250 C 234 262, 220 262, 220 250 Z', fill: 'eye', line: false },
    { id: 'blinkL', bone: 'body', z: 2, v: 'eyes:closed', d: 'M 166 252 C 172 258, 180 258, 184 252', fill: 'none', stroke: 'eye', lw: 0.8 },
    { id: 'blinkR', bone: 'body', z: 2, v: 'eyes:closed', d: 'M 218 252 C 224 258, 232 258, 236 252', fill: 'none', stroke: 'eye', lw: 0.8 },
    { id: 'cheek', bone: 'body', z: 2, d: 'M 140 276 C 140 268, 160 268, 160 276 C 160 284, 140 284, 140 276 Z', fill: 'cheek', o: 0.6, line: false },
  ],
  anims: {
    idle: { dur: 2, loop: true, tracks: tracks({ body: { sy: wave(0.02, 0, 1, 1) }, earL: { r: wave(2, 0.2) }, earR: { r: wave(2, 0.3) } }) },
    hop: { dur: 0.7, tracks: { 'body.sy': [[0, 1], [0.2, 0.82, 'out'], [0.45, 1.12, 'out'], [0.8, 0.9, 'in'], [1, 1, 'out']], 'body.sx': [[0, 1], [0.2, 1.14, 'out'], [0.45, 0.92, 'out'], [0.8, 1.08, 'in'], [1, 1, 'out']], 'body.y': [[0, 0], [0.2, 0], [0.5, -70, 'out'], [0.8, 0, 'in'], [1, 0]], 'earL.r': [[0, 0], [0.5, -14], [0.85, 12], [1, 0]], 'earR.r': [[0, 0], [0.5, 14], [0.85, -12], [1, 0]] }, flags: { eyes: [[0, 'open'], [0.75, 'closed'], [0.9, 'open']] }, events: [[0.8, 'land']] },
  },
};
