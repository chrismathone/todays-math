# 공통수학1 HC10211 ~ HC10213 자체 문항 — 결과 보고 (2026-12-23)

이차방정식과 이차함수의 관계, 이차함수의 최대·최소(1), (2) 세 차시의 새 문항을 자체 엔진으로 만들었다.
차시마다 30유형 150문항, 모두 90유형 450문항이다. **운영 DB 에는 쓰지 않았고 승인 명부도 고치지 않았다.**

## 1. 만든 것

| 차시 | 유형 | 문항 | 그림 문항 | 커밋 |
|---|---|---|---|---|
| HC10211 이차방정식과 이차함수의 관계 | 30 | 150 | 40 | `64fb5a2d3` |
| HC10212 이차함수의 최대·최소(1) | 30 | 150 | 30 | `49f3d5f1e` |
| HC10213 이차함수의 최대·최소(2) | 30 | 150 | 55 | `8c3f91f0a` |

- 난도 5 × 형식 3(객관식 · 단답형 · 서술형) = 15칸이고, 칸마다 2유형 10문항이다. 유형마다 조건 5개를 둔다.
- 영역: 계산 17 · 이해 20 · 추론 26 · 문제해결 27유형.
- 코드는 새 폴더 `src/lib/examStudy/families/high/common1/quadratics/` 에 있다. 공용 등록부와 차시표에는 줄만 더했다.

## 2. 그림

그래프는 `graph-1`(`high/plot.ts`), 길이가 적힌 도형은 도형 엔진의 치수선 부품(`version: 2` 의 `dimensions`, `high/shape.ts`)으로 그린다. 저장 직전에 `highFigureFault` 가 그림을 다시 읽는다(`high/graph.ts` · `high/shapeCheck.ts` · `high/glyphs.ts`).

- 문항의 검산 함수는 그림에서 다시 읽은 꼭짓점 · 축 · 절편 · 끝점 · 변의 길이로 답을 다시 구한다. 저작 쪽 함수는 쓰지 않는다.
- 근거가 그림에만 있는 문항은 그림이 없으면 저장을 거절한다.
- 작업 중에 찾은 구멍: 라벨의 숫자 윤곽을 지우거나 옮긴 SVG 가 통과했다(HC10213 에서 390건 가운데 90건). 인쇄되는 글자의 모양 · 차례 · 자리를 `data-label` 과 견주는 `glyphs.ts` 를 더해 막았고, 앞의 두 차시도 새 변조 묶음으로 다시 쟀다.

## 3. 잰 값 (셋째 고침 뒤)

| 검사 | HC10211 | HC10212 | HC10213 |
|---|---|---|---|
| 독립 검산에 걸린 문항 | 0 / 150 | 0 / 150 | 0 / 150 |
| SVG 변조 거절 | 500 / 500 | 390 / 390 | 720 / 720 |
| 별책 조판(학생용 · 해설 쪽 수) | 69 · 83쪽 | 59 · 87쪽 | 74 · 94쪽 |
| 조판에 놓인 문항 · 걸린 것 | 150 · 0 | 150 · 0 | 150 · 0 |
| 정답 ±3 안의 오답(고치기 전 → 뒤) | 90 → 45 | 112 → 54 | 75 → 22 |

- 발문의 수 변조: 1,808건 가운데 1,803건 거절. 나머지 5건은 `h1-short-0211-tangent-from-complex-root` 로, 바꾼 수가 답을 바꾸지 않는 자리다.
- 그림 값 변조: 4,660건 모두 거절. 치수선의 끝을 다른 점으로 옮긴 것, 수를 바꾼 것, 점을 옮긴 것이 든다.
- 객관식 정답 번호: ① 25 · ② 33 · ③ 37 · ④ 28 · ⑤ 27. 유형마다 정답 번호가 셋 이상이고 정답의 값이 넷 이상이다.
- 기계 표기 정규식(시험에 넣은 여덟 규칙): 450문항의 발문 · 답 · 해설 · 채점 기준에서 0건.
- 조판기가 센 그림은 40 · 30 · 54개다. 칸막이 밭 그림은 줄의 수만 보여 주어 한 쌍(칸막이 2개, 40 m 와 56 m)이 같고 한 번만 센다. 빠진 그림은 없다.
- 운영의 공통수학1 6,534행과 견줌(읽기 전용, 2026-12-23): 새 450문항 가운데 같은 발문 0 · 같은 뼈대 0 · 수식을 뺀 말이 같은 것 0. 다른 학년과 같은 발문 0.
  처음에는 `h1-mcq-0212-sum-of-extremes` 의 말이 교과서 문항과 같아서 발문을 새로 썼다.
- 조판 중에 고친 것: HC10213 서술형 한 문항의 풀이와 채점 기준이 별책 한 쪽을 넘어 조판이 멈췄다. 단계를 나누고 채점 기준에 겹쳐 실리는 글을 줄였다.

## 4. 이미 공개한 문항

`scripts/qa/high-items/adoption/`, `scripts/qa/reports/`, `src/lib/problem/highItemEntries.json` 은 고치지 않았다(origin/main 과 차이 0).
기존 2,850문항의 발문은 운영 행과 그대로 짝이 맞는다.

## 5. 모자란 것과 남은 일

- **유형 수:** 칸마다 2유형이다. 최종 목표인 칸마다 3유형에는 45칸 모두 한 유형씩 모자란다.
- **좌표평면 위의 도형 넓이 유형은 없다.** 좌표평면의 말과 도형 작도의 말이 한 발문에 있으면 막는 기존 규칙(D-100 ⑶)을 지켰다. 이 단원에서 자주 나오는 «포물선과 x축 사이의 직사각형» 꼴이 여기에 든다.
- **실물 인쇄는 안 했다.** `/dev/print-check` 의 `high-common1-quadratic-graphs-20261223` 이 대기다. PDF 는 학생용의 일부 쪽과 해설 몇 쪽만 눈으로 봤다.
- 둘째 고침에서 450문항의 발문 · 해설 · 채점 기준과 그림 125장을 저작한 쪽이 모두 읽었다. 그 뒤 새 검토자 둘이 고친 347문항을 다시 풀었고, 그 의견을 8절에서 고쳤다. 셋째 고침에서 바뀐 44문항은 저작한 쪽만 다시 읽었다.
- 승인 명부에 더하기, 운영 적재, 5,000행 한도 확인은 하지 않았다.

## 6. 둘째 고침 — 전수 검토 의견 19항목의 처리

저작에 참여하지 않은 검토자 셋의 의견이다. 번호는 `lesson-rows.ts` 의 차례다.

**막음**

1. **tax-in-two-stages**: 1 L 단위로 파는 액체로 바꾸고 «a 는 양수이고 x 는 양의 실수» 를 적었다. 해설과 채점 기준의 말도 바꾸었다. HC10213 의 «개, 명, 대» 유형을 모두 다시 봤고 정수로만 답이 난다. 두 차시의 «개» 는 개수를 묻는 말뿐이다.
2. **parallel-line-with-root-ratio**: 130번은 교점 -1, 6 과 g(x)=x-19 다. 구하는 직선이 주어진 직선과 같으면 생성과 검산이 모두 던지고, 시험이 다섯 문항을 다시 본다.

**그림**

3. **치수선**: 여섯 유형과 길이가 적힌 나머지 도형 유형을 도형 엔진의 치수선으로 바꾸었다. 꼭짓점에서 꼭짓점까지 가는 점선이고 수는 곡선 위에 있다. 발문에 «그림에 적힌 수는 … 전체의 길이이다» 를 적었다. 검사는 치수선의 양 끝, 휜 모양, 수의 자리, 변과의 겹침, 도형 바깥에 있는지를 본다. 그림의 폭은 모두 320, 글자 크기도 같다. 게시판의 빗변 길이는 다섯 문항 모두 바깥에 있다.
4. **발문의 범위를 어긴 그림**: 검산 함수 `shown` 이 그린 값이 범위의 안쪽이고 답이 되는 자리에서 범위 폭의 1/20 넘게 떨어졌는지 본다. 변수가 그려진 모든 도형 유형에 걸었다.
5. **HC10211 139번**: 수를 바꾸었다. 교점은 1, 7 이고 라벨이 제 교점 아래에 있다.
6. **이름표의 자리**: 그래프의 이름은 y 라는 이름과 이어 읽히지 않고, 다른 그래프보다 제 그래프에 가까운 자리에만 놓인다. 다른 그래프의 끝 옆은 자리가 없을 때만 쓴다. 저장 직전의 그림 검사에도 같은 규칙을 넣었다. 그림 모음을 다시 만들어 125장을 모두 봤다.

**해설과 발문**

7. **three-points-with-two-lines**: 두 접값 사이와 작은 접값보다 작을 때를 더했고, 접하는 k 에서 세 점인지 확인하는 단계에 점수를 주었다.
8. **기계 표기**: 이 세 차시의 모듈 안에서만 고쳤다. 함께 쓰는 `mp.ts` · `common1/kit.ts` 는 그대로다. 정규식 여덟 개를 시험에 넣었고 0건이다.
9. **judge-position-statements · every-line-through-inner-point · roots-of-composed-linear**: 말한 대로 고쳤다.
10. **count-integers-two-roots**: «두 끝 값 가운데 큰 … 이상이어야 한다» 꼴로 바꾸었다. 같은 끝 값과 «작은 … 이하» 도 갈라 썼다.
11. **gap-of-extremes-fixed**: 버리는 근의 까닭을 적었고 «축에서 범위의 양 끝까지의 거리» 로 바꾸었다.
12. **HC10212 051 · 019 와 어순**: 말한 대로 고쳤다.
13. **HC10213 문구**: 말한 대로 고쳤다. 범위의 근거, 축에서의 함숫값 계산, 벽면 직사각형의 세로 길이를 해설에 더했다.

**채점 기준**

14. **부분 1점**: 서술형 30유형의 2점 기준에 «무엇까지는 했고 무엇을 하지 않았는지» 를 유형의 칸에서 적었다. 공용 조립 코드는 고치지 않았다.
15. **open-box · constant-below-difference · 맞지 않는 흔한 오류**: 고쳤다. 118 은 나머지가 -5x+2 가 되게 바꾸었다.

**되풀이와 난이도**

16. **정답 쏠림**: <보기> 세 유형의 답이 다섯 문항에서 모두 다르다. 정답 번호가 둘뿐이던 두 유형(rectangle-with-changing-sides, inner-quadrilateral-smallest-area)도 마지막에 찾아 고쳤다.
17. **같은 수의 되풀이**: 말한 유형의 조건값을 바꾸어 식과 답이 서로 다르다. 수가 적힌 그림은 차시 안에서 모두 다르고 시험이 지킨다.
18. **난이도**: 아래 표에 적었다. 이름표만 옮긴 유형은 없다.
19. **틀린 보기**: 이웃한 수로 채우지 않고 꼭짓점 · 끝점의 값, 범위나 부호를 놓친 계산에서 나오는 수만 쓴다. 넷이 모이지 않으면 생성이 멈춘다. 정답 ±3 안의 오답은 536개 가운데 277개에서 540개 가운데 121개가 되었다. 남은 것은 실제 잘못된 풀이의 값이 정답과 가까운 자리다.

| 유형 | 등급 | 처리 | 풀이에서 스스로 정하는 것 |
|---|---|---|---|
| HC10211 count-pairs-missing-line | 심화중 | 수를 바꿈 | 만나지 않을 조건을 판별식으로 세우는 것, a 의 값을 나누어 b 를 세는 것. 모든 문항에서 a 가 셋 이상이다 |
| HC10211 tangent-to-graph-with-labeled-cuts | 심화하 | 접점을 바꿈 | 세 절편으로 식을 세우는 것, 접할 조건을 쓰는 것. 접점이 그림에 적힌 절편이나 0 이 아니어서 그림에서 읽을 수 없다 |
| HC10212 complex-root-coefficients | 심화상 | 구조를 보강 | 켤레근으로 계수를 잇는 것, a 의 범위를 새 식의 범위로 옮기는 것 |
| HC10213 sum-of-cubes-fixed-sum | 심화상 | 구조를 보강 | 곱을 새 문자로 놓는 것, 실수 조건에서 그 문자의 범위를 찾는 것 |
| HC10213 three-variables-two-conditions | 심화상 | 그대로 둠 | 남길 문자를 정하는 것, 세 조건의 공통 범위를 찾는 것 |

## 7. 시험

- 고등 문항 · 검수 화면 시험 34파일 730건 통과. 셋째 고침에서 더한 네 시험은 고치기 전 코드(`f0220dc85`)에서 모두 실패하는 것을 확인했다.
- `highItemsAdoptionPglite` · `highItemsReleasePglite` 2파일 7건 통과. 이미 승인한 문항의 적재와 출제 길이 그대로다.
- 전체 시험 묶음은 돌리지 않았다. 병합하는 쪽에서 한 번 돌려야 한다.
- 위 시험은 커밋 `c141a9a2c` 를 내장 디스크에 푼 사본에서 돌렸다. 외장 디스크 작업 폴더에서는 `._*` 파일 때문에, 함께 쓰는 `node_modules` 에서는 Prisma 클라이언트가 스키마보다 오래되어 PGlite 시험이 실패한다. 사본에만 클라이언트를 새로 만들었고 공용 `node_modules` 는 고치지 않았다.
- 타입 검사: 클라이언트를 새로 만든 사본에서 저장소 전체 2건이다. 2건은 모두 `CommentarySection.tsx` 에서 났고(`modern-screenshot` 이 설치되지 않음), 이 작업의 파일에서 난 것은 0건이다.

## 8. 셋째 고침 — 다시 푼 검토의 의견 8항목

고친 347문항을 새 검토자 둘이 다시 푼 의견이다. 바뀐 문항은 44개(HC10211 6 · HC10212 29 · HC10213 9)이고, 그림이 바뀐 것은 HC10213 111 하나다. 44문항의 발문 · 해설 · 채점 기준과 바뀐 그림을 다시 읽고 봤다.

🔴 **번호가 밀렸다.** `lesson-rows.ts` 의 차례는 유형 글의 해시로 정해져서, 유형을 고치면 그 유형과 이웃 유형의 번호가 바뀐다. 글은 같고 번호만 밀린 문항이 161개(25 · 65 · 71)다. 아래의 번호는 «새 번호(의견에 적힌 앞 번호)» 다.

| 항목 | 유형 | 바뀐 문항 | 처리 |
|---|---|---|---|
| 1 | HC10212 complex-root-coefficients | 060(099) · 069(059) · 079(070) · 090(080) · 100(089) | 발문에 «한 근이 허수 p+qi이다. (단, i=√-1)» 를 적고 해설의 순환을 풀었다. 090 은 범위를 바꾸어 정답이 22 에서 36 이 되었고, 다섯 정답이 모두 다르다 |
| 3 | HC10212 constant-below-difference | 113(114) · 124(123) · 134(134) | 축이 범위 안이면 «꼭짓점을 살피지 않고 …», 밖이면 앞의 문구를 쓴다 |
| 4 | HC10213 square-and-rectangle-on-segment | 136(116) · 145(126) · 116(145) / 106(136) · 125(106) | 앞의 셋은 기준 2 에 꼭짓점의 함숫값을 넣고 부분 1점과 흔한 오류를 바꾸었다. 뒤의 둘(축이 범위 밖)은 부분 1점과 흔한 오류의 문구만 맞추었다 |
| 5 | HC10213 fence-with-partitions | 111(111) | 칸막이 4개, 72 m, 정답 108. 그림도 새로 그렸다 |
| 6 | HC10213 statements-on-fixed-sum | 037(028) · 018(008) | 037 의 ㄱ 과, 같은 꼴이던 018 의 ㄷ 에 (x-a)² 의 값이 어떻게 변하는지를 적었다. 나머지 설명은 고칠 것이 없었다 |
| 7 | HC10211 remainder-from-line-intersections | 127(108) · 147(127) | «-2a-1» 로 쓰고 나누는 식을 바꾸었다. 나머지는 x+5, -6x+8 이다. 나머지의 기울기나 상수항이 주어진 직선과 같으면 생성이 멈춘다 |
| 7 | HC10212 statements-on-moving-axis | 026(015) | «한가운데에 있어» |
| 8 | HC10211 three-points-with-two-lines | 149(120) · 120(139) · 130(149) | k 가 작은 두 경우의 검토를 기준 2 에 넣고, 그것을 빠뜨린 답을 부분 1점으로 했다 |
| 8 | HC10211 touching-x-axis-through-point | 113(134) | 점을 (-3, -4) 로 바꾸었다. 정답은 (-10, -25), (-2, -1) 이다. 점이 정답 순서쌍과 같으면 생성이 멈춘다 |
| 8 | HC10213 sum-of-cubes-fixed-sum | 070(099) | x³+y³-x²y²+10xy 로 바꾸었다. 정답은 19 다 |

**의견에 없었으나 같은 종류라 함께 고친 것(HC10212 20문항).** 3번과 4번의 흠이 아래 유형에도 있었다. 축이 범위 안인데 기준에 꼭짓점의 함숫값이 없거나, «흔한 오류» 대로 해도 정답이 나왔다. 발문과 정답은 그대로다.

- extremes-with-positions: 102(132) · 112(142) · 122(102) · 132(112) · 142(122)
- vertex-condition-then-range: 104(144) · 114(103) · 123(113) · 133(124) · 143(133)
- absolute-value-on-range: 106(135) · 115(145) · 125(105) · 136(116) · 146(126)
- product-of-four-factors: 108(117) · 118(128) · 128(138) · 138(148) · 148(107)

### 8.1 해설이 쓰는 조건이 발문에 있는가 (의견 2)

90유형의 발문 · 해설 · 검산 함수를 나란히 읽었다. 둘째 고침에서 구조나 조건을 바꾼 유형은 75개다. **발문에 없는 조건을 쓴 것은 complex-root-coefficients 하나였다.** 나머지 74개는 해설이 쓰는 조건이 발문이나 그림에 적혀 있고, 검산은 발문과 그림에서 읽은 것만 쓴다. 길이가 양수, 사람과 물건의 수가 음이 아닌 정수라는 것처럼 상황에서 정해지는 조건은 해설이 그 까닭을 적고 쓴다.

| 차시 | 확인한 유형 | 결과 |
|---|---|---|
| HC10211 (26) | constant-touching-x-axis · shifted-roots-from-graph · extreme-constant-meeting-line · judge-position-with-x-axis · coordinates-of-line-intersections · tangent-with-given-slope · coefficients-from-line-graph · larger-slope-of-two-tangents · root-product-from-vertex-graph · touching-x-axis-through-point · judge-position-statements · difference-function-from-graph · common-tangent-of-two-parabolas · every-line-through-inner-point · tangent-to-graph-with-labeled-cuts · roots-of-composed-linear · count-pairs-missing-line · tangent-from-complex-root · sum-of-two-functions-from-graph · parabola-touching-two-lines · remainder-from-line-intersections · integer-x-intercepts · quadratic-in-function-from-graph · slopes-with-fixed-root-gap · three-points-with-two-lines · parallel-line-with-root-ratio | 모두 적혀 있음. roots-of-composed-linear 의 검산은 이차항의 계수를 1 로 두고 푸는데, 구하는 근은 그 계수와 관계가 없다 |
| HC10212 (23) | **complex-root-coefficients** | **q≠0 이 발문에 없었고 검산도 그것을 전제했다. 고쳤다** |
| | sum-of-extremes · range-read-from-graph · minimum-from-given-maximum · extremes-with-positions · open-endpoint-extremes · coefficients-from-two-extremes · sum-on-range-from-graph · vertex-condition-then-range · constant-below-difference · statements-on-moving-axis · square-of-function-from-graph · absolute-value-on-range · possible-right-ends · count-integers-two-roots · nested-square-on-range · product-of-four-factors · axis-cases-minimum · peak-of-piecewise-extreme · larger-of-two-functions · gap-of-extremes-fixed · moving-range-fixed-maximum · symmetric-function-both-signs | 모두 적혀 있음 |
| HC10213 (26) | linear-condition-two-variables · rectangle-with-changing-sides · price-for-largest-sales · wire-into-square-and-rectangle · fence-with-partitions · inner-quadrilateral-smallest-area · profit-with-price-limits · rectangle-in-right-triangle · square-condition-restricts · open-box-side-area · remainder-links-coefficients · two-moving-points-triangle · group-fare-with-capacity · equal-ratio-three-variables · square-and-rectangle-on-segment · two-bikes-at-crossing · statements-on-fixed-sum · gap-of-two-real-roots · demand-line-from-graph · whole-steps-two-prices · triangle-in-square · cross-term-two-steps · board-on-house-wall · sum-of-cubes-fixed-sum · tax-in-two-stages · stretch-rate-from-maximum | 모두 적혀 있음 |

complex-root-coefficients 의 검산은 이제 «허수» 를 발문에서 읽는다. 그 말이 없으면 q=0 인 경우까지 넣어 a+b 의 값을 다시 구하고, 답이 달라지면 거절한다. 시험은 다섯 문항마다 «허수» 를 지운 발문과 «수», «복소수» 로 바꾼 발문이 모두 거절되는지 본다. 이 시험은 등록된 글과 견주지 않고 발문만 읽어 다시 풀게 했다. 등록된 글과 견주는 검사는 글자 하나만 달라도 거절해서, 이런 구멍을 드러내지 못한다.

🔴 **남은 한계:** 말로 적힌 조건을 지우는 변조는 이 유형에만 있다. 다른 유형의 변조는 수와 그림만 바꾸므로, 말로 된 조건이 빠진 것은 위처럼 사람이 읽어서 확인했다.
