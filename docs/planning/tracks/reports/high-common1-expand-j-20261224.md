# 공통수학1 확장 판 — HC10215 · HC10218 (갈래 j, 2026-12-24)

가지 `chrismathone/bank-high-common1-expand-j-20261224` · 커밋 `05f05f7e7`(HC10215) · `ae9c50db3`(HC10218) ·
시작 전 main 병합 `03b266166`. main 에는 밀지 않았다. 운영 DB · 채택 명부 · `highItemEntries.json` 은 건드리지 않았다.

## 요약

| 차시 | 공개 | 늘린 것 | 그 가운데 새 구조 | 합 |
|---|---:|---:|---:|---:|
| HC10215 삼차 · 사차방정식(2) | 150 | 132 (검토 뒤 142에서) | 48 (10유형) | 282 |
| HC10218 허근 ω의 성질 | 150 | 156 | 28 (6유형) | 306 |
| HC10225 절댓값을 포함한 일차부등식 | 150 | 160 | 30 (6유형) | 310 |

목표(칸 평균 37~38)는 상한으로 읽었다. 두 차시 모두 평균 20 안팎에서 멈췄다 — 같은 판단을 다섯 넘게 늘리지 않고,
새 구조는 «주어진 것 → 묻는 것»이 공개한 유형과 다른 것만 들였다(아래 «못 한 것»).

## 칸마다의 수(공개 포함 · 겹침 열쇠 · 상한을 거친 뒤)

| 칸 | HC10215 | HC10218 |
|---|---:|---:|
| 기본 객관식 | 15 | 25 |
| 기본 단답형 | 23 | 15 |
| 기본 서술형 | 20 | 15 |
| 응용 객관식 | 26 | 18 |
| 응용 단답형 | 15 | 29 |
| 응용 서술형 | 20 | 20 |
| 심화하 객관식 | 11 | 25 |
| 심화하 단답형 | 25 | 20 |
| 심화하 서술형 | 25 | 20 |
| 심화중 객관식 | 20 | 20 |
| 심화중 단답형 | 21 | 20 |
| 심화중 서술형 | 16 | 20 |
| 심화상 객관식 | 10 | 20 |
| 심화상 단답형 | 20 | 19 |
| 심화상 서술형 | 15 | 20 |

표는 `highExpansionX15.test.ts` · `highExpansionX18.test.ts` 의 `CELLS` 가 지킨다.

## HC10215 — 유형별

새 구조(`common1/x15extra.ts`, 10유형 48문항 — 검토 뒤 all-roots-of-biquadratic 을 뺐다):

| 유형 | 칸 | 수 |
|---|---|---:|
| real-root-square-sum-of-biquadratic | 기본 객관식 | 5 |
| imaginary-product-of-common-part-product | 기본 단답형 | 5 |
| distinct-real-root-count-of-common-part-quartic | 기본 단답형(검토 뒤 응용에서 옮김) | 3 (답이 개수라 같은 답 상한) |
| imaginary-square-sum-of-four-factor-product | 응용 객관식 | 5 |
| coefficient-sum-of-biquadratic-from-imaginary-root | 응용 객관식(검토 뒤 심화하에서 옮김) | 5 |
| real-roots-of-four-factor-product | 응용 서술형 | 5 |
| imaginary-product-from-given-root-of-common-part-quartic | 심화하 단답형 | 5 |
| remaining-real-roots-of-four-factor-product-with-given-root | 심화하 서술형 | 5 |
| smallest-integer-for-no-real-root-of-common-part-quartic | 심화중 객관식 | 5 |
| smallest-integer-for-no-real-root-of-symmetric-quartic | 심화중 단답형 | 5 |

늘린 공개 유형(`common1/x15.ts`, 검토 뒤 20유형 84문항 — distinct-real-sum-of-common-part-equation 을 뺐다. 처음 보고의 «22유형 90문항 · 늘린 것 143»은 늘리지 않기로 한
imaginary-part-of-root-by-square-difference 를 1로 잘못 센 것이다. 칸 표와 시험의 `CELLS` 는 처음부터 292였다): 대부분 5,
다음은 적다 — real-root-sum-of-symmetric-quartic 1 ·
coefficient-total-when-real-root-equals-linear-coefficient 1 · coefficient-when-cube-of-imaginary-root-is-real 1 ·
largest-integer-for-four-distinct-real-roots-of-symmetric-quartic 1 (정답 자리 · 갈래 절반 · 공개 검산 속도).

늘리지 않은 공개 유형과 까닭은 `x15.ts` 머리 주석 «늘리지 않는 유형과 까닭»에 있다(공통부분 곱의 실근의 곱 ·
네 일차식 곱의 허근 곱 · 네 일차식 곱에서 실근의 곱 · 서로 다른 실근 넷/둘의 정수 개수 등 — 공개 검산이 k 를
전수로 돌려 20초 상한을 넘거나, 갈래 · 정답 자리가 공개 판에서 이미 막혀 있다).

### HC10215 독립 검토 뒤 고침(msg_ff43f6a7dc91)

142 → 132(공개 포함 282). 검토 번호는 검토자의 덤프 차례라 유형 이름과 발문으로 찾았다(검토의 91은 지금 덤프의
«(x-4)(x-2)(x+3)(x+5)=k, 한 근 2», 133은 «(x-3)(x-1)(x+2)(x+4)=k» 등).

1. 뺀 것: all-roots-of-biquadratic(새 구조 5) · distinct-real-sum-of-common-part-equation~2(5). 빈자리는 채우지 않았다.
   뺀 공개 유형의 방정식은 차시 «같은 수» 열쇠에 남겼다.
2. 조건: 한 근이 주어진 네 일차식 — 주어진 근이 어느 일차식의 근이면(k=0) 버린다(검토 91이 빠지고 새 조건 셋).
   중근 상수의 합 — 공개한 «서로 다른 네 실근의 정수 개수»의 좌변을 열쇠에 넣어 같은 좌변을 막았다
   ((x-3)(x-1)(x+2)(x+4) → (x-5)(x-1)(x+2)(x+6)). 허근이 주어진 삼차방정식의 나머지 실근 — 실근의 범위를 ±9로 넓히고
   공개 · 늘린 문항끼리 실근의 절댓값이 겹치지 않게 했다(답 −6, 6, −6, 6, −6 → −9, 6, −7, 2, −8).
3. 난도: distinct-real-root-count-of-common-part-quartic 응용 → 기본, coefficient-sum-of-biquadratic-from-imaginary-root
   심화하 → 응용. 옮긴 뒤 원래 칸(응용 단답형 · 심화하 객관식)에 공개 유형이 둘씩 남는다.
4. 그대로 해도 정답이 나오던 잘못: 한 근이 주어진 네 일차식의 기준 2 — «합의 부호»로 얻은 값이 주어진 근 쪽 값과
   같으면 «빼지 않고 더한» 잘못으로 바꾼다(둘 다 정답이 되는 조건은 버린다). 직각삼각형 — 가장 짧은 변이 1이면
   «음수인 근을 버리지 않아 −l로 했다»로 바꿨다.
5. 다른 풀이의 짝(배점 · 기준 수 그대로): 공통부분 곱의 모든 근(바로 인수분해) · 대칭 사차방정식(계수 비교 ·
   x=±1 인수정리) · 네 일차식의 실근(바로 인수분해) · 한 근이 주어진 네 일차식(근을 넣어 k → 전개 → 조립제법) ·
   직각삼각형(합과 차) · 대칭 사차방정식의 최댓값(판별식으로 k<h²+2, k=h²+1 확인) · 제곱의 차의 양수인 근의 합
   ((x²+√Dx+p)(x²−√Dx+p) · α²+β², αβ — 기준 4에 양수인 근을 고르는 까닭을 넣고 부분 점수 조건에 더했다) · 대칭
   사차방정식의 계수(직접 대입 · 두 이차식의 곱). 중근을 두 번 적은 것은 잘못에서 뺐다(«(x−2)²=0에서 x=−2» 꼴로).
6. 대칭 사차방정식에 중근이 있으면 발문을 «중근까지 밝혀»로 둔다.
7. 상수항 문항의 «실근 대신 1을 곱했다» → «나머지 실근을 1로 잘못 보아 c=−q×1로 구했다». 실근을 갖지 않는 최솟값 —
   «축의 위치(또는 판별식)를 따지지 않은» 값을 늘 보기에 둔다(놓을 수 없는 정답 자리의 후보는 버린다). 중근 상수의
   합에서 공통부분이 x²인 문항의 해설 «판별식은 0+4t», «(0−16)(0−9)»를 고쳤다.

고치기 전과 후를 발문으로 맞댄 결과(`d15before`/`d15after`), 위에서 바꾸려던 문항 밖에서 바뀐 것은 둘이다. 한 근이
주어진 네 일차식에서 고침 2 · 4로 조건이 다시 골라지며 «(x+4)(x+5)(x+6)(x+7)=k, 한 근 −3»도 빠졌고(검토가 공개 5와
평행이동으로 같다고 짚은 문항이다), 실근을 갖지 않는 최솟값은 핵심 오답을 늘 두면서 다섯 가운데 넷이 다른 조건으로
바뀌었다(검토 108 · 110 포함). 지금 덤프의 번호는 기본 1~28, 응용 29~59, 심화하 60~90, 심화중 91~117, 심화상
118~132 이다.

## HC10218 — 유형별

새 구조(`common1/x18extra.ts`, 6유형 28문항):

| 유형 | 칸 | 수 | 판단 |
|---|---|---:|---|
| conjugate-and-root-power-sum-plus-constant | 기본 객관식 | 5 | ω̄=ω² 로 바꾼 뒤 나머지로 줄임 |
| count-where-conjugate-power-equals-next-power | 응용 단답형(검토 뒤 기본에서 옮김) | 5 | ω̄ⁿ=ωⁿ⁺¹ → ωⁿ=ω 의 개수 |
| product-of-power-polynomial-values-at-root-and-conjugate | 응용 단답형 | 4 | f(ω)=A+Bω, f(ω̄)=켤레 → A²−AB+B² |
| count-where-power-sum-for-minus-one-is-negative | 심화하 객관식 | 5 | x²−x+1 의 여섯 칸 표에서 음수 칸 세기 |
| weighted-sum-of-power-pairs-for-minus-one | 심화상 객관식 | 5 | 여섯 칸 묶음의 합 0 → 번호 앞부분이 지워짐 · 남는 항 |
| ordered-pairs-with-two-powers-summing-to-minus-one | 심화상 단답형 | 4 | 여섯 값을 a+bω 로 · ω 계수가 지워지는 짝만 |

갈래가 둘인 두 유형은 갈래마다 절반(둘)까지라 넷이다.

늘린 공개 유형(`common1/x18.ts`, 26유형 128문항): sum-of-reciprocals-of-shifted-root-and-conjugate 만 3, 나머지 5. 객관식은 조건에 바라는 정답 자리를 붙여(`seated`)
그 자리에 놓이지 않으면 버리고, 개수 유형 셋은 끝 N 을 하나 늘려도 답이 같은 N 을 고르지 않는다(공개 검산이 끝 수를
중간값으로 보지 않아 변조 시험을 통과시키던 것).

늘리지 않은 공개 유형 넷(`x18.ts` 머리 주석): judge-signed-power-statements-and-identity-for-all-naturals(ㄱㄴㄷ 일곱
수가 묶여 있음) · sum-of-two-powers-for-cube-root-of-minus-one(값 다섯 가지뿐 · 같은 답 상한) ·
sum-of-powers-and-conjugate-powers-for-minus-one(공개 판이 한 갈래를 이미 절반까지 씀) ·
sum-of-even-powers-of-one-minus-root-and-conjugate(갈래 절반 · 지수 9 이상은 답이 수만 단위).

### HC10218 독립 검토 뒤 고침(msg_f2a8912e1835)

158 → **156**. 검토 번호는 검토 쪽 덤프의 차례라 유형 이름 · 발문으로 찾았다(지금 덤프와 차례가 다르다).

1. 겹침 열쇠: sum-of-reciprocals 는 `twin` 을 p 와 1−p 의 짝(`min(p, 1−p)` — (1−p)+ω=−(p+ω̄))으로 바꿔
   −4(공개 5 의 짝) · 8(−7 의 짝)이 빠졌다. 보기를 분모 60 이하 분수로 쓸 수 있는 p 는 −9~10 이고 공개 다섯이 짝 넷을
   쓰므로 남는 짝은 셋 — 이 유형만 3(그래서 응용 객관식 18). quadratic-with-shifted-root 는 두 근 (p, q)·(−p, q−p)
   를 같게 보고 공배수로 나눈 열쇠(`rootsKey`)를 두어 −2ω+2(공개-52 의 두 근의 2배)가 빠졌다. 같은 짝이 있는지
   다른 유형도 보았다 — product-with-conjugate-shifted(p ↔ 1−p 로 같은 곱) · real-pair-from-reciprocals((p, q) ↔
   (p−q, −q), ω 와 ω̄ 이름 바꿈)에도 열쇠를 더했다(지금 고른 조건에는 짝이 없었다).
2. 두 지수가 모두 3의 배수: 7~10 쪽(power-sum-plus-constant-by-cycle~2)은 바꿀 수 없다 — 공개 다섯 가운데 넷이
   «나머지 1과 2» 갈래라 하나를 옮기면 그 갈래가 공개 포함 6/10 으로 절반을 넘는다. 대신 같은 묶음의 새 유형
   conjugate-and-root-power-sum-plus-constant 의 «모두 0» 갈래를 하나로 줄였다(후보를 뒤로 보냄) → 차시에서 다섯.
3. remainder-by-quadratic-for-minus-one-evaluated: P(p)=R(p) 인 넣는 수를 `test` 로 거르고([4,1,2,1] → [13,9,4,−2]),
   `highExpansionX18.test.ts` 가 늘린 문항 전부에서 P(p)≠답을 본다.
4. count-where-conjugate-power-equals-next-power 는 응용으로 옮겼다(기본 단답형에는 공개 두 유형 · 늘린 한 유형이 남는다).
   ~2 유형의 난도 표시는 그대로.
5. 채점 기준의 다른 풀이(공개 `make` 는 그대로, 늘린 문항만 `patch`): product-of-three-term 기준 3 · quadratic-with-shifted
   기준 1~3(y=pω+q 치환 · 한 근을 넣어 계수 맞추기, 기준마다 «이 기준의 점수를 준다») · remainder-of-power-polynomial
   (기준 2 의 만점에 «좌변은 …이다»를 넣고 «줄인 다항식을 직접 나누어도 된다») · real-pair 기준 1(ω³=1 의 길) ·
   count-of-exponents-making-minus-one-quadratic-zero 기준 2~5(여섯 경우 직접 계산 · (ωⁿ+1)(ω²ⁿ−ωⁿ+1)=ω³ⁿ+1 의 길) ·
   remainder-by-cube-minus-one 기준 3 · 4(a(x²+x+1)+(일차식)의 까닭 · 3a+(m+n)=r) · remainder-of-shifted-power 기준 2 · 3
   ((1+ω)²=ω) · weighted-sum-of-powers 기준 2(계수를 따로 모은 풀이) · exponents-for-divisibility 기준 2 의 만점에
   «P(ω̄)=0 도 된다»를 넣고 부분 점수 조건에도 적었다. 배점과 기준 수는 그대로(서술형 풀이는 다섯 줄 아래로 줄 수 없어
   줄을 지우지 않고 가른다).
6. real-coefficients 해설: 줄인 식에 ω² 이 없으면 «ω²=−ω−1을 넣어 정리하면» 줄을 뺐다(늘린 문항 가운데 하나).
   같은 줄을 덤프 전체에서 찾았고 그 밖에는 없었다. sum-of-reciprocals 오답 «분자를 통분할 때 (−5)를» →
   «통분한 분자에서 −5를»(조사는 `fitJosa` — `patch` 로 고쳤다. 고친 뒤 −5 는 정답 자리 ③ 으로 다시 뽑혀 그 오답을
   보기에 쓰지 않게 되었다).

고치기 전과 후의 덤프를 유형 · 조건으로 맞댔다. 위 고침 말고 바뀐 것: 차시 전체의 정답 번호 균형(`places`)이 달라져
같은 조건의 정답 자리만 옮겨진 객관식 6문항(ordered-pairs 1 · sum-of-power-over-one-plus-double-power 3 ·
fourth-power-sum 2)과, 다른 조건으로 바뀐 1문항(sum-of-shifted-root-powers [17,42] → [20,51]). 공개 문항은 그대로다.

### HC10218 재검토 뒤 마지막 고침(msg_3daf71c0593f)

발문 · 정답 · 문항 수(156)는 그대로이고, 바뀐 것은 채점 기준의 글 20문항이다.

- 홀수 n 의 개수(count-of-exponents-making-minus-one-quadratic-zero~2, 다섯): 기준 4 대안 «n은 홀수이고, ω^n=-1이 되는
  수(6으로 나눈 나머지가 3인 수)는 아니라고 정해도 된다», 기준 1 대안 «ω^{3n}=(-1)^n 을 쓰는 풀이는 ω^3=-1만 밝히면
  이 기준의 점수를 준다».
- 거듭제곱 합의 나머지(remainder-of-power-polynomial-by-quadratic-factor~2, 다섯): 줄인 다항식이 일차 이하이면(x+5 ·
  2x-2) «차수가 2보다 작으므로 그대로 나머지로 읽어도 된다». 이차식이면 «직접 나누어도 된다»는 그대로. 일차 이하로
  줄인 식을 «직접 나누라»는 문장은 차시의 다른 문항에 없다(시험).
- 흔한 오류를 끝까지 이어지게: 위 유형과 (x+1)^n 의 나머지(~2, 다섯)의 «나머지를 상수로 놓았다» → «나머지를 상수 n으로
  놓고 좌변의 ω의 항을 버려 나머지를 (상수항)으로 구했다»(정답 mx+n 과 다르다 — 나머지가 상수가 아닌 조건만 쓴다).
  x³−1로 나눈 나머지(~2, 다섯)의 «나머지를 일차식으로 놓았다» → «ω를 넣은 식만으로 b, c를 정해, x=1의 조건을 쓰지 않고
  나머지를 (x²+x+1로 나눈 나머지)로 구했다»(이차항의 계수가 0인 조건은 버린다 — 지금 다섯은 바뀌지 않았다).
  늘린 서술형 전체에서 그 두 문장이 없고, 새 문장이 적은 나머지가 정답과 다름을 시험이 본다.
- 39~43 을 응용으로 옮긴 것과 ~2 유형의 난도 표시는 그대로(결정 5).

## HC10225 — 절댓값을 포함한 일차부등식 (2차 지시)

공개 150 + 늘린 160 = **310**. 시작 전 `c238a81d6`(두 차시의 통과본)과 `origin/chrismathone/bank-high-common1-base-20261224`
를 합쳤다(`776772998` · `348130685`). HC10230 은 저작 중이라 합치지 않았다.

| 칸 | 객관식 | 단답형 | 서술형 |
|---|---:|---:|---:|
| 기본 | 20 | 25 | 20 |
| 응용 | 25 | 20 | 15 |
| 심화하 | 25 | 20 | 15 |
| 심화중 | 20 | 30 | 20 |
| 심화상 | 15 | 20 | 20 |

새 구조(`common1/x25extra.ts`, 6유형 30문항):

| 유형 | 칸 | 수 | 판단 |
|---|---|---:|---|
| nearer-point-extreme-integer | 기본 단답형 | 5 | 절댓값 둘 — \|x−a\| ≷ \|x−b\| 를 가운데 점으로 읽고 끝 정수(최댓값/최솟값) |
| two-abs-sum-under-line-integer-count | 응용 단답형 | 5 | 절댓값 둘의 합 ≷ 일차식 — 세 범위로 나누어 정수의 개수 |
| two-rods-tolerance-natural-sum | 응용 객관식 | 5 | 활용 — 두 오차 조건의 공통부분 · 분수인 끝에서 자연수 |
| letter-coefficient-integer-count-sum | 심화하 객관식 | 5 | 계수가 문자 — a 가 커질수록 줄어드는 범위에서 개수가 N 인 a 를 모두 |
| two-abs-point-letter-integer-count | 심화중 단답형 | 5 | 점이 문자인 거리의 합 — 해가 있을 조건 · 끝이 정수인가로 개수가 갈림 |
| weighted-abs-endpoint-sum | 심화중 단답형 | 5 | 해의 끝점 — 무게가 다른 거리의 합, 세 범위의 해를 합쳐 α+β |

늘린 공개 유형(`common1/x25.ts`, 26유형 130문항): 모두 5. 배수 · 부호(x↦−x) · 정수 평행이동으로 같아지는 조건은
`twin` 열쇠(`lineKey` 등)로 한 문항으로 보고, 공개 다섯의 열쇠와 같은 것도 고르지 않는다.

- 오답 설명 · 채점 기준 오류: 공개 판의 시험과 같은 `wrongFault` · `errorFault` 를 늘린 조건마다 `More.audit` 로 건다
  (`x25extra.ts` `audited`). 공개 `make` 는 그대로인데 늘린 조건에서만 어긋난 둘을 이것으로 걸렀다 — abs-direct-integer-sum
  의 오답 범위에 정수가 하나뿐이라 «합»에 계산이 보이지 않던 것, abs-difference-solution 의 «일정한 범위가 모두 해» 오답.
- 발문의 수가 답에 닿는가(공용 변조 시험): 처음 판에서 9문항이 걸렸다 — 수 하나를 바꿔도 답과 중간값이 같았다.
  - 공개 유형 셋(abs-direct-integer-sum: |2x−8|<9 와 |2x−9|<9 의 정수의 합이 둘 다 36 · abs-against-linear-least-integer ·
    weighted-abs-unique-solution: 최솟점이 0 이라 다른 점의 부호를 바꿔도 같음)은 같은 변조를 `audit` 에서 미리 건다
    (`unmoved` — 공개 판이 «답에 닿지 않는 자리»로 밝힌 `idle` 칸은 뺀다).
  - 새 구조 둘은 조건을 좁혔다: nearer-point 는 가운데가 정수인 두 점만(가운데가 −13/2 이면 한 점을 1 옮겨도 끝 정수가
    −7 로 같다), point-letter 는 <이면 N=c−1, ≤이면 N=c 만(그 밖의 짝은 c 를 1 늘려도 같은 a 들이 남는다).
    두 유형 모두 갈래를 «등호 × 최댓값/최솟값», «등호 × a 의 홀짝»으로 다시 나눴다.
- 새 구조 객관식 두 유형의 오답은 시험이 정수를 하나하나 세어(다른 길로) 다시 계산해 보기와 견준다. 정답도 같은 길로 본다.
- 이차부등식의 결과(HC10226)와 HC10228~32 의 도구는 풀이 · 오답 · 채점 기준에 쓰지 않았다(가까운 점은 제곱하지 않고
  가운데 점으로 읽는다).
- 늘리지 않은 공개 유형 넷: weighted-abs-length-k(공개 검산이 k 를 240번 풀어 문항마다 약 3초 — 공용 변조 시험이
  차시 상한 20초를 넘긴다. 심화상 객관식이 그래서 15) · `x25.ts` 머리 주석의 셋 — distance-sum-always-letter(남는 것이 (등호, k) 뿐) ·
  distance-ratio-integers · temperature-tolerance(공개 발문 틀의 `\mathrm{P}(x)` · `{}^{\circ}` 가 확장 판 기계 표기
  검사에 걸리고, 발문 틀은 고치지 않는다).
- 서술형(늘린 8유형)의 채점 기준은 공개 `make` 의 것이다. 유형마다 한 문항씩 읽어 대안이 다음 기준에서도 점수를
  받는지 보았고, 대안이 그 기준 안에서 끝나(수직선 거리로 읽기 · 하나씩 넣어 보기 등) 다음 기준의 중간값이 그대로
  나오므로 고칠 것을 찾지 못했다.

## 검사

| 검사 | 결과 |
|---|---|
| `highExpansion.test.ts`(공통: 발문 재검산 · 변조 · 겹침 · 갈래 절반 · 같은 답 삼분의 일 · 정답 자리 셋 · 부호 짝) + `highExpansionX15.test.ts` | 37/37 (HC10215 커밋 전) · 검토 뒤 고침 47/47(HC10225 변조 시험 하나는 다른 작업의 시험과 겹쳐 20초를 넘겨 따로 다시 돌려 통과) |
| `highExpansion.test.ts` + `highExpansionX18.test.ts` | 37/37 (HC10218 커밋 전) · 검토 뒤 고침 42/42 |
| `highExpansion.test.ts` + `highExpansionX25.test.ts` | 43/43 (HC10225 커밋 전) |
| 오답 재계산(설명대로 다시 계산한 값 = 보기) | HC10215 새 객관식 4유형 · HC10218 새 객관식 3유형 전 문항 |
| `npm run type-check` | 내 파일 오류 0 (남은 21개는 `src/lib/math-study/service.ts` — main 에서 온 것, 공유 node_modules 의 Prisma 클라이언트가 낡음) |
| eslint(내 파일) | 0 |
| 채택 명부 `run.ts verify` | manifestSha `3f0406ce26cb9e651e1cc8572a75b2cf1e4fcdc20fa3ab7b4baa5aae0c26eab4` · 87묶음 · 4,350 재생 |
| 채택 명부 `build.ts` | rows 4,350 · same:true (공개 문항의 글 · 지문 · 판 그대로) |

읽은 문항: HC10215 새 구조 49 · 늘린 유형 갈래마다 1~2(약 32) / HC10218 새 구조 12(유형마다 2) · 늘린 유형 26(유형마다 1).
읽고 고친 것: `1\omega` 꼴 계수 · 양수에 괄호(`13\times (1)`) · 객관식 정답이 끝 수와 같아 갈래가 비던 것 · 정답 자리 쏠림.

## 공용 틀

- 공용 틀(`more.ts` · `spec.ts` · `family.ts`)은 고치지 않았다.
- 새 파일: `common1/xcubic.ts`(두 차시가 함께 쓰는 열쇠 · `seated`), `x15.ts` · `x15extra.ts` · `x18.ts` · `x18extra.ts`,
  시험 둘, 점검 도구 `scripts/qa/high-items/expansion-lesson.ts`(차시 하나의 확장 판을 뽑아 칸 · 모자란 유형 · `--why` 로
  후보가 버려진 까닭을 센다).
- `high/index.ts` 에는 `x15` · `x18` 두 줄만 더했다.

## 걸린 시간

HC10215 은 갈래 시작부터 `05f05f7e7`(12-24 05:51)까지, HC10218 은 그 뒤 `ae9c50db3`(06:27)까지 약 36분.
시험 한 판이 다른 작업의 vitest 와 겹쳐 4~5분씩 걸렸다(가져오기 시간이 대부분).

## 못 한 것 · 남은 것

- 칸 평균 37~38 에는 못 미친다(두 차시 모두 약 20). 같은 판단 다섯 상한을 지키며 새 구조로만 채워야 하는데,
  찾아 본 후보 가운데 공개 유형과 «같은 식 · 다른 물음»이거나 답이 몇 가지 값(0, ±1, 2)뿐인 것을 버렸다:
  - HC10218 기본 서술형(15): (p+ω)²+(p+ω̄)² — 공개 product-with-conjugate-shifted 와 같은 식 · aω+bω̄=p+qω — 공개
    real-pair-from-reciprocals 의 부분 · 1+ω+…+ω^N — 답이 0, 1, −ω² 뿐.
  - HC10218 심화중 셋 · 응용 객관식 · 서술형: 공개 확장만(20). ω^m+ω^n=−1 의 x³=1 판은 심화상에 들인 x²−x+1 판과
    같은 판단(값을 a+bω 로 놓고 짝 가르기)이라 들이지 않았다. ωⁿ+ω̄ⁿ=1 인 n 의 개수는 공개 심화중 서술형과 답이 같은
    조건(n≡1, 5 mod 6)이라 버렸다.
  - HC10215 심화상 객관식(10) · 서술형(15): 공통부분 · 상반방정식의 판별을 묻는 새 구조는 검산이 k 를 전수로 돌아
    20초 상한을 넘었다 — 이분 탐색으로 바꾼 두 유형(심화중)만 들였다.
- 조립제법(HC10106) · 삼차방정식의 근과 계수의 관계(HC10216/17)는 쓰지 않았다.
- 실물 인쇄 · 운영 적재는 범위 밖.
