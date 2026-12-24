# 공통수학1 확장 판 x1 — HC10223 · HC10224 · HC10228 (2026-12-24)

작업 가지 `chrismathone/bank-high-common1-expand-p-20261224`. 고등 공통수학1 3만 문항 계획
(`docs/planning/high-common1-30000-plan-20261223.md` §2~4)의 «확장 판 x1»을 세 차시에 했다. 공개한 문항의 글 · 지문 ·
판 번호는 하나도 바뀌지 않았다(§6 verify). 운영 DB · main · 채택 명부 · `highItemEntries.json`은 건드리지 않았다.

## 1. 결과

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
