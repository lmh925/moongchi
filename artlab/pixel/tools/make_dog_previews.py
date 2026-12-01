#!/usr/bin/env python3
"""Builds the production sheets (pixel/dogs/<breed>.png + .json) and every preview board / GIF for the pixel dogs.
  python3 make_dog_previews.py            (run from anywhere; takes ~1 min)"""
import os, sys, json, shutil, tempfile
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import dogbuild, pxcraft as pc
DOGS = os.path.join(HERE, '..', 'dogs'); SRC = os.path.join(DOGS, 'src'); PREV = os.path.join(HERE, '..', '..', 'preview')
W = tempfile.mkdtemp(prefix='dogprev_')
BG, INK = '#F6E7CF', '#5B3A2C'
ANIMS = 'idle,walk,blink,happy,sit_down,sit_idle,lie_down,sleep'
def font(s):
    try: return ImageFont.load_default(size=s)
    except TypeError: return ImageFont.load_default()
def up(im, k): return im.resize((im.width * k, im.height * k), Image.NEAREST)
def fr(d, name, a, i): return Image.open(os.path.join(d, 'frames', f'{name}_{a}_{i}.png')).convert('RGBA')
def gif(path, frames, fps, by=4):
    ims = []
    for f in frames:
        b = Image.new('RGBA', (f.width * by, f.height * by), BG); b.alpha_composite(up(f, by)); ims.append(b.convert('P', palette=Image.ADAPTIVE, colors=64))
    ims[0].save(path, save_all=True, append_images=ims[1:], duration=int(1000 / fps), loop=0, disposal=2)

# 1. production sheets
prod = {}
for b in ('corgi', 'shiba', 'maltese'):
    d = os.path.join(W, b); dogbuild.build(os.path.join(SRC, b + '.pix.js'), 64, d, anims=ANIMS)
    shutil.copy(os.path.join(d, b + '.png'), os.path.join(DOGS, b + '.png'))
    meta = json.load(open(os.path.join(d, b + '.json'))); meta['image'] = b + '.png'; meta['facing'] = 'right'; meta['display_scale'] = 2
    meta['note'] = 'ground = y of the first empty row under the paws (sprite origin for placement). walk: 8 frames, paws planted 5 of 8 frames.'
    json.dump(meta, open(os.path.join(DOGS, b + '.json'), 'w'), indent=1); prod[b] = (d, meta)
    for a in ('walk', 'idle', 'happy', 'sleep', 'sit_idle'):
        gif(os.path.join(PREV, f'pixel_{b}_{a}.gif'), [fr(d, b, a, i) for i in range(meta['anims'][a]['frames'])], meta['anims'][a]['fps'])
    seq = [('sit_down', i) for i in range(3)] + [('sit_idle', i % 4) for i in range(8)] + [('sit_down', i) for i in (1, 0)] + [('idle', i % 4) for i in range(4)]
    gif(os.path.join(PREV, f'pixel_{b}_sit.gif'), [fr(d, b, a, i) for a, i in seq], 6)

# 2. all-breeds board (4x, labelled)
keys = [('idle', 0, 'idle'), ('walk', 1, 'walk 2/8'), ('walk', 5, 'walk 6/8'), ('blink', 0, 'blink'), ('happy', 1, 'happy'), ('sit_idle', 0, 'sit'), ('lie_down', 1, 'lie'), ('sleep', 1, 'sleep')]
k = 4; cw = 64 * k + 8
board = Image.new('RGBA', (90 + cw * len(keys), 40 + 3 * (64 * k + 30) + 150), BG); dr = ImageDraw.Draw(board)
dr.text((10, 8), 'Moongchi pixel dogs - 64x64 cells, 4x zoom (in game: 2x). Method M3: rig-derived body + hand-pixelled head.', fill=INK, font=font(16))
for r, b in enumerate(('corgi', 'shiba', 'maltese')):
    y = 40 + r * (64 * k + 30); dr.text((10, y + 110), b, fill=INK, font=font(18))
    for c, (a, i, lab) in enumerate(keys):
        x = 90 + c * cw; board.alpha_composite(up(fr(prod[b][0], b, a, i), k), (x, y)); dr.line([(x, y + 60 * k), (x + 64 * k, y + 60 * k)], fill='#D9B38C')
        dr.text((x + 4, y + 64 * k + 4), lab, fill=INK, font=font(13))
y = 40 + 3 * (64 * k + 30); dr.text((10, y + 50), 'real size\n(2x)', fill=INK, font=font(13))
x = 90
for b in ('corgi', 'shiba', 'maltese'):
    for a, i, _ in keys[:1] + keys[4:6] + keys[7:]:
        board.alpha_composite(up(fr(prod[b][0], b, a, i), 2), (x, y + 6)); x += 134
board.convert('RGB').save(os.path.join(PREV, 'pixel_dogs_sheet.png'))

# 3. walk strip with baseline guide (review aid)
strip = Image.new('RGBA', (8 * (64 * 4 + 4), 3 * (64 * 4 + 4)), BG); dr = ImageDraw.Draw(strip)
for r, b in enumerate(('corgi', 'shiba', 'maltese')):
    for i in range(8):
        x, y = i * 260, r * 260; strip.alpha_composite(up(fr(prod[b][0], b, 'walk', i), 4), (x, y)); dr.line([(x, y + 240), (x + 256, y + 240)], fill='#DC5050')
strip.convert('RGB').save(os.path.join(PREV, 'pixel_walk_strips.png'))

# 4. method study (corgi hero + 3 walk frames)
corgi = os.path.join(SRC, 'corgi.pix.js')
m = {}
m['raw'] = os.path.join(W, 'raw'); dogbuild.build(corgi, 64, m['raw'], anims='hero,walk', stage='raw', flags='hd=vec', quiet=True)
m['m2'] = os.path.join(W, 'm2'); dogbuild.build(corgi, 64, m['m2'], anims='hero,walk', stage='m2', flags='hd=vec', quiet=True)
m['m3'] = os.path.join(W, 'm3'); dogbuild.build(corgi, 64, m['m3'], anims='hero,hero_m1,walk', quiet=True)
rows = [('M0 baseline: rig -> downsample -> flat outline', 'raw', [('hero', 0), ('walk', 1), ('walk', 3), ('walk', 5)]),
        ('M2 hybrid: + shading shapes, face stamps, selective outline, AA', 'm2', [('hero', 0), ('walk', 1), ('walk', 3), ('walk', 5)]),
        ('M3 hybrid + hand patches: hand-pixelled head (anchored to head bone)', 'm3', [('hero', 0), ('walk', 1), ('walk', 3), ('walk', 5)]),
        ('M1 hand-authored ASCII grid: whole hero by hand (1 frame; every further frame = full redraw)', 'm3', [('hero_m1', 0)])]
k = 5; ms = Image.new('RGBA', (4 * (64 * k + 10) + 150, len(rows) * (64 * k + 34) + 10), BG); dr = ImageDraw.Draw(ms)
for r, (lab, key, fl) in enumerate(rows):
    y = r * (64 * k + 34) + 6; dr.text((8, y), lab, fill=INK, font=font(15))
    for c, (a, i) in enumerate(fl):
        im = fr(m[key], 'corgi', a, i); ms.alpha_composite(up(im, k), (c * (64 * k + 10) + 4, y + 22))
        if c == 0: ms.alpha_composite(up(im, 2), (4 * (64 * k + 10) + 10, y + 22 + 64 * k - 128))
ms.convert('RGB').save(os.path.join(PREV, 'pixel_method_study.png'))

# 5. resolution study
sizes = [(32, 'M1 (all by hand)', None), (48, 'M3 (hand head)', None), (64, 'M3 (hand head)', None), (96, 'M2 (stamps only)', 'hd=vec')]
res = {}
for c, _, fl in sizes:
    d = os.path.join(W, f'r{c}'); dogbuild.build(corgi, c, d, anims='hero', flags=fl, quiet=True); im = fr(d, 'corgi', 'hero', 0)
    bb = im.getbbox(); res[c] = (im, bb[2] - bb[0], bb[3] - bb[1], len(set(im.getdata())) - 1)
room = None
rp = os.path.join(PREV, 'pixel_room_day_2x.png')
if os.path.exists(rp): room = Image.open(rp).convert('RGBA')
colw = 400; H1 = 384
rs = Image.new('RGBA', (colw * 4 + 20, 60 + H1 + 70 + 200 + 30 + (460 if room else 0)), BG); dr = ImageDraw.Draw(rs)
dr.text((10, 8), 'Corgi resolution study - same design, each size authored for its own grid. Row 1: same on-screen height. Row 2: real display (2 CSS px per pixel).' + (' Row 3: in the 195x422 room at 2x.' if room else ''), fill=INK, font=font(14))
for n, (c, meth, _) in enumerate(sizes):
    im, bw, bh, nc = res[c]; x = 10 + n * colw; kk = H1 // c
    dr.text((x, 34), f'{c}x{c} cell - dog {bw}x{bh}px - {nc} colours - {meth}', fill=INK, font=font(13))
    rs.alpha_composite(up(im, kk), (x, 56))
    y2 = 56 + H1 + 20; dr.text((x, y2), f'2x = {c * 2} CSS px cell, dog {bw * 2}px wide = {bw * 200 // 390}% of a 390px screen', fill=INK, font=font(13))
    rs.alpha_composite(up(im, 2), (x, y2 + 22 + (192 - c * 2)))
    if room:
        y3 = y2 + 22 + 200 + 20; crop = room.crop((0, 430, 390, 844)).copy(); d2 = up(im, 2)
        bb = d2.getbbox(); crop.alpha_composite(d2, (195 - (bb[0] + bb[2]) // 2, 250 - bb[3])); rs.alpha_composite(crop, (x, y3))
rs.convert('RGB').save(os.path.join(PREV, 'pixel_resolution_study.png'))
for c in res: print(c, res[c][1:], )
shutil.rmtree(W)
print('done')
