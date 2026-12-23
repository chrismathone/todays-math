# 공통수학1 확장 판 x1 — HC10107 ~ HC10109 (2026-12-23 ~ 24)

가지 `chrismathone/bank-high-common1-expand-c-20261223`. 운영 DB 쓰기, main 푸시, 채택 명부와 `highItemEntries.json` 커밋, 유료 API, Codex, 하위 에이전트에 문항 저작 넘기기는 하지 않았다. 확장 판은 코드로만 있다(유형의 `more`, 새 구조 `x0Nextra.ts`). 공용 틀(`more.ts`, `spec.ts`, `family.ts`)은 고치지 않았다. 공용 등록 파일(`high/index.ts`)에는 이 세 차시의 줄만 더했고, 시험은 차시마다 새 파일(`highExpansionX07/08/09.test.ts`)로 나눴다.

## 1. 결과

| 차시 | 공개 | 확장 | 합 | 늘린 공개 유형 | 새 구조 |
| ---- | ---- | ---- | -- | -------------- | ------- |
| HC10107 항등식 | 150 | 350 | 500 | 26 (190) | 17 (160) |
| HC10108 다항식의 나눗셈 | 150 | 393 | 543 | 27 (221) | 18 (172) |
| HC10109 나머지 · 인수 | 150 | 200 | 350 | 26 (126) | 17 (74) |
| 합 | 450 | **943** | 1,393 | 79 | 52 |

- 공개한 3,900문항의 글, 지문, 판 번호는 바뀌지 않았다. `adoption/run.ts verify`가 명부 sha `b24267554061…c821046`, 78묶음, 3,900행을 다시 만든다(4절).
- HC10109는 총괄 답(«다섯은 늘린 문항만 센다 · 새 구조는 두 갈래면 5:5, 한 갈래면 5»)에 맞춰 처음부터 유형마다 다섯으로 만들었다. 그래서 칸이 37~38에 못 미친다. 비슷한 문항으로 채우지 않았다.

### 칸마다의 문항 수(공개 + 확장, 객관식 · 단답형 · 서술형)

| 난이도 | HC10107 | HC10108 | HC10109 |
| ------ | ------- | ------- | ------- |
| 기본 | 38 · 38 · 38 | 38 · 38 · 38 | 24 · 30 · 24 |
| 응용 | 38 · 38 · 38 | 36 · 37 · 38 | 23 · 24 · 24 |
| 심화하 | 26 · 32 · 32 | 34 · 34 · 39 | 23 · 22 · 24 |
| 심화중 | 32 · 30 · 37 | 33 · 38 · 39 | 19 · 24 · 24 |
| 심화상 | 22 · 38 · 23 | 38 · 35 · 28 | 24 · 24 · 17 |

모자란 칸의 까닭(칸 표의 주석은 각 시험 파일 `HC1010N_CELLS`에 있다).

- HC10107 심화하 객관식 26 · 심화하 단답형 32 · 심화하 서술형 32 · 심화중 단답형 30: 늘린 cyclic-coefficients, square-of-a-quadratic, product-of-two-letter-factors, unchanged-by-minus-x, sum-rule-with-cross-term이 표시한 난도보다 쉬워 9에서 3으로 줄였다. difference-over-two-steps는 f에 수를 곱한 짝을 막자(비 s : a가 아홉뿐) 여덟이다.
- HC10107 심화중 서술형 37: root-that-ignores-the-parameter는 k의 부호를 바꾼 짝을 막자 일곱이다.
- HC10107 심화상 객관식 22 · 서술형 23: values-linked-by-an-identity는 공개 판이 갈래를 다 써서 늘리지 않았다. composed-quadratic(4), x-and-one-minus-x(8)는 상수항만 다른 짝을 막았다. unchanged-by-reflection은 대입하는 식마다 하나라 셋이다.
- HC10108 응용 객관식 36 · 응용 단답형 37: quotient-equals-remainder는 한 계수만 다른 짝을 막자 일곱, remainder-from-a-multiple은 다시 나누는 이차식만 남겨 여덟이다.
- HC10108 심화하 객관식 34 · 심화중 객관식 33: divisor-that-contains-a-factor, square-divided-by-a-shifted-polynomial을 마지막 검토대로 다섯으로 줄였다.
- HC10108 심화하 단답형 34: product-with-the-reflected-polynomial은 답이 한 줄로 나와 다섯이다.
- HC10108 심화상 단답형 35 · 서술형 28: cube-over-shifted-self-is-constant는 x를 −x로 바꾼 짝을 빼면 여덟, remainder-from-its-square는 상수배한 짝을 막자 여덟이다. same-quotient-for-two-divisors는 경우 나누기가 하나라 심화상에서 심화중으로 옮겼다(마지막 검토 6).
- HC10109 전체: 유형마다 다섯(늘린 문항만)이다. natural-root-and-integer-coefficient, largest-of-three-remainders는 서로 다른 조건이 모자라 셋이다. shared-linear-factor는 발문을 바꿔도 검산이 통과하는 자리가 있어 늘리지 않았다.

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

## 7. 든 시간

- HC10107: 12-23 18:50 ~ 20:28 처음 판, 검토 반영 둘(~12-24 01:14), 마지막 고침 12-24 03:00 ~ 04:30
- HC10108: 12-23 20:30 ~ 22:38 처음 판, 검토 반영(~12-24 01:14), 마지막 고침 12-24 02:00 ~ 04:30
- HC10109: 12-24 01:15 ~ 04:30

## 8. 못 한 것

- 칸 평균 37~38은 HC10107의 응용까지, HC10108의 기본 · 심화중 단답형 · 심화상 객관식에서만 이뤘다. HC10109는 «유형마다 다섯»이라 칸이 17~30이다. 칸을 채우려면 같은 칸에 새 유형을 더해야 한다(총괄 기준: 유형 수로 늘린다).
- HC10109의 늘린 공개 유형은 갈래마다 하나씩만 읽었다. 나머지는 검산 · 변조 · 표기 시험으로만 지켰다.
- 실물 인쇄 검수와 운영 적재는 이 일의 범위가 아니다.
