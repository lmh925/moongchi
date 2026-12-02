"""견종 하나를 게임용 리그로 조립해요 (코기에서 손으로 맞춘 과정을 견종 공통으로 자동화).

  python3 tools/art/breed_build.py <견종폴더>
결과: <견종폴더>/play/assets/*.webp, <견종폴더>/play/rig.json

필요한 파일 (breed_sheets.py로 생성): base.png, body_only.png, tail_only.png, head_expressions.png, head_front.png,
pose_sheet.png, turnaround.png, walk_sheet.png, walk_front.png, walk_back.png, petted.png, run_cycle.png, run_jump.png,
run_actions.png, k_care.png, k_rest.png, k_tricks1.png, k_tricks2.png, k_play.png, k_bath.png
선택: <견종폴더>/fix.json — 시트 안에서 크기가 다르게 그려진 프레임 배율 보정 {"이름": 배율}
"""
import json
import os
import sys
import numpy as np
import cv2
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from split_sheet import split  # noqa: E402

D = os.path.abspath(sys.argv[1])
OUT = os.path.join(D, "play")
TMP = os.path.join(D, "_split")
K = 0.4
FIX = json.load(open(os.path.join(D, "fix.json"))) if os.path.exists(os.path.join(D, "fix.json")) else {}


def rgba(p):
    a = np.asarray(Image.open(p).convert("RGBA")).copy()
    a[a[:, :, 3] < 40] = 0
    return Image.fromarray(a, "RGBA")


def on_white(a):
    a = a.astype(np.float32)
    return (a[:, :, :3] * (a[:, :, 3:] / 255) + 255 * (1 - a[:, :, 3:] / 255)).astype(np.float32)


def save(name, im):
    im.save(os.path.join(OUT, "assets", name + ".webp"), quality=88, method=6)


def export(name, img, scale):
    im = img.resize((max(1, int(img.width * scale * K)), max(1, int(img.height * scale * K))), Image.LANCZOS)
    im = im.crop(im.getbbox())
    save(name, im)
    a = np.asarray(im)[:, :, 3]
    return {"w": im.width, "h": im.height, "bottom": int(np.where(a.any(1))[0].max())}


def match(tgt_img, piece, scales):
    """piece를 여러 크기로 바꿔 tgt에서 가장 비슷한 위치를 찾아요 → (점수, 배율, x, y)."""
    tgt = on_white(np.asarray(tgt_img))
    pad = 150
    tgt = cv2.copyMakeBorder(tgt, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=(255, 255, 255))
    src = np.asarray(piece).astype(np.float32)
    best = None
    for s in scales:
        q = cv2.resize(src, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
        if q.shape[0] >= tgt.shape[0] or q.shape[1] >= tgt.shape[1]:
            continue
        m = (q[:, :, 3] > 128).astype(np.float32)
        r = cv2.matchTemplate(tgt, on_white(q), cv2.TM_SQDIFF, mask=np.dstack([m] * 3)) / max(m.sum(), 1)
        v, _, loc, _ = cv2.minMaxLoc(r)
        if best is None or v < best[0]:
            best = (v, s, loc[0] - pad, loc[1] - pad)
    return best


def headw(img):
    """정면 그림의 얼굴 폭: 위쪽 45% 줄 중 가장 넓은 폭."""
    a = np.asarray(img)[:, :, 3]
    return float((a[: int(a.shape[0] * 0.45)] > 0).sum(1).max())


def same_canvas(path, base_size):
    im = rgba(path)
    if im.size != base_size:
        im = im.resize(base_size, Image.LANCZOS)
    return im


def sheet(file, names, scale_fn):
    parts = split(os.path.join(D, file), os.path.join(TMP, file[:-4]), names)
    got = [n for n, *_ in parts]
    if len(got) != len(names):
        print(f"  주의: {file} 조각 {len(got)}개 (예상 {len(names)}개)")
    imgs = {n: rgba(os.path.join(TMP, file[:-4], n + ".png")) for n in got}
    scale = scale_fn(imgs)
    print(f"  {file}: 배율 {scale:.3f}")
    return {n: export(n, im, scale * FIX.get(n, 1.0)) for n, im in imgs.items()}, scale


def main():
    os.makedirs(os.path.join(OUT, "assets"), exist_ok=True)
    base = rgba(os.path.join(D, "base.png"))
    ba = np.asarray(base)[:, :, 3]
    ys, xs = np.where(ba > 128)
    bx0, bx1, by0, ground = int(xs.min()), int(xs.max()), int(ys.min()), int(ys.max())
    stand_w = bx1 - bx0
    rig = {"k": K, "ground": round(ground * K, 1), "bodyBox": [round(bx0 * K, 1), round(bx1 * K, 1)], "parts": {}, "poses": {}, "walk": []}

    def part(name, img, x, y, scale=1.0):
        w, h = int(img.width * scale * K), int(img.height * scale * K)
        im = img.resize((w, h), Image.LANCZOS)
        bb = im.getbbox()
        im = im.crop(bb)
        save(name, im)
        return {"x": round(x * K + bb[0], 1), "y": round(y * K + bb[1], 1), "w": im.width, "h": im.height}

    # 1) 몸(머리·꼬리 뺀 것)과 꼬리: 기준 그림과 같은 캔버스라 위치 그대로
    body = same_canvas(os.path.join(D, "body_only.png"), base.size)
    tail = same_canvas(os.path.join(D, "tail_only.png"), base.size)
    rig["parts"]["body"] = part("body", body, 0, 0)
    rig["parts"]["tail"] = part("tail", tail, 0, 0)

    # 2) 옆 표정 머리: 중립 머리로 배율을 찾고, 표정마다 위치만 다시 찾아요
    heads = ["neutral", "blink", "happy", "sleepy", "surprised", "sad"]
    split(os.path.join(D, "head_expressions.png"), os.path.join(TMP, "heads"), heads)
    neutral = rgba(os.path.join(TMP, "heads", "neutral.png"))
    v, hs, hx, hy = match(base, neutral, np.arange(0.5, 1.8, 0.03))
    print(f"  머리 배율 {hs:.2f} 위치 ({hx},{hy})")
    for e in heads:
        img = rgba(os.path.join(TMP, "heads", e + ".png"))
        _, _, x, y = match(base, img, [hs])
        rig["parts"]["head_" + e] = part("head_" + e, img, x, y, hs)
    hp = rig["parts"]["head_neutral"]
    tp = rig["parts"]["tail"]
    rig["pivots"] = {"neck": [round(hp["x"] + hp["w"] * 0.33, 1), round(hp["y"] + hp["h"] * 0.9, 1)],
                     "tail": [round(tp["x"] + tp["w"] * 0.8, 1), round(tp["y"] + tp["h"] * 0.85, 1)],
                     "breath": [round((bx0 + bx1) / 2 * K, 1), round(ground * K, 1)]}

    # 3) 기본 자세: 엎드린 길이 = 서 있는 길이
    pnames = ["sit", "lie", "front", "tilt"]
    split(os.path.join(D, "pose_sheet.png"), os.path.join(TMP, "poses"), pnames)
    lie = rgba(os.path.join(TMP, "poses", "lie.png"))
    ps = stand_w / lie.width
    # 보정: 엎드릴 때 앞발을 더 뻗는 견종이 있어서, 정면 그림끼리 얼굴 폭을 비교해 배율을 고쳐요
    split(os.path.join(D, "turnaround.png"), os.path.join(TMP, "turn_ref"), ["t_side", "t_q_front", "t_front", "t_q_back", "t_back"])
    t_side = rgba(os.path.join(TMP, "turn_ref", "t_side.png"))
    t_front = rgba(os.path.join(TMP, "turn_ref", "t_front.png"))
    p_front = rgba(os.path.join(TMP, "poses", "front.png"))
    turn_s = stand_w / t_side.width
    corr = (headw(t_front) * turn_s) / (headw(p_front) * ps)
    print(f"  자세 시트 배율 {ps:.3f} → 얼굴 폭 보정 x{corr:.2f}")
    ps *= corr
    for p in pnames:
        img = rgba(os.path.join(TMP, "poses", p + ".png"))
        im = img.resize((int(img.width * ps * K), int(img.height * ps * K)), Image.LANCZOS)
        im = im.crop(im.getbbox())
        save("pose_" + p, im)
        x = bx1 * K - im.width if p in ("sit", "lie") else hp["x"] + hp["w"] / 2 - im.width / 2
        rig["poses"][p] = {"x": round(x, 1), "y": round(ground * K - im.height, 1), "w": im.width, "h": im.height}

    # 4) 옆 걷기: 프레임 길이 = 서 있는 길이 (가운데 프레임 기준)
    wn = [f"w{i}" for i in range(1, 7)]
    split(os.path.join(D, "walk_sheet.png"), os.path.join(TMP, "walk"), wn)
    wimgs = [rgba(os.path.join(TMP, "walk", n + ".png")) for n in wn]
    ws = stand_w / float(np.median([w.width for w in wimgs]))
    for i, img in enumerate(wimgs, 1):
        im = img.resize((int(img.width * ws * K), int(img.height * ws * K)), Image.LANCZOS)
        im = im.crop(im.getbbox())
        save(f"walk_{i}", im)
        rig["walk"].append({"x": round((bx0 + bx1) / 2 * K - im.width / 2, 1), "y": round(ground * K - im.height, 1), "w": im.width, "h": im.height})

    by_w = lambda ref: (lambda imgs: stand_w / (imgs.get(ref) or next(iter(imgs.values()))).width)  # noqa: E731
    rig["turn"], _ = sheet("turnaround.png", ["t_side", "t_q_front", "t_front", "t_q_back", "t_back"], by_w("t_side"))
    fh, bh = rig["turn"]["t_front"]["h"], rig["turn"]["t_back"]["h"]
    by_h = lambda ref, target: (lambda imgs: target / ((imgs.get(ref) or next(iter(imgs.values()))).height * K))  # noqa: E731
    rig["walk_front"], _ = sheet("walk_front.png", [f"wf_{i}" for i in range(1, 7)], by_h("wf_1", fh))
    rig["walk_back"], _ = sheet("walk_back.png", [f"wb_{i}" for i in range(1, 7)], by_h("wb_1", bh))
    rig["petted"], _ = sheet("petted.png", ["pet_1", "pet_2", "pet_belly"], by_w("pet_1"))
    rig["run"], _ = sheet("run_cycle.png", [f"run_{i}" for i in range(1, 7)], by_w("run_3"))
    rig["jump"], _ = sheet("run_jump.png", ["j_crouch", "j_up", "j_peak", "j_fall", "j_land", "j_ball"], by_w("j_land"))
    rig["act"], _ = sheet("run_actions.png", ["slide_1", "slide_2", "hurt", "pit", "ready", "over", "cheer", "catch"], by_w("catch"))
    sit_h = rig["poses"]["sit"]["h"]
    rig["k_care"], _ = sheet("k_care.png", ["eat_1", "eat_2", "drink_1", "drink_2", "sniff_1", "sniff_2", "dig_1", "dig_2"], by_w("sniff_1"))
    rig["k_rest"], _ = sheet("k_rest.png", ["sleep_1", "sleep_2", "yawn", "stretch", "side_lie", "scratch"], by_h("yawn", sit_h))
    rig["k_tricks1"], _ = sheet("k_tricks1.png", ["paw", "highfive", "wave_1", "wave_2", "beg", "hind", "dance_1", "dance_2"], by_h("paw", sit_h))
    rig["k_tricks2"], _ = sheet("k_tricks2.png", ["dead", "roll_1", "roll_2", "roll_3", "roll_4", "hide", "howl", "proud"], by_h("proud", sit_h))
    rig["k_play"], _ = sheet("k_play.png", ["bow", "tug_1", "tug_2", "carry", "catch_air", "startled", "beg_front", "catch_front"], by_w("carry"))
    rig["k_bath"], _ = sheet("k_bath.png", ["shake_1", "shake_2", "shake_3", "wet", "towel"], by_h("shake_3", fh))
    # 정면 표정 머리: 정면 그림 머리 폭(위쪽 45%의 가장 넓은 폭)에 맞춤
    front = rgba(os.path.join(TMP, "turnaround", "t_front.png"))
    fa = np.asarray(front)[:, :, 3]
    head_w = (fa[: int(fa.shape[0] * 0.45)] > 0).sum(1).max()
    fnames = ["hf_neutral", "hf_blink", "hf_happy", "hf_sleepy", "hf_surprised", "hf_sad"]
    split(os.path.join(D, "head_front.png"), os.path.join(TMP, "head_front"), fnames)
    n0 = rgba(os.path.join(TMP, "head_front", "hf_neutral.png"))
    tscale = rig["turn"]["t_front"]["w"] / (front.width * K)
    hsf = head_w * tscale / n0.width
    rig["head_front"] = {n: export(n, rgba(os.path.join(TMP, "head_front", n + ".png")), hsf) for n in fnames
                         if os.path.exists(os.path.join(TMP, "head_front", n + ".png"))}
    json.dump(rig, open(os.path.join(OUT, "rig.json"), "w"))
    print("saved", os.path.join(OUT, "rig.json"))


if __name__ == "__main__":
    main()
