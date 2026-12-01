# game-art-toolkit

이미지 생성 AI·유료 프로그램·외부 에셋 없이, **Claude Code가 코드와 데이터만으로 2D 게임 그래픽을 만들고 검수하도록 돕는 Claude 플러그인**입니다.
캐릭터, 애니메이션, 방과 가구, 소품, 아이콘, UI를 "설계 → 실제 렌더 → 눈으로 확인 → 수정 → 독립 검수" 반복으로 제작합니다. 특정 게임에 묶여 있지 않습니다.

## 들어 있는 것

| 구성 | 내용 |
|---|---|
| **Skills** (9) | `art-pipeline`(진입점·필수 반복 절차), `art-direction`, `character-design`(+견종 구조 표), `vector-art`, `pixel-art`, `environment-design`(가구·소품 포함), `sprite-animation`, `game-ui-design`, `visual-qa` — 작업 종류에 맞는 것만 불러옵니다 |
| **Agents** (8) | `art-director`, `character-designer`, `vector-artist`, `pixel-artist`, `environment-artist`, `animator`, `game-ui-designer`, `art-critic`(제작자와 분리된 검수, 견종을 알려주지 않는 블라인드 테스트) |
| **scripts/gat.mjs** | SVG→PNG, 리그 포즈 시트, 스프라이트 시트+아틀라스 굽기, 서버 없이 HTML/게임 화면 캡처, 연속 프레임 캡처 |
| **scripts/px.py** | 격자→PNG, 고해상도 평면 렌더→도트(다수결), 팔레트 스냅, 선택적 외곽선, 고립 픽셀 정리, 객관 린트, ASCII 되읽기, 정수 확대, 시트, GIF, 버전 비교 |
| **runtime/** | `rig.js`(뼈대 리그 + 크로스페이드 상태 머신, 캔버스·SVG 겸용, 의존성 없음), `anim-helpers.js`(네발 걷기 주기 등), `styles.js` |
| **docs/TOOL_SURVEY.md** | 오픈소스 MCP·Skill·CLI 16종을 실제로 돌려 본 결과와 채택/제외 이유 |

MCP 서버는 넣지 않았습니다. 조사 결과 MCP가 그림 품질을 올리지 못했고 컨텍스트만 크게 썼기 때문입니다(`docs/TOOL_SURVEY.md`).

## 설치

### claude.ai (웹·데스크톱·클라우드 세션)
1. claude.ai → **Customize → Plugins → Add → Add marketplace**
2. 이 플러그인이 들어 있는 GitHub 저장소 주소(`소유자/저장소`)를 입력하고 `game-art-toolkit`을 설치합니다.
3. 계정에 설치한 플러그인은 새 클라우드 세션이 시작될 때 자동으로 내려받아집니다(이미 열려 있는 세션에는 적용되지 않으니 새 세션을 여세요).
   비공개 저장소라면 GitHub 계정 연결과 Claude GitHub App의 저장소 접근 권한이 필요합니다.

### Claude Code (터미널)
```bash
claude plugin marketplace add 소유자/저장소
```
```bash
claude plugin install game-art-toolkit@game-art-toolkit
```
개발 중인 로컬 폴더를 바로 쓰려면:
```bash
claude --plugin-dir ./plugins/game-art-toolkit
```

### 도구 실행에 필요한 것
- Node.js 20 이상 + Playwright + Chromium (`npm i -g playwright` 후 `npx playwright install chromium` 한 번). Claude Code 클라우드 세션에는 이미 들어 있습니다.
- Python 3.9 이상 + Pillow (`pip install pillow`, 또는 `uv run scripts/px.py …`가 자동으로 설치).
- 채팅 전용 claude.ai에서는 Skill만 동작합니다(에이전트와 스크립트 실행은 Claude Code/Cowork에서).

## 사용

그냥 요청하면 됩니다. 예: "시바견 캐릭터를 새로 설계해서 걷기 애니메이션까지 만들어 줘", "이 방 배경을 재질과 조명이 보이게 다시 그려 줘", "이 스프라이트 시트 검수해 줘".
`art-pipeline` Skill이 먼저 불리고, 작업 종류에 맞는 전문 Skill과 에이전트로 넘어갑니다.

게임마다 다른 규칙(화면·카메라·조명·팔레트·얼굴 문법·캐릭터별 특징·출력 경로)은 플러그인이 아니라 **게임 저장소의 `ART_CONFIG.md`** 에 둡니다. 틀은 `skills/art-pipeline/references/art-config-template.md`에 있습니다.

```bash
node scripts/gat.mjs sheet examples/blob.rig.js out/sheet.png --style B --anims hop --frames 6 --rest --ground
```
```bash
python3 scripts/px.py lint sprites/dog.png --cell 64x64 --max-colors 24
```

## 업데이트·버전
`plugin.json`의 `version`을 올려 커밋하면 새 버전으로 인식됩니다. 사용자는 `claude plugin marketplace update game-art-toolkit` 후 `claude plugin update game-art-toolkit@game-art-toolkit`. (외부 마켓플레이스는 자동 업데이트가 기본으로 꺼져 있습니다.)

## 테스트
```bash
bash tests/run.sh
```
리그 렌더·굽기, 도트 변환·린트, 상태 머신, 플러그인 매니페스트 검증(`claude plugin validate`)을 확인합니다.

## 한계 (정직하게)
- 이 플러그인은 제작 **방법과 검수 절차**를 제공합니다. 결과물이 상업용 수준인지는 사람이 실제 화면을 보고 판단해야 합니다.
- 린트는 고립 픽셀·색 수·기준선 같은 객관 항목만 봅니다. 귀여움과 매력은 검사하지 못합니다.
- 리그는 2D 컷아웃 방식이라 뒤집기·몸 돌리기 같은 큰 자세 변화에는 별도 파츠나 프레임 그림이 필요합니다.

## 라이선스
MIT. 포함된 제3자 코드: `scripts/third_party/draw-better-svg/path_audit.py` (MIT, © 2026 Rózsavölgyi János — 같은 폴더의 LICENSE 참고).
