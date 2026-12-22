# 시험지 만들기 «출제 범위 불러오기» — 단원별 출제 가능 수를 미리 세어 두기 (2026-12-22)

원장님 결정(2026-12-22): **단원별 출제 가능 문항 수를 미리 세어 둔다.** 화면은 바꾸지 않는다(D-07 시안 불필요).
숫자는 지금과 한 개도 다르면 안 된다. 이 문서는 계획(§1~§6)과 그 뒤의 구현 · 실측 기록(§7~)이다.

## 0. 한 줄 요약

- 고른 것: **(다) 단원별 변경 표지 + 단원별로 저장한 집계.** 문항 표에 쓰기가 생기면 트리거가 «그 단원이 바뀌었다»는
  한 줄만 남긴다(값은 세지 않는다). 집계는 **지금과 같은 함수**(`loadQuestionCounts`)가 단원 단위로 계산해 표에 넣는다.
  읽는 쪽은 «바뀌지 않은 단원은 저장값, 바뀐 단원은 그 자리에서 다시 센 값»을 한 스냅숏에서 합친다.
- 그래서 **낡은 수가 나오는 창이 없다**(바뀐 단원은 언제나 산 값). 그리고 **문항 표 전체를 읽는 일이 요청에서 빠진다**
  (바뀐 단원만, 단원 색인으로 좁혀 읽는다).
- 표가 없거나(마이그레이션 전) · 아직 안 세었거나 · 셈의 정의(코드)가 바뀌었으면 **옛 길 그대로** 간다 — 500 없음.

## 1. 지금 길 전수 (2026-12-22 `70e753d5e` 기준)

### 1.1 이 세기를 부르는 곳

| 부르는 곳 | 요청 | 세는 것 | 화면이 쓰는 값 |
| --- | --- | --- | --- |
| 시험지 만들기(수학) 범위 1단계 — 학년 목록 | `GET /api/studio/problems?view=curriculum&identity=question&engineOnly=1&sourceGroup=engine&availability=1` | `loadUnifiedBankCurriculum` → `loadFilteredQuestionScopeCounts(["unit"])` 전 은행 | `gradeCounts`(단원 `available` 의 학년 합) |
| 같은 화면 2단계 — 학년 → 대단원 | 위 + `grade=…` | 같은 셈(학년 조건이 더해진 전 은행 훑기) | `chapterCounts`(그 학년 단원 `available` 의 대단원 합) |
| 같은 화면 — 고른 소단원 | `POST /api/studio/problems/sources` `view=scope-counts&families=1&unitIds=…`(± `recent=1`) | `loadQuestionScopeCounts` → `["unit","family"]`, `unitIds` 로 좁힘. 단 **전 은행 xmin 지문**을 먼저 읽는다 | `unitFamilies`(기본, «같은 문항류는 1문항만») 또는 `unitCounts` |
| 비탐색 경로(지연 없는 `createMathExamBuilderSource`) | `view=available&families=1` | `loadQuestionSourceAvailability` 네 갈래 | 운영 `MathExamBuilder` 는 `deferScopes: true` 라 **이 길을 안 탄다** — 개발 고정 화면(`QuestionFormatsFixture`)만 |
| 교재 만들기(빠른 만들기) 범위 | `scopedUnits` · `loadQuickCreateAvailability` | **다른 셈** — 행 수 · 본문 같음 묶기 · 난이도 3단, 한 학년 단원으로 좁힌 원시 SQL | 이번 표를 쓰지 않는다(정의가 다르다). 한 학년으로 이미 좁혀 읽는다 |
| 출처 고르기 창(`picker-*`) · 자료 쪽 | `view=picker-groups` 등 | 출처 · 책 · 자료 축 | 단원 축이 아니다 — 이번 범위 밖 |

운영 `MathExamBuilder` 가 보내는 필터는 **언제나 `sourceGroup=engine` + `engineOnly=1`** 하나뿐이다
(`MathExamBuilder.tsx` — `filters: "sourceGroup=engine"`, `engineOnly: true`). 난이도 · 형식 · 출처 책은 범위 셈에 실리지 않는다
(`demandScopes` 는 `filters` + `unitIds` + `families` + `recent` 만 싣는다). 그래서 미리 세어 둘 범위는 **«엔진» 하나**다.
다른 조합은 지금처럼 산 셈으로 간다(§4.6).

### 1.2 왜 느린가 (리드 실측 + 이번 보탬)

리드 실측(운영 2026-12-22 02:30Z): 학년 목록 요청이 34.8초 뒤 503, 서버 CPU 0.23초 — 나머지는 DB 대기. 30초 대화형 거래가 만료.
리드 Mac → 운영 DB 1.5 ~ 3.3초. 단원 셈 SQL 은 106,687행을 행마다 heap 에서 꺼낸다 · 정렬이 work_mem 을 넘는다.
문항 표 491MB(heap 226MB) · shared_buffers 256MB — 표가 메모리에 다 못 올라간다.

이번에 같은 운영 DB 를 읽기 전용으로 쪼개 쟀다(리드 Mac, 2026-12-22, 따뜻한 쪽, 왕복 약 25ms 포함):

| 학년 목록 한 번이 하는 일 | 시간 | 비고 |
| --- | ---: | --- |
| 형식 확인 SQL(`questionFormatReadSql`, 엔진 조건 전 은행) | 385ms | 은행 전체의 «형식 미계산» 수가 **44**(교과서 행)라 `bankFormatsCurrent` 가 늘 거짓 → 엔진 범위에도 매번 돈다 |
| 단원 셈 SQL(`["unit"]`) | 1,068ms | 361 단원 |
| (소단원) xmin 지문 | 972ms | `BANK_READ_REVISION` 이 꺼져 있으면 전 은행 훑기 · 켜져 있으면 한 줄 37ms |
| (소단원) 고른 10단원 셈 `["unit","family"]` | 252ms | 단원 색인으로 좁혀 읽는다 |

결론: **요청마다 문항 표 전체를 두세 번 흩어진 순서로 읽는다.** 차가우면 30초를 넘는다.

## 2. 무엇을 세는가 — 숫자의 정의

`questionCountsSql(where, ["unit","family"], …)` 의 뜻(바꾸지 않는다):

- 후보 행 = `pool='shared'` ∧ `generalBankWhere()`(강의 확인 문제 아님) ∧ 범위 조건(엔진 출처 · `source=manual`).
- 문항 = `COALESCE(question_group_key, 'row:'||id)` — 한 문항이 여러 행(표현)일 수 있다(운영 manual 107,133행 → 77,321문항).
- 행의 «출제 가능» = 출제 자격(`problemEligibleWhere`) ∧ 실제 형식 ≠ `unknown`.
- 단원 칸: `held` = 그 단원에 후보 행이 있는 문항 수, `available` = 그 단원에 출제 가능 행이 하나라도 있는 문항 수,
  `rowCount` = 출제 가능 행 수.
- 갈래 칸 `(단원, family_key)`: 같은 셈. `unitFamilyCounts` 가 단원마다
  `min(서로 다른 familyIdOf(단원, 키) 수 + 키가 비거나 공백인 출제 가능 행 수, 단원 available)` 을 낸다.
- 학년 · 대단원 수 = 그 안 단원들의 `available` 합(지금도 단원 값을 더한다 — 문항이 두 단원에 걸치면 두 번 센다.
  운영 실측: 두 단원에 걸친 문항 묶음 0).

**단원 칸은 그 단원의 행만으로 정해진다.** GROUPING SETS 가 `(question_id, unit_id)` · `(question_id, unit_id, family_key)` 라
다른 단원의 행은 어느 칸에도 들어가지 않고, 범위 조건(엔진 · 자격 · 강의 아님 · 형식)은 모두 행 하나의 칸(과 그 행의
`problem_metadata`)만 본다. 그러므로 «단원 U 의 칸» = «조건 ∧ unit_id ∈ S 로 센 U 의 칸»(U ∈ S) 이다 — 미리 세어 두는 것과
바뀐 단원만 다시 세는 것이 **같은 함수의 같은 칸**이 되는 근거다. 갈래 수 · 문항 수는 더해지지 않으므로(서로 다른 것의 수)
단원보다 큰 묶음은 저장하지 않고, 학년 · 대단원 합은 지금처럼 단원 값을 더한다.

## 3. 두 후보와 고른 것

### (가) 트리거로 유지하는 요약 표 — 버림

쓰기 때 트리거가 값을 더하고 빼는 방식.

- 범위 조건이 **코드에 있다.** 엔진 정의(`engineProblemWhere`)는 매니페스트(재고 · 검수된 공식 키 · 외부 ID 목록)에서 만들어지고
  12-16 ~ 12-21 에만 다섯 번 바뀌었다. 트리거에 박으면 매니페스트가 바뀔 때마다 마이그레이션이 필요하고, 그 사이 수가 틀린다.
- 형식이 미계산인 행은 **JS 분류기**가 정한다(`loadActualFormats`) — 트리거가 계산할 수 없다.
- 문항 수는 «문항 묶음 안 행 하나라도 가능»이라 더해지지 않는다 — 묶음마다 상태를 두는 두 단 유지가 필요하다.
- 갈래 정체(`familyIdOf` · 별칭 표)도 코드다.
- 은행 적재는 한 문장에 수천 행 — 행마다 도는 트리거는 비싸고, 문장 단위로 하려면 위 계산을 SQL 로 다시 써야 한다(두 벌).

### (나) 변경 지문에 묶어 저장한 계산 결과 + 미리 데우기 — 그대로는 버림

- 지문(xmin 해시 · `bank_read_revision`)이 **은행 전체에 하나**라, 어디 한 행만 바뀌어도 전부 무효다. 형식 늦은 채움 ·
  편집 · 잠금이 수시로 일어나 «바뀐 뒤 첫 요청 = 전 은행 셈(차가우면 30초 넘음)»이 자주 생긴다.
- 미리 데우기 자체가 같은 무거운 셈이다. 데우는 동안 들어온 요청은 다시 전 은행을 센다.

### (다) 고른 것 — 단원별 변경 표지 + 단원별 저장 집계 (+ 바뀐 단원만 산 셈)

(나)의 «코드가 계산한 값을 DB 에 둔다»를 단원 단위로 쪼갠 것이다.

1. **트리거는 값을 세지 않는다.** `problem` 의 INSERT · UPDATE · DELETE 문장마다 바뀐 행들의 `unit_id` 를(공용 풀 행만)
   `bank_scope_dirty_unit` 에 한 줄씩 남긴다(문장 단위 · 전이 표 — 1만 행 적재도 단원 수만큼의 줄). `problem_metadata` 는
   `provenance` 가 바뀐 문항의 단원을 남긴다(엔진 정의의 한 갈래가 이 칸을 본다). TRUNCATE 는 저장 집계를 통째로 버린다.
2. **집계는 지금 함수가 낸다.** 새로 고치는 쪽(refresher)이 `loadQuestionCounts(조건 ∧ unit ∈ 바뀐 단원들, ["unit","family"])` 를
   돌려 그 단원의 칸을 `bank_scope_unit_count` · `bank_scope_family_count` 에 바꿔 넣고, 자기 스냅숏에서 본 표지 줄만 지운다.
3. **읽는 쪽**(한 RepeatableRead 스냅숏): 저장 상태 · 표지 · 저장 칸을 한 번에 읽고, 표지가 있는 단원은 **그 자리에서**
   같은 함수로 다시 센다(단원 색인으로 좁혀 읽음). 둘을 합쳐 지금 칸과 같은 모양(`CountBucket`)으로 돌려준다.
4. **셈의 정의 판(`predicate_version`)**: 범위 조건을 넣은 `questionCountsSql` 의 글 · 인자 · `ACTUAL_FORMAT_VERSION` 의
   sha256. 코드(매니페스트 · 분류기 · 자격 규칙)가 바뀌면 판이 달라져 저장 집계를 쓰지 않고 옛 길로 간 뒤, 새로 고치는 쪽이
   전부 다시 센다. 갈래 정체(`familyIdOf`)는 읽을 때 계산하므로 판에 넣지 않는다(저장하는 것은 원래 칸 그대로다).
5. **새로 고치는 때**: ① 읽는 쪽이 표지나 판 불일치를 보면 응답 뒤(`after`) 한 번 ② 5분 cron
   `/api/problems/scope-counts/cron` ③ 리드용 CLI `scripts/db/refresh-bank-scope-counts.ts`(처음 세기 · 큰 적재 뒤).
   한 번에 하나만 돈다(advisory try-lock + 상태 줄 `FOR UPDATE` — 아래 §4.4).

(가)와 견주면 계산 규칙이 한 벌(지금 함수)이고 코드가 바뀌어도 마이그레이션이 없다. (나)와 견주면 무효의 단위가 단원이라
한 행 편집이 은행 전체를 식히지 않는다. **요청이 문항 표 전체를 읽는 경우는** ⑴ 표가 없을 때 ⑵ 처음 세기 전 ⑶ 셈의 정의가
바뀐 배포 직후 새로 고치기 전 — 셋 다 «지금과 같은 길»이고, 새로 고치는 쪽이 그 창을 닫는다(§6.3 에 남는 위험).

## 4. 고른 설계의 자세한 것

### 4.1 표(마이그레이션 `prisma/migrations/20261222120000_bank_scope_counts/migration.sql`)

| 표 | 칸 | 뜻 |
| --- | --- | --- |
| `bank_scope_count_state` | `scope_key` PK · `predicate_version` · `refreshed_at` | 범위별 «다 세었다 · 어느 판으로» |
| `bank_scope_unit_count` | `(scope_key, unit_id)` PK · `held` · `available` · `row_count` | 단원 칸(옛 SQL 의 `unit` 칸 그대로) |
| `bank_scope_family_count` | `id` PK · `scope_key` · `unit_id` · `family_key`(NULL 가능) · 셋 | 갈래 칸(옛 SQL 의 `family` 칸 그대로) |
| `bank_scope_dirty_unit` | `id` bigint identity · `unit_id` · `noted_at` | 바뀐 단원 표지(덧붙이기만) |

상태 줄이 지워지면 두 집계 표가 따라 지워진다(FK CASCADE). 네 표 모두 RLS 켬 · `anon`/`authenticated` 권한 회수(문제은행
`bank_read_revision` 과 같다). 트리거 함수는 `SECURITY DEFINER` · `search_path=pg_catalog` · 표 이름을 다 적는다 — 기존
제한된 SQL 쓰기 도구도 새 표 권한이 필요 없다.

마이그레이션은 맨 앞에서 `problem` · `problem_metadata` 에 `SHARE ROW EXCLUSIVE` 를 잡는다 — 트리거가 서기 전에 시작한
쓰기가 «표지 없이» 나중에 확정되는 틈을 막는다(그런 쓰기는 마이그레이션보다 먼저 확정되어 첫 세기의 스냅숏에 든다).
문장 하나로 이루어진 한 거래로 적용한다(`prisma migrate deploy` · `psql -1` · 다문장 한 번 보내기 모두 한 거래).

### 4.2 읽는 쪽

- `loadUnifiedBankCurriculum(availability=1)`: 요청 필터가 등록된 범위(지금은 `engineOnly=1&sourceGroup=engine`)와
  **정확히** 같고(`identity` · `grade` 만 더 허용 — `grade` 는 합할 단원을 고를 뿐 단원 칸을 바꾸지 않는다) 저장 집계가 쓸 수
  있으면 단원 칸을 거기서 받는다. 학년 · 대단원 합은 지금 코드 그대로 단원 값을 더한다.
- `loadQuestionScopeCounts`: `recent` 가 없고 필터가 범위와 같으면(`unitIds` 허용) 고른 단원의 단원 · 갈래 칸을 저장 집계에서.
  `unitFamilyCounts` 는 지금 함수 그대로.
- `recent=1`(계정마다 다름)은 미리 셀 수 없다 — 지금처럼 산 셈으로 가되, 결과를 캐시하지 않는 요청이라 **전 은행 xmin 지문을
  건너뛴다**(`withBankReadClient`). 셈은 원래도 `unitIds` 로 좁혀 읽는다. 숫자는 같다(지문은 캐시 · 형식 확인 생략에만 쓰인다).
- 저장 집계를 쓸 수 없는 경우 — 표 없음(`to_regclass`) · 상태 줄 없음 · 판 다름 · `BANK_SCOPE_COUNTS=off` — 는 지금 코드가
  그대로 돈다(같은 거래 안 · 같은 캐시 규칙).
- 응답의 키 차례: 옛 `unitCounts` · `unitFamilies` 의 키 차례는 SQL 의 훑는 차례(`row_number() OVER ()`)라 계획에 따라 바뀌어
  왔다. 화면은 키로만 읽는다(`counts[id]`). 새 길은 요청한 `unitIds` 차례로 낸다. 값과 키 집합은 같다.

### 4.3 새로 고치는 쪽

한 RepeatableRead 거래(제한 — CLI 120초 · cron 280초): ① `pg_try_advisory_xact_lock` — 못 잡으면 «다른 것이 도는 중»으로 끝 ② 상태 · 표지 읽기 —
할 일이 없으면 쓰기 없이 끝 ③ 상태 줄 `FOR UPDATE` 와 상태 upsert(충돌 지점) ④ 범위마다: 판이 다르거나 없으면 전부 다시 세어
바꿔 넣기, 같으면 표지 단원만 ⑤ 읽은 표지 줄을 id 로 지움. 거래가 실패하면 아무것도 안 남는다(표지도 그대로 → 다음에 다시).

### 4.4 «낡은 수는 안 나온다»의 근거

불변식: 스냅숏 T 에 표지가 없는 단원 X 의 저장 칸 = T 에서 X 를 산 셈으로 센 값.

- 문항 쓰기는 같은 거래 안에서 표지를 남긴다(트리거). 표지는 그 쓰기와 함께 확정되거나 함께 사라진다.
- 새로 고치는 쪽은 스냅숏 S 에서 본 표지만 지우고 그 단원을 S 에서 센 값으로 바꾼다. S 뒤에 확정된 쓰기의 표지는 S 에 안
  보여 지우지 못한다 → 그 단원은 다시 «바뀐 단원»이다.
- 새로 고치는 쪽 둘이 겹치면: 둘 다 상태 줄을 고친다. RepeatableRead 에서 «내 스냅숏 뒤에 다른 거래가 확정한 줄»을 고치려
  하면 직렬화 실패(40001)로 끝난다 — 늦게 시작한 스냅숏이 앞선 결과를 덮는 일이 없다. 상태 줄이 아직 없을 때(첫 세기)도
  같은 열쇠의 INSERT 가 부딪혀 하나가 끝난다.
- 읽는 쪽은 상태 · 표지 · 저장 칸 · 산 셈을 **한 스냅숏**에서 읽는다.

PGlite 는 연결이 하나라 겹침은 차례(먼저 확정 → 늦은 스냅숏의 쓰기 거절)로 재고, 운영 다중 연결의 잠금 경합은 재지 않았다
(§8).

### 4.5 쓰기 비용

문장 단위 트리거가 `INSERT … SELECT DISTINCT unit_id FROM 전이표` 를 한 번 한다. 기존 `bank_read_revision` 트리거가 이미
같은 전이 표를 훑고 단일 줄을 고친다(모든 쓰기가 그 한 줄에서 줄을 선다) — 새 트리거는 잠그는 줄이 없다(덧붙이기만).
PGlite 실측은 §7.

### 4.6 등록 범위

`src/lib/bankScopeCounts.ts` 의 `BANK_SCOPE_COUNT_SCOPES` — 지금 `engine` 하나. 범위의 조건은 `resolveUnifiedBankQuery` 가
같은 필터에서 내는 `selection` 과 같아야 한다(시험이 지킨다). 조건이 `unit` · `sourceMaterial` 관계를 보면 그 표의 변경이 표지를
안 남기므로 등록을 거절한다(시험이 지킨다 — `problem_metadata.provenance` 만 표지가 있다).

## 5. 동일성 증명 방법

1. **같은 함수**: 저장 칸과 바뀐 단원의 산 셈 모두 `loadQuestionCounts` 다. 새 SQL 은 저장 · 표지 표를 읽고 쓰는 것뿐 —
   셈 SQL 을 새로 쓰지 않는다.
2. **단원 국소성**(§2) — 시험: 같은 PGlite 은행에서 «전 은행 셈의 U 칸» = «U 를 포함한 단원 집합으로 좁힌 셈의 U 칸».
3. **PGlite(실제 마이그레이션 사슬 + 실제 트리거 + 실제 Prisma 엔진)**: 적재 · 고침 · 잠금(`direct_use_allowed`) · 검수 상태 ·
   지움 · 공용↔비공개 · 메타데이터 provenance · TRUNCATE 뒤에 «새 길의 응답 = 옛 길의 응답»(학년 · 대단원 · 고른 단원 · 갈래).
   새로 고치기 전(표지가 남은 채)과 뒤 둘 다.
4. **운영 읽기 대조**(`scripts/qa/bank-scope-counts-parity-live.ts`): 운영 DB 한 READ ONLY 스냅숏에서 ⑴ 새로 고치는 쪽이 저장할
   칸을 그 함수로 계산해 메모리 저장소에 넣고 ⑵ 바뀐 단원 시나리오(없음 · 임의 단원 · 한 학년 전부 · 전부)마다 새 길의 응답을
   만들고 ⑶ 같은 스냅숏의 옛 길 응답과 견준다 — 학년 목록 · 학년마다 대단원 · 대단원마다 고른 단원(단원 · 갈래) · 최근 출제 빼기.
   새 표는 운영에 없으므로 저장소 읽기 SQL 은 PGlite 에서, 계산 · 합치기 · 응답 모양은 운영 자료에서 잰다.

## 6. 배포 차례 · 되돌림

### 6.1 차례

새 코드는 표가 없으면 옛 길로 간다 — **DB 먼저가 필수는 아니다.** 권하는 차례:

1. (리드) 마이그레이션 적용 — `lock_timeout` 을 짧게(예: 3s) 두고 쓰기가 한가할 때. 확인 SQL 은 §6.4.
2. (리드) 처음 세기: `node --env-file=… node_modules/.bin/tsx --conditions=react-server scripts/db/refresh-bank-scope-counts.ts`
   (드라이런 — 할 일만 보임) → `--apply`. 코드가 먼저 나가 있으면 첫 요청의 `after` · cron 이 대신 한다.
3. 코드 배포. 마이그레이션 · 처음 세기 전에 나가도 옛 길이다.

### 6.2 되돌림

- 가장 빠른 것: 운영 환경 변수 `BANK_SCOPE_COUNTS=off`(읽기 · 새로 고치기 둘 다 끔 → 옛 길). 다시 배포가 필요하다(Vercel 변수).
- 코드 되돌림: 옛 코드는 새 표를 모른다 — 트리거는 표지를 계속 남긴다(덧붙이기 · 작다). 다시 새 코드로 오면 남은 표지를 다시
  센다 → 낡은 수 없음. **되돌림 하한은 생기지 않는다**(새 표에 의존하는 옛 데이터가 없다).
- 오래 되돌려 둘 때는 표지가 쌓인다(쓰기 문장 × 단원 한 줄). 지우려면 아래 «DB 되돌림» SQL.
- DB 되돌림(코드에서 끈 뒤): `DROP TRIGGER` 여덟 · `DROP FUNCTION` 둘 · `DROP TABLE` 넷 — 마이그레이션 파일 끝 주석에 적었다.
  트리거를 떼었다가 다시 붙이면 저장 집계를 버리고(`DELETE FROM bank_scope_count_state`) 다시 센다.

### 6.3 남는 위험

- 셈의 정의가 바뀐 배포(매니페스트 · 분류기 · 자격 규칙) 직후: 새로 고치기 전까지 요청이 옛 길이다. 첫 요청의 `after` 가 다시
  세기를 시작하고 5분 cron 이 받친다. 큰 정의 변경 배포 뒤에는 리드가 CLI 로 한 번 세면 창이 없다.
- 아주 큰 적재 직후 · 새로 고치기 전: 바뀐 단원이 많으면 그만큼 산 셈이 길어진다(좁혀 읽기는 그대로). cron 5분이 상한.
- 셈의 정의가 다른 옛 코드와 새 코드가 배포 중에 함께 돌면: 서로 판이 다르다고 보고 번갈아 전부 다시 셀 수 있다(어느 쪽도
  틀린 수는 안 낸다 — 판이 다르면 그 요청은 옛 길). 배포가 끝나면 멎는다.

### 6.4 적용 뒤 확인할 SQL

```sql
SELECT to_regclass('public.bank_scope_count_state') IS NOT NULL AS state_table,
       (SELECT count(*) FROM pg_trigger WHERE tgname LIKE 'bank_scope_%' AND NOT tgisinternal) AS triggers; -- 8
SELECT scope_key, predicate_version, refreshed_at FROM public.bank_scope_count_state;          -- 처음 세기 뒤 engine 한 줄
SELECT count(*) AS units, sum(available) AS available FROM public.bank_scope_unit_count WHERE scope_key = 'engine';
SELECT count(*) AS dirty_rows, count(DISTINCT unit_id) AS dirty_units FROM public.bank_scope_dirty_unit;
SELECT relname, relrowsecurity FROM pg_class WHERE relname LIKE 'bank_scope_%' AND relkind = 'r';  -- 넷 다 t
```

## 7. 구현 · 실측 기록

### 7.1 무엇을 넣었나

| 커밋 | 내용 |
| --- | --- |
| `940cc796d` | 이 계획 문서(§1~§6) |
| `e9b5ec1da` | `bankSourceQuestions.ts` 서식만(prettier — 다음 커밋의 뜻 있는 바뀜을 따로 보이게) |
| `51ad9ac0b` | 마이그레이션 `20261222120000_bank_scope_counts`(표 넷 · 트리거 함수 둘 · 문장 트리거 여덟) · `schema.prisma` 모델 넷(**미적용**) |
| `9cfcab8e2` | `src/lib/bankScopeCounts.ts`(범위 맞추기 · 판 · 저장소 읽기 · 합치기 · 새로 고치기 · 응답 뒤 예약) · `unifiedPreview.ts` 의 `loadScopeCountBuckets` · `bankSourceQuestions.ts` 배선 · 시험 대역(«표 없음») · PGlite 시험 |
| `4f3a71ffa` | cron `GET /api/problems/scope-counts/cron`(5분 · `maxDuration` 300) · 계약 `src/contracts/bankScopeCounts.contract.ts` · CLI `scripts/db/refresh-bank-scope-counts.ts` · `vercel.json` |
| (이 §7 과 같은 커밋) | 운영 읽기 대조 `scripts/qa/bank-scope-counts-parity-live.ts` · 이 §7 |

- 끄는 스위치 `BANK_SCOPE_COUNTS=off` — 저장소를 묻지도 고치지도 않는다(시험이 지킨다).
- 캐시를 안 쓰는 scope-counts(엔진 범위 · 최근 출제 빼기 — `publicBankQueryKey` 가 null)는 이제 **은행 전체 xmin 지문을 읽지
  않는다**. 지문은 캐시 열쇠와 «형식 확인 생략»에만 쓰이고 수에 들어가지 않는다(형식 확인은 지문이 없으면 그냥 돈다).
  이 바뀜은 저장 집계가 없어도(옛 길로 가도) 적용된다 — 운영 대조의 «옛 길»은 바뀌기 전 본문을 그대로 재현해 견줬다.
- `schema.prisma` 모델 넷은 앱이 쓰지 않는다(raw SQL 만). 마이그레이션 사슬 전부를 적용한 로컬 PostgreSQL 17 과
  `prisma migrate diff --from-url … --to-schema-datamodel` 로 견줘 `bank_scope_*` 의 차이 0 을 봤다(나머지 848줄은 이번과
  무관한 기존 차이 — 마이그레이션에만 있는 FK · CHECK 등).

### 7.2 동일성 대조

**PGlite**(`src/__tests__/api/bankScopeCountsPglite.test.ts` — 실제 마이그레이션 사슬 · 실제 트리거 · 실제 Prisma 엔진, 22건 통과):
쓰기 열두 가지(300행 한 문장 적재 · 잠금 · 검수 상태 · 지움 · 비공개 · 단원 옮김 · 문항류 키 · 비공개끼리 · 메타데이터 넣기 ·
메타데이터 다른 칸 · provenance 바꿈 · 본문 고침)마다 ⑴ 그 단원에 표지가 남고 ⑵ 표지가 남은 채 새 길 응답 = 같은 DB 의 옛 길
응답 ⑶ 새로 고치기가 `units` 모드로 그 단원만 세고 ⑷ 그 뒤 저장 집계만으로 낸 응답 = 옛 길 응답 ⑸ 그 응답이 문항 표 셈 SQL 을
한 번도 안 부른다. 판 다름(→ 전부 다시) · `off` · 최근 출제 빼기 · 난이도 조건(→ 옛 셈) · TRUNCATE(→ 전부 다시) ·
마이그레이션 전 DB(→ 옛 길 · 새로 고치기 `missing`)도.

변이(RED 확인): 읽는 쪽에서 표지 단원의 산 셈을 빼면 **12건 실패** · 마이그레이션에서 `problem` UPDATE 트리거를 빼면 **12건 실패**.

**운영 읽기 대조**(`scripts/qa/bank-scope-counts-parity-live.ts`, 2026-12-22, 리드 Mac → 운영, 모든 거래 `READ ONLY`):

| 항목 | 값 |
| --- | --- |
| 셈의 정의 판 | `v1:04a650ee…0ab524ba` |
| 저장할 칸(새로 고치는 쪽과 같은 함수로 계산) | 단원 360 · 문항류 8,861 · `available` 합 74,859 (계산 1.8 ~ 2.2초) |
| 바뀐 단원 시나리오 | 다섯 — 없음 · 몇 단원(엔진 7 + 범위 밖 3) · 한 학년 전부(중1 52) · 전부(735) · 판 다름 |
| 요청 | 286가지 — 학년 목록 · 학년마다 대단원(16) · 대단원마다 고른 단원(문항류 켬/끔) · 학년 전부 단원 · 최근 출제 빼기(8) · 난이도 조건(8) · 등록 범위가 아닌 필터(3) |
| 견준 응답 | **1,354 — 다른 것 0** (두 번 돌려 두 번 다 0) |
| 은행 판(`bank_read_revision`) | 시작 56575 = 끝 56575 (대조 중 운영 쓰기 없음) |

새 표는 운영에 없으므로 저장소는 메모리 판(같은 `BankScopeStore` 꼴)으로 갈아 끼웠다. 저장소 SQL 자체는 아래 §7.3 · §7.5 에서
로컬 PostgreSQL 로 쟀다.

### 7.3 시간

리드 Mac → 운영(왕복 약 25 ~ 37ms), 따뜻한 쪽, 중앙값(최소 ~ 최대):

| 요청 | 옛 길 | 새 길 |
| --- | ---: | ---: |
| 학년 목록(첫 화면) | **1,162ms** (1,152 ~ 1,373, 5회) | **153ms** (151 ~ 165, 10회 — 저장소 왕복 둘을 운영에 실제로 보내 흉내) · 109ms(메모리 저장소) |
| 학년 → 대단원(16학년) | 356ms (217 ~ 3,015, 20회 · 학년 목록 포함) | 164ms (163 ~ 167, 저장소 왕복 흉내) |
| 고른 단원 scope-counts(266가지) | 203ms (166 ~ 639) | 62ms (60 ~ 438) |
| 바뀐 단원이 «전부»일 때(최악 — 처음 세기 전과 같은 일) | — | curriculum 251ms · scope 183ms (옛 길과 같은 급) |

저장소 읽기 SQL(`bankScopeReadSql`) 자체 — 로컬 PostgreSQL 17.12, 운영 크기(단원 360 · 문항류 8,861 · 표 약 1.2MB),
`shared_buffers` 256MB:

| | 서버 재시작 직후(공유 버퍼 빔) | 따뜻함 |
| --- | ---: | ---: |
| 단원 칸 전부(학년 목록) | 1.7ms | 1.5ms |
| 9단원 + 문항류(고른 단원) | 1.1ms | 1.0ms |
| 전부 + 문항류 | 12.1ms | 10.5ms |

**차가운 DB**: 운영의 캐시는 비울 수 없어 운영의 차가운 값은 재지 못했다. 대신 새 길이 읽는 것을 셌다 — 표지가 없으면
`problem` 표를 **한 줄도 읽지 않는다**(PGlite 시험이 SQL 을 잡아 확인). 읽는 것은 `bank_scope_*`(약 1.2MB) · `unit`(735행) ·
상태 확인 한 줄이다. 옛 길의 30초는 491MB 문항 표(heap 캐시 적중 64%)의 흩어진 읽기에서 났고, 새 길에는 그 읽기가 없다.
그래서 «차가워도 1초 안팎»은 «작은 표 몇 개를 읽는 시간 + 왕복»으로 보며, 재시작 직후 로컬 값(2ms 미만)이 그 근거다.
표지가 있는 단원이 있으면 그 단원만 좁혀 센다(운영 10단원 단원+문항류 셈 252ms — §1.2).

### 7.4 쓰기 비용

로컬 PostgreSQL 17.12 에 **마이그레이션 사슬 전부**(이번 것 포함, 파일마다 한 거래)를 적용하고 `EXPLAIN ANALYZE` 로 트리거별
시간을 쟀다(세 번씩):

| 쓰기 | 문장 전체 | 새 트리거(`bank_scope_*`) | 비교 — 기존 `problem_bank_revision_*` | 비교 — 행 트리거 `problem_code_assign` |
| --- | ---: | ---: | ---: | ---: |
| 한 문장 5,000행 INSERT(20단원) | 115 ~ 125ms | **0.65 ~ 0.69ms** | 0.60ms | 54ms |
| 한 문장 5,000행 UPDATE | 143 ~ 178ms | **1.07 ~ 1.86ms** | 0.95 ~ 1.03ms | — |
| 한 줄 INSERT | 1.6 ~ 4.2ms | 0.17 ~ 0.22ms | 0.18 ~ 0.20ms | — |

표지 줄 수 = 문장마다 «바뀐 단원 수»(5,000행 · 20단원 한 문장 → 20줄). 표지는 잠그는 줄이 없다(덧붙이기만 — 기존 은행 판
트리거는 한 줄을 고쳐 모든 쓰기가 거기서 줄을 선다).

### 7.5 실제 PostgreSQL 에서 본 겹침(로컬 17.12)

PGlite 는 연결이 하나라 못 보는 것을 로컬 PostgreSQL(같은 마이그레이션 사슬) · CLI `--apply`(로컬 DB) 로 봤다:

- **새로 고치기 둘**: 다른 세션이 같은 advisory 자물쇠를 쥔 동안 → `{"status":"busy"}`(72ms, 쓰기 없음).
- **번호는 앞인데 확정은 뒤인 표지**: 세션 W 가 단원 A 를 고치고(표지 A#913 · 미확정) 잠자는 동안, 다른 세션이 단원 X 표지
  X#914 를 확정 → 새로 고치기가 X 만 보고 `id <= 914` 를 지움 → W 확정 뒤 **A#913 이 남아 있다**(RepeatableRead 의 DELETE 는
  스냅숏에 안 보이는 줄을 못 지운다) → 다음 새로 고치기가 A 를 세고 `clean`.
- 문항 쓰기끼리는 기존 은행 판 트리거의 한 줄 때문에 이미 줄을 선다(W 가 열려 있는 동안 다른 INSERT 가 13초 기다림 — 이번
  바뀜 아님).
- **스스로 남기는 표지**: 새로 고치기 · 표지 단원의 산 셈이 형식 미계산 행(`actual_format IS NULL`)을 만나면 같은 거래에서
  형식을 채워 쓴다(`persistMissingFormats` — 지금도 있는 길) → 그 UPDATE 가 표지를 남긴다. 저장값은 그 형식으로 센 것이라
  틀린 수는 아니고, 다음 새로 고치기가 그 단원을 한 번 더 세면 멎는다(채운 형식은 다시 안 쓴다 — 로컬에서 3만 행 형식 채움 →
  두 번째에 649줄 소화 → 세 번째 `clean`). 운영은 형식 미계산이 44행뿐이라 드물다.

### 7.6 돌린 시험

모두 `npx vitest run --maxWorkers=2 <파일 목록>`(전체 시험 아님):

- 새 시험: `bankScopeCountsPglite`(22) · `bankScopeCountsCron`(상태 넷 · 503/401 · `vercel.json` · `maxDuration`).
- 바꾼 길의 기존 시험(최종 코드): bankReadiness · builderSpeedMeasure · builderSpeedParity · builderSpeedPgliteParity ·
  examBuilderConditions · examBuilderFamilyRule · examBuilderReplace · lectureCheckExclusion · questionBankProjection ·
  studioBankReadinessRoutes · unifiedBankAvailability · unifiedBankCurriculum · unifiedBankFilters · unifiedBankPickerDemand ·
  unifiedBankSource · bankReadFingerprint · bankReadRevision · MathExamBuilder · textbookEngineOnlyPicker · vercelCrons ·
  errorLogRouteCoverage · proxyErrorLog · reasoningAdoptionPglite · choiceStockG5AdoptionPglite · textbookAcademyFreeze
  → **26파일 통과 · 1 건너뜀, 347건 통과 · 2 건너뜀.**
- 마이그레이션 목록을 훑는 시험 6파일(textbookSqlStatements · englishSchemaVersionDraft · lectureWatchEvidenceApplier ·
  problemNoBareTexApplier · problemRasterFigureLockApplier · sourceMaterialMigration) → 62건 통과.
- `schema.prisma` 를 읽는 시험 7파일 → 63건 통과.
- `npm run type-check` 통과 · 바꾼 파일 eslint 통과.

## 8. 못 잰 것 · 여쭐 것

- **운영의 차가운 값**: 운영 캐시를 비울 수 없어 못 쟀다(§7.3 의 근거로 갈음). 적용 · 배포 뒤 Vercel 기록에서 학년 목록 요청의
  시간을 보면 된다.
- **운영 다중 연결의 실제 경합**: 로컬 PostgreSQL 로 차례를 쟀다(§7.5). 운영 부하 아래의 cron · `after` · 요청 겹침은 안 쟀다.
- **cron 의 실제 시간**: 운영 드라이런(읽기 전용)으로 범위 전체 셈 2.0초 · 표지 단원만이면 더 작다. 쓰기(바꿔 넣기 2천 줄 단위)는
  로컬에서만 봤다(전부 다시 세기 20단원 1.6초 · 단원만 0.1초).
- 여쭐 것: ⑴ 마이그레이션 적용과 처음 세기(`--apply`)를 리드가 할지 — 코드가 먼저 나가도 옛 길이라 차례는 자유롭다(§6.1)
  ⑵ 5분 cron 하나를 더 두는 것(이미 cron 이 여럿 — `vercel.json`)이 괜찮은지 — 빼도 `after` 가 새로 고치나 한가한 때 표지가
  쌓인다.
