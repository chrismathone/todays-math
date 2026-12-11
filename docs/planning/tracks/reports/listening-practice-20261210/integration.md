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

## 3. 운영 영향 — 이 판을 main 에 올려 배포했는데 공유 DB 에 연습 표가 없으면

### 3.1 보이는 것

**교사**(영어 «영어 듣기» 메뉴 `/#english-listening`)

- 탭 줄에 새 탭 **«듣기평가 연습»** 이 늘 보인다. 기존 «듣기 자료 · 만들기 · 과제와 결과» 다음이다.
- 그 탭을 처음 열면 반 목록 · 숙제 목록 · 미리 듣기 세트 목록을 읽는다(`PracticeTeacher.tsx`).
  - 숙제 · 세트 표가 없으니 연습 API 가 503 `UNAVAILABLE` 이다.
  - 탭 위에 빨간 알림 한 줄이 뜬다: «듣기평가 연습을 아직 쓸 수 없습니다. 잠시 뒤 다시 시도해 주세요.»(`practiceErrorText`)
  - 숙제 목록은 빈다. «회차» 탭은 세트가 없어 모든 회차가 «준비 중»이다.
  - 숙제 만들기 · 한마디 저장 · 검사표 · A4 도 같은 503 알림이다.
- 기존 세 탭(자료 · 만들기 · 과제)은 영향이 없다. 표가 다르다.

**학생**

- `/learn/english-listening`(과제 목록) 맨 위에 카드 **«듣기평가 연습 — 회차 연습 · 실전처럼 · 듣기 숙제 [열기]»** 가 늘 보인다.
- 그 카드는 `/learn/english-listening/practice` 로 간다.
  - 화면 머리 «듣기평가 연습» 아래에 알림 한 줄이 뜬다: «듣기평가 연습을 아직 쓸 수 없습니다.»(`practiceErrorLine` · 코드 `UNAVAILABLE`)
  - 회차 목록은 그려지지 않는다.
- 학생의 첫 화면 `/learn`(수학 탐험)은 바뀌지 않았다.
- 신호 기록기는 503 을 «한 번 다시 보내기 → 버림»으로 넘긴다. 화면은 멈추지 않는다. 다만 표가 없으면 판이 생기지 않아 보낼 일도 없다.

**오류 기록**

- 연습 라우트는 `withErrorLog` 로 감싸여 있다. 그래서 503 한 번마다 `error_log` 에 `api-error` 한 줄이 남는다.
- 교사가 탭을 열 때 두 줄(숙제 · 미리 듣기)이 남는다. 학생이 화면을 열 때 한두 줄(`sets` · `records`)이 남는다.
- 표를 깔기 전까지 쌓인다.

**음원 · 그림**

- 표가 있어도 비공개 Storage 설정이 없으면 매체 라우트(`media/…` · `preview/…`)가 503 이다(`media.ts`).

### 3.2 연습만 가리는 스위치는 없다

| 스위치 | 무엇을 하나 | 연습만 가리나 |
|---|---|---|
| `ENGLISH_LISTENING_ENABLED=false`(`src/lib/listeningPilot.ts`) | 영어 듣기 **전체**를 끈다. 연습 API 는 404 다 | 아니다. 기존 듣기 자료 · 과제도 같이 꺼진다 |
| 계정 · 지점 메뉴 `english-listening` | 영어 듣기 메뉴를 사람 · 지점마다 켜고 끈다 | 아니다. 같은 메뉴라 연습만 끌 수 없다 |
| `ENGLISH_LISTENING_NATIONAL_IMPORT=on` | 세트 목록에 **원본** 세트를 넣을지 정한다. 꺼져 있으면 변형만 든다 | 아니다. 세트 범위의 스위치다 |

- 교사 탭 «듣기평가 연습»과 학생 카드는 코드에 박혀 있다. 감추는 손잡이가 없다.
- 그래서 표보다 코드가 먼저 나가면 3.1 의 알림이 그대로 보인다.
- 가리려면 새 스위치(예: 연습 전용 환경 변수 하나로 탭 · 카드 · API 를 같이 끔)가 필요하다. 이번 범위가 아니라 만들지 않았다.

### 3.3 표 초안과 적용 순서

초안은 셋, 표는 열이다. 🔴 모두 미적용 초안이고, `schema.prisma` 에 모델이 없다.

| 차례 | 초안 | 표 | 수 |
|---|---|---|---|
| ① | `prisma/drafts/listening-practice-set-tables.sql` | `english_listening_practice_set` · `english_listening_practice_set_version` · `english_listening_practice_image` | 3 |
| ② | `prisma/drafts/listening-practice-tables.sql` | `english_listening_practice_homework` · `english_listening_practice_homework_target` · `english_listening_practice_run` · `english_listening_practice_exam` · `english_listening_practice_report_note` | 5 |
| ③ | `prisma/drafts/listening-practice-signal-table.sql` | `english_listening_practice_signal` · `english_listening_practice_signal_result`(+ 판 · 실전 표의 (학생, 시작 시각) 색인 둘) | 2 |

- 차례의 근거는 각 초안의 머리말이다.
  - ① 의 머리말: «이 파일을 먼저, 그다음 `listening-practice-tables.sql`». ①과 ② 사이에 FK 는 없다.
  - ③ 의 머리말: «연습 표 초안을 먼저 적용한 뒤». ③은 `english_listening_practice_run` · `_exam` 을 가리킨다.
- 셋 모두 RLS 를 켜고 PUBLIC 권한을 걷는다. 시험(5-e)이 지킨다.
- **DB 먼저 · 코드 나중**: 셋을 적용하고, 그때 `schema.prisma` 의 `@@map` 모델과 `prisma/migrations/` 폴더를 같이 만든다(초안 머리말의 관례). 그 뒤에 코드를 배포한다.
- 세트가 보이려면 싣기 도구를 한 번 더 돌려야 한다: `scripts/listening-practice/load-practice-sets.mts --apply`.
  - 지금 통과하는 폴더는 14다(원본 8 · 변형 6 — `store.md` §17.4 계획 실측).
  - 원본은 `ENGLISH_LISTENING_NATIONAL_IMPORT=on` 일 때만 목록에 든다.
- 적용 · 싣기는 원장님 승인 뒤 리드가 한다. 이 갈래는 하지 않았다.

## 4. 남은 것

1. **main 병합 · 배포**는 리드 몫이다. 3.3 의 차례(DB 셋 → 싣기 → 코드)를 지킨다.
   - 표 없이 코드만 나가면 3.1 의 알림이 교사 탭 · 학생 카드 뒤에 보인다.
   - 미리 가리려면 연습 전용 스위치를 따로 만든다(3.2).
2. **2단계** — `listen-core` · `listen-core-rev` · `listen-core-rev2`(원본 세트)는 검토가 끝나면 이 가지에 이어 합친다.
   - `listeningOriginal*` 시험은 그때 묶음에 넣는다.
   - 신호 지문 시험은 연습 갈래의 `dictation.ts` · `exam.ts` 가 바뀌면 운다. `signals.md` §7 ⑤ 를 따른다.
3. **실물 인쇄 검수 대기** — 교사 화면 가지가 `/dev/print-check` 에 더한 셋(`listening-practice-a4-report` · `listening-practice-class-a4` · `listening-practice-check-sheet`)이 그대로 «대기»다.
4. **실기기 대기** — 학생 화면 검토의 S3 · S4 · S5 · S8 · F2-1 · F2-2 · S2-2(`student-ui-review.md` §3-4) 그대로다.
5. **린트 오류 275** — main 에 이미 있던 `concept-student-clear-20261006` 의 일회용 스크립트들이다. 이 통합과 무관하다. 고치지 않았다.
6. **변형 도구 검토의 남은 지적** — `variants-tool-fix-review.md` 의 2F1 ~ 2F4 · 2S 가운데 «작성자»로 남긴 것은 이 통합에서 손대지 않았다.
