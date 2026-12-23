# 엔진 문항 승인 표 — 공유 DB 미적용

지금은 고등 엔진 문항의 출제 자격을 코드의 정확 목록(`highEngineEntries.json`, `highItemEntries.json`)으로 정한다. 문항이 늘면 목록이 질의문에 그대로 실려 느려지므로, 5천 행을 넘기기 전에 DB 표로 옮긴다. 2026-12-23 현재 3,699행이고 다음 두 묶음까지 들어오면 최대 4,749행이다.

| 무엇 | 어디 |
|---|---|
| 표와 트리거 | `prisma/migrations/20261223120000_problem_engine_approval/migration.sql` |
| 되돌리기 | 이 폴더의 `rollback.sql` |
| 공개한 명부의 지문 | `src/lib/problem/engineApprovalManifests.ts` (`OPEN_MANIFESTS`) |
| 자격 조건 | `src/lib/problem/engineProvenance.ts` (`engineProvenanceFromApprovals`) |
| 채우기, 전수 비교 | `scripts/qa/engine-approval/backfill.ts`, `compare.ts` |
| 측정 | 같은 폴더의 `scale.ts`, `trigger-cost.ts`, `concurrency.ts` |

## 설계

- `problem_engine_approval` 한 행이 문항 하나의 승인이다. 명부 지문(`manifest_sha`)과 행 지문(`row_digest`)을 함께 적는다.
- 승인은 «우리 엔진이 만든 그 문항»이라는 출처다. 옛 목록과 같이 검수 대기인 문항도 승인할 수 있고, 출제에 나가는지는 검수 상태와 잠금이 따로 정한다.
- 넣을 때 트리거가 외부 키, 유형 키, 차시, 난이도, 형식, 실제 형식, 출처, 엔진 근거를 문항과 견준다. 다르면 거절한다. 본문 지문은 DB 가 다시 계산하지 못하므로 채우는 도구가 문항을 잡아 둔 채 견준다.
- 승인은 고치지 못한다. 문항의 본문, 정답, 해설, 그림, 차시, 난이도, 형식, 출처가 바뀌면 트리거가 승인을 지운다. 검수 상태, 잠금, 묶음 열쇠, 형식 캐시를 바꾸는 것으로는 지워지지 않는다.
- 코드에는 문항 목록 대신 공개한 명부의 지문만 둔다. 표에 있어도 지문이 배포되지 않았으면 출제되지 않으므로 «저장 → 배포 → 공개» 차례가 유지된다.
- 어느 쪽으로 읽는지는 `ENGINE_APPROVAL_TABLE` 이 정한다. 정확히 `on` 일 때만 표를 읽고, 기본은 지금까지의 목록이다. 그래서 코드를 먼저 합쳐도 조회가 바뀌지 않는다.
- 옛 목록은 본문만 고친 문항을 계속 내보내지만 표는 내보내지 않는다. 의도한 차이이고, 있으면 `compare.ts` 가 문항 ID 로 짚는다.

## 측정

2026-12-23, PGlite, 저장소의 마이그레이션을 모두 올린 DB, 문항 60,000행. 시간은 세 번 잰 가운데 값이고 이 기계의 값이다. 운영 값이 아니다.

| 자격 있는 행 | 읽는 곳 | 질의문 | 인자 | 한 차시(SQL) | 한 차시(Prisma) | 은행 전체(SQL) |
|---|---|---|---|---|---|---|
| 3,699 (지금) | 목록 | 555KB | 5,423 | 26ms | 613ms | 639ms |
| 3,699 | 표 | 118KB | 990 | 11ms | 41ms | 106ms |
| 5,000 | 목록 | 709KB | 6,983 | 31ms | 946ms | 825ms |
| 5,000 | 표 | 118KB | 990 | 11ms | 44ms | 110ms |
| 10,000 | 목록 | 1,306KB | 12,983 | 52ms | 2,942ms | 1,570ms |
| 10,000 | 표 | 118KB | 990 | 12ms | 43ms | 108ms |
| 30,000 | 목록 | 3,694KB | 36,983 | 137ms | 실행 못 함 | 4,343ms |
| 30,000 | 표 | 118KB | 990 | 14ms | 44ms | 113ms |

- 30,000행을 목록으로 두면 인자가 한도 32,767을 넘어 Prisma 엔진이 멈춘다.
- 표로 바꾼 뒤 남는 118KB 는 초등·중등 재고 목록이고 고등 문항 수와 무관하다.
- 승인 20,000행을 500행씩 넣는 데 0.6초였다. 행 지문을 다시 만드는 시간은 들지 않은 값이다.

거두는 트리거의 비용(문항 8,000행, 그중 승인 4,000행):

| 쓰기 | 트리거 없음 | 행마다(채택) | 문장마다 |
|---|---|---|---|
| 승인 4,000행의 해설 | 579ms | 658ms | 655ms |
| 한 행을 여섯 번 고친 연결에서 같은 쓰기 | 616ms | 656ms | **8,364ms** |
| 승인 4,000행의 검수 상태 | 517ms | 497ms | 522ms |
| 문항 8,000행의 형식 판 | 1,129ms | 1,056ms | 1,088ms |

문장마다 도는 방식은 한 행 수정에 맞춘 실행 계획이 연결에 남으면 대량 수정이 열 배 넘게 느려져 쓰지 않았다.

로컬 PostgreSQL 17에서 채우기와 네 연결의 수정을 15초 겹쳤다. 승인 42,181번, 수정 41,583번에 교착과 오류가 0건이었다. 승인을 넣는 동안 그 문항을 시험지에 담는 외래 키 확인은 기다리지 않고, 그 문항을 고치는 거래는 기다린다.

## 운영 적용 차례

앞 단계의 확인 값이 맞을 때만 다음으로 간다. 4단계까지는 화면과 출제가 바뀌지 않는다.

```bash
T="npx tsx --conditions=react-server --env-file=<운영 .env> scripts/qa/engine-approval"
```

1. **DB 적용.** 문항 적재나 대량 수정이 없을 때 한다. `lock_timeout` 을 3초로 두고 한 거래로 적용한다(`ALLOW_SHARED_IMPORT=1 npx tsx --env-file=<운영 .env> scripts/qa/engine-approval/apply-migration.ts --apply` — 이력 기록과 아래 확인까지 같은 거래에서 한다). 표를 만들고 트리거를 거는 동안 `problem` 의 쓰기가 기다린다. 제한에 걸리면 아무것도 남지 않으니 다시 한다.
   - 확인: `SELECT count(*) FROM problem_engine_approval` 이 0. `SELECT tgname FROM pg_trigger WHERE tgname LIKE '%problem_engine_approval%' AND NOT tgisinternal` 이 5개. 표의 RLS 가 켜져 있고 `anon`, `authenticated` 의 권한이 없다.
2. **코드 배포.** `ENGINE_APPROVAL_TABLE` 은 넣지 않는다.
   - 확인: 배포가 Ready 이고, 문제은행과 교재 만들기의 공통수학1 문항 수가 배포 전과 같다.
3. **채우기.** `$T/backfill.ts --source recovery`, 다음에 `--source items` 를 드라이런으로 돌린다.
   - 확인: `ready` 가 849와 2,850, `missing` 과 `faults` 가 0, `open` 이 `true`. 그 사이 명부가 커졌으면 `ready` 는 새 명부의 행 수다.
   - 쓰기: `ALLOW_SHARED_IMPORT=1 $T/backfill.ts --source <이름> --out <보관 폴더> --manifest-sha <드라이런이 낸 지문> --apply`
   - 확인: `left` 가 0. 드라이런을 다시 돌려 `ready` 가 0, `existing` 이 전부.
   - `faults` 가 있으면 그 문항이 왜 바뀌었는지부터 본다. `--leave-out` 으로 빼면 표로 바꾼 뒤 출제되지 않는다.
4. **전수 비교.** `$T/compare.ts <결과.json>` (읽기 전용 거래).
   - 확인: `same` 이 `true`, `high` 와 `listed` 가 같고, `closed` 가 비어 있다. 하나라도 다르면 멈춘다.
5. **전환.** 운영 환경 변수에 `ENGINE_APPROVAL_TABLE=on` 을 넣고 다시 배포한다. 환경 변수는 새 배포부터 읽힌다.
   - 바로 `ENGINE_APPROVAL_TABLE=on ALLOW_SHARED_IMPORT=1 npx tsx --conditions=react-server --env-file=<운영 .env> scripts/db/refresh-bank-scope-counts.ts --apply` 로 미리 센 수를 새로 센다. **`ENGINE_APPROVAL_TABLE` 을 빼면 옛 조건으로 세어 소용이 없다.** 자격 조건이 바뀌면 저장된 수를 쓰지 않으므로, 새로 셀 때까지 범위 불러오기가 느리다. 5분 cron 도 센다.
   - 확인: 배포가 Ready, 공통수학1 문항 수가 전환 전과 같다, 교재와 시험지를 하나씩 만들어 본다, 오류 기록에 `problem_engine_approval` 이 없다.
6. **지켜본 뒤 목록 걷기.** 적어도 한 번의 적재와 공개를 새 방식으로 마친 다음 따로 정한다. 그 전까지 두 JSON 을 지우지 않는다. 목록이 있어야 아래의 되돌리기가 된다.

### 전환한 뒤 새 차시를 공개하는 차례

1. 검수 대기로 저장한다(`high-items/adoption/run.ts`).
2. `backfill.ts --source items` 로 승인 표에 넣는다. 먼저 승인된 행은 그때의 지문으로 남고 새 행에만 새 지문이 붙는다.
3. 새 명부의 지문을 `OPEN_MANIFESTS` 에 **더해** 배포한다. 옛 지문은 지우지 않는다. 되돌릴 수 있게 `highItemEntries.json` 도 전처럼 갱신한다.
4. 묶음을 공개한다. `ENGINE_APPROVAL_TABLE=on` 을 준 채 공개 명령을 돌리면 표에 없거나 지문이 없는 묶음은 멈춘다. 이 값은 명령을 돌리는 쪽의 코드와 환경을 보므로, 3의 배포가 끝났는지는 사람이 확인한다.

`OPEN_MANIFESTS` 에 지금 목록의 지문이 빠지면 `engineProvenanceSql.test.ts` 가 멈춘다. **다음 두 묶음을 합칠 때도 지문을 더해야 한다.**

## 되돌리기

| 어디까지 갔나 | 되돌리는 법 |
|---|---|
| 5단계 뒤 문제가 있다 | `ENGINE_APPROVAL_TABLE` 을 걷고 다시 배포한다. DB 는 그대로 둔다. `ENGINE_APPROVAL_TABLE` 없이 미리 센 수를 다시 센다 |
| 3단계의 승인이 잘못됐다 | `approvals.ndjson` 에 적힌 `problemId` 의 승인만 지운다. 문항은 바뀌지 않는다 |
| 표를 없앤다 | 위의 첫 줄을 마치고 배포를 확인한 뒤, 승인을 내보내고 비운 다음 `psql -1 -v ON_ERROR_STOP=1 -f rollback.sql` |

`rollback.sql` 은 승인 기록이 남아 있으면 아무것도 바꾸지 않고 멈춘다. 도는 동안 문항의 읽기와 쓰기가 모두 기다리므로 `lock_timeout` 을 짧게 둔다. 표를 없앤 뒤에는 이 마이그레이션이 든 코드로 `prisma migrate deploy` 를 돌리면 다시 생긴다.

## 재지 않은 것

- 운영 Postgres 의 실행 계획, 실제 시간, 마이그레이션이 잠금을 쥐는 시간.
- 운영의 3,699행이 명부의 지문과 지금도 같은지. 3단계 드라이런이 처음 답한다.
- 전환 직후 미리 센 수를 새로 세는 데 걸리는 시간.
