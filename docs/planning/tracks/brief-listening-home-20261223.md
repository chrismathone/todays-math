# 듣기 세션 인수인계 — 학생 홈 · 달력 · 검사표 · 받아쓰기 (2026-12-23)

원장님이 «듣기관련해서 세션 하나 열어서 거기로 넘겨 작업분리»라고 하셔서 넘긴다. 듣기 일은 이 세션이 맡는다.
작업 폴더: `/Users/bagsoseon/orca/workspaces/todays-math/en-extract-open` · 가지 `phase/en-extract-open`.
`node_modules` 는 이 폴더 전용 복사본이다(커밋하지 않는다). 이 폴더에 `.env` 는 없다(정본은 `/Users/bagsoseon/orca/todays-math/.env`).

## 원장님이 하신 말씀 (그대로)

1. «유형 여러개 고를 수 있게 하기» — 듣기 과제의 «유형만» 범위
2. 검사표: «날짜 개수에 상관없이 항상 31일로 하고, 열너비 변경없이 달이동 가능하게. 그래야 일관성있음. 이건 에이와 프로젝트의 출석부처럼»
3. «학생에게 캘린더가 있어서 숙제가 출제된 날짜를 확인할 수 있게도 해볼것» · «미래에 숙제가 있다는 사실, 과거에 내가 뭐했다는 사실을 알 수 있게» · «홈화면을 만들것» · «dev서버에서»
4. (학생 `/learn/english-listening` 화면을 보내시며) «시작화면 고도화가 좀 필요하겠네. 뭔가 너무 날것이여»
   — 사진: `/var/folders/7l/lmkb5l895cgc3fybyrr0tbdh0000gn/T/orca-drops-501/orca-drop-Y0wOxB/스크린샷 2026-12-23 오후 2.30.45.png`
5. (받아쓰기 화면을 보내시며) «이거 좌우 없이 그냥 가운데 정렬»
   — 사진: `/var/folders/7l/lmkb5l895cgc3fybyrr0tbdh0000gn/T/orca-drops-501/orca-drop-jzWnHG/스크린샷 2026-12-23 오후 2.31.10.png`

## 지금 상태 — 아래는 전부 미커밋이고 모두 이 일의 것이다

| 일 | 상태 |
|---|---|
| 유형 여럿 | 코드 · 시험 있음, 시험 통과. 화면에서 직접 보지는 않았다 |
| 검사표 31칸 · 달 이동 | 코드 · 시험 있음, 시험 통과. 화면 · 인쇄 모양은 보지 않았다 |
| 받아쓰기 가운데 한 줄 | CSS 고침, 받아쓰기 시험 통과. 화면은 보지 않았다 |
| 시험용 학생의 반(`src/lib/classAccess.ts`) | 코드 · 시험 있음, 시험 통과. 에이와에 안 묶인 `is_test` 학생도 옛 «과제와 결과» 배정에서 제 반을 갖는다. 학생 강의 · 교재도 같은 함수를 쓴다 |
| 학생 달력의 서버 쪽 | 막 써 넣었다. **시험도 타입 검사도 한 번도 안 돌렸다** |
| 학생 홈 화면 | 아직 없다 |

통과한 시험은 `listeningPracticeTeacher` · `UnifiedWorkspace.access` · `listeningPracticeDictation`(195개)과, 앞서 돌린
`listeningPracticeHomework` · `managedStudentStatus` · `englishExtractEarlyAccount`. 그 뒤 달력 서버를 넣었다.
타입 검사는 이 가지에서 아직 한 번도 끝까지 통과하지 않았다(`npx tsc` 로 돌린 것은 메모리 부족으로 죽었는데 종료 코드는 0 이었다. `npm run type-check` 는 힙 12GB).

### 유형 여럿
하나면 전처럼 `start.type` 만, 둘 이상이면 `start.types`(전체 목록, `type` 포함)를 덧붙인다. `types` 를 모르는 옛 판은 이 칸이 든 과제를 못 읽는다 — 배포 뒤에는 그 판이 되돌림의 하한이다.

### 검사표
`CheckSheetTab.tsx` 의 `CheckGrid`(화면 · 인쇄 공용) — 늘 31칸, 폭은 `colgroup` 과 `table-layout: fixed` 가 정한다. 없는 날은 빈 칸, 달은 ‹ · «2026년 12월»(누르면 이번 달) · ›.
인쇄도 바뀌므로 `src/app/dev/print-check/items.ts` 의 `listening-practice-check-sheet` 항목에 바뀐 점을 적어야 한다(아직 안 적음).
본뜬 곳: `/Users/bagsoseon/orca/projects/eywa/src/app/(shell)/attendance/_components/{matrix-table,columns}.tsx`.

### 학생 달력(서버)
- 계약 `PracticeStudentCalendar` · `PracticeCalendarEntry` · `practiceCalendarQuerySchema`(`src/contracts/listeningPracticeHttp.contract.ts`)
- 셈 `src/lib/english/listening/practice/calendar.ts`(새 파일) · 서비스 `studentCalendar`(`service.ts`) · 길 `GET calendar?month=YYYY-MM`(`http.ts`) · 관문 `src/lib/studentRouteAccess.ts`
- 화면 원천 `PracticeSource.calendar(month)` — `httpPracticeSource.ts` 에는 있고 **`src/lib/english/listening/practiceLocalSource.ts` 에는 아직 없어 타입 오류가 난다**. `calendar.ts` 의 함수로 채우면 된다.
- 응답: `days`(그 달의 과제 날과 상태 upcoming/open/partial/missed/late/done · 한 번에 맞힌 수 · 점수 · `canDo`)와 `upcoming`(내일부터 가까운 과제 날 셋). 거둔 과제는 한 것이 있는 날만, 열린 실전은 셈에 넣지 않는다.
- `homeworkRunRecords` 에 학생 한 명만 읽는 선택 칸을 더했다. 관문 시험과 화면 주소 시험의 목록에는 새 길을 넣어 뒀다.

### 학생 홈 화면(내가 그리려던 짜임 — 원장님 확정이 아니다)
- 넓은 화면: 왼쪽에 오늘 과제(이름 · 문항마다 칸인 진행 띠 · 큰 «시작/이어 하기») → 밀린 과제 → 앞으로의 과제, 오른쪽에 달력(달 이동 · 날마다 상태 · 날을 누르면 아래에 그날 한 것). 폰은 오늘 → 밀린 것 → 달력 차례.
- 지금 첫 화면은 `src/components/learn/english-listening/ListeningAssignments.tsx`. 옛 듣기 과제(`/api/english/learn/listening`)도 같은 목록에 섞여 나오므로 새 홈도 둘 다 보여야 한다.
- 원장님은 개발 서버에서 먼저 보시겠다고 하셨다. 새 `/dev` 화면은 같은 커밋에 `src/lib/devLauncher/registry.ts` 에 이름을 넣는다. 지금 이 맥에 도는 개발 서버는 없다.

## 시연 계정

- kimdom.xx(교사)와 student1234(시연 학생)는 반 «듣기 시연반»으로 이어져 있다. 이 과제의 시작일을 원장님 요청에 따라 운영 DB 에서 12-28 → 12-23 으로 바꿨고, student1234 에 오늘 몫 10문항이 보인다(원장님 화면으로 확인됨). 원장님께도 알렸다.
- kimdom.xx 는 오늘영어만 열려 있어야 한다(«문제추출이 열려있더라도 오늘수학은 닫혀있어야함»). 그 코드는 이 가지의 마지막 커밋에 따로 있고, 배포는 넘긴 세션(main 폴더)이 맡는다.

## 원장님의 지속 지침 가운데 이 일에 걸리는 것

- 보고 · 진행 한 줄까지 모두 한국어. 고르게 하지 말고 추천안으로 정해 진행하고 결과를 보인다.
- 푸시(배포)는 밀라는 말씀이 있을 때 모아서 한 번.
- 화면 말은 «숙제»가 아니라 «과제». 학생 화면은 1920×1080 을 꽉 채우고 1366 과 폰도 같이 본다.
- 승인 창이 뜨지 않게: 짧은 단일 명령, `rm -rf $변수` 금지. 타입 검사는 맥 전체에서 하나씩, 시험은 `--maxWorkers=2`.

## 이어받은 세션이 한 것 (2026-12-23 오후)

- **학생 달력 서버**: 메모리 원천(`practiceLocalSource.ts`)에 `calendar` 를 채웠다(부르는 쪽이 지어 주거나, 없으면 오늘 과제의 오늘 칸만). 시험 — 셈 `listeningPracticeCalendar.test.ts`(8) · 서비스(제 기록만 · 거둔 과제는 한 날만 · 걸리지 않은 학생은 빈 달력) · 길(달 형식 400 · 교사 404).
- **학생 홈**: `src/components/learn/english-listening/home/`(`ListeningHome` · `calendarView`) — 읽기 함수 넷만 받는다. 미리보기는 개발 서버 전용 `/dev/listening-home`(목록 이름 «영어듣기 · 학생 홈과 과제 달력» · 장면 셋 `?scene=busy|quiet|clear`). 🔴 **운영 `/learn/english-listening` 은 아직 옛 화면이다** — 원장님이 미리보기를 보신 뒤 바꾼다. 시험 `listeningHome.test.tsx`(8).
- **화면 확인**(개발 서버 · 1920): 검사표는 11월 · 12월 모두 31칸이고 칸 폭이 같다(11월 31일은 빈 칸) · 유형 여럿 고르기(«목적 외 2개 유형만») · 받아쓰기는 가운데 한 줄. 인쇄 항목 `listening-practice-check-sheet` 에 바뀐 점을 적었다(실물 검수 대기).
- **타입 검사**: 전체(`npm run type-check`)는 이 맥에서 힙 12GB 로도 메모리 부족으로 죽는다. 바뀐 파일만 넣은 설정으로 돌려 오류 0.
- **관련 시험** 181파일: 실패는 `PrintCheckTriage` 3건뿐 — HEAD 에 이미 있던 `listening-practice-exam-homework` 항목이 `triage.ts` 판정 표에 없어서다(이번 일과 무관).
- **시연 학생**(원장님 지시 · 운영 DB): `student1234` → `student1`(이름 «시연 학생 1»), `student2` ~ `student10` 새로(«시연 학생 n» · 시험용 · 비밀번호는 student1234 와 같은 것) — 모두 kimdom.xx 의 «듣기 시연반»에 들고 지금 걸린 듣기 과제(12-23 ~ 01-22)에도 걸었다.

## 이어서 한 것 (2026-12-23 오후 둘째)

- **실제 학생 화면에 새 첫 화면** — `/learn/english-listening` 이 `ListeningHomeLive`(오늘 과제 · 밀린 과제 · 배정 듣기 · 과제 달력). 옛 `ListeningAssignments` 는 화면에서 빠졌고 파일 · 시험은 남아 있다.
- **원장님 지적 반영** — 날짜는 윗줄(`LearnTopBar` — 모든 학생 화면) · «오늘 영어 · 영어듣기» 줄 · «앞으로의 과제» 목록 · 달력 아래의 오늘 되풀이를 걷음 · 달력 칸에 «변형 중 7/10» 같은 한 줄 · 창 높이에 맞춘 칸으로 스크롤 없음(1920×870 ~ 1080 · 1366×768 실측) · 영어듣기 묶음 전체 영어 색(`layout.tsx` 의 `data-product`).
- **나가기 버그** — 판 나가기 · 회차 끝 · 실전 끝 · 실전 안내 뒤로 · 틀린 문항 연습 끝 · 없는 몫 · 몫 없는 주소가 모두 첫 화면으로(`onHome` · 연습 `page.tsx` 의 redirect). 실제 개발 서버에서 길 전수(4xx · 화면 오류 0).
- **학생 신호 기록을 화면에 꽂음** — 12-11 에 지어 둔 기록기가 화면에 안 붙어 있어 표가 0행이었다. 문항 판 · 받아쓰기 · 실전 · 재생기에 꽂았다(`signals.md` §5 표 · 작업자 보고의 «못 적는 것»: 잠긴 «다음» 누름 · 배속 · 다시 받아쓰기 등 계약에 없는 사건). 운영 원천만 보내고 시연 · 교사 «학생 화면»은 안 보낸다. student1 로 실제로 쳐서 공유 DB 에 키 · 틀린 글자 · 지움 · 재생 · 나가기가 쌓이는 것을 봤다.
- **«내 학습»** — 학생 메뉴 «내 학습»(`/learn/english-listening/me`) · 회차별 기록(문항 칸: 한 번에 맞힘 · 다시 해서 끝냄 · 아직) · 모아 보기(끝낸 문항 · 한 번에 맞힘 % · 받아쓰기 평균 · 공부한 시간 · 이번 달 과제 · 유형별). 서버 변경 없이 `GET records` · `GET calendar`. 미리보기 `/dev/listening-home?scene=me`.
- 🔴 신호 기록 화면은 운영에 나가면 «꽂은 판부터» 쌓인다 — 그 전의 판은 기록이 없다. 교사 쪽 신호 읽기 화면(취약 낱말 · 반응 시간)은 아직 없다(D-07).

### «내 학습» 영역별 분석으로 다시 (2026-12-23 오후 셋째)
원장님 «너무 별로 · 내 영역별로 잘했네 못했네를 메타데이터별로» — `GET practice/analysis`(학생 관문 허용 목록 · 시험 포함)가 끝낸 문항을
`english_item`(store `practice_set`) 메타데이터에 붙여 아홉 축(듣기 능력 · 문제 유형 · 말의 형식 · 빠르기 · 답을 찾는 길 · 까다로운 점 · 난이도 · 소재 · 말의 쓰임)으로 센다
(`src/lib/english/listening/practice/analysis.ts` — 순수). 잘하는 영역 · 더 연습할 영역은 3문항 이상인 줄에서 내 평균과 견줘 셋씩(난이도 · 소재 · 말의 쓰임은 보이기만).
회차 기록은 문항 칸을 걷고 «최근 회차» 다섯 줄 + «모두 보기»(원장님 «회차가 쌓이면 전부 이렇게 표현할 수 없다»). 학생에게 신호(반응 시간)는 안 싣는다.
🔴 공유 DB 에 끝낸 문항이 있는 학생이 아직 없다 — 실제 자료로는 빈 화면만 봤고, 채운 모습은 `/dev/listening-home?scene=me`(같은 셈 함수)로 봤다.
