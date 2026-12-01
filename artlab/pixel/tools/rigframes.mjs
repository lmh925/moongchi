// rigframes — render explicit pose-to-pose frames of a puppet rig as FLAT hi-res cells for pixel conversion.
//
//   node rigframes.mjs <rig.pix.js> <out.png> --cell 64 [--factor 8] [--tag s64] [--cols 8] [--anims a,b] [--flags hd=vec,..]
//
// The rig file is a normal game-art-toolkit rig def plus a `px` block:
//   px: {
//     view: { 64:[x, y, w], 32:[...] }      square window of the rig canvas mapped onto one cell (per cell size)
//     anchors: { eyeN:['head', x, y] }      rest-pose points that follow a bone; exported per frame in cell pixels
//     frames: (U, cell) => ({ walk:{ fps, loop, frames:[ {ch:{'head.y':-U}, flags:{eyes:'open'}} ] } })
//                                           U = rig units per output pixel, so offsets can be whole pixels
//     lw: n                                 stroke-only parts are drawn n output pixels wide (default 0 = hidden)
//     stamps / patches / ...                any other keys are copied verbatim into the meta json
//   }
// Output: <out.png> (cells of cell*factor px, crisp edges, no outline) + <out>.json
//   { cell, factor, cols, ground, U, frames:[{anim,i,col,row,flags,anchors}], anims:{name:{fps,loop,n}}, px:{...} }
// No server is started; Chromium rasterises an in-memory page.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
function loadPlaywright() {
  for (const id of ['playwright', 'playwright-core', '/opt/node22/lib/node_modules/playwright']) { try { return require(id); } catch {} }
  console.error('playwright not found'); process.exit(2);
}
const args = process.argv.slice(2), pos = [], opt = {};
for (let i = 0; i < args.length; i++) { const a = args[i]; if (a.startsWith('--')) { const k = a.slice(2); opt[k] = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : true; } else pos.push(a); }
if (pos.length < 2) { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(0, 15).join('\n')); process.exit(0); }
const [rigFile, out] = pos;
const cell = +(opt.cell || 64), factor = +(opt.factor || 8), cols = +(opt.cols || 8), tag = opt.tag || 's' + cell;
const RIGLIB = opt.riglib || '/home/user/game-art-toolkit/runtime/rig.js';

const mod = await import(pathToFileURL(path.resolve(rigFile)).href + '?t=' + Date.now());
const def = mod.default; const { Rig } = await import(pathToFileURL(RIGLIB).href);
const px = def.px;
// `vv:['pose:stand','pose:sit']` on a part = visible when ANY listed flag matches (the runtime's `v` only takes one).
const okVV = (p, flags) => !p.vv || p.vv.some((s) => { const [k, v] = s.split(':'); return flags[k] === v; });
const rigCache = new Map();
const rigFor = (flags) => { const key = def.parts.map((p) => (okVV(p, flags) ? 1 : 0)).join(''); if (!rigCache.has(key)) rigCache.set(key, new Rig({ ...def, parts: def.parts.filter((p) => okVV(p, flags)) })); return rigCache.get(key); };
const forced = Object.fromEntries((opt.flags ? opt.flags.split(',') : []).map((s) => s.split('=')));
const view = px.view[cell] || px.view.default; if (!view) throw new Error('no px.view for cell ' + cell);
const [vx, vy, vw] = view, U = vw / cell, H = cell * factor;
const all = px.frames(U, cell, tag);
const names = opt.anims ? opt.anims.split(',') : Object.keys(all);
const frames = [], anims = {}; let html = '', n = 0;
for (const a of names) {
  const A = all[a]; if (!A) throw new Error('unknown anim ' + a);
  anims[a] = { fps: A.fps || 8, loop: A.loop !== false, n: A.frames.length };
  A.frames.forEach((f, i) => {
    const flags = { ...(def.flags || {}), ...(f.flags || {}), ...forced }, rig = rigFor(flags);
    const pose = rig.rest(opt.stage);
    Object.assign(pose.ch, px.base ? px.base(U, cell, tag) : {}, f.ch || {}); Object.assign(pose.flags, flags);
    let svg = rig.toSVG(pose, { style: { lw: (px.lw || 0) * U, outline: false }, styleTag: tag, uid: 'f' + n + '_' });
    svg = svg.replace(/width="[\d.]+" height="[\d.]+" viewBox="[^"]+"/, `width="${H}" height="${H}" viewBox="${vx} ${vy} ${vw} ${vw}" shape-rendering="crispEdges"`);
    const col = n % cols, row = Math.floor(n / cols);
    html += `<div style="position:absolute;left:${col * H}px;top:${row * H}px;width:${H}px;height:${H}px;overflow:hidden">${svg}</div>`;
    const M = rig.matrices(pose), anchors = {};
    for (const k in px.anchors || {}) { const [b, x, y] = px.anchors[k], m = M[b]; anchors[k] = [+(((m[0] * x + m[2] * y + m[4]) - vx) / U).toFixed(3), +(((m[1] * x + m[3] * y + m[5]) - vy) / U).toFixed(3)]; }
    frames.push({ anim: a, i, col, row, flags: pose.flags, anchors, patch: f.patch });
    n++;
  });
}
const W = Math.min(cols, n) * H, HH = Math.ceil(n / cols) * H;
const { chromium } = loadPlaywright(); const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: W, height: HH }, deviceScaleFactor: 1 });
await p.setContent(`<!doctype html><html><body style="margin:0;background:transparent">${html}</body></html>`);
await p.waitForTimeout(50);
await p.screenshot({ path: out, omitBackground: true, clip: { x: 0, y: 0, width: W, height: HH } });
await b.close();
const extra = {}; for (const k in px) if (!['frames', 'view', 'anchors', 'base'].includes(k)) extra[k] = typeof px[k] === 'function' ? px[k](U, cell, tag) : px[k];
fs.writeFileSync(out.replace(/\.png$/, '.json'), JSON.stringify({ name: def.name, cell, factor, cols, U, tag, ground: +((def.ground - vy) / U).toFixed(3), frames, anims, palette: def.palette, px: extra }));
console.log(out, `${W}x${HH}`, n, 'frames');
