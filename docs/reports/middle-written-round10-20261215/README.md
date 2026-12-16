# 중3 서술형 열 번째 검토 배치 · 2026-12-15

서술형 9차가 포함된 `dbff5e09a`에서 시작해, 객관식 9차 확정본이 추가된 `e30a08f5f`를 대조와 재발급 기준으로 사용했다. 서술형 10차 생성기 커밋은 `c8f13e719`이다.

## 차시별 승인 예상

대상 두 칸의 운영 출제 가능 서술형은 조회 시점에 0개였다. 12월 15일 스냅샷 준비분과 앞 아홉 회차, 이번 6문항이 모두 승인되면 중등 서술형 부족분은 **5,247개에서 5,241개로**, 중3은 **787개에서 781개로** 줄어든다.

| 차시 | 난도 | 9차까지 승인 가정 | 10차 순증 | 전량 승인 뒤 | 10개까지 |
| --- | --- | ---: | ---: | ---: | ---: |
| J30601 원과 현 | 심화중 | 7 | 3 | 10 | 0 |
| J30602 원의 접선 | 심화중 | 7 | 3 | 10 | 0 |

두 차시의 심화상도 8차까지 모두 승인된다는 가정에서 각각 10개다. 다음은 J30603 원주각 심화중·심화상에 남은 4개씩이다. 객관식 9차의 원주각 두 문항을 포함해 구조를 대조한 뒤 집필한다.

## 문항별 구조와 독립 검산

| 차시·난도 | 문항 | 조건·요구 답·핵심 추론 |
| --- | --- | --- |
| J30601 심화중 | 같은 밑변에서 꼭짓점 높이에 따라 달라지는 원의 중심 | 한 현을 밑변으로 두고 그 수직이등분선 위의 꼭짓점 높이를 바꾼다. 세 반지름의 공통 거리 조건으로 외심이 삼각형 안·변 위·밖인 경우와 최소 반지름을 밝힌다. 앞 회차의 평행 현 위치 및 두 직선에 걸리는 원 개수와 달리, 같은 밑변을 둔 세 삼각형을 비교한다. 검산은 높이와 옆변으로 반지름을 먼저 구한 뒤 중심의 위치를 되찾는다. |
| J30601 심화중 | 꼭짓점을 공유하지 않는 두 정다각형의 표시점 수 | 앞 회차의 같은 길이 철사는 닫힌 순서에서 중복 없는 두 점의 짝을 찾았다. 이번에는 정삼각형과 정오각형 각각의 현이 등간격을 강제하므로 표시점 수가 공배수여야 한다. 15개에서 반드시 겹치는 이유를 나머지로 설명하고, 30개에서 가능한 정오각형을 센다. 검산은 가능한 다섯 꼭짓점의 집합을 열거해 최소 배치와 세 가지를 확인한다. |
| J30601 심화중 | 두 원호 높이의 비로 원의 반지름 복원 | 같은 원에서 길이가 다른 두 현의 중점부터 짧은 호까지 잰 높이의 비가 주어진다. 원의 중심까지의 거리와 호의 높이를 구별하고 두 직각삼각형에서 반지름을 소거한다. 최신 객관식의 두 원 겹침과 공통 현, 앞 회차의 중심 거리·반현 합 또는 직사각형 틀과 달리, 두 짧은 호의 높이 관계에서 공통 반지름을 찾는다. 검산은 반지름 후보에서 두 호의 높이를 각각 재구성한다. |
| J30602 심화중 | 두 종류 공통접선의 교점으로 중심 거리 복원 | 기존 두 원의 공통접선 길이 문제는 두 접점 사이 구간에서 반지름을 되찾았다. 이번 조건은 안쪽·바깥쪽 공통접선 쌍이 각각 만나는 두 점 사이의 거리다. 접점 직각삼각형의 닮음을 두 중심의 내분과 외분에 적용해 중심 거리와 네 점의 순서를 정한다. 검산은 두 교점 위치를 고정하고 두 중심 좌표와 원의 분리 조건을 재현한다. |
| J30602 심화중 | 두 평행선 사이의 원이 들어갈 수 있는 측정 기록 | 한 경계에 접하는 원에 대해 맞은편 경계의 두 점에서 잰 접선 길이의 제곱을 비교한다. 두 식의 차에서 접점 위치가 정해지고, 각 기록에서 복원한 지름을 간격과 비교한다. 앞 회차의 잘린 원에 작은 원 두 개 넣기는 큰 원에 대한 안쪽 접촉과 두 중심의 간격을 다뤘다. 검산은 수선의 발과 지름을 직접 재구성해 첫 기록만 맞는지 확인한다. |
| J30602 심화중 | 두 번째 접선의 평행 관계에서 공통접선 위의 점 찾기 | 두 외부점이 하나의 접선을 공유하며, 두 번째 접선들은 서로 평행하다. 평행한 접선의 접점이 지름 양 끝임을 이용해 두 점의 방향을 구별하고 두 직각삼각형의 닮음으로 접선분의 곱을 구한다. 8차의 수직 접선 문제는 두 외부점이 원의 중심과 일렬이고 각 접선이 만나는 점의 위치가 요구 답이었다. 검산은 첫 접점의 대척점에서 그은 접선이 공통접선과 만나는 위치를 따로 계산한다. |

발문의 점은 로만체로, 선분 길이는 선분 기호로 표기했다. 해설에 번호나 질문형 문장을 넣지 않고, 중간식과 근거를 연결한 문단을 사용했다. 각 문항은 풀이 근거 두 항목 각 2점과 결론 1점이며, 각 근거에서 부분점수를 주는 경우를 명시했다.

## 구조 대조

- 기준 서술형 1,025개와 객관식 375개에서 같은 차시의 기존 서술형 15개 및 객관식 10개를 재현했다. 기존 같은 차시 서술형과 45회, 앞 아홉 회차 90문항과 540회, 같은 차시 객관식과 30회, 배치 내부에서 30회 대조했다. 객관식 8차의 같은 차시 5개는 이 대조에 포함됐다. 객관식 9차 확정본 12개 가운데 원주각·원주각의 활용 4개는 인접 차시에 속한다. 수치·문장·도형·구조 중복 신호가 없었고 가까운 구조는 위 표에서 조건·요구 답·풀이까지 비교했다. [준비분 대조](PREPARED.json)
- 16시 21분 KST 기준 동시 객관식 10차 초안 12개는 중1 일차방정식 활용, 중2 연립방정식, 중3 대푯값·산포도와 산점도에 속한다. 대상 두 차시와 겹치지 않았으며, 확정 매니페스트가 생성되기 전 집필 파일의 차시와 해시를 기록했다. [객관식 10차 초안 범위](PARALLEL-CHOICE-SCOPE.json)
- 12월 15일 16시 18분 KST의 운영 읽기 전용 반복 읽기에서 출제 가능 650건과 공용 검수 대기 55건을 조회했다. 각각 1,950회와 165회 대조하여 수치 치환·문장·도형·구조 중복 신호 0개를 확인했다. 운영 원문·정답·ID·접속 설정은 증거에 저장하지 않았다. [출제 가능 대조](BANK.json) · [검수 대기 대조](BANK-PENDING.json)

## 등록과 재발급 재현

- 원장 전용 채택 처리기를 메모리 PGlite에서 실행했다. 6문항이 검수 대기로 저장됐고 동일 요청이나 다시 시드를 발급한 요청은 최초 저장 ID를 되돌렸다. 재요청 신규 행과 승인 전 출제 가능 행은 모두 0개였고 일반 교사 채택 요청은 403이었다. 운영 등록은 코디네이터가 수행한다. [채택 요청](ADOPTION-MANIFEST.json) · [로컬 검증](ADOPTION-PROOF.json)
- 최종 생성기에서 기존 요청 1,025개를 재발급했다. 요청의 `itemIds`와 `expectedDigest`가 새 등록부 버전에 맞게 갱신됐으며, 문항 저장 ID·차시·난도·문형 버전·내용 해시는 기준 생성기의 결과와 일치한다. 기준 및 최종 생성기 커밋, 등록부 버전과 파일 해시를 함께 기록했다. 문항·풀이·채점표, 재발급 파일, 검사 로그는 Downloads의 「중3-서술형-열번째-검토」에 있다. [재발급 검증](TOKENS.json) · [출처](PROVENANCE.json)

중3·서술형 회귀 21개 파일 7,634개, 채택 API 2개 파일 25개, 발문 구조 대조 규칙 5개가 통과했다. TypeScript 전체 검사와 변경 코드 ESLint, Prettier도 통과했다.

Orca 활성 계정과 사용량 조회 계정은 시작·초안 뒤·완료 직전에 모두 `chrismathone`으로 일치했다. 주간 사용률은 세 번 모두 8%였고 세션 사용률은 제공되지 않았다.

## 재현

`stock_production_env`에 운영 읽기 권한이 있는 연결 설정 경로를 지정한다. 기준 해시는 `e30a08f5f`에서 만들고, 이후 명령은 생성기 커밋 `c8f13e719`에서 실행한다. 증거 커밋에서도 같은 생성 코드를 사용한다.

```sh
stock_round10_report=docs/reports/middle-written-round10-20261215
stock_round10_review="$HOME/Downloads/오늘수학-문제은행-2026-12-15/중3-서술형-열번째-검토"
node --conditions=react-server --import tsx scripts/qa/written-stock/stageM3December.ts baseline "$stock_round10_review/기준-등록부-내용-확인.json"
node --conditions=react-server --env-file="$stock_production_env" --import tsx scripts/qa/written-stock/compareM3December.ts bank "$stock_round10_report/BANK.json" round10
node --conditions=react-server --env-file="$stock_production_env" --import tsx scripts/qa/written-stock/compareM3December.ts bank-pending "$stock_round10_report/BANK-PENDING.json" round10
node --conditions=react-server --import tsx scripts/qa/written-stock/compareM3December.ts prepared "$stock_round10_report/PREPARED.json" round10
node --conditions=react-server --import tsx scripts/qa/written-stock/stageM3December.ts manifest "$stock_round10_report/ADOPTION-MANIFEST.json" "$stock_round10_report/PREPARED.json" "$stock_round10_review/문항-풀이-채점표.md"
WRITTEN_STOCK_ADOPTION_MANIFEST="$stock_round10_report/ADOPTION-MANIFEST.json" \
WRITTEN_STOCK_ADOPTION_PROOF="$stock_round10_report/ADOPTION-PROOF.json" \
  npx vitest run src/__tests__/api/reasoningAdoptionPglite.test.ts src/__tests__/api/reasoningAdoption.test.ts
node --conditions=react-server --import tsx scripts/qa/written-stock/stageM3December.ts refresh "$stock_round10_review/서술형-기존-1025-재발급.json" "$stock_round10_review/기준-등록부-내용-확인.json" "$stock_round10_report/TOKENS.json"
```
