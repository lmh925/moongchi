#!/usr/bin/env bash
# 여러 견종의 시트 생성 → 조립을 차례로 해요. 사용 한도 오류가 보이면 멈춰요.
#   tools/art/run_breeds.sh pomeranian poodle ...
cd "$(dirname "$0")/../.."
C=docs/art_tests/codex
NEED="pose_sheet turnaround head_expressions head_front walk_sheet walk_front walk_back petted k_care k_rest k_tricks1 k_tricks2 k_play k_bath run_cycle run_jump run_actions body_only tail_only"
for b in "$@"; do
  D=$C/a_$b
  echo "=== $b 시작 $(date +%H:%M)"
  missing=""; for n in $NEED; do [ -f $D/$n.png ] || missing="$missing $n"; done
  if [ -n "$missing" ]; then timeout 2400 python3 tools/art/breed_sheets.py $D sheets $missing; fi
  missing=""; for n in $NEED; do [ -f $D/$n.png ] || missing="$missing $n"; done
  if [ -n "$missing" ]; then
    echo "!!! $b 빠진 시트:$missing"
    if grep -l '"type":"error"\|"turn.failed"\|rate_limit\|usage_limit\|quota' $D/*.jsonl 2>/dev/null | head -3 | grep -q .; then
      echo "!!! 사용 한도/오류 감지 → 멈춤"; grep -h -o '"message":"[^"]*"' $D/*.jsonl | sort | uniq -c | head -5; exit 2
    fi
    continue
  fi
  rm -rf $D/_split $D/play
  timeout 1200 python3 tools/art/breed_build.py $D 2>&1 | grep -E "보정|주의|saved" | sed "s#^#  #"
  rm -f $D/*.err
  echo "=== $b 끝 $(date +%H:%M)"
done
echo "ALL DONE"
