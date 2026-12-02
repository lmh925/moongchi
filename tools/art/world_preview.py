"""세계 그림 검수 페이지를 만들어요 (멍뭉런 움직이는 미리보기 · 집 방 낮/밤 + 가구 · UI).

  python3 tools/art/world_preview.py
  → docs/art_tests/codex/world/preview/index.html (+ assets/*.webp)
"""
import glob
import json
import os
import shutil
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
W = os.path.join(ROOT, "docs/art_tests/codex/world")
OUT = os.path.join(W, "preview")
A = os.path.join(OUT, "assets")
CORGI = os.path.join(ROOT, "docs/art_tests/codex/a_corgi/play/assets")
MAPS = ["meadow", "beach", "snow", "candy"]
MAP_NAMES = {"meadow": "초록 들판", "beach": "햇살 바닷가", "snow": "눈꽃 마을", "candy": "사탕 나라"}
OBJ_KEYS = ["low", "blocks", "crates", "line", "bird1", "bird2", "plat", "coin", "holeL", "holeR"]


def save(img, name, h=None, maxw=None, q=86):
    img = img.convert("RGBA")
    if h and img.height > h:
        img = img.resize((round(img.width * h / img.height), h), Image.LANCZOS)
    if maxw and img.width > maxw:
        img = img.resize((maxw, round(img.height * maxw / img.width)), Image.LANCZOS)
    img.save(os.path.join(A, name), "WEBP", quality=q, method=6)
    return {"src": f"assets/{name}", "w": img.width, "h": img.height}


def main():
    shutil.rmtree(OUT, ignore_errors=True)
    os.makedirs(A)
    data = {"maps": {}, "corgi": {}, "room": {}, "furni": [], "icons": [], "ui": [], "items": [], "finish": [], "sheets": []}
    for m in MAPS:
        d = {}
        d["far"] = save(Image.open(f"{W}/run_{m}_far_loop.png"), f"{m}_far.webp", h=360)
        d["near"] = save(Image.open(f"{W}/run_{m}_near_loop.png"), f"{m}_near.webp", h=360)
        d["ground"] = save(Image.open(f"{W}/run_{m}_ground_loop.png"), f"{m}_ground.webp", h=110)
        parts = sorted(glob.glob(f"{W}/parts/run_{m}_objects/*.png"))
        d["obj"] = {k: save(Image.open(p), f"{m}_{k}.webp", maxw=220, h=220) for k, p in zip(OBJ_KEYS, parts)}
        data["maps"][m] = {"name": MAP_NAMES[m], **d}
    for n in ["run_1", "run_2", "run_3", "run_4", "run_5", "run_6", "j_up", "j_peak", "j_fall", "j_land", "slide_1", "slide_2", "pose_sit", "pose_front"]:
        p = f"{CORGI}/{n}.webp"
        if os.path.exists(p):
            data["corgi"][n] = save(Image.open(p), f"corgi_{n}.webp", h=200)
    data["room"]["day"] = save(Image.open(f"{W}/room_day.png"), "room_day.webp", h=900)
    data["room"]["night"] = save(Image.open(f"{W}/room_night.png"), "room_night.webp", h=900)
    for s in ["furniture_1", "furniture_2"]:
        for i, p in enumerate(sorted(glob.glob(f"{W}/parts/{s}/*.png"))):
            data["furni"].append(save(Image.open(p), f"{s}_{i}.webp", h=240, maxw=300))
    for s in ["ui_icons_1", "ui_icons_2"]:
        for i, p in enumerate(sorted(glob.glob(f"{W}/parts/{s}/*.png"))):
            data["icons"].append(save(Image.open(p), f"{s}_{i}.webp", h=128, maxw=128))
    for i, p in enumerate(sorted(glob.glob(f"{W}/parts/ui_panels/*.png"))):
        data["ui"].append(save(Image.open(p), f"ui_panels_{i}.webp", h=260, maxw=560))
    for i, p in enumerate(sorted(glob.glob(f"{W}/parts/run_items/*.png"))):
        data["items"].append(save(Image.open(p), f"items_{i}.webp", h=128, maxw=128))
    for i, p in enumerate(sorted(glob.glob(f"{W}/parts/run_finish/*.png"))):
        data["finish"].append(save(Image.open(p), f"finish_{i}.webp", h=420, maxw=520))
    for p in sorted(glob.glob(f"{W}/*.png")):
        b = os.path.basename(p)[:-4]
        if b.startswith("_") or b.endswith("_loop") or b.endswith("_check"):
            continue
        data["sheets"].append({"name": b, **save(Image.open(p), f"sheet_{b}.webp", maxw=640, q=78)})
    tpl = open(os.path.join(ROOT, "tools/art/world_preview_template.html"), encoding="utf-8").read()
    open(os.path.join(OUT, "index.html"), "w", encoding="utf-8").write(tpl.replace("/*DATA*/null", json.dumps(data, ensure_ascii=False)))
    total = sum(os.path.getsize(os.path.join(A, f)) for f in os.listdir(A))
    print("assets", len(os.listdir(A)), f"{total / 1e6:.1f}MB")


if __name__ == "__main__":
    main()
