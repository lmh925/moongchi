"""🏃 멍뭉런 그림을 앱 폴더로: 배경 3층(먼·가까운·땅, 끊김 없는 _loop) + 장애물·아이템·결승선 조각
  python3 tools/art/run_assets.py
→ apps/meongmung/public/assets/run/<맵>_far|near|ground.webp, <맵>_<이름>.webp, item_<이름>.webp, finish_<이름>.webp
"""
import cv2, os
import numpy as np
SRC = os.path.join(os.path.dirname(__file__), '../../docs/art_tests/codex/world')
OUT = os.path.join(os.path.dirname(__file__), '../../apps/meongmung/public/assets/run')
MAPS = ['meadow', 'beach', 'snow', 'candy']
OBJ = ['big', 'tower', 'boxes', 'line', 'bird1', 'bird2', 'step', 'coin', 'hole_l', 'hole_r']
ITEMS = ['star', 'heart', 'hp', 'magnet', 'dash', 'fever', 'revive', 'shield', 'dust', 'spark1', 'spark2', 'spark3', 'spark4', 'spark5', 'btn_jump', 'btn_slide']
FINISH = ['arch', 'flag', 'conf1', 'floor', 'conf2', 'conf3', 'conf4', 'conf5', 'conf6', 'conf7']
os.makedirs(OUT, exist_ok=True)
def save(src, dst, maxw=None):
    im = cv2.imread(src, cv2.IMREAD_UNCHANGED)
    if maxw and im.shape[1] > maxw: im = cv2.resize(im, None, fx=maxw / im.shape[1], fy=maxw / im.shape[1], interpolation=cv2.INTER_AREA)
    cv2.imwrite(f'{OUT}/{dst}.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 86])
# 해 자리 (먼 배경 그림 1472x941 기준: 가운데 x, y, 반지름) — 그림을 다시 만들면 같이 고쳐요
SUN = {'meadow': (1024, 564, 66), 'beach': (1172, 290, 54), 'snow': (970, 440, 64), 'candy': (424, 624, 66)}

def no_sun(path, m):
    """먼 배경의 해를 지워요: 배경이 옆으로 이어 붙으면 해가 여러 개로 보여서, 게임이 해를 하나만 따로 그려요
    하늘은 줄마다 거의 같은 색이라, 해·빛무리 자리를 그 줄의 (해에서 먼) 하늘색으로 채워요.
    해보다 어두운 곳(언덕·산)은 그대로 둬요."""
    im = cv2.imread(path, cv2.IMREAD_UNCHANGED)
    bgr = im[:, :, :3].astype(np.float32)
    cx, cy, r = SUN[m]
    Hh, Ww = im.shape[:2]
    far = np.abs(np.arange(Ww) - cx) > r * 3.2
    row = np.median(bgr[:, far], axis=1)  # 줄마다 하늘색
    # 언덕·산이 섞인 줄(색이 고르지 않은 줄)은 바로 위 하늘 줄 색을 이어 써요
    std = bgr[:, far].std(axis=1).mean(axis=1)
    for y in range(1, Hh):
        if std[y] > 9: row[y] = row[y - 1]
    row = cv2.GaussianBlur(row.reshape(Hh, 1, 3), (1, 31), 0).reshape(Hh, 3)
    sky = np.repeat(row[:, None, :], Ww, axis=1)
    lab = cv2.cvtColor(bgr.astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)
    lsky = cv2.cvtColor(sky.astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)
    yy, xx = np.mgrid[:Hh, :Ww]
    d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
    glow = (d < r * 2.6) & (lab[:, :, 0] >= lsky[:, :, 0] - 1) & (np.linalg.norm(lab - lsky, axis=2) < 40)
    w = cv2.GaussianBlur(glow.astype(np.float32), (0, 0), 4)[:, :, None]
    im[:, :, :3] = np.clip(bgr * (1 - w) + sky * w, 0, 255).astype(np.uint8)
    cv2.imwrite(path, im, [cv2.IMWRITE_WEBP_QUALITY, 86])

for m in MAPS:
    for l in ('far', 'near', 'ground'): save(f'{SRC}/run_{m}_{l}_loop.png', f'{m}_{l}')
    no_sun(f'{OUT}/{m}_far.webp', m)
    for i, n in enumerate(OBJ): save(f'{SRC}/parts/run_{m}_objects/part{i:02d}.png', f'{m}_{n}', 320)
for i, n in enumerate(ITEMS): save(f'{SRC}/parts/run_items/part{i:02d}.png', f'item_{n}', 256)
for i, n in enumerate(FINISH): save(f'{SRC}/parts/run_finish/part{i:02d}.png', f'finish_{n}', 900)
print(len(os.listdir(OUT)), 'files')
