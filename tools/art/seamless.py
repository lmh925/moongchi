"""가로로 끊김 없이 이어지는 배경 만들기 (멍뭉런 배경 층용).

  python3 tools/art/seamless.py [폴더]     # 기본: docs/art_tests/codex/world
  → *_far.png, *_near.png, *_ground.png 마다 *_loop.png 를 만들고, 이어 붙인 확인용 *_loop_check.png 도 만들어요.

방법: 오른쪽 끝 일부(겹침 폭)를 왼쪽 시작 부분과 서서히 섞어요. 결과의 오른쪽 끝 다음에는
원래 그림에서 바로 이어지던 픽셀이 오므로, 같은 그림을 옆에 붙이면 경계가 보이지 않아요.
투명 배경(가까운 풍경 층)도 알파까지 같이 섞어요.
"""
import glob
import os
import sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def make_loop(img, overlap_ratio=0.12):
    a = np.asarray(img.convert("RGBA")).astype(np.float32)
    h, w = a.shape[:2]
    ov = max(8, int(w * overlap_ratio))
    t = np.linspace(0, 1, ov)[None, :, None]  # 0 → 1
    head = a[:, :ov]
    tail = a[:, w - ov:]
    # 왼쪽 시작 부분: 처음엔 오른쪽 끝(꼬리) 모습 → 점점 원래 시작 모습
    blended = tail * (1 - t) + head * t
    out = np.concatenate([blended, a[:, ov:w - ov]], axis=1)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA")


def main():
    folder = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "docs/art_tests/codex/world")
    for p in sorted(glob.glob(os.path.join(folder, "run_*_*.png"))):
        if not any(p.endswith(s) for s in ("_far.png", "_near.png", "_ground.png")):
            continue
        img = Image.open(p)
        loop = make_loop(img)
        out = p[:-4] + "_loop.png"
        loop.save(out)
        # 확인용: 두 번 이어 붙여서 경계가 안 보이는지
        chk = Image.new("RGBA", (loop.width * 2, loop.height), (250, 244, 232, 255))
        chk.alpha_composite(loop, (0, 0))
        chk.alpha_composite(loop, (loop.width, 0))
        chk.convert("RGB").resize((chk.width // 2, chk.height // 2)).save(p[:-4] + "_loop_check.png")
        print(os.path.basename(out), loop.size)


if __name__ == "__main__":
    main()
