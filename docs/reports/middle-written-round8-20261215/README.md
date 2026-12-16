# 중3 서술형 여덟 번째 검토 배치 · 2026-12-15

`1e0e2865b1`을 기준으로 두 차시의 심화상에 3문항씩 추가했다. 12월 15일 스냅샷의 준비분과 앞 일곱 회차, 이번 6문항이 모두 승인되면 중등 서술형 부족분은 **5,259개에서 5,253개로**, 중3은 **799개에서 793개로** 줄어든다.

## 차시별 승인 예상

두 대상 칸의 운영 출제 가능 서술형은 조회 시점에 0개였다. 아래 합계는 기존 준비분, 앞 일곱 회차와 이번 문항을 모두 포함한 승인 가정이다.

| 차시 | 난도 | 7차까지 승인 가정 | 8차 순증 | 전량 승인 뒤 | 10개까지 |
| --- | --- | ---: | ---: | ---: | ---: |
| J30601 원과 현 | 심화상 | 7 | 3 | 10 | 0 |
| J30602 원의 접선 | 심화상 | 7 | 3 | 10 | 0 |

다음은 J30601·J30602 심화중의 각각 6개 공백에서 재개한다. 같은 풀이가 반복되면 J30603 원주각 심화중·심화상에 각각 남은 4개로 옮긴다.

## 문항별 구조와 독립 검산

| 차시·난도 | 문항 | 조건·요구 답·핵심 추론 |
| --- | --- | --- |
| J30601 심화상 | 지름의 양 끝에서 그은 두 현의 교차와 중점 거리 | 1차의 한 끝을 공유한 두 현과 달리 양 끝이 서로 다른 지름의 끝이다. 나머지 두 끝이 지름의 같은 쪽인지 반대쪽인지에 따라 선대칭·점대칭으로 나누고, 두 중점 사이의 거리와 유한한 현의 교차를 판정한다. 검산은 제곱 거리식의 차로 각 끝의 투영을 직접 구해 중점의 순서 및 교차의 유일성을 확인한다. |
| J30601 심화상 | 한 원에 내접하는 정수 변 직사각형의 넓이 비교 | 6차의 수직인 두 현 문제는 각 반현 제곱합의 불변성과 지름이 되는 한 현을 다뤘다. 이번에는 평행한 두 맞은편 현에서 대각선이 지름임을 보이고 정수 가로·세로 조합을 전부 구해 넓이와 둘레를 비교한다. 검산은 가능한 두 정수 변 길이를 독립적으로 순회해 두 조합의 완전성과 최댓값을 확인한다. |
| J30601 심화상 | 교차하는 두 직선과 정해진 현에서 원의 개수 세기 | 기존 한 직선이 두 원을 자르는 문제와 달리 교차각이 고정된 두 직선에 주어진 길이의 현을 함께 만드는 원을 찾는다. 각 평행선에서 중심 후보의 두 자리를 만들고, 직선 교점이 원 안에 있는지를 판정하여 실제 현의 교차를 구별한다. 검산은 두 직선까지의 부호 있는 거리를 각각 계산해 중심 후보 4개와 그중 교차하는 2개를 확인한다. |
| J30602 심화상 | 밑변의 양쪽에서 접하는 두 원으로 삼각형 복원 | 기존 옆변 연장선의 접점 문제는 주어진 옆변 및 접점 길이에서 선분 길이 후보를 찾았다. 이번에는 같은 밑변의 반대쪽에 접하는 원 두 개의 반지름으로 한 이등변삼각형의 밑변과 넓이를 복원한다. 풀이의 닮음과 별도로 세 직각 높이로 나눈 넓이를 이용해 양의 해를 검산하고, 한 원의 접점은 옆변 위, 다른 원의 접점은 연장 위에 있음을 확인한다. |
| J30602 심화상 | 수직으로 만나는 두 접선의 반지름과 교점 위치 | 7차의 같은 직선 접선 여부와 달리, 중심과 일렬인 두 외부점에서 서로 수직인 두 접선을 그린다. 여각으로 반지름을 결정하고 수선의 발 순서로 어느 접선분에 교점이 놓이는지 판정한다. 검산은 두 접선의 기울기 곱의 절댓값과 교점의 투영 위치를 각각 계산한다. |
| J30602 심화상 | 두 원에 그은 접선 길이의 비로 관측점 복원 | 기존 문제는 한 원에서의 접선 길이 또는 두 원의 공통접선을 다뤘다. 이번에는 한 점에서 두 원 각각에 그은 접선의 길이 비가 주어지며, 이차방정식의 두 근 중 두 원 모두의 바깥에 있는 근을 고른다. 검산은 판별식으로 후보를 구하고 두 중심까지의 거리를 실제 두 반지름과 비교해 한 근만 가능한 것을 확인한다. |

발문과 해설에 점의 로만체 및 선분 표기를 적용했다. 해설은 번호 없는 완전한 문단으로 작성했다. 각 문항은 풀이 근거 두 항목 각 2점과 결론 1점으로 채점하고, 한 근거만 제시한 경우를 위한 부분점수를 명시했다.

## 구조 대조와 저장 재현

- 기본 브랜치에 공유된 서술형 1,013개와 객관식 337개 중 같은 차시 기존 서술형 15개 및 객관식 5개를 재현했다. 이들과 각각 45회·15회, 앞 일곱 회차의 78문항과 468회, 이번 배치 안에서 30회 비교해 중복 신호 0개를 확인했다. 가까운 문항은 위 표에서 풀이까지 대조했다. 추가로 확정 객관식 7차 매니페스트 13개를 검사했다. 중1 방정식·등식, 중2 일차부등식, 중3 삼각비만 포함해 같은 대상 차시는 없었다. [준비분과 객관식 대조](PREPARED.json)
- 12월 15일 15시 49분 KST 기준으로 동시 객관식 8차 초안 8개를 확인했다. 중1 일차방정식의 풀이·활용과 중2 연립방정식, 일차부등식 활용에 속해 대상 차시와 겹치지 않았다. 확정 매니페스트 생성 전의 차시와 집필 파일 해시를 보존했다. [객관식 8차 초안 범위](PARALLEL-CHOICE-SCOPE.json)
- 12월 15일 15시 48분 KST에 두 대상 차시의 운영 출제 가능 문항 650개와 공용 검수 대기 문항 38개를 읽기 전용 반복 읽기로 조회했다. 난도와 형식을 포함해 각각 1,950회와 114회 비교했으며 숫자 치환, 문장, 도형, 구조 중복 신호는 0개였다. 운영 원문·정답·ID·접속 설정은 증거에 저장하지 않았다. [출제 가능 대조](BANK.json) · [검수 대기 대조](BANK-PENDING.json)
- 원장 전용 채택 경로를 메모리 PGlite에서 실행했다. 6문항 모두 검수 대기로 저장됐고 동일 요청 재시도와 다른 시드로 재발급한 요청에서 각각 최초 저장 ID를 되돌렸다. 재시도 신규와 승인 전 출제는 모두 0개였고 일반 교사 요청은 403이었다. 운영 등록은 코디네이터의 배포 뒤 확인 단계다. [채택 요청](ADOPTION-MANIFEST.json) · [저장 검증](ADOPTION-PROOF.json)
- 서술형 등록부 버전 변경에 따라 기존 요청 1,013개를 다시 생성했다. 저장 ID, 차시, 난도, 문형 버전과 내용 해시가 모두 같다. 채택에는 재발급 토큰을 사용한다. 문항·풀이·채점표, 토큰과 회귀 로그는 Downloads의 「중3-서술형-여덟번째-검토」에 있다. [토큰 검산](TOKENS.json)

중3·서술형 회귀 21개 파일 7,598개, 채택 API 2개 파일 25개, 발문 구조 검사 5개가 통과했다. 문안 보완 후 생성기·등록부 검사 4,506개를 다시 실행했다. TypeScript 전체 검사와 변경 코드 ESLint, Prettier도 통과했다.

Orca 활성 계정과 사용량 조회 계정은 시작·초안 뒤·확정 전에 `chrismathone`으로 일치했다. 주간 사용률은 세 번 모두 7%였고 세션 사용률은 제공되지 않았다.

## 재현

`stock_production_env`에는 읽기 권한이 있는 기존 운영 연결 설정 파일 경로를, `stock_choice_seventh`에는 확정 객관식 7차 매니페스트 경로를 지정한다. 기준 해시를 다시 만들려면 현재 배치 이전 `1e0e2865b1`의 코드에서 `stageM3December.ts baseline`과 해시 파일 경로를 지정한다.

```sh
stock_round8_report=docs/reports/middle-written-round8-20261215
stock_round8_review="$HOME/Downloads/오늘수학-문제은행-2026-12-15/중3-서술형-여덟번째-검토"
node --conditions=react-server --env-file="$stock_production_env" --import tsx scripts/qa/written-stock/compareM3December.ts bank "$stock_round8_report/BANK.json" round8
node --conditions=react-server --env-file="$stock_production_env" --import tsx scripts/qa/written-stock/compareM3December.ts bank-pending "$stock_round8_report/BANK-PENDING.json" round8
node --conditions=react-server --import tsx scripts/qa/written-stock/compareM3December.ts prepared "$stock_round8_report/PREPARED.json" round8 "$stock_choice_seventh"
node --conditions=react-server --import tsx scripts/qa/written-stock/stageM3December.ts manifest "$stock_round8_report/ADOPTION-MANIFEST.json" "$stock_round8_report/PREPARED.json" "$stock_round8_review/문항-풀이-채점표.md"
WRITTEN_STOCK_ADOPTION_MANIFEST="$stock_round8_report/ADOPTION-MANIFEST.json" \
WRITTEN_STOCK_ADOPTION_PROOF="$stock_round8_report/ADOPTION-PROOF.json" \
  npx vitest run src/__tests__/api/reasoningAdoptionPglite.test.ts src/__tests__/api/reasoningAdoption.test.ts
node --conditions=react-server --import tsx scripts/qa/written-stock/stageM3December.ts refresh "$stock_round8_review/서술형-기존-1013-재발급.json" "$stock_round8_review/기준-등록부-내용-확인.json" "$stock_round8_report/TOKENS.json"
```
