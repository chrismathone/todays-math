# 공통수학1 보강 260행을 시험지 만들기에 여는 순서

2026-12-26 운영 읽기 전용 점검을 마쳤다. 운영 적용과 배포는 총괄이 맡는다.

| 적재일(한국) | 적재 원장 | 행 |
| --- | --- | ---: |
| 12월 25일 | `engine-load-gap4-high-20261225.json` | 92 |
| 12월 26일 | `engine-load-six-c1-high-20261226.json`부터 c5까지 | 168 |
| 합계 | 8차시 11유형 130쌍, 객관식과 단답형 각 130행 | 260 |

원장 여섯 개는 이 보고서와 같은 폴더에 있다. `scripts/qa/reports/high-gap-common1/manifest.json.gz`를 풀어 얻은 JSON의 SHA-256은 `906a8b8843df5e6ed0db7d98ae047ba82b2b5baf86de66ca2f3e743ef698ef63`이다. 공통수학1 회복 849행에 이 260행을 더하면 승인 대상은 1,109행이다. 다섯 과목의 두 명부는 그대로 둔다.

## 읽기 전용 점검

`common1/build.ts`가 원장의 외부 ID로 엔진을 다시 돌려 보기·발문·답·해설·그림·메타데이터를 만들었다. 두 형식의 짝을 증명하고 형식을 계산한 뒤 원장의 문항 ID와 운영 문항의 행 지문을 대조했다. 260행 일치, 차이 0행이다. 운영에서 읽는 도구는 `readOnly`로 거래를 열어 `SET TRANSACTION READ ONLY`를 실행하고 설정을 확인한다.

| 검사 | 넣을 행 | 기존 | 없는 행 | 다른 행 |
| --- | ---: | ---: | ---: | ---: |
| 첫 점검 때 형식 채우기 | 260 | 0 | 0 | 0 |
| 첫 점검 때 승인 표 | 0 | 0 | 0 | 260 |
| 다시 읽은 뒤 형식 채우기 | 0 | 260 | 0 | 0 |
| 다시 읽은 뒤 승인 표 | 260 | 0 | 0 | 0 |

첫 점검 때 형식·규칙 판·입력 지문이 비어 있어 승인 드라이런은 260행 전부에서 형식 규칙의 판과 행 지문 차이를 보고했다. 세 값을 메모리에서 계산해 행 지문을 다시 대조하니 260행이 일치했다. 마지막 읽기에서 운영에 세 값이 모두 채워진 것을 확인했다. 형식 도구가 채울 행은 0개이고 승인 표에 넣을 행은 260개다. 이 명부의 엔진 문항은 0개다. 작업자는 운영에서 읽기 전용 거래만 실행했다.

## 총괄이 실행할 순서

저장소 루트에서 실행한다. 아래 쓰기 명령은 총괄이 운영 반영을 결정한 뒤에 쓴다. 기록 폴더는 접근을 제한한 영구 저장소에 보관한다. 각 단계의 수나 지문이 다르면 다음 단계로 넘어가기 전에 원인을 확인한다.

```sh
set -a
. /Users/bagsoseon/orca/todays-math/.env
set +a
out="$(mktemp -d ./gap1-20261226.XXXXXXXX)"
sha=906a8b8843df5e6ed0db7d98ae047ba82b2b5baf86de66ca2f3e743ef698ef63
run() { node_modules/.bin/tsx --conditions=react-server "$@"; }
fill() { run scripts/qa/high-gap-audit/open/fill-format.ts --list gap1 "$@"; }
approve() { run scripts/qa/engine-approval/backfill.ts --source gap1 "$@"; }
check() { run scripts/qa/high-gap-audit/common1/build.ts; }
```

### 1. 형식 채우기

`check`에서 260행과 위 지문, 차이 0, 엔진 0을 확인한다. `fill`에서 채울 행 0개와 누락·차이 0개를 확인한다. 한 거래에서 원장 ID와 전체 행 지문을 다시 확인하고 실제 형식 세 칸만 채운다. 쓰기 전 값을 `format-before.ndjson`에 남긴다.

```sh
check
fill
# 마지막 점검 때는 전부 채워져 있었다. 비어 있는 시점으로 복구한 경우에만 아래 명령으로 채운다.
# ALLOW_SHARED_IMPORT=1 fill --out "$out" --manifest-sha "$sha" --apply
fill
```

다시 읽으면 쓸 행은 0개다.

### 2. 승인 표 채우기

`ready=260`, `missing=0`, `faults=0`, `existing=0`을 확인하고 쓴다. 다시 읽으면 `existing=260`, `ready=0`이다. `approvals.ndjson`과 형식 기록을 함께 보관한다.

```sh
approve
ALLOW_SHARED_IMPORT=1 approve --out "$out" --manifest-sha "$sha" --apply
approve
```

### 3. 공개

총괄이 최신 main과 합쳐 검사한 뒤 `src/lib/problem/engineApprovalManifests.ts`의 새 지문이 든 코드를 기존 배포 절차로 공개한다. 운영의 `ENGINE_APPROVAL_TABLE=on`에서 승인 표와 공개 지문이 함께 있어야 시험지 만들기가 이 260행을 엔진 문항으로 고른다. 되돌리기용 정확 목록에는 이 260행이 없다.

### 4. 확인

```sh
fill
approve
check
```

형식 잔여 0, 승인 260, 누락·차이 0, 엔진 260을 확인한다. `check`의 엔진 수와 승인 도구의 `open`은 실행한 코드 기준이다. 배포 완료 뒤 시험지 만들기에서 공통수학1의 ‘나머지와 인수정리(2)’와 ‘제한된 범위에서 항상 성립하는 이차부등식’에서 보강 문항이 선택되는지 본다.

### 5. 되돌리기

우선 새 지문 한 항목을 `OPEN_MANIFESTS`에서 빼고 다시 배포한다. 승인 표의 행은 보존되므로 다시 공개할 때 지문을 재등록할 수 있다. 이 260행을 승인 표에서도 거둘 때는 총괄이 해당 지문과 원장의 문항 ID를 확인하고 아래 거래를 실행한다. 이 거래는 260행이 전부 승인된 경우에 쓴다.

```sql
BEGIN;
SET LOCAL lock_timeout = '3s';
DO $$
DECLARE n integer;
BEGIN
  DELETE FROM public.problem_engine_approval
  WHERE manifest_sha = '906a8b8843df5e6ed0db7d98ae047ba82b2b5baf86de66ca2f3e743ef698ef63';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 260 THEN RAISE EXCEPTION '승인 수가 260과 다르다. %행', n; END IF;
END $$;
COMMIT;
```

최종 점검 때 이미 채워져 있던 260행은 형식을 그대로 보존한다. 이번 명령으로 형식을 쓴 기록이 있을 때 형식까지 원복할 경우 `format-before.ndjson`의 `entries`를 문항 ID로 대조한다. 현재 형식 세 값이 기록의 `after`와 모두 같고 승인이 없는 행만 `before`로 되돌린다. 형식 채우기는 세 칸이 모두 NULL인 행만 쓴다. 쓰기 전 기록에는 거래가 취소된 시도도 남을 수 있다.


## 시험 기록

- 저장소 시험은 적재 계획을 엔진으로 펼친 뒤 공통수학1만 고른다. 처음 적재한 840행은 회복 명부에서 승인한 문항과 교체 기록으로 대조한다. 보강 260행은 적재 원장과 공개 명부로 대조한다. 새 계획에 승인 근거가 빠지면 파일 이름과 누락 수, 외부 ID 예시가 나온다.
- PGlite에서 형식 채우기 260행, 재실행 0행, 승인 표 채우기 260행, 재실행 0행을 확인했다. 승인 직전과 공개 지문을 뺀 상태에서 각각 엔진 0행, 공개 뒤 260행이다. 해설과 기존 형식이 다른 경우 쓰기가 중단됐다.
- 관련 시험 파일 43개 중 41개 통과. 기존 `highItemsX1Pglite`의 공개·회수 목록 비교 두 건과 `bankScopeCountsPglite`가 실패했다. 후자는 제한 시간을 120초로 늘려도 16건이 실패했다. 새 시험과 앞 두 명부 시험은 재검사에서도 통과했다.
- 타입 검사는 기존 `descriptiveUnifiedPrint.test.tsx` 1건, `reasoningPrint.test.tsx` 6건이 남았다.
