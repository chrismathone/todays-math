# 중3 서술형 아홉 번째 검토 배치 · 2026-12-15

서술형 8차가 반영된 `bfeaca520d`에서 시작했다. 최신 객관식 8차의 같은 차시 5문항을 실제 생성기로 재현하기 위해 해당 배치가 들어간 `7dfcac43a`를 기준으로 검증했다. 이번 서술형 생성기 커밋은 `cc4c44e00`이다.

## 차시별 승인 예상

대상 두 칸의 운영 출제 가능 서술형은 조회 시점에 0개였다. 12월 15일 스냅샷 준비분과 앞 여덟 회차, 이번 6문항이 모두 승인되면 중등 서술형 부족분은 **5,253개에서 5,247개로**, 중3은 **793개에서 787개로** 줄어든다.

| 차시 | 난도 | 8차까지 승인 가정 | 9차 순증 | 전량 승인 뒤 | 10개까지 |
| --- | --- | ---: | ---: | ---: | ---: |
| J30601 원과 현 | 심화중 | 4 | 3 | 7 | 3 |
| J30602 원의 접선 | 심화중 | 4 | 3 | 7 | 3 |

다음은 J30601·J30602 심화중의 각 3개 공백에서 재개한다. 같은 추론이 반복되면 J30603 원주각 심화중·심화상에 각각 남은 4개로 옮긴다.

## 문항별 구조와 검산

| 차시·난도 | 문항 | 조건·요구 답·핵심 추론 |
| --- | --- | --- |
| J30601 심화중 | 같은 길이의 철사로 원둘레의 표시점 짝짓기 | 앞 회차의 원주각 문항은 둔각으로 보이는 점의 개수에서 현을 찾았다. 이번에는 같은 길이의 현을 표시점 사이에 놓되 끝점의 중복을 금지한다. 허용되는 연결을 닫힌 순서로 구해 최대 배치에서 남은 한 점이 전체 짝을 결정함을 증명했다. 검산은 조건을 만족하는 철사 부분집합을 열거하여 최대 7개와 15가지를 재현했다. |
| J30601 심화중 | 두 평행 현의 끝을 엇갈려 이은 교점의 위치 | 앞 회차 평행 현 문제는 현 사이 간격과 중심을 기준으로 한 현의 위치를 구했다. 이번에는 현 끝을 엇갈려 연결한 두 대각선의 교점이 요구 답이다. 대칭과 삼각형의 닮음비로 교점이 짧은 현 쪽에 놓인다는 사실을 찾고, 독립 검산에서 선분의 내분식으로 위치를 계산했다. |
| J30601 심화중 | 직사각형 틀의 넓이에서 넷째 현과 원 위 꼭짓점 복원 | 8차 내접 직사각형은 네 꼭짓점이 처음부터 원 위에 놓였다. 이번 틀에서는 각 변이 놓인 직선이 다른 길이의 현을 만들고, 넓이와 중심이 내부라는 조건으로 남은 현을 찾는다. 직사각형 꼭짓점과 현의 끝점이 실제로 일치하는지 따로 확인한다. 검산은 좌우 현의 수직 끝점 위치를 비교해 왼쪽 꼭짓점 둘만 원 위에 있음을 재현했다. |
| J30602 심화중 | 같은 밑변에서 맞닿는 두 내접원으로 옆변 복원 | 8차의 이등변삼각형은 두 원이 하나의 삼각형 밑변의 반대쪽에서 닿았고 반지름과 닮음을 썼다. 이번에는 공통 밑변의 반대편에 서로 다른 삼각형 두 개가 있으며, 두 원이 맞닿는 점은 공통 밑변 위에 있다. 그 점에서 나눈 접선 길이와 둘레로 둘째 삼각형을 복원한다. 검산은 옆변의 합과 차로 별도로 두 길이를 구하고 두 삼각형의 성립 및 접점 일치를 확인했다. |
| J30602 심화중 | 직각 모서리를 지나는 원판 중심의 경로 | 기존 고정 접선 문제와 비교해 원판과 벽의 접점이 변에서 모서리로 이동한다. 중심이 그리는 평행 선분 두 개와 사분원호의 길이로 반지름을 찾고, 호 대신 그 양 끝을 잇는 선분이 벽을 침범하는 이유를 밝힌다. 검산은 사분원호를 원둘레로 환산하고 그 선분의 중점에서 모서리까지의 제곱 거리를 따로 검사했다. |
| J30602 심화중 | 두 접선과 한 호로 원의 중심을 둘러싸는 줄 | 최신 객관식의 같은 원 두 접선은 주어진 각에서 평행한 현 끝을 복원한다. 이번에는 어느 호를 쓰면 줄 안에 중심이 들어가는지가 조건이라, 현이 가르는 원 영역과 두 접선분의 위치를 먼저 판단한다. 검산은 접점의 중심선에 대한 투영, 반지름과 접선 길이 및 긴 호의 길이를 각각 재현했다. |

발문과 해설에서 점의 로만체와 선분 표기를 검토했다. 해설은 번호 없는 문단으로 작성해 각 단계의 중간식과 이유를 남겼다. 채점은 근거 두 항목 각 2점과 결론 1점으로 나누고, 일부 근거만 맞힌 경우를 위한 부분점수 조건을 문항마다 명시했다.

## 중복 대조 및 저장 재현

- 기준 목록 서술형 1,019개와 객관식 363개에서 같은 차시 기존 서술형 15개 및 객관식 10개를 재현했다. 서술형 45회, 앞 여덟 회차 84개와 504회, 같은 차시 객관식 30회, 배치 내부 30회를 대조했다. 객관식 30회 중 15회는 최신 8차의 같은 차시 5문항이다. 객관식 8차 원과 현 세 문항은 다른 현 위의 중점에서 반현 복원, 두 원의 겹침에서 공통 현 복원, 같은 현이 이루는 각의 이등분선에서 두 반지름 산출이 핵심이다. 원의 접선 두 문항은 직각사다리꼴의 내접원 반지름과 반지름에 평행한 현에서 끝점 사이 거리 산출이 핵심이다. 신규 서술형의 조건·묻는 값·핵심 추론과 비교해 동일 구조는 없었다. [준비분 대조](PREPARED.json)
- 16시 04분 KST 기준 동시 객관식 9차 초안 12개를 확인했다. 중1 일차방정식 활용, 중2 연립방정식, 중3 원주각과 그 활용의 문항이며, 대상 두 차시와 겹치지 않았다. 확정 매니페스트 생성 전 집필 파일의 차시와 해시를 기록했다. [객관식 9차 초안 범위](PARALLEL-CHOICE-SCOPE.json)
- 12월 15일 16시 02분 KST 읽기 전용 반복 읽기에서 출제 가능 650건과 공용 검수 대기 49건을 각각 1,950회와 147회 비교했다. 숫자 치환·문장·도형·구조 중복 신호는 0개였다. 운영 원문·정답·ID·접속 설정을 증거에 저장하지 않았다. [출제 가능 대조](BANK.json) · [검수 대기 대조](BANK-PENDING.json)
- 메모리 PGlite의 원장 채택 처리기에서 신규 6건을 검수 대기로 저장했다. 요청을 재시도하거나 새 시드로 생성한 요청을 제출해도 최초 저장 ID가 유지됐다. 재시도에서 생성된 행과 승인 전 출제 가능 행은 모두 0개였고 일반 교사의 채택 요청은 403이었다. 운영 등록은 배포 뒤 코디네이터가 확인한다. [채택 요청](ADOPTION-MANIFEST.json) · [저장 검증](ADOPTION-PROOF.json)
- 최종 생성기에서 기존 요청 1,019개를 재발급했다. 새 등록부 버전으로 전환하면서 요청의 `itemIds`와 `expectedDigest`가 모두 갱신됐다. 기존 문항의 저장 ID·차시·난도·문형 버전·내용 해시는 기준 생성기의 결과와 모두 일치했다. 기준 커밋, 생성기 커밋 및 등록부 버전과 파일 해시는 출처 기록에 남겼다. 문항·풀이·채점표와 기존 요청 파일은 Downloads의 「중3-서술형-아홉번째-검토」에 있다. [토큰 검산](TOKENS.json) · [검증 출처](PROVENANCE.json)

중3·서술형 회귀 21개 파일 7,616개, 채택 API 2개 파일 25개, 발문 구조 대조 규칙 5개가 통과했다. 최종 생성기 커밋에서 등록부 회귀 4,518개를 다시 실행했다. TypeScript 전체 검사와 변경 코드 ESLint, Prettier도 통과했다.

Orca 활성 계정과 사용량 조회 계정은 `chrismathone`으로 일치했다. 시작·초안 뒤·확정 전 주간 사용률은 모두 8%였으며 세션 사용률은 제공되지 않았다.

## 재현

`stock_production_env`에는 읽기 권한이 있는 운영 연결 설정 파일의 경로를 지정한다. `7dfcac43a`의 코드에서는 아래 경로의 기준 해시를 만들고, 생성기 커밋 `cc4c44e00`의 코드에서는 나머지 명령을 실행한다. 증거 커밋에서는 같은 생성기와 비교 코드를 사용한다.

```sh
stock_round9_report=docs/reports/middle-written-round9-20261215
stock_round9_review="$HOME/Downloads/오늘수학-문제은행-2026-12-15/중3-서술형-아홉번째-검토"
node --conditions=react-server --import tsx scripts/qa/written-stock/stageM3December.ts baseline "$stock_round9_review/기준-등록부-내용-확인.json"
node --conditions=react-server --env-file="$stock_production_env" --import tsx scripts/qa/written-stock/compareM3December.ts bank "$stock_round9_report/BANK.json" round9
node --conditions=react-server --env-file="$stock_production_env" --import tsx scripts/qa/written-stock/compareM3December.ts bank-pending "$stock_round9_report/BANK-PENDING.json" round9
node --conditions=react-server --import tsx scripts/qa/written-stock/compareM3December.ts prepared "$stock_round9_report/PREPARED.json" round9
node --conditions=react-server --import tsx scripts/qa/written-stock/stageM3December.ts manifest "$stock_round9_report/ADOPTION-MANIFEST.json" "$stock_round9_report/PREPARED.json" "$stock_round9_review/문항-풀이-채점표.md"
WRITTEN_STOCK_ADOPTION_MANIFEST="$stock_round9_report/ADOPTION-MANIFEST.json" \
WRITTEN_STOCK_ADOPTION_PROOF="$stock_round9_report/ADOPTION-PROOF.json" \
  npx vitest run src/__tests__/api/reasoningAdoptionPglite.test.ts src/__tests__/api/reasoningAdoption.test.ts
node --conditions=react-server --import tsx scripts/qa/written-stock/stageM3December.ts refresh "$stock_round9_review/서술형-기존-1019-재발급.json" "$stock_round9_review/기준-등록부-내용-확인.json" "$stock_round9_report/TOKENS.json"
```
