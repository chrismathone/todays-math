고칠 것 5 중 닫음 5 · 남음 0

# 강의 확인 문제 적재 독립 검수 반영 · 2026-12-13

[독립 검수](lecture-checks-bank-review-20261213.md)의 다섯 항목을 리드 결정대로 반영했다. DB 열·제약·색인·마이그레이션 변경은 없다. 격리 PostgreSQL과 PGlite에서만 검증했다. 공유·운영 DB 접속, 그림 업로드, 유료 API 호출과 커밋은 하지 않았다.

## 1. 목록과 개수에서 부모 조회 제거

| 적용한 곳 | 바꾼 파일과 줄 | 확인한 시험과 결과 |
| --- | --- | --- |
| 대량 조회 | `src/lib/problem/lectureCheck.ts:16–36,42–45`, `src/lib/problemEligibility.ts:35–46`, `src/lib/problem/questionCountSql.ts:18,82` | `lectureCheckPrisma.test.ts:155` «대량 목록과 개수는 자기 표지 두 개만 검사하며 부모 표를 읽지 않는다» 통과. 실제 Prisma SQL과 개수 SQL에서 부모 참조가 사라졌다. |
| 일반 교재의 차시 수·가용 수·유형 색인·단계 후보와 후보 본문 | `src/lib/textbook/server/quickCreate.ts:121`, `quickCreate/availability.ts:64`, `quickCreate/indexes.ts:90`, `quickCreate/problemStages.ts:120–133`, `items.ts:106–116` | `lectureChecksLoad.test.ts:624` «자동 교재 단계·유형 색인·완성본에서 풀린 강의와 문항류 상속 변형까지 뺀다» 통과. 일반 문항 1건만 확정했다. |
| 직접 선택·재검증 | `src/lib/problem/questionQueries.ts:214`, `src/lib/bankReadiness.ts:47,109,119`, `src/lib/tests/planTestRetry.ts:81,121`, `src/lib/tests/selectionCurrent.ts:20`, `src/lib/unifiedPreview.ts:452`, `src/lib/problem/lectureCheck.ts:27–36,46–52` | `lectureCheckExclusion.test.ts:191,248` 인쇄 전 재검증과 부모의 한쪽 표지만 남은 변형 시험, `textbookFrozenSources.test.ts:245,587` 직접 담기·원고 재연결 시험 통과. |

공용 풀에서 행의 `external_id` 또는 `family_key`가 `lecture:`로 시작하면 목록에서도 제외한다. `transformOrigin.ts:13–22,31–36,56–59`가 강의 원본과 그 직접 자식의 변형을 막는다. 기존 담기·발행·재담기·연결에서도 선택한 ID는 직접 부모까지 본다.

기준판은 Prisma의 공용 풀 필터가 비공개 001을 숨겨 공용 002를 대표로 삼았다. **대표가 비공개인 문항류의 변형을 거절하는 것은 이번에 정한 새 원칙이다.** 첫 수정 때는 격리 PostgreSQL의 실제 앱 확장에서 공용 002가 비공개 대표로 옮겨 갈 때 404가 나왔다. [재확인 반영](#재확인-반영)에서 이 경우를 403과 전용 문구로 바꿨다.

**운영에서 확인할 한 문장**은 [audit.sql](../../../../scripts/import/lectureChecks/audit.sql)이다. 리드가 적재 전후에 실행한다. `scripts/import/lectureChecks/audit.sql:4–28`은 읽기 전용이며, `lectureCheckPrisma.test.ts:204` «운영 점검 한 문장으로 부모·풀린 행·여러 판·비공개 대표 문항류를 따로 센다»를 통과했다.

| 반환 열 | 세는 대상 | 정상 격리 자료 | 이상 사례를 섞은 격리 자료 |
| --- | --- | ---: | ---: |
| `lecture_rows` | 두 표지 중 하나라도 강의인 행 | 400 | 404 |
| `lecture_children` | 부모가 강의인 행 | 0 | 3 |
| `unlocked_lecture_rows` | 강의 행 중 비공개가 아니거나 직접 사용을 허용한 행 | 0 | 3 |
| `multi_edition_lectures` | 외부 키의 판이 둘 이상인 강의 수 | 0 | 0 |
| `private_main_shared_variant_families` | 같은 단원·문항류의 001이 비공개이고 002가 공용인 문항류 수 | 0 | 1 |

001과 002는 `src/lib/problem/familyMainProblem.ts`의 대표 선택대로 생성 시각과 ID 순으로 판정했다. 여러 판이 있는 강의 두 편을 추가한 별도 PGlite 시험에서는 `multi_edition_lectures = 2`였다. **부모만 강의이고 자기 표지를 모두 잃은 손상 행**은 대량 후보에 남을 수 있다. 운영 점검의 자식·풀린 행·여러 판 수는 각각 0을 확인한다. 마지막 열은 대표가 비공개여서 변형을 거절할 문항류의 규모다.

### 첫 쪽·전체 개수·출처 가용 성능

기준판 `cef50b244`, 독립 검수 당시 코드, 수정판에 같은 격리 PostgreSQL 17.12 자료를 사용했다. 앞선 검수의 `bench.sql`과 같은 중등 130차시 × 공용 600건에 승인 대역으로 적재한 비공개 강의 400건을 더했다. 총 78,400건 중 변형은 3,900건이다. 첫 단원 1개와 앞 8개 차시의 집계도 함께 쟀다. `work_mem=3500kB`, 질의당 병렬 작업자 최대 1, `force_custom_plan`으로 설정했다. 세 판의 실행 순서를 바꿔 세 묶음을 쟀다. 각 묶음에서 판마다 한 번 예열한 뒤 앱의 은행 읽기 캐시를 매회 비우며 다섯 번 실행했다. 아래 값은 판별 15회 중앙값이다.

| 실제 호출 | 기준판 ms | 수정 전 ms | 수정 후 ms | 수정 전 대비 | 조회 수 전→후 | 부모 조회를 포함한 문장 수 전→후 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 첫 쪽 `loadUnifiedBank` 문항 보기 | 147.32 | 150.93 | 145.35 | −3.7% | 6→6 | 4→0 |
| 전체 개수 `loadUnifiedBankBootstrap` | 121.77 | 168.41 | 122.20 | −27.4% | 3→3 | 1→0 |
| 출처 가용 `loadQuestionSourceAvailability` | 100.65 | 129.54 | 92.17 | −28.8% | 3→3 | 2→0 |
| 한 차시 `loadQuestionScopeCounts` | 16.13 | 16.26 | 14.68 | −9.7% | 2→2 | 1→0 |
| 여덟 차시 `loadQuestionScopeCounts` | 21.24 | 21.85 | 20.79 | −4.9% | 2→2 | 1→0 |

다섯 호출 모두 세 판의 응답 지문이 같았다. 첫 쪽과 전체 개수의 가용 문항은 각각 71,630건이다. 실제 Prisma가 실행한 문장을 수집해 부모 테이블을 다시 읽는지 확인했다.

### 독립 검수 §3의 개수 질의 재측정

별도 격리 DB에 검수 자료의 구성을 재현했다. 일반 60,000행 중 변형 6,000행, 본문 1,696바이트, 강의 400행과 경계 사례 14행을 합쳐 60,414행, 문항 표 117 MB다. 검수자의 기존 DB는 종료돼 재생성했으며, 세 판이 같은 자료를 읽었다. 각 값은 검수의 `perf.mts`·`perf2.mts`와 같은 질의의 15회 중앙값이다.

| 질의 | 기준판 ms | 수정 전 ms | 수정 후 ms | 수정 전 대비 |
| --- | ---: | ---: | ---: | ---: |
| 원시 개수 SQL · 전체 | 26.84 | 30.02 | 31.41 | +4.6% |
| 원시 개수 SQL · 출제 자격 | 29.13 | 33.53 | 36.46 | +8.7% |
| Prisma `count` · 전체 | 13.37 | 24.92 | 15.84 | −36.4% |
| Prisma `count` · 출제 자격 | 15.47 | 25.19 | 16.63 | −34.0% |
| Prisma `count` · 한 차시 | 0.60 | 1.43 | 0.94 | −34.3% |

이 자료에서도 다섯 질의 모두 부모 조회는 1→0이다. 원시 개수 두 질의의 중앙값은 각각 1.39 ms, 2.93 ms 늘었다. 두 구현의 수정 후 전체 60,010건, 출제 자격 60,009건은 일치했다. 수정 전보다 3건씩 많아진 이유는 검수용으로 넣은 부모 표지만 남은 세 행이다. 실측은 로컬 자료에 한정한다.

## 2. 생존 변이 10개 재실행

임시 복사본에서 `src/__tests__/api/lectureCheckExclusion.test.ts`, `src/__tests__/unit/lectureCheckPrisma.test.ts`, `src/__tests__/unit/lectureChecksLoad.test.ts`의 원상태 51개를 통과시킨 뒤 한 번에 조건 하나만 지웠다. 아래 표의 시험 줄은 이 세 파일 기준이다. **10개 중 잡음 10 · 생존 0**이다.

| 삭제하거나 약화한 조건 | 코드 위치 | 잡은 시험과 줄 |
| --- | --- | --- |
| Prisma 부모 외부 키 | `src/lib/problem/lectureCheck.ts:32` | `lectureCheckPrisma:145` 실제 Prisma와 교재 SQL, `lectureCheckExclusion:248` 외부 키만 강의인 부모 |
| Prisma 부모 문항류 | 같은 파일 33 | 같은 두 시험의 문항류만 강의인 부모 |
| 원시 SQL 부모 문항류 | 같은 파일 50 | `lectureCheckPrisma:145` 교재 SQL이 직접 부모 한쪽 표지만으로도 거절 |
| 변형 대표 재검사 | `src/lib/problem/transformOrigin.ts:58–59` | `lectureCheckExclusion:501` 대표만 강의인 공용 문항류의 미리보기·채택 거절 |
| 문항 메타를 풀 조건으로 축소 | `src/lib/problem/questionQueries.ts:120,147` | `lectureCheckExclusion:231` 같은 문항의 풀린 형식 제외. 묶음 사전 전달과 두 번째 조회 각각 검증 |
| 형식 선택을 풀 조건으로 축소 | 같은 파일 214 | `lectureCheckExclusion:248,279` 부모 한쪽 표지와 풀린 강의 형식의 검증 조회 차단 |
| 발행 트랜잭션 재검사 | `src/lib/examPublication/server.ts:239` | `lectureCheckExclusion:294` 앞 검사 직후 문항 표지가 바뀌면 재조회 0행·409 |
| 교재 유형 색인 조건 | `src/lib/textbook/server/quickCreate/indexes.ts:90` | `lectureChecksLoad:624` 문항을 넣지 않은 유형 색인에서 전용 유형 제외 |
| 자동 교재 단계 조건 | `src/lib/textbook/server/quickCreate/problemStages.ts:120` | `lectureChecksLoad:624` 재조회 전에 실제 단계 후보 ID가 일반 1건인지 확인 |
| 검수 상태별 통합 목록을 풀 조건으로 축소 | `src/lib/unifiedPreview.ts:178` | `lectureCheckExclusion:202` 검수 상태별 통합 목록·개수에서 풀린 강의 제외 |

**의도적으로 없앰** · 대량 조회에만 한정한 부모 외부 키·부모 문항류·원시 SQL 부모 문항류의 세 갈래다. 위 첫 세 변이는 남겨 둔 개별 관문에 적용했고, 교재 유형·단계의 두 변이는 현재 남은 자체 표지 조건 전체를 지웠다. 목록에 부모 조건을 되살린 역방향 변이도 `lectureCheckPrisma:155`에서 잡았다. 추가로 두 번째 메타 조회, 원천·별첨 승인 충돌, 부모의 자바스크립트 판정과 남은 바구니의 부모 읽기 삭제도 각각 잡았다.

실제 Prisma 6.19.3 시험은 `lectureCheckPrisma.test.ts:29–69`에서 PostgreSQL 엔진이 보낸 SQL과 인자를 PGlite에 그대로 넘긴다. 두 키가 모두 없는 일반 문항, 일반 잠금, 강의 원본, 두 표지 중 하나만 있는 원본과 그 자식, 대소문자·유사 접두, 손자를 포함해 15행을 확인했다. 부모 검사는 직계 한 단계다.

## 3. 같은 강의에 다른 판이 있으면 적용 중지

- `scripts/import/lectureChecks/source.ts:104`, `load.ts:130–144,196–206,222,269`에서 강의 ID 다음의 구분자까지 맞추고 외부 키의 판 지문 24자를 대조한다. 드라이런은 `otherEditionRows`와 «같은 강의의 다른 판 N행»을 보여 준다. 판이 없는 옛 행도 충돌로 센다. 적용 때 1행 이상이면 INSERT 전에 멈춘다. 판 교체나 삭제는 하지 않는다.
- `lectureChecksLoad.test.ts:410` «같은 강의의 다른 판만 행별로 세고 쓰기 전 멈춘다» 통과. 다른 판 2행과 판 없는 1행을 세고, ID 접두만 비슷한 강의와 같은 판의 다른 번호는 제외했다. 적용 시 쓰기 호출 0회였다.
- `lectureChecksLoad.test.ts:480` 전수 적재·되읽기·재실행 통과. 실제 격리 PostgreSQL에서도 드라이런 400건, 적용 400건, 재실행 신규 0건·건너뜀 400건·되읽기 400건이었다. 적용은 차시 ID 순으로 `FOR NO KEY UPDATE` 잠금을 잡는다. 두 연결에서 앞선 적재가 다른 판을 추가하는 중에 뒤의 적용을 시작해 잠금 대기와 선행 커밋 뒤 다른 판 1행 감지, 후행 쓰기 0회를 확인했다.

## 4. 교사·관리 경로의 수정 거절

| 경로 | 바꾼 파일과 줄 | 시험과 결과 |
| --- | --- | --- |
| 본문·답·풀 변경 시도와 삭제 | `src/app/api/problems/[id]/route.ts:102,145`, `src/lib/ownership.ts:166–174,185–206` | `lectureCheckExclusion.test.ts:335` 비공개 원본·외부 키만 강의·문항류만 강의 세 경우 통과 |
| 검수 승인·반려, 통과·판단 보류·신고 | `src/app/api/problems/[id]/review-status/route.ts:36`, `review/route.ts:40` | 같은 시험에서 403과 «강의 확인 문제는 여기서 고칠 수 없습니다.» 확인. 수정·삭제·검수 기록 쓰기 0회 |
| 비공개 원본이 공용 풀 경계에서 숨겨진 경우 | `src/lib/ownership.ts:166–174`, `src/mocks/prismaTestDouble.ts:3514` | `lectureCheckPrisma.test.ts:171` 수정 요청에서만 전용 문구와 403을 반환하고 조회·없는 ID는 404 유지 |
| 형식 캐시 자동 기록 | `src/lib/problem/actualFormatProjection.ts:50` | `problemActualFormatReader.test.ts:136` «공용으로 풀린 강의 행에는 형식 캐시도 쓰지 않는다» 통과 |

`src/app`과 `src/lib`의 기존 문항 행을 고치는 Prisma 수정·삭제와 원시 SQL을 대조했다. 풀을 바꾸는 별도 API는 없고 일반 수정 계약도 풀을 받지 않는다. 수정 거절은 본문 검증 전에 한다. 비공개 원본을 가린 경우에는 해당 ID의 강의 표지 유무만 확인한다.

## 5. 접두와 판 지문 검증

- `src/lib/problem/lectureCheck.ts:4`의 접두 상수를 `scripts/import/lectureChecks/projection.ts:276–285`와 `src/lib/concept/lectureLinks.ts:35,116`에서 함께 쓴다. 투영 결과의 외부 키에는 강의 ID·순번·판 지문 앞 24자, 문항류에는 같은 강의 ID·순번·판 지문 전체 64자가 일치해야 한다.
- `lectureChecksLoad.test.ts:300,315`의 잘못된 접두·순번·판 길이와 원천·별첨 승인자 충돌 시험이 통과했다. `conceptLectureLinks.test.ts:63,134`의 승인 발문 번호순 조회와 서로 다른 판·중복 번호 배제도 통과했다.

## 최종 확인과 리드가 할 일

- 관련 Vitest 34파일을 `--maxWorkers=2`로 실행했다. 448개 통과, 선택 실행 3개 생략, 기존 실패 1개다. 생략한 항목은 실제 PDF 생성 두 건과 미리보기 파일 출력 한 건이다.
- **기존 실패**는 `src/__tests__/unit/problemActualFormatReader.test.ts`의 `locks the release fingerprint and exact SQL/TS/backfill JSON bytes across all six inputs`다. 독립 검수 §7과 동일하게 기준판 `cef50b244`의 별도 복사본에서도 같은 형식 판 지문 불일치를 재현했다. 이 작업에서는 판 상수와 DB를 바꾸지 않았다.
- `npm run type-check`와 `git diff --check` 통과. 변경된 코드 52파일의 `npx eslint` 오류 0건, 기존 경고 6건이다. 원천 `extract-checks.mjs:371` 네 건, `player/player.js:1858` 한 건과 `quickCreate.ts:562` 한 건이다.
- 리드가 [1단계 실행 순서](lecture-checks-bank-20261213.md)에 따라 실제 검수 기록과 보기 그림 6장의 목록·영수증을 확인하고, [운영 점검](../../../../scripts/import/lectureChecks/audit.sql)과 대상 DB 드라이런을 실행한다. 다른 판이 있으면 판 교체 결정까지 적용을 보류한다.

## 재확인 반영

[재확인 §3](lecture-checks-bank-recheck-20261213.md)의 고칠 것 1을 닫았다. 리드는 12월 13일 운영에서 [audit.sql](../../../../scripts/import/lectureChecks/audit.sql)을 읽기 전용으로 실행해 `private_main_shared_variant_families = 0`을 확인했다. 이 작업에서는 운영 DB에 접속하지 않았다.

공용 문항에서 변형을 요청해도 대표 001이 비공개이면 미리보기와 채택 모두 **403 `FORBIDDEN`**과 **«이 문항류의 대표 문항이 비공개라 변형할 수 없습니다.»**를 돌려준다. `src/lib/problem/transformOrigin.ts:37–59`에서 같은 단원·문항류의 대표 판정에 `pool`을 추가했다. 대표의 본문을 읽기 전에 거절하고, 공용 대표의 본문에는 기존 접근 검사와 강의 출처 검사를 적용한다. `src/mocks/prismaTestDouble.ts:3502–3513`에도 같은 열을 추가했다.

| 확인한 경우 | 미리보기 | 채택 | 시험과 결과 |
| --- | --- | --- | --- |
| 비공개 일반 001 아래 공용 002·003 | 403과 사유 | 403과 사유 | `src/__tests__/api/lectureCheckExclusion.test.ts:540–610` 원본을 참조하는 002와 문항류로만 묶인 003 모두 통과. 변형 호출과 저장은 0회였다. |
| 비공개 일반 001 직접 요청 | 404 | 404 | 같은 파일 612–617. 비공개 문항을 직접 찾을 때의 동작은 그대로다. |
| 공용 001·002·003, 키 없는 일반 잠금 문항 | 200 | 201 | 같은 파일 619–643. 공용 문항류는 001, 키 없는 문항은 자신이 미리보기와 저장의 원본임을 확인했다. |
| 실제 대표 판정 SQL | 두 경로 공통 | 403과 사유 | `src/__tests__/unit/lectureCheckPrisma.test.ts:245–286` 격리 PGlite에서 대표 판정 SQL을 실행했다. 단건 조회는 공용 요청 문항 한 번뿐이었다. |
| 통합 문제은행 상세 모달 | 문구 일치 | 문구 일치 | `src/__tests__/components/BankView.filters.test.tsx:800–837` 변형하기와 채택분 저장 각각에 403 응답을 넣었다. 보이는 알림의 전체 글이 마침표까지 일치했다. |

`src/lib/problem/problemApi.ts:112–119,204–230`이 응답의 사유를 전달하고 `src/components/problem/ProblemTransformPanel.tsx:127–133,164–169,357–364`가 공통 알림에 표시한다. 화면 코드는 그대로 뒀다.

수정 전에는 공용 002·003의 API 시험과 PGlite 시험에서 404가 재현됐다. 수정 후 관련 Vitest 10파일 153개가 `--maxWorkers=2`로 모두 통과했다. `npm run type-check`와 `git diff --check`도 통과했다. 이번에 바꾼 코드 5파일의 ESLint 오류·경고는 0건이다. 이전 작업을 포함한 53파일은 오류 0건과 앞 절의 기존 경고 6건이다.
