"""도트 코기 새 자세 시험 (눕기·앉기) — 원본 도트를 바탕으로 픽셀을 옮기고 손으로 찍어 만들어요.

  python3 tools/art/pose_test.py  → docs/art_tests/anim/ 에 corgi_lie.png, corgi_sit.png, 전환 시트, GIF
"""
import os
import sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import anim_test as A  # noqa: E402

PAD = A.PAD
BASE, H, W = A.BASE, A.H, A.W
OUT = A.OUT
FLOOR = 89 + PAD  # 발바닥 줄 (패딩 포함 좌표)
EXTRA = 14        # 앞발을 뻗을 오른쪽 여백

OUTLINE = np.append(A.OUTLINE, 255).astype(np.uint8)


def canvas():
    return np.zeros((H, W + EXTRA, 4), np.uint8)


def widen(img):
    c = canvas()
    c[:, :W] = img
    return c


def color_at(ox, oy):
    return BASE[oy + PAD, ox + PAD].copy()


SHADE = color_at(10, 60)      # 몸통 그림자(진한 주황)
for cand in [(9, 63), (5, 64), (3, 66)]:
    c = color_at(*cand)
    if c[3] and c[:3].astype(int).sum() < SHADE[:3].astype(int).sum() and c[:3].astype(int).sum() > 200:
        SHADE = c


def paste(dst, src, dx, dy):
    return A.over(dst, A.shift(src, dx, dy))


def piece(mask, rows):
    """마스크에서 원본 행 범위만 잘라낸 조각."""
    m = mask & (A.oy >= rows[0]) & (A.oy <= rows[1])
    return A.layer(m)


def close_bottom(img, floor=FLOOR):
    """바닥에 닿은 몸의 아래 가장자리에 외곽선을 그어요. 바닥 아래로 나간 픽셀은 지워요."""
    img[floor + 1:] = 0
    a = img[:, :, 3] > 0
    for c in range(img.shape[1]):
        rows = np.where(a[:, c])[0]
        if len(rows) == 0:
            continue
        r = rows.max()
        if img[r, c, :3].astype(int).sum() > 120:
            img[r, c] = OUTLINE
    return img


def close_edges(img):
    """투명과 맞닿은 밝은 픽셀(외곽선이 끊긴 곳)을 외곽선으로 바꿔요."""
    a = img[:, :, 3] > 0
    pad = np.pad(a, 1)
    edge = a & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
    lum = img[:, :, :3].astype(int).sum(2)
    fix = edge & (lum > 120)
    img[fix] = OUTLINE
    return img


def arc(img, cx, cy, r, color, a0, a1):
    """픽셀 호 (각도 a0~a1도). 허벅지 윤곽 같은 작은 선에만 써요."""
    pts = set()
    for t in np.linspace(np.radians(a0), np.radians(a1), 200):
        pts.add((int(round(cy - r * np.sin(t))), int(round(cx + r * np.cos(t)))))
    for rr, cc in pts:
        if 0 <= rr < img.shape[0] and 0 <= cc < img.shape[1] and img[rr, cc, 3]:
            img[rr, cc] = color
    return img


# ---------- 눕기 (스핑크스 자세: 배를 바닥에 대고 앞발을 앞으로) ----------
def lie(eye=1, drop=12):
    body = A.layer(A.BODY)
    if eye:
        body = A.blink(body, eye)
    body = widen(A.shift(body, 0, drop))
    body = close_bottom(body)
    # 뒷발: 엉덩이 아래로 접어 넣은 발 (가까운 뒷다리의 발 부분을 재사용)
    hind = widen(piece(A.L1, (82, 89)))
    body = paste(body, hind, 16, 0)
    # 앞발: 먼 쪽(회색)을 뒤에, 가까운 쪽(흰 양말)을 앞에 — 가슴 앞으로 뻗음
    far = widen(piece(A.L4, (82, 89)))
    near = widen(piece(A.L3, (82, 89)))
    out = paste(canvas(), far, 14, 0)
    out = A.over(out, body)
    out = paste(out, near, 22, 0)
    return close_edges(out)


# ---------- 앉기 (엉덩이를 바닥에, 앞다리는 곧게) ----------
def sit(k=0.30, pivot=44):
    keep = A.BODY | A.L3 | A.L4
    src = A.layer(keep)
    out = np.zeros_like(src)
    head = A.HEAD
    for c in range(W):
        ox = c - PAD
        dy = int(round((pivot - ox) * k)) if ox < pivot else 0
        col = src[:, c]
        movable = (col[:, 3] > 0) & ~head[:, c] & ~(A.L3[:, c] | A.L4[:, c])
        fixed = (col[:, 3] > 0) & ~movable
        # 고정 부분(머리·앞다리)
        out[fixed, c] = col[fixed]
        # 움직이는 부분(몸통 뒤쪽)은 아래로
        rows = np.where(movable)[0]
        for r in rows:
            rr = r + dy
            if rr < H and out[rr, c, 3] == 0:
                out[rr, c] = col[r]
    out = widen(out)
    # 엉덩이를 둥글게: 뒤쪽 아래 모서리를 원 바깥은 깎아요
    cx, cy, r = 19 + PAD, 74 + PAD, 17
    yy, xx = np.mgrid[0:out.shape[0], 0:out.shape[1]]
    carve = (xx < cx) & (yy > cy) & ((xx - cx) ** 2 + (yy - cy) ** 2 > r * r)
    out[carve] = 0
    out = close_bottom(out)
    out = close_edges(out)
    # 허벅지: 엉덩이 안쪽에 그림자 호 두 줄 (접힌 뒷다리 윤곽)
    out = arc(out, 21 + PAD, 82 + PAD, 10, SHADE, 70, 200)
    out = arc(out, 21 + PAD, 82 + PAD, 9, SHADE, 90, 190)
    out = arc(out, 21 + PAD, 82 + PAD, 11, OUTLINE, 95, 175)
    # 뒷발: 허벅지 앞에 발 하나
    hind = widen(piece(A.L1, (82, 89)))
    out = paste(out, hind, 20, 0)
    return close_edges(out)


def stand():
    return widen(A.compose())


def mid(a, b):
    """두 자세 사이 1프레임: 단순히 섞지 않고, 몸 높이만 중간으로 (전환 감 확인용)."""
    return a


def main():
    os.makedirs(OUT, exist_ok=True)
    st = stand()
    lie_f = lie()
    sit_f = sit()
    # 전환 시퀀스: 서기 → 앉는 중(덜 기울인 앉기) → 앉기 → 눕는 중(덜 내려간 눕기) → 눕기
    seq = [st, sit(k=0.15), sit_f, sit_f, lie(eye=0, drop=6), lie_f]
    Image.fromarray(lie_f, "RGBA").save(os.path.join(OUT, "corgi_lie.png"))
    Image.fromarray(sit_f, "RGBA").save(os.path.join(OUT, "corgi_sit.png"))
    sheet = Image.new("RGBA", (seq[0].shape[1] * len(seq), H))
    for i, f in enumerate(seq):
        sheet.paste(Image.fromarray(f, "RGBA"), (i * seq[0].shape[1], 0))
    sheet.save(os.path.join(OUT, "corgi_pose_sheet.png"))
    big = []
    durs = [500, 120, 900, 120, 120, 1400]
    for f in seq + seq[::-1][1:-1]:
        c = Image.new("RGBA", (f.shape[1], f.shape[0] + 4), (247, 240, 228, 255))
        c.alpha_composite(Image.new("RGBA", (f.shape[1], 4), (232, 214, 196, 255)), (0, f.shape[0]))
        c.alpha_composite(Image.fromarray(f, "RGBA"), (0, 0))
        big.append(c.convert("RGB").resize((c.width * 4, c.height * 4), Image.NEAREST))
    durs = durs + durs[::-1][1:-1]
    big[0].save(os.path.join(OUT, "corgi_poses.gif"), save_all=True, append_images=big[1:], duration=durs, loop=0)
    print("저장:", OUT)


if __name__ == "__main__":
    main()
