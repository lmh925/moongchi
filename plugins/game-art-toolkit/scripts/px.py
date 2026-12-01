#!/usr/bin/env python3
# /// script
# requires-python = ">=3.9"
# dependencies = ["pillow>=10"]
# ///
"""game-art-toolkit pixel tools (MIT). Pure Pillow, no numpy.

  px.py grid <sprite.json> <out.png>            ASCII-grid sprite(s) → PNG (frames laid out in a row)
  px.py downsample <in.png> <out.png> --factor 8 [--palette pal.json|hex,hex] [--alpha 0.5]
                                                 hi-res flat render → true pixel art by per-cell majority vote
  px.py snap <in.png> <out.png> --palette ...    snap every pixel to the nearest palette colour (kills AA / stray colours)
  px.py outline <in.png> <out.png> [--color #5e3b3a] [--selective 0.55] [--inner]
                                                 1px outline; --selective darkens the neighbouring fill instead of one flat colour
  px.py clean <in.png> <out.png>                 remove orphan pixels (single pixels with no same-colour 4-neighbour)
  px.py lint <in.png> [--max-colors 24] [--cell WxH] [--json]
                                                 objective checks: colours, orphans, jaggies, AA/blur, banding, pillow shading, outline gaps
  px.py scale <in.png> <out.png> --by 6          integer nearest-neighbour upscale (for LOOKING at sprites)
  px.py sheet <outsheet.png> <f1.png> <f2.png>... [--cols 8] [--json atlas.json] [--names a,b,c]
  px.py gif <out.gif|out.webp> <f1.png>... [--ms 100] [--by 4]    (or: --sheet sheet.png --cell 64x64 [--row 0 --count 6])
  px.py silhouette <in.png> <out.png> [--color #2b1d1a]
  px.py palette <in.png>                         list colours by frequency
  px.py diff <a.png> <b.png> <out.png> [--by 4]  side-by-side A | B | changed pixels
  px.py ascii <in.png> [--box x,y,w,h]           exact text readback with rulers + legend (cheaper than looking at an image)
"""
import json, sys, os
from collections import Counter
from PIL import Image

def args():
    pos, opt, a = [], {}, sys.argv[2:]
    i = 0
    while i < len(a):
        if a[i].startswith('--'):
            k = a[i][2:]
            if i + 1 < len(a) and not a[i + 1].startswith('--'): opt[k] = a[i + 1]; i += 1
            else: opt[k] = True
        else: pos.append(a[i])
        i += 1
    return pos, opt

def hexrgb(h):
    h = h.lstrip('#')
    if len(h) == 3: h = ''.join(c * 2 for c in h)
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + ((int(h[6:8], 16),) if len(h) == 8 else (255,))

def load_palette(spec):
    if os.path.exists(spec):
        d = json.load(open(spec))
        vals = d.values() if isinstance(d, dict) else d
        return [hexrgb(v) for v in vals if isinstance(v, str) and v.startswith('#')]
    return [hexrgb(v) for v in spec.split(',')]

def nearest(c, pal):
    # redmean distance — closer to perception than plain RGB
    def dist(p):
        rm = (c[0] + p[0]) / 2; dr, dg, db = c[0] - p[0], c[1] - p[1], c[2] - p[2]
        return (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db
    return min(pal, key=dist)

def lum(c): return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]
def openi(p): return Image.open(p).convert('RGBA')
N4 = ((1, 0), (-1, 0), (0, 1), (0, -1))
N8 = N4 + ((1, 1), (-1, -1), (1, -1), (-1, 1))

def cmd_grid(pos, opt):
    spec = json.load(open(pos[0])); pal = {k: hexrgb(v) for k, v in spec['palette'].items()}
    pal.setdefault('.', (0, 0, 0, 0)); pal.setdefault(' ', (0, 0, 0, 0))
    frames = spec['frames']; names = list(frames)
    w = max(len(r) for f in frames.values() for r in f); h = max(len(f) for f in frames.values())
    img = Image.new('RGBA', (w * len(names), h), (0, 0, 0, 0)); px = img.load()
    for i, n in enumerate(names):
        for y, row in enumerate(frames[n]):
            for x, ch in enumerate(row):
                if ch not in pal: sys.exit(f'frame {n} row {y} col {x}: unknown palette key {ch!r}')
                px[i * w + x, y] = pal[ch]
    img.save(pos[1]); print(pos[1], f'{w}x{h} x{len(names)} frames')

def cmd_downsample(pos, opt):
    src = openi(pos[0]); f = int(opt.get('factor', 8)); thr = float(opt.get('alpha', 0.5))
    pal = load_palette(opt['palette']) if 'palette' in opt else None
    W, H = src.size[0] // f, src.size[1] // f; out = Image.new('RGBA', (W, H), (0, 0, 0, 0)); s, o = src.load(), out.load(); cache = {}
    for y in range(H):
        for x in range(W):
            cnt = Counter(); solid = 0
            for yy in range(y * f, y * f + f):
                for xx in range(x * f, x * f + f):
                    c = s[xx, yy]
                    if c[3] >= 128:
                        solid += 1
                        if pal:
                            k = c[:3]
                            if k not in cache: cache[k] = nearest(c, pal)
                            c = cache[k]
                        cnt[c[:3]] += 1
            if solid >= thr * f * f: o[x, y] = cnt.most_common(1)[0][0] + (255,)
    out.save(pos[1]); print(pos[1], f'{W}x{H}')

def cmd_snap(pos, opt):
    img = openi(pos[0]); pal = load_palette(opt['palette']); px = img.load(); cache = {}
    for y in range(img.size[1]):
        for x in range(img.size[0]):
            c = px[x, y]
            if c[3] < 128: px[x, y] = (0, 0, 0, 0); continue
            k = c[:3]
            if k not in cache: cache[k] = nearest(c, pal)[:3] + (255,)
            px[x, y] = cache[k]
    img.save(pos[1]); print(pos[1])

def cmd_outline(pos, opt):
    img = openi(pos[0]); W, H = img.size; src = img.load()
    out = Image.new('RGBA', (W + 2, H + 2), (0, 0, 0, 0)) if not opt.get('inner') else img.copy()
    off = 0 if opt.get('inner') else 1
    if off: out.paste(img, (1, 1))
    o = out.load(); col = hexrgb(opt.get('color', '#5e3b3a')); sel = float(opt['selective']) if 'selective' in opt else None
    get = lambda x, y: src[x, y] if 0 <= x < W and 0 <= y < H else (0, 0, 0, 0)
    for y in range(-off, H + off):
        for x in range(-off, W + off):
            here = get(x, y)
            if opt.get('inner'):
                if here[3] < 128: continue
                if any(get(x + dx, y + dy)[3] < 128 for dx, dy in N4):
                    o[x, y] = tuple(int(v * sel) for v in here[:3]) + (255,) if sel else col
            else:
                if here[3] >= 128: continue
                nb = [get(x + dx, y + dy) for dx, dy in N4]; nb = [c for c in nb if c[3] >= 128]
                if nb:
                    if sel: c = min(nb, key=lum); o[x + 1, y + 1] = tuple(int(v * sel) for v in c[:3]) + (255,)
                    else: o[x + 1, y + 1] = col
    out.save(pos[1]); print(pos[1], out.size)

def orphans(img):
    px = img.load(); W, H = img.size; res = []
    for y in range(H):
        for x in range(W):
            c = px[x, y]
            if c[3] < 128: continue
            same = sum(1 for dx, dy in N8 if 0 <= x + dx < W and 0 <= y + dy < H and px[x + dx, y + dy] == c)
            if same == 0: res.append((x, y))
    return res

def cmd_clean(pos, opt):
    img = openi(pos[0]); px = img.load(); W, H = img.size; n = 0
    for x, y in orphans(img):
        nb = Counter(px[x + dx, y + dy] for dx, dy in N4 if 0 <= x + dx < W and 0 <= y + dy < H)
        px[x, y] = nb.most_common(1)[0][0]; n += 1
    img.save(pos[1]); print(pos[1], f'{n} orphan pixels merged')

def cmd_lint(pos, opt):
    img = openi(pos[0]); px = img.load(); W, H = img.size; issues = []; info = {}
    cols = Counter(px[x, y] for y in range(H) for x in range(W))
    semi = sum(n for c, n in cols.items() if 0 < c[3] < 255); solid = {c: n for c, n in cols.items() if c[3] == 255}
    info['size'] = [W, H]; info['colors'] = len(solid); info['opaque_px'] = sum(solid.values())
    mx = int(opt.get('max-colors', 24))
    if semi: issues.append(('error', 'semi_transparent', f'{semi} semi-transparent pixels — AA/blur leaked in (render crisp or run snap)'))
    if len(solid) > mx: issues.append(('error', 'too_many_colors', f'{len(solid)} colours > {mx} — palette not controlled (gradient or resample artefacts?)'))
    rare = [c for c, n in solid.items() if n <= 2]
    if rare: issues.append(('warn', 'rare_colors', f'{len(rare)} colours used on ≤2 pixels: ' + ' '.join('#%02x%02x%02x' % c[:3] for c in rare[:8])))
    orp = orphans(img); info['orphans'] = len(orp)
    opaque = max(1, info['opaque_px'])
    if len(orp) > max(4, opaque * 0.004): issues.append(('warn', 'orphan_pixels', f'{len(orp)} isolated single pixels (noise unless deliberate eye glints/sparkles): {orp[:10]}'))
    # jaggies: along the silhouette, run lengths of a staircase should change monotonically; count runs that break the pattern (…3,1,3…)
    def edge_runs(horizontal):
        bad = 0; total = 0
        outer = range(H) if horizontal else range(W); inner_n = W if horizontal else H
        prev_edge = None; runs = []
        for a in outer:
            first = next((b for b in range(inner_n) if (px[b, a] if horizontal else px[a, b])[3] >= 128), None)
            if first is None: prev_edge = None; continue
            if prev_edge is not None: runs.append(first - prev_edge)
            prev_edge = first
        # compress into run lengths of equal steps
        seq = []
        for d in runs:
            if seq and seq[-1][0] == d: seq[-1][1] += 1
            else: seq.append([d, 1])
        for i in range(1, len(seq) - 1):
            total += 1
            if seq[i][0] == 0 and seq[i][1] == 1 and seq[i - 1][0] == seq[i + 1][0] != 0: bad += 1  # single-pixel flat inside a slope
        return bad, total
    jb = sum(edge_runs(h)[0] for h in (True, False)); info['jaggies'] = jb
    if jb > 3: issues.append(('warn', 'jaggies', f'{jb} irregular stair steps on the left/top silhouette — smooth curve run lengths (e.g. 1,1,2,3 not 1,3,1,2)'))
    # banding: two adjacent shade bands that hug each other with identical 1px-wide parallel edges for long runs
    band = 0
    for y in range(1, H - 1):
        run = 0
        for x in range(1, W - 1):
            c, u, d = px[x, y], px[x, y - 1], px[x, y + 1]
            if c[3] == 255 and u[3] == 255 and d[3] == 255 and c != u and c != d and u != d and lum(u) > lum(c) > lum(d) or (c[3] == 255 and u[3] == 255 and d[3] == 255 and c != u and c != d and u != d and lum(u) < lum(c) < lum(d)):
                run += 1
            else:
                if run >= 5: band += run
                run = 0
    info['banding_px'] = band
    if band > opaque * 0.02: issues.append(('warn', 'banding', f'{band}px of 1px-wide stacked shade bands — widen or break up the middle tone'))
    # pillow shading: darkest colours hug the whole silhouette at every side (shading follows outline instead of a light direction)
    interior = [(x, y) for y in range(1, H - 1) for x in range(1, W - 1) if px[x, y][3] == 255 and all(px[x + dx, y + dy][3] == 255 for dx, dy in N4)]
    if interior:
        xs = [p[0] for p in interior]; ys = [p[1] for p in interior]; cx = sum(xs) / len(xs); cy = sum(ys) / len(ys)
        quad = {k: [] for k in ('tl', 'br')}
        for x, y in interior:
            if x < cx and y < cy: quad['tl'].append(lum(px[x, y]))
            if x > cx and y > cy: quad['br'].append(lum(px[x, y]))
        if quad['tl'] and quad['br']:
            dl = sum(quad['tl']) / len(quad['tl']) - sum(quad['br']) / len(quad['br']); info['light_bias_tl_minus_br'] = round(dl, 1)
            if abs(dl) < 1.5 and len(solid) >= 6: issues.append(('info', 'no_light_direction', 'top-left and bottom-right are equally bright — check for pillow shading / missing light direction'))
    if 'cell' in opt:
        cw, ch = map(int, opt['cell'].split('x'))
        if W % cw or H % ch: issues.append(('error', 'sheet_size', f'{W}x{H} is not a multiple of cell {cw}x{ch}'))
        else:
            touching = 0; feet = []
            for fy in range(H // ch):
                for fx in range(W // cw):
                    box = img.crop((fx * cw, fy * ch, fx * cw + cw, fy * ch + ch)).getbbox()
                    if not box: continue
                    if box[0] == 0 or box[1] == 0 or box[2] == cw or box[3] == ch: touching += 1
                    feet.append(box[3])
            if touching: issues.append(('warn', 'frame_bleed', f'{touching} frames touch their cell edge (clipped or will bleed when packed)'))
            info['baseline_range'] = [min(feet), max(feet)] if feet else None
    res = {'file': pos[0], 'info': info, 'issues': [{'level': l, 'rule': r, 'msg': m} for l, r, m in issues]}
    if opt.get('json'): print(json.dumps(res))
    else:
        print(f"{pos[0]}  {W}x{H}  colours={info['colors']}  orphans={info['orphans']}  jaggies={info['jaggies']}  banding={band}")
        for l, r, m in issues: print(f'  [{l}] {r}: {m}')
        if not issues: print('  ok (objective checks only — still LOOK at the image)')
    sys.exit(1 if any(l == 'error' for l, _, _ in issues) else 0)

def cmd_scale(pos, opt):
    img = openi(pos[0]); k = int(opt.get('by', 4)); img.resize((img.size[0] * k, img.size[1] * k), Image.NEAREST).save(pos[1]); print(pos[1])

def cmd_sheet(pos, opt):
    out, files = pos[0], pos[1:]; ims = [openi(f) for f in files]; cw = max(i.size[0] for i in ims); ch = max(i.size[1] for i in ims)
    cols = int(opt.get('cols', 8)); rows = (len(ims) + cols - 1) // cols; sheet = Image.new('RGBA', (cw * min(cols, len(ims)), ch * rows), (0, 0, 0, 0))
    names = opt['names'].split(',') if 'names' in opt else [os.path.splitext(os.path.basename(f))[0] for f in files]; frames = {}
    for i, im in enumerate(ims):
        x, y = (i % cols) * cw, (i // cols) * ch; sheet.paste(im, (x + (cw - im.size[0]) // 2, y + ch - im.size[1])); frames[names[i]] = {'frame': {'x': x, 'y': y, 'w': cw, 'h': ch}}
    sheet.save(out)
    if 'json' in opt: json.dump({'frames': frames, 'meta': {'image': os.path.basename(out), 'size': {'w': sheet.size[0], 'h': sheet.size[1]}, 'cell': {'w': cw, 'h': ch}}}, open(opt['json'], 'w'))
    print(out, sheet.size, f'{len(ims)} frames')

def cmd_gif(pos, opt):
    out = pos[0]; k = int(opt.get('by', 4)); ms = int(opt.get('ms', 100))
    if 'sheet' in opt:
        sh = openi(opt['sheet']); cw, ch = map(int, opt['cell'].split('x')); row = int(opt.get('row', 0)); n = int(opt.get('count', sh.size[0] // cw)); st = int(opt.get('start', 0))
        ims = [sh.crop(((st + i) * cw, row * ch, (st + i + 1) * cw, row * ch + ch)) for i in range(n)]
    else: ims = [openi(f) for f in pos[1:]]
    bg = hexrgb(opt.get('bg', '#f3e7d3')); fr = []
    for im in ims:
        c = Image.new('RGBA', im.size, bg); c.alpha_composite(im); fr.append(c.resize((im.size[0] * k, im.size[1] * k), Image.NEAREST).convert('RGB'))
    fr[0].save(out, save_all=True, append_images=fr[1:], duration=ms, loop=0, **({'lossless': True} if out.endswith('.webp') else {})); print(out, len(fr), 'frames')

def cmd_silhouette(pos, opt):
    img = openi(pos[0]); col = hexrgb(opt.get('color', '#2b1d1a')); px = img.load()
    for y in range(img.size[1]):
        for x in range(img.size[0]):
            px[x, y] = col[:3] + (255,) if px[x, y][3] >= 128 else (0, 0, 0, 0)
    img.save(pos[1]); print(pos[1])

def cmd_palette(pos, opt):
    img = openi(pos[0]); c = Counter(p for p in img.getdata() if p[3] == 255)
    for col, n in c.most_common(): print('#%02x%02x%02x' % col[:3], n)

def cmd_diff(pos, opt):
    a, b = openi(pos[0]), openi(pos[1]); k = int(opt.get('by', 4)); W = max(a.size[0], b.size[0]); H = max(a.size[1], b.size[1])
    d = Image.new('RGBA', (W, H), (0, 0, 0, 0)); pa, pb, pd = a.load(), b.load(), d.load(); n = 0
    for y in range(H):
        for x in range(W):
            ca = pa[x, y] if x < a.size[0] and y < a.size[1] else (0, 0, 0, 0); cb = pb[x, y] if x < b.size[0] and y < b.size[1] else (0, 0, 0, 0)
            if ca != cb: pd[x, y] = (255, 0, 120, 255); n += 1
    out = Image.new('RGBA', (W * 3 + 2, H), hexrgb(opt.get('bg', '#f3e7d3')))
    for i, im in enumerate((a, b, d)): out.alpha_composite(im, (i * (W + 1), 0))
    out.resize((out.size[0] * k, out.size[1] * k), Image.NEAREST).save(pos[2]); print(pos[2], f'{n} pixels differ')

def cmd_ascii(pos, opt):
    img = openi(pos[0]); px = img.load(); W, H = img.size
    x0, y0, w, h = map(int, opt['box'].split(',')) if 'box' in opt else (0, 0, W, H)
    cols = Counter(px[x, y] for y in range(y0, y0 + h) for x in range(x0, x0 + w) if px[x, y][3] >= 128)
    keys = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'; key = {c: keys[i % len(keys)] for i, (c, _) in enumerate(cols.most_common())}
    print('    ' + ''.join(str((x // 10) % 10) if x % 10 == 0 else ' ' for x in range(x0, x0 + w)))
    print('    ' + ''.join(str(x % 10) for x in range(x0, x0 + w)))
    for y in range(y0, y0 + h): print(f'{y:3d} ' + ''.join(key[px[x, y]] if px[x, y][3] >= 128 else '.' for x in range(x0, x0 + w)))
    for c, k in key.items(): print(f'{k} = #%02x%02x%02x  ({cols[c]} px)' % c[:3])

if __name__ == '__main__':
    cmds = {k[4:]: v for k, v in globals().items() if k.startswith('cmd_')}
    if len(sys.argv) < 2 or sys.argv[1] not in cmds: print(__doc__); sys.exit(0 if len(sys.argv) < 2 else 1)
    cmds[sys.argv[1]](*args())
