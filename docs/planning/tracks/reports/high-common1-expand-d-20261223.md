# 공통수학1 확장 판 x1 — HC10201 · HC10202 · HC10203 (2026-12-24)

가지 `BIGSHOL/bank-high-common1-expand-d-20261223`. 틀(`more.ts` · `spec.ts` · `family.ts`)과 공개한 문항(`c01` ~ `c03`)은
고치지 않았다. 공개 유형은 `x0N.ts`의 `more`로 늘리고, 새 구조는 `x0Nextra.ts`에 두었다. 등록은 `high/index.ts`에
`e01` ~ `e03` 세 줄만 더했다. 시험은 차시마다 `highExpansionE0N.test.ts` 한 파일이다.

## 1. 칸마다의 문항 수 (공개 판 포함)

목표는 칸마다 37 ~ 38이었으나, 총괄 기준(msg_263d1707f6e1 · msg_fa38fcd867cf — 판단이 같은 묶음은 늘린 문항만 세어 다섯 ·
공개 문항과의 겹침 열쇠 · 갈래마다 절반)을 지키면 공개 유형 하나가 다섯까지만 늘어난다. 칸마다 공개 유형이 둘(공개 10)이라
공개 유형만으로는 20이 천장이고, 그 위는 판단이 새로운 구조로만 채울 수 있다. 비슷한 문항으로 억지로 채우지 않았다.

셋째 독립 검토(HC10201 · HC10202 고침본과 HC10203 `f2c0aa61c`)를 고친 뒤의 수다(§6). 괄호 안은 고치기 전.

| 칸 | HC10201 | HC10202 | HC10203 |
|---|---:|---:|---:|
| 기본 객관식 | 24 (26) | 24 | 24 |
| 기본 단답형 | 24 | 24 | 24 |
| 기본 서술형 | 19 | 24 | 24 |
| 응용 객관식 | 22 | 19 | 18 |
| 응용 단답형 | 19 | 22 | 20 |
| 응용 서술형 | 24 | 26 | 15 (20) |
| 심화하 객관식 | 21 (23) | 32 | 19 |
| 심화하 단답형 | 26 | 32 | 20 |
| 심화하 서술형 | 18 | 17 (21) | 20 |
| 심화중 객관식 | 16 | 11 | 11 (13) |
| 심화중 단답형 | 19 | 28 | 18 (20) |
| 심화중 서술형 | 22 | 24 | 16 (20) |
| 심화상 객관식 | 19 | 17 | 18 |
| 심화상 단답형 | 16 | 24 | 20 |
| 심화상 서술형 | 24 | 24 | 11 (13) |
| **합(공개 150 포함)** | **313** (317) | **348** (352) | **278** (293) |
| 늘린 문항 | 163 (167) | 198 (202) | 128 (143) |

## 2. 차시별 유형

### HC10201 (커밋 `9c4eb6369` → 검토 고침 `02d1823cd` · `58c01fdb4`)

공개 유형을 `more`로 늘리고 새 구조 17개. 총괄 고침 요청(msg_1af75ba59acc)과 기준(msg_263d1707f6e1)을 반영했다.
칸 표와 모자란 칸의 까닭은 `highExpansionE01.test.ts`의 `HC10201_CELLS` 주석에 있다.

### HC10202 (커밋 `82444f7b8` → 검토 고침 `2eb17be23`)

공개 유형 확장과 새 구조 15개. 검토(msg_fa38fcd867cf)의 결정 1 ~ 10을 반영했다.

- 늘린 문항 263 → 202(같은 조건 166 · 걷은 것 97 · 새 조건 36). 앞선 중간 보고의 «236»은 263의 오기였다.
- 검토의 문항 번호는 유형 안에서 내 덤프의 번호와 차례가 다르다(검토 45 = 내 53, 46 = 49, 47 = 45 …). 그래서 전후 대조는
  번호가 아니라 «유형과 조건»으로 했다.
- 갈래마다 절반 제한으로 셋인 유형: real-product-value · pure-quotient-value · real-numerators-over-complex.
  pure-square-linear는 셋(해가 없는 경우는 1±i 방향뿐), real-shift-and-pure-product는 하나.
- 늘리지 않은 것: real-coefficients-of-combination(공개 답 6이 셋 · 정답 번호가 ①, ⑤에 몰림),
  natural-parts-with-pure-product(공개 다섯 가운데 넷이 한 갈래), 심화중 객관식의 새 구조 둘(같은 문항을 묶으면 셋뿐).

### HC10203 (이번 커밋)

공개 서른 유형 가운데 스물일곱을 늘렸다(다섯 · 공개 포함 갈래마다 절반). 처음부터 HC10202 검토의 결정 1, 2, 4, 5, 6을
따랐다.

- 객관식 오답에서 이웃한 수(`near` · `nearz`, «…계산을 잘못했다»)를 걷고 설명이 있는 오답만 쓴다(`keepOwn`). 설명이
  모자란 유형은 실제 잘못을 더했다.
  - combination-with-conjugate: «켤레복소수를 쓸 때 실수부분의 부호까지 바꾸었다» (u−v)z
  - reciprocal-sum-with-equal-products: 넷째 오답 «곱해진 수를 잘못 구했다»(어떤 잘못인지 말하지 않음)를
    «실수부분의 부호까지 바꾸었다» k(−s)로
  - pure-mixed-product-splits-sum: 공개 오답이 모두 정답보다 작아 정답이 늘 ⑤ — 정답보다 큰 잘못 둘
    («두 수의 곱에 모두 계수의 제곱을 곱했다» k²(u+v) · «뒤의 수의 곱에도 앞의 계수를 한 번 곱했다» k²u+kv)
  - extreme-product-of-difference: 정답이 늘 끝 번호 — 반대쪽의 잘못 «두 부분의 절댓값을 쌍으로 묶지 않고 저마다 가장
    크게 잡았다»
- 서술형 부분 점수 가운데 만점과 같은 일을 적은 것(«…을 바르게 구했다»)을 덜 한 상태로 고쳤다(서술형 열 유형).
- twin 열쇠에 실수배 · 부호 · 켤레 · 맞바꿈 · 묻는 값만 다른 것(k, 최댓값/최솟값)을 넣었다.
- 걸러 낸 조건: 나누는 수가 ±i(공개 풀이의 나눗셈 줄이 «1i^2»로 찍힘 — conjugate-of-quotient ·
  system-after-taking-conjugate), 값이 음수인 실수 분수(«\dfrac{-1}{20}» — fraction-real-when-products-equal),
  답이 되는 z의 한 부분이 0(발문 변조를 못 가림 — extreme-product-of-difference).
- 늘리지 않은 공개 유형:
  - judge-conjugate-claims — 조건이 보기 묶음의 번호뿐이고 공개 다섯이 다 썼다.
  - count-integer-parts-by-completing — 답(격자점의 개수)이 M 130 이하에서 4, 8, 12, 16뿐이고 오답이 답만으로 정해져,
    어떤 조건이든 보기와 정답이 공개 문항과 같다.
  - coprime-parts-with-whole-quotient — 공개 다섯 가운데 넷이 «여럿» 갈래이고, «하나뿐» 갈래는 답이 늘 (1, 1)이다.
  - conjugate-satisfies-same-cubic은 셋(절댓값의 쌍이 공개 다섯을 빼면 갈래마다 셋까지).
  - 객관식 셋은 셋만 늘렸다 — linear-equation-with-conjugate · pure-quotient-gives-product ·
    extreme-product-of-difference. 설명이 있는 오답이 넷 ~ 다섯뿐이라 정답 번호가 값의 크기로 거의 정해져, 다섯을 두면
    한 번호가 삼분의 일을 넘었다. sum-and-product-of-conjugates는 같은 까닭으로 실제 잘못 둘(«두 수의 합에 곱하는 수를
    빠뜨렸다» · «두 수의 곱을 더하지 않았다»)을 더해 다섯을 지켰다.
- 새 구조 넷(판단이 공개 유형과 다른 것만):
  - 기본 객관식 mixed-conjugate-sum — z w̄ + z̄ w는 서로 켤레인 두 수의 합이라 실수부분의 두 배
  - 기본 단답형 real-coefficient-conjugate-value — 계수가 실수이면 f(z̄)는 f(z)의 켤레복소수
  - 기본 서술형 conjugate-of-quotient-shown — 몫의 켤레복소수 = 켤레복소수끼리의 몫을 두 쪽 계산으로 보이기
  - 심화하 객관식 square-equals-conjugate-square — z² = z̄²을 (z+z̄)(z−z̄)=0으로 나누어 두 경우를 모두 모음
- 새 구조를 더 두지 않은 칸: 이 차시의 성질(정의, 합 · 곱 · 몫의 켤레, 실수 · 순허수의 판정, z+z̄ · zz̄가 실수)을 공개
  서른 유형이 거의 다 쓰고 있다. 더 만들어 본 후보(z̄ = εz 꼴 · z² = kz̄인 허수 · z/w̄가 실수 · 1/z+1/z̄ 등)는 실수배만
  다른 같은 문항이 되거나, 공개 유형이나 HC10202의 새 구조와 판단이 같아 버렸다.

## 3. 검사

| 검사 | HC10201 | HC10202 | HC10203 |
|---|---|---|---|
| 개발 하네스(독립 검산 · 발문 변조 · 기계 표기) | 실패 0 · 흠 0 | 실패 0 · 흠 0 | 실패 0 · 흠 0 |
| 차시 시험 + `highExpansion.test.ts` (`--maxWorkers=2`) | 통과 | 통과(44) | 아래 §3.1 |
| 타입 검사 | 통과 | 통과 | 통과 |
| 채택 명부 검증(`adoption/run.ts verify`) | 통과 | 통과 · 3,900 재현 | 아래 §3.1 |

### 3.1 HC10203 시험

- 개발 하네스: 늘린 143문항 · 실패 0 · 발문 변조 통과 0.
- `highExpansionE03.test.ts` 10/10 — 칸 표 · 새 구조 넷 · 갈래마다 다섯 이하 · 보기 간격 12 이하 · 정답 번호 삼분의 일 ·
  이웃한 수 오답 없음 · 같은 짝 열쇠(새 구조 7쌍 · 늘린 유형 29쌍) · 새 오답 설명 여섯 가지의 값 재계산.
- `highExpansion.test.ts` + E01 + E02: 45/45(독립 검산 · 변조 · 공개 문항과의 겹침 · 상한 · 표기).
- 타입 검사 통과 · ESLint · Prettier 깨끗 · 채택 명부 검증 통과(78묶음 · 3,900 재현, 매니페스트 해시 그대로).
- 첫 시험에서 걸린 둘을 고쳤다 — sum-and-product-of-conjugates의 정답 번호 쏠림(③ 둘 · ⑤ 둘 · ② 하나)과
  extreme-product-of-difference의 열쇠가 w의 두 부분을 맞바꾼 같은 문항을 못 묶던 것.

### 3.2 읽은 문항

- HC10202: 새 구조는 전부, 늘린 유형은 갈래마다 하나 이상. 이번 고침에서 다시 읽은 것 — do-not-divide(채점 기준까지 1) ·
  number-and-reciprocal 4 · integer-quotient-of-natural 3 · square-real-part-pairs 4 · negative-real-count 4 ·
  quotient-parts-sum-k 2 · check-quotient-by-product 1 · pure-square-linear 3 · repeated-rule-returns 채점 기준 1과 발문 9.
- HC10203: 새 구조 16문항 전부(오답 설명은 값을 손으로 다시 계산). 늘린 스물일곱 유형은 갈래마다 첫 문항(객관식은 오답 넷을
  다시 계산, 서술형은 채점 기준 전부) — 54문항 남짓.

## 4. 걸린 시간

2026-12-23 밤 ~ 2026-12-24 오전(HC10201 01:29 · HC10202 04:20 · 두 차시 검토 고침 05:52 · 10:07 · HC10203 이번 커밋).
중간에 주간 한도로 새 계정으로 옮겨 이어 했다.

## 5. 하지 않은 것

- 칸마다 37 ~ 38은 채우지 못했다(§1의 까닭).
- 운영 DB 쓰기 · main 푸시 · 채택 명부와 `highItemEntries.json` 커밋 · 유료 API · Codex · 하위 에이전트 — 하지 않았다.
- 공개한 문항의 글은 고치지 않았다. 공개 풀이 함수의 표기 흠(나누는 수가 i이면 «\dfrac{(…)i}{1i^2}», −i이면
  «\dfrac{…}{1}», 값이 음수인 실수 분수의 «\dfrac{-1}{20}»)은 늘린 판에서 그 조건을 거르기만 했다. 공개한 문항 가운데
  system-after-taking-conjugate의 넷째 조건 `[[1,-3],[-2,1],[1,-1]]`(나누는 수 −i)은 해설에 «\dfrac{-2-i}{1}=-2-i»가
  찍힌다(직접 만들어 확인함). `kit.ts`의 `quotient`와 공개 문항을 고칠지는 총괄의 결정이다.

## 6. 셋째 독립 검토의 반영 (2026-12-24 오후)

HC10201 · HC10202 고침본과 HC10203 `f2c0aa61c`의 독립 검토(정답 오류 · 막는 흠 없음)를 차시마다 커밋으로 고쳤다. 검토의
번호는 유형 안에서 내 덤프와 하나 둘씩 어긋나서(검토 46 · 49 = 내 49 · 50 등) 유형과 발문으로 찾았다.

### 6.1 공통 결정

- 같은 문항의 열쇠: `xkit.ts`에 둘을 더했다. `together`는 모든 수에 같은 실수배 · ±1 · ±i · 켤레를 함께 한 것을, `same`은
  수마다 따로 실수배 · i 회전 · 켤레를 하고 두 부분을 맞바꾼 것을 한 열쇠로 묶는다. 평행이동은 유형마다 열쇠에서 뺐다
  (pure-quotient-gives-product · smallest-product-with-real-parameter). 열쇠가 여럿이면 하나만 같아도 같은 문항이다 —
  차시 시험의 짝 비교도 이 뜻(`shared`)으로 바꿨다.
- 발문의 수를 자리마다 견주는 탐지기(실수배 · 부호 · 맞바꿈 · 켤레를 잊음)를 늘린 문항과 공개 문항 전체에 돌렸다. 후보는
  HC10201 1 → 1 · HC10202 12 → 1 · HC10203 21 → 1. 남은 셋은 같은 문항이 아니다 — both-parts-natural-roots(n−9와 n+37 ·
  n+41, 상수 하나만 다르고 평행이동이 아님) · integers-making-quotient-whole 공개(34와 629, 배수가 아님) ·
  square-equals-conjugate-square(답 −5와 −1).
- 마땅한 수가 없는 유형은 채우지 않고 줄였다(아래 «줄인 것»).
- 서술형: 부분 점수 가운데 만점과 같은 일을 적은 것을 덜 한 상태로 고치는 손질(`lessDone`)을 세 차시 서술형에 걸었다. 기계
  점검(부분 점수 · «보이고» 기준 · 대안이 이어지는가)에 남은 표시는 «하나만 …»으로 이미 덜 한 상태인 둘뿐이다. «보이고»
  발문은 모두 그 사실을 적은 기준이 있다. 배점 합은 그대로다.

### 6.2 HC10201 — 늘린 문항 163 (167)

1. two-numbers-same-real-part(검토 11 ~ 16) · perfect-square-two-cases(82 ~ 87)를 여섯에서 넷으로. 🔴 **다섯이 아니다** —
   갈래가 둘이고 공개 판처럼 갈래마다 절반이라 다섯은 고를 수 없다. two-numbers-same-real-part는 정답이 ①, ④, ⑤에만 와서
   넷 가운데 한 자리에 둘이 온다(차시 시험에 이 유형만 «둘까지»로 적었다).
2. judge-statements-by-k(40 ~ 42)의 ㄷ 오답 까닭, both-parts-natural-roots(104 ~ 106 · 155)의 만점 문장, 156 기준 2의 흔한
   오류(«짝만 찾고 …»)를 고쳤다.
3. difference-of-squares-pure-count(159 ~ 162): y의 범위가 한정되는 까닭을 넣고 «순서쌍»으로.
- 새로 잡힌 짝: sum-of-absolute-values 하나(실수배) · equal-with-letters-on-both-sides(한 식의 실수배)는 열쇠만 넓혔고
  고른 조건은 그대로다.

### 6.3 HC10202 — 늘린 문항 198 (202)

4. 같은 문항을 다시 골랐다: reciprocal-from-quadratic-relation(159 ~ 163 — z의 두 부분을 ±1 ~ 5로 넓혀 다섯을 지킴) ·
   repeated-rule-returns(189 ~ 194 · 197 — 남는 횟수가 2이면 처음 수에 i를 곱해도 같다) · check-quotient-by-product(64 · 66) ·
   make-denominator-real(30 · 33 — 분모를 i배). 91, 92, 94, 95, 97은 그대로 뒀다.
   공통 열쇠로 새로 잡힌 짝도 바꿨다 — sum-times-difference · parts-relation-of-product · quotient-standard-form ·
   sum-of-two-quotients 둘 · solve-for-complex-unknown 셋 · undo-wrong-operation 셋.
5. 부분 점수(34 ~ 38 · 132 ~ 134 · 154 · 155 · 157 ~ 163 · 189 ~ 197), 124 ~ 128 기준 1, 39 대안(«우변을 좌변으로 옮겨
   인수분해»), 132 ~ 134 기준 2의 흔한 오류(«허수부분의 식에서 우변의 부호를 바꾸어 썼다»)를 고쳤다. 41(허수 갈래)에는
   인수분해 대안 문장이 없어 39 · 40에만 해당한다.
- 줄인 것: do-not-divide-by-unknown 5 → 3 · real-numerators-over-complex 3 → 1(두 계수 · 두 분모의 ±i배를 막으면 공개 다섯과
  합쳐 갈래마다 절반까지 그만 남는다).

### 6.4 HC10203 — 늘린 문항 128 (143)

6. 증명을 보는 기준: real-sum-of-conjugate-quotients(66 ~ 70) · fraction-real-when-products-equal(113 ~ 117) ·
   conjugate-satisfies-same-cubic(141 ~ 143)의 첫 기준 만점에 «왜 실수인가 / 왜 둘째 등식이 서는가»를 넣고, 부분 점수는 그것을
   못 한 상태로, 다른 풀이는 이어지는 기준에서도 점수를 받게 했다.
7. 오답 설명은 적힌 대로 계산하면 그 값이 나오게 고쳤다 — sum-and-product-of-conjugates(«$v$를 곱하지 않고 두 수의 합을 그대로
   더했다») · mixed-conjugate-sum(«허수부분 대신 실수부분의 부호를 바꾸었다» −2Re(z w̄)) · pure-mixed-product-splits-sum
   («계수의 차 … 를 제곱하여 두 곱의 합에 곱했다»). 값은 차시 시험이 다시 계산한다.
   흔한 오류대로 해도 정답이 나오던 것: conjugate-of-sum-and-product(합이 실수이면 «허수부분끼리 빼었다») ·
   linear-equation-with-conjugate · shifted-product-from-conjugates(c가 음수이면 «뺀 수의 제곱») ·
   system-after-taking-conjugate(98 — w가 실수인 조건을 거름).
   101 · 102: 보기에 남는 넷 가운데 (s/2)²보다 큰 오답이 둘 이상인 조건만 둔다(곱의 범위로 고를 수 없게). 그러자 정답이 ③,
   ⑤에만 와 셋은 한 번호가 겹치고, 둘이면 공개 다섯과 합쳐 갈래마다 절반이 차서 셋 → 하나.
8. «0이 아닌»(61 ~ 64 real-or-pure-by-conjugate): 답을 가르는 갈래(0이 되는 값을 뺌)는 공개 다섯 가운데 넷이 이미 써서
   갈래마다 절반을 넘는다. 발문은 공개 판의 것이라 뺄 수도 없어 🔴 **이 유형의 늘림을 걷었다**(다섯 → 0).
   «허수 z»(100 ~ 102 pure-quotient-gives-product): 공개 발문의 낱말이라 고치지 않았다. zz̄는 공식이 정하므로 이 조건이 답을
   가르지 않는다 — 7의 보기 고침으로 «풀지 않고 고르기»만 막았다.
9. 같은 문항: real-coefficient-conjugate-value(26 · 28) · number-from-sum-and-difference · conjugate-of-quotient ·
   real-sum-real-product-shown · shifted-product-from-conjugates · number-from-real-sum-and-product(80 · 81 · 82) ·
   number-from-square-sum-and-product · product-plus-multiple-equation(87) · real-sum-and-product-force-conjugate ·
   system-after-taking-conjugate · square-equals-conjugate-square를 다시 골랐다.
   110 · 111 · 118: 공통 열쇠에 걸려 바꿨다 — multiplier-between-number-and-conjugate는 발문의 u²로 견주어 5 → 3,
   smallest-product-with-real-parameter는 w의 평행이동 · 실수배 · i 회전 · 켤레를 묶어 5 → 1.
   conjugate-satisfies-same-cubic(141 · 142)은 실수배 · 맞바꿈까지 막아 3 → 1.
10. real-sum-real-product-shown(38 ~ 42): 판단(«합과 곱은 실수, 차는 순허수»)은 넷째 기준 만점에 넣었다. 답 칸은 공개 판의
    검산이 정해서 바꿀 수 없다. ~2 유형의 난도 표시는 그대로다.

### 6.5 맞대기

고치기 전 덤프와 후 덤프를 발문으로 맞대었다. 바뀐 유형은 위에 적은 것뿐이고, 나머지는 문항 · 해설 · 채점 기준이 글자
그대로다(HC10201 그대로 110 · HC10202 141 · HC10203 74). 차시 안의 객관식 정답 번호를 함께 세므로(`places`) 앞 유형이
줄면 뒤 유형의 고름이 바뀔 수 있다. HC10203 의 square-equals-conjugate-square 는 중간 판에서 둘이 바뀌었다가
pure-quotient-gives-product 를 하나로 줄이자 고치기 전의 네 문항으로 돌아왔다(새 열쇠에 걸리지 않는다). 그 밖에 이렇게
바뀐 유형은 없다.

## 7. 마지막 재검토의 반영 (2026-12-24 저녁, `5dc3fce83` 다음)

### 7.1 HC10201 — 늘린 문항 163 그대로 (글만)

- both-parts-natural-roots(`equations/x01.ts`의 `patch`): 답이 «없다»인 갈래(홀짝이 맞는 짝이 없음)는 기준 2의 부분 점수를
  «약수의 짝을 빠짐없이 썼으나 홀짝이 달라 자연수 $s$, $t$가 없음을 밝히지 않았다»로 쓴다(바르게 푼 답이 부분 점수에 들던 것).
  기준 1의 부분 점수는 «$n$을 없앴으나 두 수의 곱으로 나타내지도, $t=s+k$로 놓지도 않았다»(다른 풀이 t=s+k 와 겹치던 것).
  답이 «없다»인 서술형은 이 갈래 둘뿐이다(세 차시 모두 찾아봄).
- difference-of-squares-pure-count(`x01extra.ts`): 기준 2의 다른 풀이에 «범위 안의 $y$를 모두 조사하여 순서쌍 $(x, y)$를
  빠짐없이 구해도 된다»를 더했다(기준 1이 허용한 풀이가 기준 2에서도 점수를 받게).

### 7.2 HC10202 — 늘린 문항 198 그대로

- repeated-rule-returns(`x02.ts`): 두 부분의 크기가 같은 처음 수(−3+3i, −2+2i, −1−i)를 거르고, 남는 횟수가 홀수일 때의
  열쇠도 `same`(실수배 · 부호 · 켤레 · 맞바꿈 — 곧 두 부분의 크기의 비)으로 묶었다. 처음 판의 열쇠는 맞바꿈을 몰라
  −1+3i · −3−i 가 함께 있었고, 고친 첫 판에서 새로 든 −3−2i · −1+4i 가 남은 −2−3i · −4−i 와 맞바꿈 짝이 되어 이 열쇠로
  넓혔다. ±1~3에서 모자라 한 부분이 ±4, ±5인 처음 수를 후보 뒤에 더했다(앞 후보의 차례는 그대로). 기준 1의 흔한
  오류는 분모가 0이 되던 «z의 부호를 바꾸지 않았다» 대신 «분모를 $(1+z)-(1-z)$로 거꾸로 빼어 두 번 한 결과를
  $\dfrac{1}{z}$로 구했다»(늘린 아홉 모두).
- solve-for-complex-unknown: 열쇠는 z로 모은 꼴 (A−B)z=c 의 두 수를 저마다 `same`으로 묶은 것이고, 우변 계수의 갈래
  (실수/순허수)로 가르지 않는다. 답의 두 부분의 크기가 같은 조건(±2±2i)은 거른다.
- reciprocal-from-quadratic-relation: 분자가 q 와 같은 조건(k=1)을 거른다(«분자의 수를 맞추지 않았다»대로 해도 정답).
- undo-wrong-operation: 곱셈 · 나눗셈의 방향을 열쇠에서 뺐고, 곱하거나 나누는 수와 처음 수의 쌍으로도 견준다(검토 116 ·
  공개 80, 117 · 123).
- 65 · 공개 11 은 총괄의 결정대로 그대로 두었다.

### 7.3 HC10203 — 늘린 문항 128 그대로 (글만)

- real-sum-of-conjugate-quotients(`x03.ts`): 기준 1의 다른 풀이 끝 문장을 «주어진 식이 실수인 까닭을 보이고 $z\overline{z}$를
  바르게 구하면 이 단계의 점수를 준다»로. 기준 1의 부분 점수에 «까닭은 보였으나 두 값을 바르게 구하지 못했다»를 «…거나»로
  이어 더했다. conjugate-satisfies-same-cubic 기준 1도 같다(부분 점수는 채점 줄마다 한 문장이라 둘을 한 문장으로 잇는다).
- 🔴 **real-sum-real-product-shown 의 정답 칸과 기준 5는 고치지 못했다.** 정답 칸은 공개 판(`c03.ts`)의 검산이 돌려주는
  답과 `answerKey`로 견주어지고, 기준 5의 만점 문장은 공유 틀(`reasoning/adapter.ts`)이 모든 서술형에 같은 글로 만든다.
  `More`에는 검산이나 답을 바꾸는 자리가 없다(`patch`는 해설과 채점 줄만). 발문이 실수 · 순허수의 구별을 묻는 것은 맞으니,
  넣으려면 공개 판의 검산 답에 그 글을 더하거나(공개 판의 판 번호가 바뀐다) 공유 틀에 확장 판의 답 손질 자리를 내야 한다 —
  둘 다 이 가지의 금지 범위다. 지금은 그 구별을 기준 2 ~ 4의 만점(«이 값은 실수이다 / 순허수이다»)과 기준 4의 맺음이 본다.

### 7.4 뒤에 이어받는 사람을 위해

- 파일: 공개 유형의 확장은 `src/lib/examStudy/families/high/common1/equations/x0N.ts`의 `more`, 새 구조는 `x0Nextra.ts`,
  공용 도구는 `xkit.ts`. 시험은 `src/__tests__/unit/highExpansionE0N.test.ts`(칸 표 · 같은 문항 짝 · 오답 재계산).
- 겹침 열쇠(`twin`)는 «같은 문항이면 같은 글»이 되게 만든 값이다. 열쇠가 여럿이면 하나만 같아도 같은 문항으로 막는다.
  - `same(zs, …)`: 수마다 따로 실수배를 나누고 ±1, ±i를 곱하고 켤레를 잡고 두 부분을 맞바꾼 것 가운데 가장 작은 꼴.
    «각 수를 저마다 바꾸어도 같은 문항»일 때 쓴다(분수의 분자 · 분모, 계수와 답).
  - `together(zs, …)`: 모든 수에 한꺼번에 같은 실수배 · ±1 · ±i · 켤레를 건 것 가운데 가장 작은 꼴. 수들이 서로 묶여
    있어 함께 바꿔야 같은 문항일 때 쓴다.
  - 평행이동은 유형마다 직접 뺀다(예: z+t 꼴은 t를 지운 값으로 견줌). 방정식은 z로 모은 꼴로 견준다.
- 고르기(`pickMore`, 틀)의 제약: 공개 다섯을 포함한 전체로 갈래마다 절반 이하, 정답 값마다 삼분의 일 이하. 늘린 수를 줄이면
  절반의 상한도 같이 줄어 오히려 못 채울 수 있다(pure-quotient-gives-product 가 둘에서 못 채우고 하나에서 채움).

## 8. HC10109 마지막 고침 (2026-12-24 밤 — 다른 가지에서 이어받음)

HC10109 는 가지 `chrismathone/bank-high-common1-expand-c-20261223` 에서 만들었다. 그 가지의 `b9b115b4d`(둘째 재검토
반영)까지를 이 가지에 합쳤고, 그 뒤의 `5ac3ff21f`(HC10211 시범 멈춤)는 합치지 않았다. 다만 `b9b115b4d` 에는 그 앞
커밋 `595660cf8` 의 HC10211 시범(`common1/quadratics/x11mix.ts`)이 이미 등록돼 있어, 총괄 결정대로 `high/index.ts` 의
`HIGH_EXPANSIONS` 에서 빼고(파일은 남김) 그 시험을 `describe.skip` 으로, 타입 오류 TS2367 을 `5ac3ff21f` 와 같게 고쳤다.
HC10109 의 기록 · 칸 표는 그 가지의 보고서 `high-common1-expand-c-20261223.md` 에 있다. 늘린 문항은 **209 그대로**다.

| 유형 (파일) | 고친 것 | 바뀐 문항 |
|---|---|---|
| three-remainders-of-equal-size (`x09extra.ts`) | 열쇠에 «세 나누는 식의 간격(의 비)이 같거나 뒤집힌 것»을 더함 — 묻는 값만 다르고 x를 -x로 바꾼 짝(x+3, x, x-5 와 x+5, x, x-3)이 같은 문항. 그리고 세 식의 간격이 같고 그 간격이 1 · 2 이면 뺌 — 한 경우의 식이 공개 «세 나머지의 최솟값»의 답이 된다(이차항의 계수 c 와 간격 g 의 c·g² 이 공개 다섯의 2 · 4 · 8 과 같음, 예: 2x²-4x+1) | 셋 |
| coefficient-then-another-remainder (`x09.ts`) | 열쇠에 «주어진 식 x³+ax²+bx+c 가 같음(x를 -x로 바꾸면 c 의 부호만 바뀜)»을 더함. 그리고 a 를 구한 식을 x-s 로 나누는 둘째 단계가 why-the-remainder-is-a-value 가 고를 수 있는 문항이면 뺌(`whyCan` — 그 유형의 범위와 거름을 한 함수로 둠). twin 열쇠는 한 유형 안에서만 견주므로 다른 유형과 같은 계산은 범위로 막는다 | 셋 |
| undo-a-multiplier-then-another-remainder (`x09extra.ts`) | 열쇠에 «주어진 식 x³+ax+c 의 c 의 절댓값이 같음»을 더함 | 셋 |
| all-divisors-with-a-remainder (`x09.ts`) | 기준 3 의 흔한 오류(공개 «나머지를 빼지 않고 인수분해하려고 하였다» — 답 앞에서 멈춘다)를 «두 몫을 서로 바꾸어 k=u 일 때 x-u, k=v 일 때 x-v 로 답하였다»로 | 글만 다섯 |
| remainders-of-equal-size (`x09extra.ts`) | 고치지 않음 — 위 객관식의 정답 번호가 바뀌어, 차시 안에서 함께 맞추는 정답 번호 고르기(`places`)에 밀려 셋이 바뀜 | 셋(요청 밖) |

- 시험(`highExpansionX09.test.ts`): 위 짝들이 열쇠 하나를 함께 가짐 · 계수를 구해 넣은 식과 묻는 나누는 식이 why-the-remainder
  문항(공개 · 늘림)과 같지 않음 · 세 나머지 문항의 어느 경우의 식도 공개 «세 나머지의 최솟값»의 답이 아님.
- 남은 것: coefficient-then 의 다섯 가운데 넷이 a=-4 다(처음 대입하는 값 · 계수 · 묻는 값은 다르다). 새 undo-then 한 문항의
  주어진 식 x³+ax+4 는 공개 undo-a-multiplier(37)와 같다(곱한 식 · 나누는 식 · 묻는 것이 다르다) — 열쇠는 유형 안에서만
  견주므로 막지 않았다.
- 뒤 고침(총괄 2026-12-24): three-remainders-of-equal-size 의 «x+3, x, x-1 · x+2»는 세 경우의 값이 -8, -3, 0 이라 한
  경우를 빠뜨려도 정답 -11 이 나왔다. 검산에 «한 경우의 값이라도 0 이면 거른다»를 넣고, 그 문항을 «x+1, x, x-5 · x-1»
  (값 -26, -11, -14, 합 -51, 정답 ①)로 바꾸었다. 이 거름으로 맨 첫 후보가 빠지자 두 갈래를 고르는 차례와 정답 번호
  고르기가 바뀌어 다른 문항까지 밀려났고, 고르지 않는 후보의 정답 자리를 박는 길은 그 후보가 보기 간격 때문에 ③ 밖에
  설 수 없어 막혔다. 그래서 이 유형은 앞 판의 세 조건과 새 조건 하나만 후보로 둔다(`CHOSEN` — 범위와 거름은 그대로
  지난다). 나머지 208문항은 `draft-rows.ts --x1` 로 맞대어 발문 · 보기 · 답 · 해설이 같다. 다른 것은 판 번호뿐이다:
  객관식 묶음의 `manifestVersion`, 그리고 이 유형 세 문항의 `familyVersion` · `logicalKey` · `approvalKey`(유형의
  해시가 바뀌면 함께 바뀐다).
