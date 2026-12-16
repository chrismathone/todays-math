# 중등 서술형 문제 재고

## J20305 해가 특수한 연립방정식 · 응용

`m2-lesson-c-exception`은 이미 등록된 응용 서술형이다. 주어진 두 식의 계수와 상수를 비교하는 문형이며 16개 사례의 답은 해가 없음과 해가 무수히 많음 두 가지다. 상자 무게 문형은 기록에서 식을 세워 빠진 부품 개수와 상자 무게를 역으로 찾고, 보정한 뒤에도 낱개 무게를 정할 수 없는 까닭을 설명하게 한다. 같은 차시의 중등 RPM 적재기는 단답형과 객관식만 낸다.

검증 명령은 24개 수치 조합과 정답을 전수 확인하고, 시드 `20261216`으로 은행 보관 요청 한 건을 만든다. `.preview`에서 발문, 정답, 해설과 9점 채점 기준을 확인할 수 있다. 이 명령과 PGlite 재현은 로컬에서 실행된다.

```sh
node --conditions=react-server --import tsx scripts/qa/written-stock/verifyJ20305.ts > /tmp/j20305-preview.json
jq '.preview | {content, answer, solution, rubric}' /tmp/j20305-preview.json
WRITTEN_STOCK_ADOPTION_MANIFEST=/tmp/j20305-preview.json \
WRITTEN_STOCK_ADOPTION_PROOF=/tmp/j20305-adoption-dry-run.json \
npx vitest run src/__tests__/api/reasoningAdoptionPglite.test.ts -t 'J20305|replays the stock manifest'
```

배포본의 보관에는 원장 세션이 필요하다. 검수 화면에서 `.requests[0].expected[0]`의 차시, 난도와 발문을 대조하고, 보관된 행의 ID를 `PROBLEM_ID`로 지정하여 승인한다. 승인된 행이 운영 재고에 들어간다.

```sh
jq -ce '.requests[0].request' /tmp/j20305-preview.json > /tmp/j20305-adoption-request.json
curl --fail-with-body --cookie "$DIRECTOR_COOKIE_JAR" -H "Origin: $APP_ORIGIN" \
  -H 'Content-Type: application/json' --data-binary @/tmp/j20305-adoption-request.json \
  "$APP_ORIGIN/api/problems/reasoning/adopt"
curl --fail-with-body --cookie "$DIRECTOR_COOKIE_JAR" -H "Origin: $APP_ORIGIN" \
  -X PATCH -H 'Content-Type: application/json' --data '{"reviewStatus":"approved"}' \
  "$APP_ORIGIN/api/problems/$PROBLEM_ID/review-status"
```

## 공통 검토 절차

차시별 기본 · 응용 · 심화하 · 심화중 · 심화상에 각각 10문항을 목표로 잡는다. 기준 재고에는 앱의 공용 문제은행 출제 자격과 실제 서술형 판정을 통과한 문항을 넣는다. 기존 문항은 차시·난도 안에서 앱 문항 그룹과 숫자 정규화 발문으로 묶는다. 그림이 포함된 기존 문항은 자산이 같은 경우에 묶는다. 서로 다른 그림이 같은 수학적 관계를 표현하거나 표현이 아주 다른 문제는 기존 재고의 숫자 대조만으로 확인할 수 없다.

1. `.qa-artifacts/<배치 태그>/plan.json`에 후보를 적는다. 첫 배치의 계획을 복제하거나 앞 배치 항목을 그대로 두고 다음 후보를 뒤에 붙인다. 보존한 항목과 새 후보를 함께 넣으면 차시 안에서 난도와 문형 ID를 가로질러 대조한다. `cases <familyId>`로 현재 생성기의 유한한 사례와 풀이를 오프라인에서 볼 수 있다.
2. 각 항목에 고유 `ref`, 문형 ID, 0부터 시작하는 사례 번호, 주어진 관계·미지수·필요 추론, 별도 검산을 넣는다. `bankCues`는 이 세 축에 대응하는 정규식 세 묶음이다. 한 후보에서 세 묶음의 조건을 모두 만족하는 사례는 검토를 위해 보류한다. 숫자만 바꾼 사례에는 같은 구조를 기록한다. 문장이 비슷해도 관계나 미지수가 달라 별도 문항으로 남길 때는 `distinguish`에 먼저 등장한 후보의 `ref`와 판단 근거를 넣는다.
3. 출제 가능한 실문항과 대조할 때만 기존 환경 파일을 로드한다. `bank`는 확인된 PostgreSQL 읽기 전용 스냅샷에서 각 후보를 해당 차시의 모든 출제 가능 발문과 대조하며, 다른 난도와 형식도 포함한다. `bank-evidence.json`에는 셀 개수와 후보별 대조 횟수만 저장한다. 환경 파일과 DB 발문·답·DB 식별자는 산출물에 포함하지 않는다.
4. `review`는 은행 대조 결과를 재사용해 오프라인에서 `batch.json`을 다시 만든다. 별도 검산과 후보 간 구별 근거는 오프라인에서 수정할 수 있다. 후보나 차시 범위, 발문 또는 은행 검색 조건이 바뀌면 대조를 다시 실행한다. 검토본에서 채택한 후보와 남은 수를 확인한다.

```sh
node --conditions=react-server --import tsx scripts/qa/written-stock/run.ts cases reasoning-m1-lesson-c-bore
node --conditions=react-server --env-file=<existing-local-env> --import tsx scripts/qa/written-stock/run.ts bank .qa-artifacts/<batch-tag>
node --conditions=react-server --import tsx scripts/qa/written-stock/run.ts review .qa-artifacts/<batch-tag>
node --conditions=react-server --import tsx --test scripts/qa/written-stock/shape.test.ts
```

`bank-borderline`은 유사한 문장, 같은 발문에 붙은 그림, 또는 관계·미지수·추론 검토 신호다. 사람이 확인하기 전에는 재고에서 차감하지 않는다. 문장과 구조 단서는 다른 표현의 수학적 동치를 완전하게 판정할 수 없으므로 검토자는 발문과 풀이 구조를 함께 확인한다. `remaining`은 후보가 모두 검수를 통과할 때 이 배치의 기준 재고에서 추가로 필요한 수다. 운영에서 당장 필요한 수는 `before`다. 이 명령에는 등록이나 승인 동작이 없다.

## 중등 전체 생성기 대조

`expand.ts`는 중등 서술형을 내는 전체 등록부를 읽는다. 유한 생성기는 전 사례를, 표본 생성기는 선언된 시도 범위를 확인한다. 독립 풀이와 채점 근거를 검증한 사례만 은행과 대조한다. 결과가 바뀐 숫자 변형과 구조 차이가 확인되지 않은 같은 문형의 사례를 보류한다. 같은 문형에서 조건의 종류가 다르다는 근거가 있으면 `additionalRoles`에 사례별 근거를 기록한다.

이전 검토본을 기준으로 지정하면 기존 문항 ID가 이번 순증에 들어가지 않는다. `REVIEW.md`에서 난도별 누적 수, `DEFICITS.csv`에서 차시별 은행 재고·이전 확보·순증·누적·부족 수, `batch.json`에서 생성기별 순회 결과와 문항별 검토 신호·후속 설계를 볼 수 있다. 학년별 검토본의 풀이 문단은 번호를 붙이지 않는다. 문항 원본의 풀이는 계약 검증 뒤에 검토용 문단으로 출력한다.

```sh
node --conditions=react-server --env-file=<existing-local-env> --import tsx scripts/qa/written-stock/expand.ts bank .qa-artifacts/<next-tag> .qa-artifacts/<first-tag>
node --conditions=react-server --import tsx scripts/qa/written-stock/expand.ts review .qa-artifacts/<next-tag> .qa-artifacts/<first-tag>
node --conditions=react-server --env-file=<existing-local-env> --import tsx scripts/qa/written-stock/checkPrototypes.ts .qa-artifacts/<next-tag>
node --conditions=react-server --import tsx scripts/qa/written-stock/expand.ts review .qa-artifacts/<next-tag> .qa-artifacts/<first-tag>
```

새 문형 초안의 개별 대조는 `PROTOTYPES.md`와 `PROTOTYPES.json`에 남긴다. 마지막 오프라인 실행에서 은행과 누적 후보 대조를 통과한 초안만 순증의 새 문형 칸에 합산한다.

## 대표 문항 채택 드라이런과 부족 차시 새 문형

`adoptionManifest.ts`는 02의 확보 후보에서 학년별 대표 두 문항을 골라 기존 채택 계약의 요청을 만든다. 각 요청이 원래 문항 ID·내용 해시·차시를 되살리는지 확인한다. 매니페스트를 지정한 PGlite 검증은 기존 route handler의 권한, 검수 대기 저장, 재시도, 출제 조회를 메모리에서 실행한다.

```sh
node --conditions=react-server --import tsx scripts/qa/written-stock/adoptionManifest.ts <02-dir>/batch.json <03-dir>/ADOPTION-MANIFEST.json
WRITTEN_STOCK_ADOPTION_MANIFEST=<03-dir>/ADOPTION-MANIFEST.json \
WRITTEN_STOCK_ADOPTION_PROOF=<03-dir>/ADOPTION-DRY-RUN.json \
npx vitest run src/__tests__/api/reasoningAdoptionPglite.test.ts -t 'replays the stock manifest'
```

`checkPrototypes.ts`에 03 출력 폴더와 02 기준 폴더를 함께 전달하면 확보 후보가 0~1개인 심화하 차시의 `thinLessons.ts` 문항을 대조한다. 검산과 채점 계약을 통과한 완성 문항을 02의 같은 차시 후보, 이번 초안, 읽기 전용 문제은행과 비교한다. 결과는 `THIN-LESSONS.md`와 `THIN-LESSONS.json`에 남긴다.

```sh
node --conditions=react-server --env-file=<existing-local-env> --import tsx scripts/qa/written-stock/checkPrototypes.ts <03-dir> <02-dir>
```

[03 결과와 로컬 증거](../../../docs/reports/written-stock-20261214-03/README.md)

## 기존 채택 경로 전량 재현과 04 문형 대조

`adoptionAudit.ts`는 서술형 생성·채택 경로가 함께 사용하는 서비스 함수로 후보를 한 건씩 재현한다. 기존 HTTP 계약과 채택 준비 검사를 통과하고 내용 해시, 보관 ID, 학년·장·차시가 일치한 요청만 기록한다. 학년별로 최대 24건을 한 회차에 기록하고, 완료한 회차는 입력 지문과 후보 ID가 같으면 재사용한다. 중단 후 같은 명령으로 재개한다. 검토 자료나 레시피 검증 코드가 바뀌면 다른 출력 폴더를 사용한다. `INDEX.json`에 회차·합계·제외 사유를, 각 회차 JSON과 `DECISIONS.ndjson`에 선별 근거와 재현 요청을 저장한다.

```sh
node --conditions=react-server --import tsx scripts/qa/written-stock/adoptionAudit.ts \
  <audit-dir> <03-dir>/ADOPTION-MANIFEST.json <02-dir>/batch.json <03-dir>/THIN-LESSONS.json <04-dir>/THIN-LESSONS.json
```

04의 새 문형은 02 전체 묶음과 03에서 대조를 통과한 후보를 함께 읽는다. 같은 차시의 조건·질문·판단을 비교하고, 출제 가능 은행을 읽기 전용으로 대조한다. 전체 부족 수는 02 은행 재고를 기준으로 03·04의 검토 후보를 반영한 수다.

```sh
node --conditions=react-server --env-file=<existing-local-env> --import tsx scripts/qa/written-stock/checkPrototypes.ts \
  <04-dir> <02-dir> <03-dir>/THIN-LESSONS.json
```

[04 전량 재현 결과와 신규 문항](../../../docs/reports/written-stock-20261214-04/README.md)

## 05 문형 등록과 학년별 보강

`promotionManifest.ts`는 04 판정에 들어 있는 단일 사례의 ID를 정상 등록부의 학년형 ID로 매핑한다. 발문, 정답, 해설, 채점 기준과 매개변수가 동일한 사례를 찾아 실제 서비스 요청과 매니페스트를 만든다. 모든 회전 사례에 독립 검산을 적용하고, 대표 사례를 같은 차시의 객관식 후보와 대조한다. 기존 887개의 증거는 문형 버전이 일치하는지 확인하여 재사용한다. 등록한 문형의 회전 사례는 재고 자동 집계에서 제외하며, 기존 대표 원본은 한 번만 센다.

```sh
node --conditions=react-server --import tsx scripts/qa/written-stock/promotionManifest.ts \
  <04-dir>/ADOPTION-DECISIONS.ndjson <objective-stock>/questions.json <05-dir>
WRITTEN_STOCK_ADOPTION_MANIFEST=<05-dir>/PROMOTION-MANIFEST.json \
WRITTEN_STOCK_ADOPTION_PROOF=<05-dir>/PROMOTION-DRY-RUN.json \
npx vitest run src/__tests__/api/reasoningAdoptionPglite.test.ts -t 'replays the stock manifest'
```

등록부가 늘면 같은 문항도 전체 등록부 해시에 연결된 요청 토큰이 바뀐다. `refreshAdoptionRequests.ts`는 기존 레시피로 서비스와 채택 준비를 다시 실행하여 새 요청 토큰을 적고 내용 해시, 보관 ID, 정확한 차시가 유지되는지 확인한다. 완료한 회차를 저장하며 이전 은행·중복 대조 증거는 그대로 사용한다.

```sh
node --conditions=react-server --import tsx scripts/qa/written-stock/refreshAdoptionRequests.ts \
  <04-dir>/ADOPTION-DECISIONS.ndjson <05-dir>/refresh
```

중1 통계, 중2 일차부등식 활용, 중3 원의 성질의 별도 초안은 병합한 서술형 재고·객관식 재고·출제 가능 은행에 대조한다. `BANK-M1.json`부터 `BANK-M3.json`까지 각 학년의 읽기 전용 조회를 보존하므로 같은 출력 폴더에서 발문과 비교 단서가 같으면 완료한 학년을 재사용한다. 필요하면 새 출력 폴더에서 은행을 다시 조회한다.

```sh
node --conditions=react-server --env-file=<existing-local-env> --import tsx scripts/qa/written-stock/checkPrototypes.ts \
  <05-dir> <02-dir> <03-dir>/THIN-LESSONS.json <04-dir>/THIN-LESSONS.json <objective-stock>/questions.json
```

[05 문형 등록 결과와 학년별 보강](../../../docs/reports/written-stock-20261214-05/README.md)

## 06 등록, 풀이 갈래 비교, 전체 채택 묶음

05의 신규 9개만 등록할 때에는 04 판정과 05의 문항·등록 인덱스를 인수로 전달한다. `reviewStock06.ts`는 이전 문형 15개의 두 번째 갈래에서 한 사례씩 골라 02~05와 객관식 누적 후보, 읽기 전용 은행을 확인하고 별도 집필한 문항과 함께 결과를 기록한다. `BANK-M1.json`부터 `BANK-M3.json`까지는 같은 발문과 단서에서 재사용한다.

```sh
node --conditions=react-server --import tsx scripts/qa/written-stock/promotionManifest.ts \
  <04-dir>/ADOPTION-DECISIONS.ndjson <objective-dir>/questions.json <06-dir> <05-dir>/THIN-LESSONS.json <05-dir>/PROMOTION-INDEX.json
node --conditions=react-server --env-file=<existing-local-env> --import tsx scripts/qa/written-stock/reviewStock06.ts \
  <06-dir> <02-dir>/batch.json <03-dir>/THIN-LESSONS.json <objective-dir>/questions.json
node --conditions=react-server --import tsx scripts/qa/written-stock/refreshAdoptionRequests.ts \
  <05-dir>/REFRESHED-REQUESTS.ndjson <06-dir>/refresh <05-dir>/PROMOTION-MANIFEST.json <05-dir>/PROMOTION-INDEX.json
node --conditions=react-server --import tsx scripts/qa/written-stock/packAdoptionQueue.ts \
  <06-dir> <06-dir>/refresh/REFRESHED-REQUESTS.ndjson
```

`ADOPTION-READY.ndjson`은 이 등록부 버전의 전체 요청이다. `queue/`에는 학년·회차별 요청 JSON을 저장한다. 로컬 PGlite에 새로 연결한 원본과 대표만 재현하려면 `WRITTEN_STOCK_ADOPTION_MANIFEST`에 `DELTA-MANIFEST.json`을 지정한다. [06 결과와 예시](../../../docs/reports/written-stock-20261214-06/README.md)
