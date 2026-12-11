# 검토 — 개발 화면 «단계 바로 가기» (`e55e789e3` · 2026-12-11)

검토자는 코드를 쓴 이가 아니다. 대상: `chrismathone/listen-ui-s` @ `e55e789e3`(6파일 +1119/-44). 워크트리 `listen-ui-s-rev` 에서 읽고 돌렸다(푸시 · main · 공유 DB · 유료 호출 없음 · 3001 개발 서버는 건드리지 않음).

**결과: B 0 · F 2 · S 4.** 운영을 깨뜨리는 것은 없다. 고칠 것 둘은 다 시험 쪽에 있다(순서에 따라 결과가 갈리는 시험 하나 · 물지 않는 시험 하나).

## 확인한 것

| 볼 것 | 결과 |
|---|---|
| 1. 운영 울타리 | `ListeningPracticeApp` 을 운영에서 부르는 곳은 `ListeningPracticePage.tsx:10` 하나 — `source` · `owner` 만 넘긴다(`devOpen` 없음). `practiceDevStages` 를 import 하는 곳은 `DevClient.tsx` 와 시험뿐이다. `DevClient.tsx` 는 `page.dev.tsx` 만 부르고, `page.dev.tsx` 는 운영 빌드의 `pageExtensions` 에서 빠진다(`next.config.ts:43-55`). import 방향은 lib → component 의 **type** import 하나뿐이라 학생 묶음에 단계 파일이 실리지 않는다. |
| 2. 본체 회귀 | +170 가운데 `devOpen` 이 없을 때 도는 것은 효과의 첫 줄 `if (!devOpen …) return`(`ListeningPracticeApp.tsx:511`)뿐이다. `practiceWrong` 으로 옮긴 «틀린 문항 연습하기»는 옛 줄과 글자 단위로 같다(정렬 · `player.unlock` · `remembered(FORM_KEY)` · `fromExamId`). «StrictMode 고침»은 `devOpened` ref(509-513)와 개발 원천의 `pinned`(`practiceDevStages.ts:124-133`)다 — 운영 흐름의 effect 정리 · 기록 · 이어 듣기는 건드리지 않는다. 시험: component `listeningPractice*` 5파일 117건과 unit `listeningPractice*` 26파일 309건이 다 통과했다(`--maxWorkers=2`). |
| 3. 가짜 상태 | 원천의 판은 전부 `createLocalPracticeSource` 에 실제 사건을 넣어 만든다. 손으로 짓는 판은 없다. 화면 쪽은 S1 을 본다 — 실전 · 실전 끝은 학생의 함수를 거치지 않고 `setExam` 으로 바로 연다(다만 판은 원천이 준 것이다). |
| 4. 시험의 힘 | 변이 14개를 넣었다 — 아래 표. 12개는 시험이 잡았다. 살아남은 둘 가운데 하나는 F2 이고, 다른 하나는 jsdom 에서 동작 차이가 없었다(S3). |
| 5. 어포던스 | 띠는 진짜 `<button type="button">` 만 쓴다. `cursor-pointer` · 행 hover · `<div onClick>` 없음. `npm run lint:affordance` 는 0으로 끝났고, 바뀐 5파일의 ESLint 는 0건이다. |

### 변이 결과(`listeningPracticeDevStages.test.tsx` 만 · 하나씩 넣고 되돌림)

| 변이 | 결과 |
|---|---|
| `devOpen` 무시(효과가 바로 return) | 빨강 16/20 |
| `question` 에서 «듣기 끝» 사건 뺌 | 빨강(문제) |
| `relisten` 에서 `hear(run, 0)` 뺌 | 빨강(다시 듣기 1) |
| `relisten2` 에서 해석 켬 사건 뺌 | 빨강 |
| 실전 끝까지 돌리는 줄 뺌 | 빨강(실전 결과 · 틀린 문항 연습) |
| 심화형을 기본형으로 | 빨강 |
| `pinned` 안 걺 | 빨강(문항 결과 · StrictMode) |
| 첫 «시작»에서 `pinned` 를 바로 걷음 | 빨강(문항 결과) |
| 숙제 받아쓰기를 안 냄 | 빨강 |
| 운영 `ListeningPracticePage.tsx` 가 `practiceDevStages` 를 import | 빨강(울타리) |
| 운영 `ListeningPracticePage.tsx` 가 `devOpen` 을 넘김 | 빨강(울타리) |
| 숙제 받아쓰기를 «전부 넘김» 대신 «절반» | 초록 — 절반도 합격선 아래라 같은 단계다(같은 동작이라 결함 아님) |
| **`round-end` 에서 모든 문항을 끝내는 줄을 뺌** | **초록 → F2** |
| `devOpened.current = true` 뺌 | 초록 → S3 |

빨강 결과 몇 개에는 «숙제 시작» 시험이 같이 빨갛게 섞여 나왔다. 그것은 변이 탓이 아니라 F1 탓이다.

## F — 고칠 것

### F1. «숙제 시작 · 숙제 받아쓰기 다시» 시험이 순서에 따라 결과가 갈린다
- `src/__tests__/components/listeningPracticeDevStages.test.tsx:221` — `findByRole("region", { name: "1번 문항" })` 를 기다린 뒤 `within(first).getByText("대화를 한 번 들려줍니다.")` 를 **동기**로 찾는다. 그런데 그 칸은 «문항을 여는 중입니다.» 상태로 먼저 선다.
- 재현: `npx vitest run --maxWorkers=2 src/__tests__/components/listeningPracticeDevStages.test.tsx -t "숙제 시작"` → 3번 돌려 3번 모두 빨강이다(DOM 에 «문항을 여는 중입니다.»가 있다). 파일 전체로 돌리면 앞 시험들이 모듈을 데워 두어 초록이 된다. 변이 실험에서도 거짓 빨강으로 섞여 나왔다.
- 고침: `await within(first).findByText("대화를 한 번 들려줍니다.")`.

### F2. «회차 끝» 시험이 빨리 감기를 물지 않는다
- `practiceDevStages.ts:266-267`(`for (const i of ordered) await finishItem(…)`)을 지워도 `…DevStages.test.tsx:167` 은 초록이다. 시험은 `main "회차 끝"` 이 있는지만 본다. 화면 쪽 `openDev` 의 `roundEnd`(`ListeningPracticeApp.tsx:546-563`)는 기록이 없어도 `showRoundEnd(spec, [])` 로 회차 끝을 그린다(서버 기록이 없으면 빈 이번 판 숫자로 되돌아간다).
- 그래서 이 단계는 «기록 없는 0점 회차 끝»이 떠도 아무도 모른다. 이것이 바로 «가짜 판»과 구별되지 않는 모양이다.
- 고침: 시험이 숫자를 보게 한다 — 예를 들어 `한 번에 맞힌 문항 2/ 2` · `받아쓰기 평균 N점`. 3의 배수 번호가 있는 세트라면 `다시 들은 횟수` 가 0이 아닌지도 본다. 숫자는 빨리 감은 사건에서만 나온다.

## S — 제안

- **S1. 실전 · 실전 끝을 학생의 함수로 열기** — `ListeningPracticeApp.tsx:577-595`. `exam` 은 학생의 «이어 하기»(`resumeExam` 351-364 — `player.unlock()` · `onPosition(null)`)를 거치지 않고 `setExam({ at: "run" })` 을 바로 부른다. `examEnd` 의 `elapsedMs` 는 `finishExam`(clock 기준)이 아니라 `serverNow - startedAt` 으로 따로 셈한다. 판은 원천의 것이라 «가짜 판»은 아니지만, 보고서의 «학생이 누르는 길을 그대로»와는 다르다. 실제 브라우저에서는 실전 음성이 unlock 없이 시작될 수 있다(개발 화면에서만 생기는 일). `exam` 은 `resumeExam({ examId, title })` 로 부르기를 권한다.
- **S2. 울타리 시험의 허용 범위가 넓다** — `…DevStages.test.tsx:287-298` 은 `src/app/dev/**` 전체를 허용한다. 그런데 `src/app/dev/*/page.tsx`(예: `exam-print/page.tsx`)는 운영에 실린다. 그런 페이지 하나가 단계 파일을 부르면 운영 묶음에 들어가는데도 시험은 초록이다. 허용 범위를 `src/app/dev/listening-practice/` 로 좁히거나, «`*.dev.tsx` 에서만 닿는 파일»로 세기를 권한다.
- **S3. `devOpened` 가드에 시험이 없다** — `ListeningPracticeApp.tsx:513` 을 지워도 20건이 초록이다. StrictMode 로 일곱 단계(listen · wrong · relisten · exam · exam-wrong · homework · round-end)를 띄워 견주니 화면 글이 가드가 있을 때와 같았다. 지금은 해가 없지만, 보고서는 이 가드를 «StrictMode 고침»이라고 부른다. 남길 거라면 «두 번 열어도 시작은 한 번»을 세는 시험을 하나 두거나, 주석을 «만일을 위한 것»으로 고친다.
- **S4. 새로 고침하면 단계가 다른 문항에서 다시 감긴다** — `DevClient.tsx:144` 는 `stage` 를 남겨 두고 `onPosition` 은 `set` · `no` 만 바꾼다. 단계를 연 뒤 다음 문항으로 가서 새로 고침하면 «stage=wrong · no=2» 처럼 새 번호에서 그 단계를 다시 감는다. 의도라면 보고서에 한 줄 적고, 아니면 문항을 옮길 때 `stage` 를 지운다.

## 돌린 명령

```
npx vitest run --maxWorkers=2 src/__tests__/components/listeningPractice   # 5파일 117 통과
npx vitest run --maxWorkers=2 src/__tests__/unit/listeningPractice         # 26파일 309 통과
npx vitest run --maxWorkers=2 src/__tests__/components/listeningPracticeDevStages.test.tsx -t "숙제 시작"   # 3/3 빨강(F1)
npm run lint:affordance   # 0으로 끝남
npx eslint <바뀐 5파일>    # 0건
```

변이 스크립트는 파일을 하나씩 고쳐 시험을 돌린 뒤 원본으로 되돌렸다. 작업 트리는 깨끗하다. StrictMode 비교에 쓴 임시 시험 파일은 지웠다.

## 처분 (2026-12-11 · 같은 가지)

| 항목 | 처분 |
|---|---|
| F1 | 고침 — `await within(first).findByText(…)`. `-t "숙제 시작"` 혼자 3번 돌려 3번 초록. |
| F2 | 고침 — 회차 끝을 네 문항 세트(`pairSet`)로 열고 `한 번에 맞힌 문항 3/4` · `받아쓰기 평균 N점` · `다시 들은 횟수 3번 1문항` 을 본다. `round-end` 의 빨리 감기 줄을 지우는 변이로 빨강(`0/4`). |
| S1 | 고침 — `exam` 은 `resumeExam({ examId, title })` 로 연다(`player.unlock()` · `onPosition(null)`). 열 자리에 `setId` 를 더해 제목을 그 세트에서. `examEnd` 의 `elapsedMs` 는 그대로(학생의 끝 화면은 `finishExam` 을 지나야 생기고, 개발 화면은 원천이 준 끝난 판을 보인다). |
| S2 | 고침 — 허용 범위를 `src/app/dev/listening-practice/` 로 좁혔다(그 폴더에는 `page.dev.tsx` · `DevClient.tsx` · `media/` 뿐 — 운영 `page.tsx` 없음). |
| S3 | 시험 하나 — StrictMode 는 회차를 받기 «전»에 두 번 돌아 가드를 안 물린다(그래서 변이가 초록이었다). 가드가 막는 것은 «부모가 같은 자리를 새 `devOpen` 값으로 다시 넘김»이다 — 다시 넘겨도 `getExam` 한 번을 세는 시험을 두었다. 가드 줄을 지우는 변이로 빨강(2번). 주석도 그 뜻으로 고쳤다. |
| S4 | 고침 — 개발 화면의 `onPosition` 이 단계를 연 채 다른 세트 · 번호로 가면 `stage=` 를 지운다. 문항 밖(`null` — 실전 · 목록)은 단계가 연 자리일 수 있어 주소를 두지 않고 둔다. 시험: «문항 결과» → [다음 문항] → `no=2` · `stage` 없음. 지우는 줄을 빼는 변이로 빨강. |

돌린 것: `listeningPractice*` component 5파일 119건 · unit 26파일 309건 통과(`--maxWorkers=2`) · 바뀐 파일 ESLint 0 · `lint:affordance` 0 · `type-check` 0.
