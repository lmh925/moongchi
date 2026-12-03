"""👒 아이템을 강아지 그림에 얹은 미리 보기 (wear_preview.mjs 계산 그대로)
  python3 tools/art/wear_preview.py <출력.jpg> <견종> <프레임...>   → 아이템마다 한 칸, 프레임마다 한 줄"""
import json, subprocess, sys, math
from PIL import Image, ImageDraw
ROOT = 'apps/meongmung/public/'
out, breed, frames = sys.argv[1], sys.argv[2], sys.argv[3:]
data = json.loads(subprocess.check_output(['node', '--experimental-strip-types', '--no-warnings', 'tools/art/wear_preview.mjs', breed, *frames]))
T = 150
ids = sorted({i for f in data.values() for i in f})
rows = []
for fr in frames:
    base = Image.open(f'{ROOT}assets/dogs/{breed}/{fr}.webp').convert('RGBA')
    row = Image.new('RGB', (T * len(ids), T + 16), 'white')
    for k, id in enumerate(ids):
        p = data.get(fr, {}).get(id)
        pad = 120
        im = Image.new('RGBA', (base.width + pad * 2, base.height + pad * 2)); im.alpha_composite(base, (pad, pad))
        if p and __import__('os').path.exists(ROOT + p['url']):
            it = Image.open(ROOT + p['url']).convert('RGBA')
            w = p['w']; h = w * it.height / it.width
            it = it.resize((max(1, round(w)), max(1, round(h))), Image.LANCZOS)
            if p['flip']: it = it.transpose(Image.FLIP_LEFT_RIGHT)
            it = it.rotate(-math.degrees(p['rot']), expand=True, resample=Image.BICUBIC)
            im.alpha_composite(it, (round(p['x'] - it.width / 2) + pad, round(p['y'] - it.height / 2) + pad))
        im = im.crop(im.getbbox())
        bg = Image.new('RGBA', im.size, 'white'); bg.alpha_composite(im)
        bg.thumbnail((T, T)); row.paste(bg.convert('RGB'), (k * T, 0))
        ImageDraw.Draw(row).text((k * T + 3, T + 2), id[:22], fill='black')
    rows.append(row)
W = max(r.width for r in rows); sheet = Image.new('RGB', (W, sum(r.height for r in rows)), 'white'); y = 0
for r in rows: sheet.paste(r, (0, y)); y += r.height
# 너무 길면 두 줄로 접어요
if sheet.width > 3000:
    half = math.ceil(len(ids) / 2) * T
    a = sheet.crop((0, 0, half, sheet.height)); b = sheet.crop((half, 0, sheet.width, sheet.height))
    s2 = Image.new('RGB', (half, sheet.height * 2), 'white'); s2.paste(a, (0, 0)); s2.paste(b, (0, sheet.height)); sheet = s2
sheet.save(out, quality=85)
