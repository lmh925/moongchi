"""A안 코기 리그 2차: 5방향·앞뒤 걷기·쓰다듬기·멍뭉런 시트까지 같은 크기로 맞춰 웹용으로 내보내요.

  python3 tools/art/a_rig_build2.py docs/art_tests/codex/a_corgi
결과: <폴더>/play/assets/*.webp, <폴더>/play/rig2.json

크기 맞추는 법
- 옆모습 시트: 그림 속 옆얼굴(중립 머리)을 찾아 시트마다 배율 하나를 정해요 (시트 안 프레임들은 같은 배율).
- 정면·뒷모습 시트: 5방향 시트(이미 맞춘 것)의 정면/뒷모습 키와 같아지도록 맞춰요.
"""
import json
import os
import sys
import numpy as np
import cv2
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from split_sheet import split  # noqa: E402

D = sys.argv[1]
OUT = os.path.join(D, "play")
TMP = os.path.join(D, "_split")
K = 0.4
HEAD_SCALE = 1.31  # 기준 그림에서 중립 머리 배율 (rig_fit 결과)
GROUND = None
STAND_W = 1169  # 기준 그림에서 서 있는 코기 폭 (원본 픽셀)


def rgba(p):
    a = np.asarray(Image.open(p).convert("RGBA")).copy()
    a[a[:, :, 3] < 40] = 0
    return Image.fromarray(a, "RGBA")


def on_white(a):
    a = a.astype(np.float32)
    return (a[:, :, :3] * (a[:, :, 3:] / 255) + 255 * (1 - a[:, :, 3:] / 255)).astype(np.float32)


NEUTRAL = None


def head_scale(img):
    src = NEUTRAL
    tgt = on_white(np.asarray(img))
    pad = 200
    tgt = cv2.copyMakeBorder(tgt, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=(255, 255, 255))
    best = None
    for s in np.arange(0.15, 1.3, 0.02):
        q = cv2.resize(src, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
        if q.shape[0] >= tgt.shape[0] or q.shape[1] >= tgt.shape[1]:
            continue
        m = (q[:, :, 3] > 128).astype(np.float32)
        r = cv2.matchTemplate(tgt, on_white(q), cv2.TM_SQDIFF, mask=np.dstack([m] * 3)) / max(m.sum(), 1)
        v, _, loc, _ = cv2.minMaxLoc(r)
        if best is None or v < best[0]:
            best = (v, s, loc[0] - pad, loc[1] - pad)
    return best


def export(name, img, scale):
    im = img.resize((max(1, int(img.width * scale * K)), max(1, int(img.height * scale * K))), Image.LANCZOS)
    im = im.crop(im.getbbox())
    im.save(os.path.join(OUT, "assets", name + ".webp"), quality=88, method=6)
    a = np.asarray(im)[:, :, 3]
    return {"w": im.width, "h": im.height, "bottom": int(np.where(a.any(1))[0].max())}


def sheet(file, names, mode, ref_h=None):
    """시트를 나누고 배율을 정해 내보내요. mode: 'side'(옆얼굴로 배율) 또는 'height'(ref_h 키에 맞춤)."""
    parts = split(os.path.join(D, file), os.path.join(TMP, file[:-4]), names)
    imgs = {n: rgba(os.path.join(TMP, file[:-4], n + ".png")) for n, *_ in parts}
    if mode == "side":
        # 기준 프레임(서 있는 자세에 가장 가까운 것)의 몸 길이 = 서 있는 코기 길이 (머리 찾기는 작은 크기로 쏠려서 안 씀)
        ref = imgs[ref_h] if isinstance(ref_h, str) else imgs[names[0]]
        scale = STAND_W / ref.width
    else:
        h0 = imgs[names[0]].height
        scale = ref_h / (h0 * K)
    out = {}
    for n, img in imgs.items():
        out[n] = export(n, img, scale)
    print(file, "scale", round(scale, 3), list(out)[:3], "...")
    return out


def main():
    global NEUTRAL
    os.makedirs(os.path.join(OUT, "assets"), exist_ok=True)
    head_dir = os.path.join(TMP, "heads")
    split(os.path.join(D, "head_expressions.png"), head_dir, ["neutral"])
    NEUTRAL = np.asarray(rgba(os.path.join(head_dir, "neutral.png"))).astype(np.float32)

    rig = json.load(open(os.path.join(OUT, "rig.json")))
    rig2 = {}
    rig2["turn"] = sheet("turnaround.png", ["t_side", "t_q_front", "t_front", "t_q_back", "t_back"], "side")
    fh = rig2["turn"]["t_front"]["h"]
    bh = rig2["turn"]["t_back"]["h"]
    rig2["walk_front"] = sheet("walk_front.png", [f"wf_{i}" for i in range(1, 7)], "height", fh)
    rig2["walk_back"] = sheet("walk_back.png", [f"wb_{i}" for i in range(1, 7)], "height", bh)
    rig2["petted"] = sheet("petted.png", ["pet_1", "pet_2", "pet_belly"], "side", "pet_1")
    rig2["run"] = sheet("run_cycle.png", [f"run_{i}" for i in range(1, 7)], "side", "run_3")
    rig2["jump"] = sheet("run_jump.png", ["j_crouch", "j_up", "j_peak", "j_fall", "j_land", "j_ball"], "side", "j_land")
    rig2["act"] = sheet("run_actions.png", ["slide_1", "slide_2", "hurt", "pit", "ready", "over", "cheer", "catch"], "side", "catch")
    # 정면 표정 머리: 5방향 정면 그림의 머리 폭(위쪽 45%의 가장 넓은 폭)에 맞춰요
    front = rgba(os.path.join(TMP, "turnaround", "t_front.png"))
    fa = np.asarray(front)[:, :, 3]
    top = fa[: int(fa.shape[0] * 0.45)]
    front_head_w = (top > 0).sum(1).max()
    fparts = split(os.path.join(D, "head_front.png"), os.path.join(TMP, "head_front"),
                   ["hf_neutral", "hf_blink", "hf_happy", "hf_sleepy", "hf_surprised", "hf_sad"])
    n0 = rgba(os.path.join(TMP, "head_front", "hf_neutral.png"))
    tscale = rig2["turn"]["t_front"]["w"] / (front.width * K)  # 정면 그림에 쓴 배율
    hscale = front_head_w * tscale / n0.width
    rig2["head_front"] = {n: export(n, rgba(os.path.join(TMP, "head_front", n + ".png")), hscale) for n, *_ in fparts}
    rig.update(rig2)
    json.dump(rig, open(os.path.join(OUT, "rig2.json"), "w"))
    print("saved rig2")


if __name__ == "__main__":
    main()
