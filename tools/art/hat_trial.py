"""👒 견종별 모자 그림 (시험): 실제 머리 그림에 모자를 씌워 그린 뒤, 원래 머리와 비교해 모자만 떼어 내요.

  python3 tools/art/hat_trial.py sheet <견종> <s|f> <out.png> <아이템...>    → 같은 머리 6개(3x2) 판 + 배치 json
  python3 tools/art/hat_trial.py items <out.png> <아이템...>               → 아이템 참고 그림 (지금 그림, 번호 순서)
  python3 tools/art/hat_trial.py cut <견종> <s|f> <판.png> <생성.png> <출력폴더> <아이템...>
      → <출력폴더>/<아이템>_<s|f>.webp (머리 그림 좌표에 맞춘 모자 층) + hats.json (머리 그림 좌표의 왼쪽 위)

모자 층은 머리 그림과 같은 좌표라 게임에서는 머리와 같은 변환(wear.json)으로 그대로 얹어요.
귀가 모자 앞에 오는 곳은 그림이 안 바뀌니 구멍으로 남아서 앞뒤 가림이 저절로 맞아요.
"""
import cv2, numpy as np, json, sys, os

DOGS = os.path.join(os.path.dirname(__file__), '../../apps/meongmung/public/assets/dogs')
WEAR = os.path.join(os.path.dirname(__file__), '../../apps/meongmung/public/assets/wear')
COLS, ROWS, CELL = 3, 2, 512
HEAD_W = 290  # 판 위 머리 폭
BOTTOM = 490  # 칸 안 머리 아래 끝

def head_img(breed, v):
    return cv2.imread(f'{DOGS}/{breed}/{"head_neutral" if v == "s" else "hf_neutral"}.webp', cv2.IMREAD_UNCHANGED)

def on_white(rgba):
    a = rgba[:, :, 3:] / 255.0
    return (rgba[:, :, :3] * a + 255 * (1 - a)).astype(np.uint8)

def layout(head):
    h, w = head.shape[:2]
    k = HEAD_W / w
    hw, hh = round(w * k), round(h * k)
    cells = []
    for i in range(COLS * ROWS):
        cx, cy = (i % COLS) * CELL, (i // COLS) * CELL
        cells.append({'x': cx + (CELL - hw) // 2, 'y': cy + BOTTOM - hh, 'k': k})
    return cells

def sheet(breed, v, out):
    head = head_img(breed, v)
    cells = layout(head)
    board = np.full((ROWS * CELL, COLS * CELL, 4), 0, np.uint8)
    hk = cv2.resize(head, None, fx=cells[0]['k'], fy=cells[0]['k'], interpolation=cv2.INTER_AREA)
    for c in cells:
        h, w = hk.shape[:2]
        board[c['y']:c['y'] + h, c['x']:c['x'] + w] = hk
    cv2.imwrite(out, on_white(board))

def items_ref(out, ids):
    tiles = []
    for n, i in enumerate(ids, 1):
        im = cv2.imread(f'{WEAR}/{i}_f.webp', cv2.IMREAD_UNCHANGED)
        v = on_white(im); s = 220 / max(v.shape[:2]); v = cv2.resize(v, None, fx=s, fy=s)
        t = np.full((260, 250, 3), 255, np.uint8); t[30:30 + v.shape[0], (250 - v.shape[1]) // 2:(250 - v.shape[1]) // 2 + v.shape[1]] = v
        cv2.putText(t, str(n), (8, 26), cv2.FONT_HERSHEY_SIMPLEX, .9, (60, 40, 40), 2)
        tiles.append(t)
    cv2.imwrite(out, np.hstack(tiles))

def register(cell_img, head_rgb, head_mask, guess):
    """생성된 칸에서 원래 머리 자리를 다시 찾아요 (크기 0.85~1.15, 조금 비켜도 돼요)"""
    best = None
    for s in np.arange(0.85, 1.16, 0.03):
        t = cv2.resize(head_rgb, None, fx=s * guess, fy=s * guess, interpolation=cv2.INTER_AREA)
        m = cv2.resize(head_mask, (t.shape[1], t.shape[0]), interpolation=cv2.INTER_NEAREST)
        if t.shape[0] >= cell_img.shape[0] or t.shape[1] >= cell_img.shape[1]: continue
        r = cv2.matchTemplate(cell_img, t, cv2.TM_CCOEFF_NORMED, mask=m)
        r[~np.isfinite(r)] = 0
        _, mx, _, loc = cv2.minMaxLoc(r)
        if best is None or mx > best[0]: best = (mx, s * guess, loc)
    return best

def cut(breed, v, board_path, gen_path, outdir, ids):
    head = head_img(breed, v)
    H, W = head.shape[:2]
    rgb = on_white(head); mask = (head[:, :, 3] > 128).astype(np.uint8)
    gen = cv2.imread(gen_path)
    gen = cv2.resize(gen, (COLS * CELL, ROWS * CELL), interpolation=cv2.INTER_AREA)
    os.makedirs(outdir, exist_ok=True)
    meta_path = f'{outdir}/hats.json'
    meta = json.load(open(meta_path)) if os.path.exists(meta_path) else {}
    cells = layout(head)
    report = []
    for i, iid in enumerate(ids):
        cx, cy = (i % COLS) * CELL, (i // COLS) * CELL
        cell = gen[cy:cy + CELL, cx:cx + CELL]
        sc, k, loc = register(cell, rgb, mask, cells[i]['k'])
        # 칸 → 머리 그림 좌표 (머리 위로 넉넉히: 위 1.0배, 옆 0.5배)
        pad_t, pad_s = int(H * 1.0), int(W * 0.5)
        M = np.array([[1 / k, 0, -loc[0] / k + pad_s], [0, 1 / k, -loc[1] / k + pad_t]], float)
        size = (W + 2 * pad_s, H + pad_t + int(H * 0.15))
        big = cv2.warpAffine(cell, M, size, flags=cv2.INTER_LINEAR, borderValue=(255, 255, 255))
        base = np.full_like(big, 255); base[pad_t:pad_t + H, pad_s:pad_s + W] = rgb
        inhead = np.zeros(big.shape[:2], np.uint8); inhead[pad_t:pad_t + H, pad_s:pad_s + W] = mask
        # 얼굴 아래쪽(모자가 없는 곳)으로 더 정확히 맞춰요 (ECC 어파인)
        face = np.zeros_like(inhead); face[pad_t + int(H * 0.45):pad_t + H, pad_s:pad_s + W] = mask[int(H * 0.45):]
        try:
            warp = np.eye(2, 3, dtype=np.float32)
            _, warp = cv2.findTransformECC(cv2.cvtColor(base, cv2.COLOR_BGR2GRAY).astype(np.float32), cv2.cvtColor(big, cv2.COLOR_BGR2GRAY).astype(np.float32),
                                           warp, cv2.MOTION_AFFINE, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-5), face, 5)
            big = cv2.warpAffine(big, warp, size, flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderValue=(255, 255, 255))
        except cv2.error:
            pass
        lab_b = cv2.cvtColor(big, cv2.COLOR_BGR2LAB).astype(np.float32); lab_o = cv2.cvtColor(base, cv2.COLOR_BGR2LAB).astype(np.float32)
        diff = np.linalg.norm(lab_b - lab_o, axis=2)
        white = (big.astype(int).min(axis=2) > 238)
        # 머리 밖: 흰 바탕이 아니면 모자 / 머리 안: 많이 바뀐 곳만 모자
        hat = np.where(inhead > 0, diff > 30, ~white).astype(np.uint8)
        # 얼굴 아래쪽은 모자가 오지 않아요 (그리면서 생긴 작은 차이는 버려요)
        hat[pad_t + int(H * 0.62):] = 0
        hat = cv2.morphologyEx(hat, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        hat = cv2.morphologyEx(hat, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
        # 모자 안쪽 구멍 메우기 (모자 색이 털 색과 비슷하면 차이가 작아 구멍이 나요)
        ff = np.pad(hat, 1).copy(); cv2.floodFill(ff, None, (0, 0), 2)
        hat = (ff[1:-1, 1:-1] != 2).astype(np.uint8)
        # 큰 덩어리만 (작은 얼룩 빼기)
        n, lab, st, _ = cv2.connectedComponentsWithStats(hat, 8)
        keep = np.zeros_like(hat)
        if n > 1:
            big_area = st[1:, 4].max()
            for j in range(1, n):
                if st[j, 4] >= max(60, big_area * 0.04): keep[lab == j] = 1
        # 칸 가장자리에 닿은 덩어리(옆 칸 침범)는 빼요
        a = cv2.GaussianBlur(keep.astype(np.float32), (3, 3), 0)
        ys, xs = np.where(keep > 0)
        if not len(ys): report.append(f'{iid}: 비었음 (맞춤 {sc:.2f})'); continue
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        out = np.dstack([big, (a * 255).astype(np.uint8)])[y0:y1, x0:x1]
        cv2.imwrite(f'{outdir}/{iid}_{v}.webp', out, [cv2.IMWRITE_WEBP_QUALITY, 92])
        meta[f'{iid}_{v}'] = [int(x0 - pad_s), int(y0 - pad_t)]  # 머리 그림 좌표의 왼쪽 위
        report.append(f'{iid}: 맞춤 {sc:.2f} 크기 {x1 - x0}x{y1 - y0}')
    json.dump(meta, open(meta_path, 'w'), indent=0)
    print('\n'.join(report))

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'sheet': sheet(a[1], a[2], a[3])
    elif a[0] == 'items': items_ref(a[1], a[2:])
    elif a[0] == 'cut': cut(a[1], a[2], a[3], a[4], a[5], a[6:])
