# Codex 내장 이미지 생성 연동 검증 보고서

> 결론: **연동 성공.** Claude Code(이 클라우드 환경)에서 공식 Codex CLI를 호출해, ChatGPT 구독 로그인만으로 이미지를 실제로 13장 생성했어요. API 키는 쓰지 않았고, API 결제 경로도 쓰지 않았어요.
> 검증일: 2026-12-01 · Codex CLI 0.172.0

## 1. 연동 가능 여부
| 항목 | 결과 | 근거 |
| --- | --- | --- |
| Codex CLI 설치 | 원래 없었음 → 공식 npm 패키지 `@openai/codex@0.172.0` 설치 | `codex --version` |
| ChatGPT 로그인 | ✅ `codex login --device-auth` (기기 코드 로그인, 사용자가 직접 승인) | `codex login status` → "Logged in using ChatGPT" |
| 내장 이미지 생성 | ✅ `image_generation` 기능 **stable, 기본 켜짐** | `codex features list` |
| `$imagegen` 스킬 | ✅ Codex에 기본 포함 (`~/.codex/skills/.system/imagegen`) | 실행 기록에서 자동 사용 확인 |
| Claude Code에서 호출 | ✅ `codex exec` 비대화형 실행 | 13회 성공 |
| 프로젝트 안에 저장 | ✅ Codex가 `~/.codex/generated_images/<세션>/`에 만든 뒤 프로젝트로 복사 | 실행 기록의 `cp` 명령 |
| 참조 이미지·수정 | ✅ `-i <이미지>`로 첨부 → 같은 캐릭터 유지한 표정 수정 성공 | `02_corgi_expression` |
| 투명 배경 | ✅ 실제 알파 채널 (RGBA) | `03`, `05` |
| MCP·플러그인 | 필요 없음. CLI 직접 호출로 충분 | 아래 3장 |
| 사용 모델 | `gpt-image-2` (Codex 소스에 고정), 크기·품질은 자동 | 조사 결과 |

### 네트워크 (이 환경 허용 목록)
- 추가: `auth.openai.com`(로그인), `chatgpt.com`(Codex 사용)
- **일부러 막아 둔 것: `api.openai.com`** (API 결제 경로)
- 분석 전송(`ab.chatgpt.com`)은 허용하지 않고, 호출할 때 `analytics.enabled=false`로 꺼요.

## 2. 비용 안전장치
1. **API 키 없음:** 실행할 때 `OPENAI_API_KEY`, `CODEX_API_KEY`를 환경에서 지워요. `CODEX_API_KEY`가 있으면 ChatGPT 로그인보다 우선하기 때문이에요.
2. **내장 도구만 사용:** 프롬프트마다 "내장 image_gen만 사용, `scripts/image_gen.py`(API 모드)·API·코드 그리기 금지, 사용 한도에 걸리면 멈추고 보고"를 붙여요.
3. **실행 기록 검사:** 13회 모두 실제로 실행된 명령은 스킬 설명 읽기와 결과 복사뿐이에요. API 모드 스크립트는 한 번도 실행되지 않았어요.
4. **네트워크 차단:** `api.openai.com`이 막혀 있어서, 혹시 API 모드로 넘어가더라도 요청이 나갈 수 없어요.
5. Codex 소스상 내장 이미지 도구는 **ChatGPT 로그인일 때만** 켜지고, 무료 플랜에서는 꺼져요.
6. 인증 파일(`~/.codex/auth.json`)은 열거나 복사하지 않아요. 작업이 끝나면 원하실 때 `codex logout`으로 지워요.

### 사용량
- 1회 평균 입력 약 11만 토큰(그중 약 9.3만은 캐시), 출력 약 900 토큰, 그리고 이미지 1장이에요.
- 이미지 생성은 일반 Codex 사용보다 한도를 빨리 쓴다고 알려져 있어요 (공식 문서 접속이 막혀 **확인하지 못함**).
- 이번 13회 동안 한도 경고는 없었어요. 한도에 걸리면 작업을 멈추고 보고해요.

## 3. 커뮤니티 연동 도구 비교 (소스 코드 확인)
| 프로젝트 | 방식 | 인증 처리 | 라이선스 | 판단 |
| --- | --- | --- | --- | --- |
| pablopda/codex-imagegen-bridge | Python CLI + Claude 플러그인, `codex exec` 호출 | API 키 변수 2개 제거 ✅ | MIT | 쓸 만함 (CI 있음) |
| Adamdesgns/codex-imagegen | Node 스크립트 + Claude 플러그인. 셸·앱·플러그인 기능을 끄고 읽기 전용으로 실행 | 인증 파일 안 읽음. `CODEX_API_KEY` 미제거 | MIT | 가장 안전한 설정. 리눅스 실사용 검증은 안 됨 |
| gettalon/codex-imagegen | MCP 서버 | `CODEX_API_KEY` 미제거, 모델 이름 하드코딩 | MIT | 미성숙 → 비추천 |
| geofffranks/codex-imagegen-mcp | Go MCP 서버 | 인증 파일 존재만 확인 | **라이선스 없음** | 재사용 불가 |

- 네 개 모두 인증 토큰을 직접 읽거나 OpenAI에 직접 요청하지 않고, 로그인된 `codex`를 호출할 뿐이에요.
- **선택: 플러그인 없이 직접 호출.** 저장소의 `tools/art/codex_gen.sh`(약 20줄)가 위 도구들의 좋은 점을 반영해요 (API 키 변수 제거, 분석 끄기, 내장 도구만 사용 지시).
- 나중에 개선할 점: Adamdesgns 방식처럼 셸 기능을 끄고 결과 복사는 스크립트가 직접 하면 더 안전해요.

## 4. 실제 생성 테스트
| 파일 | 내용 | 결과 |
| --- | --- | --- |
| `art_tests/codex/01_corgi_smoke.webp` | 웰시코기 캐릭터 | ✅ 상용 수준 |
| `art_tests/codex/02_corgi_expression.webp` | 01을 참조해 표정만 수정 (웃으며 감은 눈, 볼 홍조) | ✅ **같은 캐릭터가 유지됨** |
| `art_tests/codex/03_corgi_walk_sheet.png`, `03_corgi_walk.gif` | 01을 참조한 6프레임 걷기 시트, 투명 배경 | ✅ 같은 캐릭터 6프레임. 가장자리 거의 투명한 찌꺼기는 정리 필요 (제가 처리) |
| `art_tests/codex/04_room_background.webp` | 감성 실내 배경 (강아지 자리 비움) | ✅ |
| `art_tests/codex/05_furniture_props.png` | 가구·소품 6종, 투명 배경 | ✅ 바로 잘라 쓸 수 있음 |
| `art_tests/codex/styles/{A,B,C,D}_screen.webp` | 스타일별 전체 게임 화면 | ✅ 네 개 모두 |
| `art_tests/codex/styles/{A,B,C,D}_breeds.webp` | 스타일별 5견종 + 아기 비교 시트 | ✅ 네 개 모두 |

- 프롬프트는 `docs/prompts/ART_TARGET.md`의 A·B·C·D를 **그대로** 썼어요 (`styles/*.prompt.txt`).
- 실행 기록은 파일마다 `.jsonl`로 남겨 두었어요.

## 5. 역할 분담 (바뀐 제작 구조)
| Codex 이미지 생성 | Claude Code + 오픈소스 후처리 |
| --- | --- |
| 캐릭터 원화와 디자인 변형, 표정·자세, 스프라이트 시트 초안, 배경, 가구, 소품, 아이템, 컨셉 아트 | 프롬프트 설계, 결과 분석, 캐릭터 일관성 검수, 반복 수정 지시, 배경 제거, 픽셀 보정, 팔레트 관리, 스프라이트 분할, 부품 분리, 리깅, 애니메이션, 이미지 최적화, Phaser 적용, 품질 검수 |

- 사용자가 ChatGPT 앱에서 직접 요청하던 일을 **제가 직접** 할 수 있게 됐어요. 견종 17체형 × 3단계 자세 시트처럼 양이 많은 작업도 사용자 부담 없이 진행할 수 있어요 (구독 사용 한도 안에서).
- 그림 소유권: OpenAI 약관상 생성물의 권리는 사용자에게 있어요. Recraft 무료 플랜과 달리 상업 출시에 쓸 수 있어요.
- 지금까지 만든 정리 도구(가짜 도트 → 진짜 도트), 애니메이션 코드, 옷 자동 입히기는 그대로 후처리 단계에서 써요.

## 6. 남은 확인 사항
- 플랜별 정확한 사용 한도와 이미지 1장당 소모량: 공식 문서 접속이 막혀 있어서 확인하지 못했어요.
- C안(도트)은 Codex도 "도트풍" 그림을 만들어요. 진짜 도트로 쓰려면 `pixel_normalize.py` 정리가 필요해요 (이미 확인한 방식).
- 같은 캐릭터의 여러 자세를 한 번에 일관되게 받는 정도: 걷기 시트에서는 잘 유지됐어요. 자세 시트로 더 시험해 봐야 해요.
- 이 환경은 세션이 끝나면 사라져요. 새 세션에서는 `npm i -g @openai/codex`와 기기 코드 로그인을 다시 해야 해요.
