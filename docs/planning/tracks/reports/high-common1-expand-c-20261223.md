# 공통수학1 확장 판 x1 — HC10107 ~ HC10109 (2026-12-23 ~ 24)

가지 `chrismathone/bank-high-common1-expand-c-20261223`. 운영 DB 쓰기, main 푸시, 채택 명부와 `highItemEntries.json` 커밋, 유료 API, Codex, 하위 에이전트에 문항 저작 넘기기는 하지 않았다. 확장 판은 코드로만 있다(유형의 `more`, 새 구조 `x0Nextra.ts`). 공용 틀(`more.ts`, `spec.ts`, `family.ts`)은 고치지 않았다. 공용 등록 파일(`high/index.ts`)에는 이 세 차시의 줄만 더했고, 시험은 차시마다 새 파일(`highExpansionX07/08/09.test.ts`)로 나눴다.

## 1. 결과

| 차시 | 공개 | 확장 | 합 | 늘린 공개 유형 | 새 구조 |
| ---- | ---- | ---- | -- | -------------- | ------- |
| HC10107 항등식 | 150 | 350 | 500 | 26 (190) | 17 (160) |
| HC10108 다항식의 나눗셈 | 150 | 393 | 543 | 27 (221) | 18 (172) |
| HC10109 나머지 · 인수 | 150 | 209 | 359 | 23 (113) | 22 (96) |
| 합 | 450 | **952** | 1,402 | 76 | 57 |

HC10109의 새 구조 22는 독립 검토 반영 뒤 20(4.1절)에, 새 유형 찾기에서 더한 둘(9절, 10문항)을 합친 것이다.

- 공개한 3,900문항의 글, 지문, 판 번호는 바뀌지 않았다. `adoption/run.ts verify`가 명부 sha `b24267554061…c821046`, 78묶음, 3,900행을 다시 만든다(4절).
- HC10109는 총괄 답(«다섯은 늘린 문항만 센다 · 새 구조는 두 갈래면 5:5, 한 갈래면 5»)에 맞춰 처음부터 유형마다 다섯으로 만들었다. 그래서 칸이 37~38에 못 미친다. 비슷한 문항으로 채우지 않았다.

### 칸마다의 문항 수(공개 + 확장, 객관식 · 단답형 · 서술형)

| 난이도 | HC10107 | HC10108 | HC10109 |
| ------ | ------- | ------- | ------- |
| 기본 | 38 · 38 · 38 | 38 · 38 · 38 | 23 · 20 · 24 |
| 응용 | 38 · 38 · 38 | 36 · 37 · 38 | 22 · 43 · 28 |
| 심화하 | 26 · 32 · 32 | 34 · 34 · 39 | 23 · 27 · 28 |
| 심화중 | 32 · 30 · 37 | 33 · 38 · 39 | 19 · 24 · 20 |
| 심화상 | 22 · 38 · 23 | 38 · 35 · 28 | 24 · 20 · 14 |

모자란 칸의 까닭(칸 표의 주석은 각 시험 파일 `HC1010N_CELLS`에 있다).

- HC10107 심화하 객관식 26 · 심화하 단답형 32 · 심화하 서술형 32 · 심화중 단답형 30: 늘린 cyclic-coefficients, square-of-a-quadratic, product-of-two-letter-factors, unchanged-by-minus-x, sum-rule-with-cross-term이 표시한 난도보다 쉬워 9에서 3으로 줄였다. difference-over-two-steps는 f에 수를 곱한 짝을 막자(비 s : a가 아홉뿐) 여덟이다.
- HC10107 심화중 서술형 37: root-that-ignores-the-parameter는 k의 부호를 바꾼 짝을 막자 일곱이다.
- HC10107 심화상 객관식 22 · 서술형 23: values-linked-by-an-identity는 공개 판이 갈래를 다 써서 늘리지 않았다. composed-quadratic(4), x-and-one-minus-x(8)는 상수항만 다른 짝을 막았다. unchanged-by-reflection은 대입하는 식마다 하나라 셋이다.
- HC10108 응용 객관식 36 · 응용 단답형 37: quotient-equals-remainder는 한 계수만 다른 짝을 막자 일곱, remainder-from-a-multiple은 다시 나누는 이차식만 남겨 여덟이다.
- HC10108 심화하 객관식 34 · 심화중 객관식 33: divisor-that-contains-a-factor, square-divided-by-a-shifted-polynomial을 마지막 검토대로 다섯으로 줄였다.
- HC10108 심화하 단답형 34: product-with-the-reflected-polynomial은 답이 한 줄로 나와 다섯이다.
- HC10108 심화상 단답형 35 · 서술형 28: cube-over-shifted-self-is-constant는 x를 −x로 바꾼 짝을 빼면 여덟, remainder-from-its-square는 상수배한 짝을 막자 여덟이다. same-quotient-for-two-divisors는 경우 나누기가 하나라 심화상에서 심화중으로 옮겼다(마지막 검토 6).
- HC10109 전체: 유형마다 다섯(늘린 문항만)이다. natural-root-and-integer-coefficient는 서로 다른 조건이 모자라 셋이다. shared-linear-factor는 발문을 바꿔도 검산이 통과하는 자리가 있어 늘리지 않았다. which-linear-factor, undo-a-multiplier, largest-of-three-remainders는 독립 검토 뒤 늘리지 않고 새 구조로 대신했다(4.1절).

## 2. HC10107 항등식

- 늘린 공개 유형 26: 대부분 9문항이다. 3문항은 square-of-a-quadratic, cyclic-coefficients, product-of-two-letter-factors, unchanged-by-minus-x, constant-under-a-condition, sum-rule-with-cross-term, unchanged-by-reflection이고, root-that-ignores-the-parameter는 7문항이다. values-linked-by-an-identity는 늘리지 않았다.
- 새 구조 17: two-vanishing-factors, odd-coefficient-sum, fixed-point-for-all-k, unknown-factor-of-a-cubic, three-paired-factors, powers-of-a-shift, common-root-in-k, composed-linear, scaled-argument, three-letters-sum-zero, difference-over-two-steps(8), consistent-fixed-point, product-with-reflection, composed-quadratic(4), x-and-one-minus-x(8), product-with-shift, equal-arguments. 적지 않은 것은 10문항이다.
- 마지막 고침(f46111636 기준 번호, 354 → 350):
  - 1: difference-over-two-steps는 f(x)−f(0)=x(x−2)(ax+s)의 비 s : a로 열쇠를 잡았다. 251, 254를 뺐다.
  - 2: constant-ratio는 x를 λx로 바꾼 짝도 열쇠로 막는다(분모의 상수항과 일정한 값). 87, 93을 뺐다.
  - 3: root-that-ignores-the-parameter는 열쇠를 p와 a의 절댓값으로 잡았다. 293, 299, 300, 301을 뺐다.
  - 4: 67~75 기준 1의 허용 풀이에 «대입 계산이 없어도 판단이 있으면 만점»을 적었다. 해설과 기준 2의 «그러나»는 «실제로»로 고쳤다.
  - 5: difficultyBasis는 식 전체를 한 수식으로 썼다(«f($0$)» 흠 0).
  - 71/공개-22, 67/공개-25는 받아들였다.

## 3. HC10108 다항식의 나눗셈

- 늘린 공개 유형 27, 새 구조 18. 수는 1절 표와 시험의 `HC10108_CELLS`를 본다.
- 마지막 고침(f46111636 기준 번호 1~401, 401 → 393):
  - 321·328, 323·330: power-of-a-remainder 열쇠에 x→−x 뒤 부호를 바꾼 짝을 더했다. 323, 325, 327, 328을 뺐다.
  - 1: 229를 뺐다(multiplier-that-acts-like-a-number 열쇠 `b|abs(k)|r`).
  - 2: 66~75 검산 줄은 채점하지 않는다. 점수는 나누어떨어짐과 나누는 단계로 옮겼다.
  - 3: 145~149 기준 1 부분 점수를 «곱까지 썼으나 나머지를 바르게 더하지 못하였다»로 고쳤다.
  - 4: 316~320, 393~401 기준 2는 오류를 틀린 값이 나오는 것으로, 근거 누락을 부분 점수로 바꿨다.
  - 5: 228~236 기준 3 부분 점수를 «남은 항이 나누어떨어짐을 밝히지 않았다»로 고쳤다.
  - 6: 383~392는 «Q(x)=s로 놓으면 … 따라서 두 몫은 모두 상수 s»로 고치고 심화중으로 옮겼다.
  - 7: 218~227 허용 풀이에 어느 두 식의 차인지 적었다.
  - 8: 80·81 «이 식이 0이려면», 229 계열은 «−3(−3x−2)» 꼴로 고쳤다.
  - 9: 331~339 오답 설명을 식으로 적었고, 270은 «−a+1=5에서 a=4로 구했다»로 고쳤다.
  - 166~174, 265~273 계열은 다섯으로 줄였다.
  - 355는 해설의 «$+(-k)x$» 표기만 고쳤다.
- 고치는 중에 기준 3 부분 점수를 단 줄 번호가 채점 줄이 아니어서 공개 조건이 만들어지지 않았다. 줄 번호를 바로잡았다.
- 총괄 바로잡음(조립제법은 HC10106부터)에 따라 HC10108 시험의 «조립제법이 없다»를 걷었다. 바꾼 글은 맞는 풀이라 되돌리지 않았다.

## 4. HC10109 나머지정리와 인수정리(발문 · 해설에서는 그 이름을 쓰지 않는다)

- 늘린 공개 유형 26(유형마다 5, 두 유형은 3), 새 구조 17이다. 새 구조는 coefficient-sums-from-two-remainders(두 갈래 5:5 = 10) 하나만 10이고 나머지 16은 4다. 4인 것은 한 갈래 새 구조라 `pickMore`의 «한 갈래 절반» 상한 때문에 다섯이 안 된다.
- 새 구조: remainder-of-a-composite, coefficient-sums-from-two-remainders, remainder-from-a-product-identity, remainder-of-shifted-copies, coefficient-from-a-fractional-root, two-remainders-fix-two-coefficients, values-of-two-polynomials, remainders-of-equal-size, remainder-from-a-mirrored-identity, quadratic-from-a-factor-and-two-remainders, factor-and-a-zero-product-of-remainders, sum-of-quotient-values-by-parity, divide-in-the-other-order, least-remainder-over-all-divisors, three-remainders-of-equal-size, cubic-through-two-remainders-and-a-factor, two-polynomials-sharing-factors.
- 검사하다 고친 것:
  - candidates-for-an-integer-factor~2는 오답 넷 가운데 셋이 늘 정답보다 커서 정답이 늘 ②였다. 평행이동을 잊은 잘못 둘(«n−a 대신 n이 A의 약수» 등)을 더해 정답 자리가 ①②③으로 돈다. 고를 수 있는 4,908개 조건 모두에서 오답 설명대로 다시 세어 보기 값과 맞음을 확인했다(어긋남 0).
  - two-divisors-same-remainder~2의 허용 풀이가 «f(x)−(5)»가 되던 것을 «f(x)−5»로 고쳤다.
  - 새 구조의 plan · why는 식 전체를 한 수식으로 쓴다(시험이 «$0$» 같은 맨 숫자 수식을 막는다).

### 4.1 독립 검토 반영(2026-12-24 오후, cb85049ad 기준 번호 1~200 → 199)

옛 판(검토 번호)과 새 판을 유형마다 견준 결과: 바뀐 옛 번호 108개(고침 또는 뺌 · 바꿈), 그대로 92개다. 새 판은 199문항이다.

| 유형(옛 번호) | 한 일 |
| ------------- | ----- |
| which-linear-factor~2 (5~9) | 공개 발문이 «인수 고르기»로 고정이라 묻는 것을 바꿀 수 없다 — 늘린 것을 걷고 새 구조 quotient-value-after-finding-a-factor(기본 객관식 4)로 대신했다. 인수가 발문에 없어 상수항의 약수로 k를 찾고, 그 몫의 값을 묻는다 |
| undo-a-multiplier~2 (57~61) | 같은 까닭으로 걷고 새 구조 undo-a-multiplier-then-another-remainder(응용 객관식 4)로 대신했다. a를 정한 뒤 다른 나머지를 묻는다 |
| coefficient-from-a-fractional-root (49~52) | a 대신 f(x)를 x−1로 나눈 나머지를 묻는다. 오답은 잘못마다 그 a로 계산한 f(1)이다. a가 든 항을 칸에서 발문으로 옮겼다(칸에 두면 «+ax² → −ax²» 변조가 답을 바꾸지 않는다) |
| coefficient-sums-from-two-remainders (15~24) | 응용으로 옮겼다. 풀이의 까닭은 «나머지가 r이므로 f(1)=r»에서 시작한다 |
| quadratic-from-a-factor-and-two-remainders (106~109) | 응용으로 옮겼다 |
| least-remainder-over-all-divisors (152~155) | 심화하로 옮기고 «가장 작게 되는 k의 값과 그때의 나머지»를 묻는다(나머지를 f(−u), f(−v)로 본 잘못도 최솟값은 같아서). 허용 풀이를 «f(x)−5» 꼴로, u=0이면 «x(x+m)»으로 썼다 |
| cubic-through-two-remainders-and-a-factor (185~188) | 심화하로 옮기고 겹친 인수를 «(x−2)^2»처럼 거듭제곱으로 쓴다 |
| largest-of-three-remainders~2 (194~196) | 공개 판의 make가 간격이 같은 것만 만들어 늘린 것이 모두 공개한 문항을 옮기거나 상수배한 것이었다 — 걷고 새 구조 largest-of-three-unequal-remainders(심화상 서술형 4)로 대신했다. 간격이 달라 결합 qf(u) − (p+q)f(c) + pf(w)의 계수를 스스로 정해야 하고(f(u)−2f(c)+f(w)는 문자가 남는다), 기준 3이 f(x)를 정하고 셋째 나머지를 확인한다 |
| two-polynomials-sharing-factors (197~200) | 묻는 값 t를 a, b의 가운데로 둔다 — 두 등식에 바로 넣으면 f(t)+g(t)=0만 남아 풀리지 않는다(`test`와 X09 시험이 (t−a)+(t−b)=0을 지킨다). 허용 풀이 «P(t)=H(t)/(2t−a−b)»를 «전개해 대입»으로 바꾸고 겹친 «따라서 f(x)=…» 줄을 지웠다 |
| factors-hidden-in-a-shift-rule~2 (189~193) | s를 −7~−5 · 3~5로, 두 값 u, v를 s, s+1, s+2 밖에 두어(apart) 삼차식이라는 조건이 실제로 쓰이게 했다 |
| three-remainders-of-equal-size (176~179) | b의 합 대신 넷째 값 t에서의 «나머지가 될 수 있는 모든 값의 합»을 묻는다(세 경우의 f(t)가 서로 다른 것만). 오답은 한 경우를 빠뜨림 · 2b를 b로 봄 · f(−t)로 봄 · b만 더함이다 |
| factor-and-a-zero-product-of-remainders (116) | 오류(두 나머지가 모두 0 · x²의 계수 · 한 경우만)대로 풀어도 정답이 나오는 조건을 뺀다 |
| sum-of-quotient-values-by-parity (129~132) | k=−1(n=1에서 x^n−x=0)을 뺐다. 나누는 식이 n마다 다르므로 f_n(x)로 쓴다 |
| remainders-of-equal-size (94~97) | «이항한 항의 부호» 설명을 «(u−v)a=v²−u²에서 a의 계수의 음의 부호를 빠뜨림»으로 바꾸고, 나누는 두 식이 같은 짝을 열쇠로 막았다(95를 뺐다) |
| remainder-from-a-mirrored-identity (90~93) | 정답 f(t)가 있어야 나오는 오답과 설명대로 하면 안 나오는 오답을 걷고, «곱한 t를 빠뜨려 f(t)+f(s)=g1» · «우변의 t×g2를 더함»으로 바꿨다 |
| which-remainder-is-possible~2 (133~137) | 오답 후보를 실제 잘못(나머지를 더함 · 빼지 않음 · 합으로 봄 · 약수로 봄)에서 만들어 설명대로 따라 하면 그 보기가 된다 |
| values-of-two-polynomials (86~89) | 기준 2 · 3에 «두 식에 t−1, k−1을 곱해 더해 f(t)+g(t)를 바로 만드는» 다른 풀이를 짝지었다. «두 식을 빼면 g가 없어진다»는 오류대로 해도 답이 같은 조건을 뺐다 |
| two-divisors-same-remainder~2 (81~85) | «a≠b이므로 a−b≠0»을 기준 2에 넣고(부분 점수: 밝히지 않음), 기준 1의 다른 풀이 f(x)−R=(x−a)(x−b)를 기준 2 · 3에도 이었다 |
| factor-and-equal-remainders~2 (119~123) | 기준마다 «f(s)=K, f(t)=K, f(r)=0 연립»의 다른 풀이를 짝지었다. 같은 인수 두 번은 거듭제곱으로 쓴다 |
| least-sum-of-remainders~2 (156~160) | 두 일차식 x−k, x−k−h와 h의 실제 수를 적고, 열쇠를 |b|, |h|로 잡았다(157, 158, 160을 뺐다) |
| why-the-remainder-is-a-value~2 (44~48) | «이를 이용하여»: 직접 나눈 답은 답의 점수만 준다 |
| remainder-from-a-product-identity (40~43) | 기준 3에 «구하는 나머지는 f(b)»를 적었다 |
| 겹침: coefficient-then-another-remainder~2 (36 / 공개 21), values-in-inverse-proportion~2 (149 / 공개 108, 150 / 공개 107 · 110), divisor-uses-its-own-value~2 (144~145), substitute-into-itself~2 (124~125, 128) | 열쇠에 x→−x · 상수배 · 비율을 더하고 공개한 문항과 견주었다 |

손대지 않은 유형에서도 바뀐 번호가 있다(remainder-of-a-composite 1 · 4, remainder-of-shifted-copies 53~54, remainders-on-a-line~2 102, candidates-for-an-integer-factor~2 168, split-four-factors~2 172 · 174). 모두 객관식이다. 차시 안 객관식 정답 자리를 함께 세어 고르게 하는 `places`가 앞에서 걷은 두 유형만큼 바뀌어 다른 조건을 골랐다. 고른 문항은 같은 검산 · 변조 · 겹침 시험을 지났다.

나뉜 묶음: 106~109(이제 응용 단답형) · 147~151, 119~123 · 185~188은 서로 같은 수 묶음(나누는 식의 값 모음)이 없다(새 판에서 다시 대 봤다).

## 5. 검사

| 검사 | 결과 |
| ---- | ---- |
| 독립 검산 · 발문 변조(수 +1 · 부호 뒤집기) | 세 차시 모두 실패 0, 변조 통과 0 |
| 겹침(발문 글자 · 배수 · 꼴 · twin, 공개 판 포함) | `pickMore`가 막는다. 마지막 검토의 짝은 시험이 열쇠로 지킨다(SAME · SAME_EXTRA) |
| `highExpansion.test.ts` + X07 · X08 · X09 | 6절 |
| 타입 검사 | 6절 |
| `adoption/run.ts verify` | 6절 |

직접 읽은 수:
- HC10109: 새 구조 74문항 전부와 늘린 공개 유형 26유형의 갈래마다 하나(52문항)를 읽었다. 흠 둘(위 4절)을 고쳤다.
- HC10107 · HC10108: 마지막 고침이 닿은 번호를 고친 뒤 다시 읽었다(옛 판과 글을 견주어 바뀐 번호를 2 · 3절에 적었다).

## 6. 검사 결과(커밋 직전)

| 검사 | 결과 |
| ---- | ---- |
| vitest `highExpansion.test.ts` + `highExpansionX07/08/09.test.ts` (maxWorkers=2) | 4파일 53시험 통과 |
| 타입 검사(TS7, 알려진 남의 오류 셋 제외) | 오류 0 |
| `adoption/run.ts verify` | `{"manifestSha":"b24267554061…c821046","batches":78,"replayed":3900}` — 공개 판 그대로 |
| 독립 검산 · 변조(dump --mut) | HC10107 · HC10108 · HC10109 실패 0, 변조 통과 0 |

공용 시험 «한 유형의 객관식 정답 자리가 세 곳 이상»이 HC10109 둘을 잡았다. candidates-for-an-integer-factor~2(②②②②②)는 4절대로 고쳤고, 새 구조 sum-of-quotient-values-by-parity(③④③④)는 서로 가까운 넷 가운데 정답 자리를 조건마다 돌려 고르게 했다(②④③⑤ — 고른 넷을 다시 읽었다). 열쇠가 여럿인 twin을 통째로 견주던 X07 · X08 시험은 «하나라도 같으면»으로 고쳤다(`twinKeys`와 같은 뜻).

### 6.1 독립 검토 반영 뒤(2026-12-24)

| 검사 | 결과 |
| ---- | ---- |
| dump --mut HC10109 | 실패 0 · 변조 통과 0 · 199문항(칸은 1절 표) |
| vitest `highExpansion.test.ts` + `highExpansionX09.test.ts` (maxWorkers=2) | 2파일 36시험 통과. 이번 고침은 x09 · x09extra · X09 시험만 건드려 HC10107 · HC10108의 판은 그대로다(차시 차례가 앞이라 겹침 장부도 그대로) |
| 타입 검사(TS7) | 알려진 남의 오류 셋 밖 0 |
| `adoption/run.ts verify` | `b24267554061…c821046` · 78묶음 · 3,900행 그대로 |
| 정답 자리(객관식 유형마다) | 모든 유형이 세 자리 이상(새 구조 quotient ②⑤①③ · fractional ②③⑤④ · undo-then ②④①⑤ · three-remainders ②⑤①③) |

직접 읽은 것: 바뀐 유형마다 새 판에서 하나 이상, 새 구조 세 유형은 넷 모두. 읽다가 고친 것 하나 — 간격이 다른 세 나머지(서술형)의 결합 계수를 두 간격의 최대공약수로 나누어 쓴다(2, −6, 4 → 1, −3, 2).

## 7. 든 시간

- HC10107: 12-23 18:50 ~ 20:28 처음 판, 검토 반영 둘(~12-24 01:14), 마지막 고침 12-24 03:00 ~ 04:30
- HC10108: 12-23 20:30 ~ 22:38 처음 판, 검토 반영(~12-24 01:14), 마지막 고침 12-24 02:00 ~ 04:30
- HC10109: 12-24 01:15 ~ 04:30

## 8. 못 한 것

- 칸 평균 37~38은 HC10107의 응용까지, HC10108의 기본 · 심화중 단답형 · 심화상 객관식에서만 이뤘다. HC10109는 «유형마다 다섯»이라 칸이 17~30이다. 칸을 채우려면 같은 칸에 새 유형을 더해야 한다(총괄 기준: 유형 수로 늘린다).
- HC10109의 늘린 공개 유형은 갈래마다 하나씩만 읽었다. 나머지는 검산 · 변조 · 표기 시험으로만 지켰다.
- 실물 인쇄 검수와 운영 적재는 이 일의 범위가 아니다.

## 9. 새 유형 찾기(HC10109, 2026-12-24)

총괄 요청: 고침을 커밋한 뒤 HC10109에 새 유형을 더 만들 수 있는지 잰다. 목표는 30이고, 풀이의 판단이 새로워야 센다(이름 · 상황 · 수만 바꾼 것은 세지 않는다). 유형마다 다섯 문항이고 처음부터 모든 기준을 적용하며, HC10110(이차식으로 나눈 나머지)에만 있는 꼴은 쓰지 않는다.

**결과: 새 판단은 둘 찾았다(10문항). 목표 30에 한참 못 미친다.** 후보 스물둘을 공개 · 늘린 · 새 구조 52유형과, 이웃 차시(HC10106 · HC10107 · HC10108 · HC10110)의 공개 유형 제목 · 발문에 대어 보았다. 남은 후보 스물은 이미 있는 판단이거나 이미 있는 판단 둘을 이은 것이었다.

### 9.1 지금 있는 유형을 풀이의 판단으로 묶은 표

| 판단 | 공개 유형(늘린 것 포함) | 새 구조 |
| ---- | ---------------------- | ------- |
| 나머지는 나누는 식이 0이 되는 값의 함숫값 | which-value-is-the-remainder · remainder-with-large-exponents · why-the-remainder-is-a-value | remainder-of-a-composite · coefficient-from-a-fractional-root(일차항의 계수가 1이 아님) |
| 한 나머지로 계수를 정하고 다른 나머지 | coefficient-then-another-remainder · undo-a-multiplier(곱한 식의 값으로 나눔) | undo-a-multiplier-then-another-remainder · two-remainders-fix-two-coefficients(연립) |
| 인수 ⇔ 함숫값 0 | which-linear-factor · factor-in-two-letters · remainder-after-using-a-factor · third-factor-from-a-remainder · factor-and-equal-remainders | quotient-value-after-finding-a-factor(상수항의 약수로 인수 찾기) · quadratic-from-a-factor-and-two-remainders |
| 계수의 합 = f(1), f(-1) | — | coefficient-sums-from-two-remainders |
| 같은 나머지 · 숨은 식 → f−(식)의 인수 | two-divisors-same-remainder · remainders-on-a-line · factors-hidden-in-a-shift-rule | cubic-through-two-remainders-and-a-factor · two-polynomials-sharing-factors |
| 값을 바꾸어 넣는 대입(부호 · 옮김 · 대칭 · 자기 대입 · 항등식) | remainder-at-the-opposite-number · substitute-into-itself · product-from-sum-and-difference | remainder-of-shifted-copies · remainder-from-a-mirrored-identity · remainder-from-a-product-identity · values-of-two-polynomials |
| 나머지의 크기(부호 · 절댓값 · 최솟값 · 최댓값의 최소) | both-remainders-positive · least-sum-of-remainders · largest-of-three-remainders | remainders-of-equal-size · three-remainders-of-equal-size · least-remainder-over-all-divisors · largest-of-three-unequal-remainders |
| 정수 계수: a−b가 f(a)−f(b)를 나눔 | which-remainder-is-possible · candidates-for-an-integer-factor · even-remainders-from-two-remainders · natural-root-and-integer-coefficient | — |
| 계수를 큰 수의 자릿수로 읽음 | coefficients-from-two-remainders | — |
| 나누는 식과 나머지가 서로 묶임 | all-divisors-with-a-remainder · divisor-uses-its-own-value · values-in-inverse-proportion · remainders-swap-the-numbers · shared-linear-factor(빼서 공통인 값) | — |
| 몫을 다루는 나머지 | — | divide-in-the-other-order · sum-of-quotient-values-by-parity |
| 경우 나누기(곱이 0 · 인수 나누기) | split-four-factors | factor-and-a-zero-product-of-remainders |
| **수의 나머지 ↔ 다항식의 나머지(이번에 더함)** | — | **remainder-of-a-large-number · remainder-after-regrouping-a-power** |

### 9.2 더한 둘

| 유형 | 칸 | 새로운 판단 | 갈래 |
| ---- | -- | ----------- | ---- |
| remainder-of-a-large-number «다항식의 나머지로 구하는 큰 수의 나머지» | 응용 단답형 5 | 밑을 $x$로 놓아 나누는 수를 $x+1$로 보고, «몫의 계수가 정수»로 수의 식 $m\times Q(x_0)+R$로 돌아온 뒤 $R$를 $0$ 이상 $m$ 미만으로 고친다. 공개한 remainder-with-large-exponents는 다항식의 나머지만 묻는다. HC10106 «식을 고쳐 쓰고 구하는 큰 수의 값»은 값을 구한다 | 그대로 2 · 음수라 더함 1 · 넘쳐서 뺌 2 |
| remainder-after-regrouping-a-power «지수를 묶어 구하는 거듭제곱의 나머지» | 심화하 단답형 5 | 밑이 나누는 수에 가깝지 않다 — 지수를 묶어 $s^j$가 나누는 수보다 $1$ 크거나 작은 꼴을 먼저 찾는다($3^{20}=9\times 27^6$, $28=27+1$). 그다음 위와 같다 | 1 작음(x−1) 2 · 1 큼 · 짝수 2 · 1 큼 · 홀수 1 |

- 답은 검산이 발문의 수를 BigInt로 직접 계산해 낸다(다항식의 나머지를 거치지 않는다). X09 시험도 다른 길(항을 나누어 곱셈 · 거듭제곱만 계산)로 다시 견준다.
- 밑은 늘 나누는 수보다 1 작게 둔다(첫 유형). 1 크면 지수가 답에 닿지 않아 변조 시험(지수 +1)이 막는다 — 그 꼴은 둘째 유형의 «1 작음» 갈래가 맡는다.
- 나누는 수는 발문의 «$@$로»에 맞게 조사가 «로»인 수만 쓴다. 한 유형 안에서 나누는 수가 겹치지 않는다(`twin` · 시험).
- 다섯 문항을 모두 읽었다.
- 검사: dump --mut HC10109 실패 0 · 변조 통과 0 · 209문항, vitest `highExpansion.test.ts` + `highExpansionX09.test.ts` 37시험 통과, 타입 검사(TS7) 알려진 남의 오류 밖 0, `adoption/run.ts verify` 명부 sha · 78묶음 · 3,900행 그대로. 다른 차시는 건드리지 않았다.

### 9.3 버린 후보와 까닭

| 후보 | 버린 까닭 |
| ---- | --------- |
| 다른 점의 나머지로 몫의 값: $Q(b)=\frac{f(b)-R}{b-a}$ | HC10108 «함숫값으로 구하는 몫의 값»과 같은 판단 |
| 몫의 계수의 합 $Q(1)$ | 위 판단과 coefficient-sums(계수의 합 = f(1))를 이은 것 |
| 문자 $k$의 값에 관계없이 일정한 나머지($k$의 계수가 0) | HC10108 «문자의 값에 관계없이 일정한 나머지», HC10107 «문자의 값에 관계없이 고정된 근» |
| 일차항의 계수가 1이 아닌 일차식으로 나눈 몫($Q=Q'/m$) | HC10106 «분수가 든 조립제법에서 고쳐 읽는 몫», «일차항의 계수가 1이 아닐 때 고치는 까닭» |
| $(x-b)f(x)$를 $x-a$로 나눈 몫과 나머지(나머지 $R(x-b)$를 다시 나눔) | HC10108 «몫과 나머지에 관한 옳은 말», «곱하는 식을 수로 바꾸는 나머지» |
| 분수식의 값이 정수가 되는 정수 $n$($n-a$가 나머지를 나눔) | HC10106 «제곱식으로 나눈 값이 정수가 되는 자연수»의 일차 꼴 |
| 두 다항식을 같은 일차식으로 나눈 나머지가 같음($f-g$의 인수) | shared-linear-factor의 «빼서 공통인 값»과 같은 판단 |
| 세 나머지가 모두 같은 삼차식 | remainders-on-a-line(숨은 직선이 상수), HC10106 «세 일차식으로 나눈 나머지가 모두 같은 삼차식» |
| 나머지가 $k^2$ 무늬인 삼차식 | remainders-on-a-line의 숨은 식을 이차식으로만 바꾼 것 |
| 조립제법 표의 빈칸 · 조립제법을 거듭해 $(x-a)$의 거듭제곱으로 정리 | HC10106의 조립제법 유형들 |
| ㄱㄴㄷ «바꾼 식의 나머지» | 진술마다 remainder-of-shifted-copies · remainder-of-a-composite의 판단, 꼴은 HC10108 «몫과 나머지에 관한 옳은 말» |
| 모든 $a$에서 나머지가 $a$의 식이면 $f$가 정해짐 | HC10107 항등식(무수히 많은 값에서 같다)의 판단 |
| $(x-a)^2$로 나누어떨어짐 · 중근 | HC10110, HC10108 «어떤 일차식의 제곱으로 나누어떨어지는 삼차식» |
| 무리수 · 허수 값을 넣는 나머지($x^2+x+1$ 등) | HC10110(이차식으로 나눔) |
| 나머지가 음수가 되는 정수 $k$의 개수 | least-remainder-over-all-divisors와 같은 «나머지를 $k$의 함수로 본다», 이차부등식은 뒤 단원 |
| 정수 계수 다항식의 3으로 나눈 나머지 무늬 | even-remainders-from-two-remainders(홀짝)의 법만 바꾼 것 |
| $f(x+1)$, $f(x)$의 인수로 정하는 이차식 | remainder-of-shifted-copies + 인수의 이음 |
| $f(p)=q$, $f(q)=p$ | remainders-swap-the-numbers |
| 나머지의 합 $R_1+\cdots+R_n$ | 합의 기호가 공통수학1 밖 |
| 밑이 둘인 큰 수($6^n+8^k$를 7로) | 밑이 나누는 수보다 1 큰 항은 지수가 답에 닿지 않는다(변조 시험). 판단은 9.2의 둘과 같다 |

### 9.4 남은 여지

일차식으로 나누는 HC10109에서, 위 표의 판단과 이웃 차시의 판단을 피하는 새 판단은 더 찾지 못했다. 남은 여지는 0~1로 본다. 칸을 더 채우려면 같은 판단에 수를 바꾼 문항을 더하게 되므로(총괄 기준에서 세지 않는다) 멈췄다.

## 10. HC10109 둘째 재검토 반영(2026-12-24 저녁, 1729d1569 기준)

검토의 번호는 검토용이라 유형 이름으로 적는다. 늘린 문항 수는 209 그대로이고, 공개 150문항의 글은 바꾸지 않았다.

| 검토 번호 | 유형 | 고친 것 |
| --------- | ---- | ------- |
| 1 | quotient-value-after-finding-a-factor | 공개 «인수 고르기»의 f(x)=(x−r)(x²+bx+c)(x를 −x로 바꾼 것 포함)와 같은 다항식을 뺀다. 새 유형의 `twin`은 같은 유형 안만 보므로, 공개한 다른 유형의 조건을 `p09`에서 읽어 막는다 |
| 24 | coefficient-then-another-remainder~2 | a를 구하는 식 r²a=… 은 r과 a로만 정해진다. 앞 열쇠에 b가 들어 있어 «4a=−12»를 놓쳤다 — 열쇠를 (a, r)로 |
| 33~37 기준 3 | why-the-remainder-is-a-value~2 | «직접 나눈 답안은 점수 없음»을 1점 조건에서 뺐다. 0점 칸은 공용 틀의 고정 문구라(총괄 답) 만점 글의 조건 «앞에서 보인 사실을 써서»로 옮겼다 |
| 44 · 45 | remainder-of-shifted-copies | x를 −x로 바꾼 짜임(쓰는 자리 · 계수)을 열쇠로 더했다 |
| 74~78 · 117~121 해설 | remainder-of-a-large-number · remainder-after-regrouping-a-power | 까닭을 «f(x)의 계수가 모두 정수이고 x의 계수가 1인 일차식으로 나누므로»로. 같은 문장은 이 둘에만 있었다(공개 p09 · 다른 늘린 문항에는 없음 — 공개 p09의 1124 · 1785줄은 이미 «x의 계수가 1») |
| 98 | remainder-from-a-mirrored-identity | 짝의 함숫값 f(c−t)가 0이면 뺀다(그 항을 빠뜨린 풀이가 정답이 된다) |
| 101 ⑤ · 103 ② · 104 ⑤ | remainders-of-equal-size | 상수항을 빠뜨린 오답에 «a=…로 보고, 다른 경우의 a=…을 더하였다»까지 적는다. 잘못 구한 a가 다른 경우의 a와 같으면 그 오답(«같은 값을 두 번 더함»)을 쓰지 않는다 |
| 117~121 | remainder-after-regrouping-a-power | 남는 지수 r≥1, 상수항 ±1~12, 다항식의 나머지가 0 이상 나누는 수 미만이면 뺀다 — 다섯 모두 지수를 묶고 남는 거듭제곱이 있고 나머지를 고쳐 쓴다. 심화하에 둔다. 남는 지수가 1이면 «2^1»이 아니라 «2»로 쓴다 |
| 127 · 130 | factor-and-a-zero-product-of-remainders | 경우마다의 f(x)(세 근, 좌우 뒤집기 포함)를 열쇠로 |
| 134 기준 2 | factor-and-equal-remainders~2 | 두 값이 서로 반대수이면 «변끼리 빼어 b=…를 얻고» |
| 137 · 138 | least-remainder-over-all-divisors | 최솟값 b−a²/4를 열쇠로(이차항의 계수 1이면 옮기거나 뒤집은 식은 최솟값으로 정해진다). 나누는 식에 x가 있으면 기준 2의 부분 점수를 «b=…를 다른 식에 대입하였으나 a를 구하지 못하였다»로 |
| 145~148 | sum-of-quotient-values-by-parity | 오답 설명의 f(−1)을 f_n(−1)로 · «4x을»을 «4x를»로 |
| 146 · 148 | 같은 유형 | 끝 번호 N을 열쇠로 |
| 149 · 150 | which-remainder-is-possible~2 | 나누는 두 식(좌우 뒤집기 포함)을 열쇠로 |
| 170 | least-sum-of-remainders~2 | k=0(h+b=0)을 뺀다 |
| 172 | 같은 유형 | f(x)(x를 −x로 바꾼 것 포함)를 열쇠로 — 공개-111의 x²+2x−1을 막는다 |
| 190 · 204, 191 · 202 | three-remainders-of-equal-size · largest-of-three-unequal-remainders | 앞의 것은 늘 x로 나누고 뒤의 것은 x로 나누지 않아 나누는 세 식이 겹치지 않는다 |
| 198 | factors-hidden-in-a-shift-rule~2 | 세 인수의 가운데에서 잰 두 자리(좌우 뒤집기 포함, c는 뺌)를 열쇠로 — 공개-140을 뒤집고 −2배 한 것을 막는다 |
| 202~205 기준 1 | largest-of-three-unequal-remainders | «a가 남았다»를 끝까지 이어지는 오류로: f(u)−2f(c)+f(w)에서 a가 없어진다고 보아 M≥X/4, 그것이 안 되면 x²의 계수를 곱하지 않아 M≥pq/2. 둘 다 정답과 다를 때만 쓴다 |
| 203 기준 1 대안 | 같은 유형 | 세 값에 0이 없게 되어 대안 f(x)=k(x−c)²+m(x−c)+n이 늘 해설과 다른 풀이가 된다 |
| 206~209 | two-polynomials-sharing-factors | g를 없애면 (2x−a−b)f(x)=(x−b)(f+g)로 f가 바로 나온다. 두 등식이 f, g에 일차라 수로는 막을 수 없다 — **심화상에서 응용으로 옮기고** 그 풀이를 세 기준의 허용 풀이에 넣었다 |

검토 밖에서 더 한 것: 공개 문항까지 발문의 수로 된 다항식을 전수로 견주었다(x를 −x로 바꾼 것 · 배수를 같게). all-divisors-with-a-remainder~2와 least-sum-of-remainders~2가 x²+5x−2를 함께 썼고, least-sum-of-remainders~2의 x²+3x−4는 two-polynomials-sharing-factors의 f+g=−2x²+6x+8과 같은 식이었다 — 상수항의 홀짝으로 두 유형을 갈랐다(least-sum은 홀수, all-divisors는 짝수). 이 견줌은 `highExpansionX09.test.ts`의 시험이 되었다(문자가 든 틀 «x²+ax+b»는 견주지 않는다).

흔한 오류가 끝까지 이어지는지는 차시의 늘린 서술형 전체에서 «남았다 · 못하였다 · 멈추었다»가 오류 칸에 없는지로 시험한다. 이 시험은 글만 본다 — 오류를 수로 따라가는 시험은 간격이 다른 세 나머지(M을 다시 계산)에만 있다. 다른 서술형의 오류(«세제곱 대신 3을 곱함» 등)는 따라 하면 틀린 값이 나오는 잘못이라고 눈으로 확인했으나 수로 따라가는 시험은 없다.

칸 표의 바뀐 곳: 응용 서술형 24 → 28, 심화상 서술형 18 → 14.
