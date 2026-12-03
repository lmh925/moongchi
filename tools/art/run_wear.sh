#!/usr/bin/env bash
# 👒 옷 아이템 그림 시트를 차례로 만들고 잘라요 (이미 만든 시트는 건너뛰어요)
#   tools/art/run_wear.sh [시트번호...]
set -u
cd "$(dirname "$0")/../.."
OUT=docs/art_tests/codex/wear; DST=apps/meongmung/public/assets/wear
mkdir -p "$OUT" "$DST"
ids=("$@"); [ ${#ids[@]} -eq 0 ] && ids=($(seq 0 $(( $(python3 tools/art/wear_sheets.py count 0) - 1 ))))
for i in "${ids[@]}"; do
  name=sheet_$i
  if [ ! -f "$OUT/$name.png" ]; then
    tools/art/codex_gen.sh "$OUT" "$name" "$(python3 tools/art/wear_sheets.py prompt $i)" "$PWD/$OUT/ref_corgi.png"
    if grep -qi "usage limit\|rate limit" "$OUT/$name.jsonl" 2>/dev/null; then echo "LIMIT at sheet $i"; exit 2; fi
  fi
  [ -f "$OUT/$name.png" ] || { echo "FAILED sheet $i"; continue; }
  read cols rows names <<< "$(python3 tools/art/wear_sheets.py names $i)"
  python3 tools/art/cut_sheet_items.py "$OUT/$name.png" "$DST" $cols $rows $names > /dev/null && echo "sheet $i ok"
done
