"""투명 배경 시트를 조각별 PNG로 나눠요 (위→아래, 왼→오른쪽 순서).

  python3 tools/art/split_sheet.py 시트.png 출력폴더 [이름1 이름2 ...]

- 거의 투명한 찌꺼기(알파 < 40)는 지워요.
- 가까운 조각(털 뭉치 등)은 하나로 합쳐요.
"""
import os
import sys
import numpy as np
import cv2
from PIL import Image


def split(path, out, names=None, min_area=2000, merge=9):
    a = np.asarray(Image.open(path).convert("RGBA")).copy()
    a[a[:, :, 3] < 40] = 0
    m = (a[:, :, 3] > 0).astype(np.uint8)
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (merge, merge))
    n, lab, stats, cent = cv2.connectedComponentsWithStats(cv2.dilate(m, k), 8)
    boxes = [(stats[i], i) for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] >= min_area]
    # 행 단위 정렬: 중심 y가 비슷하면 같은 줄
    boxes.sort(key=lambda b: (b[0][1] + b[0][3] / 2))
    rows, cur = [], []
    for b in boxes:
        cy = b[0][1] + b[0][3] / 2
        if cur and abs(cy - (cur[-1][0][1] + cur[-1][0][3] / 2)) > max(b[0][3], cur[-1][0][3]) * 0.5:
            rows.append(cur)
            cur = []
        cur.append(b)
    if cur:
        rows.append(cur)
    ordered = [b for r in rows for b in sorted(r, key=lambda b: b[0][0])]
    os.makedirs(out, exist_ok=True)
    res = []
    for j, (s, i) in enumerate(ordered):
        x, y, w, h = s[0], s[1], s[2], s[3]
        piece = a[y:y + h, x:x + w].copy()
        piece[lab[y:y + h, x:x + w] != i] = 0
        name = names[j] if names and j < len(names) else f"part{j:02d}"
        Image.fromarray(piece, "RGBA").save(os.path.join(out, name + ".png"))
        res.append((name, int(x), int(y), int(w), int(h)))
    return res


if __name__ == "__main__":
    for r in split(sys.argv[1], sys.argv[2], sys.argv[3:] or None):
        print(r)
