# Codemon 유지보수

Herdr는 `dist/codemon/main.js`를 시작점으로 사용합니다. `src/`의 TypeScript를 수정하면 `tsc`가 ES2022 모듈로 컴파일합니다. Herdr가 제공하는 `herdr`, `gpui-kit`, `gpui-base`는 그대로 불러오고 내부 모듈의 상대 경로에는 출력 파일의 `.js` 확장자를 씁니다.

| 디렉터리 | 역할 |
| --- | --- |
| `src/` | 모드 코드와 타입. `types.ts`는 전투·파티·연출 타입, `gpui-kit.d.ts`는 Herdr SDK 선언 |
| `assets/` | `mod.json`, `custom.json`, 도감, 이미지. 빌드할 때 원래 경로를 유지해 복사 |
| `tools/` | Node.js에서 직접 실행하는 TypeScript 빌드 및 에셋 생성 도구 |
| `tests/` | `src/` 코드와 `assets/` 이미지에 대한 Vitest 테스트 |
| `dist/codemon/` | 생성물. 빌드마다 교체되므로 이곳에서 직접 수정하지 않습니다. |

## 변경할 곳

| 변경 내용 | 파일 |
| --- | --- |
| Herdr 초기화, 명령 수신, 스페이스 목록 | `main.ts` |
| 스페이스별 전투 상태, 파티 저장과 복원 | `game.ts` |
| 공격 순서와 피해, 대표 기술 | `combat.ts`, `skills.ts` |
| 포획·진화·이로치 확률, 스타팅, 파티 상한 | `party.ts` |
| 타입별 기술과 색상, 상성 | `data.ts`, `matchup.ts` |
| 앱별 스타팅과 개인 성장 저장 | `partners.ts` (`partners-v1`) |
| 희귀 등급 추첨과 등장 연출 | `encounters.ts`, `arrival.ts` |
| 현지 시각에 따른 배경 | `daylight.ts`, `tools/landscapes.ts` |
| 상단 파티, 전투 카드와 대기 목록 | `sidebar.ts`, `cards.ts` |
| 포켓몬 자세와 HP, 투사체 | `actors.ts`, `poses.ts`, `effects.ts` |
| 부모 터미널 연결, 파트너 식별과 이동 | `agents.ts` |
| 승리 산책 시간과 양방향 GIF | `animation.ts`, `tools/walk.ts` |
| 턴 타이머, 이동 시간과 배치 | `clock.ts`, `timeline.ts`, `motion.ts` |
| 화면에 보이는 카드와 개별 갱신 | `viewport.ts`, `card-pool.ts`, `main.ts` |
| 배경과 연출 재생, 포획, 진화 | `scenes.ts`, `capture.ts`, `evolution.ts` |

`Game`은 저장소를 인자로 받습니다. `progress`는 스페이스별 전적, `party-v1`은 전체 파티, `leads-v1`은 에이전트별 파티 순서에 쓰입니다. 저장 형식을 바꿀 때는 기존 데이터로 복원하는 테스트도 추가하세요. 전투 규칙은 Herdr 없이 실행할 수 있습니다.

## 검사와 적용

Node.js 22.18 이상(22.x) 또는 24 이상과 pnpm으로 프로젝트 루트에서 `pnpm install --frozen-lockfile`을 실행하세요. Herdr에서 모드를 실행할 때는 개발 의존성이 필요 없습니다.

| 명령 | 동작 |
| --- | --- |
| `pnpm dev` | 소스·에셋·tsconfig 변경 시 로컬 재빌드. 설치된 Herdr에는 자동 반영되지 않습니다. |
| `pnpm build` | 타입 검사를 통과한 JS와 정적 파일로 `dist/codemon/` 생성 |
| `pnpm typecheck` | 모드와 도구를 각각 엄격 모드로 검사 |
| `pnpm fix` | Biome 린트 자동 수정과 import 및 포맷 정리 |
| `pnpm test` | 빌드 없이 Vitest로 테스트 실행 |
| `pnpm test:watch` | 파일을 저장할 때마다 테스트 다시 실행 |
| `pnpm check` | Biome, 빌드, 테스트, Herdr 모드 검사 |
| `pnpm run deploy` | 전체 검사 후 현재 레이아웃을 유지하며 Herdr 모드 동기화 |
| `pnpm run deploy --switch` | 설치 후 메인 레이아웃을 바탕으로 Codemon 레이아웃을 만들고 전환 |

배포는 pnpm 내장 명령과 구분하기 위해 반드시 `run`을 붙입니다. 설치 경로는 기본적으로 `~/.config/herdr-app/mods/codemon`입니다. 설치 폴더에서만 수정한 파일은 동기화 전에 백업하세요. Herdr에서 Codemon을 연 뒤 `herdr-app do codemon.preview`로 포획과 진화를 확인합니다.

## 에셋 다시 만들기

일반 코드 변경에는 재생성이 필요 없습니다. 원본을 바꾼 경우 ImageMagick 7이 설치된 환경에서 `pnpm assets ../poketmon-blue/public/game/native`를 실행합니다. 입력 폴더에는 `data.json`과 `monster/`가 있어야 합니다. 기존 도감과 이미지에 덮어쓰므로 직접 수정한 에셋은 먼저 보관하세요.

생성 순서는 `tools/assets.ts`에 있습니다. `assets/dex.js`는 `tools/import-pokemon.ts`가 생성하고, 이로치 색상은 `tools/palette.ts`에서 정지 이미지와 전투 시트에 공통 적용합니다. `gpui-kit.d.ts`는 Herdr가 제공하는 타입 선언입니다.

## 도구 실행 방식

`tools/tsconfig.json`은 Node.js 전용입니다. 도구끼리 가져올 때는 `.ts` 확장자를 쓰고, Node.js가 실행 전에 지울 수 있는 타입 문법만 사용합니다. `pnpm typecheck`와 `pnpm check`가 도구의 타입도 확인합니다. `pnpm build`는 `tools/build.ts`를 실행해 Herdr에 필요한 모드와 에셋만 출력합니다.
