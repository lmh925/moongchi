"""견종 기준 그림 후보를 한 페이지에 모아 고르기 쉽게 보여 줘요.

  python3 tools/art/pick_page.py <출력폴더> 견종폴더:한글이름 ...
결과: <출력폴더>/index.html + 줄인 그림(webp). 마지막 줄에 게시용 files 목록(JSON).
"""
import json
import os
import sys
from PIL import Image

out = os.path.abspath(sys.argv[1])
os.makedirs(out, exist_ok=True)
rows, files = [], []
for arg in sys.argv[2:]:
    folder, name = arg.split(":")
    key = os.path.basename(folder.rstrip("/"))
    cells = []
    for i, v in enumerate(["base_v1", "base_v2"], 1):
        src = os.path.join(folder, v + ".png")
        if not os.path.exists(src):
            cells.append('<figure class="none">아직 없음</figure>')
            continue
        im = Image.open(src).convert("RGBA")
        im = im.crop(im.getbbox())
        im.thumbnail((640, 640))
        rel = f"{key}_{i}.webp"
        im.save(os.path.join(out, rel), quality=86)
        files.append({"path": rel})
        cells.append(f'<figure><img loading="lazy" src="{rel}" alt="{name} {i}번"><figcaption>{i}번</figcaption></figure>')
    rows.append(f'<section><h2>{name}</h2><div class="two">{"".join(cells)}</div></section>')

html = f"""<title>견종 기준 그림 고르기</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link href="https://fonts.googleapis.com/css2?family=Jua&display=swap" rel="stylesheet">
<style>
/* VOICE everyday decision sheet, warm and calm
   IDEA a casting sheet: two headshots per pup, pick one
   PICTURE pairs of candidate puppies, large, side by side
   COLOUR warm cream ground, cocoa ink, honey accent
   TYPE Jua + system sans
   LAYOUT title, then one section per breed with two equal cards */
:root{{color-scheme:light dark;--bg:light-dark(#fbf4ea,#1d1512);--ink:light-dark(#3b2a22,#f4e7dc);--soft:light-dark(#7a6253,#c9b3a4);--line:light-dark(#ead8c4,#3a2b24);--acc:light-dark(#d9822b,#f0a24e);--card:light-dark(#fffdf9,#f6efe6)}}
:root[data-theme=light]{{color-scheme:light}}:root[data-theme=dark]{{color-scheme:dark}}
*{{box-sizing:border-box;min-width:0}}
body{{background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;margin:0;overflow-x:clip}}
.wrap{{max-width:960px;margin:0 auto;padding-block:20px 48px;padding-left:max(5vw,16px,env(safe-area-inset-left,0px));padding-right:max(5vw,16px,env(safe-area-inset-right,0px))}}
h1{{font-family:Jua,system-ui,sans-serif;font-weight:400;font-size:clamp(28px,6vw,40px);line-height:1.1;margin:0 0 6px}}
h2{{font-family:Jua,system-ui,sans-serif;font-weight:400;font-size:24px;color:var(--acc);margin:22px 0 8px}}
.sub{{color:var(--soft);margin:0 0 8px}}
.two{{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}}
figure{{margin:0;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px;display:flex;flex-direction:column;align-items:center;gap:6px}}
figure img{{width:100%;height:220px;object-fit:contain}}
figcaption{{font-family:Jua,system-ui,sans-serif;font-size:18px;color:#7a6253}}
.none{{color:var(--soft);height:240px;justify-content:center}}
</style>
<div class="wrap">
<h1>견종 기준 그림 고르기</h1>
<p class="sub">견종마다 후보 2개예요. 마음에 드는 번호를 알려 주세요 (예: 포메 1, 푸들 2 …). 둘 다 별로면 "다시"라고 해 주세요.</p>
{"".join(rows)}
</div>
"""
open(os.path.join(out, "index.html"), "w").write(html)
print(json.dumps(files))
