#!/usr/bin/env node
// game-art-toolkit CLI (MIT) — render, bake and screenshot without any local server.
//
//   gat svg <in.svg> <out.png> [--scale 2] [--bg #fff]
//   gat sheet <rig.js> <out.png> [--style A] [--anims idle,walk] [--frames 8] [--cell 1] [--stage puppy] [--bg #f3e7d3] [--labels]
//   gat bake <rig.js> <outDir> [--style A] [--anims a,b] [--fps 12] [--scale 0.5] [--stage adult] [--wobble 1.2]
//        → <name>_<style>.png sprite sheet + .json atlas (Phaser/TexturePacker "frames" hash) + anims meta
//   gat shot <root> <page.html> <out.png> [--w 390 --h 844 --dpr 2 --wait 500 --full] [--clicks sel1,sel2] [--eval "js"]
//        → serves <root> from disk through request interception (no port is opened)
//   gat frames <root> <page.html> <outDir> --n 12 --dt 80 [--w --h --dpr] → n screenshots dt ms apart (motion review)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
function loadPlaywright() {
  for (const id of ['playwright', 'playwright-core', '/opt/node22/lib/node_modules/playwright']) { try { return require(id); } catch {} }
  try { return createRequire(process.cwd() + '/')('playwright'); } catch {}
  console.error('playwright not found. Install once:  npm i -g playwright && npx playwright install chromium'); process.exit(2);
}
const args = process.argv.slice(2), cmd = args.shift();
const pos = [], opt = {};
for (let i = 0; i < args.length; i++) { const a = args[i]; if (a.startsWith('--')) { const k = a.slice(2); opt[k] = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : true; } else pos.push(a); }
const num = (k, d) => (opt[k] == null ? d : +opt[k]);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.json': 'application/json; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };

async function browser() { const { chromium } = loadPlaywright(); return chromium.launch(); }
async function pageFor(b, root, o = {}) {
  const p = await b.newPage({ viewport: { width: o.w || 800, height: o.h || 600 }, deviceScaleFactor: o.dpr || 1 });
  if (root) {
    const R = path.resolve(root);
    await p.route('http://app.local/**', (r) => {
      const f = path.join(R, decodeURIComponent(new URL(r.request().url()).pathname));
      if (!f.startsWith(R) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: 'not found' });
      r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' });
    });
  }
  p.on('pageerror', (e) => console.error('[pageerror]', e.message));
  p.on('console', (m) => { if (m.type() === 'error') console.error('[console]', m.text()); });
  return p;
}
const loadRig = async (f) => { const m = await import(pathToFileURL(path.resolve(f)).href + '?t=' + Date.now()); const { Rig } = await import('../runtime/rig.js'); return new Rig(m.default || m.rig); };
const styles = async () => (await import('../runtime/styles.js'));

async function shotHTML(html, out, w, h, o = {}) {
  if (o.bg === 'transparent' || o.bg === 'none') o = { ...o, bg: null };
  const b = await browser(); const p = await pageFor(b, null, { w, h, dpr: o.dpr || 1 });
  await p.setContent(`<!doctype html><html><body style="margin:0;background:${o.bg || 'transparent'}">${html}</body></html>`);
  await p.waitForTimeout(50);
  await p.screenshot({ path: out, omitBackground: !o.bg, clip: { x: 0, y: 0, width: w, height: h } });
  await b.close();
}

const cmds = {
  async svg() {
    const [inp, out] = pos; const svg = fs.readFileSync(inp, 'utf8'); const s = num('scale', 1);
    const m = svg.match(/viewBox="([\d.\s-]+)"/); const wm = svg.match(/<svg[^>]*\swidth="([\d.]+)"/), hm = svg.match(/<svg[^>]*\sheight="([\d.]+)"/);
    const vb = m ? m[1].trim().split(/\s+/).map(Number) : [0, 0, +wm[1], +hm[1]];
    const w = Math.round((wm ? +wm[1] : vb[2]) * s), h = Math.round((hm ? +hm[1] : vb[3]) * s);
    const sized = svg.replace(/<svg/, `<svg style="display:block;width:${w}px;height:${h}px"`);
    await shotHTML(sized, out, w, h, { bg: opt.bg }); console.log(out, w + 'x' + h);
  },

  // Contact sheet: one row per animation, N evenly spaced frames. For LOOKING at poses, not for the game.
  async sheet() {
    const [rf, out] = pos; const rig = await loadRig(rf); const S = await styles();
    const tag = opt.style || 'A', st = S.STYLES[tag] || {}, n = num('frames', 8), c = num('cell', 1);
    const [w, h] = rig.def.size; const names = opt.anims ? opt.anims.split(',') : Object.keys(rig.def.anims);
    let html = `<style>.r{display:flex;align-items:center}.l{font:14px sans-serif;width:110px;color:#5a3a2e;padding-left:8px}.c{position:relative}.gl{position:absolute;left:0;right:0;top:${rig.def.ground * c}px;border-top:1px dashed #d08080}</style>`;
    let rows = 0;
    const row = (label, poses) => { rows++; html += `<div class="r">${opt.labels ? `<div class="l">${label}</div>` : ''}${poses.map((p, i) => `<div class="c">${rig.toSVG(p, { style: st, styleTag: tag, scale: c, uid: rows + '_' + i + '_', defs: S.wobbleDefs(st), filter: st.wobble ? 'wob' : null })}${opt.ground ? '<div class="gl"></div>' : ''}</div>`).join('')}</div>`; };
    if (!opt.anims || opt.rest) row('rest', [rig.rest(opt.stage)]);
    for (const a of names) row(a, Array.from({ length: n }, (_, i) => rig.pose([{ anim: a, u: rig.def.anims[a].loop ? i / n : i / (n - 1) }], opt.stage)));
    const W = (opt.labels ? 110 : 0) + w * c * n, H = h * c * rows;
    await shotHTML(html, out, Math.round(W), Math.round(H), { bg: opt.bg || '#f3e7d3' }); console.log(out, W + 'x' + H);
  },

  async bake() {
    const [rf, dir] = pos; const rig = await loadRig(rf); const S = await styles();
    const tag = opt.style || 'A', st = S.STYLES[tag] || {}, fps = num('fps', 12), s = num('scale', 0.5);
    const [w, h] = rig.def.size, cw = Math.round(w * s), chh = Math.round(h * s);
    const names = opt.anims ? opt.anims.split(',') : Object.keys(rig.def.anims);
    fs.mkdirSync(dir, { recursive: true });
    const frames = {}, anims = {}; let html = '', i = 0; const cols = num('cols', 8);
    for (const a of names) {
      const A = rig.def.anims[a], n = Math.max(1, Math.round(A.dur * fps)); anims[a] = { frames: [], fps, loop: !!A.loop, events: A.events || [] };
      for (let f = 0; f < n; f++, i++) {
        const u = A.loop ? f / n : n === 1 ? 0 : f / (n - 1), key = `${a}_${String(f).padStart(2, '0')}`;
        const x = (i % cols) * cw, y = Math.floor(i / cols) * chh;
        html += `<div style="position:absolute;left:${x}px;top:${y}px;width:${cw}px;height:${chh}px;overflow:hidden">${rig.toSVG(rig.pose([{ anim: a, u }], opt.stage), { style: st, styleTag: tag, scale: s, uid: i + '_', defs: S.wobbleDefs(st, i), filter: st.wobble ? 'wob' : null })}</div>`;
        frames[key] = { frame: { x, y, w: cw, h: chh }, sourceSize: { w: cw, h: chh }, pivot: { x: 0.5, y: +(rig.def.ground / h).toFixed(4) } };
        anims[a].frames.push(key);
      }
    }
    const W = cols * cw, H = Math.ceil(i / cols) * chh, base = `${rig.def.name}_${tag}${opt.stage ? '_' + opt.stage : ''}`;
    await shotHTML(html, path.join(dir, base + '.png'), W, H, {});
    fs.writeFileSync(path.join(dir, base + '.json'), JSON.stringify({ frames, anims, meta: { image: base + '.png', size: { w: W, h: H }, scale: s, cell: { w: cw, h: chh }, ground: Math.round(rig.def.ground * s), generator: 'game-art-toolkit' } }));
    console.log(`${base}.png ${W}x${H}, ${i} frames, ${names.length} anims`);
  },

  async shot() {
    const [root, page, out] = pos; const b = await browser();
    const p = await pageFor(b, root, { w: num('w', 390), h: num('h', 844), dpr: num('dpr', 2) });
    await p.goto('http://app.local/' + page); await p.waitForTimeout(num('wait', 500));
    if (opt.eval) await p.evaluate(opt.eval);
    for (const sel of opt.clicks ? opt.clicks.split(',') : []) { await p.click(sel); await p.waitForTimeout(250); }
    await p.screenshot({ path: out, fullPage: !!opt.full }); await b.close(); console.log(out);
  },

  async frames() {
    const [root, page, dir] = pos; fs.mkdirSync(dir, { recursive: true }); const b = await browser();
    const p = await pageFor(b, root, { w: num('w', 390), h: num('h', 844), dpr: num('dpr', 1) });
    await p.goto('http://app.local/' + page); await p.waitForTimeout(num('wait', 500));
    if (opt.eval) await p.evaluate(opt.eval);
    for (let i = 0; i < num('n', 12); i++) { await p.screenshot({ path: path.join(dir, `f${String(i).padStart(2, '0')}.png`) }); await p.waitForTimeout(num('dt', 80)); }
    await b.close(); console.log(dir);
  },
};
if (!cmds[cmd]) { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 14).join('\n')); process.exit(cmd ? 1 : 0); }
cmds[cmd]().catch((e) => { console.error(e); process.exit(1); });
