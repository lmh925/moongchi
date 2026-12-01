#!/usr/bin/env python3
"""pxcraft — pixel-craft passes for palette-indexed sprites (numpy + Pillow). MIT.

Works on *indexed* frames: a 2-D int array of palette indices, -1 = transparent. Every pass keeps the
image strictly on-palette, so no blur / semi-transparency / stray colours can creep in.

CLI (each reads/writes PNG; --palette is a palette.json with colors/chars/ramps/outline):
  pxcraft.py downsample <hi.png> <out.png> --factor 8 --palette pal.json [--alpha 0.5]
        per-cell majority vote of palette-snapped colours (coverage >= alpha → opaque)
  pxcraft.py outline <in.png> <out.png> --palette pal.json [--light tl]
        1px OUTSIDE selective outline: colour comes from the ramp of the fill it touches; edges facing the
        light (top/left) get the ramp's lit outline colour, edges facing away get the shadow outline colour
  pxcraft.py aa <in.png> <out.png> --palette pal.json
        interior-only anti-aliasing: softens 1px stair steps between two neighbouring steps of one ramp /
        between two fills with a known in-between colour; never touches pixels next to transparency
  pxcraft.py dejag <in.png> <out.png>
        fixes outer-silhouette jaggies: removes single-pixel bumps and fills single-pixel notches on runs
  pxcraft.py stamp <in.png> <out.png> --palette pal.json --at x,y --rows ".e.|ege|eee"
  pxcraft.py report <in.png> --palette pal.json     orphans, colour count, off-palette pixels
"""
import json, sys
import numpy as np
from PIL import Image


class Pal:
    def __init__(self, path):
        d = json.load(open(path))
        self.names = list(d['colors'].keys())
        self.hex = [d['colors'][n] for n in self.names]
        self.rgb = np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in self.hex], dtype=np.int32)
        self.idx = {n: i for i, n in enumerate(self.names)}
        self.chars = {c: self.idx[n] for c, n in d.get('chars', {}).items()}
        self.ramps = {k: [self.idx[n] for n in v] for k, v in d.get('ramps', {}).items()}
        self.ramp_of = {}
        for k, v in self.ramps.items():
            for j, i in enumerate(v):
                self.ramp_of[i] = (k, j)
        self.outline = {k: [self.idx[n] for n in v] for k, v in d.get('outline', {}).items()}
        self.line_set = set()
        for v in self.outline.values():
            self.line_set.update(v)
        if 'line' in self.idx:
            self.line_set.add(self.idx['line'])

    def nearest(self, rgb):
        d = ((self.rgb[None, :, :] - rgb[:, None, :].astype(np.int32)) ** 2).sum(-1)
        return d.argmin(1)


def to_index(img, pal, alpha=128):
    a = np.array(img.convert('RGBA'))
    flat = a.reshape(-1, 4)
    uniq, inv = np.unique(flat, axis=0, return_inverse=True)
    m = pal.nearest(uniq[:, :3])
    m[uniq[:, 3] < alpha] = -1
    return m[inv.reshape(-1)].reshape(a.shape[:2])


def to_image(idx, pal):
    h, w = idx.shape
    out = np.zeros((h, w, 4), dtype=np.uint8)
    ok = idx >= 0
    out[ok, :3] = pal.rgb[idx[ok]]
    out[ok, 3] = 255
    return Image.fromarray(out, 'RGBA')


def downsample(img, factor, pal, alpha=0.5):
    hi = to_index(img, pal)
    H, W = hi.shape
    h, w = H // factor, W // factor
    blocks = hi[:h * factor, :w * factor].reshape(h, factor, w, factor).transpose(0, 2, 1, 3).reshape(h, w, -1)
    n = len(pal.names)
    out = np.full((h, w), -1, dtype=np.int32)
    cov = (blocks >= 0).sum(-1)
    ys, xs = np.nonzero(cov >= alpha * factor * factor)
    for y, x in zip(ys, xs):
        b = blocks[y, x]
        out[y, x] = np.bincount(b[b >= 0], minlength=n).argmax()
    return out


def stamp(idx, pal, rows, x, y):
    """rows: ASCII grid. '.' keep, '_' erase, other chars via pal.chars."""
    H, W = idx.shape
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch == '.' or ch == ' ':
                continue
            yy, xx = y + j, x + i
            if 0 <= yy < H and 0 <= xx < W:
                idx[yy, xx] = -1 if ch == '_' else pal.chars[ch]
    return idx


def _shift(a, dy, dx, fill):
    out = np.full_like(a, fill)
    H, W = a.shape
    out[max(dy, 0):H + min(dy, 0), max(dx, 0):W + min(dx, 0)] = a[max(-dy, 0):H + min(-dy, 0), max(-dx, 0):W + min(-dx, 0)]
    return out


def outline(idx, pal, lit_break=False):
    """Outside 1px selective outline. Top/left facing edge → lit colour, bottom/right → shadow colour."""
    H, W = idx.shape
    out = idx.copy()
    up, dn = _shift(idx, 1, 0, -1), _shift(idx, -1, 0, -1)      # up[y,x] = idx[y-1,x]
    lf, rt = _shift(idx, 0, 1, -1), _shift(idx, 0, -1, -1)
    for y in range(H):
        for x in range(W):
            if idx[y, x] >= 0:
                continue
            u, d, l, r = up[y, x], dn[y, x], lf[y, x], rt[y, x]
            if max(u, d, l, r) < 0:
                continue
            shadow = u >= 0 or l >= 0                      # mass is above/left of this pixel → edge faces away from light
            src = next(v for v in ((u, l, d, r) if shadow else (d, r, u, l)) if v >= 0)
            ramp = pal.ramp_of.get(src, ('coat', 0))[0]
            pair = pal.outline.get(ramp, pal.outline['coat'])
            out[y, x] = pair[1 if shadow else 0]
    return out


def dejag(idx):
    """Outer silhouette cleanup: drop 1px bumps (opaque pixel with 3 transparent 4-neighbours) and fill 1px notches."""
    out = idx.copy()
    for _ in range(2):
        op = out >= 0
        n = sum(_shift(op, dy, dx, False).astype(int) for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        bump = op & (n <= 1)
        out[bump] = -1
        op = out >= 0
        n = sum(_shift(op, dy, dx, False).astype(int) for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        ys, xs = np.nonzero(~op & (n >= 3))
        for y, x in zip(ys, xs):
            nb = [out[y + dy, x + dx] for dy, dx in ((0, -1), (-1, 0), (0, 1), (1, 0)) if 0 <= y + dy < out.shape[0] and 0 <= x + dx < out.shape[1] and out[y + dy, x + dx] >= 0]
            out[y, x] = max(set(nb), key=nb.count)
    return out


def orphans(idx, allow=()):
    """Pixels with no same-colour 8-neighbour (excluding allowed palette indices, e.g. the eye glint)."""
    H, W = idx.shape
    same = np.zeros((H, W), dtype=int)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            if dy or dx:
                same += (_shift(idx, dy, dx, -2) == idx)
    m = (idx >= 0) & (same == 0)
    for a in allow:
        m &= idx != a
    return list(zip(*np.nonzero(m)))


def clean(idx, pal, allow=()):
    """Replace interior orphan pixels with the most common 4-neighbour colour."""
    out = idx.copy()
    for y, x in orphans(idx, allow):
        nb = [idx[y + dy, x + dx] for dy, dx in ((0, -1), (-1, 0), (0, 1), (1, 0)) if 0 <= y + dy < idx.shape[0] and 0 <= x + dx < idx.shape[1]]
        nb = [v for v in nb if v >= 0]
        if nb:
            out[y, x] = max(set(nb), key=nb.count)
    return out


def aa(idx, pal, pairs=None):
    """Interior-only AA. For two colours A (lighter) / B (darker) that are neighbours in a ramp with one step between
    them (ramp[i], ramp[i+2]), put ramp[i+1] on the inside corner pixel of 1px stair steps. `pairs` adds explicit
    (a, b, mid) palette-name triples. Pixels touching transparency or outline colours are never changed."""
    trip = {}
    for r in pal.ramps.values():
        for i in range(len(r) - 2):
            trip[(r[i], r[i + 2])] = r[i + 1]
            trip[(r[i + 2], r[i])] = r[i + 1]
    for a, b, m in pairs or []:
        trip[(pal.idx[a], pal.idx[b])] = pal.idx[m]
        trip[(pal.idx[b], pal.idx[a])] = pal.idx[m]
    H, W = idx.shape
    out = idx.copy()
    for y in range(1, H - 1):
        for x in range(1, W - 1):
            a = idx[y, x]
            if a < 0:
                continue
            nb4 = (idx[y - 1, x], idx[y + 1, x], idx[y, x - 1], idx[y, x + 1])
            if min(nb4) < 0 or any(v in pal.line_set for v in nb4):
                continue
            # inside corner of a stair: exactly two orthogonal neighbours are colour b, forming an L
            for (dy, dx) in ((-1, -1), (-1, 1), (1, -1), (1, 1)):
                b1, b2, diag = idx[y + dy, x], idx[y, x + dx], idx[y + dy, x + dx]
                if b1 == b2 and b1 != a and (a, b1) in trip and diag == b1 and idx[y - dy, x] == a and idx[y, x - dx] == a:
                    out[y, x] = trip[(a, b1)]
    return out


def report(idx, pal, allow=('glint',)):
    used = sorted(set(idx[idx >= 0].tolist()))
    orph = orphans(idx, [pal.idx[a] for a in allow if a in pal.idx])
    return {'colors': len(used), 'names': [pal.names[i] for i in used], 'orphans': [(int(x), int(y)) for y, x in orph]}


def main(argv):
    if len(argv) < 2 or argv[1] in ('-h', '--help'):
        print(__doc__); return 0
    cmd, pos, opt = argv[1], [], {}
    it = iter(argv[2:])
    for a in it:
        if a.startswith('--'):
            opt[a[2:]] = next(it, True)
        else:
            pos.append(a)
    pal = Pal(opt['palette']) if 'palette' in opt else None
    if cmd == 'downsample':
        to_image(downsample(Image.open(pos[0]), int(opt.get('factor', 8)), pal, float(opt.get('alpha', 0.5))), pal).save(pos[1])
    elif cmd == 'outline':
        to_image(outline(to_index(Image.open(pos[0]), pal), pal), pal).save(pos[1])
    elif cmd == 'aa':
        to_image(aa(to_index(Image.open(pos[0]), pal), pal), pal).save(pos[1])
    elif cmd == 'dejag':
        im = Image.open(pos[0]).convert('RGBA'); a = np.array(im)
        uniq, inv = np.unique(a.reshape(-1, 4), axis=0, return_inverse=True)
        idx = inv.reshape(a.shape[:2]).astype(np.int32); idx[a[:, :, 3] < 128] = -1
        o = dejag(idx); res = np.zeros_like(a); ok = o >= 0; res[ok] = uniq[o[ok]]
        Image.fromarray(res, 'RGBA').save(pos[1])
    elif cmd == 'stamp':
        x, y = map(int, opt['at'].split(','))
        to_image(stamp(to_index(Image.open(pos[0]), pal), pal, opt['rows'].split('|'), x, y), pal).save(pos[1])
    elif cmd == 'report':
        print(json.dumps(report(to_index(Image.open(pos[0]), pal), pal)))
    else:
        print(__doc__); return 1
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
