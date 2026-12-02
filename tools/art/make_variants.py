"""이미 만든 견종 그림을 다시 써서 스페셜 친구를 만들어요 (새로 생성하지 않음).

  python3 tools/art/make_variants.py

- 요크셔테리어 건  = 키리쿠(a_yorkie) 그림에서 초록 리본만 파란색으로
- 요크셔테리어 피츄 = 키리쿠 그림에서 초록 리본만 분홍색으로
- 미니비숑 = 비숑(a_bichon) 그림 그대로, 게임에서 0.8배로 그려요 (rig.json에 "scale" 표시)
- 빅말티   = 말티즈(a_maltese) 그림 그대로, 게임에서 1.25배로 그려요
"""
import json
import os
import shutil
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
C = os.path.join(ROOT, "docs/art_tests/codex")


def rgb_to_hsv(a):
    r, g, b = [a[..., i] / 255.0 for i in range(3)]
    mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b)
    d = mx - mn
    h = np.zeros_like(mx)
    m = d > 1e-6
    rr = m & (mx == r)
    gg = m & (mx == g) & ~rr
    bb = m & ~rr & ~gg
    h[rr] = ((g - b)[rr] / d[rr]) % 6
    h[gg] = ((b - r)[gg] / d[gg]) + 2
    h[bb] = ((r - g)[bb] / d[bb]) + 4
    h = h * 60
    s = np.where(mx > 0, d / np.maximum(mx, 1e-6), 0)
    return h, s, mx


def hsv_to_rgb(h, s, v):
    c = v * s
    x = c * (1 - np.abs((h / 60) % 2 - 1))
    m = v - c
    z = np.zeros_like(h)
    conds = [(h < 60), (h < 120), (h < 180), (h < 240), (h < 300), (h >= 300)]
    rs = [c, x, z, z, x, c]
    gs = [x, c, c, x, z, z]
    bs = [z, z, x, c, c, x]
    r = np.select(conds, rs)
    g = np.select(conds, gs)
    b = np.select(conds, bs)
    return np.stack([(r + m), (g + m), (b + m)], -1) * 255


def recolor(src_dir, dst_dir, hue, sat_mul=1.0):
    """초록(색상 70~170°, 채도 0.35 이상) 픽셀만 새 색상으로 바꿔요. 털(푸른 회색·황금색)은 그대로."""
    os.makedirs(os.path.join(dst_dir, "assets"), exist_ok=True)
    for f in os.listdir(os.path.join(src_dir, "assets")):
        im = Image.open(os.path.join(src_dir, "assets", f)).convert("RGBA")
        a = np.asarray(im).astype(np.float32)
        h, s, v = rgb_to_hsv(a)
        m = (h > 70) & (h < 170) & (s > 0.35) & (v > 0.25) & (a[..., 3] > 0)
        nh = np.full_like(h, hue)
        new = hsv_to_rgb(nh, np.clip(s * sat_mul, 0, 1), v)
        a[..., :3][m] = new[m]
        Image.fromarray(a.astype(np.uint8), "RGBA").save(os.path.join(dst_dir, "assets", f), quality=88, method=6)
    shutil.copy(os.path.join(src_dir, "rig.json"), os.path.join(dst_dir, "rig.json"))


def scaled(src_dir, dst_dir, scale):
    os.makedirs(dst_dir, exist_ok=True)
    rig = json.load(open(os.path.join(src_dir, "rig.json")))
    rig["scale"] = scale
    rig["source"] = os.path.relpath(src_dir, dst_dir)
    json.dump(rig, open(os.path.join(dst_dir, "rig.json"), "w"))


def main():
    y = os.path.join(C, "a_yorkie/play")
    if os.path.exists(os.path.join(y, "rig.json")):
        recolor(y, os.path.join(C, "a_yorkie_gun/play"), 215, 1.0)    # 파란 리본
        recolor(y, os.path.join(C, "a_yorkie_pichu/play"), 335, 0.9)  # 분홍 리본
        print("요크 건·피츄 완료")
    if os.path.exists(os.path.join(C, "a_bichon/play/rig.json")):
        scaled(os.path.join(C, "a_bichon/play"), os.path.join(C, "a_mini_bichon/play"), 0.8)
        print("미니비숑 완료")
    if os.path.exists(os.path.join(C, "a_maltese/play/rig.json")):
        scaled(os.path.join(C, "a_maltese/play"), os.path.join(C, "a_big_maltese/play"), 1.25)
        print("빅말티 완료")


if __name__ == "__main__":
    main()
