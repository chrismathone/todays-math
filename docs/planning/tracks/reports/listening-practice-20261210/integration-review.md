# 듣기평가 연습(D-166) 통합 검토 — `chrismathone/listen-int` @ `4cd9fb4ad`

- 날짜: 2026-12-11. 검토자는 통합을 쓴 이가 아니다. 워크트리 `listen-int-rev`(같은 머리)에서 읽었다.
- 물음: «이 가지를 main 에 올려 스위치가 꺼진 채(표 없음) 배포해도 운영이 안 깨지는가».
- 푸시 0 · main 손대지 않음 · 공유 DB 에 붙지 않음 · 유료 호출 0.

## 결론

- **B(운영을 깨뜨림) 0 · F(고칠 것) 1 · S(제안) 4.**
- 스위치가 꺼진 채 main 에 올려도 운영은 깨지지 않는다고 본다. 꺼진 상태에서 새 표 열 개에 닿는 길은 찾지 못했다.
- 다만 main 의 시험 하나가 빨개진다(F1). 이것은 운영에는 영향이 없다. 올리기 전에 두 줄을 더하면 된다.

## 잰 것

| 항목 | 결과 |
|---|---|
| 관련 시험 `--maxWorkers=2` | 파일 이름에 listening · englishBank · RouteAccess · withErrorLog · errorLogRouteCoverage · englishFence · proxyStudentGate · UnifiedWorkspace.access · kstDate · PickerDialog 가 든 138개(시험 파일 132). **124 통과 · 8 건너뜀 · 실패 0**, 시험 1,934 통과 · 115 건너뜀. 건너뛴 8개는 DB · 환경 변수가 있어야 도는 시험이다(`englishBank.postgres` 등). |
| 따로 돌린 것 | `devLauncherRegistry.test.ts` **1 실패**(F1) · `devPageGuardCoverage.test.ts` 통과 |
| `npm run type-check` | 0 |
| `tsc -p tsconfig.build.json --noEmit`(운영 빌드가 검사하는 범위) | 0 |
| main 과 시험 병합 | 충돌 **0**. 지금 main(`10bae75c8`)이 이 가지의 병합 바탕과 같다. 그래서 `git merge --no-ff main` 은 «Already up to date» 이고, `git merge-tree main HEAD` 도 깨끗하다. 임시 가지는 지웠다. |

## 1. 스위치 `ENGLISH_LISTENING_PRACTICE` — 꺼졌을 때 DB 에 닿는 길

**새 표를 읽는 곳.** 표 이름 `english_listening_practice_*` 을 SQL 로 쓰는 파일은 여덟이다. 모두 `src/lib/english/listening/practice/` 안에 있다:
`store.ts` · `setStore.ts` · `media.ts` · `mediaMap.ts` · `signals/{constants,heads,rejudge,store}.ts`.
`src/app` · `src/components` · 미들웨어 · cron 에는 표 이름이 없다.

**연습 모듈을 부르는 곳.** `src/lib/english/listening/practice/` 밖에서 이 폴더를 부르는 곳을 전수로 보았다.
- 운영 API 라우트 넷. 넷 다 처리기 첫 줄이 `if (!listeningPracticeEnabled()) return practiceOffResponse()` 다. 연습 모듈은 그 뒤에서 동적 `import()` 로만 부른다.
- 개발 파일 `page.dev.tsx` · `route.dev.ts`. 이 둘과 거기서 부르는 `DevClient.tsx` 는 운영 빌드의 엔트리가 아니다(`next.config.ts:43` 의 pageExtensions).
- 순수 모듈만 부르는 클라이언트 부품: `flow` · `homework` · `mediaPaths` · `playback` · `report`.
- `accountRouteAccess.ts`. 경로 표만 읽는다.
- 신호(`signals/http` · `signals/runtime.server`)도 연습 라우트를 지나야만 닿는다. 연습 `runtime.server.ts:166` 에서 동적으로 부른다.

**클라이언트 묶음.** `ListeningStudio` · `ListeningPracticePage` · `ListeningAssignments` 에서 import 를 따라가 76파일을 보았다. 그 안에 `server-only` · `setImport` · `setStore` · `store` · `service` · prisma 는 **없다**. 클라이언트 묶음이 `setImport.ts` 를 부르지 않는다는 것도 이것으로 확인했다.

**화면.**
- 교사: `WorkspacePage` 가 서버에서 스위치를 읽는다. `ListeningStudio` 는 `practice` 가 거짓이면 탭을 거르고 `PracticeTeacher` 를 그리지 않는다. `createHttpTeacherSource()` 는 만들 때 요청을 보내지 않는다.
- 학생: `/learn/english-listening` 에는 카드가 없다. `/learn/english-listening/practice` 는 `notFound()` 이고, 학생 세션을 읽기 전에 끝난다.
- 정적 렌더 위험: 두 학생 페이지는 `learn/layout.tsx` 가 쿠키(`getStudentSession`)를 읽으므로 동적 렌더다. 그래서 빌드 때의 스위치 값이 굳지 않는다. 교사 쪽 `WorkspacePage` 는 로그인한 사람만 보는 동적 페이지다.
- 교사의 «과제와 결과»(`english/listening/ListeningAssignments.tsx`)와 기존 듣기 lib(`runtime/*`)는 이 가지에서 바뀌지 않았고 연습 모듈을 부르지 않는다.

**prisma 모델이 없는 것.** 연습은 `db.$queryRawUnsafe` 원시 SQL 만 쓴다(`runtime.server.ts:43`). `prisma.englishListeningPractice…` 같은 모델 접근은 0이다.
- 그래서 빌드는 죽지 않는다(타입 검사 둘 다 0).
- 런타임에 표가 없으면 `42P01` · `P2021` 등을 503 `UNAVAILABLE` 로 바꾼다(`store.ts:71`).
- 꺼진 상태에서는 거기까지 가지 않는다.

## 2. `withErrorLog` 의 `unlogged`

- 쓰는 곳은 연습 라우트 넷의 메서드 아홉뿐이다. 판정은 `isPracticeOffResponse` 하나다.
- 그 판정은 `practiceOffResponse()` 가 만든 응답 객체만 WeakSet 으로 알아본다. 그래서 같은 라우트의 401 · 403 · 409 · 503 은 그대로 기록된다. `listeningPracticeSwitch.test.ts` 의 «on → 401 · 기록 1» 단정이 이것을 잰다.
- 다만 선택지 자체는 아무 함수나 받는다. S1 로 적었다.

## 3. 충돌 해소 — 실제 병합 결과에서 확인

- **계약**(`src/contracts/listeningPracticeHttp.contract.ts`): `IDEMPOTENCY_CONFLICT` 주석이 :124 에 있다. `requestId` · `classIds` · `studentIds` 가 `practiceUuidSchema` 다(:127-129). `z.uuid()` 는 정의(:23) 한 곳뿐이다.
- **2MB 상수**: `PRACTICE_IMAGE_MAX_BYTES` 정의는 `mediaMap.ts:18` 하나다. `setImport.ts:58,80` 이 가져와 다시 내보낸다. `scripts/listening-practice/variants/lib/images.ts:59-60` 은 `mediaMap` 에서 가져온다.
- **`setImport.ts` 를 클라이언트가 부르지 않음**: §1 의 묶음 추적에서 0이다. 부르는 곳은 `setImport.server.ts` 와 싣기 CLI 뿐이다.
- **신호 지문**: `listeningPracticeSignalsRulesVersion.test.ts` 가 관련 시험 묶음 안에서 초록이다.
- **각 가지 머리 → 병합 결과에서 사라진 줄.** 작성자 가지 여섯(`listen-feature` · `-ui-t` · `-store` · `-ui-s` · `-signals` · `-var-fix`)의 머리에서 각 가지가 더한 줄을 뽑았다. 그 가운데 병합 결과에 없는 줄을 셌다.
  - 다른 작성자 가지가 고쳐서 없어진 줄은 뺐다. 남은 것은 넷뿐이고, 모두 보고서에 적힌 해소다:
    - 2MB 상수를 `setImport.ts` 에서 `mediaMap.ts` 로 옮김(6-a).
    - 변형 id 를 `variantIds.mjs` 로 바꿈(6-b).
    - 신호 런타임 `unavailablePracticeCatalog` → `practiceCatalog`(5-c).
    - `listeningAssignmentsPracticeEntry` 가 `practice` 를 켜고 그림(§5 스위치).
  - **알 수 없이 사라진 코드는 0이다.**

## 4. 기존 듣기 기능의 회귀

- 영어 듣기 교사 · 학생, 듣기은행, 리포트, 관문 전수 가드의 관련 시험이 모두 초록이다(위 표).
- 공용 부품 변경은 셋이다. 모두 선택 칸을 더한 것이고 기본값은 그대로다.
  - `PickerDialog` 의 `phone`(기본 `fill`)과 `doneLabel` 형 넓힘.
  - `kstDate.kstMidnight` 추가.
  - `lint-staged` 에 신호 지문 시험 한 줄.

## 5. main 과의 병합

- 충돌 0. main 이 병합 바탕 `10bae75c8` 에서 움직이지 않았다.
- 참고: 로컬 `main` 은 `origin/main`(`cd6d8344b`)보다 커밋 10개 앞서 있다(수학 오락실 시안 · 개발 화면 바로가기). 이 가지를 올린 main 을 밀면 그것들도 같이 나간다.

## 6. 운영 빌드 울타리

- `next.config.ts:43-55`: 운영(NODE_ENV=production)에서는 `dev.tsx` · `dev.ts` 를 pageExtensions 에서 뺀다.
- 새 개발 파일 넷(`listening-practice{,-teacher}/page.dev.tsx` · `media/[...path]/route.dev.ts` · `set/[setId]/route.dev.ts`)은 모두 `.dev` 다.
- `DevClient.tsx` · `devFrame.module.css` 는 엔트리 이름이 아니라 개발 페이지만 부른다.
- `practiceDevLibrary.server.ts` · `practiceLocalSource.ts` · `practice-teacher/localSource.ts`(지어낸 자료)를 부르는 곳도 개발 파일뿐이다.
- `devPageGuardCoverage` 는 초록이다.

## 발견

### F1 — 개발 화면 바로가기 목록에 새 `/dev` 화면 둘이 없다 → main 의 시험이 빨개진다

- 파일: `src/lib/devLauncher/registry.ts:42`(`FEATURE`). 우는 곳은 `src/__tests__/unit/devLauncherRegistry.test.ts:73`.
- 재현: `npx vitest run src/__tests__/unit/devLauncherRegistry.test.ts`
  - 결과: `expected ['/dev/listening-practice', '/dev/listening-practice-teacher'] to deeply equal []`.
- 까닭: 바로가기 목록(main `af0b0b25c`)은 연습 갈래가 갈라진 뒤에 main 에 들어왔다. 그래서 어느 작성자 가지도 이 목록을 몰랐다.
- 운영 영향: 없다. 둘 다 `page.dev.tsx` 라 운영에 안 선다. 그러나 이대로 main 에 올리면 main 의 전체 시험이 빨갛다.
- 고칠 방향: `FEATURE` 에 두 줄을 더한다. `PROD` 는 붙이지 않는다.
  - `["listening-practice", "듣기평가 연습 · 학생 화면"]`
  - `["listening-practice-teacher", "듣기평가 연습 · 교사 화면"]`

### S1 — `unlogged` 는 아무 판정이나 받는다

- 파일: `src/lib/errorLog/withErrorLog.ts:341` · `:394`.
- 지금은 안전하다. 그러나 다른 라우트가 `{ unlogged: () => true }` 를 쓰면 그 라우트의 거절이 모두 조용히 사라진다. 그것을 막는 시험이 없다.
- 판정 함수가 던지면 처리기의 응답을 잃고, 기록 없이 500 이 된다. `isPracticeOffResponse` 는 던지지 않는다.
- 제안:
  - `errorLogRouteCoverage` 같은 전수 시험을 둔다. `unlogged:` 가 `isPracticeOffResponse` 하고만 쓰이는지 본다.
  - 또는 선택지를 «WeakSet 으로 표시된 응답만» 받는 꼴로 좁힌다. 예: `withErrorLog` 쪽에 `markUnlogged(response)` 를 둔다.
  - 판정 호출을 try 로 감싼다.

### S2 — 스위치 전수 시험의 모집단은 import 글자로 센다

- 파일: `src/__tests__/unit/listeningPracticeSwitch.test.ts:61,73`.
- `@/lib/english/listening/practice/` 를 글자 그대로 부르는 라우트만 센다. 그래서 상대 경로나 다시 내보내는 모듈로 연습에 닿는 새 라우트는 빠진다.
- 제안: 모집단에 경로 조건을 더한다. `src/app/api/**/practice/**/route.ts` 를 합집합으로 넣는다.

### S3 — 교사 연습 부품이 꺼져 있어도 교사 묶음에 실린다

- 파일: `src/components/english/listening/ListeningStudio.tsx:19`.
- `PracticeTeacher`(CSS 1.6k줄 포함)를 정적으로 부른다. 동작 문제는 아니고 묶음 크기 문제다.
- 제안: `next/dynamic` 으로 `practice` 가 참일 때만 싣는다.

### S4 — 켜는 차례의 다시 배포

- 스위치는 페이지 · 라우트가 요청마다 읽는다. 그러나 Vercel 은 환경 변수를 바꾼 뒤 다시 배포해야 반영된다. 보고서 §3.5 에 적혀 있다.
- 리드가 켤 때 «변수 추가 → 다시 배포 → `/learn/english-listening` 에 카드가 서는지 확인» 세 걸음을 체크리스트로 두기를 권한다.
- 끌 때도 같다.
