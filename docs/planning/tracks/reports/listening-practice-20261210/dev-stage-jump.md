# 개발 화면 «단계 바로 가기» — `/dev/listening-practice` (D-166 · 2026-12-11)

원장님(12-11): «학생 화면 단계를 일일이 보지 않고, 마스터 화면처럼 이 단계 저 단계로 바로». 학생 화면 **위**에 붙은(sticky)
«개발 · 단계» 띠 — 단계를 전부 늘어놓고, 지금 단계는 남색 칠(`aria-current="step"`), 누르면 그 단계 화면으로 곧장 간다.
주소에 `stage=` 를 싣는다(새로 고침해도 그 단계 — 단계를 연 채 다른 문항으로 가면 `stage=` 를 걷는다). [접기]로 띠를 줄인다. 학생 화면의 모양 · 문구 · 규칙은 바꾸지 않았다.

## 단계 — 19개

| 묶음 | 단계(`stage=`) |
|---|---|
| 혼자 연습 | 회차 목록 `list` · 회차 고르기 `picker` · 듣기 `listen` · 문제 `question` · 틀림 안내 `wrong` · 다시 듣기 1 `relisten` · 다시 듣기 2 · 해석 `relisten2` · 받아쓰기 기본형 `dictation-basic` · 받아쓰기 심화형 `dictation-advanced` · 문항 결과 `item-end` · 회차 끝 `round-end` |
| 실전처럼 | 실전 고르기 `exam-picker` · 실전 안내 `exam-intro` · 실전 진행 `exam` · 한 화면 두 물음 `exam-pair` · 실전 결과 `exam-end` · 틀린 문항 연습 `exam-wrong` |
| 숙제 | 숙제 시작 `homework` · 받아쓰기 다시 `homework-dictation-retry` |

지시서 목록에 더한 것 셋(코드에 실제 판이 있다): 실전 고르기 창 · 실전 안내 · 숙제의 «받아쓰기 · 다시»(합격선 아래 → 다시 받아쓰기).
«한 화면 두 물음»은 그 걸음(한 담화를 두 물음이 같이 쓰는 걸음 — `examSteps`)이 있는 세트에서만 켜진다(고2 · 고3). 없는 세트면 단추가 흐리고, 주소로 열면 «이 세트에는 … 없습니다» 한 줄.

**빨리 감기로 못 여는 것(띠의 «상태 알림» 줄에 여는 길만 적었다)**: 소리가 멈췄습니다(3F1 — 재생기가 밖에서 멈춤) · 영문 자판으로 바꿔 주세요(받아쓰기 입력의 한글 조합) · 안 들은 문장 안내(다시 듣기에서 화면 안 커서가 앞 문장을 건너뛴 뒤). 셋 다 원천의 판이 아니라 재생기 · 입력 · 화면 안 커서의 상태라 사건으로 닿을 수 없다 — 가짜로 짓지 않았다.

## 빨리 감기 방식 — 가짜 판 없음

`src/lib/english/listening/practiceDevStages.ts` 의 `prepareDevStage` — 단계마다 **새 메모리 원천**(`createLocalPracticeSource`)을 짓고 학생이 보내는 사건 그대로를 차례대로 넣는다.
- 시간 문(듣기 끝의 이른 한계 · 문장 «들음» · 실전 «음성 끝»)은 원천에 끼운 시계(`now`)를 구간 길이만큼 미는 것으로 넘긴다.
- 일부러 틀리는 답은 정답이 아닌 첫 보기. 받아쓰기는 짝수 문장은 답 그대로 · 홀수 문장은 넘김(점수 · 문장별 결과가 섞여 보이게). 실전은 짝수 번호만 맞힌다.
- 회차 끝은 모든 문항을 끝까지 돌린다(3의 배수 번호는 처음에 틀리고 다시 듣기 → 다시 풀기).
- 문항 결과: 혼자 연습의 «시작»은 끝난 판을 돌려주지 않는다(서버와 같다) — 그 단계에서만 원천 껍질이 그 문항의 끝난 판을 돌려준다. 개발 서버의 React 가 «시작»을 두 번 불러 한 번에 걷지 않고 다른 문항을 열 때 걷는다(StrictMode 시험이 지킨다).
- 화면 쪽은 개발 전용 prop 하나 — `ListeningPracticeApp` 의 `devOpen`(`PracticeDevOpen`). 받은 자리에서 학생이 누르는 길(고르기 창 · `start` · 회차 끝 · 실전 이어 하기 · 틀린 문항 연습 · 숙제 시작)을 그대로 부른다. 실전 끝의 «틀린 문항 연습하기»는 같은 함수(`practiceWrong`)로 묶었다(동작 그대로).
- 기준 문항: 아래 «문항 바로 열기»에서 지금 고른 세트 · 번호(제출 안 해도). 그 양식의 기본 세트를 «전체 첫 세트»에서 «그 학년 첫 세트»로 바꿨다.

## 운영 울타리

- 단계 파일을 부르는 곳은 `src/app/dev/listening-practice/`(+ `page.dev.tsx` 는 운영 빌드가 모른다)와 시험뿐 — 시험이 `src` 전수로 센다.
- `practiceLocalSource.ts` · `httpPracticeSource.ts` · 학생 페이지 · `src/app/learn/**` · 학생 API 는 `devOpen` · `prepareDevStage` 를 모른다(시험).
- 학생 화면(`src/components/learn/**`)은 `src/lib/english/**` 를 부르지 않는다(`englishFence` 17건 통과).

## 시험 · 관문

- `src/__tests__/components/listeningPracticeDevStages.test.tsx` 20건 — 단계마다 빨리 감은 원천을 화면에 붙여 그 단계의 표지(RTL) · 띠 전부 · 누르면 `stage=` 와 지금 표시 · 울타리 둘.
  변이 확인: «틀림 안내»를 정답으로 감으면 빨강 · 결과 판을 한 번에 걷으면(StrictMode) 빨강.
- 관련 시험 `listeningPractice*`(component) + 실전 · 흐름 · 꼴 unit 9파일 149건 통과(`--maxWorkers=2`, 두 번).
- `npm run type-check` 통과 · `npm run lint:affordance` 통과 · 고친 파일의 ESLint 0건(저장소 전체 `npm run lint` 의 오류는 이 가지 앞부터 있던 남의 파일들).
- 🔴 순서: 구현을 먼저 쓰고 시험을 뒤에 붙였다(RED 먼저가 아니었다) — 변이 둘로 시험이 실제로 우는 것을 대신 확인했다.

## 화면 확인

3001 개발 서버 · 폭 390 · 단계 19개 각 한 장 — `/private/tmp/claude-501/s/409101770590/scratchpad/stages/NN-단계.png`, 모은 접촉지도
`/private/tmp/claude-501/s/409101770590/scratchpad/stages/contact-sheet.png`. 한 장씩 직접 보았다 — 모두 그 단계다(두 물음은 `grade=high2` 의 19 · 20번).
사진에 원 대본이 찍혀 있어 저장소에는 싣지 않았다.

## 남은 것

- 개발 화면 목록 `src/lib/devLauncher/registry.ts` 가 이 가지에 없다 — 줄을 더하지 못했다(main 에 합칠 때 «영어 듣기 연습 — 학생» 한 줄).
- 폰 폭에서 띠가 화면 위 약 1/5 을 차지한다 — [접기]로 줄인다.
