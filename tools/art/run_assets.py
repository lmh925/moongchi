"""🏃 멍뭉런 그림을 앱 폴더로: 배경 3층(먼·가까운·땅, 끊김 없는 _loop) + 장애물·아이템·결승선 조각
  python3 tools/art/run_assets.py
→ apps/meongmung/public/assets/run/<맵>_far|near|ground.webp, <맵>_<이름>.webp, item_<이름>.webp, finish_<이름>.webp
"""
import cv2, os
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
for m in MAPS:
    for l in ('far', 'near', 'ground'): save(f'{SRC}/run_{m}_{l}_loop.png', f'{m}_{l}')
    for i, n in enumerate(OBJ): save(f'{SRC}/parts/run_{m}_objects/part{i:02d}.png', f'{m}_{n}', 320)
for i, n in enumerate(ITEMS): save(f'{SRC}/parts/run_items/part{i:02d}.png', f'item_{n}', 256)
for i, n in enumerate(FINISH): save(f'{SRC}/parts/run_finish/part{i:02d}.png', f'finish_{n}', 900)
print(len(os.listdir(OUT)), 'files')
