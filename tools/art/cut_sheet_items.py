"""흰 바탕 스티커 시트를 칸마다 잘라 투명 배경 webp로 저장해요.

  python3 tools/art/cut_sheet_items.py <시트.png> <출력폴더> <열> <행> 이름1 이름2 ...

- 바깥과 이어진 흰색(236 이상)만 지워요 (우유병처럼 안쪽 흰색은 남아요).
- 칸 안에서 작은 부스러기(이웃 칸 끝자락)는 버리고, 떠 있는 하트 같은 장식은 남겨요.
- 긴 변 256px로 줄여요.
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

sheet, out, cols, rows, *names = sys.argv[1:]
cols, rows = int(cols), int(rows)
a = np.array(Image.open(sheet).convert('RGBA'))
H, W = a.shape[:2]
white = (a[:, :, 0] >= 236) & (a[:, :, 1] >= 236) & (a[:, :, 2] >= 236)
lab, _ = ndimage.label(white)
edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
bg = np.isin(lab, list(edge))
a[bg, 3] = 0
for i, name in enumerate(names):
    r, c = divmod(i, cols)
    y0, y1 = int(r * H / rows), int((r + 1) * H / rows)
    x0, x1 = int(c * W / cols), int((c + 1) * W / cols)
    cell = a[y0:y1, x0:x1].copy()
    fg = cell[:, :, 3] > 0
    cl, cn = ndimage.label(fg)
    sizes = ndimage.sum(fg, cl, range(1, cn + 1))
    big = sizes.max() if cn else 0
    # 가장 큰 덩어리의 2% 이상이면서, 칸 가장자리에 닿지 않은 조각만 남겨요
    keep = np.zeros_like(fg)
    for k in range(cn):
        if sizes[k] < big * 0.02:
            continue
        m = cl == k + 1
        touches = m[0].any() or m[-1].any() or m[:, 0].any() or m[:, -1].any()
        if touches and sizes[k] < big * 0.5:
            continue
        keep |= ndimage.binary_fill_holes(m)
    cell[~keep, 3] = 0
    img = Image.fromarray(cell)
    img = img.crop(img.getbbox())
    img.thumbnail((256, 256), Image.LANCZOS)
    img.save(f'{out}/{name}.webp', quality=90)
    print(name, img.size)
