# 고등 공통수학1 확장 판 x1 — HC10219 · HC10220 · HC10221 (작업자 o, 2026-12-24)

가지 `BIGSHOL/bank-high-common1-expand-o2-20261224`. 운영 DB 쓰기 · main 푸시 · 채택 명부와 `highItemEntries.json` 커밋 ·
유료 API · Codex · 하위 에이전트는 쓰지 않았다. 공개한 문항(`s19*` · `s20*` · `s21*`)과 공용 틀(`more.ts` · `spec.ts` ·
`family.ts`)은 고치지 않았다 — 공유 등록(`high/index.ts`)에는 내 줄만 더했다.

## 1. 차시별 결과

| 차시 | 커밋 | 공개 | 늘린 공개 유형 | 새 구조 | 합 |
|---|---|---|---|---|---|
| HC10219 연립이차방정식(1) | `66df9e4f1` | 150 | 29유형 141 | 7유형 × 4 = 28 | 319 |
| HC10220 연립이차방정식(2) | `d64970107` | 150 | 29유형 139 | 3유형 × 4 = 12 | 301 |
| HC10221 인수분해가 되지 않는 연립이차방정식 | `acf8c4d8f` | 150 | 28유형 136 | 3유형 × 4 = 12 | 298 |

칸(5 난이도 × 3 형식)의 수는 «같은 수» 열쇠(아래 §2)로 거른 뒤의 수다 — 공개 문항 포함.

| 칸 | HC10219 | HC10220 | HC10221 |
|---|---|---|---|
| 기본 객 · 단 · 서 | 20 · 24 · 24 | 24 · 20 · 20 | 20 · 20 · 20 |
| 응용 객 · 단 · 서 | 20 · 22 · 24 | 20 · 18 · 24 | 24 · 20 · 19 |
| 심화하 객 · 단 · 서 | 24 · 20 · 20 | 20 · 20 · 20 | 20 · 24 · 18 |
| 심화중 객 · 단 · 서 | 20 · 24 · 24 | 20 · 20 · 20 | 20 · 20 · 20 |
| 심화상 객 · 단 · 서 | 15 · 20 · 18 | 15 · 20 · 20 | 15 · 20 · 18 |
| 합 | 319 | 301 | 298 |

목표(칸마다 37 ~ 38)는 상한이라 어느 칸도 닿지 않았다. 공개 유형은 «상수만 달라 판단이 같은 묶음 다섯»이 상한이므로
칸을 더 채우는 길은 새 구조뿐이다(§3 에 후보와 버린 까닭).

### 1.1 HC10219 (대입법)
- 늘린 유형: 공개 30 가운데 29. 다섯이 아닌 것 — rectangle-from-diagonal 3 · speeds-from-meeting-and-time-gap 3
  (직사각형의 모양 · 속력의 비 열쇠로 거르면 남는 조건이 셋).
- 늘리지 않음: judge-statements(조건이 <보기> 표의 차례뿐 — 표를 늘리는 것은 새 저작).
- 새 구조 7(각 4): values-from-ratio-and-quadratic(기본 단) · pairs-by-fraction-substitution(기본 서) ·
  two-digit-number-from-digit-sum-and-product(응용 단) · field-with-surrounding-path(응용 서) ·
  squared-gaps-of-two-pairs(심화하 객) · constant-from-ratio-of-x-values(심화중 단) · slope-from-product-of-pair(심화중 서).
- 새 구조가 없는 칸: 기본 객 · 응용 객 · 심화하 단 · 심화하 서 · 심화중 객 · 심화상 셋.

### 1.2 HC10220 (인수분해되는 식이 있는 연립이차방정식 · 공통근)
- 늘린 유형: 공개 30 가운데 29. 다섯이 아닌 것 — rectangle-perimeter-from-square-areas 3(정사각형 넓이의 배수 a 가
  7 ~ 9 에서만 정수 길이가 나온다) · extreme-product-when-both-equations-factor 1(늘린 조건의 정답이 거의 모두 ③ —
  «빠뜨린 경우»의 값이 정답 양쪽에 둘씩 생긴다. 공개 다섯이 갈래 3:2 라 둘째는 갈래 상한에도 걸린다).
- 고를 때 거는 검사: 객관식 9유형에 부호 짝 보기 검사, three-solutions-with-a-shared-pair 에 변조 검사(둘째 식의 xy 의
  계수를 바꾸어도 같은 해가 나오는 조건 — 확장 시험의 변조 시험이 잡았다).
- 늘리지 않음: judge-statements-on-counts-of-factored-system(위와 같은 까닭).
- 새 구조 3(각 4): positive-pairs-from-block-of-difference(기본 객 — x-y 를 한 덩어리로 인수분해) ·
  pairs-from-shifted-homogeneous-factor(응용 서 — x 에 대하여 정리하면 y-c 가 덩어리) ·
  constant-for-single-pair-from-perfect-square-with-linear-terms(심화하 객 — 일차항이 든 완전제곱식과 판별식).
- 조건 범위를 넓힌 유형: sum-of-x-plus-y-at-smallest-constant(c, d ±5 · q ±60 — 답이 정수인 (c, d) 가 공개 다섯 밖에
  다섯뿐이었다) · common-roots-when-leading-coefficient-is-constant(c ±9 · b ±14) · gap-of-square(m ≤ 7 · E ≤ 400,
  k 는 2 부터 — k=1 이면 «한 변의 길이의 1배») · constant-from-maximum-of-sum(열쇠의 k 를 분수로 적던 글이 읽히지
  않아 다섯이 모두 빠졌다).
- 새 구조가 없는 칸: 기본 단 · 기본 서 · 응용 객 · 응용 단 · 심화하 단 · 심화하 서 · 심화중 셋 · 심화상 셋.

### 1.3 HC10221 (인수분해가 되지 않는 연립이차방정식)
- 늘린 유형: 공개 30 가운데 28. 다섯이 아닌 것 — three-real-pairs-with-equal-coordinates 3(연립방정식 열쇠로 거르면
  남는 조건이 다섯, 갈래 상한) · volume-of-box-from-height-diagonal-and-surface-area 3(밑면이 정사각형인 조건이 셋).
- 늘리지 않음: extreme-difference-of-coordinates-over-real-pairs(해가 x, y 를 맞바꾸어도 해라 x−y 의 최댓값과 최솟값은
  부호만 다르다 — 보기에 «정답과 그 부호를 바꾼 값»이 늘 들어가 부호 짝 규칙에 걸리고, 그 보기를 빼면 가장 흔한 실수
  «최댓값 · 최솟값을 바꾸어 읽음»을 지운다) · two-digit-number-from-digit-squares-and-product(공개 다섯이 갈래 3:2 인데
  «차가 1» 인 새 조건이 지면 검사에서 모두 빠져 늘린 문항이 한 갈래뿐 — 갈래 상한).
- 정답 자리를 고르게 한 유형: count-of-integer-constants-for-real-pairs — 오답이 정답 근처의 개수뿐이라 차례대로 고르면
  정답이 ③ · ④ 에만 놓였다. 후보를 정답 자리별로 나누어 번갈아 고른다(`byAt`). square-sum-of-real-pairs(새 구조)는
  정답보다 큰 오답 «(x+y)²» · «(x−y)²» · «두 쌍을 더함» 을 더해 ⑤ 에 몰리던 것을 풀었다.
- 공통인 해 유형에서 x=y 인 해(r=1)는 뺐다 — 공개 make 의 오답 «bx−ay 를 bx+ay 로 옮겨 적음»이 그때는 두 식이 모순이
  되어 그 값에 이르지 않는다(공개 다섯에는 x=y 인 해가 없다).
- 새 구조 3(각 4): square-sum-of-real-pairs-after-cancelling-constants(응용 객 — 상수항을 없애 x:y 의 두 경우,
  y² 이 음수인 경우를 버린다) · all-pairs-from-two-symmetric-forms-differing-in-xy(응용 서 — 빼서 xy, 대입하여 x²+y²,
  (x±y)² 로 네 쌍) · positive-x-pair-from-difference-of-squares-and-product(심화하 단 — (x²+y²)²=(x²−y²)²+4x²y²,
  음수인 값을 버리고 xy 의 부호로 짝을 정한다).
- 조건을 고르는 법을 바꾼 유형: sum-of-constants-from-common-positive-pair-of-two-systems — 무작위 표본에서는 «두 식에
  모두 수를 곱해야 상수항이 없어지는» 조건이 둘뿐이라, 상수항을 없앤 식 (x−ry)(x−sy) 와 공통인 해를 먼저 정하고 둘째
  식을 (α×첫째 식 + λ×그 식) ÷ β 로 짓는다(α, β 서로소). 일차식의 a, b 는 0 을 뺐다(한 항이 사라지면 부호를 바꾸어도
  답이 같다). 버리는 경우 x = sy 에서도 정수인 해가 나오는 것만 둔다(그 해를 대입한 오답이 생겨야 오답이 넷). «xy항
  없음» 갈래는 오답 넷이 갈리는 조건이 0.2% 뿐이라 미리 고르지 않고 전부 풀이 함수에 넣는다. 표본이 큰 유형(moving-line · product-of-y · four-pairs · cancel-constants · cancel-squares)은 미리 고른
  수천 개에서만 풀이 함수를 돌린다(`wide`).
- 고를 때 거는 검사: 객관식에 부호 짝 보기 검사, 변조 검사는 exactly-two · range-four · largest-plus-smallest ·
  moving-line · constants-and-other-pair · common-positive · square-sum-of-real-pairs(새 구조 — 한 식에 xy 항이 없으면
  다른 식의 xy 의 부호를 바꾸어도 x²+y² 이 그대로다).
- 새 구조가 없는 칸: 기본 셋 · 응용 단 · 심화하 객 · 심화하 서 · 심화중 셋 · 심화상 셋.

## 2. 거르는 법(`xkit.ts` — 이 세 차시에만 쓴다)
- `systemKey`: 두 식으로 만든 연립방정식의 열쇠. 평행이동(해의 무게중심) · 식의 상수배 · x→−x · y→−y · x↔y 의
  8 가지 대칭에 그대로다. 해가 하나인 식은 평행이동하지 않는다. `familyKey` 는 상수 k 가 남은 식(k 의 부호 뒤집기 포함).
- `slotKey`: 발문의 두 식으로 위 열쇠를 만든다. 공개 문항의 열쇠도 같은 함수로 만들어 차시 전체에서 겹치지 않게 한다.
- 문장제는 길이를 배수로 늘린 것 · 맞바꾼 것을 한 문항으로 보는 열쇠를 따로 둔다(직사각형의 비 · 속력의 비 · 숫자).
- 고를 때 거는 검사(`More.audit`): `steady` — 발문의 수나 부호를 하나 바꾸어도 검산이 같은 답과 중간값을 내면 버린다
  (확장 시험의 변조 시험이 늦게 잡던 «k 의 두 값이 부호만 다름»을 미리). `lonePair` — 객관식 보기에서 부호만 다른 짝이
  «정답과 그 부호를 바꾼 값» 하나뿐이면 버린다(확장 시험 «HC10104 재검토 5» 와 같은 규칙).

## 3. 새 구조 후보와 버린 까닭

### 3.1 HC10219 (후보 24 · 채택 7)
| 후보 | 처분 | 까닭 |
|---|---|---|
| 비로 주어진 관계 + 이차방정식 | 채택 | values-from-ratio-and-quadratic |
| 계수가 1이 아닌 일차식 대입(분수 해) | 채택 | pairs-by-fraction-substitution |
| 자리의 숫자의 합과 곱 | 채택 | two-digit-number-from-digit-sum-and-product |
| 둘레에 길을 낸 꽃밭 | 채택 | field-with-surrounding-path |
| 두 해의 x의 차 · y의 차의 제곱의 합 | 채택 | squared-gaps-of-two-pairs |
| 두 해의 x의 값의 비로 정하는 상수 | 채택 | constant-from-ratio-of-x-values |
| 해의 x와 y의 곱으로 정하는 기울기 | 채택 | slope-from-product-of-pair |
| 보기에서 해 고르기 | 버림 | 대입만으로 지울 수 있는 보기 |
| 허근이 나오는 해의 표기 | 버림 | 복소수 해를 쓰는 글은 이 차시의 몫이 아니다 |
| 일의 능률(분수식) | 버림 | 분수방정식은 교육과정 밖 |
| x−y 와 xy 의 항등식 | 버림 | 대칭 꼴 — HC10221 |
| 둘레와 넓이 · 빗변과 넓이 | 버림 | 대칭 꼴 — HC10221(공개 HC10221 에 있다) |
| 주어진 해로 계수 정하기 | 버림 | 공개 other-pair-from-given-pair 와 판단이 같다 |
| 공통인 해 | 버림 | 두 연립방정식의 공통해는 HC10221 심화상의 판단 |
| k 에 따른 해의 개수 | 버림 | 공개 constant-for-single-pair · slopes-for-exactly-one 과 같다 |
| x 의 합 = y 의 합 조건 | 버림 | 조건을 바꾸어도 답이 그대로(쓰이지 않는 조건) |
| 두 해의 합으로 직선 정하기 | 버림 | «직선»이라는 말이 필요 — 도형의 방정식 |
| 해가 한 쌍인 일차식(순방향) | 버림 | 공개와 조건↔답 맞바꿈 |
| «모든 m» 의 범위 | 버림 | 이차부등식을 풀어야 한다 |
| 두 식에서 이차항 없애기 | 버림 | HC10221 의 도구 |
| y=kx 와 α²+β² | 버림 | 공개 minimum-square-sum 과 묻는 값만 다름 |
| 정수인 해의 개수 | 버림 | 부정방정식(HC10222) |
| 근의 부호 조건 | 버림 | 근의 분리(HC10235) |
| 해의 곱이 음수인 조건 | 버림 | 위와 같다 |

### 3.2 HC10220 (후보 21 · 채택 3)
| 후보 | 처분 | 까닭 |
|---|---|---|
| x−y 를 한 덩어리로 인수분해 | 채택 | positive-pairs-from-block-of-difference |
| x 에 대하여 정리하여 y−c 덩어리 찾기 | 채택 | pairs-from-shifted-homogeneous-factor |
| 일차항이 든 완전제곱식 + 해가 한 쌍 | 채택 | constant-for-single-pair-from-perfect-square-with-linear-terms |
| 상수항을 없애 동차식 만들기 | 버림 | HC10221 의 도구 |
| 공통근이 오직 하나 · 실수 · 최고차 계수 상수 · 두 인수분해식 · 계수의 곱 | 버림 | 공개 다섯 유형이 이미 덮는다 |
| 덩어리 인수분해 + 해가 세 쌍 | 버림 | 공개 exactly-three 와 판단이 같다 |
| x²−(k+1)xy+ky² | 버림 | 인수분해가 바로 보여 판단이 하나뿐 |
| 동차식 문장제 | 버림 | 공개 two-digit · rectangle 유형이 덮는다 |
| 정수인 해의 개수 | 버림 | HC10222 |
| 해가 정확히 네 쌍 | 버림 | 공개 count-by-k 와 같은 판단 |
| 공통이 아닌 근으로 만든 방정식 | 버림 | 공개 only-one-common-root 와 같다 |
| 세 식의 공통근 | 버림 | 연립이차방정식의 판단이 아니다(이차방정식 셋) |
| 덩어리 x+y 의 인수분해 + 대칭 꼴 | 버림 | x+y, xy 로 바꾸는 풀이는 HC10221 |
| 인수분해한 두 경우가 같은 해를 줌 | 버림 | 공개 three-solutions-with-a-shared-pair |
| 완전제곱식 + 해가 없을 조건 | 버림 | «해가 없다»는 판별식의 부등식 — 이차부등식 |
| 동차식 + 비율 묻기 | 버림 | 인수분해만으로 답이 나와 두 번째 판단이 없다 |
| 공통근과 근과 계수의 관계 | 버림 | 공개 coefficient-product 와 같다 |
| 두 직선의 교점 | 버림 | 도형의 방정식 |
| 인수분해 + x, y 가 정수 | 버림 | HC10222 |

### 3.3 HC10221 (후보 21 · 채택 3)
| 후보 | 처분 | 까닭 |
|---|---|---|
| 상수항을 없애 x:y, 한 경우 버리기 → x²+y² | 채택 | square-sum-of-real-pairs-after-cancelling-constants |
| xy 의 계수만 다른 두 대칭식 | 채택 | all-pairs-from-two-symmetric-forms-differing-in-xy |
| x²−y² 와 xy → (x²+y²)² | 채택 | positive-x-pair-from-difference-of-squares-and-product |
| x−y 와 xy 로 바꾸기 | 버림 | 공개 x+y, xy 유형의 y→−y 쌍둥이 |
| x³+y³ · x²y+xy² 가 든 식 | 버림 | 삼차식 — 이 차시의 판단(이차식 둘)을 넘는다 |
| 두 해 사이의 거리 | 버림 | 도형의 방정식 |
| x²+y² 와 일차식 x+y | 버림 | 대입법 — HC10219 |
| 곱셈 공식 한 번으로 끝나는 문장제 | 버림 | 두 번째 판단이 없다(기본보다 쉽다) |
| 대각선과 둘레 | 버림 | 둘레가 일차식 — HC10219 |
| 이차항 없애기 + 근과 계수의 관계 | 버림 | 공개 product-of-y 가 덮는다 |
| 대칭식의 해의 개수 · 범위 | 버림 | 공개 exactly-two · range-four 가 덮는다 |
| 상수항을 없앤 식이 완전제곱식 | 버림 | 해가 한 경우뿐이라 «버리는 경우»가 없다 — 공개 positive-pair 와 같은 판단 |
| x²+y² 와 xy 가 주어진 문장제(빗변과 넓이) | 버림 | 공개 perimeter-of-right-triangle 과 같다 |
| 두 식의 이차항 비가 같고 상수항만 다름 | 버림 | 빼면 상수만 남아 해가 없다(«해가 없음»을 묻는 것은 판단 하나) |
| 정수인 해 · 자연수 조건 | 버림 | HC10222 |
| x+y=u 로 바꾼 뒤 u 의 범위 | 버림 | 이차부등식 |
| 세 식의 공통인 해 | 버림 | 두 연립방정식의 공통해(공개 common-positive)와 같은 판단 |
| x²+xy 와 xy+y² | 버림 | 더하면 (x+y)², 빼면 (x+y)(x−y) — 인수분해가 바로 되어 HC10220 |
| 원의 방정식과 연립 | 버림 | 도형의 방정식 |
| 대칭식에서 x/y+y/x | 버림 | 분수식 꼴 — 묻는 값만 바꾼 «같은 식, 다른 물음» |
| 연립부등식으로 범위 | 버림 | 지시서 — HC10221 에서 «연립부등식» 금지 |

## 4. 검사
- HC10219: `highExpansion.test.ts` + `highExpansionO19.test.ts` 42 통과(`--maxWorkers=2`). HC10220: 같은 시험 + `O20` 43 통과. 변조 시험 · 부호 짝 보기 ·
  깨진 조사 · 뒤 차시 도구 · 객관식 정답 번호 쏠림 · 칸마다의 수 · 차시 안 «같은 수» 열쇠의 겹침 · 서술형 채점 기준.
- `adoption/run.ts verify`(공개 판): 통과 — manifestSha `3f0406ce…` · batches 87 · replayed 4350.
- 타입 검사: 새 오류 0(남은 21 건은 `src/lib/math-study/service.ts` — 공유 node_modules 의 Prisma 판 차이, 내 파일 아님).
- HC10221: 같은 시험 + `O21` 44 통과.
- 읽은 문항: HC10219 새 구조 28 전부 · 늘린 유형마다 첫 문항(29). HC10220 새 구조 12 전부 · 늘린 유형마다 첫 문항(29).
  HC10221 새 구조 12 전부 · 늘린 유형마다 첫 문항(28) · 고친 유형(count-of-integer · common-positive)은 다시 읽음.
  모두 합해 새 구조 52 · 늘린 유형 86 · 다시 읽은 것 약 10.
- 독립 검산: 모든 문항은 풀이 함수(`make`)와 따로 짠 검산(`check` — 발문의 식만 읽어 다시 푼다)이 같은 답과 중간값을 낸다
  (공통 시험). 새 구조의 서술형은 채점 줄마다 검산의 중간값이 맞는다.

## 5. 시간
- 2026-12-24. HC10219 커밋 10:58 · HC10220 커밋 11:41 · HC10221 커밋 13:10(계정 전환으로 한 번 끊겼다가 이어서 했다).
  덤프 한 번에 HC10219 · HC10220 은 5 ~ 8 분, HC10221 은 4 ~ 5 분(표본이 큰 유형을 `wide` 로 줄인 뒤 — 줄이기 전은 moving-line
  한 유형만 172 초). 시험 두 파일 한 번에 7 ~ 10 분(`--maxWorkers=2`).

## 6. 하지 않은 것 · 남은 것
- 칸 목표(37 ~ 38)에는 어느 칸도 닿지 않았다 — 새 구조가 모자란 칸은 §1 에 적었다.
- 지시서는 «합과 곱의 대칭 꼴은 HC10220 의 몫»이라 했으나, 공개 판(s21a 의 x+y, xy 로 바꾸는 유형)과 systems 보고서
  §1.2 는 HC10221 에 둔다. 공개 판을 따랐다 — 경계를 옮기려면 공개 문항을 옮겨야 한다.
- 새 구조가 없는 칸이 차시마다 8 ~ 12 칸이다. 특히 심화상은 세 차시 모두 새 구조가 없다 — 후보(§3)는 모두 앞 · 뒤 차시의
  도구이거나 공개 유형과 판단이 같았다. 심화상 새 구조는 «두 연립방정식의 공통인 해» · «상수에 따라 해의 개수가 바뀜» 류를
  다른 짜임으로 다시 세워야 한다(다음 판).
- 공개 문항(HC10221 sum-of-constants-from-common-positive)의 오답 «bx−ay 를 bx+ay 로 옮겨 적음» 은 x = y 인 해에서는 두 식이
  모순이라 그 값에 이르지 않는다. 공개 다섯에는 해당하는 해가 없어 공개 판은 그대로 두었고, 늘린 조건에서만 막았다.
- 채택 명부 · `highItemEntries.json` 은 커밋하지 않았다(지시서). 실물 지면 검수 · 운영 적재는 하지 않았다.
