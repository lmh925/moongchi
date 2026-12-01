"""도트 코기 애니메이션 시험 (대기·호흡, 눈 깜빡임, 꼬리, 걷기).

정리된 도트 한 장(docs/art_tests/recraft/C_corgi_sprite_normalized.png)에서
부위별로 픽셀을 옮기고 덧그려 프레임을 만들어요. 회전·늘리기 없이 픽셀 단위로만 움직여요.

  python3 tools/art/anim_test.py  → docs/art_tests/anim/ 에 프레임 PNG, 스프라이트 시트, GIF 저장
"""
import os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, "docs/art_tests/recraft/C_corgi_sprite_normalized.png")
OUT = os.path.join(ROOT, "docs/art_tests/anim")
PAD = 4  # 위아래·좌우 여백 (움직일 공간)


# ---------- 준비 ----------
def load():
    a = np.asarray(Image.open(SRC).convert("RGBA")).copy()
    # 거의 같은 색 합치기 (정리 도구가 남긴 비슷한 색 정리)
    alpha = a[:, :, 3] > 0
    cols, counts = np.unique(a[alpha][:, :3], axis=0, return_counts=True)
    order = np.argsort(-counts)
    keep = []
    for idx in order:
        c = cols[idx].astype(int)
        if all(np.abs(c - k).sum() > 24 for k in keep):
            keep.append(c)
    keep = np.array(keep)
    px = a[:, :, :3].reshape(-1, 3).astype(int)
    near = np.abs(px[:, None, :] - keep[None, :, :]).sum(2).argmin(1)
    a[:, :, :3] = keep[near].reshape(a.shape[0], a.shape[1], 3)
    print("팔레트", len(keep), "색")
    big = np.zeros((a.shape[0] + PAD * 2, a.shape[1] + PAD * 2, 4), np.uint8)
    big[PAD:-PAD, PAD:-PAD] = a
    return big, keep


BASE, PALETTE = load()
H, W = BASE.shape[:2]
OUTLINE = PALETTE[np.argmin(PALETTE.sum(1))]


def y(v):
    return v + PAD


def x(v):
    return v + PAD


# ---------- 부위 마스크 (원본 좌표 기준) ----------
yy, xx = np.mgrid[0:H, 0:W]
oy, ox = yy - PAD, xx - PAD
solid = BASE[:, :, 3] > 0

REAR_TOP, FRONT_TOP = 74, 76  # 다리가 몸에서 갈라지는 줄 (엉덩이·어깨 관절)
LEG_TOP = REAR_TOP

# 앞다리 두 개(가까운 쪽 L3, 먼 쪽 L4) 사이 경계 x (그림을 보고 행마다 지정)
FRONT_SPLIT = {76: 56, 77: 56, 78: 55, 79: 55, 80: 55, 81: 55, 82: 56, 83: 58,
               84: 59, 85: 58, 86: 58, 87: 59, 88: 59, 89: 59}
bnd = np.full(H, 999)
for row, v in FRONT_SPLIT.items():
    bnd[y(row)] = v

L1 = solid & (oy >= REAR_TOP) & (ox <= 19)                                        # 뒷다리 (가까운 쪽)
L2 = solid & (oy >= REAR_TOP) & (ox >= 20) & np.where(oy < 78, ox <= 30, ox <= 39)  # 뒷다리 (먼 쪽)
L3 = solid & (oy >= FRONT_TOP) & (ox >= 42) & (ox < bnd[yy])                       # 앞다리 (가까운 쪽)
L4 = solid & (oy >= FRONT_TOP) & (ox >= bnd[yy]) & (ox <= 75)                      # 앞다리 (먼 쪽)
LEG_TOPS = {id(L1): REAR_TOP, id(L2): REAR_TOP, id(L3): FRONT_TOP, id(L4): FRONT_TOP}
LEGS = L1 | L2 | L3 | L4
BODY = solid & ~LEGS
HEAD = solid & (oy <= 40) & (ox >= 33)
EAR_L_TIP = solid & (oy <= 9) & (ox >= 33) & (ox <= 50)
TAIL = solid & (oy >= 43) & (oy <= 51) & (ox <= 13)

EYES = [(63, 25), (76, 25)]  # 눈 중심 (원본 좌표)


# ---------- 픽셀 연산 ----------
def layer(mask, src=None):
    src = BASE if src is None else src
    out = np.zeros_like(src)
    out[mask] = src[mask]
    return out


def shift(img, dx, dy):
    out = np.zeros_like(img)
    hs, ws = img.shape[:2]
    ys0, ys1 = max(0, -dy), min(hs, hs - dy)
    xs0, xs1 = max(0, -dx), min(ws, ws - dx)
    out[ys0 + dy:ys1 + dy, xs0 + dx:xs1 + dx] = img[ys0:ys1, xs0:xs1]
    return out


def over(dst, src):
    m = src[:, :, 3] > 0
    dst = dst.copy()
    dst[m] = src[m]
    return dst


def lift_above(img, cut_row, x0=0, x1=None):
    """cut_row 위쪽(원본 좌표)을 1픽셀 올리고, 빈 줄은 바로 아래 줄을 복사해 채워요 (늘어나는 호흡)."""
    x1 = W if x1 is None else x(x1)
    x0 = x(x0)
    c = y(cut_row)
    out = img.copy()
    out[:c - 1, x0:x1] = img[1:c, x0:x1]
    out[c - 1, x0:x1] = img[c, x0:x1]
    return out


def skew_leg(mask, dx, lift):
    """다리를 엉덩이(위)는 고정, 발(아래)은 dx만큼 옮겨 흔들어요. lift면 발을 1픽셀 들어요."""
    out = np.zeros_like(BASE)
    top = LEG_TOPS[id(mask)]
    for r in range(y(top), H):
        t = min(1.0, (r - y(top)) / 6.0)
        d = int(round(dx * t))
        rowmask = mask[r]
        if not rowmask.any():
            continue
        cols = np.where(rowmask)[0]
        rr = r - 1 if (lift and r >= y(80)) else r
        out[rr, cols + d] = BASE[r, cols]
    return out


# ---------- 눈 ----------
def eye_pixels(cx, cy):
    """눈 중심에서 이어진 어두운 픽셀 + 그 안의 반짝임."""
    cx, cy = x(cx), y(cy)
    lum = BASE[:, :, :3].astype(int).sum(2)
    dark = (lum < 200) & solid
    seen = np.zeros_like(dark)
    stack = []
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            if dark[cy + dy, cx + dx]:
                stack.append((cy + dy, cx + dx))
    while stack:
        r, c = stack.pop()
        if seen[r, c] or not dark[r, c] or abs(r - cy) > 4 or abs(c - cx) > 4:
            continue
        seen[r, c] = True
        stack += [(r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)]
    rs, cs = np.where(seen)
    box = (rs.min(), rs.max(), cs.min(), cs.max())
    m = np.zeros_like(seen)
    m[box[0]:box[1] + 1, box[2]:box[3] + 1] = True
    # 박스 안 밝은 픽셀 중 어두운 픽셀에 둘러싸인 것(반짝임)도 눈으로
    inner = m & ~seen
    for r, c in zip(*np.where(inner)):
        if seen[r, :c].any() and seen[r, c + 1:].any() and seen[:r, c].any() and seen[r + 1:, c].any():
            seen[r, c] = True
    return seen, box


def fur_around(img, mask, box):
    """눈 자리를 주변 털 색으로 채워요 (같은 줄 왼쪽·오른쪽 바깥 색)."""
    out = img.copy()
    r0, r1, c0, c1 = box
    for r in range(r0, r1 + 1):
        left = img[r, c0 - 1]
        right = img[r, c1 + 1]
        for c in range(c0, c1 + 1):
            if mask[r, c]:
                out[r, c] = left if (c - c0) < (c1 - c) else right
                if out[r, c, 3] == 0 or out[r, c, :3].sum() < 200:
                    out[r, c] = img[r0 - 1, c]
    return out


def blink(img, amount):
    """amount 0=뜬 눈, 1=반쯤, 2=감은 눈."""
    if amount == 0:
        return img
    out = img.copy()
    for cx, cy in EYES:
        m, box = eye_pixels(cx, cy)
        r0, r1, c0, c1 = box
        if amount == 1:
            # 위 절반만 눈꺼풀로 덮기
            half = (r0 + r1) // 2
            mm = m.copy()
            mm[half + 1:] = False
            out = fur_around(out, mm, (r0, half, c0, c1))
            out[half, c0:c1 + 1][m[half, c0:c1 + 1]] = np.append(OUTLINE, 255)
        else:
            out = fur_around(out, m, box)
            lr = r1 - 1
            out[lr, c0 + 1:c1] = np.append(OUTLINE, 255)
            out[lr - 1, c0] = np.append(OUTLINE, 255)
            out[lr - 1, c1] = np.append(OUTLINE, 255)
    return out


# ---------- 프레임 만들기 ----------
def look(img, dx, dy):
    """시선: 눈동자(눈 전체 덩어리)를 dx, dy픽셀 옮기고 빈 자리는 털 색으로."""
    out = img.copy()
    pieces = []
    for cx, cy in EYES:
        m, box = eye_pixels(cx, cy)
        pieces.append((m, img.copy()))
        out = fur_around(out, m, box)
    for m, src in pieces:
        e = np.zeros_like(src)
        e[m] = src[m]
        out = over(out, shift(e, dx, dy))
    return out


BLUSH = np.array([240, 140, 150, 255], np.uint8)


def happy_eyes(img):
    """웃으며 감은 눈 (^ ^) + 볼 홍조."""
    out = img.copy()
    for cx, cy in EYES:
        m, box = eye_pixels(cx, cy)
        r0, r1, c0, c1 = box
        out = fur_around(out, m, box)
        w = c1 - c0 + 1
        mid = (r0 + r1) // 2 + 1
        for i in range(w):
            d = min(i, w - 1 - i)
            rr = mid + 1 - min(d, 2)
            out[rr, c0 + i] = np.append(OUTLINE, 255)
        # 볼 홍조: 눈 아래 두 줄, 털 위에만
        for c in range(c0, c1 + 1, 2):
            rr = r1 + 2
            if out[rr, c, 3] and out[rr, c, :3].sum() > 400:
                out[rr, c] = BLUSH
    return out


EAR_R_TIP = solid & (oy <= 8) & (ox >= 70)


def compose(body_dy=0, head_dy=0, tail_dx=0, ear=0, legs=(0, 0, 0, 0), lifts=(0, 0, 0, 0), eye=0, bob=0,
            gaze=(0, 0), happy=False, ear_back=0):
    body = layer(BODY)
    if tail_dx:
        t = layer(TAIL)
        body[TAIL] = 0
        # 꼬리가 빠진 자리는 오른쪽 몸 색으로 메움
        for r in range(y(43), y(52)):
            cols = np.where(TAIL[r])[0]
            if len(cols):
                edge = cols.max() + 1
                if tail_dx < 0 and BASE[r, edge, 3]:
                    body[r, edge - 1] = BASE[r, edge]
        body = over(body, shift(t, tail_dx, 0))
    # 얼굴(눈)은 원래 좌표에서 먼저 바꾸고, 그다음 머리·몸을 움직여요
    if happy:
        body = happy_eyes(body)
    elif eye:
        body = blink(body, eye)
    elif gaze != (0, 0):
        body = look(body, *gaze)
    if ear:
        e = layer(EAR_L_TIP, body)
        body[EAR_L_TIP] = 0
        body = over(body, shift(e, ear, 0))
    if ear_back:
        for tip in (EAR_L_TIP, EAR_R_TIP):
            e = layer(tip, body)
            body[tip] = 0
            body = over(body, shift(e, -ear_back, ear_back))
    if head_dy:
        body = lift_above(body, 41, 33)
    if body_dy:
        body = lift_above(body, 60)
    far = np.zeros_like(BASE)
    near = np.zeros_like(BASE)
    far = over(far, skew_leg(L2, legs[1], lifts[1]))
    far = over(far, skew_leg(L4, legs[3], lifts[3]))
    near = over(near, skew_leg(L1, legs[0], lifts[0]))
    near = over(near, skew_leg(L3, legs[2], lifts[2]))
    img = over(far, body)
    img = over(img, near)
    if bob:
        img = shift(img, 0, -bob)
    return img


def eye_on(img_fn, eye):
    return img_fn(eye)


def idle_frames():
    """호흡 4단계 (몸 → 머리가 한 박자 늦게) × 깜빡임·귀·꼬리 섞은 32프레임 (0.12초씩)."""
    breath = [(0, 0), (1, 0), (1, 1), (0, 1)]  # (몸, 머리 추가)
    frames = []
    for i in range(32):
        b, h = breath[(i // 3) % 4]
        eye = {13: 1, 14: 2, 15: 1, 27: 1, 28: 2, 29: 1}.get(i, 0)
        ear = 1 if i in (20, 21) else 0
        frames.append(compose(body_dy=b, head_dy=h, ear=ear, eye=eye))
    return frames


def tail_frames():
    """신나서 꼬리(엉덩이) 흔들기 — 빠르게 좌우."""
    seq = [0, -1, 0, 1]
    return [compose(tail_dx=seq[i % 4], body_dy=(i // 4) % 2, eye=0) for i in range(16)]


GAZE_DIRS = {  # 이름: (눈 dx, 눈 dy, 머리 들기)
    "c": (0, 0, 0), "l": (-1, 0, 0), "r": (1, 0, 0), "u": (0, -1, 1), "d": (0, 1, 0),
    "ul": (-1, -1, 1), "ur": (1, -1, 1), "dl": (-1, 1, 0), "dr": (1, 1, 0),
}


def gaze_frames():
    """9방향 시선 (손가락 위치에 따라 고름). 위를 볼 땐 머리도 1픽셀 들어요."""
    return {k: compose(gaze=(dx, dy), head_dy=h) for k, (dx, dy, h) in GAZE_DIRS.items()}


def pet_frames():
    """쓰다듬기 반응: 웃으며 눈 감기 + 볼 홍조 + 머리를 손에 들이밀기 + 귀 젖히기 + 꼬리 빠르게."""
    seq = [0, -1, 0, 1]
    out = []
    for i in range(16):
        out.append(compose(happy=True, head_dy=1 if (i // 2) % 2 == 0 else 0, ear_back=1,
                           tail_dx=seq[i % 4], body_dy=(i // 4) % 2))
    return out


def walk_frames():
    """4프레임 걷기: 대각선 다리 두 쌍(L1+L4, L2+L3)이 번갈아 앞뒤로, 넘어가는 다리는 발을 들고 몸은 1픽셀 들썩."""
    A = [2, 0, -2, 0]
    B = [-2, 0, 2, 0]
    liftA = [0, 0, 0, 1]
    liftB = [0, 1, 0, 0]
    out = []
    for f in range(4):
        out.append(compose(legs=(A[f], B[f], B[f], A[f]),
                           lifts=(liftA[f], liftB[f], liftB[f], liftA[f]),
                           head_dy=1 if f in (1, 3) else 0,
                           bob=1 if f in (1, 3) else 0))
    return out


# ---------- 저장 ----------
def to_img(a):
    return Image.fromarray(a, "RGBA")


def save_gif(frames, path, ms, scale=4, bg=(247, 240, 228), move=0):
    imgs = []
    fw, fh = frames[0].shape[1], frames[0].shape[0]
    cw = fw + (move * len(frames) if move else 0)
    for i, f in enumerate(frames):
        canvas = Image.new("RGBA", (cw, fh + 6), bg + (255,))
        # 바닥 그림자 줄
        floor = Image.new("RGBA", (cw, 6), (232, 214, 196, 255))
        canvas.alpha_composite(floor, (0, fh))
        canvas.alpha_composite(to_img(f), (i * move, 2))
        imgs.append(canvas.convert("RGB").resize((cw * scale, (fh + 6) * scale), Image.NEAREST))
    imgs[0].save(path, save_all=True, append_images=imgs[1:], duration=ms, loop=0, disposal=2)


def main():
    os.makedirs(OUT, exist_ok=True)
    gz = gaze_frames()
    sets = {"idle": idle_frames(), "tail": tail_frames(), "walk": walk_frames(), "pet": pet_frames(),
            "gaze": [gz[k] for k in GAZE_DIRS]}
    save_gif(sets["pet"], os.path.join(OUT, "corgi_pet.gif"), 90)
    # 시선 데모: 손가락이 원을 그리며 움직일 때 따라보기
    order = ["c", "r", "ur", "u", "ul", "l", "dl", "d", "dr", "r", "c"]
    save_gif([gz[k] for k in order for _ in range(3)], os.path.join(OUT, "corgi_gaze.gif"), 110)
    for name, frames in sets.items():
        sheet = Image.new("RGBA", (W * len(frames), H))
        for i, f in enumerate(frames):
            sheet.paste(to_img(f), (i * W, 0))
        sheet.save(os.path.join(OUT, f"corgi_{name}_sheet.png"))
    save_gif(sets["idle"], os.path.join(OUT, "corgi_idle.gif"), 120)
    save_gif(sets["tail"], os.path.join(OUT, "corgi_tail.gif"), 70)
    walk = sets["walk"] * 6
    save_gif(walk, os.path.join(OUT, "corgi_walk_inplace.gif"), 130)
    save_gif(walk, os.path.join(OUT, "corgi_walk.gif"), 130, scale=3, move=2)

    # 한 편으로 이어 보기: 대기(깜빡임) → 꼬리 → 오른쪽으로 걸어갔다 돌아오기
    bg = (247, 240, 228)
    cw, ch = 220, H + 8
    scale = 4
    seq, durs = [], []

    def put(f, px, flip=False):
        c = Image.new("RGBA", (cw, ch), bg + (255,))
        c.alpha_composite(Image.new("RGBA", (cw, 8), (232, 214, 196, 255)), (0, ch - 8))
        im = to_img(f)
        if flip:
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        c.alpha_composite(im, (px, 2))
        seq.append(c.convert("RGB").resize((cw * scale, ch * scale), Image.NEAREST))

    for f in sets["idle"]:
        put(f, 20); durs.append(120)
    for f in sets["tail"]:
        put(f, 20); durs.append(70)
    px = 20
    for i in range(36):
        put(sets["walk"][i % 4], px); durs.append(110); px += 3
    for f in sets["idle"][:12]:
        put(f, px, flip=True); durs.append(120)
    for i in range(36):
        px -= 3
        put(sets["walk"][i % 4], px, flip=True); durs.append(110)
    seq[0].save(os.path.join(OUT, "corgi_demo.gif"), save_all=True, append_images=seq[1:],
                duration=durs, loop=0, disposal=2)
    print("저장:", OUT)


if __name__ == "__main__":
    main()
