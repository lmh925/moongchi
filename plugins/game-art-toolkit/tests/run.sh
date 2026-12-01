#!/usr/bin/env bash
# Smoke tests for the bundled tools. Usage: bash tests/run.sh   (needs node+playwright, python3+pillow)
set -euo pipefail
cd "$(dirname "$0")/.."; O=tests/out; rm -rf $O; mkdir -p $O
node scripts/gat.mjs sheet examples/blob.rig.js $O/sheet.png --style A --anims hop --frames 4 --rest >/dev/null
node scripts/gat.mjs bake examples/blob.rig.js $O/bake --style B --scale 0.25 --fps 8 >/dev/null
test -s $O/bake/blob_B.png && python3 -c "import json;d=json.load(open('$O/bake/blob_B.json'));assert d['anims']['hop']['frames'], d"
node scripts/gat.mjs sheet examples/blob.rig.js $O/flat.png --style flat --anims hop --frames 4 --cell 1.28 --bg transparent >/dev/null
python3 scripts/px.py downsample $O/flat.png $O/px.png --factor 8 >/dev/null
python3 scripts/px.py outline $O/px.png $O/px_o.png --selective 0.55 >/dev/null
python3 scripts/px.py clean $O/px_o.png $O/px_c.png >/dev/null
python3 scripts/px.py lint $O/px_c.png --max-colors 16 >/dev/null
python3 scripts/px.py grid examples/heart.sprite.json $O/heart.png >/dev/null
python3 scripts/px.py lint $O/heart.png >/dev/null
python3 scripts/px.py ascii $O/heart.png | grep -q '= #'
python3 scripts/px.py scale $O/heart.png $O/heart_8x.png --by 8 >/dev/null
node --input-type=module -e "
import {Rig,Animator} from './runtime/rig.js'; import def from './examples/blob.rig.js';
const r=new Rig(def), a=new Animator(r,{initial:'idle',states:{idle:{anim:'idle'},hop:{anim:'hop',next:'idle'}}});
a.go('hop'); let done=false; a.on((t,s)=>{ if(t==='complete'&&s==='hop') done=true; });
for(let i=0;i<120;i++){ a.update(1/60); a.pose(); }
if(!done||a.state!=='idle') throw new Error('state machine did not return to idle'); "
claude plugin validate . >/dev/null 2>&1 && echo "plugin manifest: valid" || echo "plugin manifest: validator unavailable or failed"
echo "all tool tests passed"
