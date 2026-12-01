# 오픈소스 도구 조사 결과 (2026-12-01, 실제 실행 검증)

> 환경: Claude Code 클라우드 세션(Ubuntu 24.04 컨테이너, Node 22, Python 3.13 + uv, Pillow, ffmpeg, Playwright + Chromium, 화면 없음, Aseprite 없음).
> **실행** = 이 환경에서 설치·실행해 같은 과제(웰시코기 캐릭터)를 직접 그려 봄. **소스** = 소스코드·문서만 읽음.
> 16개 후보 저장소는 모두 존재했고(404 없음) 어느 것도 외부 이미지 생성 API를 호출하지 않았다.

## 한 줄 결론
**어떤 도구도 그림 자체를 더 잘 그려 주지 않는다.** 같은 설계로 그리면 도구가 달라도 결과 품질은 같았다(비교 이미지 참고). 품질을 바꾸는 것은
① 설계 지식(해부·실루엣·재질·조명) ② 실제 렌더를 보고 고치는 반복 ③ 좌표를 알려 주는 객관 검사 ④ 독립된 비평이다.
그래서 이 플러그인은 MCP 서버를 여러 개 등록하지 않고 **Skill(지식) + 얇은 CLI(렌더·굽기·검사) + 전문 에이전트**로 구성했다. MCP 서버 4종 중 3종은 도구 설명만으로 컨텍스트를 74~84KB 쓰고, 같은 결과를 CLI는 1~3번의 명령으로 냈다.

## 픽셀 아트

| 저장소 | 형태 | 라이선스 | 최근 커밋 | 유료/GUI 의존 | 검증 | 판정 |
|---|---|---|---|---|---|---|
| uilianks/pxl | CLI + JS DSL + Skill | MIT | 2026-11-10 | 없음 | 실행 (테스트 71 통과) | **선택적 의존성으로 권장** — 의존성 0, 좌표가 나오는 린트·ASCII 되읽기·선택적 외곽선·시트/GIF/Godot 출력. npm 미등록·1인 유지보수라 커밋 고정 필요 |
| skulitom/Pixelbolt | CLI + MCP(8) + Skill + Plugin | MIT | 2026-12-01 | 없음 | 실행 (CLI) | 필요할 때만 — 불·연기·물 시뮬레이션, 오토타일, 뼈대 걷기. 캐릭터 1장 그리기엔 장황 |
| davidkim9/pixel-art-mcp | MCP stdio (도구 90개) | MIT | 2026-10-13 | 없음 | 실행 (테스트 210 통과) | 아이디어만 — 잘 만들어졌지만 결국 같은 격자를 타이핑하게 되고 스키마가 84KB. 타일셋·`.aseprite` 출력이 필요할 때만 |
| Gamezxz/pixel-art-studio | Skill + Python(Pillow) | MIT | 2026-07-11 | 없음 | 실행 | 아이디어만 — 기본 방식과 같은 패러다임. SKILL.md에 작성자 PC 경로 하드코딩 |
| light-vp/pixelart-mcp | MCP stdio (39) | **라이선스 파일 없음** | 2026-10-10 | 없음 | 실행 | **코드 채택 불가**(라이선스 없음). 자동 음영이 오히려 품질을 낮춤(얼굴에 붉은 그림자, 22색) |
| crsolver/claude-pxl | CLI + DSL + Skill | MIT | 2026-10-14 | 없음 | 소스 | pxl(포크)이 상위 호환 |
| SabixMaru/pixel-agent | Plugin + Skill + Python | MIT | 2026-06-06 | 없음 | 소스 | 제외 — 기본 방식의 부분집합 |
| with-pebbly/aseprite-ai-artist | Plugin(MCP 18, Skill 14, Agent 4) | MIT | 2026-12-01 | **Aseprite 1.3+ (유료)** | 서버만 기동, 그리기 불가 | 도구는 제외. **규칙집(rules/ 60개 문서)은 최고 수준의 제작 지식** → 아이디어 참고 |
| vchopDev/libresprite-mcp | MCP stdio (7) | 0BSD | 2026-09-19 | LibreSprite(무료) | 실행 | 제외 — 픽셀 읽기/쓰기뿐, 레이어·프레임 없음 |
| willibrandon/pixel-plugin | Plugin(Go 바이너리 MCP) | MIT | 2025-10-18 | **Aseprite 1.3+** | 미실행 | 제외 — 소스 없는 바이너리 + 유료 프로그램 |

- **Aseprite 무료 대체**: LibreSprite 1.1 AppImage는 화면 없이 실행됨(`SDL_VIDEODRIVER=dummy`, `XDG_RUNTIME_DIR` 지정). 다만 스크립트가 Lua가 아니라 Aseprite용 도구를 대신하지 못하고, 시트 패킹은 이미 다른 도구로 충분해 **필요 없음**.
- 벤치마크: 같은 64×64 코기를 7가지 방식으로 제작 → 손으로 음영을 정한 6개는 사실상 같은 품질, 자동 음영 1개만 뚜렷이 나쁨.

## 벡터 · 손그림 · 애니메이션

| 저장소 | 형태 | 라이선스 | 최근 커밋 | 검증 | 판정 |
|---|---|---|---|---|---|
| uilianks/vex | Skill + Node CLI/DSL | MIT | 2026-11-06 | 실행 (테스트 40 통과) | **선택적 의존성으로 권장** — 굵기가 변하는 잉크 선(빛 반대쪽이 두꺼움)이 손그림 느낌을 실제로 개선. v0.1.0·1인 유지보수라 핵심 파이프라인에 묶지 않음 |
| arlinamid/draw-better-svg | Plugin(Skill + 스크립트) | MIT | 2026-10-09 | 실행 | **`path_audit.py` 포함(벤더링)** — 손으로 쓴 베지어의 미세 꺾임 검출 |
| Griff2325/cartoon-motion | Skill(문서) | MIT | 2026-11-02 | 소스 | 아이디어만 |
| buildwithhanif/claude-animation-skill | Plugin(캔버스 영상 라이브러리) | MIT | 2026-09-23 | 실행 | 아이디어만 — mp4 영상용, 게임 리그와 다름 |
| molauu/svg-character-animator | Skill + React 모핑 템플릿 | 코드 MIT / **예제 그림 CC BY-NC** | 2026-08-18 | 일부 실행 | 아이디어만 — 예제 그림은 상업 이용 불가 |
| Griffin2/claudedraw | Plugin(Skill + Python) | MIT | 2026-07-03 | 실행 | 제외 — 마커 낙서 스타일 |
| arikusi/nakkas | MCP | MIT | 2026-07-14 | 빌드 | 불필요(로고·제너러티브용) |
| kim62210/svg-canvas-mcp | MCP | **라이선스 없음** | 2026-01-21 | 소스 | 제외 |

### 리깅 · 애니메이션 런타임
| 후보 | 결과 |
|---|---|
| **텍스트 뼈대 리그 + 자체 재생기** (이 플러그인의 `runtime/rig.js`) | 채택. LLM이 글로 쓸 수 있고, 캔버스/SVG에서 바로 재생, 스프라이트 시트로 굽기 가능 |
| DragonBones | 제외 — JSON 직접 작성은 되지만 공식 Phaser 플러그인이 3.55/3.90에서 로드 실패 |
| Rive | 제외 — 호스팅 편집기에서만 만드는 바이너리 |
| Spine | 제외 — 런타임 라이선스가 유료 편집기를 요구 |
| Lottie | 제외 — 손으로 쓴 JSON이 재생은 되지만 뼈대 개념이 없고 Phaser 로더 없음 |
| SVG 필터 흔들림(feTurbulence) | Chromium 굽기에서만 사용 — 렌더러마다 결과가 달라 게임 런타임에는 쓰지 않음 |

## 이 플러그인이 가져온 것
- **자체 구현**: 리그/상태 머신 런타임, 렌더·굽기·화면 캡처 CLI(`gat`), 픽셀 도구(`px.py`: 격자 입력, 다수결 다운샘플, 팔레트 스냅, 선택적 외곽선, 정리, 린트, ASCII 되읽기, 시트, GIF, 비교).
- **벤더링**: `scripts/third_party/draw-better-svg/path_audit.py` (MIT, 저작권 고지 유지).
- **지식만 참고(자체 문장으로 재작성)**: 클러스터·AA·밴딩·필로 셰이딩 규칙, 네발 동물 다리 구조, 잉크 선 굵기 규칙.
- **선택적 외부 도구**(설치하면 함께 쓸 수 있음, 묶어 배포하지 않음): `uilianks/vex`, `uilianks/pxl`, `skulitom/Pixelbolt`.
- 외부 프로젝트의 예제 그림·완성 캐릭터는 하나도 가져오지 않았다.
