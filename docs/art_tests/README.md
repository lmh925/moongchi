# 아트 시험 결과

- `recraft/` : Recraft **무료 플랜**으로 만든 시험 그림이에요. 무료 플랜 결과물은 상업 이용이 안 되므로 **스타일 결정용으로만** 쓰고 게임에 넣지 않아요.
  - `C_screen_recraft_1.webp` : C안(코지 픽셀) 전체 화면 시안
  - `C_breeds_recraft_1.webp` : C안 다섯 견종 비교 시트
  - `C_corgi_sprite_recraft_1.webp` : 코기 단독 스프라이트 원본 (가짜 도트)
  - `C_corgi_sprite_normalized.png` : `tools/art/pixel_normalize.py`로 정리한 진짜 도트 (84×90, 20색, 투명 배경)
  - `C_corgi_before_after.png` : 정리 전후 비교

## 애니메이션 시험 (`anim/`, 만드는 코드: `tools/art/anim_test.py`)
정리된 코기 한 장에서 부위별 픽셀을 옮겨 만든 프레임이에요. 회전이나 늘리기는 쓰지 않았어요.
- `corgi_demo.gif` : 대기 → 깜빡임 → 꼬리 → 걸어갔다 돌아오기
- `corgi_idle.gif` : 호흡 (몸이 먼저, 머리가 한 박자 늦게), 눈 깜빡임, 귀 씰룩
- `corgi_tail.gif` : 꼬리·엉덩이 흔들기
- `corgi_walk.gif`, `corgi_walk_inplace.gif` : 4프레임 걷기 (대각선 다리 쌍이 번갈아, 넘어가는 발은 들고 몸이 1픽셀 들썩)
- `*_sheet.png` : 게임에 넣는 형태의 스프라이트 시트

## 옷 입히기 시험 (`outfit/`, 만드는 코드: `tools/art/outfit_test.py`)
자세마다 옷을 따로 그리지 않고 자동으로 입혀요.
- 몸에 칠하기: 몸통 영역에 옷 색·무늬를 칠하고 원래 명암을 옮겨요 (줄무늬 티셔츠, 노란 우비, 크리스마스 스웨터).
- 붙이기: 자세마다 따라가는 '붙는 점'(머리 꼭대기, 목 뒤)에 소품을 붙여요 (우비 모자, 망토).
- `outfit_grid_x3.png` : 옷 5종(없음 포함) × 자세 4개 (서기·걷기·앉기·엎드리기)
- `outfit_walk.gif` : 옷을 입고 걷기

## Codex 내장 이미지 생성 시험 (`codex/`, 보고서: `docs/CODEX_IMAGEGEN.md`)
ChatGPT 구독 로그인으로 Codex CLI가 만든 그림이에요 (API 키 사용 안 함). 상업 이용 가능한 경로예요.
- `01`~`05` : 코기, 표정 수정, 걷기 시트(+GIF), 실내 배경, 가구·소품
- `styles/` : A·B·C·D 전체 화면과 견종 시트, 각 프롬프트(`*.prompt.txt`)와 실행 기록(`*.jsonl`)
- `compare.html` : 네 스타일 비교 페이지

## A안 코기 (`codex/a_corgi/`) — 사용자 선택 스타일
- `base_v5.png` : 기준 코기 (견종 특징 우선, A 화면 참조)
- `pose_sheet.png`, `head_expressions.png`, `walk_sheet.png`, `parts_sheet.png`, `body_only.png` : Codex로 만든 자세·표정·걷기·부품·몸(머리·꼬리 뺀 것)
- `play/` : 움직임 시험 페이지. 만드는 순서: `tools/art/split_sheet.py`(시트 나누기) → `tools/art/rig_fit.py`(부품 위치 찾기) → `tools/art/a_rig_build.py`(웹용 리그) → `tools/art/a_play_template.html`
- 부품 시트는 부위마다 크기가 조금씩 달라 정확히 맞지 않았어요. 그래서 기준 그림에서 머리·꼬리만 지운 몸 + 표정 머리 + 꼬리로 리그를 만들었어요.
