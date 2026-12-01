#!/usr/bin/env python3
"""pxcheck — animation consistency checks for a sprite sheet built by dogbuild (sheet.png + sheet.json).
  pxcheck.py <sheet.png>
Per frame: bbox, lowest opaque row (must sit on `ground`), frame-edge bleed, semi-transparent pixels; per anim: baseline jitter."""
import sys, json
import numpy as np
from PIL import Image
p = sys.argv[1]; meta = json.load(open(p.replace('.png', '.json'))); a = np.array(Image.open(p).convert('RGBA'))
cw, ch = meta['cell']; g = meta['ground']; bad = 0
semi = int(((a[:, :, 3] > 0) & (a[:, :, 3] < 255)).sum())
print('colours', len(np.unique(a[a[:, :, 3] > 0].reshape(-1, 4), axis=0)), 'semi-transparent px', semi, 'ground', g)
for name, an in meta['anims'].items():
    lows, boxes = [], []
    for i in range(an['frames']):
        c = a[an['row'] * ch:(an['row'] + 1) * ch, i * cw:(i + 1) * cw, 3] > 0
        ys, xs = np.nonzero(c); lows.append(int(ys.max())); boxes.append((int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())))
        if xs.min() == 0 or ys.min() == 0 or xs.max() == cw - 1 or ys.max() == ch - 1: print('  BLEED', name, i); bad += 1
    flag = '' if set(lows) == {g} else '  <-- baseline differs from ground'
    if flag: bad += 1
    print(f"{name:9s} n={an['frames']} low={lows} x=[{min(b[0] for b in boxes)},{max(b[2] for b in boxes)}] y=[{min(b[1] for b in boxes)},{max(b[3] for b in boxes)}]{flag}")
sys.exit(1 if bad else 0)
