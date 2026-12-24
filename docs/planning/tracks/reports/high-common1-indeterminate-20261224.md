# 공통수학1 HC10222 부정방정식 자체 문항 (2026-12-24)

가지 `BIGSHOL/bank-high-common1-expand-f-20261224`. origin/main `2a611db91`을 합친 뒤(`f6de177c3`) 시작했다. 운영 DB 쓰기, main 푸시, 채택 명부와 `highItemEntries.json` 커밋, 유료 API, 다른 세션은 쓰지 않는다.

총괄 결정(task_8727323ea6b9): 차시 이름에 있는 주제라 빼지 않는다. 그래서 `curriculum.ts`의 HC10222를 `review`에서 확장(`extension`)으로 바꿔 열었다 — 절댓값 방정식(HC10202)을 연 것과 같은 방식이다.

## 1. 경계

| 다룬다 | 다루지 않는다 |
|---|---|
| 정수 조건: xy+ax+by+c=0 을 (일차식)(일차식)=(정수)로 고쳐 정수 · 자연수인 해를 모두 구한다. 이차방정식의 두 근이 정수일 때 근과 계수의 관계에서 같은 꼴을 얻는다. 문장제와 도형의 변의 길이 | 이차부등식(HC10226) · 연립부등식(HC10223 이후) |
| 실수 조건: 식을 (실수)²+(실수)²(+…)=0 으로 고친다 | 정수의 합동, 무한강하법, 배수 판정의 증명 |
| 판별식: 한 문자에 대한 이차방정식으로 보아 판별식이 −(일차식)²의 양수 배로 나와 이차부등식을 풀지 않는 때만 | 판별식이 어떤 수의 제곱이 되는 조건(HC10208 `both-roots-integers-by-square-discriminant`) · 판별식으로 범위를 잡아 정수인 해를 세는 것(HC10208 `integer-pairs-on-two-variable-equation`) |

- 경우를 나누는 수(약수의 짝, 넣어 보는 값)는 여덟을 넘지 않는다.
- 약수를 빠뜨리지 않은 까닭(음의 약수 · 자연수 조건으로 버린 짝)을 해설과 채점 기준에 모두 둔다.
- 검산은 발문에서 다시 읽은 수로, 넓은 범위의 정수(또는 판정식)를 모두 넣어 세어 답을 다시 구한다.

## 2. 30유형 표 (저작 전에 세움)

도구 기호: **곱** (일차식)(일차식)=(정수) · **근** 근과 계수의 관계로 두 근의 식을 곱의 꼴로 · **제곱** (실수)²의 합=0 · **판별** 판별식=−(일차식)²의 양수 배 · **문장** 문장제 · 도형.

| # | 난도 | 형식 | 유형(key) | 핵심 판단 | 도구 |
|---|---|---|---|---|---|
| 1 | 기본 | 객 | `coordinate-sum-from-two-squares` | x, y의 완전제곱식 둘의 합이 0이면 각각 0 | 제곱 |
| 2 | 기본 | 객 | `sum-of-perimeters-when-area-exceeds-perimeter` | 넓이 = 둘레 + c 인 직사각형을 (x−2)(y−2)=N 으로, 변이 2보다 짧은 짝(음의 약수)은 버림 | 문장 · 곱 |
| 3 | 기본 | 단 | `ways-to-pay-with-two-kinds` | 일차의 부정방정식 ax+by=c 에서 한 문자의 범위를 «한 개 이상»으로 좁혀 차례로 넣음 | 문장 |
| 4 | 기본 | 단 | `count-integer-pairs-of-shifted-product` | 정수인 해이므로 음의 약수의 짝까지 셈 | 곱 |
| 5 | 기본 | 서 | `all-natural-pairs-of-shifted-product` | 자연수인 해이므로 음의 약수의 짝을 까닭과 함께 버림 | 곱 |
| 6 | 기본 | 서 | `three-reals-from-sum-of-squares` | 세 문자의 완전제곱식의 합 | 제곱 |
| 7 | 응용 | 단 | `count-of-parameters-for-integer-roots` | 두 계수에 다른 배수로 든 k를 없애 (α+p)(β+p)=N, 음의 약수 포함, α와 β를 바꾼 짝은 같은 k | 근 · 곱 |
| 8 | 응용 | 객 | `product-from-squares-with-a-cross-term` | xy항이 있는 식을 (x−ay+u)²+(y−v)² 으로 묶음 | 제곱 |
| 9 | 응용 | 단 | `integer-pairs-after-multiplying-to-factor` | xy의 계수가 2라 양변에 2를 곱해 인수분해, 짝마다 정수인지 확인 | 곱 |
| 10 | 응용 | 객 | `sum-of-two-digit-numbers-by-digit-product` | 자릿수의 범위(1~9, 0~9)가 약수의 짝을 버림 | 문장 · 곱 |
| 11 | 응용 | 서 | `all-natural-pairs-of-reciprocal-sum` | 분모를 없애 (x−a)(y−b)=ab, 둘 다 음수인 짝은 크기로 버림 | 곱 |
| 12 | 응용 | 서 | `border-and-inner-tiles-of-a-rectangle` | 둘레의 타일 수와 안쪽 타일 수의 관계를 (m−4)(n−4)=N 으로, 안쪽이 있어야 함 | 문장 · 곱 |
| 13 | 심화하 | 객 | `right-triangles-with-a-given-leg` | (c−b)(c+b)=a², 두 인수의 홀짝이 같고 c−b<c+b | 문장 · 곱 |
| 14 | 심화하 | 객 | `parameter-when-one-root-is-an-integer` | 계수가 정수이고 x²의 계수가 1이면 한 근이 정수일 때 다른 근도 정수, 그다음 곱의 꼴 | 근 · 곱 |
| 15 | 심화하 | 단 | `integer-pairs-of-a-factorable-quadratic` | 문자가 둘인 이차식을 두 일차식의 곱으로, 짝마다 연립일차방정식의 해가 정수인지 | 곱 |
| 16 | 심화하 | 단 | `largest-constant-for-a-real-pair` | 완전제곱식의 합 = (상수) 꼴에서 실수인 해가 있을 조건, 가장 큰 k에서는 해가 하나 | 제곱 |
| 17 | 심화하 | 서 | `coefficients-from-integer-roots-and-a-relation` | 계수 사이의 관계를 두 근의 식으로 바꿔 곱의 꼴, 중근 · 순서를 바꾼 짝 | 근 · 곱 |
| 18 | 심화하 | 서 | `three-reals-from-chained-squares` | xy, yz항이 있어 차례로 묶어야 하는 세 제곱의 합 | 제곱 |
| 19 | 심화중 | 객 | `three-equal-reals-with-a-linear-condition` | x²+y²+z²−xy−yz−zx=½{(x−y)²+…} → x=y=z, 일차 조건으로 값 | 제곱 |
| 20 | 심화중 | 객 | `integer-pairs-of-quadratic-in-one-letter` | y가 일차인 것을 보고 y로 묶어 (x−p)(x+y+q)=N, x+y의 최댓값 | 곱 |
| 21 | 심화중 | 단 | `reals-from-squares-with-reciprocals` | x²+a²/x² 을 (x−a/x)²+2a 로, 근호 없이 x=±… 두 갈래 | 제곱 |
| 22 | 심화중 | 단 | `edges-of-a-box-from-surface-and-volume` | 높이가 정해진 직육면체의 겉넓이와 부피의 관계, 곱하는 수를 맞춰 인수분해, 순서 · 자연수 | 문장 · 곱 |
| 23 | 심화중 | 서 | `real-pair-by-discriminant-in-one-letter` | 완전제곱으로 묶으면 분수가 나오는 식을 x에 대한 이차방정식으로 보아 판별식 = −k(y−t)² | 판별 |
| 24 | 심화중 | 서 | `natural-pairs-of-weighted-reciprocal-sum-with-order` | a/x+b/y=1 에서 x<y 인 것만, 버린 짝의 까닭 둘(음수 · 순서) | 곱 |
| 25 | 심화상 | 객 | `reals-from-a-product-of-two-sums-of-squares` | (x²+p²)(y²+q²)=4pqxy 를 전개해 (xy−pq)²+(qx−py)²=0, 해가 둘 | 제곱 |
| 26 | 심화상 | 객 | `integer-pairs-of-difference-of-squares-with-linear-terms` | x²−y²+ax+by 를 (x+p)²−(y+q)² 로, 두 인수의 홀짝과 음의 약수 | 곱 |
| 27 | 심화상 | 단 | `largest-constant-for-a-real-triple` | 세 문자에서 실수인 해가 있을 조건의 끝값과 그때의 해 | 제곱 |
| 28 | 심화상 | 단 | `natural-pairs-of-cube-difference` | x³−y³=(x−y)(x²+xy+y²), x−y 의 후보마다 이차방정식 | 곱 |
| 29 | 심화상 | 서 | `real-pair-and-constant-by-discriminant` | 상수가 든 식을 한 문자에 대한 이차방정식으로 보아 판별식이 −k(일차식)²가 되는 상수를 정하고 그때의 해 | 판별 |
| 30 | 심화상 | 서 | `right-triangles-whose-area-is-a-multiple-of-perimeter` | 빗변을 없애려 제곱하면 생기는 근(빗변이 음수)을 버림, (a−4k)(b−4k)=8k² | 문장 · 곱 |

### 2.1 이웃 차시의 공개 유형과 견줌

| 이웃 유형 | 이 차시의 가까운 유형 | 다른 점 |
|---|---|---|
| HC10208 `two-squares-forced-to-vanish`(이차방정식이 실근을 가질 때 판별식에서 두 제곱의 합) | 1 · 6 · 8 · 18 | 판별식에서 출발하지 않는다. x, y의 등식을 처음부터 제곱의 합으로 묶는다 |
| HC10208 `integer-pairs-on-two-variable-equation`(x²−2xy+2y²+…=0 의 정수 순서쌍, 판별식으로 범위) | 없음 | 정수인 해를 판별식의 범위로 세지 않는다. 제곱의 합이 작은 수가 되는 정수 해도 넣지 않았다(같은 문제가 된다) |
| HC10208 `both-roots-integers-by-square-discriminant` | 7 · 14 · 17 | 판별식이 제곱수가 되는 조건을 쓰지 않는다 |
| HC10209 `natural-roots-by-shifted-product`(x²−kx+k+c=0 의 두 근이 자연수, k의 합) | 7 · 14 · 17 | 근이 정수라 음의 약수 짝까지 들고(7), 한 근만 정수라 하고(14), k가 아니라 계수 사이의 관계가 주어진다(17). HC10209 과 같은 «자연수 근 · k의 합»은 두지 않았다 |
| HC10208 `extreme-of-one-real-variable` · HC10209 `greatest-of-three-reals-with-fixed-sums` | 16 · 27 | 판별식으로 한 문자의 범위를 구하지 않는다. 제곱의 합 = (상수)에서 상수가 0 이상이어야 한다는 것만 쓴다 |
| HC10221 `two-digit-number-from-digit-squares-and-product` 등 자릿수 유형 | 10 | 연립이차방정식이 아니라 자릿수의 곱이 든 한 등식, 자릿수의 범위가 약수의 짝을 버린다 |
| HC10113 `integers-making-a-polynomial-quotient-integer` | 20 | 다항식의 나눗셈으로 몫과 나머지를 쓰지 않는다. y로 묶어 두 일차식의 곱으로 고친다 |
| HC10219~10221 의 직사각형 · 직각삼각형 활용 | 2 · 13 · 22 · 30 | 연립방정식의 해가 아니라 자연수인 변의 길이를 모두 찾는다 |

## 3. 저작 기록

| 난도 | 커밋 | 유형 | 파일 |
|---|---|---|---|
| 기본 | `8ece46473` | 1~6 | `indeterminate/d22a.ts` |
| 응용 | (이 커밋) | 7~12 | `indeterminate/d22b.ts` |

- 표를 세운 뒤 바꾼 것: 7과 10의 형식을 맞바꿨다(7 객 → 단, 10 단 → 객). 7의 답은 «k의 개수»라 오답 넷을 셈의 잘못(음의 약수를 뺌 · 차례를 바꾼 짝 · m²을 더하지 않음 …)으로 지으면 값이 둘 셋으로 겹쳐(예: N=6이면 4 · 8 · 2 · 2 · 2) 보기 넷이 서지 않는다. 10은 합이라 잘못마다 값이 갈린다. 9는 단답 그대로다. 2의 키는 표에 처음 적은 이름과 달라 코드 쪽(`sum-of-perimeters-when-area-exceeds-perimeter`)으로 고쳤다.
- 응용의 검산: 7은 정수 k를 −3,000~3,000에서 넣어 판별식이 제곱수이고 두 근이 정수인지 센다. 8은 기울기가 0인 점. 9는 |x|, |y| ≤ 120 격자. 10은 10~99를 모두 넣는다. 11은 x, y를 1~2n²+2n에서, 12는 m ≤ 60, n ≤ 400에서 타일을 공식 없이 센다(가장자리 = 전체 − 안쪽).
- 시험(`highIndeterminateItems.test.ts`)이 따로 다시 센다: 7은 근을 방정식에 넣어 보고, 10은 오답 여섯 가지를 적힌 잘못대로 다시 구한다. 11은 정수로 넓히면 해가 느는지(자연수 조건이 쓰이는지), 12는 «한 개 이상»이 적은 쪽에만 있고 빼면 답이 바뀌는지 본다(많은 쪽에서는 그 조건이 저절로 성립해 적지 않았다).
- 감사: 60문항 걸린 것 0 · 변조 266/266 거절 · 객관식 정답 번호 ② 5 · ③ 7 · ④ 8.
