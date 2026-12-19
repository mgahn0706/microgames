# 캣타워 오르기

<p align="center">
  <img src="./public/games/game-flow/images/game-main-logo.png" alt="캣타워 오르기 로고" width="250" />
</p>

<p align="center">
  박자에 맞춰 쏟아지는 짧은 미션을 해결하고, 목숨을 지키며 더 높은 층까지 올라가는 웹 마이크로게임입니다.
</p>

<p align="center">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs" />
  <img alt="React" src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss&logoColor=white" />
</p>

<p align="center">
  <img src="./public/games/game-flow/images/main-elevator-1.png" alt="플레이 중인 메인 화면" width="30%" />
  <img src="./public/games/game-flow/images/main-elevator-success-1.png" alt="성공 결과 화면" width="30%" />
  <img src="./public/games/game-flow/images/main-elevator-fail-1.png" alt="실패 결과 화면" width="30%" />
</p>

## 한눈에 보기

캣타워 오르기는 WarioWare 스타일의 초단기 미션을 Next.js와 Canvas로 구현한 리듬형 웹 게임입니다. 매 라운드마다 조작법이 먼저 제시되고, 플레이어는 제한된 박자 안에 과제 제출, 고군분투, 포켓몬 이름 맞히기, 전선 연결, 스타크래프트 이동, 워들 같은 미션을 해결해야 합니다.

| 항목        | 내용                                             |
| ----------- | ------------------------------------------------ |
| 장르        | 박자 기반 마이크로게임                           |
| 플랫폼      | Web                                              |
| 게임 수     | 일반 82개, 보스 8개                              |
| 라운드 구조 | 조작법 안내 -> 미션 -> 성공/실패 판정            |
| 선택 규칙   | 세션 랜덤 bag, 직전 게임 즉시 반복 방지          |
| 보스 규칙   | 12라운드마다 보스 microgame pool에서 라운드 선택 |
| 저장        | `localStorage` 최고 기록 저장                    |
| 에셋        | `public/games/*/images`, `public/games/*/sounds` |

## 게임 흐름

```txt
에셋 프리로드
  -> 메인 화면
  -> 조작법 안내
  -> 시작 프롬프트
  -> 박자 제한 미션
  -> 성공 / 실패 판정
  -> 속도 증가 또는 목숨 회복
  -> 12라운드마다 보스 라운드
  -> 게임 오버 및 최고 기록 저장
```

## 마이크로게임 목록

| 게임                                | 미션                         | 조작                | 박자 | 종류 |
| ----------------------------------- | ---------------------------- | ------------------- | ---- | ---- |
| 고군분투                            | `15개를 모아라!`             | 스페이스바          | 10   | 일반 |
| 과제 제출                           | `제출해라!`                  | 마우스 클릭         | 8    | 일반 |
| 놀러와요 동물의 숲                  | `입력해라!`                  | 한글 키보드         | 12   | 일반 |
| 나나이모                            | `피하고 공격해라!`           | 방향키 + 스페이스바 | 8    | 일반 |
| 닌텐독스                            | `쓰다듬어라!`                | 마우스 드래그       | 8    | 일반 |
| 데이브 더 다이버                    | `사냥해라!`                  | 마우스 홀드         | 8    | 일반 |
| 도블                                | `같은 그림을 찾아라!`        | 마우스 클릭         | 12   | 일반 |
| 도와줘! 리듬 히어로                 | `돌려라!`                    | 마우스 드래그       | 8    | 일반 |
| 레이튼 교수와 이상한 마을           | `같은 모양을 찾아라!`        | 숫자키              | 8    | 일반 |
| 리그 오브 레전드                    | `챔피언을 밴해라!`           | 마우스 클릭         | 12   | 일반 |
| 리듬 세상                           | `제때 멈춰라!`               | 마우스 홀드         | 8    | 일반 |
| 리듬스타                            | `박자에 맞춰 눌러라!`        | 숫자키              | 12   | 일반 |
| 루이지 맨션                         | `숨어든 곳을 찾아라!`        | 마우스 클릭         | 12   | 일반 |
| 루미큐브                            | `타일을 붙여라!`             | 마우스 드래그       | 12   | 일반 |
| 마인크래프트                        | `다이아몬드를 캐라!`         | 마우스 홀드         | 8    | 일반 |
| 매일매일 DS 두뇌 트레이닝           | `계산해라!`                  | 숫자키              | 12   | 일반 |
| 말랑말랑 두뇌교실                   | `블록은 몇 개?`              | 숫자키              | 12   | 일반 |
| 메이플스토리                        | `입력해라!`                  | 한글 키보드         | 12   | 일반 |
| 메이플스토리 룬                     | `순서대로 입력해라!`         | 방향키              | 8    | 일반 |
| 모두의 마블                         | `12를 굴려라!`               | 마우스 홀드         | 8    | 일반 |
| 모여봐요 동물의 숲                  | `찍어라!`                    | 마우스 클릭         | 8    | 일반 |
| 무한의계단                          | `올라가라!`                  | 방향키              | 8    | 일반 |
| 미니게임EX                          | `곰을 잘 봐라!`              | 숫자키              | 16   | 일반 |
| 미니 메트로                         | `노선을 연결해라!`           | 마우스 드래그       | 8    | 일반 |
| 바운스볼                            | `별을 먹어라!`               | 방향키              | 8    | 일반 |
| 배틀그라운드                        | `타이밍에 맞춰 뛰어내려라!`  | 스페이스바          | 12   | 일반 |
| 버블보블                            | `모든 적을 무찔러라!`        | 방향키 + 스페이스바 | 12   | 일반 |
| 버블슈터                            | `버블을 2번 터뜨려라!`       | 스페이스바          | 18   | 일반 |
| 별의 커비: 울트라 슈퍼 디럭스       | `빨아들여라!`                | 마우스 홀드         | 8    | 일반 |
| 불과 얼음의 춤                      | `박자에 맞춰 눌러라!`        | 스페이스바          | 8    | 일반 |
| 사과게임                            | `10을 만들어라!`             | 마우스 드래그       | 12   | 일반 |
| 살아남아라! 개복치                  | `새우를 먹어라!`             | 마우스 클릭         | 8    | 일반 |
| 선생님 안 볼 때 춤추기              | `안 볼 때 춤춰라!`           | 스페이스바          | 12   | 일반 |
| 수박게임                            | `수박을 만들어라!`           | 방향키 + 스페이스바 | 8    | 일반 |
| 슈퍼 마리오                         | `코인을 정확히 모아라!`      | 스페이스바          | 8    | 일반 |
| 슈퍼마리오 갤럭시                   | `스타구슬을 모아라!`         | 마우스 드래그       | 12   | 일반 |
| 스네이크                            | `사과를 먹어라!`             | 방향키              | 8    | 일반 |
| 스도쿠                              | `빈칸을 채워라!`             | 숫자키              | 12   | 일반 |
| 스타크래프트                        | `미네랄로 이동시켜라!`       | 마우스 클릭         | 8    | 일반 |
| 스택                                | `4층을 쌓아라!`              | 스페이스바          | 12   | 일반 |
| 십자말풀이                          | `빈칸을 채워라!`             | 한글 키보드         | 8    | 일반 |
| 알까기                              | `밀어내라!`                  | 마우스 드래그       | 8    | 일반 |
| 아이작의 번제                       | `모두 처치해라!`             | 방향키 + 스페이스바 | 12   | 일반 |
| 애니팡                              | `동물을 없애라!`             | 마우스 드래그       | 8    | 일반 |
| 앵그리버드                          | `날려라!`                    | 마우스 드래그       | 8    | 일반 |
| 어몽어스                            | `연결해라!`                  | 마우스 드래그       | 18   | 일반 |
| 언더테일                            | `피해라!`                    | 방향키              | 8    | 일반 |
| 오목                                | `흰돌을 놓아 이겨라!`        | 마우스 클릭         | 8    | 일반 |
| 젤다의 전설: 스카이워드 소드        | `동그라미를 그려라!`         | 마우스 드래그       | 12   | 일반 |
| 젤다의 전설: 시간의 오카리나        | `연주해라!`                  | 방향키 + 스페이스바 | 12   | 일반 |
| 지뢰찾기                            | `터뜨려라!`                  | 마우스 클릭         | 8    | 일반 |
| 지오메트리 대시                     | `가시를 피해라!`             | 스페이스바          | 12   | 일반 |
| 체스                                | `킹을 잡아라!`               | 마우스 드래그       | 8    | 일반 |
| 컷더로프                            | `줄을 잘라 먹여라!`          | 마우스 드래그       | 12   | 일반 |
| 쿠키 클리커                         | `10개 모아라!`               | 마우스 클릭         | 8    | 일반 |
| 쿠키런: 오븐브레이크                | `달려라!`                    | 방향키 + 스페이스바 | 12   | 일반 |
| 쿠키런: 킹덤                        | `스킬을 발동해라!`           | 숫자키              | 8    | 일반 |
| 쿠킹마마                            | `주문한 토핑을 올려라!`      | 마우스 드래그       | 8    | 일반 |
| 크레이지 아케이드                   | `물풍선을 설치해라!`         | 방향키 + 스페이스바 | 12   | 일반 |
| 크롬 공룡게임                       | `점프해라!`                  | 스페이스바          | 8    | 일반 |
| 테트리스                            | `4줄 없애라!`                | 방향키 + 스페이스바 | 12   | 일반 |
| 틱택토                              | `이겨라!`                    | 마우스 클릭         | 12   | 일반 |
| 파피 플레이타임                     | `스캔해라!`                  | 마우스 홀드         | 8    | 일반 |
| 포켓몬 불가사의 던전: 어둠의 탐험대 | `계단으로 가라!`             | 방향키              | 8    | 일반 |
| 포켓몬스터                          | `이 포켓몬의 이름은?`        | 한글 키보드         | 12   | 일반 |
| 포켓몬 카드 게임 Pocket             | `맞는 타입 카드를 내라!`     | 마우스 드래그       | 12   | 일반 |
| 포켓로그                            | `마스터볼을 골라라!`         | 방향키 + 스페이스바 | 8    | 일반 |
| 퐁                                  | `버텨라!`                    | 방향키              | 8    | 일반 |
| 플래피버드                          | `피해라!`                    | 스페이스바          | 8    | 일반 |
| 피아노                              | `연주해라!`                  | 숫자키              | 10   | 일반 |
| 핀볼                                | `떨어뜨리지 마라!`           | 스페이스바          | 8    | 일반 |
| 한컴 타자연습                       | `입력해라!`                  | 한글 키보드         | 12   | 일반 |
| 헬릭스 점프                         | `3층을 내려가라!`            | 방향키              | 10   | 일반 |
| 후르츠 닌자                         | `베어라!`                    | 마우스 드래그       | 8    | 일반 |
| Baba Is You                         | `깃대에 도달해라!`           | 방향키              | 8    | 일반 |
| Fire Boy and Water Girl             | `건너가라!`                  | 방향키              | 8    | 일반 |
| Wii Sports                          | `A와 B를 눌러라!`            | 한글 키보드         | 8    | 일반 |
| 2048                                | `32를 만들어라!`             | 방향키              | 36   | 보스 |
| 동물농장                            | `단어를 거꾸로 써라!`        | 한글 키보드         | 36   | 보스 |
| 세상에서 제일 어려운 게임           | `끝까지 가라!`               | 방향키              | 50   | 보스 |
| 오징어 게임                         | `결승선을 통과해라!`         | 마우스 홀드         | 36   | 보스 |
| 워들                                | `단어를 맞춰라!`             | 한글 키보드         | 52   | 보스 |
| 카트라이더                          | `완주해라!`                  | 방향키              | 36   | 보스 |
| 할리갈리                            | `과일이 5개일 때 종을 쳐라!` | 마우스 클릭         | 36   | 보스 |

## 플레이 감각

- 게임별 BGM이 라운드 박자에 맞춰 재생됩니다.
- 성공, 실패, 채굴, 전선 연결, 점프 같은 행동에 SFX가 붙습니다.
- 목숨이 사라지거나 새로 생길 때 실제 값 변화에 맞춰 애니메이션이 재생됩니다.
- 한글 IME 입력을 고려해 Pokemon, Maplestory, Hancom, AnimalFarm typing game이 동작합니다.
- 전용 경량 물리 시뮬레이션으로 알까기 충돌을 처리합니다.
- canvas 게임은 각 라운드마다 remount되어 이전 상태가 다음 라운드로 새지 않습니다.

## 게임 도감

- 모든 마이크로게임은 처음부터 도감에 공개됩니다.
- 모든 도감 카드는 선택 즉시 연습할 수 있습니다.
- 도감 카드는 화면 너비에 따라 1~3열 grid로 배치되어 긴 목록의 스크롤을 줄입니다.

## 조작 안내

<p>
  <img src="./public/games/forms/images/space.png" alt="스페이스바 조작 안내" width="22%" />
  <img src="./public/games/forms/images/arrow-keys.png" alt="방향키 조작 안내" width="22%" />
  <img src="./public/games/forms/images/arrow-and-space.png" alt="방향키와 스페이스바 조작 안내" width="22%" />
  <img src="./public/games/forms/images/click.png" alt="마우스 클릭 조작 안내" width="22%" />
  <img src="./public/games/forms/images/drag.png" alt="마우스 드래그 조작 안내" width="22%" />
  <img src="./public/games/forms/images/hold.png" alt="마우스 홀드 조작 안내" width="22%" />
  <img src="./public/games/forms/images/number-keys.png" alt="숫자키 조작 안내" width="22%" />
  <img src="./public/games/forms/images/korean-keyboard.png" alt="한글 키보드 조작 안내" width="22%" />
</p>

| 조작 타입        | 기본 조작                                              |
| ---------------- | ------------------------------------------------------ |
| `space`          | 스페이스바 단일 입력으로 화면의 지시를 처리합니다.     |
| `arrowKeys`      | 방향키 단일 입력 또는 연속 입력으로 지시를 처리합니다. |
| `arrowAndSpace`  | 방향키와 스페이스바를 함께 사용합니다.                 |
| `mouseClick`     | 마우스로 화면의 목표 지점을 클릭합니다.                |
| `mouseDrag`      | 마우스를 누른 채 이동해 목표를 조작합니다.             |
| `mouseHold`      | 마우스를 누른 채 유지해 목표를 완료합니다.             |
| `koreanKeyboard` | 한글 IME 입력으로 제시된 문자를 입력합니다.            |
| `numberKeys`     | 숫자키로 화면에 제시된 번호를 입력합니다.              |

## 기술 스택

| 영역     | 사용 기술                                   |
| -------- | ------------------------------------------- |
| App      | Next.js App Router, React 19                |
| Language | TypeScript                                  |
| Style    | Tailwind CSS 4                              |
| Gameplay | Canvas 2D, custom React hooks               |
| Audio    | Web Audio API 기반 BGM/SFX library          |
| Assets   | 정적 image/sound files under `public/`      |
| State    | 라운드 진행 hook, 입력 hook, 기록 저장 hook |

## Supabase 랭킹 설정

익명 랭킹은 브라우저에서 `submit_score` RPC를 호출하고, `/ranking` 서버
페이지에서 60초 캐시된 Top 10을 조회합니다. 다음 환경 변수를 설정하세요.

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

Supabase의 anonymous role은 `rankings` 조회와 `submit_score` 실행만 허용해야
합니다. 테이블 직접 쓰기는 차단하고, RPC에서 `(game_id, player_id)`별 최고
점수만 갱신하도록 구성해야 합니다.

## 프로젝트 구조

```txt
app/                     Next.js route와 전역 스타일
components/game-flow/    메인 화면, 라운드 화면, 결과 화면, 목숨 UI
data/                    마이크로게임 registry, 조작법, preload asset 목록
games/                   각 microgame React canvas와 hook 구현
hooks/                   라운드 진행, 입력, 리듬, 기록 저장 hook
lib/                     canvas helper와 BGM/SFX library
public/games/            게임별 image/sound asset
types/                   공유 타입 선언
```

## 시작하기

```bash
npm install
npm run dev
```

개발 서버는 기본적으로 다음 주소에서 열립니다.

```txt
http://localhost:3000
```

## 스크립트

```bash
npm run dev           # Next.js 개발 서버
npm run build         # 프로덕션 빌드
npm run start         # 프로덕션 서버
npm run lint          # ESLint
npm run format        # Prettier 포맷팅
npm run format:check  # Prettier 검사
```

## 마이크로게임 추가하기

1. `games/`에 `<GameName>Game.tsx`와 `use<GameName>Game.ts`를 추가합니다.
2. `data/microgames.ts`에 `canvas`, `control`, `beatCount`, `startPrompt`, `microscope`를 등록합니다.
3. `components/game-flow/MicrogameCanvas.tsx`에 canvas renderer를 연결합니다.
4. 필요한 asset을 `public/games/<game>/images` 또는 `public/games/<game>/sounds`에 추가합니다.
5. `data/preloadAssets.ts`와 `lib/bgmLibrary.ts`에 preload, BGM, SFX 항목을 등록합니다.
6. custom input game이면 `hooks/useMicrogameInput.ts`의 generic clear 처리와 충돌하지 않게 제외합니다.
7. `MICROGAMES`는 일반 게임을 가나다순으로 먼저 두고, 보스 게임은 맨 아래에서 가나다순으로 묶습니다.

## 라이선스

이 프로젝트는 개인 실험용 비공개 프로젝트입니다.
