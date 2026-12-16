# 중3 서술형 열두 번째 검토 배치 · 2026-12-15

서술형 11차가 포함된 `7c1c0989c`에서 시작하고 객관식 11차 확정본을 포함한 `69e9cff5b`를 대조와 재발급의 기준으로 삼았다. 서술형 12차 생성기 커밋은 `c74f116e0`이다.

## 차시별 승인 예상

두 칸의 운영 출제 가능 서술형은 조회 시점에 각각 0개였다. 12월 15일 스냅샷 준비분과 앞 열한 회차, 이번 6문항을 모두 승인하면 중등 서술형 부족분은 **5,233개에서 5,227개로**, 중3은 **773개에서 767개로** 줄어든다.

| 차시 | 난도 | 11차까지 승인 가정 | 12차 순증 | 전량 승인 뒤 | 10개까지 |
| --- | --- | ---: | ---: | ---: | ---: |
| J30604 원주각의 활용 | 심화중 | 7 | 3 | 10 | 0 |
| J30604 원주각의 활용 | 심화상 | 7 | 3 | 10 | 0 |

원의 성질 네 차시 J30601~J30604는 같은 가정에서 심화중과 심화상이 각각 10개다. 다음은 J30701 대푯값과 산포도의 심화중 8개·심화상 7개 공백이다. 이어서 J30702 산점도와 상관관계 심화중·심화상의 9개씩을 살핀다. 두 차시에서 객관식 10차가 다룬 통계 구조를 먼저 대조한다.

## 문항별 구조와 검산

| 난도 | 문항 | 조건·요구 답·핵심 추론 |
| --- | --- | --- |
| 심화중 | 접선과 현의 각으로 할선의 두 거리 복원 | 현 길이와 접선분이 주어진 외부점에서 가까운 교점과 먼 교점까지의 거리를 구한다. 접선과 현의 각을 옮겨 두 삼각형의 닮음으로 거리 곱을 증명하고 양의 해만 고른다. 객관식 9차 안팎 교차각은 현 두 개의 각 합·차로 원주각을 구했다. 이번 검산은 할선 중점까지의 거리 제곱식으로 두 거리를 재구성한다. |
| 심화중 | 평행한 두 변 사이의 높이로 내접사각형의 윗변 고르기 | 밑변 하나, 높이, 옆변 두 길이에서 방향에 따른 윗변 후보를 모두 구한다. 윗변이 같은 길이가 되는 평행사변형의 배치를 내접 조건으로 제외한다. 앞 회차의 같은 길이 대각선 문제는 내접이 먼저 주어지고 두 밑변과 옆변에서 외심의 위치를 구했다. 검산은 두 평행 현의 수직이등분선이 일치하는 배치를 직접 찾아 두 길이를 확인한다. |
| 심화중 | 공통 현의 양 끝에서 다른 원에 그은 접선의 교점 | 공통 현이 있는 서로 다른 두 원에서 각 접선을 한 개씩 취한다. 각의 방향을 짧은 호에서 정해 접선 교점이 어느 쪽에 있는지 판정하고 두 접선분 길이를 복원한다. 5차 공통 현 문제는 같은 현을 보는 원주각으로 중심 사이의 거리를 구했다. 10차는 두 원에서 같은 두 공통접선이 만나는 곳과 중심 사이의 거리를 다뤘다. 이번 검산은 방향이 정해진 두 직선의 교점을 각각 계산한다. |
| 심화상 | 한 대각선이 지름인 사각형에서 다른 대각선의 두 길이 | 대각선 한 개를 지름으로 두고 다른 한 꼭짓점의 두 직각변 배치를 바꾼다. 두 닮음에서 대각선 곱과 마주 보는 변의 곱을 연결하는 식을 유도하고 가능한 두 길이와 실현을 보인다. 11차의 두 지름은 두 원의 공통점을 찾는 용도였다. 이번 검산은 두 직각변 배치에서 꼭짓점의 좌표와 대각선 거리를 각각 재현한다. |
| 심화상 | 수선의 발 세 개가 한 직선에 놓이는지 판정 | 기존 두 수선의 발 문항은 지름 하나에서 각 후보를 계산하여 현 교차각을 구한다. 이번에는 세 발의 위치를 먼저 판정한 뒤 서로 다른 지름 원 두 개를 만들고, 밑변 양쪽의 같은 예각을 구해 일직선임을 증명한다. 검산은 세 발의 수선 투영을 직접 계산하여 두 직선의 방향과 각을 확인한다. |
| 심화상 | 삼각형 세 모서리에서 그린 원의 공통점 | 객관식 9차 내심 문항은 두 각의 이등분선과 한 외접원으로 내심에서 호의 중점까지 길이를 구한다. 이번에는 각 변의 내부점으로 만든 두 원의 추가 교점이 세 번째 원에 속하는지를 판정한다. 두 원의 보각 관계와 한 점을 둘러싼 각의 합으로 마지막 내접 조건을 구성하고, 검산에서는 남은 각을 삼각형의 셋째 내각에서 직접 계산한다. |

심화중은 삼각형 닮음이나 내접 조건을 한 번 적용한 뒤 길이와 위치를 복원한다. 심화상은 두 닮음, 두 원, 또는 세 원의 관계를 결합해 가능한 배치 전부나 일직선·내접 조건을 증명한다. 점은 로만체로, 선분은 선분 기호로 표기했다. 해설은 번호나 질문형 문장 없이 중간식·근거·결론을 문단으로 이어 썼다. 근거 두 항목 각 2점과 결론 1점에 각 항목의 부분점수 조건을 포함했다.

## 구조 대조

- 기준 서술형 1,039개와 객관식 399개에서 같은 차시 기존 서술형 19개와 객관식 4개를 재현했다. 기존 같은 차시 서술형 114회, 앞 열한 회차 104문항과 624회, 같은 차시 객관식 24회, 배치 내부 30회 대조에서 중복 신호가 없었다. 객관식 9차 원주각의 활용 2개는 안쪽·바깥쪽 교차각에서 원주각을 복원하는 문항과 내심·호의 중점 거리 문항이다. 인접 원주각 2개와 서술형 11차 원주각 8개의 조건과 풀이도 확인했다. 객관식 11차 확정본 12개는 중1·중2 방정식 활용에 속해 대상과 겹치지 않았다. [준비분 대조](PREPARED.json)
- 16시 50분 KST 기준 동시 객관식 12차 초안 14개는 좌표평면, 그래프, 함수·일차함수에 속한다. 대상 및 인접 차시와 겹치지 않았으며 확정 매니페스트 생성 전 집필 파일 해시와 차시를 기록했다. [객관식 12차 초안 범위](PARALLEL-CHOICE-SCOPE.json)
- 12월 15일 16시 47분 KST에 읽기 전용 반복 읽기로 출제 가능 694건과 공용 검수 대기 23건을 조회했다. 각각 4,164회와 138회 대조하여 수치 치환·문장·도형·구조 중복 신호가 없었다. 운영 원문·정답·ID·접속 설정은 증거에 저장하지 않았다. [출제 가능 대조](BANK.json) · [검수 대기 대조](BANK-PENDING.json)

## 등록과 재발급 재현

- 원장 채택 처리기를 메모리 PGlite에서 실행했다. 신규 6문항이 검수 대기로 저장됐고, 동일 요청 또는 다른 시드로 재생성한 요청에서 같은 최초 저장 ID를 반환했다. 재요청 신규 행 및 승인 전 출제 가능 행은 모두 0개이고 일반 교사 채택은 403이었다. [채택 요청](ADOPTION-MANIFEST.json) · [저장 검증](ADOPTION-PROOF.json)
- 최종 생성기에서 기존 요청 1,039개를 재발급했다. 등록부 버전과 함께 요청의 `itemIds`와 `expectedDigest`가 갱신됐고, 저장 ID·차시·난도·문형 버전·내용 해시는 모두 일치한다. 기준 및 생성기 커밋과 등록부 버전, 입력·산출물 파일 해시를 기록했다. 문항·풀이·채점표, 재발급 요청과 검사 로그는 Downloads의 「중3-서술형-열두번째-검토」에 있다. [재발급 검증](TOKENS.json) · [검증 출처](PROVENANCE.json)

중3·서술형 회귀 21개 파일 7,676개, 채택 API 2개 파일 25개, 발문 구조 검사 5개를 통과했다. TypeScript 전체 검사와 변경 코드 ESLint 및 Prettier도 통과했다.

Orca 활성 계정과 사용량 조회 계정은 시작·초안 뒤·완료 직전에 모두 `chrismathone`으로 일치했다. 주간 사용률은 세 번 모두 9%였으며 세션 사용률은 제공되지 않았다.

## 재현

`stock_production_env`에 읽기 권한이 있는 운영 연결 설정 파일의 경로를 지정한다. 기준 해시는 `69e9cff5b`에서 만들고, 이후 명령은 생성기 커밋 `c74f116e0`에서 실행한다. 증거 커밋에서도 같은 생성 코드와 검증 코드를 사용한다.

```sh
stock_round12_report=docs/reports/middle-written-round12-20261215
stock_round12_review="$HOME/Downloads/오늘수학-문제은행-2026-12-15/중3-서술형-열두번째-검토"
node --conditions=react-server --import tsx scripts/qa/written-stock/stageM3December.ts baseline "$stock_round12_review/기준-등록부-내용-확인.json"
node --conditions=react-server --env-file="$stock_production_env" --import tsx scripts/qa/written-stock/compareM3December.ts bank "$stock_round12_report/BANK.json" round12
node --conditions=react-server --env-file="$stock_production_env" --import tsx scripts/qa/written-stock/compareM3December.ts bank-pending "$stock_round12_report/BANK-PENDING.json" round12
node --conditions=react-server --import tsx scripts/qa/written-stock/compareM3December.ts prepared "$stock_round12_report/PREPARED.json" round12
node --conditions=react-server --import tsx scripts/qa/written-stock/stageM3December.ts manifest "$stock_round12_report/ADOPTION-MANIFEST.json" "$stock_round12_report/PREPARED.json" "$stock_round12_review/문항-풀이-채점표.md"
WRITTEN_STOCK_ADOPTION_MANIFEST="$stock_round12_report/ADOPTION-MANIFEST.json" \
WRITTEN_STOCK_ADOPTION_PROOF="$stock_round12_report/ADOPTION-PROOF.json" \
  npx vitest run src/__tests__/api/reasoningAdoptionPglite.test.ts src/__tests__/api/reasoningAdoption.test.ts
node --conditions=react-server --import tsx scripts/qa/written-stock/stageM3December.ts refresh "$stock_round12_review/서술형-기존-1039-재발급.json" "$stock_round12_review/기준-등록부-내용-확인.json" "$stock_round12_report/TOKENS.json"
```
