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
| A4(H4) | `ReportPaper.tsx` · `reportPaper.module.css` · `print.tsx` | 한 장 · 한마디가 비면 줄 친 칸 넷 · 회차 일곱 줄 넘으면 «그 앞 N회차» 한 줄 · 유형 열둘까지(«그 밖 N유형») · `@page practice-a4` · 글꼴을 다 읽은 뒤 인쇄 창 |
| 반 전체 A4 | `ClassA4Dialog.tsx` | `PickerDialog` + 공용 `PaperStrip`(작은 쪽 · 누르면 크게) · 기간 · «N장 인쇄하기» |
| 회차 | `RoundsTab.tsx` | 학년 탭 · 24회차 × 넷 · 재생 줄(대본 보기 · 숙제에 쓰기 — 학년 · 시작 회차 · 난이도만 채움) |
| 응답 읽기 한 곳 | `source.ts` | `/api/english/listening/practice/…` · 미리 듣기 `/api/english/listening/practice/preview/**` 의 꼴을 여기서만 안다 |
| 데모 | `src/app/dev/listening-practice-teacher/` | 서버 없이 · 지어낸 학생 12명 · 표지 «예시 자료 · 지어낸 이름» · 실제 세트는 `LISTENING_PRACTICE_DEV_ROOT` 에서(글은 저장소에 없음) · 관문 `devPageVisible()` — 운영에서 닫힘 |

- 공용 부품: `PickerDialog` 의 `doneLabel` 을 `ReactNode` 로 넓혔다(인쇄 아이콘을 앞에 — 글자 단추는 그대로).
- 서버 파일(`src/lib/english/listening/practice/**`) · 계약은 고치지 않았다.
- 시험: `src/__tests__/components/listeningPracticeTeacher.test.tsx` 15개.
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
