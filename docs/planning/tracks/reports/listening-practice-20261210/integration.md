# 듣기평가 연습(D-166) 통합 1단계 — `chrismathone/listen-int`

- 날짜: 2026-12-11. 갈래: 통합. 바탕: main `10bae75c8`.
- 가지들을 차례대로 한 가지에 합쳤다. 🔴 main 에는 합치지 않았다. 푸시도 하지 않았다.
- `listen-core` · `listen-core-rev` · `listen-core-rev2` 는 합치지 않았다(2단계 몫).
  - 확인: 합친 열다섯 가지 가운데 `listen-core` 의 자기 커밋(main 밖 26개)을 품은 가지는 없다.
  - 끝 머리에서 `git merge-base --is-ancestor chrismathone/listen-core HEAD` 는 거짓이다.
- 공유 DB 에 붙지 않았다. 시험은 PGlite 로 돌렸다. 유료 호출은 0, 데이터 폴더 쓰기도 0 이다.

## 1. 합친 가지 · 커밋 · 충돌

| # | 가지(머리) | 합친 커밋 | 충돌과 푼 법 |
|---|---|---|---|
| 1 | `listen-feature`(`93d1a5af9`) — 연습 서버 | `827b30c5e` | 없음 |
| 2 | `listen-ui-t`(`59a2e6858`) — 교사 화면, 서버를 품음 | `d5da22282` | 없음 |
| 3 | `listen-store`(`c52c85a6c`) — 세트 저장소 | `1b66175ff` | 둘. 아래 3-a · 3-b |
| 4 | `listen-ui-s`(`c81b2579e`) — 학생 화면 | `44dd8d037` | 여섯. 아래 4-a ~ 4-f |
| 5 | `listen-signals`(`b8e498e27`) — 신호 | `a28b186e7` | 둘, 그리고 합친 뒤 고친 것 셋. 아래 5-a ~ 5-e |
| 6 | `listen-var-fix`(`31284e4fd`) — 변형본 도구 | `45c0038fb` | 충돌 없음. 합칠 때 넣을 줄 둘. 아래 6-a · 6-b |
| 7 | `listen-feature-rev2` | `b2be3e12a` | 없음(문서만) |
| 7 | `listen-store-rev` | `73e391adc` | 없음(문서만) |
| 7 | `listen-ui-rev` | `d3357d2bc` | 하나. 아래 7-a |
| 7 | `listen-feature-rev` | `720215b97` | 없음. 바뀐 파일도 0 |
| 7 | `listen-var-rev` | `c270e94d6` | 없음(문서만) |
| 7 | `listen-prod-1` ~ `listen-prod-4` | `b9b0c245f` · `2d779892f` · `78b573f3d` · `c23ecbf4a` | 없음(문서만) |

### 7번 가지들은 코드를 더하지 않는다

- 검토 · 생산 가지 아홉은 작성자 가지를 합쳐 읽었다. 그래서 같은 코드 커밋을 품고 있다.
- 아홉을 합치기 전 머리(`45c0038fb`)와 끝 머리(`c23ecbf4a`)를 견줬다. 바뀐 파일 18개가 모두 이 폴더 안의 보고서 · 검토 기록 · 그림이다.
- 그러니 코드는 1 ~ 6 의 작성자 가지 것 그대로다.

### 충돌마다 한 줄

- **3-a** `src/contracts/listeningPracticeHttp.contract.ts`(숙제 만들기 `requestId`)
  - 연습 서버의 다섯 줄 주석(같은 열쇠에 다른 내용이면 409 `IDEMPOTENCY_CONFLICT`)과 세트 저장소의 `practiceUuidSchema` 세 줄(`requestId` · `classIds` · `studentIds`)을 같이 두었다.
  - 근거: `store-review.md` 5S2 · `store.md` §17.2.
  - 이 파일에 `z.uuid()` 가 남은 자리는 `practiceUuidSchema` 정의 하나뿐이다.
- **3-b** `src/lib/english/listening/practice/http.ts`(들여오기)
  - `practiceReportNoteSchema` 와 `practiceUuidSchema` 를 둘 다 둔다. `feature.md` §10.7 대로다.
- **4-a** `src/lib/accountRouteAccess.ts`(교사 관문의 미리 듣기 여덟 줄)
  - 두 쪽 규칙이 같다(`preview/…` 넷 × GET · HEAD). 교사 화면 쪽 꼴을 두었다.
- **4-b** `http.ts`(학생 `media/…` 여섯 줄 · 교사 `preview/…` 여덟 줄)
  - 두 쪽이 같은 줄을 펴는 꼴만 다르다. 교사 화면 쪽 꼴을 두었다. 두 벌로 넣지 않았다.
- **4-c** `src/__tests__/unit/listeningPracticeRouteAccess.test.ts`
  - 교사 화면 쪽에만 있던 단정을 두었다. 그 단정은 «메뉴 관문이 닫아야 할 경로 여덟(미리 듣기 쓰기 · 적지 않은 꼴 포함)»이다.
  - 학생 쪽은 그 자리가 비어 있었다.
- **4-d** `src/__tests__/unit/listeningPracticeWireFix.test.ts`(초안 SQL 의 RLS)
  - 본문은 교사 화면 쪽을 두었다. 시험의 새 PGlite 에 읽은 초안을 다 깐다(`feature.md` §0 68 · 6차 F16).
  - 학생 쪽의 더 엄한 단정 둘을 더했다(`english_listening_practice_image` 가 든다 · 표가 8 이상이다).
  - 이제 쓰지 않는 `practiceSetPglite` 들여오기는 지웠다.
- **4-e** `src/app/dev/listening-practice/media/[...path]/route.dev.ts`(둘 다 새로 만든 파일)
  - 학생 쪽 두 덩이를 받았다. 지어낸 세트의 소리는 늘 낸다(`?fake=1`). 지어낸 그림 열쇠는 뿌리가 있어도 낸다.
  - 교사 쪽 덩이는 옛 꼴이라 학생 쪽이 그 기능을 다 품는다. 충돌 밖의 교사 쪽 줄은 그대로 남는다.
- **4-f** `src/lib/english/listening/practiceDevLibrary.server.ts`(둘 다 새로 만든 파일)
  - 학생 쪽 덩이 다섯을 받았다. 한 담화 두 문항(`sameTalk`), 지어낸 문항 둘, `fakePracticeDevLibrary`, `isFakePracticeImageKey` 다.
  - 교사 쪽 덩이는 옛 꼴이었다. 교사 시험(`listeningPracticeTeacher` 등)도 초록이다.
- **5-a** `accountRouteAccess.ts`
  - 교사 미리 듣기 여덟 줄과 신호 교사 읽기 세 줄(`students/{id}/signals` · `students/{id}/sets/{id}/signals` · `classes/{id}/signals`)을 같이 둔다.
- **5-b** `http.ts`
  - 학생 표: 매체 여섯 줄 + 신호 받기 `POST exams/{id}/signals`. 교사 표: 미리 듣기 여덟 줄 + 신호 읽기 세 줄. 둘 다 같이 둔다.
- **5-c**(합친 뒤 타입) `src/lib/english/listening/practice/signals/runtime.server.ts`
  - 신호 가지는 `unavailablePracticeCatalog` 를 썼다. 세트 저장소가 그 이름을 걷어 타입 검사가 빨갰다.
  - `signals.md` §7 ② 의 «세트 목록 배선» 대로, 연습 런타임의 `practiceCatalog`(세트 저장소 · DB 의 판)를 그대로 쓰게 했다. 머리 주석도 고쳤다.
- **5-d**(합친 뒤 타입) 신호 시험 넷(`Read` · `Rejudge` · `Service` · `Storage`)의 교사 대역
  - 연습 서버가 `PracticeTeacherAccess` 에 `branchName`(A4 머리)을 더했다. 그래서 대역에 `branchName: async () => null` 한 줄씩을 더했다.
  - 뜻은 바뀌지 않는다. 신호는 지점 이름을 읽지 않는다.
- **5-e**(합친 뒤 시험) `listeningPracticeWireFix.test.ts` 의 RLS 시험
  - 신호 초안 `listening-practice-signal-table.sql` 이 들어오자, 이름 차례로 깔면 그 초안이 판 · 실전 표 초안(`…-tables.sql`)보다 먼저 깔렸다.
  - 결과는 `relation "english_listening_practice_run" does not exist` 였다.
  - 고친 것: 초안이 다른 초안의 표를 `REFERENCES` 로 가리키면 그 뒤에 깔게 했다. 이것이 참조 차례다. 같은 차례 안은 이름 차례다.
  - 손 목록은 두지 않았다. 서로 가리키는 초안이 생기면 시험이 멈춘다.
- **6-a** 2MB 상수(`variants-tool-fix-review.md` §8.5 · 작성자 `variants-tool-fix.md` §12.4 의 세 파일 일곱 줄)
  - `mediaMap.ts` 에 `PRACTICE_IMAGE_MAX_BYTES` 를 둔다.
  - `setImport.ts` 는 그것을 기존 `./mediaMap` 들여오기에 더하고 다시 내보낸다.
  - 변형 도구 `scripts/listening-practice/variants/lib/images.ts` 는 `mediaMap.ts` 에서 가져오고 다시 내보낸다. 옛 주석 «세트 저장소 가지에 있어 import 하지 못한다»는 지웠다.
  - tsx 로 `images.ts` 를 불러 `2097152` 가 나오는 것을 봤다. `server-only` 로 죽지 않는다.
- **6-b** 변형 id 규칙 한 벌(`feature.md` §10.7 의 `listen-var-fix` 줄)
  - `variants/lib/build.ts` 의 `nameUuid` · `setIdFor` · `audioAssetIdFor` · 문항 id 를 `./variantIds.mjs` 의 `nameUuid` · `variantSetId` · `variantAudioPlaceholderId` · `variantItemId` 로 바꿨다.
  - `setKey` · `nameUuid` 는 그대로 내보낸다(시험이 쓴다).
  - 옛 셈과 새 셈을 학년 셋 × 난이도 셋 × (세트 · 음원 · 문항)으로 견줬다. 다른 id 는 **0** 이다.
- **7-a** `teacher-ui-review.md`(add/add — `listen-store-rev` 291줄 · `listen-ui-rev` 705줄)
  - `listen-ui-rev` 쪽 앞 291줄이 `listen-store-rev` 쪽과 글자까지 같다. 그래서 2 ~ 4차가 붙은 `listen-ui-rev` 쪽을 받았다.

### 하지 않은 것 · 할 필요가 없던 것

- 신호 지문(`listeningPracticeSignalsRulesVersion.test.ts`)은 합친 뒤에도 초록이다. 다시 박지 않았다.
  - 신호 가지가 박은 `dictation.ts` · `exam.ts` · `heads.ts` 의 바이트가 합친 판과 같다.
- `studentRouteAccess.test.ts` 의 학생 관문 줄 수 잠금(`feature.md` §10.7 «77 → 80»)은 손댈 것이 없었다. 교사 · 학생 화면 가지가 이미 맞춰 두었다(시험 초록).
- `listeningPracticeScreenRoutes` 의 `it.fails` 는 학생 화면 가지가 이미 `it` 으로 켜 두었다.
- 고친 것은 모두 그 가지의 합침 커밋 안에 있다. 따로 낸 커밋은 이 보고서 하나다.
  - 6번 합침 커밋은 처음 만들 때 고친 파일이 빠져 있었다. 커밋 훅이 스테이지를 되돌린 탓이다.
  - 그래서 같은 합침 커밋을 고쳐 다시 만들었다(`7e7e5854c` → `45c0038fb` · 푸시 전).

## 2. 시험 · 타입 · 린트

- **관련 시험 59파일 · 1,009개 통과**(`npx vitest run … --maxWorkers=2`). 묶음은 아래 셋이다.
  - 이 통합에서 바뀐 시험 파일 전부(`listeningOriginal*` 빼고): 연습 단위 시험, 연습 화면 시험(교사 · 학생 · 인쇄 범위 · 개발 바로가기), `listeningAssignmentsPracticeEntry`, `listeningDictationLetter`, `listeningSegmentPlayer`, `devRandomUuidPolyfill`, `PrintCheck`.
  - 전수 가드: `kstDate` · `accountRouteAccess` · `studentRouteAccess` · `englishListeningRouteAccess` · `routeAccess` · `errorLogRouteCoverage` · `englishFence` · `withErrorLog` · `exportPerMenu` · `proxyStudentGate`.
  - 전체 시험은 돌리지 않았다(메모리 예산).
- 합칠 때마다 돌린 수:
  - 3번 뒤 연습 · 관문 28파일 423개, 교사 화면 시험 2파일 79개.
  - 4번 뒤 45파일 658개.
  - 5번 뒤 58파일 859개. 처음에 RLS 하나가 빨갰다(5-e) → 고친 뒤 그 파일 21/21.
  - 6번 뒤 변형 · 싣기 · 매체 5파일 213개, 변형 · 실전 걸음 3파일 190개.
- `npm run type-check` — 종료 0.
- `npm run lint:affordance` — 종료 0.
- `npm run lint` — 종료 1. 오류 275 · 경고 116.
  - **오류 275 는 모두 이 통합이 건드리지 않은 파일 21개**에 있다. `docs/planning/tracks/reports/concept-student-clear-20261006/**` 의 일회용 `.ts` 들이고, main 에 이미 있던 것이다.
  - 이 통합이 바꾼 코드 파일 188개만 ESLint 로 따로 돌리면 오류 0 · 경고 1 이다. 경고는 `lint-staged.config.mjs` 의 `import/no-anonymous-default-export` 다.

## 3. 운영 영향 — 연습 전용 스위치 `ENGLISH_LISTENING_PRACTICE` 기준

통합 1단계 뒤 리드 지시로 연습 전용 스위치를 두었다(커밋은 §5). 표 적용이 원장님 승인 대기라, **이 판을 main 에 올려 배포해도
스위치를 켜기 전에는 연습이 아무 데도 보이지 않게** 하려는 것이다.

### 3.1 스위치

- 서버 환경 변수 `ENGLISH_LISTENING_PRACTICE`. **값이 없으면 꺼짐**, 글자 그대로 `on` 이면 켜짐이다.
  - 그 밖의 값은 모두 꺼짐이다(`ON` · `On` · 앞뒤 공백 · `true` · `1` · `yes` · `off` · 오타 — 시험이 잰다).
- 읽는 곳은 한 함수다: `src/lib/listeningPilot.ts` 의 `listeningPracticeEnabled()`. 이름 상수는 `LISTENING_PRACTICE_ENV`.
- 서비스 전체 스위치 `ENGLISH_LISTENING_ENABLED=false`(`listeningServiceEnabled`)는 지금처럼 따로 위에서 다 막는다.
  - 두 스위치는 겹치지 않는다. 연습이 열리려면 서비스가 켜져 있고(기본) 연습이 `on` 이어야 한다.
- 개발 화면 `/dev/listening-practice` · `/dev/listening-practice-teacher` 는 스위치를 읽지 않는다. 운영 API 를 쓰지 않으므로 그대로 돈다.

### 3.2 꺼져 있을 때(기본) — 표가 없어도 보이는 것이 없다

**교사**(«영어 듣기» 메뉴 `/#english-listening`)

- 탭 줄은 «듣기 자료 · 만들기 · 과제와 결과» 셋뿐이다. «듣기평가 연습» 탭이 없다.
- 탭이 없으니 그 부품(`PracticeTeacher`)도 그리지 않는다. 연습 API 를 한 번도 부르지 않는다.
- 이어 주는 길: `WorkspacePage`(서버)가 `listeningPracticeEnabled()` 를 읽어 `UnifiedWorkspace` 에 넘기고, 그것이 `ListeningStudio` 의 `practice` 로 간다. 부품의 기본값은 꺼짐이다.

**학생**

- `/learn/english-listening`(과제 목록)에 «듣기평가 연습» 입구 카드가 없다. 페이지(서버)가 스위치를 읽어 `ListeningAssignments` 의 `practice` 로 넘긴다.
- `/learn/english-listening/practice` 주소로 바로 와도 404(`notFound()`)다.
- 학생의 첫 화면 `/learn`(수학 탐험)은 바뀌지 않았다.

**API** — 연습 라우트 넷 전부

- 넷은 교사 연습(숙제 · 검사표 · A4 · 한마디 · 그날 기록 · 신호 읽기), 교사 미리 듣기, 학생 연습(판 · 실전 · 숙제 · 신호 받기), 학생 음원 · 그림이다.
- 처리기의 첫 줄에서 404 로 끝난다. 본문은 기존 «없음» 꼴 `{ error: { code: "NOT_FOUND", message: "듣기평가 연습을 찾을 수 없습니다." } }` 이다.
  - 로그인(`auth` · `requireStudent`) 전이다.
  - 연습 모듈(`http` · `runtime.server` · `mediaHttp` · `media.server`)을 불러오기 전이다. 그러니 DB 에 닿지 않는다.
- **`error_log` 에 남지 않는다.**
  - 라우트 틀 `withErrorLog` 에 `unlogged` 선택을 더했다. 라우트가 `{ unlogged: isPracticeOffResponse }` 로 «스위치가 꺼져 낸 그 응답 객체»만 가린다.
  - 같은 라우트의 다른 거절(401 · 403 · 409 · 503 …)은 여느 때처럼 남는다.
- 라우트 목록은 시험이 손 목록 없이 센다(`listeningPracticeSwitch.test.ts`). `src/app/api/**/route.ts` 가운데 연습 모듈을 부르는 파일이 전부다.
  - 새 연습 라우트가 스위치나 `unlogged` 를 빠뜨리면 그 시험이 운다.
  - 변이 둘(스위치 줄 뺌 · `unlogged` 뺌)이 둘 다 잡혔다.

### 3.3 켜져 있을 때 — 표가 없으면(차례를 어기면)

- 교사 탭 · 학생 카드가 보인다. 연습 API 는 표가 없어 503 `UNAVAILABLE` 이다.
  - 교사 화면: «듣기평가 연습을 아직 쓸 수 없습니다. 잠시 뒤 다시 시도해 주세요.»
  - 학생 화면: «듣기평가 연습을 아직 쓸 수 없습니다.»
- 503 한 번마다 `error_log` 에 `api-error` 한 줄이 남는다.
- 그래서 **스위치는 표 셋 · 세트 싣기 뒤에 켠다**(3.5).
- 음원 · 그림은 표가 있어도 비공개 Storage 설정이 없으면 503 이다(`media.ts`).

### 3.4 다른 스위치와의 관계

| 스위치 | 무엇을 하나 |
|---|---|
| `ENGLISH_LISTENING_ENABLED=false` | 영어 듣기 **전체**를 끈다(기존 자료 · 과제 포함). 연습도 같이 닫힌다 |
| 계정 · 지점 메뉴 `english-listening` | 영어 듣기 메뉴를 사람 · 지점마다 켜고 끈다. 메뉴가 없으면 연습 탭 · 카드도 닿지 않는다 |
| **`ENGLISH_LISTENING_PRACTICE=on`**(새것) | 연습만 연다. 기본 꺼짐 |
| `ENGLISH_LISTENING_NATIONAL_IMPORT=on` | 세트 목록에 **원본** 세트를 넣을지 정한다. 꺼져 있으면 변형만 든다 |

### 3.5 표 초안과 켜는 차례 — 표 셋 → 세트 싣기 → 스위치 on

초안은 셋, 표는 열이다. **2026-12-11 공유 DB 에 적용됨**(원장님 승인 «연습도 넣어보자 … 넣자 전국거») — `prisma/migrations/20261211120000…` · `…120100…` · `…120200…`(본문은 초안 그대로) · `schema.prisma` 거울 모델(내부 FK 는 `onDelete: Restrict, onUpdate: NoAction` — SQL 과 같게). 세트 79(변형 72 · 원본 7)를 실었다. 원본 17회차는 `set.pending.json`(사람 확인 대기)이라 아직 안 실린다.

| 차례 | 초안 | 표 | 수 |
|---|---|---|---|
| ① | `prisma/drafts/listening-practice-set-tables.sql` | `english_listening_practice_set` · `english_listening_practice_set_version` · `english_listening_practice_image` | 3 |
| ② | `prisma/drafts/listening-practice-tables.sql` | `english_listening_practice_homework` · `english_listening_practice_homework_target` · `english_listening_practice_run` · `english_listening_practice_exam` · `english_listening_practice_report_note` | 5 |
| ③ | `prisma/drafts/listening-practice-signal-table.sql` | `english_listening_practice_signal` · `english_listening_practice_signal_result`(+ 판 · 실전 표의 (학생, 시작 시각) 색인 둘) | 2 |

- 차례의 근거는 각 초안의 머리말이다.
  - ① 의 머리말: «이 파일을 먼저, 그다음 `listening-practice-tables.sql`». ①과 ② 사이에 FK 는 없다.
  - ③ 의 머리말: «연습 표 초안을 먼저 적용한 뒤». ③은 `english_listening_practice_run` · `_exam` 을 가리킨다.
- 셋 모두 RLS 를 켜고 PUBLIC 권한을 걷는다. 시험(5-e)이 지킨다.
- 스위치가 꺼진 채로는 **코드를 먼저 main 에 올려 배포해도 된다**(3.2 — 보이는 것 · 기록되는 것이 없다).
- **켜는 차례**:
  1. **표 셋** — ① → ② → ③ 차례로 적용한다. 그때 `schema.prisma` 의 `@@map` 모델과 `prisma/migrations/` 폴더를 같이 만든다(초안 머리말의 관례).
  2. **세트 싣기** — `scripts/listening-practice/load-practice-sets.mts --apply`.
     - 지금 통과하는 폴더는 14다(원본 8 · 변형 6 — `store.md` §17.4 계획 실측).
     - 원본은 `ENGLISH_LISTENING_NATIONAL_IMPORT=on` 일 때만 목록에 든다.
     - 음원 · 그림을 내려면 비공개 Storage 설정이 있어야 한다.
  3. **스위치 on** — 아래 세 걸음을 체크리스트로 한다(통합 검토 S4).
     - [ ] ① 변수 추가 — 운영(Production) 환경 변수에 `ENGLISH_LISTENING_PRACTICE=on`(글자 그대로 · 소문자 · 공백 없이).
     - [ ] ② 다시 배포 — Vercel 은 환경 변수를 바꾼 뒤 **다시 배포해야** 반영된다. 변수만 넣고 끝내면 그대로 꺼져 있다.
     - [ ] ③ 확인 — 학생 계정(영어 듣기 메뉴가 켜진)으로 `/learn/english-listening` 에 «듣기평가 연습» 카드가 서는지 본다.
       교사 «영어 듣기»에 «듣기평가 연습» 탭이 서는지도 본다.
- **끌 때(되돌리기)도 같은 세 걸음**이다.
  - [ ] ① 변수 지우기(또는 `on` 이 아닌 값).
  - [ ] ② 다시 배포.
  - [ ] ③ `/learn/english-listening` 에서 카드가 **사라졌는지** 본다. 교사 탭도 없어야 한다.
  - 끄면 탭 · 카드 · API 가 다시 닫힌다. 표 · 기록은 그대로 남는다.
- 적용 · 싣기 · 켜기는 원장님 승인 뒤 리드가 한다. 이 갈래는 하지 않았다.

## 4. 남은 것

1. **main 병합 · 배포**는 리드 몫이다. 스위치가 꺼진 채(기본)라면 표보다 먼저 올려도 된다. 켜는 차례는 3.5(표 셋 → 세트 싣기 → `ENGLISH_LISTENING_PRACTICE=on`)다.
   - `listen-ui-s` 에 개발 화면 «단계 바로 가기»가 지어지는 중이다. 그 가지는 나중에 한 번 더 합친다.
2. **2단계** — `listen-core` · `listen-core-rev` · `listen-core-rev2`(원본 세트)는 검토가 끝나면 이 가지에 이어 합친다.
   - `listeningOriginal*` 시험은 그때 묶음에 넣는다.
   - 신호 지문 시험은 연습 갈래의 `dictation.ts` · `exam.ts` 가 바뀌면 운다. `signals.md` §7 ⑤ 를 따른다.
3. **실물 인쇄 검수 대기** — 교사 화면 가지가 `/dev/print-check` 에 더한 셋(`listening-practice-a4-report` · `listening-practice-class-a4` · `listening-practice-check-sheet`)이 그대로 «대기»다.
4. **실기기 대기** — 학생 화면 검토의 S3 · S4 · S5 · S8 · F2-1 · F2-2 · S2-2(`student-ui-review.md` §3-4) 그대로다.
5. **린트 오류 275** — main 에 이미 있던 `concept-student-clear-20261006` 의 일회용 스크립트들이다. 이 통합과 무관하다. 고치지 않았다.
6. **변형 도구 검토의 남은 지적** — `variants-tool-fix-review.md` 의 2F1 ~ 2F4 · 2S 가운데 «작성자»로 남긴 것은 이 통합에서 손대지 않았다.

## 5. 연습 전용 스위치(통합 뒤 · 리드 지시 2026-12-11)

- 바꾼 곳:
  - `src/lib/listeningPilot.ts` — `LISTENING_PRACTICE_ENV` · `listeningPracticeEnabled()` · `practiceOffResponse()` · `isPracticeOffResponse()`.
  - `src/lib/errorLog/withErrorLog.ts` — 선택 `unlogged`. 응답 하나만 가린다(3.2).
  - 연습 라우트 넷 — 첫 줄 스위치 · `{ unlogged: isPracticeOffResponse }`.
  - `WorkspacePage` → `UnifiedWorkspace` → `ListeningStudio`(`practice`).
  - `/learn/english-listening` → `ListeningAssignments`(`practice`).
  - `/learn/english-listening/practice` — 꺼짐이면 `notFound()`.
- 시험(RED 먼저 — 새 시험 34개가 빨강, 화면 7개가 빨강):
  - `listeningPracticeSwitch.test.ts` — 값 열두 가지 · 라우트 전수. 꺼짐 · 이상한 값마다 내보낸 방법 전부 404 · 로그인 · 연습 모듈 · `error_log` 0. 켜짐은 로그인 관문에 닿는다(401 · 기록 1).
  - `listeningPracticeSwitchScreens.test.tsx` — 교사 탭 · 학생 카드 · 두 학생 페이지가 서버 스위치를 따른다.
  - 기존 `listeningAssignmentsPracticeEntry` 는 `practice` 를 켜고 그린다.
- 결과:
  - 관련 66파일 **1,206개 통과**(`--maxWorkers=2` — 연습 전부 · 화면 · 전수 가드 · `withErrorLog` · `errorLogRouteCoverage` · `UnifiedWorkspace.access` · `englishListeningStudio`).
  - `npm run type-check` 0 · `npm run lint:affordance` 0 · 바꾼 파일 ESLint 0 · prettier 깨끗.

## 6. 통합 검토 반영(`integration-review.md` — B0 · F1 · S4)

- **S1** — `withErrorLog` 의 `unlogged` 판정을 try 로 감쌌다. 던지면 «기록함» 쪽이다(응답을 잃지 않는다).
  - 새 전수 시험 `errorLogUnlogged.test.ts` 는 `src/app/**/route*.ts` 전부를 훑는다. `unlogged` 가 `isPracticeOffResponse` 하고만 쓰이는지 본다.
  - 음성 대조 넷: `() => true` · 다른 이름 · 줄임 꼴 · 줄 바꿈.
  - RED 를 먼저 봤다. «던지는 판정» 시험은 고치기 전에 빨갰다. 미리 듣기 라우트를 `() => true` 로 바꾼 변이도 빨갰다.
- **S2** — 스위치 전수 시험의 모집단에 경로 조건을 합집합으로 더했다. 경로에 `listening` 다음 `practice` 조각이 있는 `route.ts` 다.
  - `api/exam/practice/**` 는 수학 «시험 연습»이라 `listening` 을 같이 본다.
  - 변이: 연습 모듈을 부르지 않는 가짜 라우트 `…/learn/listening/practice/zz-fake/route.ts` 를 넣었다. 그 결과 6개가 빨갰다. 가짜 라우트는 지웠다.
- **S3** — `ListeningStudio` 가 교사 연습 화면을 `next/dynamic` 으로 싣는다. 새 파일 `practice-teacher/PracticeTeacherPanel.tsx` 가 운영 원천과 `PracticeTeacher` 를 묶는다.
  - `practice` 가 참일 때만 그리므로 그때만 싣는다.
  - 화면 시험에 둘을 더했다: 켜면 탭을 눌러 연습 탭 줄이 늦게 실려 서고, 끄면 없다.
- **S4** — §3.5 의 켜는 차례 ③ 을 «변수 추가 → 다시 배포 → 카드 확인» 체크리스트로 바꿨다. 끌 때도 같은 세 걸음이다.
- **F1** — 개발 화면 바로가기 목록(`src/lib/devLauncher/registry.ts` `FEATURE`)에 두 줄을 더했다. `PROD` 는 없다.
  - `["listening-practice", "듣기평가 연습 · 학생 화면"]`
  - `["listening-practice-teacher", "듣기평가 연습 · 교사 화면"]`
  - 리드 정정: `listen-ui-s` 에는 이 목록 파일이 없어(main 에 나중에 들어옴) 그 가지는 줄을 못 더한다. 그래서 여기서 고쳤다.
  - `devLauncherRegistry.test.ts` 는 고치기 전에 빨갰다(두 주소). 고친 뒤 11/11 이다.
  - `listen-ui-s` 의 새 커밋(«단계 바로 가기»)은 검토 중이라 아직 합치지 않았다.
- 시험: 관련 67파일 **1,214개 통과**(`--maxWorkers=2`) · `devLauncherRegistry` 11/11 · `npm run type-check` 0 · `npm run lint:affordance` 0 · 바꾼 파일 ESLint 0.

## 7. 기출 세트 가지 병합(`listen-core-rev2` — D-166 2단계 · 2026-12-11)

- 먼저 main(`45265e8b8`)에 빨리 감기로 맞춘 뒤 `chrismathone/listen-core-rev2`(listen-core 전체 + 7·8·9차 검토 · 9차 B0 F0)를 합쳤다. 들어온 파일 32개 — 원본 다리 · 문제지 · 소리 · 가장자리 · 옮기기 · 검수 파일 · 전사 고침(`src/lib/english/listening/original*.ts` · `asrRepair.ts`) · 스크립트 · 시험 8 · 보고서.
- 충돌 1:
  - `docs/planning/tracks/reports/listening-practice-20261210/variants-tool-fix-review.md` — **통합(HEAD) 쪽.** 통합 쪽이 2차 본문 그대로에 3 ~ 5차(§7 ~ §9)와 머리 요약을 더한 상위 집합이다(가지 쪽은 2차까지만 — 줄 비교로 빠지는 줄 0 확인).
- 통합 쪽(스위치 · `withErrorLog` · 신호 · 변형 도구 · 학생 화면)은 이 병합에서 고친 줄이 없다 — 가지가 건드린 코드 파일은 `common.mts` · `sentenceAlign.ts`(자동 병합)와 새 파일뿐이다.
- 🔴 원본 글 검사: 원본 폴더의 대본 · 문제지 PDF 48개를 글로 뽑아 영어 대본 문장(6낱말 이상) 3,401개와 한국어 발문 215개를 표본이 아니라 전부 대어 봤다. 대상은 `main^1`(`45265e8b8^1`)에서 이 병합까지 바뀐 파일 301개. 대본 문장 **0건**. 발문 일치 2건은 회차 32곳 · 8곳에 똑같이 나오는 유형 지시문(«다음 그림의 상황에 가장 적절한 대화를 고르시오.» · «대화를 듣고, 두 사람이 하는 말의 주제로 가장 적절한 것을 고르시오.»)이라 원본 고유 글이 아니다 — 그대로 둔다. 이진 · `set.json` 파일은 들어오지 않았다(세트는 저장소 밖 `listening-original-sets/` 로 짓는다).
- 원본 등록 스위치: 가지는 라우트를 더하지 않았다. 원본을 싣는 길은 기존 `setImport.ts` 하나이고 `ENGLISH_LISTENING_NATIONAL_IMPORT` 가 `on` 이 아니면 계획부터 `NATIONAL_IMPORT_OFF` 로 거절한다 · `setStore` 는 원본을 안 보인다. 꺼진 채 운영에 올라가도 열리는 길이 없다.
