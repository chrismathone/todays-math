# 단계별 풀이 · 다음 줄 직접 쓰기

개발 화면에서 **단계별 풀이 — 다음 줄 쓰기**를 열고, 몸풀기의 첫 개념 문항을 마치거나 화면 아래의 **다음 구간으로(시연)**을 누르면 안내 풀이를 볼 수 있어요.

## 바꾼 것

- 중1 일차방정식 단 1~4의 안내 풀이에서 학생이 다음 줄을 써요. 앞 줄과 해가 같고 남은 단계가 줄어들면 받아요. 한 줄에서 여러 단계를 지나갈 수 있어요. 판이 채우도록 정해 둔 줄은 첫 줄과 풀이 도중에 자동으로 써요.
- 힌트는 목표, 방법, 그 줄 차례로 열어요. 첫 힌트는 바로 열 수 있고, 그다음 힌트는 읽을 수 있는 다른 식을 써 본 뒤에 열려요. 그 줄을 보면 판에 **본 줄**이 붙고, 풀이가 끝나면 같은 단의 다른 문제를 힌트 없이 한 번 풀어요.
- 교사 보기에는 직접 쓴 식, 틀린 줄, 그 줄까지 연 힌트, 쌍둥이를 풀었는지 멈췄는지가 보여요. 익힘과 단 오르기, 다시 확인은 본 문제의 기록으로 계산해요. 학생은 문항 끝에서 줄마다 쓴 힌트를 봐요.
- 칠판과 화이트보드 모두 PC에서는 처음부터 두 판의 높이를 확보해요. 폰에서는 위쪽 풀이판과 아래쪽 쓰기판을 쌓고, 화면 자판을 1 · 2 · 3부터 보여요.

## 정한 것과 그 까닭

- 한 줄이 여러 단계를 지나가면 그 줄에서 연 힌트와 시도를 지나간 단계 모두에 붙여요. 예를 들어 상수항부터 옮겨서 맞힌 줄은 상수항 옮기기 기록으로 남아요.
- 마지막 줄을 힌트로 열었을 때는 판에 **본 줄**을 남겨 두고, **쌍둥이 문제 풀기**를 누르면 다음 식을 보여요. 마지막에 본 줄도 학생이 읽을 수 있어요.
- 입력 칸의 x에는 KaTeX의 기운 글꼴을 쓰고, 숫자와 기호에는 KaTeX 기본 글꼴을 써요. 글꼴이 글자 폭을 정하므로 선택 영역과 커서가 입력한 글자에 맞아요. 판에서 손글씨 글꼴을 고르면 입력 칸도 같은 글꼴을 써요.
- 폰에서는 안내 풀이에 들어올 때 판 맨 위로 맞춰요. 앞의 보기 문항을 화면 아래까지 내려 읽었을 때도 문제 식과 자판이 첫 화면에 보여요.

## 명령과 결과

기준 시안을 헤드리스 Chromium에서 열고 칠판과 화이트보드의 장면과 기기를 바꿔 봤어요.

```sh
node scripts/design/capture-stepwise-write-hifi.mjs "$(mktemp -d /tmp/stepwise-hifi.XXXXXX)"
```

```text
26 WebP · 2 keyboard flows, 2 touch flows, CDP IME · 0 overflow, 0 browser errors or warnings, 0 external requests
```

구현 전에는 줄 읽기 모듈과 입력 칸이 있는지 묻는 시험을 실행해 실패를 확인했어요.

```sh
npx vitest run --maxWorkers=2 src/__tests__/lib/stepwise/write.test.ts src/__tests__/components/StepwiseFlow.test.tsx
```

```text
Test Files  2 failed (2)
     Tests  5 failed | 3 passed (8)
```

제품 구현 뒤 같은 묶음과 기존 단계별 풀이, 개발 화면 목록 시험을 확인했어요.

```sh
npx vitest run --maxWorkers=2 src/__tests__/lib/stepwise/*.test.ts src/__tests__/components/StepwiseFlow.test.tsx src/__tests__/unit/devLauncherRegistry.test.ts
```

```text
Test Files  9 passed (9)
     Tests  106 passed (106)
```

```sh
npx eslint +  src/lib/stepwise/readEquation.ts src/lib/stepwise/writing.ts +  src/lib/stepwise/round.ts src/lib/devLauncher/registry.ts +  src/components/stepwise/StepwiseDemo.tsx src/components/stepwise/WrittenLines.tsx +  src/components/stepwise/boardInk.tsx src/__tests__/lib/stepwise/write.test.ts +  src/__tests__/components/StepwiseFlow.test.tsx scripts/design/stepwise-write-wire/parse.ts +  scripts/qa/capture-stepwise-write.mjs
npm run lint:affordance
npx prisma generate
npm run type-check
git diff --check
```

ESLint, 어포던스 검사, 타입 검사와 diff 검사는 종료 코드 0이에요. Prisma는 `✔ Generated Prisma Client (v6.19.3)`를 출력했어요.

```sh
AUTH_SECRET="$(openssl rand -hex 32)" npm run dev -- --port 3417
node scripts/qa/capture-stepwise-write.mjs http://localhost:3417
```

<details>
<summary>브라우저 검수 명령 출력</summary>

```json
{
  "captures": 21,
  "measurements": [
    {
      "scene": "pc-chalk-entry",
      "boardHeight": 601
    },
    {
      "scene": "pc-chalk-wrong",
      "boardHeight": 601
    },
    {
      "scene": "pc-chalk-shown",
      "boardHeight": 601
    },
    {
      "scene": "pc-chalk-twin",
      "boardHeight": 601
    },
    {
      "scene": "pc-chalk-end",
      "boardHeight": 601
    },
    {
      "scene": "pc-white-entry",
      "boardHeight": 605
    },
    {
      "scene": "pc-white-wrong",
      "boardHeight": 605
    },
    {
      "scene": "pc-white-shown",
      "boardHeight": 605
    },
    {
      "scene": "pc-white-twin",
      "boardHeight": 605
    },
    {
      "scene": "pc-white-end",
      "boardHeight": 605
    },
    {
      "scene": "phone-chalk-entry",
      "fieldY": 454,
      "keypadBottom": 637
    },
    {
      "scene": "phone-chalk-wrong",
      "fieldY": 401,
      "keypadBottom": 617
    },
    {
      "scene": "phone-chalk-shown",
      "fieldY": 454,
      "keypadBottom": 637
    },
    {
      "scene": "phone-chalk-twin",
      "fieldY": 537,
      "keypadBottom": 720
    },
    {
      "scene": "phone-white-entry",
      "fieldY": 454,
      "keypadBottom": 637
    },
    {
      "scene": "phone-white-wrong",
      "fieldY": 401,
      "keypadBottom": 617
    },
    {
      "scene": "phone-white-shown",
      "fieldY": 454,
      "keypadBottom": 637
    },
    {
      "scene": "phone-white-twin",
      "fieldY": 537,
      "keypadBottom": 720
    }
  ],
  "horizontalOverflow": 0,
  "desktopVerticalScroll": 0,
  "consoleErrors": 0,
  "keyboard": "3ㅌ-6=X+4 → 3x−6=x+4",
  "composition": "CDP Input.imeSetComposition → Enter 차단 → ㅌ 확정 → x → 줄 넣기",
  "resize": "개구 글꼴 전환 · 721px 좌우 배치 · 등호 다시 맞춤",
  "lastHint": "마지막 본 줄 확인 → 쌍둥이 문제 풀기"
}
```

</details>

1280×800에서 두 판의 아래 끝이 맞았고, 다섯 장면 내내 칠판 높이 601px, 화이트보드 높이 605px이었어요. 390×844에서 입력 칸의 위는 401~537px, 자판의 아래는 617~720px에 있었어요. 입력 칸의 기운 x를 캡처에서 확인했고, 화면 자판으로 선택한 x를 바꾼 뒤 커서가 그 글자 바로 뒤에 있는 것도 확인했어요. PC에서는 쌍둥이를 끝까지 풀었고, 폰 크기에서는 **아직 모르겠어요**를 눌러 마친 뒤 교사 보기에서 각각 확인했어요.

## 그림 목록

| 장면 | PC 칠판 | PC 화이트보드 | 폰 칠판 | 폰 화이트보드 |
| --- | --- | --- | --- | --- |
| 첫 줄 쓰기 전 | [보기](stepwise-write-impl-20261213/pc-chalk-entry.webp) | [보기](stepwise-write-impl-20261213/pc-white-entry.webp) | [보기](stepwise-write-impl-20261213/phone-chalk-entry.webp) | [보기](stepwise-write-impl-20261213/phone-white-entry.webp) |
| 틀린 줄과 까닭 | [보기](stepwise-write-impl-20261213/pc-chalk-wrong.webp) | [보기](stepwise-write-impl-20261213/pc-white-wrong.webp) | [보기](stepwise-write-impl-20261213/phone-chalk-wrong.webp) | [보기](stepwise-write-impl-20261213/phone-white-wrong.webp) |
| 힌트 3을 열어 본 줄 | [보기](stepwise-write-impl-20261213/pc-chalk-shown.webp) | [보기](stepwise-write-impl-20261213/pc-white-shown.webp) | [보기](stepwise-write-impl-20261213/phone-chalk-shown.webp) | [보기](stepwise-write-impl-20261213/phone-white-shown.webp) |
| 쌍둥이 문제 | [보기](stepwise-write-impl-20261213/pc-chalk-twin.webp) | [보기](stepwise-write-impl-20261213/pc-white-twin.webp) | [보기](stepwise-write-impl-20261213/phone-chalk-twin.webp) | [보기](stepwise-write-impl-20261213/phone-white-twin.webp) |
| 문항 끝 | [보기](stepwise-write-impl-20261213/pc-chalk-end.webp) | [보기](stepwise-write-impl-20261213/pc-white-end.webp) | [보기](stepwise-write-impl-20261213/phone-chalk-end.webp) | [보기](stepwise-write-impl-20261213/phone-white-end.webp) |

[입력 칸의 기운 x](stepwise-write-impl-20261213/pc-chalk-italic-x.webp)도 따로 찍었어요.

## 원장님께 여쭐 것

실제 폰에서 여러 줄을 써 보실 때 **지우기**와 **줄 넣기**에 엄지가 편하게 닿나요?

## 리드 검수 (2026-12-13 밤)

- 읽은 것: `writing.ts` · `readEquation.ts` · `WrittenLines.tsx` · `round.ts` 바뀐 곳 · `StepwiseDemo.tsx` 바뀐 곳 · CSS · 시험 두 파일 · 촬영 스크립트.
  - 판정 차례와 문구는 Wire 와 같아요.
  - 힌트 2 · 3 은 시도 뒤에만 열려요.
  - 쌍둥이 기록은 익힘 · 약한 단계 · 개념 셈에서 빠져요.
  - 숫자 단축키(`useAnswerKeys`)는 입력 칸 안의 키를 건드리지 않아요.
- **고친 것 1 — 폰에서 화면이 81% 로 줄어 있었어요.**
  - 줄 쓰기 화면은 세로 flex 예요. 그 안에서 `margin: auto` 인 글꼴 목록 띠가 단추 폭만큼(약 480px) 넓어졌어요. 그래서 폰은 배율을 줄여 맞췄고, 같은 까닭으로 1240px 아래 PC 에서는 옆으로 밀렸을 거예요. 원장님 창이 1175px 예요.
  - 촬영 스크립트의 넘침 검사는 «문서 폭 − 화면 폭»이었어요. 폰이 배율을 줄이면 두 값이 함께 커져 0 이 나와서 못 봤어요.
  - 이제 띠의 폭을 100% 로 묶었어요. 스크립트는 화면 폭이 기기 폭과 같은지도 봐요.
  - 원장님 창 크기 1175×760 도 장면 다섯 × 두 판으로 찍어요.
- **고친 것 2 — 폰 칠판이 160px 남짓이었어요**(원장님 «처음부터 칠판을 좀 여유롭게»).
  - 머리의 시연 도구(진행 표시 · 판 · 보기 · 글꼴 띠)가 폰 높이의 4분의 1 을 먹었어요.
  - 이제 폰에서 줄 쓰기에 들어오면, 진행 줄부터 화면 맨 위에 오게 내려 줘요. 진행 줄과 두 판이 화면 높이(100dvh)를 다 써요. 시연 도구는 위로 밀어 두었고, 위로 넘기면 보여요.
  - 칠판 높이: 첫 줄 쓰기 전 388px · 틀린 줄 335px · 쌍둥이 471px.
- **고친 것 3 — 화면 자판의 수 · x · 기호를 판의 식과 같은 글꼴로** 바꿨어요. x 는 기운 꼴이에요.
- 다시 돌린 것
  - 관련 vitest 5파일 67개 통과(`write` · `round` · `flow` · `StepwiseFlow` · `devLauncherRegistry`).
  - 어포던스 검사 통과 · 타입 검사 통과.
  - 촬영 31장(PC 1280 · 원장님 창 1175 · 폰 390): 가로 넘침 0 · PC 세로 스크롤 0 · 콘솔 오류 0.
  - 키보드 «3ㅌ-6=X+4» → «3x−6=x+4», 한글 조합 흐름도 다시 확인했어요.
- 원장님 창 크기 그림: `laptop-{chalk,white}-{entry,wrong,shown,twin,end}.webp`

## 원장님 운영 화면 지적 반영 (2026-12-14 새벽)

- **«우측의 없음은 뭐야?»** — 판의 이름표가 «없음» 한 낱말뿐이라 무엇이 없다는 건지 안 보였어요. 원장님이 추천을 고르셔서 «힌트 없이 · 힌트 · 목표 · 힌트 · 방법 · 힌트 · 그 줄»로 바꿨어요(`writtenHintLabel`). 선생님 보기의 기록 줄도 같은 말을 써요.
  - 연 힌트만 노란 분필 테두리로 두드러지게 했어요. «힌트 없이»는 흐린 글이에요.
- **«가운데 정렬되어 있지 않고 … 글씨가 작아서 … 어색»**
  - 번호와 옆 글을 식 줄의 세로 가운데에 맞췄어요(전에는 식의 글자 바닥선에 맞춰 아래로 처졌어요).
  - 옆 글은 하늘색 꼬리표에서 식과 같은 분필 색으로 바꿨어요. 크기는 15 · 13px 이에요(전에는 12px).
- **«h3이 좋을듯»** — 진행 표시의 기본을 칠판 구석(H3)으로 바꿨어요. H1 이름표 줄은 고르기에 남겼어요.
- **«필요없이 칠판이 높아지게 하지 않으면»**
  - PC 는 판을 화면 높이까지 늘이지 않아요. 이 문제가 쓸 줄 수만큼(엔진 단계 수 2~4줄)만 자리를 처음부터 잡아요. 그래서 줄이 늘어도 판이 자라지 않고, 필요 이상 높지도 않아요.
  - 쌍둥이 안내는 제목 줄 오른쪽으로 옮겨 판 높이를 바꾸지 않아요. 판 높이는 PC 모든 장면에서 515px(칠판) · 505px(화이트보드)로 같아요.
  - 화면이 낮으면 판이 줄고, 풀이는 판 안에서 넘겨 읽어요. 폰은 전처럼 화면을 채워요.
- **«한번에 생기게 하지 말고 윗줄부터 순서대로»** (이항의 뜻 · 대입 문항의 설명 석 줄)
  - 설명 줄을 한 덩어리로 써요. 윗줄을 다 쓴 뒤 아랫줄을 쓰고, 접혀서 두 줄이 된 문장도 윗줄을 먼저 써요(`ExplainLines`).
  - 줄 나누기를 글자 상자만으로 재게 고쳤어요. 감싼 상자가 두 줄에 걸쳐 있어 두 줄을 한 줄로 묶고 있었어요.
  - 답 문항의 마무리 풀이(여러 줄이 한꺼번에 판에 오를 때)도 앞 줄을 다 쓴 뒤 다음 줄을 써요.
  - 중간 화면 6장으로 확인했어요(250ms · 0.8 · 1.4 · 2.0 · 2.7 · 4.5초).
- 다시 돌린 것
  - 관련 vitest 106개 통과 · ESLint · 어포던스 · 타입 검사 통과.
  - 촬영 31장: 가로 넘침 0 · PC 세로 스크롤 0 · 콘솔 오류 0.
