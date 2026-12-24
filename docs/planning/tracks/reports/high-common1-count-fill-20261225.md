# 고등 공통수학1 HC10301 · HC10302 마지막 채우기 (2026-12-25)

가지 `BIGSHOL/bank-high-common1-count-fill-20261225` (바탕 `8dc7bd9f8` — 두 차시의 마지막 통과본) · 앞 보고서
`high-common1-expand-k-20261224.md` · `high-common1-counting-20261223.md` · task_6035edf3d8b3.

앞 담당이 «더 없다»고 멈춘 차시라 같은 길(공개 유형에 조건 더하기 · 새 구조 칸마다 하나)로 다시 찾지 않았다. 칸을 세어
빈 칸을 적고, 앞 차시의 판단을 이은 통합 · 자료를 읽어 조건을 세우는 것 · 틀린 풀이 고치기 · 상수를 거꾸로 찾기의 차례로 찾았다.
조합의 수 · 조합의 기호 · 확률은 쓰지 않는다. HC10301 에는 순열의 기호와 계승도 쓰지 않는다.

## 1. 바탕의 칸(공개 + 확장, 8dc7bd9f8 의 `draft-rows.ts` 로 셈)

HC10301 358(공개 150 · 확장 208) · HC10302 367(공개 150 · 확장 217).

| 난도 | HC10301 객 · 단 · 서 | HC10302 객 · 단 · 서 |
| ---- | -------------------- | -------------------- |
| 기본 | 23 · 23 · 25 | 23 · 23 · **20** |
| 응용 | 25 · **21** · 22 | 26 · 25 · **20** |
| 심화하 | 24 · 28 · **20** | 21 · 23 · 24 |
| 심화중 | 22 · **20** · 28 | 23 · 26 · 33 |
| 심화상 | 25 · 27 · 25 | **18** · 25 · 37 |

굵은 것이 차시마다 가장 모자란 칸이다. 갈래로 보면 HC10301 에는 **틀린 풀이를 고치는 유형과 상수를 거꾸로 찾는 유형이 하나도
없다**(HC10302 에는 `fix-solution-books-with-given` · `people-count-from-ratio` · `permutation-equation-for-n` 이 있다).

## 2. 후보 표 — 짓기 전에 적은 것

| # | 차시 | 유형 | 난도 · 형식 | 결정적인 판단 | 가까운 앞 유형과 다른 점 |
|---|---|---|---|---|---|
| 1 | HC10301 | `count-to-n-by-periodic-multiples` (개수로 n 의 범위) | 심화중 단답형 | 조건에 맞는 수가 최소공배수마다 같은 개수씩 나오므로 묶음의 수로 k번째 수를 찾고, n 의 최댓값 · 최솟값 · 개수는 k번째와 (k+1)번째 수 사이로 정한다 | `multiples-of-two-numbers-up-to-n` 은 n 을 주고 센다. 여기는 개수를 주고 n 을 거꾸로 — 경계(다음 수가 나오기 바로 앞)가 답을 정한다 |
| 2 | HC10301 | `complex-power-of-two-draws` ★복소수 | 심화중 객관식 | $(1+i)(1-i)=2$ 로 짝을 지워 $(1+i)$ 또는 $(1-i)$ 의 $\lvert a-b\rvert$ 제곱으로 줄이고, 그 거듭제곱이 4마다(부호까지는 8마다) 되풀이되므로 $a-b$ 를 가른다 | `two-draws-sum-multiple-by-remainder` 는 합의 나머지로 가른다. 여기는 식을 먼저 줄이는 판단이 있고, $a<b$ 이면 켤레 쪽으로 바뀐다 |
| 3 | HC10301 | `solution-count-to-n` (해의 개수로 n) | 심화하 단답형 | 해의 개수를 한 문자의 값마다 더해 n 의 식으로 나타내고, n 의 홀짝에 따라 식이 갈리면 둘 다 세운 뒤 방정식의 자연수 근을 가린다 | `weighted-sum-natural-solutions` · `natural-triples-in-order-with-sum` 은 n 을 주고 센다. 여기는 개수에서 n — 이차방정식 · 홀짝의 두 식 |
| 4 | HC10301 | `fix-divisor-count` (틀린 풀이 고치기) | 심화하 서술형 | A 의 셈이 곱의 법칙의 조건을 어긴 자리를 찾는다 — 서로소가 아닌 두 수로 나누면 같은 약수가 여러 번 나오고, 지수 0 을 빼면 그 소인수가 없는 약수가 빠진다 | `divisors-not-multiple-of-k` · `sum-of-divisors-by-expansion` 은 바르게 센다. 여기는 틀린 셈의 까닭을 밝히고 고친다 |
| 5 | HC10302 | `permutation-inequality-for-n` | 기본 서술형 | ${}_{n}\mathrm{P}_{r}$ 를 n 의 식으로 바꿔 부등식을 풀고, ${}_{n}\mathrm{P}_{r}$ 가 뜻을 가지는 $n\ge r$ 만 남긴다 | `permutation-equation-for-n` 은 방정식이라 자연수 근이 하나다. 부등식은 해가 범위라 아래 끝 $n\ge r$ 가 답을 바꾼다 |
| 6 | HC10302 | `fix-not-adjacent-solution` (틀린 풀이 고치기) | 응용 서술형 | «서로 이웃하지 않음»과 «모두 이웃하지는 않음», 틈에 넣는 쪽, 양 끝의 «적어도 한쪽»의 겹침 가운데 A 가 무엇을 잘못 읽었는지 밝히고 고친다 | `gaps-not-adjacent` · `at-least-one-end` 는 바르게 센다. `fix-solution-books-with-given` 의 잘못은 자리 고르기 · 여사건에서 빼는 것이다 |
| 7 | HC10302 | `mountain-shaped-lineup` | 심화상 객관식 | 키가 큰 사람부터 차례로 줄의 왼쪽 끝이나 오른쪽 끝에 붙여 세우면 산 모양이 하나씩 생기므로 사람마다 두 갈래의 곱이다. 가장 큰 사람의 자리 · 덧붙은 조건으로 몇 갈래를 뺀다 | 이웃 · 자리 조건의 유형들은 정해진 사람의 자리를 먼저 정한다. 여기는 세우는 차례를 바꿔 세는 판단이다 |

후보에서 뺀 것(판단이 앞 유형과 같다):

| 후보 | 같은 판단의 유형 |
|---|---|
| 버스 시각표를 읽어 갈아타는 경우(HC10301 자료) | `natural-pairs-below-line` — 앞의 고르기마다 뒤의 가짓수가 달라 합으로 셈 |
| 가격표에서 정한 금액 이하로 고르기(HC10301 자료) | `natural-pairs-below-line` · `rice-or-noodle-with-drink` |
| $i^{a}+i^{b}$ 가 실수 · 0(HC10301 통합) | `two-draws-sum-multiple-by-remainder` — 나머지로 가르기뿐 |
| 합의 법칙 겹침 · 0 이 맨 앞인 풀이 고치기(HC10301) | 공개 `dice-sum-multiple-or-difference` · HC10302 공개 `distinct-digit-numbers-with-zero` |
| 이웃하면 안 되는 사람의 표(HC10302 자료) | 앞 보고서 4-5 에서 걷은 «역할이 표로 정해진 배정»과 같은 판단(제한이 큰 사람부터) |
| 서로 다른 계수로 이차방정식의 실근(HC10302 통합) | HC10301 `quadratic-coefficients-from-range` · 공개 `dice-coefficients-quadratic-roots` |
| 일대일함수의 개수(HC10302) | 함수는 공통수학2 — 뒤 과목 |
