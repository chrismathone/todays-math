**막을 것 0 · 고칠 것 5 · 병합 가능** (고칠 것 1·2 는 병합 뒤 곧바로, 3 은 둘째 판을 싣기 전에)

# 강의 확인 문제 은행 적재 · 일반 출제 제외 — 독립 검수 · 2026-12-13

검수 대상: 워크트리 `lecture-checks-bank`(기준 main `cef50b244` + 미커밋 28파일 · 새 파일 9) · 구현 보고 [lecture-checks-bank-20261213.md](lecture-checks-bank-20261213.md).
검수자는 구현하지 않았다. 코드 · 시험 · 문서는 고치지 않았고, 재현물은 모두 저장소 밖 임시 폴더에서 돌렸다. 공유 · 운영 DB 에는 붙지 않았다 — 쓴 DB 는 PGlite(기존 시험)와 임시로 띄운 **격리 PostgreSQL 17**(스키마는 `prisma db push`, 끝나고 지움)뿐이다. 유료 API · 그림 업로드 · 커밋 없음.

## 한눈에

| 물음 | 답 | 근거 |
| --- | --- | --- |
| 강의 행이 일반 출제에 나갈 수 있나 | **아니다.** 적재 행은 `pool='private'` 이라 공용 풀 조건이 있는 모든 진입점에서 이미 빠지고, 새 판정은 «공용으로 잘못 풀린 경우»·«변형»의 두 번째 벽이다. 풀 조건이 없는 진입점은 «오늘의 개념» 강의 연결(의도된 소비자)과 원장 전용 `/dev` 측정 화면뿐이다 | §1 진입점 전수 표 |
| 새 판정이 강의 행만 가르나 | **그렇다.** 실제 Prisma(ORM) · 원시 SQL(`NON_LECTURE_PROBLEM_SQL`) · 개수 SQL(`questionPredicateSql`) 세 길을 같은 15행에 돌려 **세 결과가 같고**, 일반 잠금 · 교과서 · 대문자/비슷한 접두 행은 남았다 | §2 |
| 성능 | 은행 **전체 개수**가 느려진다. ORM 경로 5.4 → 22.8 ms(×4), 원시 개수 SQL 114.7 → 128.2 ms(+12%). 원인은 부모 조건이 문항 표 **전체를 한 번 더 훑는** 것 | §3 · 고칠 것 1 |
| 배포 스크립트 리팩터 | **동작이 같다.** 기준판 · 새 판에 같은 깨진 영수증 26가지를 넣어 결과(오류 문구 · 지운 파일 수)가 글자까지 같았다 | §4 |
| 적재기 안전 | 기본 드라이런 · 허용값 + `--apply` 없이는 DB 쓰기 없음 · 새 행만 INSERT · 한 트랜잭션 · 실패 시 전부 취소 · 승인 검사 — 모두 확인. 다만 **둘째 판을 실으면 옛 판 행이 남고 «오늘의 개념»이 그 강의를 통째로 비운다** | §5 · 고칠 것 3 |
| 시험이 무는가 | 제외 변이 36개 중 **26 잡힘 · 10 생존**(앞 Codex 검수자의 28 중 10 생존과 같은 경향). 적재기 변이 11개 중 7 잡힘 · 4 생존(그중 3은 겹친 가드라 실제 빈틈 아님) | §6 · 고칠 것 2 |
| 기존 빨강 | `problemActualFormatReader` 지문 불일치는 **기준 main 에도 있다.** 처음 깨진 커밋 `4aeeab94e`(12-09) · 의존 15파일을 마지막으로 바꾼 커밋 `cd2960ab6`(12-13) | §7 |

---

## §1 진입점 전수 표

방법: `src/` 에서 `problem.(findMany|findFirst|findUnique|count|groupBy|aggregate)` · `FROM/JOIN problem` · `public.problem` 을 읽는 파일 55개(시험 제외)를 모두 열어, 각 질의의 조건에 공용 풀(`pool='shared'`) 또는 출제 자격이 걸려 있는지 보았다. 문항 표를 아예 읽지 않는 기능도 표에 넣었다.

- «원본» = 적재된 강의 행(`private` · `direct_use_allowed=false`).
- «풀린 행» = 누가 손으로 `pool` 을 `shared` 로 바꾼 강의 행, 또는 강의 행의 변형(문항류 계승 · 부모 연결). **지금 코드에는 `private → shared` 로 바꾸는 길이 없고**(전수 grep — `pool` 을 쓰는 UPDATE 0, 계약의 `pool` 은 목록 필터와 새 문항 생성뿐), 강의 행을 변형하는 길은 새 문지기가 막으므로 «풀린 행»은 DB 를 손으로 고쳐야만 생긴다.

| # | 진입점 | 읽는 곳 | 조건 | 원본 | 풀린 행 | 비고 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 일일 · 확인 테스트 출제 `POST /api/tests/generate` · 매일 자동 초안(`generateDraftTest`) · 출제 엔진 | `findEligibleProblems.ts` · `generator/selectProblems.ts` | `problemEligibleWhere()` → 이제 `generalBankWhere()` 포함 | 풀로 막힘 | **새 판정으로 막힘** | 시험 있음 |
| 2 | 진도 가용성 · 초안 용량 | `daily/teachableBoundary.ts` · `tests/draftCapacity.ts` | `eligibleProblemsWhere` | 풀 | 새 판정 | |
| 3 | 복습 · 재시도 · 한 문항 바꾸기 | `tests/retryCandidates.ts` · `planTestRetry.ts` · `replaceTestProblem.ts` · `api/tests/daily-review` | 자격 / `generalBankWhere` | 풀 | 새 판정 | 시험 있음 |
| 4 | 문제은행 목록 · 개수 `GET /api/problems` | `api/problems/route.ts` · `questionCountSql.ts` · `questionQueries.ts` · `bankSourceAvailability.ts` · `bankSourceCounts.ts` | `generalBankWhere` | 풀 | 새 판정 | 시험 있음 |
| 5 | 은행 «보유 수» 집계 | `problem/questionHeldSourceSql.ts` | `pool` 만 | 풀 | **섞임(수만)** | 출제가 아니라 표시 수. 풀린 행이 있을 때만 |
| 6 | 문항 상세 · 수정 `GET/PATCH /api/problems/[id]` | `api/problems/[id]/route.ts` · `ownership.ts` | `requireAccessibleProblem`(풀) | 풀 | **보이고 고칠 수 있음** | 출제 아님. 풀린 행일 때만 |
| 7 | 검수 대기열 `/review` · `/api/review/queue` | `review/queues.ts` | `problemVisibleWhere` | 풀 | **보임** | 출제 아님. 풀린 행일 때만 |
| 8 | 통합 은행 · AI 문제 제작(스튜디오) · 검수 상태별 목록 · 상세 | `unifiedPreview.ts` · `unifiedBankSelection.ts` · `api/studio/problems` | `generalBankWhere` | 풀 | 새 판정 | 시험 있음(검수 상태별 목록 분기는 변이 생존 — §6) |
| 9 | 바구니 담기 · 바구니 → 시험지 | `api/basket/route.ts` · `api/basket/test/route.ts` | 새 판정 + `problemIneligibleReason` | 풀 | 새 판정 | 시험 있음 |
| 10 | 시험지 초안 → 반 발행 | `examPublication/server.ts` | 새 판정 + 자격 | 풀 | 새 판정 | 트랜잭션 안 재검사는 변이 생존(앞 검사가 먼저 막음) |
| 11 | 변형 미리보기 · 채택 | `problem/transformOrigin.ts` | `requireAccessibleProblem` + 새 판정 | 풀 | 새 판정 | 시험 있음 |
| 12 | 예상 시험지 | `predictor/generatePredictedPaper.ts` | `problemEligibleWhere` | 풀 | 새 판정 | |
| 13 | 교재 일반 후보 · 직접 담기 · 원고 재담기 · 연결 · 재발행 · 자동 교재 | `textbook/server/items.ts` · `quickCreate*.ts` · `reissue.ts` · `itemLink.ts` · `itemRegister.ts` · `generator/textbookSlots.ts` | `NON_LECTURE_PROBLEM_SQL` + 자격 | 풀 | 새 판정 | 시험 있음(PGlite) |
| 14 | 학생 수학 SRS 코스 은행 | `math-srs/courseBank.ts` | `problemEligibleWhere` | 풀 | 새 판정 | |
| 15 | 수학 온톨로지 | `math-ontology/sources/database.ts` | `problemEligibleWhere` | 풀 | 새 판정 | |
| 16 | 사용 표지 · 출처 참조 | `usageLabels/load.ts` · `problem/sourceReference.ts` | 풀 · `directUseAllowed` | 풀 | 표시만 | |
| 17 | **오늘의 개념 «강의와 함께 풀기»** | `concept/lectureLinks.ts` | **`private`·`manual`·잠금 행을 일부러 읽는다** | **나온다 — 의도** | 나온다 | 교사·관리 화면, 출제 아님. 고칠 것 3 과 맞물림 |
| 18 | `/dev` 측정 화면(인쇄 지면 · 표본 · 높이 맞춤 · 손상 · 기출 인쇄) | `app/dev/*/page.tsx` | 원장 전용(`devPageVisible`) · `directUseAllowed=true` 또는 id/시험 목록 | 안 나옴(잠금) | — | |
| 19 | 가져오기 스크립트 경로 | `import/schoolTextbook/designatedSlotLocks.ts` · `import/syncExamMetadata.ts` | 교과서 · 기출만 | — | — | 범위 밖 |
| 20 | 학생 기억 학습(fading) · 개념 카드 · 개념 백지 · 수학 오락실 · 단계별 풀이 · 기출분석 · 에이와 연동 | `src/lib/fading/` · `concept-blank/bank` 등 | **문항 표를 읽지 않는다**(코드 은행 · 별도 표) | — | — | grep 0 |
| 21 | 성적표 · 채점 · HWP/PDF 내보내기 · 인쇄 | `test_problem` · 확정 스냅숏 | 이미 출제 관문을 지난 문항만 | — | — | |

결론: **실제로 강의 원본이 학생 · 일반 출제 지면에 나가는 길은 없다.** «풀린 행»일 때도 출제 · 담기 · 교재 · 변형은 새 판정이 막고, 남는 것은 상세 · 검수 대기열 · 보유 수(5 · 6 · 7)라는 **교사 쪽 보기**뿐이다. 이것은 막을 일이 아니라 고칠 것 4 의 «풀린 행이 생기지 않게»로 다룬다.

`direct_use_allowed=false` · `private` 만으로 이미 막히는 곳: 1 ~ 16 전부(풀 조건), 18(잠금 조건). 새 판정이 **실제로 필요한** 곳: 풀린 행 · 변형을 가정할 때의 1 ~ 15. 즉 새 판정은 지금 데이터에서는 이중 벽이고, 그 값은 «누가 풀을 풀어도 버틴다»에 있다.

## §2 새 판정의 정확성 — 실제 Prisma 로 대조

기존 시험은 `nonLectureProblemWhere()` 를 **실제 Prisma 로 한 번도 돌리지 않는다**. API 시험은 시험용 가짜(`src/mocks/prismaTestDouble.ts` — 이번에 `originProblem` 관계를 손으로 더함), PGlite 시험은 제품의 개수 SQL 번역기(`questionPredicateSql`)와 시험 도우미의 번역기(`builderSpeedPglite.ts` — 이번에 더함)로 돌린다. 셋 다 «Prisma 가 만들 SQL»을 흉내 낸 것이다. 그래서 격리 PostgreSQL 에 15행을 넣고 실제 `@prisma/client` 로 대조했다(재현물 `scratchpad/prismaCheck.mts`).

| 행 | 꼴 | ORM | 원시 SQL | 개수 SQL | 기대 |
| --- | --- | --- | --- | --- | --- |
| P01 | 일반 · 키 NULL | 남음 | 남음 | 남음 | 남음 |
| P02 | 일반 · 키 있음 | 남음 | 남음 | 남음 | 남음 |
| P03 | 강의 원본(둘 다 `lecture:`) | 빠짐 | 빠짐 | 빠짐 | 빠짐 |
| P04 | 풀린 강의(외부 키만) | 빠짐 | 빠짐 | 빠짐 | 빠짐 |
| P05 | 문항류 계승 변형 | 빠짐 | 빠짐 | 빠짐 | 빠짐 |
| P06 | 부모가 강의(둘 다) | 빠짐 | 빠짐 | 빠짐 | 빠짐 |
| P07 | 부모가 일반(키 NULL) | 남음 | 남음 | 남음 | 남음 |
| P08 | 부모가 외부 키만 강의 | 빠짐 | 빠짐 | 빠짐 | 빠짐 |
| P09 | 교과서류 키 | 남음 | 남음 | 남음 | 남음 |
| P10 | **일반 잠금**(`direct_use_allowed=false`) | 남음 | 남음 | 남음 | 남음(자격에서만 빠짐) |
| P11 | 부모가 문항류만 강의 | 빠짐 | 빠짐 | 빠짐 | 빠짐 |
| P13 · P14 | `Lecture:` · `lectureX:` | 남음 | 남음 | 남음 | 남음 |
| P15 | **손자**(부모의 부모가 강의) | 남음 | 남음 | 남음 | 남음 — 아래 참고 |

- 세 길이 **행 단위로 같다**. NULL 키 · NULL 부모에서 3값 논리로 일반 행이 빠지는 일은 없다(Prisma 가 만든 SQL 에 `"j0"."id" IS NOT NULL` 이 들어가 있음을 질의 기록으로 확인).
- 개수 SQL 과 목록 SQL 은 같은 Prisma 조건 객체(`generalBankWhere`)를 각각 번역하므로 같은 조건이다(`questionCountSql.ts:82` 의 `originProblem` 분기가 Prisma 의 관계 필터와 같은 뜻으로 번역됨을 위 표로 확인).
- 손자(P15)는 판정 밖이다. 지금은 생길 길이 없다 — 변형 문지기(`transformOrigin.ts:13`)가 «부모가 강의인 행»의 변형을 막기 때문이다. 기록만 남긴다.
- 출처 접두사 `lecture:` 를 쓰는 다른 코드는 없다(`'lecture:'` grep — `lectureCheck.ts` · `lectureLinks.ts` 뿐, 다른 가져오기의 `external_id` 는 `reasoning:` · `tb-retry-v1:` 등). **운영 DB 에 이미 `lecture:` 행이 있는지는 재지 못했다**(공유 DB 금지) — 리드가 배포 전에 아래 한 줄로 0 을 확인한다.

```sql
SELECT count(*) FROM problem WHERE external_id LIKE 'lecture:%' OR family_key LIKE 'lecture:%';
```

## §3 성능

격리 PostgreSQL 에 6만 행(변형 10% · 강의 400행 · 본문 약 1.7 KB 로 넓혀 표 118 MB)을 넣고 15회 중앙값을 쟀다(재현물 `scratchpad/perf.mts` · `perf2.mts`).

| 질의 | 기준(`pool` 만) | 새 조건 | 차 |
| --- | ---: | ---: | --- |
| 원시 개수 SQL — 은행 전체(`questionPredicateSql`) | 114.7 ms | 128.2 ms | +12% |
| 원시 개수 SQL — 출제 자격 전체 | 113.2 ms | 117.2 ms | +4% |
| ORM `count` — 은행 전체(`generalBankWhere`) | 5.4 ms | 22.8 ms | **×4.2** |
| ORM `count` — 출제 자격 전체 | 10.2 ms | 17.1 ms | ×1.7 |
| ORM `count` — 한 단원 | 0.1 ms | 0.5 ms | 작음 |

실행 계획:
- 원시 SQL: `Hash Anti Join` — 부모 쪽이 **문항 표 전체 Seq Scan**(6만 행을 훑어 강의 404행만 남김). 이것이 앞 검수자가 본 «부모 조건이 두 번 평가되는 구간»이다 — 같은 표를 바깥에서 한 번, 부모로 또 한 번 훑는다.
- ORM: Prisma 가 `LEFT JOIN problem j0 ON j0.id = origin_problem_id` 를 만든다. 부모 조건이 `NOT (… AND j0.id IS NOT NULL)` 꼴이라 조인 앞에서 거를 수 없어 **6만 행 전체로 해시를 짓는다**(`Parallel Hash … rows=20138 loops=3`).
- 부분 색인 `CREATE INDEX … ON problem(id) WHERE external_id LIKE 'lecture:%' OR family_key LIKE 'lecture:%'` 를 넣어 보면 원시 SQL 의 부모 쪽이 `Bitmap Index Scan`(404행)으로 바뀌어 차가 거의 사라진다. ORM 의 LEFT JOIN 꼴에는 듣지 않는다.

앞 Codex 검수자의 수치(전체 개수 중앙값 약 108 → 145 ms, 출처 가용 75 → 99 ms)는 내 원시 SQL 수치(+12%)보다 크다. 그의 데이터가 운영 모양에 더 가깝다면(더 넓은 행 · 다른 색인) 그쪽이 맞을 수 있다. **첫 쪽 조회 수(6회)는 변하지 않았다** — `bankFirstCallSql.test.ts` 의 변경은 PGlite 표 정의에 `external_id` · `origin_problem_id` 두 칸을 더한 것뿐이고(시험 72행), 질의 수 단정은 그대로다. 이 시험 파일은 통과한다.

판정: **고칠 것 1**(막을 것 아님). 절대값은 수십 ms 이고 기능은 맞다. 다만 은행 첫 화면 · 출처 가용 집계는 매번 도는 질의라 그대로 두면 안 된다.

## §4 배포 스크립트 리팩터 — 기준판과 견줌

`excludeVerifiedFigures` 의 영수증 검사를 `readVerifiedFigureManifest()`(`scripts/storage/shared-figures.mjs:306`)로 옮겼다. 줄 단위로 보면 검사 아홉 가지(schemaVersion · status · manifestSha256 · sourceCommit · count · totalBytes · publicBaseUrl · verifiedAt · `cdnBaseUrl === expectedBase`)가 모두 남아 있고, 마지막 하나만 바깥(`prepare-shared-figures.mjs:62`)에서 **같은 문구**로 따로 검사한다.

실행 대조: `cef50b244` 의 두 파일과 작업본의 두 파일을 임시 폴더에 나란히 두고, 같은 가짜 저장소에 깨진 영수증 · 목록 26가지를 넣어 `excludeVerifiedFigures` 를 돌렸다(재현물 `scratchpad/fig/harness.mjs`).

- 경우: 정상 · schemaVersion 2/«"1"» · status dry-run/없음 · manifestSha256 다름 · sourceCommit 다름/없음 · count 2/0/«"1"» · totalBytes 0/«"11"» · publicBaseUrl 끝 `/`/없음 · verifiedAt 깨짐/없음 · target 없음/http/다른 버킷 · 영수증 JSON 깨짐/없음 · 목록 머리 깨짐/JSON 깨짐 · CDN 주소 다름/없음.
- 결과: **26가지 모두 두 판의 출력이 글자까지 같다**(`diff` 0). 정상만 파일 1개를 지우고 나머지는 모두 거절하며 파일을 남긴다.
- 기존 node 시험 39개: 작업본에서 39/39 통과(`TMPDIR` 을 실제 경로로 둘 때). 기본 `/var/folders` 에서는 CLI 시험 6개가 심볼릭 링크 검사에 걸려 실패하는데, 이것은 바뀌지 않은 `shared-figures-cli.mjs` 쪽의 환경 문제다(구현 보고도 같은 말을 했다).

판정: 동작 동일. 운영 빌드가 그림 없이 나갈 위험은 이 리팩터로 늘지 않았다.

## §5 적재기 안전

직접 실행(DB 연결 정보 없이 · `DATABASE_URL` 를 지우고):

| 실행 | 결과 |
| --- | --- |
| 인자 없음 | 원천 130편 · 400문항 점검 후 «DB 미지정으로 대조 생략» — DB 에 붙지 않음 |
| `--apply` | «ALLOW_SHARED_IMPORT=1 이 필요합니다»로 멈춤 |
| `--prepare-figures` | «--apply 도 필요합니다»로 멈춤 |
| 모르는 인자 | 멈춤(`strict: true`) |
| `ALLOW_SHARED_IMPORT=1 --apply` | «독립 검수자와 같은 판에 대한 승인이 필요합니다»로 멈춤(원천 130편 모두 `needs-independent-review`) |
| 정본에 없는 강의의 승인 기록 | 멈춤 |

코드로 확인한 것(`scripts/import/lectureChecks/load.ts`):
- DB 쓰기는 `INSERT` 한 문장뿐(`load.ts:184`), `UPDATE` · `DELETE` 없음. 같은 키가 이미 있으면 건너뛰고, 내용이 다르면 멈춘다(`compareBank` 와 `verifySourceLinks` 가 겹쳐 검사).
- 한 트랜잭션(`db.transaction` · Prisma 대화형 트랜잭션 60초 상한 — `sqlAdapter.ts:43`), 적용 때만 `FOR SHARE` 로 차시 · 기존 행을 잡는다. INSERT 뒤 다시 대조해 어긋나면 전부 취소(PGlite 시험 «400건도 모두 되돌린다»).
- 행 값: `source=manual` · `pool=private` · `direct_use_allowed=false` · `review_status=approved` · `solution_source=original` · `user_id=NULL`(`projection.ts:247-256`). 원천 400문항의 `externalId` 가 모두 `lecture:<강의 ID>:<순번>:<판 해시 앞 24자>`, 문항 `id` 가 `lecture:<강의 ID>:<순번>` 임을 따로 셌다(어긋남 0).
- 같은 판 재실행은 «신규 0 · 건너뜀 400»(구현 보고의 PGlite 결과를 시험으로 재확인 — 통과).

빈틈 둘:
- **둘째 판을 실으면(고칠 것 3)** — 적재기는 정확한 `external_id` 로만 기존 행을 찾는다(`load.ts:137`). 판이 바뀌면 열쇠의 해시가 바뀌므로 같은 강의의 옛 판 행을 모른 채 400행을 **더** 넣는다. 그러면 «오늘의 개념»의 `loadLectureLinks` 가 한 강의에 판이 둘인 것을 보고 그 강의의 확인 문제를 **통째로 비운다**(`concept/lectureLinks.ts:139` `versions.size !== 1 → continue`). 옛 행은 `private` 라 출제에는 안 나가지만, 교재 고정 단계에서 «어느 판을 고정하나»가 모호해진다.
- **접두사를 적재기가 스스로 확인하지 않는다(고칠 것 5)** — `external_id` 는 원천 JSON 의 값을 그대로 쓴다(`projection.ts:247`). 지금 원천은 모두 맞지만, 원천 생성기(`extract-checks.mjs:565`)의 꼴이 바뀌면 `lecture:` 없이 실려 제외 표지가 사라진다. 접두 문자열도 세 곳에 따로 박혀 있다(`lectureCheck.ts:4` · `lectureLinks.ts:34` · `:115`).

## §6 시험이 무는가 — 변이

저장소를 임시 폴더에 복제하고(APFS 복제 · `node_modules` 는 연결), 한 번에 한 줄씩 바꿔 `lectureCheckExclusion` · `lectureChecksLoad` · `textbookFrozenSources` 세 파일을 돌렸다(재현물 `scratchpad/mutants.py` · `runmut.py`). 원본 상태에서 세 파일 49개 모두 통과.

**제외 변이 36개 — 26 잡힘 · 10 생존**

| 생존 변이 | 위치 | 왜 살았나 | 위험 |
| --- | --- | --- | --- |
| 부모의 외부 키 갈래 삭제 | `lectureCheck.ts:28` | 시험의 부모 행이 **두 표지를 다 가짐** — 다른 갈래가 잡음 | 낮음(적재기가 늘 둘 다 씀). 그래도 시험이 «두 표지가 같이 있어야 한다»를 지키지 않는다 |
| 부모의 문항류 갈래 삭제 | `lectureCheck.ts:29` | 같음 | 같음 |
| 원시 SQL 부모 문항류 갈래 삭제 | `lectureCheck.ts:44` | 같음 | 같음 |
| 변형 대표(001) 재검사 삭제 | `transformOrigin.ts:43-44` | 대표가 강의인데 요청 행은 아닌 사례가 시험에 없음 | 낮음(같은 문항류이면 요청 행도 강의) |
| 문항 메타 읽기 `generalBankWhere` → 풀만 | `questionQueries.ts:120` · `:147` | 강의 원본이 `private` 라 풀만으로도 빠짐 · 풀린 행 사례 없음 | 낮음 |
| 형식 선택 검증 `generalBankWhere` → 풀만 | `questionQueries.ts:214` | 같음 | 낮음 |
| 발행 트랜잭션 안 재검사 삭제 | `examPublication/server.ts:239` | 앞 검사(`:164`)가 먼저 막음 | 경주 가드 — 시험하기 어려움, 그대로 둬도 됨 |
| 교재 갈래 목록 `NON_LECTURE` 삭제 | `quickCreate/indexes.ts:90` | 갈래 이름만 나옴 · 뒤 단계가 거름 | 낮음 |
| 자동 교재 단계 후보 `NON_LECTURE` 삭제 | `quickCreate/problemStages.ts:120` | 뒤의 `loadProblemRows`(`items.ts:108`)가 다시 거름 | 낮음(겹친 가드) |
| 검수 상태별 통합 목록 → 풀만 | `unifiedPreview.ts:178` | 시험의 «검수 상태별 목록»이 이 갈래를 풀린 행으로 치지 않음 | **중간** — 구현 보고는 «검수 상태별 은행 목록»을 시험했다고 썼다 |

앞 검수자의 «부모의 두 표지 중 하나씩 지워도 통과»를 재현했다. 판정: 고칠 것 2(시험 보강). 생존 열 개 가운데 실제로 제품이 새는 것은 없다 — 모두 앞뒤의 다른 가드가 막거나 `private` 가 막는다.

**적재기 변이 11개 — 7 잡힘 · 4 생존**

잡힘: 허용값 검사 삭제 · 승인 검사 삭제 · `pool=shared` · `direct_use_allowed=true` · 문항류 꼴 변경 · 승인 판 지문 검사 삭제 · 중복 승인 검사 삭제.
생존: INSERT 뒤 재대조 삭제 · 삽입 건수 검사 삭제 · `compareBank` 의 같은 키 내용 대조 삭제 — 셋 모두 `verifySourceLinks`(`source.ts:131-157`) 또는 서로가 같은 것을 다시 검사하는 **겹친 가드**라 빈틈이 아니다. 넷째 «원천에 이미 승인이 있는데 별첨 승인이 다르면 거절»(`source.ts:45-49`)은 원천 130편이 모두 미승인이라 지금 데이터로는 닿지 않는 갈래다 — 시험에 한 사례를 넣을 만하다.

## §7 기존 빨강 — `problemActualFormatReader.test.ts`

`formatRuleVersion()`(`scripts/db/problem-actual-format.ts:30`)이 해시하는 의존 15파일을 **git 블롭으로** 커밋마다 다시 계산했다(작업본 파일을 읽지 않음 · 재현물 `scratchpad/fmtver.mjs`).

| 커밋 | 날짜 | 바꾼 파일 | 계산값 | 선언값 `ACTUAL_FORMAT_VERSION` |
| --- | --- | --- | --- | --- |
| `52f88b6b5` | 12-07 | `actualFormat.ts`(판을 0abe 로) | `0abe8076…` | `0abe8076…` **일치** |
| `4aeeab94e` | 12-09 | `math/displayWidth.ts` | `7b9f497b…` | `0abe8076…` **처음 불일치** |
| `cd2960ab6` | 12-13 | `problem/provenance.ts` | `c4bd8943…` | `0abe8076…` 불일치 |
| `cef50b244`(기준) | 12-13 | — | `c4bd8943…` | `0abe8076…` 불일치 |

작업본의 계산값도 `c4bd8943…` 로 기준과 같다. **이번 작업과 무관한 기존 빨강이다.** 처음 깬 것은 `4aeeab94e`(«순환소수 점 표기와 분수 줄 겹침 보정»), 마지막으로 의존 파일을 바꾼 것은 `cd2960ab6`. 판을 올리면 DB 의 `actual_format_version` 다시 채우기가 따라와야 하므로(`actualFormat.ts:4-5`) 이 가지에서 고치지 않는 편이 맞다.

---

## 고칠 것

### 1. 부모 조건이 문항 표 전체를 한 번 더 훑는다 (성능)

- 근거: `src/lib/problem/lectureCheck.ts:23-33`(ORM) · `:42-45`(원시 SQL) · `src/lib/problem/questionCountSql.ts:82-91`. 수치 §3.
- 재현: `scratchpad/perf.mts` · `perf2.mts`(격리 PostgreSQL 6만 행).
- 제안(둘 중 하나):
  - (가) **목록 · 개수 같은 대량 질의에서는 부모 조건을 빼고**, 한 문항씩 들어오는 관문(변형 · 담기 · 발행 · 재담기 · 교재 연결)에만 남긴다. 강의 행의 변형은 변형 문지기가 이미 막으므로(`transformOrigin.ts`) 대량 질의의 부모 조건은 «DB 를 손으로 고친 경우»만 지킨다. 대신 «부모가 강의인 행 0»을 재는 점검 한 줄을 운영 점검에 둔다.
  - (나) 부분 색인 `problem(id) WHERE external_id LIKE 'lecture:%' OR family_key LIKE 'lecture:%'` 를 마이그레이션으로 더하고(DB 먼저 · 코드 나중), ORM 쪽은 `originProblemId: null` 갈래를 먼저 두는 꼴로 바꿔 전체 해시를 피한다. 원시 SQL 은 이것으로 차가 사라짐을 확인했다. ORM 은 다시 재야 한다.
  - 어느 쪽이든 운영 모양에서 첫 쪽 · 전체 개수 · 출처 가용 세 질의를 다시 잰다.

### 2. 시험이 부모 표지 하나씩 · 몇 갈래를 물지 않는다

- 근거 §6 생존 10개.
- 제안: 시험 행에 **부모가 외부 키만 강의 · 문항류만 강의**인 변형 두 행을 더한다(지금 `child` 의 부모 `original` 은 둘 다 가짐 — `lectureCheckExclusion.test.ts:114-117`). «검수 상태별 통합 목록»(`unifiedPreview.ts:178`)과 문항 메타 · 형식 선택(`questionQueries.ts:120` · `:147` · `:214`)에 풀린 행(`lifted`) 사례를 넣는다. 그리고 **실제 Prisma 로 도는 시험 하나**를 둔다 — 지금은 가짜 둘과 번역기 하나로만 판정이 시험된다(§2). PGlite 를 Prisma 어댑터로 붙이거나, 최소한 Prisma 가 만든 SQL 을 PGlite 에 그대로 돌리는 꼴로.

### 3. 둘째 판을 실으면 옛 판이 남고 «오늘의 개념»이 그 강의를 비운다 — 둘째 판을 싣기 전에

- 근거: `scripts/import/lectureChecks/load.ts:137`(정확한 키로만 대조) · `src/lib/concept/lectureLinks.ts:139`.
- 재현: 원천의 `editionRevision` 이 바뀌면 `external_id` 의 끝 24자가 바뀐다(`extract-checks.mjs:565`). 적재기는 옛 400행을 모른 채 새 400행을 넣고, `loadLectureLinks` 는 판 둘을 보고 그 강의를 결과에서 뺀다.
- 제안: 드라이런이 `lecture:<강의 ID>:` 접두로 **같은 강의의 다른 판 행 수**를 세어 보이고, 적용은 그것이 0 이 아니면 멈춘다(또는 «판 교체» 절차를 따로 정한다 — 옛 행을 지우지 않는 원칙과 교재 고정 판의 관계는 다음 단계의 결정이다). 지금 판 하나만 싣는 동안에는 문제가 없다.

### 4. «풀린 행»이 생기지 않게 지키는 점검이 없다

- 근거: §1 표 5 · 6 · 7 — 강의 행의 `pool` 이 `shared` 로 바뀌면 상세 · 수정 · 검수 대기열 · 보유 수에 나온다. 출제는 새 판정이 막는다.
- 제안: `PATCH /api/problems/[id]`(`api/problems/[id]/route.ts`)와 검수 동작이 `lecture:` 행을 고치지 못하게 하거나, DB 에 `CHECK (NOT (external_id LIKE 'lecture:%' AND pool = 'shared'))` 같은 제약을 둔다(DB 먼저). 운영 점검 SQL 한 줄로도 된다.

### 5. 적재기가 `lecture:` 접두를 스스로 확인하지 않는다 · 접두 문자열이 세 곳에 있다

- 근거: `scripts/import/lectureChecks/projection.ts:247-248` · `src/lib/problem/lectureCheck.ts:4` · `src/lib/concept/lectureLinks.ts:34` · `:115`.
- 제안: 투영에서 `external_id === LECTURE_CHECK_PREFIX + 강의 ID + ":" + 순번 + ":" + 판 해시 앞 24자` 를 `requireValid` 로 확인하고, `lectureLinks.ts` 도 같은 상수를 쓴다.

## 참고(고칠 것 아님)

- **변형 대표의 동작이 바뀌었다.** 예전 변형 라우트는 대표(001)를 `findUnique` 로 **풀 확인 없이** 읽었다(`cef50b244:src/app/api/problems/transform/route.ts`). 이제는 `requireAccessibleProblem` 을 거쳐, 대표가 `private` 이면 403/404 로 거절한다(`transformOrigin.ts:41-43`). 강의 행을 막는 데 필요한 변화이고 옛 동작이 오히려 샜던 것이지만, «002 는 공용 · 001 은 비공개»인 문항류가 있으면 그 변형이 막힌다. 운영에서 그런 문항류 수를 한 번 세 볼 만하다.
- `problemIneligibleCode` 의 `externalId` · `familyKey` · `originProblem` 은 **선택 칸**이다(`problemEligibility.ts:57-63`). 이 칸을 `select` 하지 않은 호출(`questionProjection.ts:17` 의 `QUESTION_CANDIDATE_SELECT`, `examPublication/server.ts:241-248` 등)은 조용히 «강의 아님»으로 판정한다. 지금은 모두 앞의 `where` 가 먼저 걸러 안전하지만, 칸을 필수로 바꾸면 새 호출이 빠뜨릴 때 타입 검사가 운다.
- `snapshotFromProblem.ts` 에서 `unsafeSvgReason` 을 새 파일로 옮긴 것은 글자 그대로의 이동이다(본문 비교 일치 · 옛 경로 재수출 유지 — `snapshotFromProblem.ts:100`).
- 원천 130편 모두 미승인 · 보기 SVG 6장 운영 목록 미등록은 구현 보고가 적은 그대로다. 적용은 리드의 승인 기록 · 그림 업로드 뒤에만 가능하다(§5 실행으로 확인).

## 실행 기록

- 관련 Vitest 5파일(`lectureCheckExclusion` · `lectureChecksLoad` · `textbookFrozenSources` · `bankFirstCallSql` · `unifiedBankRow`) 57/57 통과(`--maxWorkers=2` · `PYTHON_BIN=/opt/homebrew/bin/python3` — 없으면 macOS 기본 python 3.9 로 그림 렌더가 실패한다).
- node 시험(`prepare-shared-figures` · `shared-figures`) 39/39 통과(`TMPDIR` 실제 경로).
- 격리 PostgreSQL 은 검수 끝에 내렸고 임시 복제본과 함께 지웠다. 재현 스크립트는 세션 임시 폴더(`/private/tmp/claude-501/s/012307140366/scratchpad/`)에 있다 — 재부팅 때 지워질 수 있다.
