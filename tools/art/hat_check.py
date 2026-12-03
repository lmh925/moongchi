"""견종별 모자 층 확인 그림: 위 = 원래 머리 + 모자 층, 아래 = 모자 층만
  python3 tools/art/hat_check.py <견종> <s|f> <모자폴더> <out.jpg> <아이템...>"""
import cv2, numpy as np, json, sys
breed, v, D, out, *ids = sys.argv[1:]
meta = json.load(open(f'{D}/hats.json'))
head = cv2.imread(f'apps/meongmung/public/assets/dogs/{breed}/{"head_neutral" if v == "s" else "hf_neutral"}.webp', cv2.IMREAD_UNCHANGED); H, W = head.shape[:2]
tiles = []
for i in ids:
    hat = cv2.imread(f'{D}/{i}_{v}.webp', cv2.IMREAD_UNCHANGED)
    if hat is None: continue
    x0, y0 = meta[f'{i}_{v}']; pt, ps = H, W // 2
    rows = []
    for with_head in (True, False):
        can = np.full((H + pt + 40, W + 2 * ps, 3), (220, 235, 245), np.uint8)
        def put(im, x, y):
            a = im[:, :, 3:] / 255; reg = can[y:y + im.shape[0], x:x + im.shape[1]]; reg[:] = (im[:, :, :3] * a + reg * (1 - a)).astype(np.uint8)
        if with_head: put(head, ps, pt)
        put(hat, ps + x0, pt + y0)
        rows.append(can[int(H * 0.4):])
    tiles.append(np.vstack(rows))
cv2.imwrite(out, np.hstack(tiles), [cv2.IMWRITE_JPEG_QUALITY, 88])
