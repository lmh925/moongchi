// 검수용 렌더 스크립트: node env/render.mjs room|asset|sheet …  (gat svg 로 PNG 변환)
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { roomSVG, roomDrawables, assetSVG, CATALOG } from './index.js';
import { Rig } from '../lib/rig.js'; import { STYLES, wobbleDefs } from '../lib/styles.js'; import corgi from '../rigs/corgi.js';
function dogSVG(style, x, y, anim) { const rig = new Rig(corgi), st = STYLES[style]; const pose = anim ? rig.pose([{ anim, u: 0.5 }]) : rig.rest(); const svg = rig.toSVG(pose, { style: st, styleTag: style, scale: 0.4, uid: 'dog' + x, defs: wobbleDefs(st), filter: 'wob' }); return svg.replace('<svg ', `<svg x="${x - 80}" y="${y - 136}" `).replace(/id="wob"/, `id="wob${x}"`).replace('url(#wob)', `url(#wob${x})`); }
const here = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(here, '..', 'out'), GAT = '/home/user/game-art-toolkit/scripts/gat.mjs';
const png = (svg, file, scale = 1, bg) => { const tmp = file.replace(/\.png$/, '.svg'); fs.writeFileSync(tmp, svg); execFileSync('node', [GAT, 'svg', tmp, file, '--scale', String(scale), ...(bg ? ['--bg', bg] : [])], { stdio: 'pipe' }); fs.unlinkSync(tmp); };
const inner = (svg) => svg; const [cmd, ...a] = process.argv.slice(2);
const flag = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
if (cmd === 'room') { // room <A|B> <day|night> <out.png> [--scale 1] [--wallpaper x] [--floor y] [--dog]
  const [style, t, file] = a; const o = { night: t === 'night', wallpaper: flag('wallpaper', 'default'), floor: flag('floor', 'default') }; let svg = roomSVG(style, o);
  const dog = flag('dog', '');
  if (dog) { const ds = roomDrawables(style, o); const dogs = dog.split(';').map((q) => { const [x, y, an] = q.split(','); return { depth: +y, svg: dogSVG(style, +x, +y, an), dog: 1 }; }); const all = [...ds.map((d) => ({ depth: d.depth, svg: d.svg.replace('<svg ', `<svg x="${d.x}" y="${d.y}" `) }))]; for (const g of dogs) { let i = all.findIndex((d) => d.depth > g.depth); all.splice(i < 0 ? all.length : i, 0, g); } svg = `<svg xmlns="http://www.w3.org/2000/svg" width="390" height="844" viewBox="0 0 390 844">${all.map((d) => d.svg).join('')}</svg>`; }
  png(svg, path.resolve(file), +flag('scale', 1));
} else if (cmd === 'asset') { // asset <id> <style> <variant|-> <out.png> [--scale 3]
  const [id, style, v, file] = a; const svg = assetSVG(id, style, v === '-' ? undefined : v); png(svg, path.resolve(file), +flag('scale', 3), flag('bg', '#EAD3AE'));
} else if (cmd === 'sheet') { // sheet <style> <out.png> [--only id,id] [--scale 2]
  const [style, file] = a; const only = flag('only', ''); const skip = new Set(['light_day', 'light_night', 'paper_grain', 'sun_patch']);
  const cells = []; for (const [id, c] of Object.entries(CATALOG)) { if (only ? !only.split(',').includes(id) : skip.has(id)) continue; for (const v of c.variants) { const svg = assetSVG(id, style, v); const w = +svg.match(/width="([\d.]+)"/)[1], h = +svg.match(/height="([\d.]+)"/)[1]; const k = Math.min(1, 300 / w, 250 / h); cells.push({ id, v, name: c.name, svg, w: w * k, h: h * k, k }); } }
  const CW = 1240; let x = 16, y = 16, rowH = 0, body = '';
  for (const c of cells) { const cw = Math.max(c.w, 96) + 16; if (x + cw > CW) { x = 16; y += rowH + 44; rowH = 0; }
    body += `<rect x="${x}" y="${y}" width="${cw - 8}" height="${c.h + 12}" rx="8" fill="${/cloud|outside/.test(c.id) ? '#DCEBEA' : '#F3E4C6'}"/><g transform="translate(${x + (cw - 8 - c.w) / 2} ${y + 6}) scale(${c.k})">${c.svg}</g><text x="${x + 2}" y="${y + c.h + 26}" font-family="sans-serif" font-size="11" fill="#5b3a2c">${c.id}:${c.v}</text><text x="${x + 2}" y="${y + c.h + 38}" font-family="sans-serif" font-size="10" fill="#9a7a66">${c.name}</text>`;
    x += cw; rowH = Math.max(rowH, c.h + 12); }
  const H = y + rowH + 50; png(`<svg xmlns="http://www.w3.org/2000/svg" width="${CW}" height="${H}" viewBox="0 0 ${CW} ${H}"><rect width="${CW}" height="${H}" fill="#FBF3E2"/><text x="16" y="${H - 8}" font-family="sans-serif" font-size="12" fill="#5b3a2c">멍뭉고치 env — style ${style}</text>${body}</svg>`, path.resolve(file), +flag('scale', 1));
}
