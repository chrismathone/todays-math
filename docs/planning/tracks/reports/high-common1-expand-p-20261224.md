# 공통수학1 확장 판 x1 — HC10223 · HC10224 · HC10228 (2026-12-24)

작업 가지 `chrismathone/bank-high-common1-expand-p-20261224`. 고등 공통수학1 3만 문항 계획
(`docs/planning/high-common1-30000-plan-20261223.md` §2~4)의 «확장 판 x1»을 세 차시에 했다. 공개한 문항의 글 · 지문 ·
판 번호는 하나도 바뀌지 않았다(§6 verify). 운영 DB · main · 채택 명부 · `highItemEntries.json`은 건드리지 않았다.

## 1. 결과

> **2026-12-24 오후 — 독립 검토의 고침(§10)으로 수가 바뀌었다.** 지금은 HC10223 150 + 136 = 286 · HC10224 150 + 120
> = 270 · HC10228 150 + 93 = 243(확장 합 349). 아래 두 표는 첫 판(2f5e288b5)의 수이고, 지금의 칸 수는 §10.1 에 있다.

| 차시 | 공개 | 확장 | 합 | 늘린 공개 유형 | 새 구조 |
| ---- | ---- | ---- | -- | -------------- | ------- |
| HC10223 | 150 | 111 | 261 | 19(×5 = 95) | 4(×4 = 16) |
| HC10224 | 150 | 138 | 288 | 26(×5 = 130) | 2(×4 = 8) |
| HC10228 | 150 | 114 | 264 | 23(20×5 + 3×3 = 109) | 1(×5 = 5) |
| 합 | 450 | **363** | 813 | 68 | 7 |

모든 수는 겹침 거름(유형 안 `twin` · 차시 `same` · 공개 판 `Taken` · 변조 시험)을 지난 뒤의 수다. 비슷한 문항으로
채우지 않았다. 칸마다 37~38은 상한으로만 봤고, 닿은 칸이 없다.

### 칸마다의 문항 수(공개 + 확장)

| 난이도 | HC10223 객 · 단 · 서 | HC10224 객 · 단 · 서 | HC10228 객 · 단 · 서 |
| ------ | -------------------- | -------------------- | -------------------- |
| 기본 | 15 · 20 · 15 | 20 · 20 · 20 | 20 · 15 · 18 |
| 응용 | 24 · 19 · 19 | 20 · 20 · 20 | 20 · 13 · 20 |
| 심화하 | 15 · 19 · 20 | 20 · 24 · 15 | 15 · 20 · 20 |
| 심화중 | 15 · 20 · 15 | 20 · 20 · 15 | 15 · 25 · 18 |
| 심화상 | 15 · 15 · 15 | 19 · 20 · 15 | 15 · 15 · 15 |

칸 수는 차시 시험(`highExpansionHC1022{3,4,8}.test.ts`)이 이 표와 같은지 본다.

## 2. 설계

- 공개한 유형은 같은 풀이 함수에 새 조건을 주어 `<키>~2`로 늘린다(`more` · 유형마다 다섯까지). 늘린 유형의 난이도 ·
  형식은 그대로다.
- 상수만 달라 판단이 같은 묶음은 다섯까지(총괄 기준). 부호만 다른 것은 한 갈래로 센다. 갈래 상한은 공개 판과 합쳐
  반, 같은 답은 삼분의 일(`pickMore`).
- 고르기 전에 변조 시험을 미리 돌린다(`xkit.ts`의 `loose` · `sturdy` · `sturdyAll`). 수 하나를 바꾸어도 답 · 중간값이
  그대로인 조건은 고르지 않는다. 같은 쌍 열쇠가 많은 새 구조는 `perTwin`으로 쌍마다 상한을 둔다(HC10224 새 구조만 씀).
- 새 구조는 `args`를 비우고 `more`로 고른다(유형마다 다섯까지). 검산은 발문의 글을 다시 읽어 푸는 `check.ts`만 쓴다.
- 객관식 정답 자리는 유형 안에서 삼분의 일 이하, 세 곳 이상(`aim` · `seat`).

## 3. HC10223 일차부등식 · 연립일차부등식(1)

커밋 `20756b836`. 파일 `inequalities/x223.ts` · `x223extra.ts` · `xkit.ts`, 시험 `highExpansionHC10223.test.ts`.

### 늘린 공개 유형(19)

fraction-coefficient-inequality · integers-in-system · constant-from-number-line · double-inequality-integer-sum ·
x-coefficient-from-solution · range-of-two-variable-expression · integer-values-of-expression · chain-and-fraction-system ·
transfer-given-solution · system-constants-from-number-line · letter-coefficient-three-cases · sum-difference-ranges ·
range-of-product · number-line-transfer-integer · zero-coefficient-extreme · given-solution-letter-endpoint ·
range-of-quotient · product-both-crossing-zero · square-coefficient-four-cases — 모두 다섯씩.

### 늘리지 않은 공개 유형(11)

| 유형 | 까닭 |
| ---- | ---- |
| decimal-coefficient-least-integer | 소수 계수가 이 유형의 조건인데 확장 판의 표기 검사(`machine` «소수점»)가 소수를 막는다 |
| system-with-one-point-or-none | 공개한 다섯과 합친 갈래 셈이 고르기와 시험에서 달랐다(«한 점» 4/6) |
| properties-of-inequality · zero-coefficient-claims | <보기> 세 문장을 손으로 적은 다섯 묶음뿐이다. 새 묶음은 새 문장이라 새 구조의 일이다 |
| letter-coefficient-sign | 조건(문자의 대소 · 부호)과 인수분해 문장을 손으로 적은 다섯 조건이다 |
| zero-coefficient-conditions | 판단은 네 꼴(모든 실수 · 해가 없음 × 등호)뿐인데 공개한 다섯이 넷을 다 썼다 |
| relation-letter-end-count · two-letter-transfer · square-coefficient-given-solution · relation-with-two-bounds · zero-coefficient-transfer | 늘림 표에 넣지 않았다. **까닭을 파일에 적어 두지 않았다**(요약 뒤 다시 재지 않음 — 다음 판에서 잰다) |

### 새 구조(4 × 4 = 16)

| 유형 | 칸 | 구조 |
| ---- | -- | ---- |
| same-solution-constant | 응용 단답형 | 두 부등식의 해가 같을 때 상수 구하기 |
| expression-range-inverse | 응용 서술형 | 식의 값의 범위에서 거꾸로 문자의 범위 |
| misread-constant-solution | 응용 객관식 | 상수를 잘못 보고 푼 해에서 바른 해 |
| substitution-range-count | 심화하 단답형 | 바꾸어 넣은 식의 범위에서 정수 개수 |

🔴 **심화중 · 심화상에는 새 구조를 넣지 못했다**(그 칸은 공개 15 그대로 — 아래 §8).

### 새 구조 후보

🔴 **HC10223 의 후보 표는 작업 중에 적어 두지 않았다.** 채택한 넷과, 파일 머리 주석에 남은 배제 원칙(HC10226 의
이차부등식 결과 · HC10224 의 «정수인 해의 개수로 상수의 범위» 같은 거꾸로 된 조건은 쓰지 않음)만 적는다. 지시서의
«후보 20개 이상 · 기각 까닭 표»를 이 차시는 채우지 못했다.

## 4. HC10224 연립일차부등식(2)

커밋 `10e8af893`. 파일 `inequalities/x224.ts` · `x224extra.ts`, `xkit.ts`에 `perTwin`을 더함, 시험
`highExpansionHC10224.test.ts`.

### 늘린 공개 유형(26 × 5)

system-has-solution-range · single-point-solution-letter · common-part-one-side-range · integer-count-lower-letter ·
no-integer-solution-range · solution-inside-interval · integer-sum-two-starts · solution-but-no-integer ·
both-ends-letter-no-solution · exactly-one-integer-union · integer-letter-both-ends · system-given-common-part ·
chain-with-letters-given-solution · letter-coefficient-given-solution · integer-set-two-letters · moving-window-integer-letters ·
two-coefficient-letters · coefficient-letter-no-solution-cases · letter-sign-reciprocal-end · two-moving-lower-ends ·
price-total-count · natural-number-two-conditions · chairs-student-range · plan-cost-comparison · mixture-concentration-range ·
walk-run-time-range.

- two-moving-lower-ends~2: 해설의 «R이므로 R이다» 되풀이를 «이 범위는 모두 …를 만족시킨다»로 고쳤다(`patch` · 늘린
  문항만).

### 늘리지 않은 공개 유형(4)

| 유형 | 까닭 |
| ---- | ---- |
| group-ticket-advantage | 공개 다섯 가운데 넷이 «금액이 같아지는 인원이 경계» 갈래라 하나만 더해도 반에 닿는다. 다른 갈래(«할인 기준 인원이 경계»)는 할인율을 빼도 답이 같아 버렸다 |
| production-max-profit · budget-ratio-purchase · percent-change-divisible | 금액 · 시간 · 나누어떨어짐이 맞물린 활용 문제라 수 하나를 옮기는 늘림 도구를 따로 짓지 않았다(시도하지 않음) |

### 새 구조(2 × 4 = 8)

| 유형 | 칸 | 구조 |
| ---- | -- | ---- |
| only-one-of-two-integers | 심화하 단답형 | 두 부등식 가운데 하나만 만족하는 정수 |
| natural-pairs-integer-set | 심화상 객관식 | 정수인 해의 집합이 정해질 때 두 자연수 a, b의 순서쌍 개수 |

natural-pairs: 처음에는 0/4였다(PLENTY 상한이 «경계가 답에 안 닿는» 쌍으로 찼다). `perTwin` 3 · c의 범위 넓힘 ·
오답 둘(«a의 범위에서만 양 끝을 모두 넣어» · «b의 범위에서만 양 끝을 모두 빼고») 뒤 4/4. 정답 자리는 ③④에만 몰려
공용 시험(«세 곳 이상»)이 울어 `aim` · `seat`로 ⑤④③③.

### 새 구조 후보(채택 2 · 기각 21)

| 후보 | 처리 |
| ---- | ---- |
| 두 부등식 가운데 하나만 만족하는 정수 | **채택** |
| 정수인 해의 집합이 정해질 때 자연수 순서쌍 | **채택** |
| 사탕 나누기(사람 수 범위) | chairs-student-range 와 같은 구조 |
| 연속한 수의 합 | 기본 수준 · natural-number-two-conditions 와 같음 |
| 과녁 점수 | price-total-count 와 같음 |
| 구간 안에 드는 창 | solution-inside-interval 과 같음 |
| 공통부분이 한쪽과 같음 | common-part-one-side-range 와 같음 |
| 해가 주어진 연립에서 옮기기 | 미룸(갈래가 공개 유형과 겹침을 다 재지 못함) |
| 해가 같은 두 연립 | system-given-common-part 와 같음 |
| 정수 집합이 주어질 때 a+b의 최댓값 | 구조가 같고 묻는 값만 다름 |
| 해가 없을 자연수 a | both-ends-letter-no-solution 과 같음 |
| 정수인 해의 합의 최댓값 | integer-sum-two-starts 와 같음 |
| 물탱크 | walk-run-time-range 와 같음 |
| 기차와 터널 | 기본 수준 |
| 증발과 농도 | mixture-concentration-range 와 같음 |
| 이익률 | 백분율 유형과 같음 |
| 절댓값 부등식 | HC10225 의 도구 |
| 이차부등식 | HC10226 · HC10230 의 도구 |
| 한 점 + 정수 | single-point-solution-letter 와 같음 |
| a의 부호에 따른 반직선 | letter-sign-reciprocal-end 와 같음 |
| 아래 끝 셋 | two-moving-lower-ends 와 같음 |
| 수직선의 두 해 | HC10223 유형 |
| 범위에 정수가 없는 개수 | solution-but-no-integer 와 같음 |

## 5. HC10228 이차부등식의 해의 조건

커밋 `9a8a4fbb2`. 파일 `conditions/x228.ts` · `x228extra.ts`, 시험 `highExpansionHC10228.test.ts`, `high/index.ts`에 등록 두 줄.

### 늘린 공개 유형(23)

이 차시는 공개한 다섯 조건의 수를 하나씩 옮겨 늘린다(`nudged`): 절댓값이 2 이상인 정수만 반쯤의 확률로 ±1~5 옮기고,
부호와 «절댓값 2 이상»을 지킨다. 0 · ±1은 옮기지 않는다(이차항 계수의 부호 · 문자의 유무 · 고르는 표지). 객관식의
정답 자리 칸(마지막 0~4)은 새로 고른다. 차시 시험이 «늘린 조건은 공개 조건 하나를 이 규칙으로 옮긴 것»을 본다.

다섯씩(20): all-real-range-end-sum · reciprocal-solution-set · no-solution-integer-count ·
coefficients-from-outside-solution-written · letter-leading-excluded-integer-count · solution-set-then-linear-substitution-sum ·
letter-leading-all-real-range-written · no-solution-letter-leading-range-written · reciprocal-coefficients-integer-sum ·
no-solution-letter-leading-extreme-value · single-solution-then-function-value · all-k-holds-x-range-written ·
has-solution-letter-leading-range-written · integer-pairs-for-all-real · minimum-of-linear-expression-under-all-real ·
solution-set-then-all-real-integer-bound · two-zero-leading-cases-range-written · absolute-value-substitution-integer-count ·
solution-and-value-then-above-line-minimum · coefficients-from-k-range-written.

셋씩(3) — 다섯이 안 된다: all-real-strict-range-written(4/5 — 갈래 상한) · letter-leading-single-solution-value ·
single-solution-three-cases-written(옮김 열쇠 뒤 남는 조건이 모자람).

### 겹침 열쇠와 거름(늘린 문항만)

| 열쇠 · 거름 | 막는 것 |
| ----------- | ------- |
| `sizeKey` = 갈래 + 답의 크기(부호 지움) | 부호 · 배수만 다른 쌍둥이. 공개한 문항과 답의 크기가 같은 것도 막는다(차시 시험) |
| `shiftKey` = k→k+t(\|t\|≤15) · x→±x+u(\|u\|≤4)로 옮긴 식 가운데 가장 작은 글 | k의 범위를 묻는 유형에서 k를 옮기면 답도 같이 옮겨질 뿐이라 `sizeKey`가 못 잡는 쌍둥이(공개 주석 «k 를 평행이동해도 남는 것은 …») |
| `broken` | 옮긴 수에서 글 도구가 분모를 못 찾아 «\dfrac{NaN}{undefined}»를 쓰는 것(single-solution-then-function-value 의 비 49/25) |
| `broken` 의 부호 짝 | 객관식에서 부호만 다른 보기의 짝이 «정답과 그 부호를 바꾼 값» 하나뿐인 것. 공용 시험은 정수 보기만 보지만 분수 보기가 섞여도 같은 흠이라 분수까지 읽는다 |
| reciprocal-solution-set: p = −q | 두 근이 0에 대하여 대칭이면 «역수의 부호를 바꾼» 오답이 정답과 같아 빠지고, 설명이 값에 안 닿는 다섯째 보기가 섰다(#10에서 찾음) |
| integer-pairs-for-all-real: 자연수 쌍 갈래에서 N < 8 | 오답 «a=1이면 16개로 세었다»는 a=2의 8개가 N 이하일 때만 설명대로의 값이 된다(N=6에서 개수 −2) |

### 늘리지 않은 공개 유형(7)

| 유형 | 까닭(잰 것) |
| ---- | ----------- |
| single-solution-with-sign-of-k | 만들 수 있는 23개가 모두 공개 문항과 답의 크기가 같다(x=±4 · ±5) |
| graph-above-another-parabola-count | 옮긴 조건이 만들기 · 변조 시험을 못 지나고 남은 다섯은 공개 문항과 같은 열쇠 |
| judge-discriminant-range-statements | 한 갈래(«ㄱ의 k에서 판별식이 음수»)가 이미 넷 — 1개도 못 고름 |
| judge-reflected-and-shifted-solution-sets | 세 갈래에 남는 조건이 없음(0/1) |
| double-root-solution-then-new-integer-count | 1/3 — 셋에 못 미쳐 걷음(갈래가 하나뿐인 늘림이 됨) |
| product-of-coefficients-maximum-written | 1~2/5 — «음수인 끝» 갈래에 몰림 |
| above-line-slope-sum-from-solution-set | «일차항의 계수의 부호를 바꾸었다» 오답이 늘 정답의 부호를 바꾼 값이라, 부호 짝 거름을 지나는 조건이 한 갈래에 둘뿐(1/3) |

### 새 구조(1 × 5)

| 유형 | 칸 | 구조 |
| ---- | -- | ---- |
| natural-count-moving-root-range | 심화중 단답형 | (x−p)(x−k) < 0(또는 ≤ 0)의 **자연수인** 해가 N개가 되는 k의 범위. 갈래 셋(아래쪽 끝이 정해짐 · 1에서 끊겨 열림 · 아래쪽에 자연수가 모자람) |

정수인 해로 세면 x→−x 로 뒤집은 발문의 답이 같아 변조 시험이 통과했다(반사 불변). 자연수로 바꿔 닫았다. 검산은 k를
81곳에 넣어 자연수 해를 직접 세어 구간을 다시 짓는다(`region`).

### 새 구조 후보(채택 1 · 기각 23)

| 후보 | 처리 |
| ---- | ---- |
| 자연수인 해의 개수로 움직이는 근의 범위 | **채택** |
| 같은 꼴의 정수인 해의 개수 | 변조 시험 통과(반사 불변) |
| 두 부등식이 모두 늘 성립 · 둘 가운데 하나만 늘 성립 | HC10230(연립이차부등식)의 도구 |
| 역수 해집합 | 기존 유형(reciprocal-solution-set) |
| 해가 한 점 | 기존 single-solution 유형들 |
| 직선 · 포물선보다 위 | 기존 유형(graph-above-another-parabola-count · above-line-…) |
| 모든 k 에서 성립 | all-k-holds-x-range-written |
| 해가 없는 정수 k 의 개수 | no-solution-integer-count |
| 이차항이 문자인 늘 성립 | letter-leading-all-real-range-written |
| 평행이동 · 대칭 | judge-reflected-and-shifted-solution-sets |
| 절댓값 대입 | absolute-value-substitution-integer-count |
| 중근 뒤 정수 개수 | double-root-solution-then-new-integer-count |
| 계수의 곱의 최댓값 | product-of-coefficients-maximum-written |
| 늘 성립하는 정수 쌍 | integer-pairs-for-all-real |
| x² − 2\|x\| + k ≥ 0 | HC10229(제한된 범위) |
| 0 ≤ x ≤ 3 에서 늘 성립 | HC10229 |
| 근이 두 수 사이 | HC10231/2(근의 위치) |
| 자연수 해의 합 S 에서 k 의 합 | 두 경우가 같은 값을 내는 «가능한 값의 합» 위험 |
| 정수 해의 합이 0 | 반사 불변 |
| 폭이 정해진 구간에 정수 해가 없음 | 답이 늘 같음 |
| k−1 ≤ x ≤ k+1 꼴 | 답이 늘 같음 |
| 해집합에서 계수 구하기 | 기존 유형(coefficients-from-…) |
| 두 해집합의 공통부분 | HC10230 |
| (x−p)(2x−k) | 상수배 쌍둥이 |

## 6. 검사

| 검사 | 결과 |
| ---- | ---- |
| `highExpansionHC10223.test.ts` + 공용 | 43/43 통과(HC10223 커밋 때) |
| `highExpansionHC10224.test.ts` + 공용 | 42/42 통과 |
| `highExpansionHC10228.test.ts` + 공용 | 42/42 통과(§6.1) |
| `npm run type-check` | 오류 0(HC10228 등록 뒤) |
| eslint(바꾼 파일) | 깨끗함 |
| `scripts/qa/high-items/adoption/run.ts verify` | 명부 sha `3f0406ce26cb…`, 87묶음, 4,350행 그대로(세 차시 뒤 모두) |

### 6.1 HC10228 시험

- 첫 회: 3건 실패 — 새 구조(공개 원형이 없다)를 차시 시험 두 곳이 원형으로 읽다 죽었고(시험 고침), 공용 «부호 짝»
  시험이 늘린 객관식 7문항을 잡았다(all-real-range-end-sum 3 · above-line-slope-sum 4). `broken`에 같은 거름을 넣고
  분수 보기까지 읽게 했다. 덤프 전수(객관식 35문항)에서 부호 짝 0건.
- 둘째 회: `highExpansionHC10228.test.ts` + 공용 42/42 통과(677초 남짓, `--maxWorkers=2`). 뒤이어 type-check 오류 0,
  eslint 깨끗함, verify 그대로.

### 6.2 읽은 문항

| 차시 | 새 구조 | 늘린 유형 |
| ---- | ------- | --------- |
| HC10223 | 16 전부 | 갈래마다 하나 이상(요약 전 기록) |
| HC10224 | 8 전부(새 오답 손셈 포함) | #1 ~ #132 와 walk-run #95 ~ 96 · coefficient-letter #110 |
| HC10228 | 5 전부 | 23유형 모두 갈래마다 하나 이상 — 약 55문항. 오답 설명은 객관식 일곱 유형의 한 문항씩 손셈 |

## 7. 걸린 시간(커밋 기준)

| 구간 | 시각 |
| ---- | ---- |
| 바탕 가지 병합 | 12-24 04:35 |
| HC10223 | 06:32 커밋(약 2시간) |
| HC10224 | 11:21 커밋(중간에 계정을 옮겨 이어 함) |
| HC10228 | 12:04 커밋 `9a8a4fbb2`(약 45분) |

## 8. 하지 않은 것 · 모자란 것

- HC10223 심화중 · 심화상에 새 구조가 없다(칸 15 그대로). HC10228 은 심화중에 하나(5), 심화상에는 없다.
- HC10223 의 새 구조 후보 표를 적어 두지 않았다(§3). 늘리지 않은 다섯 유형의 까닭도 다시 재지 않았다.
- HC10224 활용 세 유형(production-max-profit · budget-ratio-purchase · percent-change-divisible)은 시도하지 않았다.
- HC10228 일곱 유형은 0, 세 유형은 셋(§5). 칸 37~38 상한에 닿은 칸은 없다 — 모두 겹침을 거른 수다.
- 독립 검산자(다른 모델)의 읽기는 하지 않았다(지시서 범위 밖 · 하위 작업자 금지).

## 9. 공용 틀

`more.ts` · `spec.ts` · `family.ts`는 **고치지 않았다.** 쓰기만 했다(`pickMore` · `widen` · `aim` · `seat` · `twinKeys`).
변조 미리 보기 `loose` · `sturdy` · `sturdyAll`과 쌍마다 상한 `perTwin`은 차시 쪽 파일
`common1/inequalities/xkit.ts`에 있다(HC10228 도 이것을 가져다 쓴다). `high/index.ts`에는 맡은 차시의 줄만
더했다(x223 · x224 · x228 의 import 와 등록).

## 10. 독립 검토의 고침(2026-12-24 오후)

총괄의 검토 메일(HC10228 → HC10224 → HC10223 차례)을 고쳤다. 뒤이은 목표 변경(넉넉한 차시는 고침만)에 따라
**새 유형 · 새 구조는 더하지 않았다.** 고칠 수 없는 묶음은 비슷한 문항으로 채우지 않고 뺐다. 검토의 번호는
검토용이라 유형 이름과 발문으로 찾았다. 지적이 사실과 다른 것은 찾지 못했다.

### 10.1 수

| 차시 | 늘린 문항(전 → 후) | 발문이 같은 것 · 빠진 것 · 새로 든 것 |
| ---- | ------------------ | ------------------------------------- |
| HC10223 | 142 → **136** | 130 · 12 · 6 |
| HC10224 | 138 → **120** | 105 · 33 · 15 |
| HC10228 | 114 → **93** | 55 · 59 · 39(끝값의 합 유형을 하나로 줄이기 전에 잰 값) |

HC10223 의 «전»은 2차(0134e19a6, 31문항 더함) 뒤의 수다. 지적하지 않은 문항도 바뀐 것이 있다. 공통 결정 가의
«같은 문항» 열쇠를 차시 전체에 다시 걸어 더 걸린 짝을 바꿨고, 앞 유형의 선택이 바뀌면 객관식 정답 자리 셈이
뒤 유형으로 이어진다. 바뀐 문항은 모두 같은 검사(변조 · 오답 · 겹침 · 채점 · 겹부등식)를 지났다.

칸마다의 수(공개 + 확장, 객 · 단 · 서):

| 난이도 | HC10223 | HC10224 | HC10228 |
| ------ | ------- | ------- | ------- |
| 기본 | 15 · 20 · 15 | 20 · 20 · 20 | 16 · 15 · 15 |
| 응용 | 24 · 23 · 17 | 20 · 24 · 18 | 20 · 13 · 11 |
| 심화하 | 15 · 20 · 20 | 15 · 20 · 15 | 15 · 17 · 20 |
| 심화중 | 15 · 24 · 20 | 16 · 17 · 15 | 15 · 23 · 18 |
| 심화상 | 18 · 24 · 16 | 15 · 20 · 15 | 15 · 15 · 15 |

### 10.2 공통 결정

- **가 «같은 문항» 열쇠.** 배수 · 부호 · 옮김 · 문자의 일차 치환 · 좌우 뒤집기 · 등호만 다른 것 · 같은 조건에서
  다른 값을 묻는 것을 같은 문항으로 본다. 공개한 문항과도 견준다(`twin` 은 공개 판 · 앞서 고른 것과, `same` 은 차시 전체와).
  - HC10228: `conditions/x228keys.ts`(식의 x 옮김 · 뒤집음, 문자의 일차 치환 · 정규화, 해의 집합) · 유형 넷은 해의 집합,
    둘은 따로 정한 열쇠. 차시 시험이 공개 문항을 포함해 겹치지 않음을 본다.
  - HC10224: 문자가 든 끝의 식(기울기 · 만나는 a)을 열쇠에서 지웠다(a 를 바꾸어 넣으면 아무 값이나 된다).
    실수 범위의 문항은 방향과 고정된 끝값, 정수의 문항은 방향과 고정된 끝의 소수 부분, 두 끝에 a 가 든 문항은
    두 기울기의 비. 정수 합 유형은 위 끝 정수와 합, 움직이는 창 유형은 정수에서 등호를 고친 뒤 x · a 를 옮겨도
    남는 값 하나.
  - HC10223: 정수 끝이 아닌 끝의 등호를 지움(36 ↔ 39), 부등식이 같으면 같은 문항(94 ↔ 공개-111), 제곱 계수 유형은
    k 하나(107 ↔ 108, 111 ↔ 공개-141).
- **나 겹부등식의 차례.** `src/__tests__/unit/doubleOrder.ts` · 세 차시 시험에 넣었다(HC10223 · HC10224 는 공개 문항까지).
  **공개 450문항에서 어긋난 것은 0건이다**(분수 안의 수 · 곱의 앞 · 연립의 줄바꿈을 걸러 낸 뒤).
- **다 채점.** 바로 넣거나 바로 바꾸는 맞는 풀이가 앞 기준의 점수를 잃지 않게 대안을 더했다. 배점은 그대로다.
- **라 오답 설명.** 적힌 대로 계산해 그 보기에 이르게 고쳤다.

### 10.3 HC10228

- 87: 겹부등식의 두 끝을 바로 놓았다(해설 포함). 112 · 38: 흔한 오류대로 해도 답이 나오는 조건을 버렸다.
- 열쇠로 다시 잰 짝(18 · 46 · 42 · 57 ~ 61 · 22 · 53 · 54 · 52 · 56 · 16 · 17 · 8 · 20 · 40 · 26 · 28 · 2 · 13 · 5 · 14 · 11 ·
  67 · 69 · 70 · 95 ~ 98 · 83 · 86 · 77 · 80 · 81)은 짝마다 한쪽 이상이 바뀌었다.
- 42 ~ 46 과 52 ~ 56 은 합해 셋(1 + 2)이다.
- 줄인 유형(열쇠를 지나는 조건의 수): all-real-range-end-sum 5 → 1(바꾼 오답이 정답보다 큰 값 둘 · 작은 값 둘이라
  정답이 늘 ③ — 공개 판과 합쳐 삼분의 일을 넘지 않게 하나만) · minimum-of-linear 5 → 3 · no-solution-letter-leading-extreme 5 → 2
  · no-solution-letter-leading-range 5 → 1 · all-real-strict 3 → 0 · letter-leading-all-real 5 → 0((k-p)(x+1)²+c 꼴로
  c 의 부호만 남는다).
- 채점(16 ~ 23 · 37 · 39 ~ 46 · 62 ~ 66) · 글(1 ~ 5 · 30 · 40 · 57 · 75)을 고쳤다. 1 ~ 5 의 «두 배» 오답은 적힌 대로
  계산되는 실수(판별식의 ac 부호 · 근의 부호)로 바꿨다.

### 10.4 HC10224

- 115 ⑤: 공개한 풀이가 a 를 -40 ~ 40 에서만 찾아 생긴 흠이다. 실수를 한 식(등호 · a 의 부호 · 개수 ±1)의 답이 그 밖으로
  이어지는 조건을 버렸다. 116 ④ · 118 ② · 116 ⑤ · 119 ④ ⑤ 의 «끝점 …에서»를 «…일 때만 정수인 해가 k개가 된다고»로.
- 80(공개-80) · 117(공개-126) · 37 · 23 · 17 · 90 · 92 · 93 · 94 · 104 는 열쇠로 바뀌었다.
- **85 ~ 89 와 120 ~ 123**: 120 ~ 123(natural-pairs-integer-set)을 0 으로 했다. 심화상에 맞는 다른 구조를 짓는 일은 목표
  변경으로 멈췄다. **81 ~ 84** 는 응용으로 내렸다.
- **61 ~ 65 는 고치지 않고 뺐다(5 → 0).** 공개한 풀이가 «양의 제한이 위 끝»일 때만 만들어(i24 의 need) 농도의 위 끝이
  답을 정하게 할 수 없다. 그 꼴은 새 구조라 멈췄다. 공개 61 ~ 65 도 같은 구조다(고치지 않음).
- 줄인 유형: integer-sum-two-starts 5 → 1 · solution-but-no-integer 5 → 2 · no-integer-solution-range 5 → 3.
- 채점: 26 ~ 30 · 56 ~ 60 은 기준 3 의 만점 문장에 공통 범위를 적었다(풀이 줄이 다섯 줄 이상이어야 해서 앞 줄은 둔다).
  51 ~ 55 는 «끝점이 같을 때» 문장을 기준 2 로 옮기고 부분 점수를 더했다. 85 ~ 89 · 134 ~ 138 은 정수를 바로 넣는 풀이를
  대안으로, 134 ~ 138 기준 3 은 두 경우의 범위를 보고 한 경우만 바른 답에 부분 점수.
- 해설: 41 · 69 «두 부등식에 모두 등호가 없어», 115 ~ 119 길이와 정수의 개수의 까닭, 124 ~ 128 p-1 · p+1 의 까닭.
- 오답: 36 ④ · 37 ⑤ · 38 ⑤ · 39 ⑤ · 40 ⑤ 까닭, 8 ⑤ 그 뒤에 무엇이 되는지.

### 10.5 HC10223

- 44 ~ 48: 분수 부등식을 지우면 답이 같은 조건을 버렸다(5 → 3). 44 «적어도 하나».
- 49: 구하는 식이 주어진 식의 배수인 조건과 기준 1 의 흔한 오류대로 해도 답이 나오는 조건을 버렸다. 붙임의
  `6<4x+3<18` 을 그대로 넣지는 않았다 — 같은 거름을 지난 다른 조건이 그 자리에 들었다.
- 36 · 39 → 36 이 바뀜. 94 · 111 · 107 · 108 바뀜. 제곱 계수 유형은 공개 판이 쓰지 않은 k 가 하나뿐이라 5 → 1.
- 58 ~ 61 은 응용으로. 53 ~ 57 · 82 ~ 86, 40 ~ 43 · 30 ~ 34 는 다른 갈래로 두었다.
- 채점: 49 ~ 52 기준 1(새 구조라 make 에서), 72 ~ 76 기준 1 의 대안. 글: 32 ~ 34 오답, 44, 53 ⑤ 괄호, 55 · 56 되풀이,
  96(«…을 넣으면 (넣은 식)이고, 정리하면 …»), 102 ~ 106 사이의 값이 모두 나오는 까닭.

### 10.6 검사

- 지남: 세 차시 시험(`npx vitest run src/__tests__/unit/highExpansionHC1022{3,4,8}.test.ts --maxWorkers=1` — HC10228 7 ·
  HC10223 · HC10224 16, 마지막 고침 뒤). 타입 검사(`npm run type-check`)는 시험 쪽 마지막 고침 둘(`doubleOrder.ts` 검사식 ·
  HC10224 순서쌍 시험) **앞에서** 지났다.
- **남음**(창을 닫으라는 지시로 못 돌림): `npm run type-check` 다시 ·
  `npx tsx --conditions=react-server scripts/qa/high-items/adoption/run.ts verify`(manifestSha 3f0406ce… · batches 87 ·
  replayed 4350 이어야 한다) · `npx eslint` 고친 파일.
- 무거운 검사는 이 맥의 차례(`heavy.py`)를 지켜 하나씩 돌렸다.

## 11. 재검토의 고침(2026-12-24 밤)

원장님 결정으로 세 차시는 **더 늘리지 않는다.** 새 유형을 짓지 않았고, 열쇠를 지나는 수가 모자란 유형은 수를 줄였다.
고치지 않은 문항은 글자까지 같다(덤프 맞댐 — 다른 것은 명부 판 표지 `manifestVersion` 뿐).

| 차시 | 늘린 문항(전 → 후) | 같음 · 빠짐 · 새로 듦 |
| ---- | ------------------ | --------------------- |
| HC10223 | 136 → **132** | 119(글 고침 6 포함) · 17 · 13 |
| HC10224 | 120 → **120** | 120 · 0 · 0 |
| HC10228 | 93 → **93** | 81 · 12 · 12 |

칸: HC10223 심화하 서술형 20 → 18, 심화상 객관식 18 → 16. 나머지 칸은 §10.1 그대로.

### 11.1 HC10224

- **draft-rows 로 차시가 만들어지지 않던 것**(«Invalid finite domain: …natural-pairs-integer-set»): 앞 검토에서 낼 수를 0 으로
  둔 새 구조가 등록에 남아, 크기 0 인 유한 정의역을 등록 검사가 막았다. 낼 문항이 없는 유형이라 `x224extra.ts`에서 걷고
  시험도 걷었다. 그 뒤 120문항이 모두 만들어지고, 앞 판과 글자까지 같다.

### 11.2 HC10228

- 열쇠가 놓친 까닭과 고침
  - 대입 합(23 = 24, 25 = 공개-37): 식의 열쇠는 f(x) 꼴을 읽지 않는다. f 의 변수를 옮기거나 뒤집으면(h(u)=f(±u+t)) 주어진
    범위와 넣는 식이 함께 바뀌어 같은 문항이 된다. 남는 것 |m| · 범위의 폭 · x 의 해의 끝의 소수 부분을 열쇠로, f 의 조건이
    같은 것도 같은 문항으로 둔다.
  - 움직이는 근(61 · 64): ≤ 에서 N 개와 < 에서 N-1 개는 등호의 자리만 다르다. p 와 «p 를 넣어 센 개수»를 열쇠로 더했다.
  - k 범위로 계수(91 = 공개-143): 미지수 a, b 가 든 식이라 식의 열쇠에서 빠졌다. k 를 옮기면 남는 두 끝의 차를 열쇠로 했다.
- 13 · 16: a = ±1 인 조건을 거른다(12 · 15 의 a = -1 도 같은 까닭으로 바뀜).
- 56 ③ 글, 9 해설(«-4뿐이므로 1개», 같은 꼴이 든 유형은 이것뿐).
- 79 · 81(절댓값 대입)은 앞 유형의 선택이 바뀌어 정답 자리 셈이 이어진 것이다.

### 11.3 HC10223

- 열쇠(공개 문항 포함)
  - 전달(55 · 58): 주어진 조건에서 읽는 것(b = -ma 와 a 의 부호)이 같으면 같은 문항.
  - 세 경우(70 · 71, 73 ↔ 공개-83, 74 ↔ 공개-84): t x (rel) m t 에서 x 를 -x 로, t 를 -t 로 바꾸고 등호를 지우면 |m| 만
    남는다. 공개 판이 1 · 2 · 3 을 써서 **5 → 3**.
  - 끝점이 문자의 식(101 ↔ 공개-113, 102 ↔ 공개-112): p 는 지워지고, a · x 의 부호를 함께 바꾸면 k 의 부호만 바뀐다. |k| 와 방향.
  - 제곱 계수(114 ↔ 115, 116 ↔ 공개-126): a 를 몇 배 · 부호를 바꾸면 두 근이 함께 바뀌고 처음 부등호는 근을 고를 뿐이다. 두 근의
    비 |c/(mk)|. 공개 판과 겹치지 않는 조건이 하나라 **3 → 1**.
  - 계수 0 전달(135 ↔ 공개-149, 134 ↔ 공개-147): «해가 없다»와 «모든 실수»를 한 꼴로 보아 a = λb 와 b 의 부호.
  - 대칭으로 조건을 더 지우면(전달 · 계수 0 전달) 유형마다 둘 남짓만 남아 거기까지는 하지 않았다 — 둘째 부등식이 함께
    바뀌지 않는 한 같은 문항이 아니다.
- 104: 둘째 부등식의 계수와 상수항이 각각 첫째의 계수나 상수항의 배수인 조건을 거른다(관계 없이 풀림). 105 ~ 108 은 해당 없음.
- 85 ~ 88: 왼쪽 끝이 정하는 조건을 들이고 갈래를 «어느 끝 × 등호»로 나누어 넷이 하나씩이다. 왼쪽 끝이 정하면 x 의 계수가
  양수라 «계수가 양수라 보고 왼쪽 끝만 본» 풀이도 답에 이른다(이 구조에서 피할 수 없다). 대신 한 끝만 본 답 · 등호를 거꾸로
  한 답이 정답과 다른 조건만 둔다. 해설 끝 문장은 계수가 양수인 경우를 따로 쓴다.
- 51 ~ 54 채점: x 의 범위를 따로 쓰지 않은 풀이는 x 항의 범위를 두 끝 · 등호까지 바르게, 상수까지 옮긴 식의 범위를 바르게
  얻었을 때만 두 기준의 점수.
- 103 해설: 계수 1 이 «1x»로 적혀 되풀이를 못 찾았다. 그 꼴도 «넣은 식 → 정리» 문장으로 쓴다(지금 103 은 열쇠로 빠졌다).

### 11.4 검사

- `draft-rows.ts --x1 HC10223 HC10224 HC10228`: 132 · 120 · 93 만들어짐.
- 새로 든 문항 25 의 정답은 손으로 다시 풀어 맞았다(HC10223 13 · HC10228 12).
