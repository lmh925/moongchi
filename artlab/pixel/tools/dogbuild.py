#!/usr/bin/env python3
"""dogbuild — rig-derived pixel sprite builder (method M2/M3).

  dogbuild.py <rig.pix.js> --cell 64 --out <dir> [--name corgi] [--anims a,b] [--stage raw|m2|m3] [--flags hd=vec]

Pipeline per frame:  flat hi-res rig cell → majority-vote downsample on the master palette → silhouette de-jag →
part patches (M3, anchored to a bone so they follow the part) → face stamps (anchored to the head) →
selective outline → interior AA → orphan report.
Writes <out>/<name>.png (one animation per row) + <name>.json, and <out>/frames/<name>_<anim>_<i>.png.
--stage raw = downsample + flat outline only (baseline); m2 = no patches; m3 = everything (default).
"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pxcraft as pc

HERE = os.path.dirname(os.path.abspath(__file__))
PALETTE = os.path.join(HERE, '..', 'dogs', 'palette.json')


def match(when, flags):
    if not when:
        return True
    for w in when.split(','):
        k, v = w.split(':')
        if v.startswith('!'):
            if flags.get(k) == v[1:]:
                return False
        elif flags.get(k) != v:
            return False
    return True


def apply_stamps(idx, pal, stamps, fr):
    for s in stamps:
        if not match(s.get('when'), fr['flags']):
            continue
        if s.get('anim') and fr['anim'] not in s['anim'].split(','):
            continue
        if 'frames' in s and fr['i'] not in s['frames']:
            continue
        ax, ay = fr['anchors'][s['anchor']] if s.get('anchor') else (0, 0)
        x, y = int(np.floor(ax + 1e-6)) + s['at'][0], int(np.floor(ay + 1e-6)) + s['at'][1]
        pc.stamp(idx, pal, s['rows'], x, y)
    return idx


def build(rig, cell, out, name=None, anims=None, stage='m3', work=None, quiet=False, flags=None):
    pal = pc.Pal(PALETTE)
    work = work or os.path.join(out, '_work')
    os.makedirs(work, exist_ok=True); os.makedirs(os.path.join(out, 'frames'), exist_ok=True)
    base = os.path.splitext(os.path.basename(rig))[0].replace('.pix', '')
    name = name or base
    hi = os.path.join(work, f'{name}_{cell}_hi.png')
    cmd = ['node', os.path.join(HERE, 'rigframes.mjs'), rig, hi, '--cell', str(cell)]
    if anims:
        cmd += ['--anims', anims]
    if flags:
        cmd += ['--flags', flags]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        print(r.stdout, r.stderr); raise SystemExit(1)
    meta = json.load(open(hi.replace('.png', '.json')))
    f = meta['factor']; H = cell * f
    him = Image.open(hi).convert('RGBA')
    px = meta['px']
    rows, info, warn = {}, {}, []
    for fr in meta['frames']:
        c = him.crop((fr['col'] * H, fr['row'] * H, fr['col'] * H + H, fr['row'] * H + H))
        idx = pc.downsample(c, f, pal)
        if stage == 'raw':
            line = pal.idx['line']
            o = pc.outline(idx, pal); o[(idx < 0) & (o >= 0)] = line; idx = o
        else:
            idx = pc.dejag(idx)
            if stage in ('m3', 'fill'):
                idx = apply_stamps(idx, pal, px.get('patches', []), fr)
            idx = apply_stamps(idx, pal, px.get('stamps', []), fr)
            idx[int(round(meta['ground'])):, :] = -1          # floor clip: nothing (hanging ears, fur) may sink below the baseline
            if stage != 'fill':
                idx = pc.outline(idx, pal)
                idx = pc.aa(idx, pal)
            if stage == 'm3':
                idx = apply_stamps(idx, pal, px.get('post', []), fr)
        rep = pc.report(idx, pal, allow=('glint', 'noseHi') + tuple(pal.names[i] for i in pal.line_set))
        if rep['orphans'] and stage != 'raw':
            warn.append(f"{fr['anim']}[{fr['i']}] orphans {rep['orphans'][:6]}")
        rows.setdefault(fr['anim'], []).append(idx)
        pc.to_image(idx, pal).save(os.path.join(out, 'frames', f"{name}_{fr['anim']}_{fr['i']}.png"))
    ncol = max(len(v) for v in rows.values())
    sheet = np.full((cell * len(rows), cell * ncol), -1, dtype=np.int32)
    used = set()
    for r_i, (a, fl) in enumerate(rows.items()):
        for i, idx in enumerate(fl):
            sheet[r_i * cell:(r_i + 1) * cell, i * cell:(i + 1) * cell] = idx
            used.update(idx[idx >= 0].tolist())
        info[a] = {'row': r_i, 'frames': len(fl), 'fps': meta['anims'][a]['fps'], 'loop': meta['anims'][a]['loop']}
    pc.to_image(sheet, pal).save(os.path.join(out, name + '.png'))
    ground = int(round(meta['ground'])) + 1   # +1: the outline row under the paws; ground = first empty row below the sprite
    json.dump({'cell': [cell, cell], 'ground': ground, 'colors': len(used), 'anims': info}, open(os.path.join(out, name + '.json'), 'w'), indent=1)
    if not quiet:
        print(f'{name}: {cell}px, {sum(len(v) for v in rows.values())} frames, {len(used)} colours, ground {ground}')
        for w in warn[:12]:
            print('  warn', w)
    return rows, meta, pal


if __name__ == '__main__':
    a = sys.argv[1:]
    if not a or a[0].startswith('-'):
        print(__doc__); sys.exit(0)
    opt = {}; it = iter(a[1:])
    for k in it:
        opt[k[2:]] = next(it)
    build(a[0], int(opt.get('cell', 64)), opt.get('out', '.'), opt.get('name'), opt.get('anims'), opt.get('stage', 'm3'), flags=opt.get('flags'))
