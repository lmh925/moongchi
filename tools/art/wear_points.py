"""머리 그림(옆 head_neutral · 정면 hf_neutral)에서 옷 아이템 자리를 찾아요.
crown: 모자 바닥 가운데 (정수리), hatW: 모자 폭, eye: 눈(정면은 두 눈 가운데), eyeW: 안경 폭, neck: 목걸이 가운데, neckW: 목 폭
점은 머리 그림 픽셀 좌표예요. 이상한 견종은 OVERRIDE로 고쳐요."""
import cv2, numpy as np, json, sys

def blobs(im, box):
    x0, y0, x1, y1 = box
    a = im[:, :, 3] > 200
    v = im[:, :, :3].max(axis=2)
    dark = (v < 75) & a
    m = np.zeros_like(dark); m[y0:y1, x0:x1] = dark[y0:y1, x0:x1]
    n, lab, st, cen = cv2.connectedComponentsWithStats(m.astype(np.uint8), 8)
    out = [(st[i, 4], cen[i][0], cen[i][1], st[i]) for i in range(1, n) if st[i, 4] > 25]
    return sorted(out, key=lambda b: -b[0])

def skull_top(alpha, xa, xb):
    cols = alpha[:, xa:xb]
    rows = np.where(cols.any(axis=1))[0]
    return int(rows[0]) if len(rows) else 0

def front_points(im):
    h, w = im.shape[:2]; a = im[:, :, 3] > 128
    bl = blobs(im, (0, int(h * .25), w, int(h * .85)))
    # 코: 가장 아래쪽 가운데 큰 덩어리 / 눈: 그 위 좌우 두 개
    big = [b for b in bl[:6]]
    nose = max(big, key=lambda b: b[2] - abs(b[1] - w / 2) * .5)
    eyes = sorted([b for b in big if b is not nose and b[2] < nose[2] - h * .04], key=lambda b: -b[0])[:2]
    eyes = sorted(eyes, key=lambda b: b[1])
    ex = (eyes[0][1] + eyes[1][1]) / 2 if len(eyes) == 2 else w / 2
    ey = (eyes[0][2] + eyes[1][2]) / 2 if len(eyes) == 2 else h * .5
    ed = abs(eyes[1][1] - eyes[0][1]) if len(eyes) == 2 else w * .35
    top = skull_top(a, int(ex - w * .08), int(ex + w * .08))
    return {'crown': [ex, top + h * .06], 'hatW': ed * 1.9, 'eye': [ex, ey], 'eyeW': ed * 1.9, 'neck': [ex, h - h * .04], 'neckW': ed * 1.7, 'nose': [nose[1], nose[2]]}

def side_points(im):
    h, w = im.shape[:2]; a = im[:, :, 3] > 128
    bl = [b for b in blobs(im, (0, int(h * .2), w, int(h * .9))) if b[0] < w * h * .03][:5]  # 큰 검은 털 덩어리는 빼요
    nose = max(bl, key=lambda b: b[1] + b[2])     # 오른쪽 아래 = 코
    rest = [b for b in bl if b is not nose and b[2] < nose[2]]
    eye = max(rest, key=lambda b: b[0]) if rest else (0, w * .6, h * .45, None)
    ex, ey = eye[1], eye[2]
    # 3/4 모습이면 코 쪽에 먼 눈이 하나 더 보여요 → 안경은 정면 그림을 두 눈에 걸쳐요
    far = sorted([b for b in rest if b is not eye and abs(b[2] - ey) < h * .12 and b[1] > ex + w * .12 and b[0] > eye[0] * .25], key=lambda b: abs(b[2] - ey))
    cx = ex - w * .12
    top = skull_top(a, int(cx - w * .06), int(cx + w * .06))
    return {'crown': [cx, top + h * .06], 'hatW': w * .5, 'eye': [ex, ey], 'eyeW': w * .26, 'neck': [w * .42, h * .93], 'neckW': w * .42, 'nose': [nose[1], nose[2]],
            **({'eye2': [far[0][1], far[0][2]]} if far else {})}

# 자동으로 잘 못 찾는 견종은 손으로 고쳐요 (머리 그림 픽셀 좌표)
OVERRIDE = {
    'bipoo': {'side': {'eye': [144, 122], 'eye2': [209, 109]}},
    'samoyed': {'side': {'eye2': [195, 115]}},
    'border_collie': {'side': {'eye': [125, 111], 'eye2': [182, 100]}, 'front': {'eye': [138, 128], 'eyeW': 68 * 1.9, 'hatW': 68 * 1.9, 'crown': [138, 40]}},
    'yorkie': {'side': {'eye': [125, 155], 'eye2': [187, 142], 'crown': [134, 100]}, 'front': {'crown': [130, 110]}},
    'maltese': {'front': {'crown': [163, 102]}, 'side': {'crown': [122, 94]}},
}

def points(root, b):
    f = cv2.imread(f'{root}/{b}/hf_neutral.webp', cv2.IMREAD_UNCHANGED)
    s = cv2.imread(f'{root}/{b}/head_neutral.webp', cv2.IMREAD_UNCHANGED)
    r = {'front': front_points(f), 'side': side_points(s)}
    for v, o in OVERRIDE.get(b, {}).items(): r[v].update(o)
    for v in r: r[v] = {k: ([round(float(x), 1) for x in val] if isinstance(val, list) else round(float(val), 1)) for k, val in r[v].items()}
    return r

if __name__ == '__main__':
    root = sys.argv[1]
    res = {}
    for b in sys.argv[2:]:
        res[b] = points(root, b)
    print(json.dumps(res))
