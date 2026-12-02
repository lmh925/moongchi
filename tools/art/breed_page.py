"""견종 시험 페이지와 견종 비교 페이지를 만들어요.

  python3 tools/art/breed_page.py play <견종폴더> <이름(한글)> <rig 파일>
      → <견종폴더>/play/index.html (A안 코기 페이지와 같은 기능)
  python3 tools/art/breed_page.py compare <출력.html> <이름1>:<폴더1>/play <이름2>:<폴더2>/play
      → 같은 동작을 견종별로 나란히 보는 페이지 (그림은 c0/, c1/ 폴더 이름으로 참조)
마지막 줄에 Artifact 게시용 files 지도를 JSON으로 출력해요.
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TPL = os.path.join(ROOT, "tools/art/a_play3_template.html")

ROWS = [
    ("기본", [("t_side", "옆"), ("t_q_front", "3/4 앞"), ("t_front", "정면"), ("t_q_back", "3/4 뒤"), ("t_back", "뒤"), ("pose_sit", "앉기"), ("pose_lie", "엎드리기"), ("pose_tilt", "갸웃")]),
    ("표정", [("head_neutral", "기본"), ("head_blink", "깜빡"), ("head_happy", "기쁨"), ("head_sleepy", "졸림"), ("head_surprised", "놀람"), ("head_sad", "시무룩"),
              ("hf_neutral", "정면 기본"), ("hf_happy", "정면 기쁨"), ("hf_sad", "정면 시무룩")]),
    ("걷기·쓰다듬기", [("walk_1", "걷기"), ("wf_1", "다가오기"), ("wb_1", "멀어지기"), ("pet_1", "좋아"), ("pet_2", "더 좋아"), ("pet_belly", "발라당")]),
    ("돌봄", [("eat_1", "밥"), ("drink_1", "물"), ("sniff_1", "킁킁"), ("dig_1", "땅파기"), ("shake_1", "털기"), ("shake_3", "뽀송"), ("wet", "젖음"), ("towel", "수건")]),
    ("휴식", [("sleep_1", "자기"), ("yawn", "하품"), ("stretch", "기지개"), ("side_lie", "옆으로"), ("scratch", "귀 긁기")]),
    ("개인기", [("paw", "손"), ("highfive", "하이파이브"), ("wave_1", "인사"), ("beg", "조르기"), ("hind", "뒷발 서기"), ("dance_1", "춤"), ("dead", "빵야"),
               ("roll_3", "데굴"), ("hide", "부끄럼"), ("howl", "노래"), ("proud", "뿌듯")]),
    ("놀이", [("bow", "놀자"), ("tug_1", "줄다리기"), ("carry", "물고 있기"), ("catch_air", "원반"), ("startled", "깜짝"), ("beg_front", "간식 조르기"), ("catch_front", "간식 받기")]),
    ("멍뭉런", [("run_1", "달리기"), ("j_up", "점프"), ("j_peak", "꼭대기"), ("j_ball", "2단 점프"), ("slide_1", "슬라이드"), ("hurt", "부딪힘"), ("pit", "구멍"), ("over", "게임 오버"), ("cheer", "신기록")]),
]


def play(folder, name, rigfile):
    folder = os.path.abspath(folder)
    rig = json.load(open(os.path.join(folder, "play", rigfile)))
    t = open(TPL).read().replace("__RIG__", json.dumps(rig))
    t = t.replace("<title>A안 코기 움직임</title>", f"<title>A안 {name} 움직임</title>")
    t = t.replace("A안 코기 움직임 시험", f"A안 {name} 움직임 시험").replace("코기 자세 도감", f"{name} 자세 도감")
    t = t.replace("Codex로 만든 코기 그림", f"Codex로 만든 {name} 그림").replace("이번에 만든 코기 그림 전체예요", f"이번에 만든 {name} 그림 전체예요")
    out = os.path.join(folder, "play", "index.html")
    open(out, "w").write(t)
    assets = os.path.join(folder, "play", "assets")
    files = {f"assets/{f}": os.path.join(assets, f) for f in sorted(os.listdir(assets))}
    print(out)
    print(json.dumps(files))


def compare(out, pairs):
    names = [p.split(":")[0] for p in pairs]
    dirs = [os.path.abspath(p.split(":")[1]) for p in pairs]
    files = {}
    rows_html = []
    for title, items in ROWS:
        rows_html.append(f'<h2>{title}</h2><div class="rows">')
        for key, label in items:
            cells = []
            for i, d in enumerate(dirs):
                src = os.path.join(d, "assets", key + ".webp")
                if os.path.exists(src):
                    files[f"c{i}/{key}.webp"] = src
                    cells.append(f'<figure><img loading="lazy" src="c{i}/{key}.webp" alt="{names[i]} {label}"></figure>')
                else:
                    cells.append('<figure class="none">없음</figure>')
            rows_html.append(f'<div class="row"><div class="lab">{label}</div>{"".join(cells)}</div>')
        rows_html.append("</div>")
    head = "".join(f'<div class="col">{n}</div>' for n in names)
    html = f"""<title>견종 동작 비교</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link href="https://fonts.googleapis.com/css2?family=Jua&display=swap" rel="stylesheet">
<style>
/* VOICE everyday check sheet, warm and calm
   IDEA a vet's chart that lines up two pups doing the same thing
   PICTURE rows of matching poses, one column per breed
   COLOUR warm cream ground, cocoa ink, honey accent
   TYPE Jua + system sans
   LAYOUT sticky breed header, then one row per action: label | breed 1 | breed 2 */
:root{{color-scheme:light dark;--bg:light-dark(#fbf4ea,#1d1512);--ink:light-dark(#3b2a22,#f4e7dc);--soft:light-dark(#7a6253,#c9b3a4);--line:light-dark(#ead8c4,#3a2b24);--acc:light-dark(#d9822b,#f0a24e);--card:light-dark(#fff,#261d19)}}
:root[data-theme=light]{{color-scheme:light}}:root[data-theme=dark]{{color-scheme:dark}}
*{{box-sizing:border-box;min-width:0}}
body{{background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;margin:0;overflow-x:clip}}
.wrap{{max-width:900px;margin:0 auto;padding-block:20px 48px;padding-left:max(5vw,16px,env(safe-area-inset-left,0px));padding-right:max(5vw,16px,env(safe-area-inset-right,0px))}}
h1{{font-family:Jua,system-ui,sans-serif;font-weight:400;font-size:clamp(28px,6vw,40px);line-height:1.1;margin:0 0 6px}}
h2{{font-family:Jua,system-ui,sans-serif;font-weight:400;font-size:22px;color:var(--acc);margin:22px 0 8px}}
.sub{{color:var(--soft);margin:0 0 12px}}
.head{{position:sticky;top:env(safe-area-inset-top,0px);z-index:2;background:var(--bg);display:grid;grid-template-columns:5.5em repeat({len(names)},minmax(0,1fr));gap:8px;padding:8px 0;border-bottom:1px solid var(--line)}}
.col{{font-family:Jua,system-ui,sans-serif;font-size:20px;text-align:center}}
.row{{display:grid;grid-template-columns:5.5em repeat({len(names)},minmax(0,1fr));gap:8px;align-items:center;margin-bottom:8px}}
.lab{{font-size:15px;color:var(--soft)}}
figure{{margin:0;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:6px;height:150px;display:flex;align-items:center;justify-content:center}}
figure img{{max-width:100%;max-height:100%;object-fit:contain}}
.none{{color:var(--soft);font-size:14px}}
</style>
<div class="wrap">
<h1>견종 동작 비교</h1>
<p class="sub">같은 순서·같은 지시로 만든 그림을 견종별로 나란히 놓았어요. 같은 동작이 같은 모습으로 나오는지 확인해 보세요.</p>
<div class="head"><div></div>{head}</div>
{"".join(rows_html)}
</div>
"""
    open(out, "w").write(html)
    print(out)
    print(json.dumps(files))


if __name__ == "__main__":
    if sys.argv[1] == "play":
        play(sys.argv[2], sys.argv[3], sys.argv[4])
    else:
        compare(sys.argv[2], sys.argv[3:])
