"""AI가 만든 '가짜 도트' 그림을 진짜 도트(고른 격자 + 고정 팔레트)로 정리해요.

사용법:
  python3 tools/art/pixel_normalize.py 입력.webp 출력.png [--colors 24] [--bg auto]

하는 일:
  1. 배경색(모서리)과 비슷한 영역을 투명으로 바꿔요.
  2. 색 경계선 위치를 보고 실제 픽셀 격자 크기(pitch)와 시작점(offset)을 찾아요.
  3. 격자 칸마다 가운데 부분의 중앙값 색을 골라 1칸 = 1픽셀로 줄여요.
  4. 색을 N개 팔레트로 줄여요 (디더링 없음).
  5. 외곽선 정리: 테두리 바깥 반투명 찌꺼기를 지우고, 외곽 픽셀을 가장 어두운 색으로 통일해요.
"""
import argparse
import numpy as np
from PIL import Image


def find_grid(a, lo=4.0, hi=12.0):
    """가로·세로 색 경계 위치를 모아 가장 잘 맞는 격자 간격과 시작점을 찾아요."""
    best = None
    for axis in (1, 0):
        d = (np.abs(np.diff(a, axis=axis)).sum(2) > 60)
        prof = d.sum(0 if axis == 1 else 1).astype(float)
        idx = np.arange(len(prof)) + 0.5
        for p in np.arange(lo, hi, 0.02):
            phase = (idx / p) % 1.0
            # 경계가 격자선(위상 0 근처)에 몰릴수록 점수가 높음
            score = (prof * np.cos(2 * np.pi * phase)).sum() + 1j * (prof * np.sin(2 * np.pi * phase)).sum()
            s = abs(score) / (prof.sum() + 1e-9)
            off = (np.angle(score) / (2 * np.pi)) % 1.0 * p
            if axis == 1:
                cand = (s, p, off)
                if best is None or cand[0] > best[0]:
                    best = cand
    return best[1], best[2]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src")
    ap.add_argument("dst")
    ap.add_argument("--colors", type=int, default=24)
    ap.add_argument("--pitch", type=float, default=0)
    ap.add_argument("--preview", default="")
    args = ap.parse_args()

    im = Image.open(args.src).convert("RGB")
    a = np.asarray(im).astype(int)
    bg = np.median(np.concatenate([a[:8, :8].reshape(-1, 3), a[:8, -8:].reshape(-1, 3),
                                   a[-8:, :8].reshape(-1, 3), a[-8:, -8:].reshape(-1, 3)]), axis=0)
    fg = np.abs(a - bg).sum(2) > 36

    if args.pitch:
        p = args.pitch
        _, off = find_grid(a, p - 0.01, p + 0.01)
    else:
        p, off = find_grid(a)
    print(f"격자 간격 {p:.2f}px, 시작 {off:.2f}px")

    h, w = fg.shape
    nx, ny = int((w - off) // p), int((h - off) // p)
    out = np.zeros((ny, nx, 4), dtype=np.uint8)
    for j in range(ny):
        for i in range(nx):
            x0, y0 = off + i * p, off + j * p
            # 칸 가운데 60%만 보고 판단 (경계 번짐 무시)
            xs = slice(int(x0 + p * 0.2), int(x0 + p * 0.8) + 1)
            ys = slice(int(y0 + p * 0.2), int(y0 + p * 0.8) + 1)
            m = fg[ys, xs]
            if m.mean() < 0.5:
                continue
            px = a[ys, xs][m]
            # 외곽선 보존: 칸의 30% 이상이 아주 어두우면 어두운 색을 고름
            lum = px.sum(1)
            dark = px[lum < 180]
            if len(dark) >= 0.3 * len(px):
                out[j, i, :3] = np.median(dark, axis=0)
            else:
                out[j, i, :3] = np.median(px[lum >= 180] if (lum >= 180).any() else px, axis=0)
            out[j, i, 3] = 255

    # 내용 영역만 남기기
    ys, xs = np.where(out[:, :, 3] > 0)
    out = out[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    print(f"결과 크기 {out.shape[1]}×{out.shape[0]} 픽셀")

    # 팔레트 줄이기
    rgb = Image.fromarray(out[:, :, :3])
    q = rgb.quantize(colors=args.colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
    out[:, :, :3] = np.asarray(q)

    # 외곽선: 투명과 맞닿은 픽셀 중 충분히 어두운 것은 가장 어두운 색으로 통일
    alpha = out[:, :, 3] > 0
    lum = out[:, :, :3].astype(int).sum(2)
    dark = out[:, :, :3][alpha][lum[alpha].argmin()]
    pad = np.pad(alpha, 1)
    edge = alpha & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
    out[edge & (lum < 200), :3] = dark

    Image.fromarray(out, "RGBA").save(args.dst)
    if args.preview:
        big = Image.fromarray(out, "RGBA").resize((out.shape[1] * 6, out.shape[0] * 6), Image.NEAREST)
        bgc = Image.new("RGBA", big.size, (247, 240, 228, 255))
        bgc.alpha_composite(big)
        bgc.save(args.preview)
    pal = len({tuple(c) for c in out[:, :, :3][alpha]})
    print(f"사용한 색 {pal}개")


if __name__ == "__main__":
    main()
