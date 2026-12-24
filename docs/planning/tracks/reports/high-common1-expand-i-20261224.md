# 고등 공통수학1 확장 판 x1 — HC10212 · HC10213 · HC10214 (2026-12-24)

작업 ID `task_f455e7ec2991` · 가지 `chrismathone/bank-high-common1-expand-i-20261224` · 가지에만 push(main 아님).
운영 DB 쓰기 · 채택 명부 · `highItemEntries.json` 커밋 · 유료 API · Codex · 하위 에이전트 저작 없음.

## 1. 커밋과 시간

| 차시 | 첫 판 | 검토 반영 | 합(공개 + 늘림) |
|---|---|---|---|
| HC10212 이차함수의 최대 · 최소 | `459e2e7a4` 03:58 (287) | `2e9f54c80` 10:52 | **270** (150 + 120) |
| HC10213 최대 · 최소의 활용 | `0672d2635` 04:37 (185) | `0f48f1cf0` 11:25 | **187** (150 + 37) |
| HC10214 삼차 · 사차방정식(1) | `8f72b7aeb` 05:22 (188) | `a43012766` 11:58 | **188** (150 + 38) |

중간에 Orca 재시작과 계정 이동이 있었다(새 계정에서 미커밋 파일이 온전한지 확인한 뒤 이어서 함).

## 2. 칸별 수(공개분 포함)

| 칸 | HC10212 | HC10213 | HC10214 |
|---|---|---|---|
| 기본 객관 / 단답 / 서술 | 14 / 15 / 15 | 13 / 14 / 10 | 13 / 16 / 10 |
| 응용 | 17 / 17 / 20 | 10 / 17 / 11 | 13 / 16 / 10 |
| 심화하 | 17 / 17 / 20 | 14 / 17 / 10 | 13 / 13 / 10 |
| 심화중 | 20 / 20 / 20 | 10 / 14 / 10 | 10 / 14 / 10 |
| 심화상 | 17 / 20 / 21 | 13 / 14 / 10 | 13 / 17 / 10 |

칸 평균은 18 · 12.5 · 12.5로 상한(37~38)보다 작다. 빈 칸 없음(심화중 · 심화상 포함).

## 3. 유형표

**HC10212** — 새 구조 15(유형당 4~5): extremes-from-factored-form · extremes-after-two-points · extremes-on-half-open-range ·
extremes-on-integers · extremes-of-composed-linear · extremes-of-difference-of-two · absolute-of-quadratic-on-range ·
constant-from-ratio-of-extremes · both-signs-from-two-extremes · least-of-the-far-extreme · extremes-with-absolute-linear-term ·
right-end-from-gap-of-extremes · least-of-largest-absolute-value · extremes-of-moving-window-minimum · axis-from-two-range-minimums.
늘린 유형(`~2`, 1~3): difference-when-axis-outside · positions · coefficients-from-two-extremes · even-quartic-on-range ·
constant-below-difference · vertex-condition-then-range · square-of-function-from-graph · maximum-of-the-minimum ·
absolute-value-on-range · possible-right-ends · count-integers-two-roots · nested-square-on-range · every-pair-inequality ·
function-from-difference-identity · axis-cases-minimum · product-of-four-factors · larger-of-two-functions ·
complex-root-coefficients · gap-of-extremes-fixed · moving-range-fixed-maximum · symmetric-function-both-signs.

**HC10213** — 새 구조 3(각 4): extremes-on-circle-condition(응용 단답) · integer-pair-on-line(심화하 단답, 검토 반영에서 새로) ·
extremes-where-two-real-roots(심화중 단답, 옛 minimum-where-real-roots를 다시 지음). 늘린 유형 9: linear-condition-two-variables 3 ·
height-between-two-times 1 · price-for-largest-sales 3 · nonnegative-linear-condition 3 · square-condition-restricts 1 ·
remainder-links-coefficients 4 · equal-ratio-three-variables 3 · cross-term-two-steps 3 · sum-of-cubes-fixed-sum 4.

**HC10214** — 새 구조 2(각 4): k-values-for-a-double-root(심화중 단답) · natural-k-for-three-distinct-real-roots(심화상 단답).
늘린 유형 10(각 3): gap-of-extreme-roots-by-grouping · three-integer-roots-by-factor-theorem · sum-of-imaginary-roots-of-shifted-cube ·
constant-from-root-then-product-of-others · two-roots-of-quartic-then-product-of-others · box-length-from-volume ·
conjugate-sum-plus-product-in-quartic · distinct-real-sum-with-double-root · double-root-quartic-by-coefficient-comparison ·
reduce-cubic-expression-at-irrational-root. 늘리지 않은 공개 유형과 까닭은 `cubics/x14.ts` 머리 주석에 있다.

## 4. 검사 결과(마지막 판)

| 검사 | HC10212 | HC10213 | HC10214 |
|---|---|---|---|
| 차시 시험 + `highExpansion.test.ts` (`--maxWorkers=2`) | 45/45 | 44/44 | 43/43 (차시 시험 12/12 따로) |
| `npm run type-check` (한 번에 하나) | 오류 0 | 오류 0 | 오류 0 |
| `adoption/run.ts verify` | 같음 | 같음 | 같음 |
| `adoption/build.ts` | same:true | same:true | same:true |

공개 명부 sha `3f0406ce26cb9e651e1cc8572a75b2cf1e4fcdc20fa3ab7b4baa5aae0c26eab4`(87묶음 · 4350행). 공개 문항의 글 · 지문 · 판 번호는 바뀌지 않았다.
직접 읽기: 새 구조는 전 문항, 늘린 유형은 갈래마다 한 문항 이상 덤프로 읽고 오답 값을 손으로 다시 계산했다.

## 5. 검토 반영

**HC10212** (msg_54674d5377ad) — 차시 전체 «같은 수» 열쇠(`same: {}`)를 켜고 유형마다 열쇠 머리글자를 붙였다. 축이 범위 밖인
단순 문항은 다섯까지만 두었다. 오답을 설명대로 다시 계산하고, 채점 기준(축 판단 문장을 채점 줄에 합침 · `axisInCriterion` · `foldBack`)과
조사(`eul`)를 고쳤다. 늘린 문항 137 → 120(그대로 87 · 뺌 50 · 새로 고름 33). 0으로 줄인 유형: range-read · sum-of-extremes ·
sum-on-range · minimum-from-given-maximum · square-sum. 검토의 사실 오류: 2번 [-1,2,10,4,7]과 4번 [-1,1,7,2,6]은 축이 범위 **안**이다.
7번의 «고치면»은 식을 실제로 바꾸는 말이어서 흠이 아니다.

**HC10213** (msg_aeb534eb424c)
- minimum-where-real-roots → **extremes-where-two-real-roots**: 옛 판은 판별식이 a의 이차식이어서 이차부등식(뒤 차시)이 필요했고,
  축이 한 범위 안이면 실근 조건을 지워도 답이 같았다. 두 방정식 x²∓2ax+a²+ua+w=0의 판별식이 a의 일차식이 되게 바꾸었다.
  두 조건이 범위의 두 끝을 하나씩 정하고 최댓값과 최솟값의 합을 묻는다. 시험이 «조건 하나를 지우면 범위가 열린다»를 본다.
- remainder-links · cross-term · linear-condition: 오답을 적힌 잘못대로 다시 계산했다(부호를 잘못 쓴 식의 극값 · x²에 넣은 값을 빠뜨린 식의 극값 ·
  축이 안이면 «양 끝만 견줌» · 밖이면 «꼭짓점의 값» · 상수 e²만 빼지 않음 · G(y)의 최댓값 등). 모든 보기 값을 다시 구하는 시험을 넣었다.
  cross-term은 «최소가 되는 x가 0» · «더한 식을 빼지 않아도 같음»을 test로 거른다.
- extremes-on-circle-condition: 축이 범위 안인 것만 둔다(밖이면 y²의 항이 답에 쓰이지 않는다). 첫 줄에 |x|≤r의 까닭을 적었다.
  식에 -1을 곱한 것은 M-m이 같아 열쇠에 볼록한 쪽을 넣지 않았다.
- square-condition-restricts~2: 꼭짓점이 숨은 범위 밖인 것만 둔다. 기준 1에 «y²=t(t≥0)로 놓는 풀이», 기준 2에 «축 없이 완전제곱식으로 보인 풀이»를
  허용 풀이로 더했다. g(x)를 세우는 줄을 기준 2의 만점 문장에 넣었다(`foldForward` · `addTo`). 갈래가 하나라 1문항이다.
- 새 유형 **integer-pair-on-line**(두 정수 x, y): 축에 더 가까운 정수를 고르는 판단, 2x+my=s이면 y의 홀짝을 새 문자로 옮기는 판단이 있다.
  «실수일 때의 최솟값을 올리거나 내린 값 = 답» · «홀짝을 보지 않아도 답»인 조건은 거른다.
- 지적 8(난도 18~20 · 22~24)은 모두 `~2` 유형이어서 난도 표시를 바꾸지 않았다.
- 높이 · 가격 문항에 단위(m · 원)를 붙이고, 가격 유형 열쇠에 «판매량이 0이 되는 가격»을 넣었다.

**HC10214** — 따로 받은 검토는 없다. 같은 기준을 적용했다: `same: {}`를 켰고(두 문항이 바뀜), 객관식 네 유형의 오답을 설명대로 다시 계산하는 시험을 둔다.

## 6. 떠올렸다가 버린 후보

- HC10213 integer-pair의 «최댓값» 갈래(A, B < 0): 식 전체의 부호만 바꾼 같은 문항이다.
- HC10213 원 조건에서 축이 범위 밖인 갈래: y²의 계수가 답에 닿지 않는다.
- HC10213 옛 실근 조건 유형: 위 5절. 뒤 차시 도구가 필요하고, 조건이 답에 쓰이지 않았다.
- HC10213 square-condition의 «꼭짓점이 범위 안» 갈래: «x는 모든 실수»로 풀어도 답이 같다.
- HC10212 range-read~2: 끝이 0이거나 축이 안인 것을 거르자 정답 번호가 쏠리고 갈래 상한에 걸려 0문항이 되었다.
- HC10212 sum-of-extremes · sum-on-range · square-sum · minimum-from-given-maximum의 늘림: 차시 전체 열쇠로 보면 공개 문항과 같은 수였다.
- HC10214에서 늘리지 않은 공개 유형 열일곱: `cubics/x14.ts` 머리 주석(상수를 바꾸면 근을 같은 배로 늘인 것이거나, 공개분이 꼴을 이미 다 썼다).

## 7. 못 한 것과 까닭

- HC10213 · HC10214의 서술형 칸은 대부분 공개분(10)만 있다. 서술형 공개 유형은 좌변과 범위의 꼴이 몇 개뿐이어서, 늘리면 같은 수 열쇠에 걸린다.
  비슷한 문항으로 채우지 않았다.
- HC10213 height-between-two-times · square-condition-restricts는 1문항이다(갈래 상한 · 같은 수 열쇠).
- HC10214는 외부 검토를 받지 않은 판이다.
- 실물 인쇄 검수는 하지 않았다(지면은 바꾸지 않았다).

## 8. 근거와 도구

- 조립제법 근거: `common1/x05extra.ts` 머리 주석(`0c11f377d`) — HC10105 확장 판은 조립제법(HC10106) · 나머지정리(HC10108)를 쓰지 않고 «나누어떨어지는 부분을
  떼어 내고 남은 식을 다시 나누는 길»로만 푼다. 이 차시들은 그 뒤 차시라 조립제법을 쓴다.
- `quadratics/xsame.ts`에 더한 손질 함수: `axisInCriterion` · `foldBack` · `foldForward` · `addTo` · `keepFive` · `eul`(공용 틀 `more.ts` · `spec.ts` · `family.ts`는 고치지 않음).
- 로컬 도구 `scripts/qa/high-items/zz-*-local.ts`는 커밋하지 않았다.

## 9. 위반 사항

- `sed -i`를 세 번 썼다: 앞 구간에서 한 번, `x12extra.ts`의 integers domain 주석 한 줄에서 한 번, `x13extra.ts`의 머리 주석 한 줄(유형 이름을 바꾼 것)에서 한 번.
- inbox를 읽으려고 `python3 -c`를 한 번 썼다.
- 두 번째 구간(서술형 · 재검토 고침)에서도 `sed -i`로 한두 줄씩 고친 일이 여러 번 있었다(x13write · x12extra · x12 · x13 · x13extra · 시험의 칸 표).
  heredoc으로 sed 스크립트를 쓰려다 막힌 뒤에는 Edit로만 고쳤다.

## 10. 서술형 새 유형(HC10213 · `f57e9aaf7`)

`quadratics/x13write.ts`. 공개 유형과 풀이의 판단이 다른 것만 만들었다.

| 유형 | 칸 | 수 | 갈래 |
|---|---|---|---|
| fix-the-vertex-solution | 응용 서술 | 4 | 범위를 빠뜨린 풀이 / 볼록한 방향을 잘못 본 풀이 |
| wall-or-no-wall | 심화하 서술 | 4 | (가)가 큼 / (나)가 큼 |
| wall-length-from-maximum | 심화상 서술 | 4 | 벽의 길이를 구함 / 울타리의 길이를 구함 |

- 채점 넷(요구한 것마다 기준 · 다른 풀이가 이어지는 기준에서도 허용 · 부분 점수는 덜 한 상태 · 오류대로 풀면 정답이 아님)을 HC10213 시험으로 확인한다.
- 비운 칸: 기본 서술(공개 wire · fence와 같은 판단) · 심화중 서술(정수 조건은 whole-steps-two-prices, 움직이는 점은 공개 유형이 씀).
- HC10214 서술형은 조정자 지시가 바뀌어(늘리기 멈춤) 만들지 않았다. 조정자가 든 예 가운데 치환 · 계수 대칭 · 허근은 HC10215의 도구이다.

## 11. 재검토 고침(2026-12-24 오후)

| 차시 | 지적 | 고침 |
|---|---|---|
| HC10212 | 11 · 13 «가지지 않는다»가 거짓 | «견줄 값에서 뺀다 · 빼도 달라지지 않는다»로, 부분 점수와 유형 설명(plan)도. 공개 판에는 같은 거짓 문장이 없다(open-endpoint-extremes는 «영향을 주지 않는다») |
| HC10212 | 104 · 106 같은 문항 | 열쇠를 «더 먼 끝의 거리 · 한 끝이 일정한 부분에 드는가»로 바꿔 한쪽을 다른 문항으로 |
| HC10212 | 14 기준 1 | 부분 점수 «축과 볼록한 방향 가운데 하나만», 오류 «이차항의 계수의 부호를 보지 않고» |
| HC10212 | 60~62 확인 단계 | 확인 문장을 기준 2의 만점 문장과 부분 점수에 넣음(앞 판은 사이에 해설 줄이 있어 합쳐지지 않았다) |
| HC10212 | 93~95 | 뺐다. 꼭짓점이 최댓값을 정하는 조건은 그림의 정수 끝 · 정수 답으로 없고, 아래로 볼록인 «꼭짓점이 없음» 갈래는 공개 판이 반을 채웠다. 그래서 그림 고침도 없다 |
| HC10212 | 86 · 87 · 92 오류, 103~106 문장 | 양 끝 값이 같을 때의 오류 문장 · (i)에서 실제로 나오는 오류 · 견줄 값의 거듭된 수와 «축이 범위에 속할 때의 값» |
| HC10213 | 23 · 24 · 26 | 조건식의 두 계수를 모두 2 이상(p는 2, 3)으로. 갈래는 «y의 홀짝» / «y를 3으로 나눈 나머지» |
| HC10213 | 33 = 공개-126 | 열쇠를 이차항의 계수 · |j| · 꼭짓점이 범위 안인지로(상수항 · 평행이동 · 부호를 뺌) |
| HC10214 | 1 · 4 · 18 · 38 · 32/34 | 열쇠를 더함: 근의 간격(평행이동) · 우변의 부호 · 주어진 두 근의 비 · 무리수인 근의 이차식 · |b| |
| HC10214 | 7 · 8 | 두 근의 합이 0인 세 근(두 항씩 묶임)을 거름 |
| HC10214 | 22~24 | 뺐다. 실근 갈래는 공개 판이 넷을 써서 더할 수 없고, 허근 갈래는 실근이 하나뿐이다 |
| HC10214 | 2 ⑤ · 3 ④ | 문자 a 대신 그 문항의 수 |
| HC10214 | 4~6 유형 설명 «세제곱의 차» | 고치지 않았다. 설명은 공개 문항과 함께 쓰는 공개 spec(`c14a.ts`)의 글이라 공개 판을 바꾸게 된다 |
| HC10214 | 25~28 · 32~35 · 10~12 · 16~18 · 29~31 | 지시대로 그대로 둠 |

늘린 문항 수(공개 150과 합친 수): HC10212 120 → 117(267, 93~95 뺌) · HC10213 49(199, 서술형 12 더함 · 고친 문항은 수가 그대로) · HC10214 38 → 35(185, 22~24 뺌).

## 12. 마지막 고침(2026-12-25)

번호는 검토자의 내보내기 번호이고, 이 판의 덤프(`expansion-dump.ts`) 번호와 다르다 — 유형 이름과 발문으로 찾았다.

| 차시 | 지적 | 고침 | 바뀐 문항(덤프 번호) |
|---|---|---|---|
| HC10212 | right-end-from-gap-of-extremes 기준 1 오류 «차를 (a−2)²−4로 거꾸로» | 거꾸로 놓은 식 (a−h)²=L²+r²의 근은 (i)의 범위에 들지 않아 답이 맞게 나온다(어느 문항이든). 오류 끝에 «(답이 맞아도 이 기준의 점수를 주지 않는다)»를 붙였다. 이 갈래의 문항은 하나뿐이다 | #91 (x²−4x+3, 차 9) |
| HC10213 | fix-the-vertex-solution 기준 3 | 만점 «최솟값을 가지는 끝 x=e에서 g(e)=v이므로 …», 부분 점수 «x=e를 넣은 식은 세웠으나, 그 값을 바르게 구하지 않았다», 두 끝의 값을 견주는 것은 다른 풀이로. 기준 2의 다른 풀이에 끝을 정하는 근거 셋(범위에서 커지거나 작아짐 · 축에서 가깝거나 먼 끝 · 두 끝의 값 견주기)을 받는다고 적었다. 해설의 검산 값도 «g(e)=v» 하나로 | #15~18 |
| HC10213 | wall-length-from-maximum 벽의 길이(검토 46 · 48) | 기준 1 · 3의 다른 풀이에 경우를 나누지 않는 풀이(«넓이는 x=L/2까지 커지고 x=w에서 S이다. 벽이 w보다 길면 …»). 이 풀이가 기준 2에서도 점수를 받도록 «넓이가 S가 되는 x=w를 x(L−x)/2=S에서 구해도 된다»를 기준 2에도 더했다(요청 밖 — 맞는 다른 풀이는 이어지는 모든 기준에서 점수를 받는다) | #46 · #48 |
| HC10213 | 같은 유형 울타리의 길이(검토 47 · 49) 기준 1 다른 풀이 | «울타리의 길이가 2w 이하이면 최댓값이 w²/2 이하라 S가 될 수 없음을 들어도 된다» | #47 · #49 |
| HC10213 | 47 · 49 발문 | «길이가 w m인 벽에 밭의 한 변을 붙이고 나머지 세 변에 울타리를 모두 써서 쳐 …» | #47 · #49 |
| HC10213 | 48 = 46과 울타리 40이 같음 | 울타리 40 · 벽 12(최댓값 168)를 후보에서 빼고 그 자리에 울타리 36 · 벽 10(최댓값 130)을 놓았다. 해설 · 기준 · 오류는 새 수로 다시 만들어진다 | #46 |
| HC10214 | reduce-cubic-expression-at-irrational-root~2 35 «x=−2±√8» | 해설을 만드는 곳에서 근호 밖으로 제곱인수를 낸다(√8 → 2√2, √12 → 2√3). 정답 −16 그대로 | 아래 덤프 대조 |

받아들인 것: HC10213 39와 공개 127은 그대로 둔다.
