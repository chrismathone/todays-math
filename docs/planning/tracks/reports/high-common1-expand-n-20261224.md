# 고등 공통수학1 확장 판 x1 — HC10403 · HC10404 (2026-12-24)

작업: Task `task_307182055893` · Dispatch `ctx_ac626c885eb4` · 가지 `chrismathone/bank-high-common1-expand-n-20261224`.
커밋: HC10403 `37c90adb8` · HC10404 `010df3188`(둘 다 가지에 push, main 에는 올리지 않음).
검토 반영(Task `task_2f856528d5f6` · Dispatch `ctx_c959916cc63a`): HC10403 `0d8f7db0c` · HC10404 `9c55df53b`. **지금 수는 9절**이다.
2~8절은 첫 판(검토 전)의 기록이고, 바뀐 것은 9절에 모았다.

## 1. 요약

| 차시 | 늘린 판(유형 · 문항) | 새 구조(유형 · 문항) | 늘린 합 | 공개와 합친 수 | 칸 평균 |
|---|---|---|---|---|---|
| HC10403 행렬의 곱셈 — 첫 판 | 29 · 119 | 8 · 32 | 151 | 301 | 20.1 |
| HC10404 행렬의 곱셈의 성질 — 첫 판 | 28 · 124 | 3 · 12 | 136 | 286 | 19.1 |
| **HC10403 — 검토 반영 뒤** | 26 · 102 | 8 · 32 | **134** | **284** | 18.9 |
| **HC10404 — 검토 반영 뒤** | 27 · 101 | 4 · 16 | **117** | **267** | 17.8 |

- 수는 모두 겹침 열쇠(차시 «같은 수» 열쇠 · 공개 발문 열쇠 · 객관식 보기 열쇠)로 거른 뒤의 수다.
- 칸 평균 37~38 의 상한에는 닿지 않았다. 총괄 기준(상수만 다른 묶음은 늘린 것만 다섯까지 · 배수 · 부호 · 평행이동 · 맞바꿈은 같은 문항)을 앞에 두었기 때문이다.
- 심화중 · 심화상은 두 차시 모두 비어 있지 않다(HC10404: 심화중 60 · 심화상 55, HC10403: 심화중 60 · 심화상 60).
- 조립제법은 HC10106 이다(`common1/polynomials/x06.ts` 머리말 «HC10106 다항식의 나눗셈(2) 조립제법»). 이 두 차시에는 조립제법을 쓰지 않는다.

## 2. 칸별 문항 수(공개와 합친 수)

검토 반영 뒤의 수가 시험 `highExpansionM03.test.ts` · `highExpansionM04.test.ts` 의 `CELLS` 와 같다.

| 칸 | HC10403 첫 판 | HC10404 첫 판 | **HC10403 지금** | **HC10404 지금** |
|---|---|---|---|---|
| 기본 객관식 | 22 | 20 | 22 | 20 |
| 기본 단답형 | 20 | 16 | 20 | 16 |
| 기본 서술형 | 20 | 16 | 20 | 16 |
| 응용 객관식 | 16 | 20 | 16 | 16 |
| 응용 단답형 | 24 | 24 | 24 | 24 |
| 응용 서술형 | 24 | 20 | 24 | 20 |
| 심화하 객관식 | 11 | 15 | 11 | 15 |
| 심화하 단답형 | 24 | 20 | 32 | 16 |
| 심화하 서술형 | 20 | 20 | 20 | 20 |
| 심화중 객관식 | 20 | 16 | 18 | 12 |
| 심화중 단답형 | 20 | 24 | 16 | 23 |
| 심화중 서술형 | 20 | 20 | 20 | 18 |
| 심화상 객관식 | 20 | 15 | 11 | 15 |
| 심화상 단답형 | 24 | 22 | 20 | 18 |
| 심화상 서술형 | 16 | 18 | 10 | 18 |
| 합 | 301 | 286 | 284 | 267 |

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

## 9. 독립 검토의 반영(2026-12-24 · `task_2f856528d5f6`)

번호는 검토자의 번호다(덤프 번호와 다를 수 있어 유형 이름과 발문으로 찾았다). 고치기 전 · 뒤의 덤프를 발문으로 맞대어
요청하지 않은 문항이 바뀌지 않았는지 보았다(9.4).

### 9.1 수

| 차시 | 늘린 문항 | 공개와 합친 수 | 첫 판에서 |
|---|---|---|---|
| HC10403 | 134(늘린 판 26유형 102 · 새 구조 8유형 32) | 284 | 늘린 것 151 → 134(-17) |
| HC10404 | 117(늘린 판 27유형 101 · 새 구조 4유형 16) | 267 | 늘린 것 136 → 117(-19) |

### 9.2 HC10403(`0d8f7db0c`)

| 결정 | 한 것 |
|---|---|
| 1. 137 · 139 | exact-cost-pairs~2: «y마다» 줄을 y마다 x의 아래 끝이 열량의 조건과 1 가운데 어디서 오는지, 돈의 위 끝, «없다»를 사실대로 적는 줄로 바꾸었다. 그 유형의 다섯 문항 모두 같은 함수라 함께 바뀌고, 다섯 모두 y마다 값을 계산해 맞추었다. |
| 2. 같은 문항 | 열쇠를 더하거나 고쳤다: middle-size 는 A의 행의 수를 뺀 크기(`ms:`), square-root-integer 는 (p, b)의 부호 · 맞바꿈(`sri:`), symmetric-square-cases 는 공약수로 나눈 꼴(`ssc:`, 다섯 → 셋), square-given-whole 은 (a, c)(`sgw:`), cubic-power-claims 는 c(`cpm:`). 검토의 30·32 · 84·86 · 97·99 · 115 · 122 · 124 · 126 · 129~131 · 146~148 은 이 열쇠들로 다른 행렬 · 조건으로 바뀌거나 빠졌다. 141·143 · 142 는 두었다. |
| 3. 36 · 58 · 71 | two-orders-scalar(곱하는 수 ±1) · square-off-diagonal(p+q=±1) · outer-product-cube(s=±1)를 거름으로 막아 수가 바뀌었다. |
| 4. 149~151 · 117~121 | profit-price-bound 는 공개한 풀이 함수가 두 끝을 모두 위 끝으로 만들어 견주는 조건이 답에 닿게 할 수 없어 늘리지 않았다(0). unknown-counts-sold 의 발문에 «(단, $x$, $y$는 자연수이다.)»를 더했다(`More.prompt`). |
| 5. 127~131 ㄷ | cubic-power-claims 를 c 로도 세어 ㄷ의 참 거짓이 문항마다 같지 않게 했다. 갈래 상한 때문에 하나만 남는다. |
| 6. 채점 | 23~26 bracketed-triple-product: «$BC$를 먼저 구한 풀이는 기준 1 · 2의 점수를 받지 않는다»를 적었다(아래 9.5). 63~66 unknown-column-system: 기준 2 대안에 대입법(±1인 계수로 한 문자를 나타내어 넣는 계산을 끝까지). 117~121: 기준 3 대안에 «대소 조건을 먼저 써서 남긴 쌍만 견준 풀이». 82~86 square-root-integer: 세제곱 기준(A³의 한 행 · 열)을 넣었다. 87~91 unknown-count-calories: AB 계산을 기준 1 의 만점에 묶고 부분 · 대안을 새로. 53~57 cheaper-store-tables: 대안을 «그 두 합이 AB의 제k행의 성분임을 밝혀도»로. 배점 합은 모두 그대로(채점 줄 수 그대로). |
| 7. 난도 | square-equals-multiple 심화중 → 심화하, best-split-product 심화상 → 심화하. 옮긴 뒤 원래 칸(심화중 단답형 · 심화상 단답형)에 늘린 유형이 둘씩 남는다. |
| 8. 글 | 49 · 50 재료(유부초밥 → 주먹밥), 63 의 «…에 …을 더하면», 136 · 138 · 140 «없고이다», 147 · 148. 깨진 이음(«[가-힣]고이다», «[가-힣]다이다») 전수 시험을 더했다. |

- 뺀 것(마땅한 값이 없음): cubic-inequality-integers 5 · cube-entries-cubic 3 · profit-price-bound 3 · cubic-power-claims 4 · symmetric-square-cases 2. 그래서 **심화상 서술형에는 늘린 문항이 없다**(공개 10).
- 바꾸어 넣은 것(같은 수): two-orders-scalar 2 · middle-size 2 · square-given-whole 1 · square-off-diagonal 1 · outer-product-cube 1 · square-root-integer 2 · symmetric-square-cases 1.

### 9.3 HC10404(`9c55df53b`)

| 결정 | 한 것 |
|---|---|
| 1. 114 | commuting-cube-identity~2 는 A=a₁E+a₂C, B=b₁E+b₂C(같은 C의 일차식이라 AB=BA)를 먼저 정하고 A±B, A²+B²를 만든다. 실제 행렬이 있는지 시험한다: A±B와 AB로 B의 고윳값의 이차방정식이 실근을 갖는지 본다(검토의 114 는 «없다», 검토의 예는 «있다»로 맞는다). 늘린 다섯 모두 있고, **공개 다섯도 모두 있다(센 값 0)**. 행렬을 관계식으로만 주는 다른 유형도 본다: absorbing-pair(S²=2S이면 A=B=S/2) · complementary-idempotent(A²=A이면 B=E-A) — 늘린 것 · 공개 모두 있다. 행렬이 발문에 있는 유형은 공용 시험의 독립 검산이 감춘 성분을 구해 조건을 다시 확인한다. |
| 1. 43~46 | equal-diagonal-power: «A^k이면 A^(k+1)도» 줄을 지우고 A²=AA, A³=A²A, A⁴=A²A²를 구한 뒤 A⁵=A⁴A · A⁶=A³A³ · A⁷=A⁴A³의 그 성분만 행과 열로 계산한다(검토의 값 160 · -405 와 같다). «대각 성분»은 쓰지 않는다(제목 · 갈래 이름도 «(1, 1) 성분»으로). 두 차시의 늘린 문항 전수에 «A^k · A^{k+1} · ^{k-1} · 다음 거듭제곱에도 · 대각 성분»이 없음을 시험한다. |
| 2. 102 · 103 · 105 | nilpotent-shift-power~2: (1, 1) · (2, 2) 성분만 묻는다(답 1±na 에 a와 a>0이 쓰인다). 묻는 자리가 모두 대각선 위라 갈래를 (1, 1) / (2, 2)로 갈랐다. |
| 2. 117~119 | anticommuting-power~2: 지수 3 · 5 · 7, 묻는 자리 (1, 1) · (1, 2) · (2, 2). 늘린 셋 모두 홀수 지수이고 답에 x가 쓰인다(예 (A+B)⁵의 (2, 2) 성분 72 — 검토의 117 과 같은 행렬). |
| 2. 88~92 | commuting-square-root~2 는 늘리지 않고(0) 새 구조 **commuting-root-entries**(심화중 단답형 4)로 옮겼다: «B²의 (1, 1) 성분과 (1, 2)(또는 (2, 1)) 성분»만 준다. AB=BA 없이는 B의 성분의 합이 셋 이상, 있으면 둘임을 시험이 센다. 검산은 B의 네 성분을 넣어 본다. |
| 3. 같은 문항 | A³=±E · A²=O 행렬을 쓰는 유형은 행렬 하나(전치 · 부호 · 맞바꿈 · 실수배를 지운 것)에 한 문항: cube-unit-power(23·27, 26·공개-32, 24·공개-33) · cube-condition-power(84·82, 83·82, 85·공개-91, 86·공개-92) · periodic-power-sum(62·공개-72) · sum-zero-count(98·97, 97·공개-107, 99·공개-108, 101·공개-109) · nilpotent-shift-power(103·102, 105·공개-112) · equal-diagonal-power(44·45). commuting-form 은 두 합의 부호를 함께 바꾼 것을 같게(81·78), nilpotent-integer-pair 는 \|k\| 만(87·공개-96). 63 · 66: 합이 단위행렬의 실수배가 되는 끝 지수를 거름으로 막았다(남은 하나는 합이 A — 검토의 방향). commuting-root-entries 는 B의 실수배도 같게 센다(`csrS:`). |
| 4. 57 · 60 | involution-product-power~2: k>0 이면 정답과 부호만 다른 보기를 넣는다(설명: «(kE)^m 의 부호를 거꾸로 보아 -k^mE»). 57 은 검토가 든 (-243, 243; -162, 243)과 같다. |
| 4. 82~86 | cube-condition-power~2: 버릴 a 의 보기를 둘로(둘째는 «a를 확인하지 않고 고른 데다 몫을 지수로 · n-1 번 · 몫을 올림» 가운데 다른 거듭제곱이 나오는 것). |
| 5. 채점 | 47~51: 기준 2 · 3에 (2, 2) 성분(AB 의 상수 · BA 의 일차식), 기준 1~4에 «(A+B)(A-B)와 A²-B²을 따로 계산하는 풀이»의 계산((1, 1) 성분 둘과 그 등식 — 시험에서 같은 x 를 내는지 확인). 111(rank-one-power 전부): 거듭제곱 기준의 대안을 «A를 직접 거듭 곱하여 A², …, Aⁿ»으로. 배점 합 그대로. |
| 6. 125~128 | relation-power-combination: 경우 나누기가 하나라 심화상 → 심화중. 심화상 단답형에는 늘린 유형 둘(anticommuting-power · involution-power-count)이 남는다. ~2 유형의 난도는 두었다. |
| 7. 글 | 57~61 «…이어서 (AB)²=kE를 만족시키지 않으므로 x=…은(는) 버린다», 8x(x+1)=0 · -18x(x+1)=0 꼴(인수의 차례). |

- 뺀 것(마땅한 값이 없음): A³=±E 인 성분 ±7 의 정수 행렬은 전치 · 부호 · 맞바꿈 · 실수배를 지우면 **넷뿐**(bc=-(a²+a+1)의 1 · 3 · 7 · 21)이고 공개 문항이 셋을 쓴다. 그래서 cube-unit-power · cube-condition-power · periodic-power-sum · sum-zero-count 는 하나씩만 남겼다(-16). nilpotent-shift-power 는 셋(-2), commuting-square-root 의 다섯은 새 구조 넷으로(-1).
- 성분을 ±13 까지 넓히면 (3, 1; -13, -4) 꼴이 하나 더 생기지만, 수가 커지는 것보다 빼는 쪽을 골랐다.

### 9.4 고치기 전 · 뒤 맞대기(발문으로)

- HC10403: 요청한 유형 밖에서 바뀐 것은 하나 — fourth-power-entry~2 의 문항 하나가 [4, 1, -2, 0] 에서 부호만 다른 [-4, -1, -2, 0] 으로 바뀌었다. two-orders-scalar 를 바꾸며 차시 전체의 객관식 정답 자리 균형(`places`)이 달라진 결과다.
- HC10404: involution-product-power 의 두 문항은 발문이 같고 보기만 바뀌었다(57 · 60). equal-diagonal-power 는 44 · 45 의 짝을 거르며 (2, 1; 0, 2)ⁿ 문항(검토의 46)이 빠지고 같은 행렬 갈래에서 다른 행렬이 들었다(행렬 열쇠의 결과). 나머지 유형은 «그대로» 이거나 요청한 고침만 바뀌었다(difference-of-squares-unknown · rank-one-power 는 채점 글만).

### 9.5 따르지 않은 것과 까닭

- HC10403 23~26 «허용한 다른 풀이가 이어지는 모든 기준에서 점수»: 이 유형의 다른 풀이로 떠오르는 «BC 를 먼저 구하는 풀이»는 A(BC)=(AB)C, 곧 결합법칙(HC10404 도구)을 쓴다. HC10403 에서는 받아들이지 않고, 그 풀이가 기준 1 · 2의 점수를 받지 않는다고 채점 기준에 적었다. 괄호의 차례대로 구하는 다른 계산(행렬을 모두 구해 읽기)은 이어지는 기준에서도 점수를 받는다.
- 귀납 꼴 전수 찾기에서 «이와 같이 A를 한 번 곱할 때마다 k배가 되므로 Aⁿ=k^(n-1)A»(rank-one-power · nilpotent-shift-power 의 공개 풀이 함수 글)가 걸린다. A^k 를 가정해 A^(k+1)을 보이는 줄이 아니라 두세 번 곱한 결과에서 규칙을 읽는 글이고 공개 문항과 같은 글이라 두었다(rank-one-power 의 다른 풀이는 직접 곱하기로 바꾸었다).
- HC10404 57~61 의 정답과 부호만 다른 보기는 k<0 인 문항에서 공개한 판의 오답(«-kE 를 홀수 · 짝수 번 곱한 것의 부호를 반대로»)이 이미 그 값이라 더하지 않았다.

### 9.6 공용 틀에 더한 것(더하기만)

- `spec.ts` `More.prompt?: HighSpec["prompt"]` — 확장 판의 발문만 바꾼다(빈칸은 공개한 판과 같다).
- `more.ts` `widen` 에 `...(m.prompt && { prompt: m.prompt })` 한 줄.
- `common1/matrices/xkit.ts`(내 차시 도구): `remark` · `marks` · `isMark`.

### 9.7 검사

| 검사 | 결과 |
|---|---|
| `highExpansionM03.test.ts` | 14 통과 |
| `highExpansionM04.test.ts`(실제 행렬 · 검토 고침 · 두 성분만으로는 B가 안 정해짐 · 두 차시 귀납 꼴 전수 포함) | 15 통과 |
| `highExpansion.test.ts`(공용: 검산 · 변조 · 겹침 · 상한 · 표기 · 오답 검산) | 36 통과 |
| `highMatrixItems.test.ts` | 18 통과 |
| `npm run type-check`(맥에서 하나만) | 오류 0 |
| `adoption/run.ts verify` | manifestSha `3f0406ce…` · batches 87 · replayed 4350 그대로 |
| 직접 읽은 것 | HC10403: 바뀐 · 새로 든 문항 전부와 채점 91 · 95, 대안 23 · 53 · 63~66 · 119, 발문 119, 137 · 139 꼴의 y 마다 줄. HC10404: 새로 든 문항 전부(39~42 · 53 · 57 · 58 · 74 · 76~79 · 89~91 · 97 · 102~104)와 채점 43 · 92 · 96 |
