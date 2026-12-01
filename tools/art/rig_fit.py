"""부품을 기준 그림 위 제자리에 자동으로 맞춰요 (크기·위치 찾기).

각 부품을 여러 크기로 바꿔 가며 기준 그림에서 가장 비슷한 곳을 찾아요 (가려진 부분이 있어도 대체로 맞아요).
결과: rig/fit.json (부품별 scale, x, y), rig/assembled.png (맞춘 결과 확인용)

  python3 tools/art/rig_fit.py docs/art_tests/codex/a_corgi
"""
import json
import os
import sys
import numpy as np
import cv2
from PIL import Image

D = sys.argv[1]
base = np.asarray(Image.open(os.path.join(D, "base/stand.png")).convert("RGBA")).astype(np.float32)


def on_white(a):
    rgb = a[:, :, :3] * (a[:, :, 3:] / 255) + 255 * (1 - a[:, :, 3:] / 255)
    return rgb.astype(np.float32)


B = on_white(base)
PAD = 120
Bp = cv2.copyMakeBorder(B, PAD, PAD, PAD, PAD, cv2.BORDER_CONSTANT, value=(255, 255, 255))


def fit(path, scales, region=None):
    p = np.asarray(Image.open(path).convert("RGBA")).astype(np.float32)
    best = None
    for s in scales:
        q = cv2.resize(p, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
        if q.shape[0] >= Bp.shape[0] or q.shape[1] >= Bp.shape[1]:
            continue
        rgb = on_white(q)
        mask = (q[:, :, 3] > 128).astype(np.float32)
        mask3 = np.dstack([mask] * 3)
        r = cv2.matchTemplate(Bp, rgb, cv2.TM_SQDIFF, mask=mask3)
        r = r / max(mask.sum(), 1)
        if region is not None:
            x0, y0, x1, y1 = region
            m = np.full(r.shape, np.inf, np.float32)
            m[max(0, y0 + PAD - q.shape[0] // 2):max(0, y1 + PAD - q.shape[0] // 2),
              max(0, x0 + PAD - q.shape[1] // 2):max(0, x1 + PAD - q.shape[1] // 2)] = 0
            r = r + m
        v, _, loc, _ = cv2.minMaxLoc(r)
        if best is None or v < best[0]:
            best = (v, s, loc[0] - PAD, loc[1] - PAD, q.shape[1], q.shape[0])
    return best


def main():
    out = {}
    H, W = base.shape[:2]
    # 부품 시트는 기준 그림과 크기가 다를 수 있어서 넓게 찾아요
    sc = [round(x, 3) for x in np.arange(0.55, 1.6, 0.04)]
    for name in ["torso", "head", "ear_near", "ear_far", "tail", "leg_fn", "leg_ff", "leg_hn", "leg_hf"]:
        b = fit(os.path.join(D, "rig", name + ".png"), sc)
        out[name] = {"score": float(b[0]), "scale": b[1], "x": int(b[2]), "y": int(b[3]), "w": int(b[4]), "h": int(b[5])}
        print(name, out[name])
    for name in ["neutral", "blink", "happy", "sleepy", "surprised", "sad"]:
        b = fit(os.path.join(D, "heads", name + ".png"), sc)
        out["head_" + name] = {"score": float(b[0]), "scale": b[1], "x": int(b[2]), "y": int(b[3]), "w": int(b[4]), "h": int(b[5])}
        print(name, out["head_" + name])
    json.dump(out, open(os.path.join(D, "rig/fit.json"), "w"), indent=1)

    # 확인용 조립: 먼 다리·먼 귀 → 몸 → 꼬리 → 가까운 다리 → 머리 → 가까운 귀
    canvas = Image.new("RGBA", (W, H), (250, 244, 232, 255))
    order = ["ear_far", "leg_ff", "leg_hf", "tail", "torso", "leg_fn", "leg_hn", "head", "ear_near"]
    for name in order:
        f = out[name]
        im = Image.open(os.path.join(D, "rig", name + ".png")).convert("RGBA")
        im = im.resize((f["w"], f["h"]), Image.LANCZOS)
        canvas.alpha_composite(im, (max(0, f["x"]), max(0, f["y"])))
    canvas.save(os.path.join(D, "rig/assembled.png"))
    ref = Image.new("RGBA", (W, H), (250, 244, 232, 255))
    ref.alpha_composite(Image.fromarray(base.astype(np.uint8), "RGBA"))
    both = Image.new("RGB", (W * 2 + 20, H), (255, 255, 255))
    both.paste(ref.convert("RGB"), (0, 0))
    both.paste(canvas.convert("RGB"), (W + 20, 0))
    both.resize((both.width // 2, both.height // 2)).save(os.path.join(D, "rig/assembled_vs_base.png"))


if __name__ == "__main__":
    main()
