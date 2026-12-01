#!/usr/bin/env python3
"""pxview — review board for pixel sprites: each input shown at an integer zoom AND at real display size, on a room-coloured bg.
  pxview.py <out.png> <a.png> [b.png ...] [--by 8] [--real 2] [--bg #F6E7CF] [--cols 4] [--guide y] [--grid]
--guide y draws a baseline guide at sprite row y (in the zoomed view). --grid draws a faint pixel grid."""
import sys
from PIL import Image, ImageDraw
def main(a):
    if len(a) < 2: print(__doc__); return
    pos, opt = [], {}; it = iter(a)
    for k in it:
        if k.startswith('--'):
            opt[k[2:]] = True if k in ('--grid',) else next(it)
        else: pos.append(k)
    by, real, bg, cols = int(opt.get('by', 8)), int(opt.get('real', 2)), opt.get('bg', '#F6E7CF'), int(opt.get('cols', 4))
    ims = [Image.open(p).convert('RGBA') for p in pos[1:]]
    w, h = max(i.width for i in ims), max(i.height for i in ims)
    cw, ch = w * by + w * real + 12, h * by + 8
    n = len(ims); rows = (n + cols - 1) // cols
    out = Image.new('RGBA', (cw * min(cols, n), ch * rows), bg); d = ImageDraw.Draw(out)
    for i, im in enumerate(ims):
        x, y = (i % cols) * cw + 4, (i // cols) * ch + 4
        z = im.resize((im.width * by, im.height * by), Image.NEAREST); out.alpha_composite(z, (x, y))
        if opt.get('grid'):
            for gx in range(0, im.width + 1): d.line([(x + gx * by, y), (x + gx * by, y + im.height * by)], fill=(0, 0, 0, 22))
            for gy in range(0, im.height + 1): d.line([(x, y + gy * by), (x + im.width * by, y + gy * by)], fill=(0, 0, 0, 22))
        if 'guide' in opt:
            gy = y + int(opt['guide']) * by; d.line([(x, gy), (x + im.width * by, gy)], fill=(220, 80, 80, 255))
        r = im.resize((im.width * real, im.height * real), Image.NEAREST); out.alpha_composite(r, (x + w * by + 4, y + h * by - r.height))
    out.convert('RGB').save(pos[0])
main(sys.argv[1:])
