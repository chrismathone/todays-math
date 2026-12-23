# 공통수학1 확장 판 x1 — HC10113 · HC10204 · HC10205 (2026-12-24)

가지 `BIGSHOL/bank-high-common1-expand-f-20261224`(기준 `0c11f377d`). 운영 DB 쓰기, main 푸시, 채택 명부와 `highItemEntries.json` 커밋, 유료 API, Codex, 하위 에이전트는 쓰지 않았다. 확장 판은 코드(유형의 `more`와 새 구조)로만 있다. 공개한 차시 파일 · 공통 틀(`more.ts` · `spec.ts` · `family.ts`)은 고치지 않았고, 공통 목록(`high/index.ts`)에는 `x13` · `x204` · `x205` 세 줄만 더했다.

## 1. 결과

| 차시 | 커밋 | 공개 | 확장 | 합 | 늘린 공개 유형 | 새 구조 | 든 시간(대략) |
| ---- | ---- | ---- | ---- | -- | -------------- | ------- | ------------- |
| HC10113 여러 가지 인수분해 2 | `7052efafc` | 150 | 181 | 331 | 23 (109문항) | 18 × 4 (72) | 약 1시간 55분 |
| HC10204 i의 거듭제곱 | `294a99ec3` | 150 | 170 | 320 | 28 (138문항) | 8 × 4 (32) | 약 40분(앞 차시 중에 쓴 초안 빼고) |
| HC10205 음수의 제곱근 | `2309ca134` | 150 | 71 | 221 | 13 (63문항) | 2 × 4 (8) | 약 25분 |
| 합 | | 450 | **422** | 872 | 64 | 28 | |

정정: 커밋 글에 HC10113 «새 구조 17개», HC10205 «공개 유형 15개»라 적었는데, 실제로는 새 구조 18개, 늘린 공개 유형 13개다(이 표가 맞다).

### 칸마다의 문항 수(공개 + 확장, 객 · 단 · 서)

| 난이도 | HC10113 | HC10204 | HC10205 |
| ------ | ------- | ------- | ------- |
| 기본 | 28 · 28 · 28 | 24 · 24 · 24 | 15 · 20 · 20 |
| 응용 | 26 · 28 · 28 | 24 · 24 · 17 | 15 · 20 · 15 |
| 심화하 | 19 · 19 · 19 | 24 · 24 · 20 | 14 · 13 · 10 |
| 심화중 | 24 · 20 · 15 | 20 · 20 · 20 | 10 · 20 · 14 |
| 심화상 | 10 · 19 · 20 | 20 · 15 · 20 | 10 · 15 · 10 |

칸마다 37~38은 상한이다. 비슷한 문항으로 칸을 채우지 않았다. 각 표는 차시 시험의 `CELLS`와 같다.

## 2. 이번에 따른 기준

- **새 유형은 네 문항**(총괄 msg_7954ada8eac5 «유형마다 다섯, 유형 수를 늘린다»): 새 구조는 갈래가 둘이라 갈래의 상한(절반)으로는 다섯째를 넣을 수 없어 넷에서 멈췄다. 넷이 차지 않는 유형은 없다.
- **변조 시험을 처음부터**: 탐침이 고른 문항마다 `scripts/qa/high-items/mutations.ts`를 돌려 «발문의 수 하나를 바꾸어도 답이 같은» 조건을 찾았고, 찾은 것은 `test`로 뺐다. 세 차시 모두 마지막 탐침에서 변조 통과 0.
  - HC10113: constant-that-splits(y의 계수를 바꾸면 같은 k — 크기 +1 변조), statements-on-a-cubic(ㄴ의 k · ㄷ의 개수를 하나 키워도 같은 판단), constants-giving-a-squared-factor(p=r이면 상수항의 부호만 바꾼 식이 같은 답), integers-making-a-polynomial-quotient-integer(몫 · 나머지까지 견줌), cubic-values-that-are-squares · constants-splitting(상한을 늘려도 같은 개수).
  - HC10204: sum-of-exponents-with-power-equation(범위 바로 다음 수가 조건에 맞는 것만), decimal-digits-as-exponents(분자 · 분모를 키우면 합이 바뀌는 것만), 새 구조 둘(범위 · 계수 · 값을 하나 바꾸면 개수가 바뀌는 것만).
- **오답을 설명대로 다시 계산하는 시험**(총괄 3번): `highExpansionHC10204.test.ts`는 새 구조 객관식 셋, `highExpansionHC10205.test.ts`는 오답을 다시 지은 객관식 둘과 새 구조 하나의 오답을, 저작 쪽 계산을 쓰지 않고(i를 지수만큼 곱하기 · 실수의 제곱근으로 복소수 계산) 다시 구해 보기와 견준다. HC10113 시험은 «해설에 늘어놓은 것의 수가 답과 같다»까지만 있고, 오답 재계산 시험은 없다(6절).
- **조건 하나를 빼도 답이 정해지는 문항 · 보기를 넣어 보면 답만 남는 문항**(총괄 4번): 변조 시험이 «수 하나를 바꾸어도 같은 답»을 막는 데까지 했다. 조건을 통째로 빼 보는 자동 시험은 없다.
- **서술형 대안**(총괄 5번): 새 서술형은 기준마다 정답에 이르는 대안을 둔다. HC10113의 몫을 구하는 기준은 «직접 나누거나, 몫을 놓고 계수를 견주거나» 둘 다 같은 점수다(조립제법만 받지 않는다 — msg_0542c0a4feba).
- **객관식 정답 자리**: 유형마다 세 자리 이상(공통 시험). 정답 자리가 두 곳에 몰린 HC10204 유형 다섯(count-exponents-of-quotient · count-signed-real-powers · size-of-weighted-sum · sum-of-power-and-reciprocal · count-of-exponents-for-a-power-sum-value)은 정답의 위 · 아래에 실제로 잘못 센 값을 더하거나, 보기가 모두 정수가 되는 조건(정답이 작은 차례로 놓인다)을 뺐다.
- **뒤 차시 도구**: HC10113은 근의 공식 · 판별식 · 허수, HC10204는 세제곱하여 1이 되는 허수 · 음수의 제곱근 · 판별식, HC10205는 판별식 · 이차부등식을 해설 · 채점 기준에 쓰지 않는다(차시 시험).

## 3. HC10113

- 늘린 공개 유형 23: 21개 다섯씩, cyclic-square-expression-from-gaps 셋, ratio-from-a-homogeneous-cubic 하나(답 x:y=p:1이 공개한 판과 겹치지 않는 p가 하나뿐).
- 늘리지 않은 공개 유형 넷과 까닭:
  - skew-symmetric-quartic: 답이 발문 식의 계수와 같아 풀지 않고 읽힌다(공개한 판에도 있는 흠). 그 조건을 거르면 남는 조건이 없다.
  - gaps-from-a-cyclic-product: «버리는 후보가 있음» 갈래가 상한에 걸린다.
  - ordered-triples-from-one-added: 답이 6에 몰려 답의 상한(셋째)에 걸리고, 남은 갈래는 공개한 판이 절반을 채웠다.
  - integers-splitting-a-symmetric-quartic: 실제로 그렇게 센 오답이 2 · 4에 몰려 서로 다른 오답 넷을 못 짓는다.
- 새 구조 18: coefficients-from-two-factors, constant-making-a-factor, pair-sum-product-identity, repeated-factor-quartic, arrange-three-letters-by-a-linear-letter, coefficient-then-factor, cube-cycle-from-gaps-and-sum, natural-numbers-making-an-integer-quotient, box-edges-from-a-cubic-volume, common-linear-factor-of-two-cubics, natural-pairs-of-xy-plus-linear, reciprocal-quartic-with-a-square-factor, constants-giving-a-squared-factor, constants-splitting-into-three-linear-factors, natural-numbers-making-a-cubic-prime, constants-giving-a-shared-linear-factor, product-of-three-from-sum-and-pair-sums, integers-making-a-polynomial-quotient-integer.
- 검사: type-check 0 · `highExpansionHC10113.test.ts` + `highExpansion.test.ts` 36/36.

## 4. HC10204

- 늘린 공개 유형 28: 27개 다섯씩, product-of-first-powers 셋(값이 지수를 8로 나눈 나머지로만 정해지고 공개한 판이 여덟 가운데 다섯을 썼다).
- 늘리지 않은 공개 유형 둘: triangular-exponents(같은 까닭에 «+0»이 남는 나머지를 빼면 고를 것이 없다 — 고르는 도구가 0/1), cases-by-remainder(채점 기준의 오류가 정답에 이르지 않는 조건이 남지 않는다).
- 새 구조 8: three-consecutive-with-coefficients(기본 객), square-of-a-sum-of-two-powers(기본 단), sum-of-reciprocal-powers(기본 서), sum-of-power-and-reciprocal(응용 객), exponent-from-a-power-value(응용 단), count-where-conjugate-even-powers-are-not-positive(응용 서), count-of-exponents-for-a-power-sum-value(심화하 객), sum-of-powers-with-square-exponents(심화하 단).
- 검사: type-check 0 · `highExpansionHC10204.test.ts` + `highExpansion.test.ts` 37/37.

## 5. HC10205

- 늘린 공개 유형 13: sum-of-roots-of-negatives, sum-of-two-root-products, sum-of-two-root-quotients, all-square-roots-of-negative, two-ways-of-multiplying-roots, product-quotient-and-multiple, expand-root-binomials, radicand-from-product, quotient-of-root-binomials, cubic-value-at-root-number, square-of-root-and-root-of-square, alternating-radicand-sequence(다섯씩), chain-of-root-products(셋 — 수의 개수와 음수의 개수가 같으면 판단이 같아, 남은 열쇠 일곱 가운데 갈래 상한 안에서 셋만 고른다). 객관식 둘은 공개한 판의 «잘못 계산했다» · 이웃한 값 보기를 실제로 잘못 계산한 값으로 다시 지었다.
- 새 구조 2: power-of-a-root-of-negative(심화하 객), sum-of-products-of-opposite-roots(심화중 서).
- 검사: type-check 0 · `highExpansionHC10205.test.ts` + `highExpansion.test.ts` 38/38.

## 6. 못 한 것

- **HC10205의 공개 유형 17개는 늘리지 않았다.** simplify-with-sign-condition은 같은 부호의 계수만 다른 조건은 판단이 같아, 남은 열쇠 하나(a, b 모두 음수)가 갈래 상한(공개 판이 이미 셋)을 넘는다. 나머지 16개(expression-with-given-value, root-number-times-conjugate, judge-root-rules, integers-satisfying-quotient-rule, constant-from-root-condition, real-unknowns-with-root-values, three-signs-from-two-rules, zero-cases-in-product-rule, sums-from-signs-and-product, prove-sign-rule-then-use, real-or-imaginary-with-roots, telescoping-root-fractions, two-root-rules-at-once, values-over-square-root-choices, roots-from-sum-and-product, integer-pairs-with-root-equation)는 조건이 보기 묶음 · 명제 묶음 · 부호 조합으로 손으로 지어져 있어, 성립 조건과 실제 오답을 읽어 내는 데까지 가지 못했다. 그래서 HC10205의 심화하 서 · 심화중 객 · 심화상 객 · 심화상 서는 공개한 열 문항 그대로다.
- **비어 있는 칸의 새 구조**: HC10113 심화중 서 · 심화상 객/서, HC10204 심화중 · 심화상 전부, HC10205 기본 단/서 · 응용 단/서 · 심화하 단/서 · 심화중 객/단 · 심화상 전부에 새 구조가 없다. 빈 칸은 후보를 시험해 보고 버린 것이 아니라, 시간 안에 그 칸의 새 구조를 짓지 못한 것이다. 지은 구조 안에서 좁힌 것: (√-m)ⁿ의 짝수 지수(보기가 모두 정수라 작은 차례로 놓여 정답 자리가 쏠림 — 홀수 지수만 남김), HC10204 세제곱 합 구조(서로 다른 오답이 모자라 다시 지음), 켤레 거듭제곱 개수의 N mod 4 ∈ {0, 3}(N을 하나 늘려도 같은 개수라 변조 통과 — 뺌).
- **HC10113 오답 재계산 시험**: 총괄 3번 기준이 HC10113을 쓰는 도중에 와서, 그 차시에는 오답을 설명대로 다시 계산하는 시험을 두지 못했다. 오답 값은 저작 쪽에서 그 까닭대로 계산하고, 보기 자리 · 뜻 없는 오답 설명은 공통 시험이 본다.
- **조건 하나를 통째로 빼 보는 시험**(총괄 4번)은 자동화하지 않았다. 변조 시험(수 하나 바꾸기)까지다.
- 객관식 정답 자리의 «한 자리가 유형의 삼분의 일 이하»는 공통 시험이 «세 곳 이상»으로 보는 데까지만 지켰다. 다섯 문항 가운데 한 자리에 셋이 놓인 유형이 남아 있다(HC10204 sum-from-first-then-conjugate~2 ④③④⑤④).
- 실물 인쇄 · 명부(`build.ts --edition x1`) · 공유 DB 적재는 이 일의 범위가 아니다.
