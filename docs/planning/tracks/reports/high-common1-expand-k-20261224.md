# 고등 공통수학1 확장 판 x1 — HC10301 경우의 수 · HC10302 순열 (2026-12-24)

가지 `BIGSHOL/bank-high-common1-expand-k-20261224` · 계획 `docs/planning/high-common1-30000-plan-20261223.md` §2 ~ 4 ·
앞선 확장 판 `high-common1-expand-20261223.md`의 틀(`more.ts` · `same.ts`)을 그대로 썼다.

## 1. 결과

| 차시 | 공개 | 확장 | 합 | 늘린 공개 유형 | 새 구조 |
| ---- | ---- | ---- | -- | -------------- | ------- |
| HC10301 경우의 수 | 150 | 156 | 306 | 23 / 30 (81문항) | 15 (75문항) |
| HC10302 순열 | 150 | 175 | 325 | 26 / 30 (100문항) | 15 (75문항) |
| 합 | 300 | **331** | 631 | 49 | 30 |

수는 모두 겹침 열쇠(공개 판 · 늘린 문항끼리의 `twin` · `same` · 비례 열쇠 · 정답 쌍둥이)로 거른 뒤의 것이다. 채우려고 넣은 문항은 없다.
8절의 검토 고침 뒤의 수다(첫 푸시 때 HC10302 는 177 — 고침에서 걸러진 조건이 있다).

### 칸마다의 문항 수(공개 + 확장)

| 난이도 | HC10301 객 · 단 · 서 | HC10302 객 · 단 · 서 |
| ------ | -------------------- | -------------------- |
| 기본 | 23 · 23 · 25 | 25 · 23 · 20 |
| 응용 | 25 · 21 · 16 | 18 · 25 · 20 |
| 심화하 | 24 · 20 · 20 | 21 · 23 · 24 |
| 심화중 | 16 · 16 · 18 | 23 · 19 · 23 |
| 심화상 | 25 · 19 · 15 | 18 · 25 · 18 |

칸마다 상한 37 ~ 38에 **모든 칸이 못 미친다.** 까닭은 셋이다.

1. 공개한 유형은 조건이 금방 마른다. 학생 · 카드 · 주사위의 수가 작아야 검산이 늘어놓을 수 있고(학생 여덟 · 열 명 이하),
   그 안에서 공개 판이 이미 쓴 조건 · 맞바꾼 조건(남녀 · 두 칸 · 두 모둠) · 같은 답의 조건을 빼면 셋 이하가 남는 유형이 많다.
   남는 조건도 공개한 채점 줄의 흔한 오류대로 계산한 값이 맞는 중간값과 같아지면(`rowFault`) 쓰지 않았다.
   그래서 0 · 1 · 3에 멈춘 유형은 `xk01.ts` · `xk02.ts`의 그 자리에 까닭을 주석으로 적었다.
2. 같은 판단 묶음은 다섯까지(`pickMore`의 갈래 절반 상한 포함)여서 한 유형이 칸을 채우지 못한다.
3. 새 구조는 칸마다 하나씩(다섯 문항)만 세웠다. 둘째 구조를 세우려던 후보는 아래 표에서 거의 다 «같은 판단» 또는 «뒤 차시의 도구»로 걷혔다.

가장 모자란 칸: HC10301 심화상 서술형 15 · 응용 서술형 16 · 심화중 객관식 · 단답형 16, HC10302 심화상 객관식 18 · 심화하 서술형 19 · 심화중 단답형 19.
심화중 · 심화상 칸은 둘 다 비지 않았다(새 구조 한 개 이상).

## 2. 지킨 것

- 공개한 문항은 바꾸지 않았다(`adoption/run.ts verify` — 아래 5절).
- 다른 차시의 파일은 건드리지 않았다. `high/index.ts`에는 `xk01` · `xk02` 두 줄만, 시험은 차시마다 새 파일
  (`highExpansionHC10301.test.ts` · `highExpansionHC10302.test.ts`).
- 공통 틀 변경 둘(덧붙임만):
  - `counting/kit.ts` — `ROW_VALUES`(WeakMap). `row()`가 만든 채점 줄의 «맞는 값 · 흔한 오류의 값 · 대안의 값»을 적어 두어,
    `xkit.ts`의 `rowFault`가 «흔한 오류대로 하면 답이나 맞는 중간값이 나온다»를 문항마다 막는다. 기존 동작은 그대로다.
    검토 고침에서 `row(…, final?)` 인자 하나를 더했다(`ROW_VALUES` 의 `final` 칸) — «그 흔한 오류대로 끝까지 풀었을 때의 답».
    넘기지 않으면 예전과 같다.
  - `more.ts` `machine()`의 «빈 묶음» 규칙을 `/\(\)|\{\}(?!_)/`로(리드 승인 msg_25e627844d19). 순열의 수
    `{}_{n}\mathrm{P}_{r}`의 앞 첨자 자리 «{}»가 막혀 HC10302의 늘린 문항이 모두 걸렸다. 따로 커밋했고, 다른 «{}»(`x^{}` · `{}+2` ·
    `a{}b`)는 여전히 막는다는 시험을 붙였다.
- 조립제법을 배우는 차시: `p06.ts:1` = HC10106. 두 차시의 글에 «조립제법»이 없음을 시험이 본다.
- HC10301에는 순열 · 조합의 기호와 계승이, HC10302에는 조합의 기호와 말이 없다. 둘 다 원순열 · 중복순열 · 중복조합 ·
  같은 것이 있는 순열 · 확률의 말이 없다.

## 3. HC10301 경우의 수

### 늘린 공개 유형(23)

| 유형 | 늘림 | 유형 | 늘림 |
| ---- | ---- | ---- | ---- |
| dice-sum-multiple-or-difference | 5 | weighted-sum-natural-solutions | 5 |
| rice-or-noodle-with-drink | 3 | square-or-cube-divisors | 5 |
| coin-payment-methods | 3 | grid-shortest-with-missing-street | 5 |
| natural-pairs-below-line | 5 | digit-sum-multiple-of-three | 1 |
| divisors-not-multiple-of-k | 5 | exact-amount-with-limited-coins | 1 |
| round-trip-through-other-town | 5 | dice-middle-compared | 1 |
| three-digit-numbers-repeated-digits | 5 | grid-avoid-point-with-missing-street | 2 |
| two-reps-from-different-grades | 5 | neighbouring-digits-close | 5 |
| distinct-payment-amounts | 5 | stairs-step-or-skip | 5 |
| three-digit-digit-product | 1 | dice-largest-minus-smallest | 1 |
| natural-triples-in-order-with-sum | 1 | triangles-from-whole-numbers | 3 |
| dice-product-multiple-of-two-primes | 4 | | |

늘리지 않은 일곱: dice-coefficients-quadratic-roots · gifts-returned-to-owner · lattice-points-under-absolute-sum(남는 조건에서
공개한 채점 줄의 흔한 오류가 맞는 값과 같아지거나 갈래 절반 상한) 과 `more`를 두지 않은 넷(조건이 공개 판에서 다 쓰였다).

### 새 구조(15) — 칸마다 하나

| 칸 | 유형 | 갈래 |
| -- | ---- | ---- |
| 기본 객 | multiples-of-two-numbers-up-to-n | 어느 것의 배수도 아님 / 한쪽의 배수만 / 어느 하나의 배수 |
| 기본 단 | common-divisors-of-two-numbers | 공약수 전체 / 짝수인 공약수 / 홀수인 공약수 |
| 기본 서 | product-of-two-naturals-ordered-pair | 제곱수, x≤y / 제곱수, x<y / 제곱수가 아님 |
| 응용 객 | squares-in-board | 모든 크기 / 한 변이 2칸 이상 / 한 변이 짝수 칸 |
| 응용 단 | three-dice-sum | 합이 s, 6을 넘는 눈 없음 / 합이 s, 6을 넘는 눈을 뺌 / 합이 s 이하 |
| 응용 서 | sum-of-divisors-by-expansion | 약수 전체 / 홀수인 약수 / 짝수인 약수 |
| 심화하 객 | numbers-from-digits-up-to-bound | 0이 있고 상한 자신을 셈 / 0이 있고 상한 자신은 셀 수 없음 / 0이 없음 |
| 심화하 단 | two-draws-sum-multiple-by-remainder | 나머지마다 개수가 같음 / 개수가 다르고 m이 홀수 / 개수가 다르고 m이 짝수 |
| 심화하 서 | numbers-containing-a-digit | 숫자 0을 포함 / 0이 아닌 숫자, 세 자리 / 0이 아닌 숫자, 네 자리 |
| 심화중 객 | numbers-with-k-divisors-up-to-x | 약수 4개 / 약수 6개 / 약수 8개 |
| 심화중 단 | ball-passing-back-to-start | 다시 A에게 / 정해진 다른 사람에게 / 처음으로 다시 A에게 |
| 심화중 서 | smallest-number-with-k-divisors | 꼴이 둘 / 꼴이 셋 이상 / 홀수 |
| 심화상 객 | pairs-with-given-lcm | 순서 있음 / a≤b / 모두 짝수 |
| 심화상 단 | unit-fraction-sum-pairs | 순서쌍 모두 / x≤y / x<y |
| 심화상 서 | squares-on-lattice-points | 모두, 정사각형 판 / 모두, 직사각형 판 / 기울어진 것만 |

### 새 구조 후보와 걷은 까닭(HC10301 — 후보 23)

| 후보 | 처분 | 까닭 |
| ---- | ---- | ---- |
| 위 15개 | 채택 | |
| 최대공약수 · 최소공배수 쌍 | 걷음 | pairs-with-given-lcm 과 같은 판단(소인수마다 지수 고르기) |
| 세 주사위 합이 13 이상 | 걷음 | 합 s와 21−s가 맞바뀌어 «합 8 이하»와 같은 문항(대칭 쌍둥이) |
| 공 주고받기를 세 사람으로 | 걷음 | 단계마다 받을 사람이 둘뿐이어서 표 없이 바로 세어진다(심화중의 판단이 서지 않음) — 넷 이상만 씀 |
| 바둑판의 직사각형 | 걷음 | 가로선 · 세로선 두 개 고르기가 조합(뒤 차시) |
| 정다각형의 대각선 | 걷음 | 조합(뒤 차시) |
| 지도 칠하기 | 걷음 | 그림이 있어야 조건이 서고, 그림 없는 발문으로 쓰면 공개 유형(곱의 법칙)과 같은 판단 |
| 편지를 다른 봉투에(완전순열) | 걷음 | 공개 유형 gifts-returned-to-owner 와 같은 판단 |
| 두 주사위 곱이 제곱수 | 걷음 | 공개 유형 dice-product-multiple-of-two-primes 와 같은 판단(순서쌍 늘어놓기) |

## 4. HC10302 순열

### 늘린 공개 유형(26)

| 유형 | 늘림 | 유형 | 늘림 |
| ---- | ---- | ---- | ---- |
| flag-signals-up-to-r | 5 | even-numbers-with-zero | 3 |
| relay-order-from-team | 5 | exactly-k-between | 1 |
| distinct-digit-numbers-with-zero | 5 | numbers-greater-than-bound | 5 |
| permutation-equation-for-n | 3 | officers-with-conditions | 3 |
| odd-or-even-last-digit | 5 | boys-at-ends-girls-apart | 3 |
| gaps-not-adjacent | 3 | sum-of-all-numbers | 1 |
| ends-from-group | 5 | car-seats-parents-drive | 3 |
| rank-in-increasing-order | 5 | multiples-of-three-distinct-digits | 5 |
| at-least-one-end | 5 | consecutive-cards-not-adjacent | 3 |
| adjacent-and-separated-pairs | 3 | digit-sum-distinct-digits | 5 |
| two-place-restrictions | 3 | kth-even-number | 5 |
| kth-number-with-zero | 5 | multiples-of-four-distinct-digits | 5 |
| two-shelves-same-shelf | 3 | two-rows-photo | 3 |

늘리지 않은 넷: bundle-neighbors(남는 조건마다 공개한 채점 줄의 흔한 오류의 값이 다른 줄의 맞는 값과 같다) · alternate-two-groups
(인원 차 1 이하 · 합 8 이하의 조건을 공개 판이 다 썼다) · twins-stand-together · exactly-one-same-gender-neighbor(갈래 절반 상한).
늘린 문항은 `spread`로 조건을 고루 섞었다(잇닿은 조건 «2134 · 2143 · …»이 한 유형에 몰리던 것을 고침).
two-shelves-same-shelf 는 «이웃하지 않음» 틀에서 자리가 둘인 칸이 늘 0가지가 되어, 두 칸 모두 자리 셋 이상만 받는다.

### 새 구조(15) — 칸마다 하나

| 칸 | 유형 | 갈래 |
| -- | ---- | ---- |
| 기본 객 | people-in-fixed-places | A가 맨 앞 또는 맨 뒤 / 맨 앞과 맨 뒤 아님 / 바로 앞 |
| 기본 단 | consecutive-permutation-numbers | nPr · nP(r+1)로 n / 같은 둘로 r / nPr · (n−1)P(r−1)로 r |
| 기본 서 | password-letters-then-digits | 제한 없음 / 숫자 첫 자리 0 없음 / 숫자 끝자리 짝수 |
| 응용 객 | order-by-swapping-people | A가 B, C보다 앞 / A는 C보다 뒤, B보다 앞 / A는 B보다 앞, 이웃하지 않음 |
| 응용 단 | numbers-using-given-cards | 1을 씀 / 1과 2를 모두 씀 / 1은 쓰고 2는 쓰지 않음(세 · 네 자리만) |
| 응용 서 | pair-together-and-third-person | C는 양 끝 아님 / 맨 앞 아님 / 묶음과 떨어짐 |
| 심화하 객 | seats-in-rows-neighbors | 이웃함 / 이웃하지 않음 / 같은 줄, 이웃하지 않음 |
| 심화하 단 | odd-even-digit-patterns | 홀짝이 번갈아 / 짝수끼리 떨어짐 / 곱이 짝수이고 일의 자리는 홀수 |
| 심화하 서 | books-of-three-subjects | 과목마다 이웃하고 수학책이 끝 / 국어는 이웃, 수학은 떨어짐 / 두 묶음이 떨어짐 |
| 심화하 서 | officers-by-gender(검토로 심화상에서 옮김) | 남녀 모두 뽑힘 / 회장과 부회장이 모두 남학생은 아님 / 여학생 두 명 이상 |
| 심화중 객 | largest-or-smallest-digit-place | 맨 앞이 가장 큼 / 일의 자리가 가장 큼 / 맨 앞이 가장 작음 |
| 심화중 단 | digit-sum-parity-three-digits | 합이 짝수 / 합이 홀수 / 양 끝의 합은 짝수, 세 수의 합은 홀수 |
| 심화중 서 | couples-standing-together | 번갈아 서고 두 부부가 떨어짐 / 양 끝이 남자이고 A는 가운데 / 두 부부가 떨어짐 / 남자끼리 떨어짐 |
| 심화상 객 | two-seat-benches | 한 쌍만 같은 의자 / 두 쌍 모두 다른 의자 / 세 명 모두 다른 의자, 맨 왼쪽에 한 명 |
| 심화상 단 | multiples-with-last-digit | 6의 배수 / 3의 배수인 홀수 / 15의 배수 |

심화상 서술형에는 지금 새 구조가 없다(임원 유형을 옮긴 자리 — 확장 단계에서 채운다).

### 새 구조 후보와 걷은 까닭(HC10302 — 후보 26)

| 후보 | 처분 | 까닭 |
| ---- | ---- | ---- |
| 위 15개 | 채택 | |
| 자리마다 홀짝이 정해진 수 | 바꿈 | 곱 하나로 끝나 심화하의 경우 나누기가 없다 → «짝수끼리 떨어짐»(쓰인 짝수의 개수로 나눔) |
| 완전순열(자기 자리가 아닌 곳) | 걷음 | 자리를 고르는 데 조합이 들고, HC10301의 공개 유형과 같은 판단 |
| A, B, C가 이 차례(순서 고정) | 걷음 | 같은 것이 있는 순열의 방법 그대로 |
| 네 자리 수의 합의 홀짝 | 걷음 | 홀수가 올 자리 고르기가 조합 |
| 원탁에 앉기 | 걷음 | 원순열(쓰지 않는 말) |
| 같은 숫자를 다시 쓰는 비밀번호 | 걷음 | 중복순열 |
| 사전식 k번째 수 | 걷음 | 공개 유형 kth-number-with-zero · rank-in-increasing-order 와 같은 판단 |
| 남녀가 이웃하지 않게 서기 | 걷음 | 공개 유형 boys-at-ends-girls-apart · gaps-not-adjacent 와 같은 판단 |
| 응용 단답형의 «적어도 한 명» 임원 | 걷음 | numbers-using-given-cards(여사건 · 포함 배제)와 같은 판단이라 심화상 서술형(officers-by-gender)으로 올림 |
| 대각선도 이웃으로 보는 의자 배치 | 걷음 | 발문의 «이웃»을 그림 없이 정하기 어렵다 — 오답의 흔한 오류로만 씀 |
| «2인용 의자» 발문 | 고침 | 수식 밖 숫자 → «두 사람이 앉는 긴 의자» |

## 4-1. 검토 고침(msg_11fc657e905b · msg_72565e4c41ab)

### 공통 결정을 시험으로

- **흔한 오류는 끝까지 이어져 다른 답이 나와야 한다.** 새 구조의 서술형은 줄마다 `row(…, final)`로 끝까지 따라 푼 답을 적고,
  늘린 공개 유형은 `finals(key, …)`(`xkit.ts`)로 조건에서 다시 계산한다. `audit`이 `rubricFault`(= `rowFault` + `finalFault`)로
  막고, 차시 시험 «서술형의 채점 줄마다 흔한 오류를 끝까지 따라 푼 답이 있고, 그 답은 정답이 아니다»가 두 차시의 늘린 · 새 서술형
  전부를 본다.
- **객관식 오답 풀이는 적힌 대로 계산하면 그 보기의 값이 나온다.** 차시 시험이 늘린 · 새 객관식 문항의 오답 풀이 전부에서
  «식=그 보기의 값» 또는 그 값 자체가 적혀 있는지 본다(값이 틀린 계산은 기존 «적힌 계산» 시험이 본다).
- 맞는 다른 풀이는 뒤 기준에도 짝을 지었다(기준 1의 대안을 2 · 3에 이어 씀).
- 세는 식의 수가 모두 같은 문항은 `same` · `twin` 열쇠로 막았다(공개 문항 포함 — 의자 배치는 가로 · 세로를 맞바꾼 것과
  «이웃함 / 이웃하지 않음»을 한 열쇠로, 바둑판은 돌리기 · 뒤집기 열쇠로).

### HC10302 새 구조 — 검토 번호별

| 번호 | 유형 | 고친 것 |
| ---- | ---- | ------- |
| 55 · 58 | people-in-fixed-places | 첫 틀을 «A가 맨 앞 또는 맨 뒤»(양 끝 중 하나로 나눔)로. 일곱 명 미만 제외 |
| 61 ~ 65 | consecutive-permutation-numbers | 큰 값 하나로 n, r이 정해지는 조건 제외 · 30만 넘는 값 제외 · 검산을 곱으로 다시 셈 |
| 66 ~ 70 | password-letters-then-digits | 기준 2 부분점수에 «두 부분을 곱했으나 숫자 부분을 잘못 셈» · 끝까지 푼 답 |
| 71 ~ 74 | order-by-swapping-people | 대칭으로 나누는 풀이를 걷고 A의 자리로 나누어 더하는 세 틀로 새로 씀 |
| 77 · 79 | numbers-using-given-cards | 두 자리 수 제외(세 · 네 자리만) |
| 80 · 81 | seats-in-rows-neighbors | 이웃함 · 이웃하지 않음을 한 열쇠로(서로 나머지) · 셋째 틀을 «같은 줄에서 이웃하지 않음»으로 · 3×3 에 오답 하나 더함 |
| 91 · 93 | odd-even-digit-patterns | 12, 6, 20의 출처를 ${}_{4}\mathrm{P}_{2}=12$ 꼴로 적음 |
| 94 | 〃 | 셋째 틀을 «곱이 짝수이고 일의 자리는 홀수»로(일의 자리를 정한 뒤 여사건) |
| 98 · 101 | books-of-three-subjects | 영어책 한 권이면 «영어책의 양옆 2곳»으로 · 기준 2의 만점 글에 묶음 안의 차례를 적음 |
| 99 | 〃 | 첫 틀에 «맨 왼쪽 또는 맨 오른쪽에 수학책»을 더함(묶음을 꽂는 6가지에서 2가지를 뺌) |
| 123 | digit-sum-parity-three-digits | 셋째 틀에 «세 수의 합은 홀수»를 더해 양 끝의 홀짝으로 나눔 |
| 133 ~ 136 | couples-standing-together | 기준 1의 흔한 오류가 끝까지 이어지게 · 첫 두 틀에 조건을 더함(A, B 떨어짐 / A는 양 끝 아님) · 부부 셋에서 조건 둘 제외 |
| 145 ~ 149 | two-seat-benches | 계승을 $8!=…=40320$ 꼴로 적음 |
| 147 | 〃 | 셋째 틀에 «맨 왼쪽 의자에는 셋 가운데 누군가»를 더함(누가 앉나 / 여사건) · 의자 셋 제외 |
| 160 ~ 164 | multiples-with-last-digit | 묶음마다 만드는 수를 적음 · 홀수 · 15의 배수 틀의 일의 자리 문장을 조건대로(161 · 163 · 164) |
| 170 ~ 174 | officers-by-gender | 171 발문을 «회장과 부회장이 모두 남학생인 경우는 없도록»으로 · 172 · 174 는 두 성별 모두 네 명 이상 · 셋째 틀을 «여학생이 적어도 두 명»으로 · 남학생 수로 나누는 풀이를 기준 1 · 2의 대안에 · 심화상 → 심화하 |

- 같은 꼴의 «~이면 ~인 경우»는 두 차시의 다른 문항(공개 포함)에서 찾지 못했다.
- 대칭으로 나누는 해설은 두 차시에서 하나 남았다 — HC10301 ball-passing-back-to-start 둘째 틀의 «A가 아닌 사람은 처지가 같으므로
  ÷(k−1)». 까닭을 적은 맞는 풀이라 두었다(값만 적은 해설이 아님).

### HC10301 · HC10302 늘린 공개 유형 — 비웠던 열한 유형을 되살림(msg_72565e4c41ab)

공개한 글의 흠은 늘린 판에서만 `patch`로 고쳤다(공개 문항은 그대로 — verify). 발문 틀을 바꾼 유형은 없어 `prompt` 칸(expand-n
`9c55df53b`)은 들이지 않았다.

| 유형 | 늘림 | 고친 것 |
| ---- | ---- | ------- |
| divisors-not-multiple-of-k | 5 | 기준 1 · 3에 «약수를 빠짐없이 늘어놓아 셈» 대안 |
| three-digit-digit-product | 1 | 나오지 않는 묶음 꼴의 문장을 뺌 |
| natural-triples-in-order-with-sum | 1 | 기준 1의 흔한 오류(x<y<z로 읽음)가 끝까지 이어지게 · $y$ 하나뿐인 줄 |
| grid-shortest-with-missing-street | 5 | 기준 1에 «전체에서 끊긴 길을 지나는 길을 뺌» 대안 · 돌리기 · 뒤집기 열쇠 |
| digit-sum-multiple-of-three | 1 | «나머지가 0인 숫자는 k개만 쓴다» → «백의 자리에 쓸 수 있는, 나머지가 0인 숫자는 k개이다» |
| exact-amount-with-limited-coins | 1 | 500원짜리가 금액을 넘는 개수의 경우를 한 문장으로 |
| grid-avoid-point-with-missing-street | 2 | P에 0을 적는 방법을 기준 1 · 2 · 3에 · 열쇠 |
| dice-middle-compared | 1 | 기준 1 · 2에 «a의 값으로 나눔» 대안 |
| dice-largest-minus-smallest | 1 | 차가 5이면 «1부터 1까지»를 «가장 작은 수는 1, 가장 큰 수는 6뿐»으로 |
| at-least-one-end(HC10302) | 5 | 기준 1 · 2에 세 경우로 나누는 대안 · 기준 2의 흔한 오류를 «양 끝이 모두 시집인 경우를 뺌»으로 |
| exactly-k-between(HC10302) | 1 | 여사건 대안 · 위 끝이 쓰이지 않는 조건 제외 |

0에 남은 유형(공개 판이 조건을 다 썼거나 공개와 같은 문항만 나옴): dice-coefficients-quadratic-roots · gifts-returned-to-owner ·
lattice-points-under-absolute-sum · alternate-two-groups.

### 공개 문항의 흠(공개한 글은 고치지 않았다 — 늘린 판에서만 고침)

공개 문항에 늘린 판의 `patch`를 대어 글이 바뀌는 문항만 적었다(`#`은 그 유형의 공개 문항 차례, 1부터). 틀린 답 · 답이 갈리는
공개 문항은 찾지 못했다.

| 유형(가족 ID) | 공개 문항 | 흠 | 고칠 문장 |
| ------------- | --------- | -- | --------- |
| reasoning-h1-0301-divisors-not-multiple-of-k | #1 ~ #5 | 약수를 늘어놓아 바르게 센 풀이가 기준 1 · 3의 점수를 잃는다 | 기준 1 대안 «또는 N의 양의 약수 (개수)개를 빠짐없이 늘어놓았다» · 기준 3 대안 «또는 늘어놓은 약수 가운데 k의 배수가 아닌 것을 골라 세어 (값)개» |
| h1-short-0301-three-digit-digit-product | #2 ~ #5 | 해설 셋째 줄이 그 수에서 나오지 않는 묶음 꼴의 개수까지 적는다 | 나오는 꼴만 «세 숫자가 모두 다르면 … 6개, 같은 숫자가 둘이면 … 3개이다» |
| reasoning-h1-0301-natural-triples-in-order-with-sum | #1 ~ #5 | 기준 1의 흔한 오류를 끝까지 따라가면 정답과 이어지지 않는다(다음 줄과 끊김) | «x<y<z로 잘못 읽어 x≤(top−1)로 정했다» |
| reasoning-h1-0301-grid-shortest-with-missing-street | #1 ~ #5 | 기준 1에 «모든 길에서 끊긴 길을 지나는 길을 빼는» 풀이가 없다 | 기준 1 대안에 «끊긴 길의 두 끝까지 가는 길 수와 거기서 B까지 가는 길 수를 곱해 모든 길에서 뺀다» |
| h1-mcq-0301-digit-sum-multiple-of-three | #1 ~ #5 | «나머지가 0인 숫자는 k개만 쓴다» — 0을 쓰지 못하는 것은 백의 자리뿐 | «백의 자리에 쓸 수 있는, 나머지가 0인 숫자는 k개이다» |
| reasoning-h1-0301-grid-avoid-point-with-missing-street | #1 ~ #5 | 표에 P를 0으로 적는 풀이가 기준 1 · 2에 없다 | 기준 1 · 2 · 3 대안에 «P에 0을 적고 차례로 더함» |
| reasoning-h1-0301-dice-middle-compared | #1 ~ #5 | 기준 1 · 2에 a의 값으로 나누는 풀이가 없다 | «a의 값으로 나눈 경우는 … (합)» |
| reasoning-h1-0302-at-least-one-end | #1 ~ #5 | 기준 2의 흔한 오류가 맞는 풀이의 앞부분이다 · 세 경우로 나누는 풀이가 없다 | 흔한 오류 «양 끝이 모두 소설책인 경우 대신 양 끝이 모두 시집인 경우를 빼어 (값)» · 대안 «한쪽 끝만 시집 · 다른 쪽만 시집 · 양 끝 모두 시집» |
| reasoning-h1-0302-exactly-k-between | #1 ~ #5 | 여사건 풀이가 없다 | 기준 2 대안 «이웃하는 경우와 사이가 k명보다 많은 경우를 모든 경우에서 뺀다» |
| h1-short-0302-kth-number-with-zero | #1 ~ #5 | 받침이 없거나 ㄹ인 수 뒤의 «으로»(#1 «$301$으로» · «$3014$으로», #2 «$305$으로», #3 «$35$으로», #4 «$4$으로» · «$41$으로», #5 «$32$으로») · #2 «가운데 $10-9=1$번째이다» · #3 «$17-16=1$번째» | «$301$로 시작하는» 꼴로 · «…개이고 $10-9=1$이므로 구하는 수는 … 가운데 첫째이다» |
| h1-short-0302-kth-even-number | #1 ~ #5 | 같은 «으로»(#1 «$31$ · $314$으로», #2 «$5$ · $51$ · $512$으로», #3 «$32$으로», #4 «$32$ · $3265$으로», #5 «$5$ · $54$으로») · «가운데 $1$번째이다» | «…로 시작하는» · «가운데 첫째이다» |
| h1-mcq-0302-consecutive-cards-not-adjacent | #1 | 보기 ④의 오답 풀이가 무엇을 뺐는지 적지 않는다 | «1과 2가 이웃하지 않는 3600가지에서 1과 2는 이웃하지 않고 2와 3은 이웃하는 1200가지를 빼어, 두 쌍이 모두 이웃하지 않는 경우의 수 3600−1200=2400을 답으로 썼다» |

exact-amount-with-limited-coins · dice-largest-minus-smallest · even-numbers-with-zero 의 흠은 늘린 조건에서만 생긴다(공개 문항에 대면 글이
바뀌지 않는다). exactly-k-between 의 «위 끝이 쓰이지 않음»도 늘린 조건(5명 · 사이 3명)에서만 생긴다.

## 5. 검사

(아래 결과는 마지막 실행의 것이다.)

| 검사 | 결과 |
| ---- | ---- |
| 공통 시험 `highExpansion.test.ts`(검산 · 발문 변조 · 겹침 · 상한) | (실행 뒤 채움) |
| `highCountingItems.test.ts` | (실행 뒤 채움) |
| `highExpansionHC10301.test.ts` 8개 | (실행 뒤 채움) |
| `highExpansionHC10302.test.ts` 9개 | (실행 뒤 채움) |
| `npm run type-check` | (실행 뒤 채움) |
| `adoption/run.ts verify` | (실행 뒤 채움) |

- 모든 답은 `check`가 발문의 수만 읽어 늘어놓아 센 값과 같다(검산이 만들기를 쓰지 않는다). 발문 변조 시험은 공통 시험이 본다.
- 읽은 문항: HC10301 새 구조 75 + 늘린 유형 갈래마다 하나 이상, HC10302 새 구조 75(고친 뒤 다시 읽은 15 포함) + 늘린 유형마다 첫 문항 전문과
  모든 문항의 조건. 읽고 고친 것: «없고이므로»(임원 문장) · 수식 밖 «2인용» · 홀짝 둘째 틀 · 의자 배치의 가로세로 맞바꿈 쌍둥이 ·
  가장 큰 숫자 자리의 오답 부족.
- 시험이 잡아 고친 것(HC10302): 새 구조 객관식 다섯 유형에서 정답 번호가 한 유형 안에서 겹쳤다(한 번호가 3분의 1을 넘음).
  정답보다 작은 쪽이나 큰 쪽의 실제 잘못이 넷이 안 되어 ① · ⑤에 놓을 수 없던 조건이 많았다 → 유형마다 실제 잘못의 값을
  더하고(설명대로 계산하면 그 값), 학생 넷인 조건을 뺐다. 다섯 유형 모두 ① ~ ⑤가 한 번씩이고 더한 오답 설명 25문항을 다시 읽었다.
  늘린 유형 odd-or-even-last-digit 은 두 자리 수에서 공개한 대안 풀이가 «$7=7$가지»를 적어 두 자리 조건을 받지 않는다.

## 6. 하지 않은 것

- 칸을 37 ~ 38까지 채우지 않았다(1절의 까닭 — 채우려고 같은 판단을 넣지 않음).
- 둘째 새 구조는 세우지 못했다(후보 표).
- 실물 인쇄 검수 · 운영 DB 적재 · 채택 명부 · `highItemEntries.json`은 이 일의 범위 밖이다.

## 7. 걸린 시간

(마지막에 채움)
