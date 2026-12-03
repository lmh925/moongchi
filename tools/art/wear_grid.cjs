// 👒 옷 아이템 미리 보기 (게임 코드 그대로): 견종 × 프레임 × 아이템을 한 장에 그려요
//   (앱 개발 서버가 켜져 있어야 해요: apps/meongmung 에서 npx vite --port 5179)
//   node tools/art/wear_grid.cjs <out.png> <견종,견종..> <프레임,프레임..> <아이템,아이템..> [칸 크기=200]
// 그리는 순서는 게임과 같아요: 아이템 뒤 조각 → 강아지 그림 → 아이템 앞 조각
const { chromium } = require('playwright');
const fs = require('fs');
const [out, breeds, frames, items, cell = '200'] = process.argv.slice(2);
const CROP = process.env.CROP === '1'; // 머리 둘레만 크게
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  p.on('pageerror', (e) => console.error(e.message));
  await p.goto('http://localhost:5179/assets/wear/crown_f.webp');
  const url = await p.evaluate(async ({ breeds, frames, items, cell, CROP }) => {
    const W = await import('/src/game/wear.ts');
    const CL = await import('/src/game/collar.ts');
    const load = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
    const rows = [];
    for (const breed of breeds) {
      const wear = await (await fetch(`/assets/dogs/${breed}/wear.json`)).json();
      const heads = { s: await load(`/assets/dogs/${breed}/head_neutral.webp`), f: await load(`/assets/dogs/${breed}/hf_neutral.webp`) };
      for (const fr of frames) {
        const f = wear.frames[fr]; const dog = await load(`/assets/dogs/${breed}/${fr}.webp`);
        if (!f || !dog) continue;
        const row = [];
        for (const id of items) {
          const pad = Math.round(dog.height * 0.25); const c = document.createElement('canvas'); c.width = dog.width; c.height = dog.height + pad;
          const g = c.getContext('2d'); g.fillStyle = '#f6ead8'; g.fillRect(0, 0, c.width, c.height); g.translate(0, pad);
          const v = f[0] === 's' ? 's' : 'f';
          if (CL.COLLARS[id]) { // 목걸이: 목에 칠하고 펜던트를 매달아요
            const col = CL.COLLARS[id]; const hv = f[0] === 's' ? 's' : 'f';
            const r = CL.paintCollar({ img: dog, head: heads[hv], m: f.slice(1) }, wear, f[0], col);
            g.drawImage(dog, 0, 0); g.drawImage(r.canvas, 0, 0, dog.width, dog.height);
            if (r.pend) {
              const art = await load(`/${W.wearUrl(id, 'f')}`); const pc = CL.pendantCanvas(art, col);
              const pw = r.pend.w; const ph = pw * pc.height / pc.width;
              g.drawImage(pc, r.pend.x - pw * r.pend.squash / 2, r.pend.y - ph * 0.08, pw * r.pend.squash, ph);
            }
            g.fillStyle = '#000'; g.font = '28px sans-serif'; g.fillText(`${breed} ${fr} ${id}`, 6, 30 - pad);
            row.push(c); continue;
          }
          const arts = { f: await load(`/${W.wearUrl(id, 'f')}`), s: await load(`/${W.wearUrl(id, 's')}`) };
          const p = arts[v] && W.placeWear(wear, f[0], f.slice(1), id, (u) => ({ w: arts[u].width, h: arts[u].height }));
          const art = p && arts[p.v];
          const hv = f[0] === 's' ? 's' : 'f'; const L = p && W.wearLayers(wear, hv, id, art, heads[hv]);
          const put = (im) => { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); const k = p.w / im.width; g.scale(p.flip ? -k : k, k); g.drawImage(im, -im.width / 2, -im.height / 2); g.restore(); };
          if (L) put(L.back);
          g.drawImage(dog, 0, 0);
          if (L) put(L.front);
          g.fillStyle = '#000'; g.font = '28px sans-serif'; g.fillText(`${breed} ${fr} ${id}`, 6, 30 - pad);
          if (CROP) { // 머리 그림 자리 둘레만 잘라요
            const [, a, b2, c2, d2, e2, f2] = f; const hd = heads[hv];
            const xs = [0, hd.width].flatMap((x) => [0, hd.height].map((y) => a * x + b2 * y + c2));
            const ys = [0, hd.width].flatMap((x) => [0, hd.height].map((y) => d2 * x + e2 * y + f2));
            const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys) + pad, y1 = Math.max(...ys) + pad;
            const m = (x1 - x0) * 0.35; const cc = document.createElement('canvas'); const W = x1 - x0 + 2 * m; cc.width = W; cc.height = W;
            cc.getContext('2d').drawImage(c, x0 - m, y0 - m - (W - (y1 - y0) - 2 * m) / 2 - m * 0.3, W, W, 0, 0, W, W);
            row.push(cc);
          } else row.push(c);
        }
        rows.push(row);
      }
    }
    const n = Math.max(...rows.map((r) => r.length));
    const out = document.createElement('canvas'); out.width = n * cell; out.height = rows.length * cell;
    const g = out.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, out.width, out.height);
    rows.forEach((r, y) => r.forEach((c, x) => { const k = Math.min(cell / c.width, cell / c.height); g.drawImage(c, x * cell, y * cell, c.width * k, c.height * k); }));
    return out.toDataURL('image/png');
  }, { breeds: breeds.split(','), frames: frames.split(','), items: items.split(','), cell: +cell, CROP });
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
  await b.close();
})();
