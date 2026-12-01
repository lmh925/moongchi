"""A안 코기 리그 3차: 나머지 핵심 자세 시트 6장(돌봄·휴식·개인기·놀이·목욕)을 같은 크기로 맞춰 내보내요.

  python3 tools/art/a_rig_build3.py docs/art_tests/codex/a_corgi
결과: <폴더>/play/assets/*.webp, <폴더>/play/rig3.json (rig2.json + 새 자세)

크기 기준: 시트마다 '이미 크기를 맞춘 자세와 비슷한 프레임' 하나를 골라 폭이나 키를 맞춰요.
"""
import json
import os
import sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from split_sheet import split  # noqa: E402

D = sys.argv[1]
OUT = os.path.join(D, "play")
TMP = os.path.join(D, "_split3")
K = 0.4

SHEETS = {
    "k_care": (["eat_1", "eat_2", "drink_1", "drink_2", "sniff_1", "sniff_2", "dig_1", "dig_2"], "sniff_1", "w", "stand_w"),
    "k_rest": (["sleep_1", "sleep_2", "yawn", "stretch", "side_lie", "scratch"], "yawn", "h", "sit_h"),
    "k_tricks1": (["paw", "highfive", "wave_1", "wave_2", "beg", "hind", "dance_1", "dance_2"], "paw", "h", "sit_h"),
    "k_tricks2": (["dead", "roll_1", "roll_2", "roll_3", "roll_4", "hide", "howl", "proud"], "proud", "h", "sit_h"),
    "k_play": (["bow", "tug_1", "tug_2", "carry", "catch_air", "startled", "beg_front", "catch_front"], "carry", "w", "stand_w"),
    "k_bath": (["shake_1", "shake_2", "shake_3", "wet", "towel"], "shake_3", "h", "front_h"),
}


# 시트 안에서 Codex가 일부 그림을 다른 크기로 그린 경우를 눈으로 비교해 고친 배율 (기준: 앉기 그림의 머리 크기)
FIX = {
    "paw": 1.1, "highfive": 1.1, "wave_1": 1.1, "wave_2": 1.1, "beg": 1.08,
    "hind": 1.3, "dance_1": 1.3, "dance_2": 1.3,
    "bow": 0.88, "tug_1": 0.88, "tug_2": 0.88, "carry": 0.88, "catch_air": 0.85, "startled": 0.88,
    "beg_front": 0.92, "catch_front": 0.92, "dead": 1.08,
}


def rgba(p):
    a = np.asarray(Image.open(p).convert("RGBA")).copy()
    a[a[:, :, 3] < 40] = 0
    return Image.fromarray(a, "RGBA")


def export(name, img, scale):
    im = img.resize((max(1, int(img.width * scale * K)), max(1, int(img.height * scale * K))), Image.LANCZOS)
    im = im.crop(im.getbbox())
    im.save(os.path.join(OUT, "assets", name + ".webp"), quality=88, method=6)
    a = np.asarray(im)[:, :, 3]
    return {"w": im.width, "h": im.height, "bottom": int(np.where(a.any(1))[0].max())}


def main():
    rig = json.load(open(os.path.join(OUT, "rig2.json")))
    ref = {
        "stand_w": 1169 * K,
        "sit_h": rig["poses"]["sit"]["h"],
        "front_h": rig["turn"]["t_front"]["h"],
    }
    for file, (names, refname, dim, target) in SHEETS.items():
        path = os.path.join(D, file + ".png")
        if not os.path.exists(path):
            print("없음:", file)
            continue
        parts = split(path, os.path.join(TMP, file), names)
        got = [n for n, *_ in parts]
        if len(got) != len(names):
            print(f"주의: {file} 조각 {len(got)}개 (예상 {len(names)}개) — 이름이 어긋났을 수 있어요")
        imgs = {n: rgba(os.path.join(TMP, file, n + ".png")) for n in got}
        r = imgs.get(refname) or next(iter(imgs.values()))
        cur = (r.width if dim == "w" else r.height) * K
        scale = ref[target] / cur
        rig[file] = {n: export(n, im, scale * FIX.get(n, 1.0)) for n, im in imgs.items()}
        print(file, "scale", round(scale, 3), got)
    json.dump(rig, open(os.path.join(OUT, "rig3.json"), "w"))
    print("saved rig3")


if __name__ == "__main__":
    main()
