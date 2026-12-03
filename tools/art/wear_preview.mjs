// 👒 옷 아이템 미리 보기 자료: wear.ts 의 자리 맞춤 값과 계산을 그대로 써서, 견종·프레임별 아이템 위치를 JSON 으로 내보내요
//   node --experimental-strip-types tools/art/wear_preview.mjs <견종> <프레임...> > out.json   (python wear_preview.py 가 그림으로 그려요)
import fs from 'node:fs';
import path from 'node:path';
import { imageSize } from './img_size.mjs';
const here = path.dirname(new URL(import.meta.url).pathname);
const app = path.resolve(here, '../../apps/meongmung');
const mod = await import(`${app}/src/game/wear.ts`); // node --experimental-strip-types
const [breed, ...frames] = process.argv.slice(2);
const dogs = `${app}/public/assets/dogs`;
const wear = JSON.parse(fs.readFileSync(`${dogs}/${breed}/wear.json`, 'utf8'));
const res = {};
for (const fr of frames) {
  const f = wear.frames[fr]; if (!f) continue;
  res[fr] = {};
  for (const id of Object.keys(mod.WEAR_ART)) {
    const p = mod.placeWear(wear, f[0], f.slice(1), id, (v) => imageSize(`${app}/public/${mod.wearUrl(id, v)}`));
    if (p) res[fr][id] = { ...p, url: mod.wearUrl(id, p.v) };
  }
}
console.log(JSON.stringify(res));
