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

## 7. HC10113 독립 검토의 반영 (2026-12-24 저녁)

총괄 결정 1~7과 붙임 둘(1~90 · 91~181)을 반영했다. 늘린 문항 **181 → 162**, 칸은 아래와 같다(공개 + 확장, 객 · 단 · 서). 변조 통과 0, 모자란 유형 0.

| 난이도 | 전 | 후 |
| ------ | -- | -- |
| 기본 | 28 · 28 · 28 | 28 · 28 · 28 |
| 응용 | 26 · 28 · 28 | 26 · 28 · 22 |
| 심화하 | 19 · 19 · 19 | 19 · 23 · 17 |
| 심화중 | 24 · 20 · 15 | 20 · 11 · 15 |
| 심화상 | 10 · 19 · 20 | 10 · 19 · 18 |

### 7.1 고친 것 (번호는 고치기 전 덤프의 번호 — 유형 안의 차례가 검토의 번호와 다를 수 있다)

- **막는 흠**: 대칭 사차식(공개 틀)의 두 계수의 합이 0인 조건(86)에서 «x²+1/x²(x+1/x)−23», «t²−2t−23»을 «x²+1/x²−23», «t²−2−23=t²−25»로 `patch`가 바로잡는다(공개 판에는 합이 0인 조건이 없어 공개 문항은 그대로). 다항식 몫이 정수인 정수(163~166)는 «나머지의 부호에 따라 g≤R 또는 g≤−R»로 나누고 각각을 (n+e)²≤K 또는 (2n+c)²≤D로 좁혀 정수를 늘어놓는다. 나누는 식이 모든 정수에서 1 이상인 조건만 쓰고(164 뺌), 두 부등식의 정수가 크기 비교의 후보와 같은지 `test`가 본다.
- **답 0인 조건**(integer-pairs): `test`가 순서쌍 0개를 막고, «곱 N과 정수를 주는 약수의 짝»을 열쇠로 더했다(140 · 141 뺌). 두 상수항이 같을 때의 «차에서 0을 뺀 수»는 «두 인수의 차»로.
- **겹침**: cubic-value-near-round(25 · 26 · 28)와 square-based-box(80)는 평행이동 열쇠 `tr:b−a`, cube-cycle(55~58)은 두 차의 짝만, choose-the-letter(41 · 42 · 44)는 p만, isosceles(89 · 90)는 높이를 구하는 직각삼각형, statements(112~115)는 다항식, cubic-values-squares(126~129)는 남는 인수 n+b, prove-cubic(178~181)은 상수항, primes(148~152 전부)는 «일차항 없는 이차식»을 열쇠로 막았다. 대칭 치환 아홉(84~88 · 103~106)은 103~106의 새 구조 reciprocal-quartic-with-a-square-factor를 지워 다섯으로.
- **채우지 않은 것**: isosceles 셋(둘레 120 이하의 다른 직각삼각형 넷 가운데 갈래 상한 안), statements 하나, cubic-values-squares 셋(b를 −6까지 넓혀 공개 판이 넷인 «양수» 갈래의 상한을 지킴), prove-cubic 셋(c를 20까지 넓힘), primes 0(남는 (1, 4)~(1, 7)이 모두 공개 판이 셋인 갈래).
- **문항 고침**: 47(f(2) · f(−2)가 같은 a)은 `test`로 뺐고(46), x+r도 인수인 조건도 막는다. 71~74는 «가장 넓은 면의 넓이»(긴 두 모서리의 곱)를 묻는다. 55~58은 세 수가 정수가 아닌 합만 쓴다. 168~171은 합 · 곱이 같은 다른 세 정수가 있어 첫째 등식이 거르는 조건만(167 · 168 · 170 · 171 바뀜). 153~156은 «a<b<c»를 빼고 «순서를 생각하지 않으면»으로 풀며 심화하로, 134~137도 심화하로 옮겼다(총괄 7).
- **해설 · 채점 글**: 10 · 12 · 13 · 48의 «−1×»(`times1`), 99 · 101(분모 후보를 최고차항 계수의 약수 전부로), 109 ③ · 110 ⑤의 괄호, 107~110 두 경우의 까닭, 111~115 오답마다 «어느 진술을 어떻게 잘못 판단했는지», 130~133(이차식의 최솟값을 완전제곱으로 · 값 하나의 문장), 139 · 159 · 160 · 162의 «차례로», 98~102(완전제곱으로 이차식이 늘 양수 · 직접 나눈 풀이를 기준 4에서 받음 · 늘 양수가 아닌 조건 뺌), 177~181(결론을 기준 2 만점에), 37~40(z로 정리 · x의 이차식 풀이를 기준마다 · «다른 인수는» 지움 · 기준 3 오류), 41~45 · 50~54 · 89~93의 대안, 50~54의 빠진 차수 오류와 남은 이차식의 확인 값, 75~78은 «정수 k». 부분 점수가 만점과 같던 곳(37~40 · 46~49 · 94~97 · 98~102 · 130~133 · 158~162 · 177~181)은 «한 것과 빠진 것»으로.
- **14~18**: 보기에 x=0, ±1을 넣어 값이 나누는지만 보아도 정답만 남는 조건을 `test`로 막았다(넣어 보기로 버릴 수 없는 오답 둘 이상, 그 오답을 앞에). 다섯 모두 바뀌었다.

### 7.2 맞대기 결과

고치기 전 181과 뒤 162를 유형과 발문으로 맞대었다: **그대로 72 · 같은 조건의 글만 고침 61**(발문 글만 바뀐 71~78 · 153~156의 12 포함) **· 뺌 48 · 새로 29**. 요청 밖에서 바뀐 것은 셋이다 — 14 · 17 · 18(14~18 유형 전체에 새 `test`), sum-of-three-from-pair-sums 146(앞 객관식의 고른 조건이 바뀌어 차시 전체의 정답 자리 맞춤이 다른 조건을 골랐다), 25 · 26(평행이동 열쇠로 이웃 조건과 겹침).

### 7.3 고치지 않은 것과 까닭

- 사실만 적은 것(59~61 · 116~120 · 139 · 151 · 169 · 170 · 101 · 102의 난도, 116~120의 정수 조건)은 ~2 유형의 난도를 지키라는 결정대로 두었다. 붙임에서 사실과 다른 지적은 찾지 못했다.
- 재발 막기: `highExpansionHC10113.test.ts`에 검토가 찾은 글의 흠 열셋을 정규식으로, 뺀 유형 · 정수가 아닌 세 수를 시험으로 더했다. 오답을 설명대로 다시 계산하는 시험은 이번에도 없다(14~18은 `test`가 넣어 보기를 계산한다).
- 검사: type-check 0 · `highExpansionHC10113.test.ts` + `highExpansion.test.ts` 40/40.

## 8. HC10204 독립 검토의 반영 (2026-12-24 밤)

총괄 결정 1~6과 붙임(1~85 · 86~170)을 반영했다. 늘린 문항 **170 → 152**, 변조 통과 0, 모자란 유형 0.

| 난이도 | 전 | 후 |
| ------ | -- | -- |
| 기본 | 24 · 24 · 24 | 24 · 24 · 24 |
| 응용 | 24 · 24 · 17 | 24 · 20 · 15 |
| 심화하 | 24 · 24 · 20 | 22 · 24 · 18 |
| 심화중 | 20 · 20 · 20 | 20 · 20 · 16 |
| 심화상 | 20 · 15 · 20 | 16 · 15 · 20 |

### 8.1 고친 것 (번호는 검토의 번호 — 고치기 전 덤프와 유형 안의 차례가 한둘 어긋나, 유형 전체에 고쳤다)

- **막는 흠(결정 1)**: 122의 «4로 나눈 나머지는 4»는 우변이 1(지수 4의 배수)인 조건에서만 나온다. 공개 틀의 발문(«×1»)을 고칠 수 없어 `test`로 우변이 1인 조건을 뺐다(124 · 125 바뀜). 80 · 81 · 83(count-exponents-of-quotient)과 거듭제곱 합의 지수 개수(새 구조)의 «되풀이 간격을 d로 보았다»는 해설의 첫 수부터 d씩 센 값으로, 118 · 120(count-signed-real-powers)의 간격 16도 같게 다시 계산했다. 146~150(size-of-weighted-sum)은 오답 일곱을 «나머지 3 경우의 k를 하나 어긋나게 · 4k+1로 · 8k²으로» 같은 설명대로 다시 계산했다.
- **개수를 다시 세는 시험**: `highExpansionHC10204.test.ts`에 «해설의 첫 수 · 발문의 범위로 간격 d마다 센 값 · 처음 하나를 빠뜨린 값 · 범위를 넘은 값»이 보기와 같은지 보는 시험(개수를 세는 객관식 전체)과, size-of-weighted-sum의 오답 설명대로 z를 실제로 더해 n을 찾는 재계산을 더했다.
- **오류대로 해도 정답(결정 2)**: 77(product-of-first-powers)은 지수의 합이 4의 배수인 조건을 `test`로 뺐고, 166~170(weighted-sum-of-power-sums)의 오류는 «n이 4의 배수가 아닐 때도 항이 모두 1이라고 보았다»로 바꿨다.
- **채점 기준(결정 3)**: 106~110은 «실수인 까닭(서로 켤레인 두 수의 합은 실수부분의 두 배)»을 z^k 기준에 넣었고, 111~115는 «두 부분을 각각 견주어 두 식을 세우기»를 연립하는 기준에, 136~140은 «나머지의 짝을 정하기»를 짝마다의 개수 기준에 넣었다. 71~77은 «네 인수씩 묶은 곱»을 기준 1 · 3의 다른 풀이로, 39~42는 부분 점수를 «한 것과 빠진 것»으로 적었다.
- **겹침(결정 4)**: 열쇠를 고쳐 막았다. 100 · 101(root-in-denominator)은 지수 짝, 107 · 108 · 110(conjugate-powers-sum-real)은 지수, 117(count-signed-real-powers)은 부호와 개수, 123(sum-of-exponents)은 나머지와 개수, 144 · 145(fourth-power-then-bound)는 네제곱 · 부호 · 답, 164(two-exponents)는 부호와 나머지 쌍, 57 · 58 · 60(alternating-coefficients)은 기약 계수비, 20 · 21(power-of-pure-imaginary)은 두 지수, 78 · 80 · 81 · 82(count-exponents-of-quotient)는 부호와 우변을 열쇠로. 71~74(새 구조 count-where-conjugate)는 «0 이하 · 음수 · 양수»를 묻는 세 발문으로 다시 지어, 세는 경우가 서로 다르게 했다(새 구조는 넷보다 적으면 정답 상한이 0이라 «둘만 남기기» 대신 이렇게 했다).
- **주기의 까닭 · 지수 0 · 쓰이지 않는 계수(결정 5)**: 주기를 쓰는 해설에 «i⁴=1이므로» 또는 «넷째 값이 1이므로»를 넣었다(exponent-making · alternating · count-exponents-of-quotient · sum-of-exponents · exponent-pairs · 새 구조 셋). 67~70은 «n=1, 2, 3일 때의 값은 … 이므로 n≥4이고, 몫을 자연수 k라 하면»으로 지수 0을 없앴다. 57 · 59 · 60은 남는 항이 둘인 조건만 남겨 모든 계수가 답에 쓰인다.
- **보기를 넣어 고르기(결정 6)**: 147 · 150은 z z̄의 값이 홀수이면 맞는 n이 하나라 보기를 넣어 고를 수 있다. 짝수만 남겨 두 경우의 n을 모두 구해 더하게 했다.
- 그 밖에 붙임의 글: 44의 «=X=X» · «1×i», 11~14 오답의 «i^{n+1}=i^n», 25~28의 «같은 까닭으로», 39~42의 «1/i^k=(−i)^k»와 남는 항, 136~140의 오류 셋.

### 8.2 줄인 유형과 까닭

모두 «공개 판과 합친 갈래 하나가 절반을 넘지 않는다»를 지키면서 고를 수 있는 수다. alternating-coefficients 1, product-of-first-powers 1, fourth-power-then-bound 1, size-of-weighted-sum 1(남는 갈래 하나를 공개 판이 둘 써서), count-exponents-of-quotient 3(짝 여덟 가운데 공개 판이 다섯), conjugate-powers-sum-real 3(공개 판의 홀수 지수 넷 — 짝수 지수가 4 · 8뿐이라 16을 더했다).

### 8.3 맞대기 결과와 고치지 않은 것

- 고치기 전 170과 뒤 152를 유형과 발문으로 맞대었다: **그대로 77 · 같은 조건의 글만 고침 52 · 뺌 41 · 새로 23**. 요청 밖에서 바뀐 것은 둘이다 — zero-sum-blocks 154 · 155(앞 객관식의 조건이 바뀌어 차시 전체의 정답 자리 맞춤이 다른 조건을 골랐다), largest-exponent-with-partial-sum 92~96(결정 5와 같은 흠 — «연속한 네 거듭제곱의 합은 0»에 까닭을 붙였다).
- 검산 틀의 제약: 채점 기준의 수는 검산 중간값의 줄 수와 같아야 하고 줄은 자리로 맞대진다. 그래서 106~110 · 111~115 · 136~140의 새 기준은 따로 세우지 않고 이웃 기준에 이어 썼다. 136~140의 짝 기준은 짝마다의 개수까지 써야 만점이다.
- 붙임에서 사실과 다른 지적은 찾지 못했다. 사실만 적은 것(1~5 · 78~82 · 92~96 · 142 · 146 · 157 · 160의 쉬움)은 ~2 유형의 난도를 지키라는 결정대로 두었다.
- 검사: type-check 0 · `highExpansionHC10204.test.ts` + `highExpansion.test.ts` 41/41.
