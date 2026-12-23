# 공통수학1 확장 판 x1 — HC10101 ~ HC10103 (2026-12-23)

가지 `chrismathone/bank-high-common1-expand-20261223`. 운영 DB 쓰기, main 푸시, 채택 명부와 `highItemEntries.json` 커밋, 유료 API는 하지 않았다. 확장 판은 코드(유형의 `more`와 새 구조)로만 있고, 명부(`build.ts --edition x1`)는 커밋하지 않았다.

## 1. 결과

| 차시 | 공개 | 확장 | 합 | 늘린 공개 유형 | 새 구조 |
| ---- | ---- | ---- | -- | -------------- | ------- |
| HC10101 | 150 | 368 | 518 | 25 | 17 |
| HC10102 | 150 | 319 | 469 | 28 | 13 |
| HC10103 | 150 | 298 | 448 | 30 | 3 |
| 합 | 450 | **985** | 1,435 | 83 | 33 |

- 공개한 3,900문항의 글, 지문, 판 번호는 바뀌지 않았다. `adoption/run.ts verify`가 명부 sha `b24267554061…c821046`, 78묶음, 3,900행을 다시 만들고, `build.ts`(공개 판)가 `same: true`를 낸다.
- 확장 판 명부는 `build.ts --edition x1`로 만든다. 저장해 둔 명부가 없어 `same: false`(exit 1)로 끝나는 것이 정상이다. 행 수는 985이다.
- 세 차시로 3만 문항 목표의 약 3%다. 남은 차시(HC10104~)는 하지 않았다(6절).

### 칸마다의 문항 수(공개 + 확장)

| 난이도 | HC10101 객 · 단 · 서 | HC10102 객 · 단 · 서 | HC10103 객 · 단 · 서 |
| ------ | -------------------- | -------------------- | -------------------- |
| 기본 | 38 · 38 · 38 | 32 · 32 · 36 | 38 · 38 · 38 |
| 응용 | 38 · 37 · 38 | 26 · 32 · 35 | 28 · 28 · 28 |
| 심화하 | 30 · 38 · 34 | 30 · 32 · 36 | 28 · 28 · 28 |
| 심화중 | 29 · 45 · 29 | 29 · 38 · 32 | 26 · 28 · 28 |
| 심화상 | 29 · 32 · 25 | 19 · 38 · 22 | 28 · 28 · 28 |

칸마다 37~38문항이 목표였지만, 검토가 «수만 바뀐 문항»이라 한 것을 걷어 모자란 칸은 채우지 않았다(총괄 지시: 비슷한 문항으로 수를 채우지 않는다).

## 2. 설계

- **공개한 유형 늘리기**: `more`가 후보의 차례(`each`), 성립 조건(`test`), 갈래(`branch`), 같은 문항의 열쇠(`twin`), 확장 판에서만 쓰는 글 고침(`patch`)과 실제 오답(`wrong`)을 준다. 확장 판은 `<키>~2` 유형이고, 공개한 조건(`args`)은 얼려 둔다.
- **고르기**(`pickMore`): 정해진 차례로 고르고, 공개한 문항과 합쳐 한 갈래가 절반을, 한 답이 삼분의 일을 넘지 않는다. 한 유형은 열 문항까지.
- **겹침**: 발문 글자, 수를 배수로 바꾼 것, **꼴 열쇠**(`shapeKey` — x를 −x로, y를 −y로, 괄호 식 전체의 상수배, 인수 사이의 상수배 옮김), 유형의 `twin`(답에 쓰이는 값만)으로 막는다. 공개한 판의 발문도 견준다. 펼친 다항식의 계수는 조건 자체여서 상수배를 같다고 보지 않는다.
- **흠을 막는 것**: 검산기는 발문만 읽고 답을 다시 세운다(변조 시험: 수 하나를 바꾸면 답이나 중간값이 바뀌어야 한다). 확장 판의 검산은 `guard`로 성립 조건을 인쇄된 글에서 한 번 더 본다. 기계 표기(`+-`, `+ -`, `--`, `1x`, 물음표 …), 정답이 발문에 그대로 있는 것, 뜻 없는 오답 설명(«잘못 계산했다»)을 시험이 막는다. 풀이가 문제은행 칸 상한(10,000자)을 넘는 조건은 고르지 않는다.

## 3. HC10101

### 늘린 공개 유형(25) · 새 구조(17)
공개 유형은 대부분 9문항이고 degree-of-combination~2 2, six-arrangements~2 3, degree-by-parameter~2 5다. 새 구조는 ascending-nth-term, difference-arranged-by-x, sum-and-difference, constant-in-y, defined-operation, first-wrong-line, vanishing-term-values, odd-even-sums, two-combinations-both-low, parity-count, differences-and-total, lowest-with-fixed-sum, integer-pairs-linear, four-cyclic-sums, same-degree-for-all-k, **signs-to-constant**, **no-pair-for-k**(재검토 뒤 심화상에 더함).

### 걷은 것
ordered-splits는 늘리지 않았다(보기가 늘 같은 꼴).

### 마지막 고침(377 → 368)
| 번호 | 처리 |
| ---- | ---- |
| 1 | no-pair-for-k 발문 «두 식 …을 모두 만족하는 두 다항식 A, B가 존재하지 않도록», 기준 2 대안에 «A도 정해짐» |
| 2 | same-degree-for-all-k 발문 «a, b가 있으면 그 조건을 구하고», 흔한 오류 «a, b가 어떤 값이어도 된다», 부분 점수에 빠진 것을 적음, 삼차식의 기준 2 오류 «B의 x²항도 없어야 한다고 보아» |
| 3 | signs-to-constant: 상수가 되는 두 식의 값이 같으면 뺀다 |
| 4 | natural-multipliers-extreme~2: «끝까지 견주지 않았다»를 그 값이 나오는 순서쌍으로 적는다 |
| 5 | degree-of-combination~2: ㄴ과 ㄷ은 «같은 배수 하나 · 다른 배수 하나»여야 한다(6 → 2문항) |
| 6 | first-wrong-line: 대안 «줄을 찾고, 그 줄에서 부호가 잘못된 곳을 밝혀도 된다», 되풀이된 «㉠은 맞다» 지움 |
| 7 | 열쇠를 넓힘 — integer-pairs-linear(x²의 계수의 부호를 모두 뒤집음), no-pair-for-k(답 k · 부호만 다른 좌변), same-degree-for-all-k(A 하나에 한 문항), signs-to-constant(네 식 가운데 셋이 같음), drop-degree-multiplier~2(낮은 차수가 같고 k의 크기가 같음), choose-pair-lower-degree~2(두 식이 같음) |
| 8 | 표기 시험이 띄어 쓴 «+ -»도 막는다. 늘린 문항에는 걸린 것이 없다 |

## 4. HC10102

### 늘린 공개 유형(28) · 새 구조(14)
새 구조(남은 13): middle-of-two-quadratics, box-volume, missing-constant-from-coefficient, k-from-x-coefficient, garden-path, coefficient-sum-to-constants, even-degree-total, linear-chain-coefficient, shared-constant-cancels-cube, exponent-collisions, two-conditions-third-coefficient, symmetric-constants-product, cube-of-run. 처음 판의 15개에서 둘을 걷었다.

### 검토 반영(402 → 323)
| 검토 | 처리 |
| ---- | ---- |
| 막는 1 | two-misread-factors~2: 두 괄호의 x의 계수가 같으면 뺀다(만들기 `test`와 검산 `guard` 둘 다). **공개 판 다섯 문항은 모두 계수가 달라 같은 흠이 없다** |
| 막는 2 | four-linear-pair-sum~2: 오답 설명을 «a와 다른 상수항의 합을 곱하지 않고 a만 더했다»로. **공개-91의 보기도 같은 꼴이다(보고만)** |
| 3 | stretch-and-shrink~2 기준 1 오류를 «처음 넓이에서만»으로, missing-constant 기준 3 부분 점수, even-degree-total 첫 문장에 상수항, constant-positive-gap 기준 3 오류를 갈래마다(가장 가까운 쌍), constant-equals-linear-plus 대안 «양의 약수와 음의 약수», mirror-criterion에서 k=−1 · b=a 뺌, cross-equal-products의 되풀이 문장 |
| 4 | choose-factors-for-exponent: 2^k보다 큰 보기를 빼자 정답 자리가 ② · ③에 몰려 **걷었다** |
| 5 | symmetric-constants-product: 두 수의 곱의 합 대신 제곱의 합을 주어 x의 계수를 (a+b+c)²로 구하게 바꿨다 |
| 6 | equal-constants-redundant-condition: **걷었다** |
| 7 | shared-constant-cancels-cube: x의 계수 조건과 상수 p를 더함. k-from-x-coefficient · garden-path는 4문항 |
| 8 | prime-coefficient-total~2: **걷었다**(계수를 나누는 새 구조는 만들지 못했다) |
| 9, 12 | 열쇠 — natural-pairs-by-middle(곱 ab · 같은 식), square-with-unknown(일차항의 부호), mirrored-coefficients(x→−x), degrees-from-two-products, exponent-collisions(지수 간격), constant-positive-gap(합), outer-coefficients(두 상수항), coefficient-sum-to-constants(답), missing-constant(식 · 세우는 식), product-minus-product, added-instead-of-multiplied, letters-before-substitution, only-ends-remain(일차식의 근), ends-without-expanding(답에 쓰이는 값), degree-rules(참 · 거짓의 꼴) |
| 10 | box-volume · linear-chain-coefficient 4문항, count-pairs-in-long-product~2 1문항(경계가 답에 닿는 것만) |
| 11 | stretch-and-shrink~2: 가로 · 세로가 바뀌기만 하는 «그대로» 갈래를 뺌(8문항) |
| 기타 | lower-degree-by-relation: x²=px+q를 만족하는 실수가 없으면 뺌. expand-two-letters~2 오답 설명 |

조건만 바뀐 유형: two-misread-factors, mirror-criterion, lower-degree-by-relation과 열쇠를 넓힌 유형들. 글이 바뀐 유형: four-linear-pair-sum, stretch-and-shrink, expand-two-letters, ends-without-expanding, missing-constant-from-coefficient, even-degree-total, constant-positive-gap, constant-equals-linear-plus, cross-equal-products, symmetric-constants-product(새로 짬), shared-constant-cancels-cube(새로 짬).

## 5. HC10103

늘린 공개 유형 30개(prime-gap-of-cubes~2 7, 나머지 9), 새 구조 3개(chain-of-conjugates, square-of-conjugate-product, rectangle-versus-square — 기본 칸). 검토는 아직 받지 않았다. HC10102 검토의 1 · 3 · 7 · 9~12 가운데 기계로 할 수 있는 것(꼴 열쇠, 표기, 오답 설명의 뜻)은 처음부터 적용됐고, integers-from-sum-and-cubes~2의 10,000자를 넘는 풀이를 고르지 않게 했다. 난도와 «수만 바뀐 유형»은 검토를 받아야 안다.

## 6. 검사

| 검사 | 결과 |
| ---- | ---- |
| `highExpansion.test.ts`(23) | 통과 |
| `npm run type-check` | 통과 |
| `adoption/run.ts verify` | sha `b2426755…`, 78묶음, 3,900행 |
| `build.ts`(공개 판) | `same: true` |
| `build.ts --edition x1` | 985행(저장된 명부 없음) |

## 7. 걸린 시간(커밋 기준)
- HC10101: 첫 판 14:25, 독립 검토 반영 15:01, 재검토 반영 16:16, 마지막 고침 18:30 무렵
- HC10102: 첫 판 15:43(약 40분), 검토 반영 17:00~18:30
- HC10103: 첫 판 16:28(약 12분), 새 구조 16:49

## 8. 하지 않은 것
- HC10104 이후 차시. 하루에 세 차시로는 3만(공통수학1)과 10만(고등)에 크게 모자란다 — 차시당 약 330문항 · 2~3시간(검토 반영 포함)이다.
- HC10103 독립 검토.
- 공개 판의 흠 고침: 공개-91(four-linear-pair-sum의 같은 오답 설명), 공개-117 · 119(`kA+-6B`, `kA+-9B`)는 보고만 한다.
- 실물 인쇄 검수, 운영 적재.
