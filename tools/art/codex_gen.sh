#!/usr/bin/env bash
# Codex 내장 이미지 생성 호출 (ChatGPT 구독 로그인 사용, API 키 사용 안 함)
#
#   tools/art/codex_gen.sh <출력폴더> <이름> "<프롬프트>" [참조이미지...]
#
# - OPENAI_API_KEY를 지운 상태로 실행해요 (API 결제 경로 차단).
# - 프롬프트 앞에 "내장 image_gen만 사용, CLI/API 금지, 결과를 <이름>.png로 저장" 지시를 붙여요.
# - 실행 기록은 <출력폴더>/<이름>.jsonl 에 남아요.
set -euo pipefail
out="$1"; name="$2"; prompt="$3"; shift 3
mkdir -p "$out"
imgs=()
for f in "$@"; do imgs+=(-i "$f"); done
guard="Use ONLY your built-in image_gen tool (the default built-in mode of the imagegen skill). Never use scripts/image_gen.py, the CLI fallback, any OpenAI API, or code to draw. If the built-in tool is unavailable or a usage limit is reached, stop and say so. If reference images are attached, view them and use them as described. After generating, copy the final image into the current directory as ${name}.png (do not overwrite existing files) and report the source path under generated_images."
cd "$out"
env -u OPENAI_API_KEY -u CODEX_API_KEY timeout 900 codex exec -s workspace-write -c analytics.enabled=false --json "${imgs[@]}" -- "${guard}

TASK:
${prompt}" < /dev/null > "${name}.jsonl" 2> "${name}.err" || echo "codex exit $? for ${name}"
ls -la "${name}.png" 2>/dev/null || echo "NO OUTPUT for ${name}"
