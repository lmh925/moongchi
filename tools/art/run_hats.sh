#!/usr/bin/env bash
# 👒 견종별 모자 시험 그림: 머리 판(같은 머리 6개)에 모자를 씌워 그려요. 사용량 한도면 멈춰요.
#   tools/art/run_hats.sh <견종...>
set -u
cd "$(dirname "$0")/../.."
D=docs/art_tests/codex/hats
IDS="straw_hat santa wizard bear_hat cat_ears flower"
DESC=("1) a straw sun hat with a red ribbon band" "2) a red Santa hat with white fluffy trim and a white pompom" "3) a purple wizard hat with yellow stars" "4) a brown teddy-bear beanie with two round bear ears" "5) a pink cat-ear headband" "6) a flower crown of small pink, yellow and white flowers")
for b in "$@"; do for v in s f; do
  n="gen_${b}_${v}"
  [ -f "$D/$n.png" ] && continue
  view=$([ $v = s ] && echo "three-quarter side view, facing right" || echo "front view")
  P="EDIT the attached board image (image 1). It shows the SAME cute cartoon dog head ($view) six times in a 3 columns x 2 rows grid on a white background.
Put ONE accessory on each copy, in reading order (left to right, top row first): ${DESC[*]}.
Image 2 is a reference sheet of these six accessories (numbered in the same order): keep their design and colors.
VERY IMPORTANT:
- Do NOT change the dog heads at all: same position, same size, same pose, same face, same fur, same colors, same outline. Only ADD the accessory.
- Each accessory must be WORN naturally on that exact head, seen from the same angle as the head ($view): it sits ON the head and sinks a little into the fur (no gap, never floating above the head), sized to fit this head, nothing of the inside/underside of a hat visible.
- Think about what is in front: if an ear would naturally be in front of the accessory, draw the ear over it; a headband goes behind/between the ears as on a real dog; hat brims may hide part of the ears behind them.
- Keep everything inside its own cell, plain pure white background (#ffffff), no shadows on the background, no text, no grid lines, no extra objects.
- Output size 1536x1024, the same layout as image 1."
  tools/art/codex_gen.sh "$D" "$n" "$P" "$D/board_${b}_$v.png" "$D/items_ref.png"
  if [ ! -f "$D/$n.png" ]; then echo "STOP: $n 실패 (사용량 한도일 수 있어요)"; grep -i -o "usage limit[^\"]*" "$D/$n.jsonl" | head -2; exit 1; fi
  echo "ok $n"
done; done
