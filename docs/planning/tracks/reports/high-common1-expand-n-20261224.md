# 고등 공통수학1 확장 판 x1 — HC10403 · HC10404 (2026-12-24)

작업: Task `task_307182055893` · Dispatch `ctx_ac626c885eb4` · 가지 `chrismathone/bank-high-common1-expand-n-20261224`.
커밋: HC10403 `37c90adb8` · HC10404 `010df3188`(둘 다 가지에 push, main 에는 올리지 않음).

## 1. 요약

| 차시 | 늘린 판(유형 · 문항) | 새 구조(유형 · 문항) | 늘린 합 | 공개와 합친 수 | 칸 평균 |
|---|---|---|---|---|---|
| HC10403 행렬의 곱셈 | 29 · 119 | 8 · 32 | 151 | 301 | 20.1 |
| HC10404 행렬의 곱셈의 성질 | 28 · 124 | 3 · 12 | 136 | 286 | 19.1 |

- 수는 모두 겹침 열쇠(차시 «같은 수» 열쇠 · 공개 발문 열쇠 · 객관식 보기 열쇠)로 거른 뒤의 수다.
- 칸 평균 37~38 의 상한에는 닿지 않았다. 총괄 기준(상수만 다른 묶음은 늘린 것만 다섯까지 · 배수 · 부호 · 평행이동 · 맞바꿈은 같은 문항)을 앞에 두었기 때문이다.
- 심화중 · 심화상은 두 차시 모두 비어 있지 않다(HC10404: 심화중 60 · 심화상 55, HC10403: 심화중 60 · 심화상 60).
- 조립제법은 HC10106 이다(`common1/polynomials/x06.ts` 머리말 «HC10106 다항식의 나눗셈(2) 조립제법»). 이 두 차시에는 조립제법을 쓰지 않는다.

## 2. 칸별 문항 수(공개와 합친 수)

시험 `highExpansionM03.test.ts` · `highExpansionM04.test.ts` 의 `CELLS` 와 같다.

| 칸 | HC10403 | HC10404 |
|---|---|---|
| 기본 객관식 | 22 | 20 |
| 기본 단답형 | 20 | 16 |
| 기본 서술형 | 20 | 16 |
| 응용 객관식 | 16 | 20 |
| 응용 단답형 | 24 | 24 |
| 응용 서술형 | 24 | 20 |
| 심화하 객관식 | 11 | 15 |
| 심화하 단답형 | 24 | 20 |
| 심화하 서술형 | 20 | 20 |
| 심화중 객관식 | 20 | 16 |
| 심화중 단답형 | 20 | 24 |
| 심화중 서술형 | 20 | 20 |
| 심화상 객관식 | 20 | 15 |
| 심화상 단답형 | 24 | 22 |
| 심화상 서술형 | 16 | 18 |
| 합 | 301 | 286 |

## 3. 차시별 유형표

### 3.1 HC10403 — 늘린 판(`x03.ts`, 공개 유형 마다 `~2`)

| 난도 | 유형(늘린 수) |
|---|---|
| 기본 | product-entry 5 · computable-product 3 · cube-entry 3 · sales-table-entry 3 · column-product-unknowns 3 · middle-size 3 |
| 응용 | square-entry-unknown 1 · two-orders-scalar 5 · both-orders-entries 5 · profit-from-tables 5 · square-off-diagonal 5 · cheaper-store-tables 5 |
| 심화하 | fourth-power-entry 1 · unknown-prices 5 · outer-product-cube 5 · unknown-count-calories 5 · square-root-integer 5 |
| 심화중 | symmetric-square-cases 5 · delivery-fee-store 5 · cube-real-root 3 · size-pairs-max 3 · square-given-whole 5 · unknown-counts-sold 5 |
| 심화상 | cubic-power-claims 5 · cubic-inequality-integers 5 · exact-cost-pairs 5 · product-range-min 5 · cube-entries-cubic 3 · profit-price-bound 3 |

- 늘리지 않은 유형: product-claims(ㄱㄴㄷ 의 오답이 «어느 진술을 거꾸로 읽었나»로 설명되는지 기계로 다 확인하지 못함).
- 하나만 늘린 것: square-entry-unknown · fourth-power-entry — 보기가 작은 수부터 놓여 정답 번호가 값으로 정해지고, 늘리면 한 번호가 셋 중 하나를 넘는다.

### 3.2 HC10403 — 새 구조(`x03extra.ts`, 유형마다 4)

| 난도 · 형식 | 유형 | 판단 |
|---|---|---|
| 기본 객관식 | product-entry-sum | 두 행렬의 곱의 모든 성분의 합 |
| 기본 단답형 | formula-matrices-entry | 성분을 식으로 정한 두 행렬의 곱의 한 성분 |
| 기본 서술형 | bracketed-triple-product | 괄호의 차례대로 계산하는 세 행렬의 곱 |
| 응용 서술형 | unknown-column-system | 곱이 주어진 열 행렬의 두 성분(연립 — 소거하는 수를 양수로) |
| 응용 단답형 | three-tables-cost | 세 표의 곱으로 구하는 재료의 값 |
| 심화하 단답형 | row-column-both-orders | 두 차례(AB · BA)의 곱의 조건으로 정하는 성분 — 버리는 경우가 있다 |
| 심화중 단답형 | square-equals-multiple | 제곱이 자신의 실수배인 행렬의 성분 — 버리는 값이 있다 |
| 심화상 단답형 | best-split-product | 합이 정해진 두 자연수로 만든 곱의 성분의 곱의 최댓값 |

### 3.3 HC10404 — 늘린 판(`x04.ts`)

| 난도 | 유형(늘린 수) |
|---|---|
| 기본 | commutator-entry 5 · shift-product-entry 5 · zero-product-unknown 3 · swap-power-entry 3 · square-of-sum-gap 3 · expand-with-identity 3 |
| 응용 | cube-unit-power 5 · unit-square-difference 5 · distribute-given-products 5 · associate-shortcut 5 · difference-of-squares-unknown 5 · zero-product-reversed 5 |
| 심화하 | involution-product-power 5 · zero-product-two-roots 5 · periodic-power-sum 5 · absorbing-pair 5 · commuting-form 5 |
| 심화중 | cube-condition-power 5 · nilpotent-integer-pair 1 · commuting-square-root 5 · sum-zero-count 5 · rank-one-power 5 · nilpotent-shift-power 5 |
| 심화상 | commuting-cube-identity 5 · anticommuting-power 3 · involution-power-count 5 · complementary-idempotent 3 · commuting-integer-max 5 |

- 늘리지 않은 유형: zero-product-claims · period-commute-claims(HC10403 product-claims 와 같은 까닭).
- 다섯보다 적게 늘린 까닭
  - 기본 넷(zero-product-unknown · swap-power-entry · square-of-sum-gap · expand-with-identity) 3: 판단이 한 번의 계산이라 표시보다 쉬운 유형으로 보고 줄였다.
  - nilpotent-integer-pair 1: 보기가 작은 수부터 놓여 정답 번호가 값으로 정해진다(오답이 정답의 한쪽에 몰림). 다섯이면 ②가 셋, 넷이면 갈래 상한(전체의 절반), 셋이면 ②가 둘, 둘이면 공개 판의 갈래 3 · 2 때문에 상한에 걸린다.
  - anticommuting-power 3: 발문의 수가 모두 답에 닿는 조건(steady)이 지수가 짝수인 갈래에 둘뿐이다.
  - complementary-idempotent 3: 대각선 밖이 둘 다 0이 아닌 A²=A 의 정수 행렬은 ±8 안에서 아홉 가지이고(공개 판이 넷), 두 갈래가 나눠 써야 한다.

### 3.4 HC10404 — 새 구조(`x04extra.ts`, 유형마다 4)

| 난도 · 형식 | 유형 | 판단 | 검산(풀이와 다른 길) |
|---|---|---|---|
| 응용 단답형 | equal-diagonal-power | (p a; 0 p) 의 A², A³ 에서 규칙을 찾고 A^(k+1)=A^kA 로 이어짐을 보인다(이항정리 쓰지 않음) | 행렬을 그 수만큼 곱한다 |
| 심화중 단답형 | nilpotent-entry-count | A²=O 에서 b=0 을 버리고 d=-m, bc=-m² 의 약수 짝을 센다(«b+c>0» 판은 경우를 더 나눈다) | b · d 를 넣어 네 성분을 모두 확인하며 센다 |
| 심화상 단답형 | relation-power-combination | A²±A+E=O 에서 A³=∓E, 몫의 홀짝 · 나머지로 줄이고 A 가 kE 가 아님을 따져 p, q 를 정한 뒤 p-q | x²=sx-1 로 한 번씩 줄인다(주기를 쓰지 않음) |

- relation-power-combination 은 처음에 p+q 를 물었다. p+q 는 이웃한 지수에서 같은 값이 자주 나와 발문 변조(지수 +1)를 통과시켰다 → p-q 로 바꾸었다.

## 4. «같은 수» 열쇠와 거름

- 공통(xkit): 실수배 · 부호 · 전치 · 성분 맞바꿈(squareKey · pairKey · tableKey), 묻는 자리 · 정답 자리는 열쇠에 넣지 않는다.
- HC10404 에서 더한 것
  - `shifted(A)=A-a₂₂E`: AB-BA · (A+B)²-(A²+2AB+B²) 처럼 kE 를 더해도 그대로인 판단.
  - `either(A, B)`: 두 행렬을 맞바꾸어도 같은 판단(맞바꾸면 부호만 바뀜).
  - commutator-entry 와 square-of-sum-gap 은 같은 열쇠(`cm:`)를 써서 같은 두 행렬을 두 유형에 쓰지 않는다.
  - A³=±E 행렬: `squareKey(A)` + 지수를 3(또는 6)으로 나눈 나머지. -A 는 부호만 다른 같은 문항.
  - 답이 몇 수로만 정해지는 유형(sum-zero-count · absorbing-pair · rank-one-power · nilpotent-integer-pair …)은 답을 정하는 수를 열쇠로 쓴다.
- 발문의 수가 답에 닿지 않는 조건 거름(`steady`, 공용 변조 시험과 같은 규칙): HC10403 unknown-prices · cube-entries-cubic, HC10404 periodic-power-sum · commuting-form · cube-unit-power · sum-zero-count · anticommuting-power · relation-power-combination. 객관식은 정답과 오답 넷을 보기로 넘긴다(이번에 더함, HC10403 의 쓰임은 단답 · 서술형뿐이라 영향 없음).
- 부호 짝 보기(`signSafe`): HC10403 product-entry · fourth-power-entry · cubic-inequality-integers, HC10404 commutator-entry · shift-product-entry · unit-square-difference · nilpotent-integer-pair.
- 읽으며 찾아 거른 것(HC10404): associate-shortcut 에서 A 의 성분의 합이 0이면 B, C 와 상관없이 답이 0(조건을 쓰지 않는 문항) · commuting-integer-max 에서 x 의 후보가 «1의 약수»뿐인 조건(경우 나누기가 없음) · equal-diagonal-power 의 «×1».

## 5. 검사 결과

| 검사 | HC10403 | HC10404 |
|---|---|---|
| 차시 시험(`highExpansionM03` 12 · `highExpansionM04` 11) | 통과 | 통과 |
| 공용 시험 `highExpansion.test.ts`(검산 · 변조 · 겹침 · 상한 · 표기 · 오답 검산) | 통과 | 통과 |
| `highMatrixItems.test.ts` 18 | 통과 | 통과 |
| 마지막 한 번에 네 파일 | 77 통과 | |
| 타입 검사(`npm run type-check`, 맥에서 하나만) | 오류 0 | 오류 0 |
| 채택 verify(`adoption/run.ts verify`) | batches 87 · replayed 4350 그대로 | 같음 |
| 독립 검산 · 발문 변조 | 공용 시험이 모든 문항에 건다 | 같음 |
| 직접 읽은 문항 | 87(새 구조 32 전부 + 늘린 유형 갈래마다 첫 문항 55) | 67(새 구조 12 전부 + 늘린 유형마다 둘 55) |

- HC10404 차시 시험이 보는 것: 칸 표 · 새 구조 난도 · 유형 다섯 이하 · 깨진 조사 · 기계 표기(1x · +- · + - · 물음표) · 역행렬 · 행렬식 · 케일리-해밀턴 · 일차변환 · 이항정리 낱말 · 정답 번호 쏠림 · 열쇠(평행이동 · 맞바꿈 · 묻는 자리 · 지수의 나머지 · -A) · A²=O 개수를 성분을 넣어 센 수와 견줌 · 관계식 거듭제곱의 거름.
- HC10403 차시 시험은 뒤 차시(HC10404) 도구 낱말(단위행렬 · 교환법칙 · 결합 · 분배 · 영행렬 · A^n …)을 막는다.
- 공개 문항의 글 · 지문 · 판 번호는 바뀌지 않았다(verify). 공개 150문항 파일(m03a~c · m04a~c), 공용 틀(more.ts · spec.ts · family.ts)은 고치지 않았다. 공용 등록 `high/index.ts` 에는 두 차시의 import 와 `HIGH_EXPANSIONS` 항목만 더했다.

## 6. 든 시간

- HC10403: 약 2시간(04:35 바탕 병합 → 06:42 커밋).
- HC10404: 약 4시간 반(06:42 → 11:10, 그 사이 계정 옮김으로 멈춘 시간 포함).
- 보고서 정리: 약 20분.

## 7. 새 구조 후보 표(차시마다 20 이상)

### 7.1 HC10403

| # | 후보 | 결과 | 까닭 |
|---|---|---|---|
| 1 | 곱의 모든 성분의 합 | 채택 product-entry-sum | 네 성분을 모두 구해 더한다 |
| 2 | 성분을 식으로 정한 행렬의 곱 | 채택 formula-matrices-entry | 성분 규칙을 읽어 행렬을 세운다 |
| 3 | 세 행렬의 곱을 괄호 차례대로 | 채택 bracketed-triple-product | 곱하는 차례 |
| 4 | 곱이 주어진 열 행렬의 두 성분 | 채택 unknown-column-system | 연립과 소거 |
| 5 | 세 표의 곱으로 재료의 값 | 채택 three-tables-cost | 표를 행렬로 놓고 성분의 뜻 읽기 |
| 6 | AB · BA 두 차례의 조건으로 성분 | 채택 row-column-both-orders | 버리는 경우가 있다 |
| 7 | 제곱이 자신의 실수배인 행렬 | 채택 square-equals-multiple | 버리는 값이 있다 |
| 8 | 합이 정해진 두 자연수로 만든 곱의 최댓값 | 채택 best-split-product | 조건 해석 둘 |
| 9 | AB 의 한 행 전체 | 버림 | product-entry 를 네 번 하는 것과 판단이 같다 |
| 10 | 성분이 뜻하는 자리 고르기 | 버림 | sales-table-entry 와 겹친다 |
| 11 | 곱이 정의되는 크기 개수(객관식) | 버림 | computable-product · middle-size 와 겹친다 |
| 12 | 위삼각 행렬 세제곱의 일차 성분 | 버림 | cube-entry 와 판단이 같다 |
| 13 | AB 와 BA 의 성분 비교 | 버림 | both-orders-entries 와 겹친다 |
| 14 | ㄱㄴㄷ 일반 진술 | 버림 | 오답 설명을 기계로 확인하지 못한다 |
| 15 | 이동 비율 행렬(인구 이동) | 버림 | 거듭제곱이 HC10404 도구 |
| 16 | 단위행렬 · 교환 · 결합을 쓰는 곱 | 버림 | HC10404 도구 |
| 17 | product-claims 늘리기 | 버림 | ㄱㄴㄷ 오답 검산 불가 |
| 18 | 공개 유형의 수만 바꾼 꼴 | 버림 | 늘린 판(~2)과 같은 문항 |
| 19 | 곱의 정의 가능 여부 판별 | 버림 | computable-product 와 겹친다 |
| 20 | 판매표 두 장의 합의 곱 | 버림 | three-tables-cost 와 판단이 같다(분배는 HC10404) |
| 21 | A² 의 대각 성분으로 미지수 | 버림 | square-off-diagonal · square-entry-unknown 과 겹친다 |

### 7.2 HC10404

| # | 후보 | 결과 | 까닭 |
|---|---|---|---|
| 1 | 대각 성분이 같은 삼각행렬의 거듭제곱 | 채택 equal-diagonal-power | 규칙 찾기 + 이어짐 확인(이항정리 없이) |
| 2 | A²=O 인 정수 성분의 개수 | 채택 nilpotent-entry-count | b=0 버림 + 약수 짝 세기 |
| 3 | A²±A+E=O 의 거듭제곱 결합 | 채택 relation-power-combination | 세제곱 찾기 · 홀짝 · 표현의 하나뿐임 |
| 4 | A²=pA+qE 로 A^n | 버림 | 케일리-해밀턴 정리 |
| 5 | AB=A+B 에서 BA | 버림 | 역행렬을 쓴다 |
| 6 | 이항정리로 (A+E)^n | 버림 | 이항정리(확률과 통계) |
| 7 | (A+E)(A-E) 의 성분 | 버림 | expand-with-identity · unit-square-difference 와 겹친다 |
| 8 | AB=BA 인 B 의 꼴 | 버림 | commuting-form 과 겹친다 |
| 9 | 영인자 꼴의 미지수 | 버림 | zero-product-unknown 과 겹친다 |
| 10 | (A+B)²=A²+B² 에서 (A-B)² | 버림 | anticommuting-power 와 겹친다 |
| 11 | 멱등 A 의 (A+E)^n | 버림 | complementary-idempotent 와 겹친다 |
| 12 | AB-BA 의 대각합 | 버림 | 답이 늘 0 |
| 13 | 위 · 아래 삼각행렬끼리 교환하는 개수 | 버림 | 판단이 단순하다 |
| 14 | AB=BA 인 정수 B 의 개수(범위) | 버림 | 개수가 범위 지정에 달려 억지 |
| 15 | (A+B)(A-B) 와 A²-B² 의 차 | 버림 | difference-of-squares-unknown · square-of-sum-gap 과 겹친다 |
| 16 | A^n=E 인 가장 작은 n | 버림 | cube-unit-power · involution-power-count 와 겹친다 |
| 17 | AB=O 에서 BA | 버림 | zero-product-reversed 와 겹친다 |
| 18 | A²=kA 인 A 의 거듭제곱의 합 | 버림 | rank-one-power 와 판단이 같다 |
| 19 | 회전 꼴 행렬의 거듭제곱 | 버림 | 일차변환 |
| 20 | f(A)=O 에서 A 의 역행렬 표현 | 버림 | 역행렬 |
| 21 | 대각행렬의 거듭제곱 | 버림 | 기본 수준이고 HC10403 cube-entry 와 판단이 같다 |
| 22 | AB=O 이고 BA≠O 인 예 고르기(ㄱㄴㄷ) | 버림 | 오답 설명을 기계로 확인하지 못한다 |
| 23 | A²=O 에서 (A+E)^n | 버림 | nilpotent-shift-power 와 겹친다 |

## 8. 못 한 것

- 칸 평균 37~38 에는 닿지 않았다(HC10403 20.1 · HC10404 19.1). 총괄 기준에 따라 상수만 다른 묶음을 다섯까지로 두고 억지로 채우지 않았다.
- HC10404 의 새 구조는 단답형 세 칸(응용 · 심화중 · 심화상)에만 있다. 다른 열두 칸은 후보를 찾았으나(7.2) 공개 30유형과 겹치거나 쓰지 않는 도구(케일리-해밀턴 · 역행렬 · 이항정리 · 일차변환)가 들어 버렸다. 특히 객관식 새 구조는 오답 설명을 계산으로 확인하는 감사(audit)를 함께 짜야 해서 이번에 넣지 못했다.
- HC10403 은 응용 객관식 · 심화하 객관식(11) · 심화하 서술형 · 심화중 객관식 · 심화중 서술형 · 심화상 객관식 · 심화상 서술형에 새 구조가 없다.
- ㄱㄴㄷ 유형 셋(product-claims · zero-product-claims · period-commute-claims)은 늘리지 않았다.
- 실물 인쇄 검수는 하지 않았다(지면 변경 없음).
