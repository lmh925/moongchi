"""A안 코기 리그 만들기: 몸(머리·꼬리 뺀 것) + 표정 머리 + 꼬리 + 자세 그림 + 걷기 프레임을
같은 좌표·크기로 맞춰서 웹용(WebP)으로 내보내요.

  python3 tools/art/a_rig_build.py docs/art_tests/codex/a_corgi
결과: <폴더>/play/assets/*.webp, <폴더>/play/rig.json
"""
import json
import os
import sys
import numpy as np
import cv2
from PIL import Image

D = sys.argv[1]
OUT = os.path.join(D, "play")
K = 0.4  # 웹용 축소 비율 (기준 그림 1536×1024 좌표 → ×0.4)
HEAD = {"scale": 1.31, "x": 575 + 216, "y": 9 + 17}  # rig_fit 결과 (기준 그림 좌표)
TAIL = {"scale": 0.99, "x": 36 + 216, "y": 466 + 17}


def rgba(p):
    a = np.asarray(Image.open(p).convert("RGBA")).copy()
    a[a[:, :, 3] < 40] = 0  # 거의 투명한 찌꺼기 제거
    return Image.fromarray(a, "RGBA")


def on_white(a):
    a = a.astype(np.float32)
    return (a[:, :, :3] * (a[:, :, 3:] / 255) + 255 * (1 - a[:, :, 3:] / 255)).astype(np.float32)


def head_fit(img):
    """그림 안에서 중립 머리를 찾아 (머리 배율, x, y) 반환 — 자세 그림 크기 맞추기용."""
    src = np.asarray(rgba(os.path.join(D, "heads/neutral.png")))
    tgt = on_white(np.asarray(img))
    pad = 200
    tgt = cv2.copyMakeBorder(tgt, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=(255, 255, 255))
    best = None
    for s in np.arange(0.15, 1.3, 0.02):
        q = cv2.resize(src.astype(np.float32), None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
        if q.shape[0] >= tgt.shape[0] or q.shape[1] >= tgt.shape[1]:
            continue
        m = (q[:, :, 3] > 128).astype(np.float32)
        r = cv2.matchTemplate(tgt, on_white(q), cv2.TM_SQDIFF, mask=np.dstack([m] * 3)) / max(m.sum(), 1)
        v, _, loc, _ = cv2.minMaxLoc(r)
        if best is None or v < best[0]:
            best = (v, s, loc[0] - pad, loc[1] - pad)
    return best


def save(img, name):
    img.save(os.path.join(OUT, "assets", name + ".webp"), quality=88, method=6)


def main():
    os.makedirs(os.path.join(OUT, "assets"), exist_ok=True)
    rig = {"k": K, "parts": {}, "poses": {}, "walk": []}
    # 바닥선: 몸 그림의 가장 아래 불투명 줄
    body = rgba(os.path.join(D, "body_only.png"))
    ba = np.asarray(body)[:, :, 3]
    ys, xs = np.where(ba > 128)
    ground = int(ys.max())
    bx0, bx1 = int(xs.min()), int(xs.max())
    rig["ground"] = round(ground * K, 1)
    rig["bodyBox"] = [round(bx0 * K, 1), round(bx1 * K, 1)]

    def part(name, img, x, y, scale=1.0):
        w, h = int(img.width * scale * K), int(img.height * scale * K)
        im = img.resize((w, h), Image.LANCZOS)
        bb = im.getbbox()
        im = im.crop(bb)
        save(im, name)
        return {"x": round(x * K + bb[0], 1), "y": round(y * K + bb[1], 1), "w": im.width, "h": im.height}

    rig["parts"]["body"] = part("body", body, 0, 0)
    rig["parts"]["tail"] = part("tail", rgba(os.path.join(D, "rig/tail.png")), TAIL["x"], TAIL["y"], TAIL["scale"])
    for e in ["neutral", "blink", "happy", "sleepy", "surprised", "sad"]:
        rig["parts"]["head_" + e] = part("head_" + e, rgba(os.path.join(D, f"heads/{e}.png")), HEAD["x"], HEAD["y"], HEAD["scale"])

    # 자세·걷기: 그림 안 머리 크기로 배율을 맞추고, 발바닥을 바닥선에, 머리 위치를 기준 머리에 맞춰요
    def fitted(name, path, align_head=True):
        img = rgba(path)
        v, s, hx, hy = head_fit(img)
        scale = HEAD["scale"] / s
        im = img.resize((int(img.width * scale * K), int(img.height * scale * K)), Image.LANCZOS)
        bb = im.getbbox()
        im = im.crop(bb)
        a = np.asarray(im)[:, :, 3]
        bottom = int(np.where(a.any(1))[0].max())
        y = ground * K - bottom
        if align_head:
            x = HEAD["x"] * K - (hx * scale * K - bb[0])
        else:
            x = (bx0 + bx1) / 2 * K - im.width / 2
        save(im, name)
        print(name, "head scale", round(s, 3), "fit", round(v))
        return {"x": round(x, 1), "y": round(y, 1), "w": im.width, "h": im.height}

    # 자세 시트 배율: 엎드린 코기 길이 = 서 있는 코기 길이 (같은 시트라 네 자세 모두 같은 배율)
    stand = rgba(os.path.join(D, "base/stand.png"))
    stand_right = (216 + stand.width) * K  # 서 있는 코기의 코끝 x
    lie_img = rgba(os.path.join(D, "poses/lie.png"))
    sheet_s = stand.width / lie_img.width
    for p in ["sit", "lie", "front", "tilt"]:
        img = rgba(os.path.join(D, f"poses/{p}.png"))
        im = img.resize((int(img.width * sheet_s * K), int(img.height * sheet_s * K)), Image.LANCZOS)
        im = im.crop(im.getbbox())
        save(im, "pose_" + p)
        if p in ("sit", "lie"):
            x = stand_right - im.width          # 코끝을 서 있을 때와 같은 곳에
        else:
            x = HEAD["x"] * K + 90 - im.width / 2  # 정면은 머리 자리 가운데에
        rig["poses"][p] = {"x": round(x, 1), "y": round(ground * K - im.height, 1), "w": im.width, "h": im.height}
    for i in range(1, 7):
        rig["walk"].append(fitted(f"walk_{i}", os.path.join(D, f"walk/w{i}.png")))
    # 리그 회전 중심 (기준 그림 좌표 → ×K)
    rig["pivots"] = {"neck": [round(985 * K, 1), round(540 * K, 1)], "tail": [round(370 * K, 1), round(585 * K, 1)],
                     "breath": [round((bx0 + bx1) / 2 * K, 1), round(ground * K, 1)]}
    json.dump(rig, open(os.path.join(OUT, "rig.json"), "w"), indent=1)
    print("saved", OUT)


if __name__ == "__main__":
    main()
