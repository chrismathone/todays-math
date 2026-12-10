# 듣기평가 연습 — 교사 화면 · 학생 A4 (D-166 · 2026-12-11)

가지 `chrismathone/listen-ui-t` · 교사 화면 갈래. 화면은 Hi-fi **H1 «지금 작업실 그대로»**, A4 는 **H4 «먹 한 색»**.
근거는 최종 그림 `docs/design/mockups/listening-practice-teacher-hifi-20261211/final-0-chosen.png` ~ `final-11-picker.png` 와
같은 HTML 의 «고른 것» 절뿐이다(H2 ~ H5 는 보지 않았다). 짜임은 그림을 부품 단위로 따랐다.

## 1. 지은 것

| 자리 | 파일 | 하는 일 |
|---|---|---|
| 넷째 영역 탭 | `src/components/english/listening/ListeningStudio.tsx` | 영어듣기 위 탭 «듣기평가 연습» · 운영 원천 `createHttpTeacherSource()` |
| 안 탭 셋 | `practice-teacher/PracticeTeacher.tsx` | 숙제 · 검사표 · 회차 · 인쇄 주인 · 옆 창 · 반 전체 A4 |
| 숙제 | `HomeworkForm.tsx` · `TargetPicker.tsx` | 목록 · 새 숙제 폼(대상 / 무엇을 / 언제 / 받아쓰기 · 합격) · 공용 `PickerDialog` «대상 고르기» · 늦은 숙제 고정 문구 · 오른쪽 «이렇게 나갑니다»(첫 주 미리 보기) · «다시 듣기 넘어가기 [누를 때만 \| 저절로]»(리드 2026-12-11) |
| 검사표 | `CheckSheetTab.tsx` · `DayPopover.tsx` | ○ △ 늦 X 칸 · 숫자 셋(한 번에 맞힘 · 수행률 · 합격률) · 반 한 학생 줄 · 지난 숙제를 안 한 학생 띠 · 칸 작은 창(그날 기록) · 인쇄하기(A4 가로) · 반 전체 A4 |
| 학생 옆 창 | `StudentReportDrawer.tsx` | 기본 지난달 · 숫자 넷 · 회차별 · 유형별(낮음 = 전체보다 10 이상 낮음) · 받아쓰기 막대 · 실전 띠 · 가장 많이 다시 들은 문장(그 문장만 재생) · 한마디 · A4 인쇄 |
| A4(H4) | `ReportPaper.tsx` · `reportPaper.module.css` · `print.tsx` | 한 장 · 한마디가 비면 줄 친 칸 넷 · 회차는 여섯 줄까지(다섯 + 앞을 접은 «그 앞 N회차» 한 줄) · 유형 열둘까지(«그 밖 N유형») · `@page practice-a4` · 글꼴을 다 읽은 뒤 인쇄 창 |
| 반 전체 A4 | `ClassA4Dialog.tsx` | `PickerDialog` + 공용 `PaperStrip`(작은 쪽 · 누르면 크게) · 기간 · «N장 인쇄하기» |
| 회차 | `RoundsTab.tsx` | 학년 탭 · 24회차 × 넷 · 재생 줄(대본 보기 · 숙제에 쓰기 — 학년 · 시작 회차 · 난이도만 채움) |
| 응답 읽기 한 곳 | `source.ts` | `/api/english/listening/practice/…` · 미리 듣기 `/api/english/listening/practice/preview/**` 의 꼴을 여기서만 안다 |
| 데모 | `src/app/dev/listening-practice-teacher/` | 서버 없이 · 지어낸 학생 12명 · 표지 «예시 자료 · 지어낸 이름» · 실제 세트는 `LISTENING_PRACTICE_DEV_ROOT` 에서(글은 저장소에 없음) · 관문 `devPageVisible()` — 운영에서 닫힘 |

- 공용 부품: `PickerDialog` 의 `doneLabel` 을 `ReactNode` 로 넓혔다(인쇄 아이콘을 앞에 — 글자 단추는 그대로).
- 서버 파일(`src/lib/english/listening/practice/**`) · 계약은 고치지 않았다.
- 시험: `src/__tests__/components/listeningPracticeTeacher.test.tsx` 15개(검토 반영 뒤 41개 · 인쇄 범위 `listeningPracticePrintScope.test.tsx` 3개 — §9).
- 찍기 · 재기: `scripts/qa/listening-practice-teacher/shots.mjs`(출력은 `.qa-artifacts/`).

## 2. 서버 합침 · 꼴 맞춤

- 4차(`547c73a84` · feature.md §0)를 따라 맞춘 것:
  - A4 기간을 안 주면 지난달 · from/to 는 둘 다 · A4 `exams[]` 는 `grade` 없이 `timeUp`.
  - `days[].items[].firstTry` · 시작일이 오늘 앞이면 400.
- 5차(`cf823ba8c`)는 그대로 합치면 main 쪽 `media.ts` 가 `entry.playedAt` · `item.durationMs` 를 읽어 타입 오류 넷이 났다. 세트 저장소 갈래가 이미 맞춘 **`76ad7a487`**(listen-store — cf823ba8c + 실전 구간 · 그림을 걸음 단위로)을 합쳤다. 충돌 0이고, 리드가 확인했다.
- `relistenAdvance` 는 계약 타입 그대로 쓴다. 기본값은 서버 표 `playback.ts` `defaultRelistenAdvance()` 에서 읽는다.

## 3. 그림과 견준 것(1440 · A4)

`shots.mjs` 로 장면 열셋을 찍어 최종 그림과 나란히 열어 봤다. 고친 것:

- **final-1 · 10 숙제 폼**
  - 막힌 «숙제 걸기»가 시안처럼 흐리게 보이게 했다(작업실의 회색 바탕을 덮음).
  - 요약에서 학년은 대상 이름이 이미 말하면 뺀다(«중2 화목반» → «2025 1회부터»).
  - 안내 띠의 테두리를 뺐다.
- **final-3 그날 기록 창**
  - 머리 · 문항 표 · 받아쓰기 줄을 시안 짜임으로 옮겼다.
  - 자리는 칸 오른쪽에 두고, 넘치면 왼쪽으로 옮긴다.
- **그날 기록 창 — 하루가 회차 여럿에 걸칠 때**(리드가 3005 에서 찾음 · 고1 토요반 · 노하람 · 12-05)
  - 증상: 머리는 «2025 1회 실제 10 ~ 20번»인데 10 · 11 · 13 · 14 · 20번이 두 번 나왔다.
  - 까닭: 시연 원천이 같은 문항을 두 번 넣은 것이 아니었다. «세부 내용만» 하루 10문항이 한 회차의 세부 내용 다섯을 넘어 **2025 1회 · 2025 2회 두 회차**에 걸쳤다. 문항 id 는 열 개가 다 다르다. 창이 기록의 첫 세트 하나로 머리를 썼다.
  - 고침: 그날 기록 문항마다 `setId` 를 두고 회차마다 묶는다. 회차가 둘 이상이면 묶음마다 머리 한 줄(«2025 1회 실제 · 10 ~ 20번»)을 단다. 위 줄은 «다 함 · 회차 2개 · 10문항». 회차 하나인 날은 전과 같다.
  - 실제 서버 꼴과 맞나: A4 의 `days[].items` 에는 세트 id 가 없다. 하지만 문항 id 가 세트마다 달라(서버 셈도 `items` 표를 문항 id 하나로 찾는다 — `report.ts` `studentReport`) 운영 길 `dayFromReport` 가 미리 듣기 목록에서 문항마다 회차를 찾는다. 같은 묶음이 되는 것을 시험이 잰다(세트 id 를 지우면 빨강 — 변이 확인). 서버가 `days[].items[].setId` 를 주면 더 곧다(§6.1).
- **다시 들은 수는 «N회»**(리드 2026-12-11)
  - 그날 기록 창 · 학생 옆 창(«3회 다시») · A4(«3회»)가 같은 낱말을 쓴다. 문항 번호 «10번»과 가른다.
- **final-4 옆 창**
  - 회차별 머리를 «실제 기출 네 회차 → 변형 하»로 맞췄다.
- **final-8 반 전체 A4**
  - 기간 · 취소 · 인쇄를 머리 오른쪽에 두고 인쇄 아이콘을 붙였다.
  - 작은 쪽을 한 줄에 다섯 장으로 줄였다(최대 배율 0.26). 창 높이는 내용만큼이다.
  - 화면 전체의 `.workspace button` 이 `PaperStrip` 의 투명 확대 단추를 흰 바탕으로 칠하던 것을 덮었다(2026-11-25 교훈과 같은 자리).
- **final-9 회차** — 음원 있는 세트로 찍었다(중1 2025 2회 변형 하).
- **final-11 대상 고르기**
  - 창 높이를 내용만큼으로 했다.
  - 돋보기를 칸 안에 넣었다.
- **검사표 인쇄**
  - 화면 CSS 를 `.root` 아래로 묶은 뒤, body 에 붙는 인쇄 뿌리에는 표 모양이 안 걸리고 있었다.
  - 인쇄 뿌리도 같은 뿌리 이름을 달게 했다.
  - `shots.mjs` 가 인쇄 매체에서 표 머리 칸의 계산된 스타일을 잰다(높이 46px · 아래 금 1px).

작업실 CSS 와 부딪힌 자리(같은 꼴로 또 날 수 있다):

- 작업실 `.workspace button:not([role=tab]):not([role=radio])`(0,3,1)의 `min-height: var(--control-height)` 는 작은 단추에 `--control-height` 를 주어 맞췄다.
- 듣기 작업실 `.workspace input:not(...)`(0,3,1)은 같은 꼴의 선택자로 맞췄다.
- 이 모듈의 규칙은 전부 `.root` 아래에 둔다.

## 4. 잰 것

| 무엇 | 값 |
|---|---|
| A4 크기 | 794 × 1123px(210 × 297mm) |
| A4 넘침 | 한마디 있음 0 · 빈 칸 0 · 반 전체 12장 모두 0 |
| PDF 쪽 수 | 학생 한 장 1 · 반 전체 12 · 검사표 가로 1 |
| 글꼴 | `pretendard` 45 ~ 920 loaded · `notoSerifKR` 100 ~ 900 loaded(인쇄 창 전에) |
| 안 탭 | 글자 · 밑줄 rgb(225, 29, 72) |
| 눌린 칸 | 바탕 rgb(255, 241, 242) |
| 지면 띠 확대 단추 | 바탕 투명 · 테두리 0 |
| 재생 줄 | 높이 71px(띠 안 · 아래 여백 필요 없음) |
| 페이지 오류 | 0 |

시험:

- 이 화면 15개.
- `listeningPractice*` 20파일 254개(합친 뒤).
- 관문 · 듣기 작업실 · `PickerDialog` 8파일 117개.
- 인쇄 검수 목록 시험(`PrintCheck` · `pickPaperProblems`)은 통과한다.
  - `PrintCheckTriage` 셋이 빨강이다. 원인은 `exam-report-v2-note-symbols-20261209`(성적표 갈래 항목)에 판정 칸이 없는 것이다.
  - **main 에서도 같다** — main 의 `triage.ts` 에 그 id 가 없다.
  - 이 갈래의 세 항목은 판정 칸이 있다. 남의 항목이라 손대지 않았다.
- `npm run type-check` 깨끗 · ESLint · `lint:affordance` 통과.

TDD 를 솔직하게 적는다:

- 폼 · 검사표 · 옆 창 · A4 · 회차 · 반 전체 A4 시험은 코드보다 먼저 썼다. 첫 빨강은 «모듈이 없다»였고, 처음 초록을 낼 때 다섯이 빨강으로 남아 고쳤다(기간 글의 달이 NaN · 기본 검사표 숙제 · 기대 글 둘).
- «반 전체 A4 인쇄 뒤 창이 닫힌다»는 Playwright 에서 찾았다. 시험을 먼저 빨강으로 확인한 뒤 고쳤다.
- A4 접힘(«그 앞 N회차» · 유형 열둘)은 넘침을 찍어 본 뒤 코드를 먼저 고쳤다. 시험은 뒤에 썼고, 고친 것을 되돌리면 빨강인 것(변이)을 확인했다.

## 5. 그림과 다른 곳 — 그대로 둔다(리드 2026-12-11)

1. 기간 칸은 브라우저 날짜 칸이다 — «2026. 12. 14.» 꼴과 달력 아이콘(그림은 «2026-12-14 (월)»).
2. 숙제 목록은 최종 그림이 없어 작업실 표 꼴로 지었다(대상 · 무엇을 · 언제 · 받아쓰기 · 검사표).
3. 회차 상태는 «준비됨 · 준비 중» 둘뿐이다 — 서버가 «검수 대기 · 만드는 중»을 주지 않는다.

## 6. 서버 빈 자리 — 연습 서버 갈래에 넘길 것

> 2026-12-11 — 6.1 ~ 6.4 는 서버 7차(`chrismathone/listen-feature` `0e1adcf8f`)가 채웠고 화면이 받았다(§9.2). 아래는 그때의 기록.

화면은 지금 있는 응답으로 채우고, 없는 칸은 비워 둔다(`null` → 화면은 그 줄을 안 그린다).

### 6.1 그날 기록(검사표 칸 작은 창 · final-3)

- **지금**: 날 기록 경로가 없다. 화면은 `GET students/{id}/report?from=날&to=날&homeworkId=` 의 `days[0]` 으로 채운다(`source.ts` `dayFromReport`). 문항 번호 · 유형 · 처음 답이 맞았나 · 앞선 판 표지는 나온다.
- **비는 것**:
  - 처음 고른 보기(동그라미 숫자)와 그 뒤에 고른 보기
  - 정답 번호(«정답 ②»)
  - 그 문항의 다시 들은 수
  - 늦게 한 날(«늦 — 12-03 에 함»)
  - 받아쓰기 다시 한 점수
- **있으면 되는 것**(둘 중 하나):
  - (가) A4 의 `days[]` 를 넓힌다.
    - `days[].lateOn: string | null` — 늦게 낸 날(학원 날짜)
    - `days[].items[].firstChoice: 1 ~ 5 | null` · `days[].items[].laterChoices: number[]` — 그 숙제 판에서 고른 차례
    - `days[].items[].answer: 1 ~ 5` — 지금 판의 정답(교사 경로라 내도 된다)
    - `days[].items[].sentencePlays: number` — 그 문항 다시 듣기에서 문장을 다시 튼 수
    - `days[].items[].setId: string` — 문항의 회차(«유형만» 숙제의 하루는 회차 여럿). 지금은 화면이 미리 듣기 목록으로 찾는다
    - `days[].dictation: { form, firstScore, lastScore, wrong } | null`
  - (나) 따로 `GET homeworks/{homeworkId}/students/{studentId}/days/{date}` 를 둔다.
    - 꼴은 `source.ts` 의 `DayRecord` 그대로다(`{ date, mark, lateOn, setId, items: [{ itemId, number, type, done, firstChoice, correct, answer, replays, earlier }], dictation }`).
    - 데모 원천(`localSource.ts`)이 이미 이 꼴로 답한다.
- 화면 갈래 생각: (나)가 작은 창 하나에 맞고, A4 응답을 무겁게 하지 않는다.

### 6.2 선생님 한마디 저장(옆 창 · A4)

- **지금**: 옆 창의 글 칸(400자)은 저장하지 않는다. 창을 닫으면 사라지고, 반 전체 A4 는 늘 빈 칸(줄 넷)이다.
- **있으면 되는 것**:
  - `PUT students/{id}/report-note` — 몸통 `{ from, to, note: string(≤ 400), revision }` → `{ note, revision, updatedAt }`. 같은 학생 · 같은 기간에 한 글.
  - 그리고 `GET students/{id}/report` 응답에 `note: { text, revision, updatedAt } | null`(그 기간의 것).
  - 반 전체 A4 는 학생마다 이 칸을 읽어 쓴다(«한마디 있음 N명 · 빈 칸 M명»이 실제 값이 된다).
- 🔴 새 저장 자리(표 또는 JSON 칸)가 생긴다 — DB 먼저 · 코드 나중.

### 6.3 A4 `homeworks[]` 의 요일 · 하루 문항

- **지금**: `GET students/{id}/report` 의 `homeworks[]` 에는 `{ homeworkId, startDate, endDate, dictationScope, passMark, cancelledAt }` 만 있다.
  - A4 머리 «숙제 21번 · 월 ~ 금 하루 5문항»과 회차 흐름(«실제 기출 → 변형 하»)은 교사의 숙제 목록(`GET homeworks`)과 `homeworkId` 로 맞대어 쓴다(`ReportPaper.tsx`).
  - 목록에 없는 숙제(지운 숙제 · 다른 교사)면 그 줄이 빈다.
- **있으면 되는 것**: `homeworks[]` 에 `weekdays: number[]`(ISO 1 ~ 7) · `itemsPerDay: number`를 더한다.
  - 회차 흐름까지 A4 응답만으로 그리려면 `start`(회차 · 유형) · `kind` · `afterRounds` 도 더한다.
  - 숙제 설정 계약의 칸 그대로면 된다.

### 6.4 그 밖(작다)

- «쓰는 숙제»(회차 표 오른쪽 열)는 숙제마다 쓰는 세트 id 가 응답에 없다. 그래서 화면이 숙제 설정 + 카탈로그로 다시 셈한다(`model.ts`). 서버 셈과 어긋날 수 있다.
- 검사표 합격률의 분모와 «다 맞힌 날»은 «고른 것»의 문구와 서버 셈이 조금 다르다 — 화면은 서버 값을 그대로 보인다.

## 7. 인쇄 검수(규칙 6) — `/dev/print-check` 에 «대기»로

| id | 판정 | 무엇 |
|---|---|---|
| `listening-practice-a4-report` | 실물(확인표 밖 — 흑백 구별) | 학생 A4 한 장 · 한마디 씀/비움 · 컬러 · 흑백 |
| `listening-practice-class-a4` | 내부(`shots.mjs` 쪽 수 = 학생 수 · 넘침 0) | 반 전체 A4 12장 |
| `listening-practice-check-sheet` | 내부(쪽 수 1 · 인쇄 뿌리 스타일) | 검사표 A4 가로 |

준비는 개발 화면 «교사 듣기평가 연습»(`/dev/listening-practice-teacher`)에서 한다. 김도현 · 서예준(숙제 둘 — 접힘)을 쓰고, A4 100% 로 컬러 한 번 · 흑백 한 번 뽑는다.

## 8. 남은 것

- 실물 프린터 출력(위 셋) — 원장님.
- §6 서버 빈 자리 셋 — 연습 서버 갈래(리드가 넘긴다).
- 운영 화면은 공유 DB 에 연습 표가 적용된 뒤에야 산다. 지금은 데모만 실제 세트로 돈다.
- 데모 서버는 3005 번에 켜 둔다(리드가 직접 본다). 원장님께 열어 드리려고 본 저장소의 `.env` 를 읽힌 채로 다시 띄웠다(워크트리에 `.env` 를 만들지 않았다). 그래서 auth 의 MissingSecret «2 Issues» 표시가 없다(재 보니 0). 3000 · 3001 은 건드리지 않았다.

## 9. 검토 반영 (2026-12-11 — `teacher-ui-review.md` · B3 F6 S9)

검토: 가지 `chrismathone/listen-store-rev` `e95e148ce` 의 `docs/planning/tracks/reports/listening-practice-20261210/teacher-ui-review.md`.
커밋: `b10cdbe72`(1) → `cec63f7cf`(서버 7차 합침) → `b366c81e8`(2 — 7차를 받음) → `a70b28b62`(3) → 이 커밋(4 — 시연 장면 · 재기 · 인쇄 검수 · 이 문서).

### 9.1 B · F · S — 무엇을 했나

| 검토 | 한 것 | 지키는 시험 · 잰 것 |
|---|---|---|
| **B1** 인쇄 CSS 전역 | `print.tsx` 가 인쇄 작업이 있는 동안만 몸에 `data-practice-printing` 을 단다(작업이 끝나면 걷음). `reportPaper.module.css` 의 «인쇄 뿌리 말고 다 숨김»은 `:global(body[data-practice-printing]) > :not(.printRoot)` 에만 걸린다. 영어듣기를 연 작업실의 다른 인쇄(WorksheetEditor 등)는 그대로 나온다 | `listeningPracticePrintScope.test.tsx` 셋(작업 없음 → 표지 없음 · 작업 중 → 표지 · 걷힘). `shots.mjs` 실측: 작업 없을 때 인쇄 매체에서 새로 가려지는 몸 자식 **0** |
| **B2 · B3 · F1 · F2** 서버 몫 | 서버 7차를 합치고(§9.2) 화면이 다시 세던 곳을 걷었다 — A4 · 옆 창의 받아쓰기 점 · 막대 판정은 서버 `pass`(날 합격 = 날 점수 ≥ 합격선 · 리드 결정), 평균은 서버 `dictationAverage`, 오늘 칸은 `counted: false`(점선 테 · 셈에서 뺌), 늦은 날은 `lateOn`. 작은 창의 날 합격은 `firstPassed`, 다시 해서 합격은 `lastScore ≥ 합격선`(서버 규칙과 같다) | «서버 값만» 시험 여섯 — 서버 판정을 일부러 점수와 어긋나게 준 원천에서 점 · 막대가 서버를 따른다 · **«받아쓰기 N번 중»의 N = 지면의 점 수**(김도현 · 오태민 · 윤채원 — 리드 요청) · 받아쓰기 한 날 0 이면 «받아쓰기 한 날 없음» |
| **F3 · S5** A4 숙제한 날 잘림 · 숙제 둘 | 숙제한 날은 숙제 × 달마다 한 줄, 24칸을 넘으면 둘로 접는다. 숙제가 둘이면 줄 위에 «숙제 ① 월 ~ 일 하루 3문항 · 합격선 70» 머리. 받아쓰기 점선은 합격선마다(70 · 80) | 큰 반 장면 강다온(매일 31칸 + 월 ~ 토): 줄 ≤ 24칸 · ① ② 머리 · 점선 둘. 실측: 줄 16 · 15 · 23칸, 폭 636px · 넘침 0 · PDF 1쪽 |
| **F4** 검사표 가로 인쇄 잘림 | 인쇄에서는 화면의 가로 넘김을 풀고 칸을 좁힌다(`.landGrid` — 날 22px · 이름 64px · 줄 17px · 글자 10.5px) | 실측(큰 반 31칸 × 30명): 표 1045 × 608px ≤ 가로 본문 1047 × 718 · PDF **1쪽** |
| **F5** 달 첫날 띠 | 이번 달에 지난 숙제 날이 없으면 띠는 지난달의 마지막 숙제 날을 본다(늦게 낼 기한이 달을 넘는다) | `today: "2026-12-01"` → 11월 마지막 날 · «12-07 까지 늦게 낼 수 있음» |
| **F6** 옆 창 초점 | 열면 «닫기»에 초점 · Tab / Shift+Tab 은 창 안에서 돈다 · 바탕에서 Esc 도 닫는다 · 닫으면 누른 이름 단추로 돌아간다 | 시험 하나(넷 다) |
| **S1** A4 학원 이름 | 화면이 지점 이름을 알 길이 없다 — 화면은 그대로 두고 서버 빈 자리로 적는다(§9.4) | — |
| **S2** 옆 창 재생 판 어긋남 | 미리 듣기 판의 문장 글이 리포트 글(`en`)과 다르면 재생하지 않고 «이 문장은 학생이 들은 뒤 고쳐져 지금 음원과 맞지 않습니다.» | 시험 하나 |
| **S3** 회차 탭 재생 경주 | 마지막으로 누른 회차만 받는다(`opening` 참조) — 늦게 온 응답 · 오류는 버린다 | A 를 붙잡아 두고 B 를 누른 뒤 A 를 풀어도 머리 · 음원 주소가 B |
| **S4** 멱등 열쇠 | 보낸 본문(대상 · 설정)이 같으면 같은 `requestId`, 바뀌면 새 열쇠 | 실패 둘 뒤: 같은 내용 → 같은 열쇠 · 요일을 바꾸면 → 새 열쇠 |
| **S6** 데모가 운영과 다름 | 데모의 오늘 칸 · 취소 날(KST) · `firstTry` 를 서버 순수 함수 그대로 — 데모도 `homeworkDayRecord` · `studentReport` · `checkSheet` 를 부른다 | (B2 · F1 시험이 데모 원천으로 돈다) |
| **S7** 회차 줄 수 글 | «일곱 줄» → «여섯 줄(다섯 + «그 앞 N회차»)» — 이 문서 §1 · 인쇄 검수 `listening-practice-a4-report` 의 `changed` · `triage.ts` 의 `how` | — |
| **S8** 검사표 줄 머리 | 학생 이름 칸 · «반 · 한 학생» 칸을 `th scope="row"` 로 | 줄 머리 = 학생 이름 + «반 · 한 학생» |
| **S9** 변이 생존 15 | 아래 §9.3 | 변이 30개 전부 잡힘 |

리드 답(Q1 · Q2)은 그대로 따랐다 — 검사표 처음은 이번 달, A4 는 지난달 · 서버 셈은 원장님 규칙.

### 9.2 서버 7차를 받은 것(리드 `msg_53447c52b294` · feature.md §10.8 교사 일곱)

- 합침 `cec63f7cf`(`git merge chrismathone/listen-feature` — `0e1adcf8f`).
- 충돌 둘: `src/lib/accountRouteAccess.ts` · `listeningPracticeRouteAccess.test.ts` — 7차의 표(`LISTENING_PRACTICE_TEACHER_RULES`)를 받고 미리 듣기 `preview/sets/**` 네 줄(GET · HEAD)을 표에 더했다.
- 🔴 **서버 파일 하나를 만졌다** — `src/lib/english/listening/practice/http.ts` 의 라우트 표에 `file` 줄을 더했다.
  - 학생 `media/[...path]`(세트 음원 · 시험 음원 · 그림), 교사 `preview/[...path]`(네 길), 둘 다 GET · HEAD.
  - 7차의 «라우트 파일을 다 세어 표에 줄이 있어야 한다» 시험이 이 가지의 두 라우트 파일(세트 저장소 갈래가 지은 것)을 찾아 빨갛게 했기 때문이다. 길의 뜻은 바꾸지 않았다. 연습 서버 갈래가 같은 줄을 더하면 그쪽 것을 받는다.
- 화면이 바꾼 것:
  - ① 그날 기록 → 새 길 `GET homeworks/{id}/students/{id}/days/{date}`(`PracticeHomeworkDay`). 화면이 리포트로 그날을 다시 짓던 `dayFromReport` 는 걷었다.
  - ② 한마디 저장 → `PUT students/{id}/report-note`(판 번호). 409 면 리포트를 다시 읽고, 503(표 없음)이면 «저장 안 됨 — 아직 저장할 수 없습니다. 인쇄에는 나갑니다».
  - ③ A4 `homeworks[]` 의 요일 · 하루 문항 · 시작 · 난이도 · 뒤 회차 · `setIds` → 머리 줄은 응답만으로 그린다(숙제 목록과 맞대지 않음).
  - ④ 숙제 목록 · 상세의 `setIds` → «쓰는 숙제»를 화면이 다시 세지 않는다.
  - ⑤ 받아쓰기 합격률 새 셈(분모 = 받아쓰기 한 날) · ⑥ 오늘 날(`counted`) · ⑦ `lateOn`.

### 9.3 변이 — 시험이 지키는가

검토의 생존 15개와 이번에 고친 자리 15개, 모두 30개. 교사 시험 두 파일로 하나씩 돌렸다(`scratchpad/mutate.py` — 저장소 밖):

- 검토에서 생존하던 것: T3 다음 월요일(월요일이면 +7) · T4 요일 둘은 «·» · T5 끝나는 날은 «끝남» 아님(목록 · `homeworkLive`) · T6 KST 오늘 · T7 일부+늦 · T10 다시 듣기 넘어가기를 보냄(«저절로» → `auto`) · T11 오늘 시작 허용 · T13 작은 창 초점 돌려줌 · T16 반 A4 공백만인 한마디 = 빈 칸 · T18 · T19 7일째 경계(작은 창 · 띠가 한 함수 `lateWindow`) · T21 옆 창 문장 셋 · T22 A4 공백 한마디 · T23 다시 해서 합격은 마지막 점수 · T24 받아쓰기 없는 숙제엔 합격률 칸 없음.
- 이번에 고친 자리: F2 점 · 막대 · 작은 창을 점수로 다시 판정 · F3 접지 않음 · S5 숙제 머리 없음 · B2 오늘 칸을 셈에 넣음 · F5 지난달 띠 없음 · F6 가두기 · 돌려주기 · 바탕 Esc · S3 · S4 둘 · S8 · §10.8 «받아쓰기 대상 N문항».
- 결과: **30개 다 잡힘**. 처음 돌렸을 때 둘이 살았다 — T11(오늘 날짜의 오류 글을 하나만 보았다)과 «대상 N문항»(시험 자료의 틀린 수 = 한 수 문항 수). 시험을 조여 잡았다.
- 시험 수: 교사 화면 41 · 인쇄 범위 3.

### 9.4 서버 쪽에 남는 것(연습 서버 갈래 · 리드)

- **S1 학원 · 지점 이름** — A4 머리 «지어낸 영어학원» 자리는 운영에서 늘 «오늘의 영어»다. 리포트 응답에 `academy: string | null`(지점 이름)을 더하면 화면은 그 칸만 읽으면 된다.
- 계약 주석이 낡았다 — `listeningPracticeHttp.contract.ts` 의 `PracticeHomeworkDay.dictation.firstPassed` 주석은 «받아쓰기한 문항이 다 처음에 합격»인데, 코드(`report.ts` — `fact.pass === "first"`)는 **날 합격**(날 점수 ≥ 합격선)이다. 화면은 코드의 뜻으로 읽는다. 이름도 `dayPassed` 쪽이 맞다.
- 그날 기록 응답에 날 판정 `pass`(`first` · `retry` · `fail`)를 그대로 주면 작은 창이 «다시 해서 합격»을 `lastScore ≥ 합격선`으로 다시 세지 않아도 된다.
- 세트 저장소 `b9f542cb7`(그림 주소 `?v={판}`)은 **학생** 미디어 길만 바꿨다. 교사 미리 보기 길 `preview/sets/{id}/images/{열쇠}` 는 그대로라 교사 화면은 고칠 것이 없다(회차 탭 · 대본 보기의 그림이 이 길).

### 9.5 시연 · 재기 · 인쇄 검수

- 시연 주소에 장면을 더했다: `/dev/listening-practice-teacher?scene=big&today=2026-12-31` — «고1 매일반» 30명(지어낸 이름) 매일 숙제 · 그중 여섯 명은 월 ~ 토 숙제 하나 더(합격선 80). `today` 는 오늘로 볼 학원 날짜. 관문은 같다(`devPageVisible()` — 운영에서 닫힘).
- `shots.mjs` 가 B1 · F3 · F4 를 잰다(§9.1 의 값 — 2026-12-11 3005 번).
- 인쇄 검수(대기)에 경우를 더했다 — 새 항목이 아니라 있는 둘에:
  - `listening-practice-a4-report`: 매일 31칸 · 숙제 둘 · 합격선 둘(큰 반 장면 강다온 12월).
  - `listening-practice-check-sheet`: 31칸 × 30명 가로 한 장(큰 반 장면).

### 9.6 그 밖

- `PrintCheckTriage.test.tsx` 의 빨강 셋은 이 일 전부터다 — `exam-report-v2-note-symbols-20261209` 항목에 판정 칸이 없다(main 도 같다). 손대지 않았다.
- 범위 밖(검토가 적어 둔 것): `next.config.ts` 의 `allowedDevOrigins` 에 LAN · 테일스케일 주소, 루트 `layout.tsx` 의 개발 전용 인라인 스크립트(`randomUUID` 채움) — 이 갈래의 일이 아니라 그대로 둔다.
- 데모 서버 3005 번은 켜 둔다.

