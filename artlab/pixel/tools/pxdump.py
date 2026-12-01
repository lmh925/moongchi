#!/usr/bin/env python3
"""pxdump — PNG region → ASCII grid using the palette chars (for hand editing as a stamp/patch).
  pxdump.py <in.png> --palette pal.json [--crop x0,y0,x1,y1] [--js] [--strip-outline]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pxcraft as pc
from PIL import Image
a = sys.argv[1:]
if not a: print(__doc__); sys.exit(0)
opt = {}; pos = []
i = 0
while i < len(a):
    if a[i] in ('--js', '--strip-outline'): opt[a[i][2:]] = True
    elif a[i].startswith('--'): opt[a[i][2:]] = a[i + 1]; i += 1
    else: pos.append(a[i])
    i += 1
pal = pc.Pal(opt['palette']); im = Image.open(pos[0])
if 'crop' in opt: im = im.crop(tuple(int(v) for v in opt['crop'].split(',')))
idx = pc.to_index(im, pal); ch = {v: k for k, v in pal.chars.items()}
for r in idx:
    s = ''.join(ch.get(v, '.') if v >= 0 else '.' for v in r)
    print(f"    '{s}'," if opt.get('js') else s)
