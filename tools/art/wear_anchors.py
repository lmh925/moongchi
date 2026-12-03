"""견종 그림 프레임마다 머리 자리를 찾아 assets/dogs/<견종>/wear.json 을 만들어요.
머리 그림(옆 head_neutral · 정면 hf_neutral)을 크기·기울기·좌우를 바꿔 가며 프레임에 맞춰 보고(템플릿 매칭),
가장 잘 맞는 변환(머리 그림 좌표 → 프레임 좌표)을 저장해요. 잘 안 맞는 프레임은 빼요(그동안 옷 아이템을 잠깐 숨겨요).
뒷모습(wb_*, t_back, t_q_back)은 얼굴이 없어 같은 번호의 앞모습 자리를 빌려 써요.

  python3 tools/art/wear_anchors.py <dogs 폴더> <견종...> [--check 출력폴더]
"""
import cv2, numpy as np, json, sys, os
from wear_points import points

SKIP = ('head_', 'hf_', 'body', 'tail')
FRONT_ONLY = ('wf_', 'pose_front', 't_front')
BOTH = ('t_q_front', 'pose_tilt', 'shake_', 'wet', 'towel', 'beg_front', 'catch_front')
BACK = {'t_back': 't_front', 't_q_back': 't_q_front', **{f'wb_{i}': f'wf_{i}' for i in range(1, 7)}}
MIN_SCORE = float(os.environ.get('MIN_SCORE', 0.42))
K = 0.5  # 빠르게: 절반 크기로 맞춰 봐요

def rgba(path):
    return cv2.imread(path, cv2.IMREAD_UNCHANGED)

def matrix(tw, th, s, ang, flip):
    """머리 그림 좌표 → (크기 s로 줄인 뒤 돌린) 템플릿 좌표 변환 (2x3)"""
    F = np.array([[-1, 0, tw - 1], [0, 1, 0], [0, 0, 1]], float) if flip else np.eye(3)
    S = np.array([[s, 0, 0], [0, s, 0], [0, 0, 1]], float)
    w, h = round(tw * s), round(th * s)
    R = np.vstack([cv2.getRotationMatrix2D((w / 2, h / 2), ang, 1), [0, 0, 1]])
    return R @ S @ F, (w, h)

def best_match(frame, tpls):
    best = None
    fb = cv2.resize(frame, None, fx=K, fy=K, interpolation=cv2.INTER_AREA)
    fa = fb[:, :, 3] > 100
    for view, tpl in tpls:
        th, tw = tpl.shape[:2]
        small = cv2.resize(tpl, None, fx=K, fy=K, interpolation=cv2.INTER_AREA)
        for flip in (False, True):
            for s in np.arange(0.8, 1.26, 0.05):
                for ang in range(-45, 46, 15):
                    M, (w, h) = matrix(small.shape[1], small.shape[0], s, ang, flip)
                    t = cv2.warpAffine(small, M[:2], (w, h), flags=cv2.INTER_LINEAR, borderValue=(0, 0, 0, 0))
                    if h >= fb.shape[0] or w >= fb.shape[1]: continue
                    mask = (t[:, :, 3] > 128).astype(np.uint8)
                    if mask.sum() < 50: continue
                    r = cv2.matchTemplate(fb[:, :, :3], t[:, :, :3], cv2.TM_CCOEFF_NORMED, mask=mask)
                    r[~np.isfinite(r)] = 0
                    _, mx, _, loc = cv2.minMaxLoc(r)
                    if best is not None and mx <= best[0]: continue
                    # 머리가 강아지 그림 안에 다 들어가야 해요 (밖으로 삐져나가면 엉뚱한 자리)
                    inside = fa[loc[1]:loc[1] + h, loc[0]:loc[0] + w][mask > 0].mean()
                    if inside < 0.97: continue
                    if True:
                        # 원래 크기 머리 그림 좌표 → 원래 크기 프레임 좌표
                        full, _ = matrix(tw, th, s, ang, flip)
                        T = np.array([[1, 0, loc[0] / K], [0, 1, loc[1] / K], [0, 0, 1]], float)
                        best = (mx, view, T @ full, flip)
    return best

def run(root, breed, check=None):
    d = f'{root}/{breed}'
    side = [rgba(f'{d}/head_{e}.webp') for e in ('neutral', 'happy', 'surprised')]
    front = [rgba(f'{d}/hf_{e}.webp') for e in ('neutral', 'happy', 'surprised')]
    names = sorted(n[:-5] for n in os.listdir(d) if n.endswith('.webp') and not n.startswith(SKIP))
    frames, scores, vis = {}, {}, []
    for n in names:
        if n in BACK: continue
        F = [('f', t) for t in front]; S = [('s', t) for t in side]
        tpls = F if n.startswith(FRONT_ONLY) else F + S if n.startswith(BOTH) else S
        im = rgba(f'{d}/{n}.webp')
        m = best_match(im, tpls)
        if m is None: scores[n] = 0; continue
        sc, view, M, flip = m
        scores[n] = round(float(sc), 4)
        if sc >= MIN_SCORE:
            frames[n] = [view] + [round(float(x), 3) for x in M[:2].ravel()]
        if check: vis.append((n, im, sc, view, M))
    for b, f in BACK.items():
        if f in frames and os.path.exists(f'{d}/{b}.webp'): frames[b] = ['b'] + frames[f][1:]
    fill_walk(d, frames)
    pts = points(root, breed)
    json.dump({'pts': pts, 'frames': frames}, open(f'{d}/wear.json', 'w'), separators=(',', ':'))
    if check: draw(check, breed, vis, pts)
    bad = [n for n, s in scores.items() if s < MIN_SCORE]
    print(breed, len(frames), 'frames', 'missed:', ' '.join(bad))

def fill_walk(d, frames):
    """옆으로 걷기 프레임을 못 찾으면 리그 자리(쉬기 머리 위치)로 채워요. 찾은 걷기 프레임이 있으면 그 평균만큼 고쳐요."""
    rig = json.load(open(f'{d}/rig.json'))
    hp = rig['parts']['head_neutral']
    base = {i: (hp['x'] - p['x'], hp['y'] - p['y']) for i, p in enumerate(rig['walk'], 1)}
    got = [(frames[f'walk_{i}'][3] - bx, frames[f'walk_{i}'][6] - by, frames[f'walk_{i}'][1]) for i, (bx, by) in base.items() if f'walk_{i}' in frames and frames[f'walk_{i}'][0] == 's']
    dx, dy, sc = (sum(g[0] for g in got) / len(got), sum(g[1] for g in got) / len(got), sum(g[2] for g in got) / len(got)) if got else (-6, -8, 1.0)
    for i, (bx, by) in base.items():
        if f'walk_{i}' not in frames: frames[f'walk_{i}'] = ['s', round(sc, 3), 0, round(bx + dx, 1), 0, round(sc, 3), round(by + dy, 1)]

def draw(out, breed, vis, pts):
    tiles = []
    for n, im, sc, view, M in vis:
        a = im[:, :, 3:] / 255.0
        v = (im[:, :, :3] * a + 255 * (1 - a)).astype(np.uint8)
        p = pts['front' if view == 'f' else 'side']
        ok = sc >= MIN_SCORE
        for k, c in (('crown', (0, 0, 255)), ('eye', (255, 0, 0)), ('neck', (0, 160, 0))):
            x, y = M[:2] @ [p[k][0], p[k][1], 1]
            cv2.circle(v, (int(x), int(y)), 9, c if ok else (160, 160, 160), -1)
        cv2.putText(v, f'{n} {sc:.3f}{"" if ok else " X"}', (4, 22), cv2.FONT_HERSHEY_SIMPLEX, .7, (0, 0, 0) if ok else (0, 0, 255), 2)
        v = cv2.resize(v, (220, int(220 * v.shape[0] / v.shape[1])))
        tiles.append(np.pad(v, ((0, max(0, 260 - v.shape[0])), (0, 4), (0, 0)), constant_values=255)[:260])
    while len(tiles) % 10: tiles.append(np.full_like(tiles[0], 255))
    cv2.imwrite(f'{out}/wear_{breed}.jpg', np.vstack([np.hstack(tiles[i:i + 10]) for i in range(0, len(tiles), 10)]), [cv2.IMWRITE_JPEG_QUALITY, 80])

if __name__ == '__main__':
    args = sys.argv[1:]
    if args[0] == '--patch':  # 이미 만든 wear.json 에 걷기 채우기만
        for b in args[2:]:
            f = f'{args[1]}/{b}/wear.json'; w = json.load(open(f)); n = len(w['frames'])
            fill_walk(f'{args[1]}/{b}', w['frames']); json.dump(w, open(f, 'w'), separators=(',', ':')); print(b, n, '->', len(w['frames']))
        sys.exit()
    check = None
    if '--check' in args: i = args.index('--check'); check = args[i + 1]; del args[i:i + 2]
    for b in args[1:]: run(args[0], b, check)
