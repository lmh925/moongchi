"""옷 입히기 시험: 자세마다 옷을 따로 그리지 않고 자동으로 입혀요.

  1) 몸에 칠하기: 몸통 영역에 옷 색·무늬를 칠하고, 강아지 원래 명암을 옷에 옮겨요 (티셔츠·우비·스웨터).
  2) 붙이기: 머리 위·목 뒤 '붙는 점'을 자세마다 따라가서 소품을 붙여요 (모자·망토).

부위 정보는 '부위 색칠 그림'을 자세 만드는 과정에 똑같이 통과시켜서 얻어요.
그래서 새 자세가 생겨도 옷 규칙을 다시 만들 필요가 없어요.

  python3 tools/art/outfit_test.py → docs/art_tests/outfit/
"""
import os
import sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import anim_test as A  # noqa: E402
import pose_test as P  # noqa: E402

OUT = os.path.join(A.ROOT, "docs/art_tests/outfit")
PAD = A.PAD
REAL = A.BASE.copy()

# ---------- 부위 색칠 그림 ----------
LBL = {"head": (255, 0, 0), "torso": (0, 200, 0), "leg": (0, 0, 255), "tail": (255, 0, 255),
       "hat": (10, 250, 250), "neck": (250, 250, 10)}
oy, ox = A.oy, A.ox
solid = A.solid
head = solid & (((oy <= 40) & (ox >= 33)) | ((oy <= 45) & (ox >= 62)))
legs = A.LEGS
tail = A.TAIL
torso = solid & ~head & ~legs & ~tail

lab = np.zeros_like(REAL)
for m, k in [(head, "head"), (torso, "torso"), (legs, "leg"), (tail, "tail")]:
    lab[m, :3] = LBL[k]
    lab[m, 3] = 255
# 붙는 점 (원본 좌표): 머리 꼭대기(두 귀 사이), 목 뒤
lab[15 + PAD, 62 + PAD, :3] = LBL["hat"]
lab[46 + PAD, 40 + PAD, :3] = LBL["neck"]


def run_both(fn):
    """같은 자세 함수를 진짜 그림과 부위 그림에 똑같이 적용해요."""
    A.BASE = REAL
    real = fn()
    A.BASE = lab
    saved = A.OUTLINE.copy()
    blink = A.blink
    A.blink = lambda img, amount: img  # 부위 그림에는 눈이 없어요
    lb = fn()
    A.blink = blink
    A.BASE = REAL
    A.OUTLINE[:] = saved
    return real, lb


def decode(lb):
    """부위 그림 → 부위 이름 배열. 외곽선 등으로 바뀐 픽셀은 이웃 부위로 채워요."""
    names = list(LBL)
    cols = np.array([LBL[n] for n in names])
    h, w = lb.shape[:2]
    out = np.full((h, w), -1)
    a = lb[:, :, 3] > 0
    d = np.abs(lb[:, :, :3].astype(int)[:, :, None, :] - cols[None, None]).sum(3)
    best = d.argmin(2)
    ok = a & (d.min(2) < 30)
    out[ok] = best[ok]
    anchors = {}
    for n in ("hat", "neck"):
        k = names.index(n)
        ys, xs = np.where(out == k)
        if len(ys):
            anchors[n] = (int(ys.mean()), int(xs.mean()))
            out[out == k] = names.index("head" if n == "hat" else "torso")
    # 빈 칸(외곽선 등) 채우기: 이웃 부위 복사 반복
    for _ in range(4):
        miss = a & (out < 0)
        if not miss.any():
            break
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            src = np.roll(np.roll(out, dy, 0), dx, 1)
            fill = miss & (src >= 0) & (out < 0)
            out[fill] = src[fill]
    return out, anchors, names


# ---------- 옷 정의 ----------
def hexc(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)] + [255], np.uint8)


OUTFITS = {
    "stripe": {"name": "줄무늬 티셔츠", "a": ["#f4f1ec", "#d9d4cc", "#b9b2a8"], "b": ["#3d5a99", "#2f477c", "#22355f"],
               "pattern": "stripes", "trim": ["#e8574e", "#c2413a", "#9a3029"]},
    "rain": {"name": "노란 우비", "a": ["#ffd84a", "#f2b62a", "#cf8f1c"], "pattern": "solid",
             "trim": ["#f2b62a", "#cf8f1c", "#a86d12"], "buttons": "#5a4a8a", "hat": "rain"},
    "sweater": {"name": "크리스마스 스웨터", "a": ["#e0474c", "#bf3439", "#92252a"], "b": ["#ffffff", "#e8e4ee", "#cfc8d8"],
                "pattern": "snow", "trim": ["#2f8a57", "#226c43", "#18502f"]},
    "cape": {"name": "슈퍼히어로 망토", "cape": ["#e2343c", "#b52530", "#861a23"]},
}


def tone_of(real, mask):
    """원래 털의 밝기 → 0(밝음)·1(보통)·2(그림자)."""
    lum = real[:, :, :3].astype(int).sum(2)
    t = np.ones(lum.shape, int)
    vals = lum[mask & (lum > 150)]
    if len(vals):
        hi, lo = np.percentile(vals, 75), np.percentile(vals, 30)
        t[lum >= hi] = 0
        t[lum < lo] = 2
    return t


def paint_body(real, reg, names, spec, anchors):
    img = real.copy()
    T = names.index("torso")
    tors = reg == T
    lum = real[:, :, :3].astype(int).sum(2)
    inner = tors & (lum > 150)  # 외곽선은 그대로 둬요
    tone = tone_of(real, tors)
    H, W = reg.shape
    yy, xx = np.mgrid[0:H, 0:W]
    a = [hexc(c) for c in spec["a"]]
    b = [hexc(c) for c in spec.get("b", spec["a"])]
    trim = [hexc(c) for c in spec["trim"]]
    # 무늬: 자세가 바뀌어도 몸에 붙어 있도록 목 뒤 점 기준 좌표로
    ny, nx = anchors.get("neck", (0, 0))
    ry, rx = yy - ny, xx - nx
    if spec["pattern"] == "stripes":
        use_b = ((ry // 3) % 2) == 1
    elif spec["pattern"] == "snow":
        use_b = ((ry % 6 == 2) & (rx % 6 == 1)) | ((ry % 6 == 5) & (rx % 6 == 4))
    else:
        use_b = np.zeros_like(tors)
    for k in range(3):
        m = inner & (tone == k)
        img[m & ~use_b] = a[k]
        img[m & use_b] = b[k]
    # 목둘레·소매(다리와 만나는 곳)·꼬리 쪽 끝단: 다른 부위와 맞닿은 옷 픽셀 2줄
    other = (reg >= 0) & ~tors & (reg != names.index("tail"))
    near = np.zeros_like(tors)
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            if abs(dy) + abs(dx) <= 2:
                near |= np.roll(np.roll(other, dy, 0), dx, 1)
    edge = inner & near
    img[edge & (tone == 0)] = trim[0]
    img[edge & (tone == 1)] = trim[1]
    img[edge & (tone == 2)] = trim[2]
    # 옷과 몸 사이 경계선 (옷 쪽 한 줄)
    touch = np.zeros_like(tors)
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        touch |= np.roll(np.roll(other & (lum > 150), dy, 0), dx, 1)
    img[inner & touch] = trim[2]
    # 단추
    if spec.get("buttons"):
        col = hexc(spec["buttons"])
        ys, xs = np.where(inner & (tone <= 1))
        if len(ys):
            cx = int(np.percentile(xs, 88))
            top = ys[xs == cx].min() if (xs == cx).any() else ys.min()
            for k in range(3):
                y = top + 5 + k * 5
                if 0 <= y < H and inner[y, cx]:
                    img[y, cx] = col
    return img


def draw_cape(img, reg, names, anchors, spec, wave=0):
    """목 뒤에서 등을 따라 늘어지는 망토. 등 윤곽을 따라가서 어떤 자세에도 맞춰요."""
    if "neck" not in anchors:
        return img
    out = img.copy()
    c = [hexc(x) for x in spec["cape"]]
    ol = np.append(A.OUTLINE, 255).astype(np.uint8)
    ny, nx = anchors["neck"]
    body = reg == names.index("torso")  # 등 윤곽은 몸통만 보고 따라가요 (귀·머리 제외)
    H, W = reg.shape
    L = 40
    cols = []
    for i, x in enumerate(range(nx, max(nx - L, 0), -1)):
        ys = np.where(body[:, x])[0]
        if not len(ys):
            break
        top = ys.min()
        drop = 6 + int(i * 0.45) + (1 if ((i + wave) // 5) % 2 else 0)
        cols.append((x, top - 1, top + drop))
    for j, (x, y0, y1) in enumerate(cols):
        for y in range(max(0, y0), min(H, y1 + 1)):
            k = 0 if y - y0 < 2 else (1 if y - y0 < (y1 - y0) * 0.7 else 2)
            out[y, x] = c[k]
        out[max(0, y0 - 1), x] = ol
        if y1 + 1 < H:
            out[y1 + 1, x] = ol
    if cols:
        x, y0, y1 = cols[-1]
        for y in range(max(0, y0 - 1), min(H, y1 + 2)):
            out[y, max(0, x - 1)] = ol
    # 목 매듭
    out[ny - 1:ny + 2, nx:nx + 2] = c[1]
    return out


RAIN_HAT = [
    "....OOOOOO....",
    "...OYYYYYYO...",
    "..OYyYYYYYYO..",
    "..OYYYYYYYYO..",
    "OOOYYYYYYYYOOO",
    "OYYYYYYYYYYYYO",
    "ODDDDDDDDDDDDO",
    ".OOOOOOOOOOOO.",
]


def draw_hat(img, anchors, kind):
    if "hat" not in anchors:
        return img
    out = img.copy()
    pal = {"O": np.append(A.OUTLINE, 255).astype(np.uint8), "Y": hexc("#ffd84a"), "y": hexc("#fff3b0"), "D": hexc("#cf8f1c")}
    hy, hx = anchors["hat"]
    rows = RAIN_HAT
    h, w = len(rows), len(rows[0])
    y0, x0 = hy - h + 1, hx - w // 2
    for r, row in enumerate(rows):
        for k, ch in enumerate(row):
            if ch in pal and 0 <= y0 + r < out.shape[0] and 0 <= x0 + k < out.shape[1]:
                out[y0 + r, x0 + k] = pal[ch]
    return out


def dress(real, lb, key, wave=0):
    reg, anchors, names = decode(lb)
    spec = OUTFITS[key]
    img = real
    if "a" in spec:
        img = paint_body(img, reg, names, spec, anchors)
    if spec.get("cape"):
        img = draw_cape(img, reg, names, anchors, spec, wave)
    if spec.get("hat"):
        img = draw_hat(img, anchors, spec["hat"])
    return img


# ---------- 실행 ----------
def poses():
    walk = A.walk_frames
    return {
        "서기": lambda: P.widen(A.compose()),
        "걷기": lambda: P.widen(walk()[1]),
        "앉기": P.sit,
        "엎드리기": P.lie,
    }


def main():
    os.makedirs(OUT, exist_ok=True)
    ps = {k: run_both(f) for k, f in poses().items()}
    keys = ["none"] + list(OUTFITS)
    fw, fh = next(iter(ps.values()))[0].shape[1], next(iter(ps.values()))[0].shape[0]
    grid = Image.new("RGBA", (fw * len(ps), fh * len(keys)), (247, 240, 228, 255))
    for r, key in enumerate(keys):
        for c, (pn, (real, lb)) in enumerate(ps.items()):
            img = real if key == "none" else dress(real, lb, key)
            grid.alpha_composite(Image.fromarray(img, "RGBA"), (c * fw, r * fh))
    grid.save(os.path.join(OUT, "outfit_grid.png"))
    grid.resize((grid.width * 3, grid.height * 3), Image.NEAREST).save(os.path.join(OUT, "outfit_grid_x3.png"))

    # 걷기 GIF: 옷마다 한 줄
    A.BASE = REAL
    wf = [P.widen(f) for f in A.walk_frames()]
    A.BASE = lab
    saved = A.OUTLINE.copy()
    wl = [P.widen(f) for f in A.walk_frames()]
    A.BASE = REAL
    A.OUTLINE[:] = saved
    frames = []
    for i in range(16):
        f = i % 4
        row = Image.new("RGBA", (fw * 4, fh + 4), (247, 240, 228, 255))
        row.alpha_composite(Image.new("RGBA", (fw * 4, 4), (232, 214, 196, 255)), (0, fh))
        for c, key in enumerate(["stripe", "rain", "sweater", "cape"]):
            row.alpha_composite(Image.fromarray(dress(wf[f], wl[f], key, wave=i), "RGBA"), (c * fw, 0))
        frames.append(row.convert("RGB").resize((row.width * 3, row.height * 3), Image.NEAREST))
    frames[0].save(os.path.join(OUT, "outfit_walk.gif"), save_all=True, append_images=frames[1:], duration=130, loop=0)
    print("저장:", OUT)


if __name__ == "__main__":
    main()
