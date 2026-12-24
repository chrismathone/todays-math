# 공통수학1 확장 판 x1 — HC10209 ~ HC10211 (2026-12-24)

가지 `chrismathone/bank-high-common1-expand-h-20261224`. 운영 DB 쓰기, main 푸시, 채택 명부와 `highItemEntries.json` 커밋, 유료 API, Codex는 쓰지 않았다. 확장 판은 코드(유형의 `more`와 새 구조)로만 있다.

## 1. 결과

| 차시 | 커밋 | 공개 | 확장 | 합 | 새 구조 |
| ---- | ---- | ---- | ---- | -- | ------- |
| HC10209 이차방정식의 근과 계수의 관계 | `de04acd79` | 150 | 168 | 318 | 21 |
| HC10210 이차방정식의 식 구하기 | `44440b3cc` | 150 | 135 | 285 | 9 |
| HC10211 이차방정식과 이차함수의 관계 | `2b8058a51` | 150 | 155 | 305 | 4 |
| 합 | | 450 | **458** | 908 | 34 |

- 수는 모두 겹침 열쇠(발문 글자 · 배수 · 부호 · x→a−x · 유형의 `same` · 차시 전체 «같은 수»)를 거친 뒤 남은 수다. 공개한 문항도 함께 견줬다.
- 공개한 3,900문항의 글, 지문, 판 번호는 바뀌지 않았다. 세 차시 모두 `adoption/run.ts verify`가 명부 sha `b24267554061…c821046`, 78묶음, replayed 3900을 냈다.
- 공용 틀(`more.ts` · `spec.ts` · `family.ts`)은 고치지 않았다. `high/index.ts`에는 내 차시 줄만 더했다. 시험은 차시마다 새 파일이다(`highExpansionH09/H10/H11.test.ts`).

### 칸마다의 문항 수(공개 + 확장)

| 난이도 | HC10209 객 · 단 · 서 | HC10210 객 · 단 · 서 | HC10211 객 · 단 · 서 |
| ------ | -------------------- | -------------------- | -------------------- |
| 기본 | 23 · 23 · 28 | 24 · 24 · 24 | 20 · 20 · 20 |
| 응용 | 19 · 24 · 23 | 19 · 20 · 15 | 24 · 20 · 20 |
| 심화하 | 19 · 23 · 19 | 19 · 20 · 20 | 15 · 20 · 18 |
| 심화중 | 20 · 24 · 19 | 15 · 16 · 19 | 24 · 20 · 20 |
| 심화상 | 15 · 20 · 19 | 11 · 19 · 20 | 20 · 24 · 20 |

목표는 칸마다 37~38문항이었다. 그러나 총괄 기준(상수만 다른 같은 판단은 확장 다섯까지 · 부호만 다른 것은 한 갈래 · 겹침 열쇠)을 먼저 지켰고, 비슷한 문항으로 수를 채우지 않았다. 그래서 모든 칸이 목표에 못 미친다. 심화중 · 심화상은 세 차시 모두 비지 않았다.

## 2. HC10209

- 공개 유형을 늘리면서 차시 전체 «같은 수» 열쇠를 썼다. 두 근을 배수로, 또 x→−x로 견준다.
- 새 구조 21개를 더했다.
- 늘린 객관식은 실제 잘못의 값만 보기로 쓰고, 설명대로 다시 계산해 견준다(`audit`).
- 모자란 칸 — 심화상 객관식 15: 새 구조를 넣지 못했고, 공개 유형을 늘린 것만 있다. 그때 검토하고 버린 후보의 목록은 작업 기록에서 다시 찾지 못해 여기에 옮기지 못했다. 다음에 이 칸을 채울 때 다시 찾아야 한다.

## 3. HC10210

- 늘린 공개 유형 가운데 넷은 0으로 두었다. 이유는 각각 `x10.ts`에 주석으로 적었다.
  - swap-coefficients-after-surd-root, sum-and-product-unknown-together: 한 갈래가 절반(4/3)을 넘는다.
  - cubic-expressions-as-new-roots, roots-squared-coefficient-sum: 정답이 끝자리로만 가고 놓을 자리가 없다.
- quadratic-taking-reciprocal-values, shifted-roots-swap-coefficients는 1문항만 늘렸다.
- rational-quadratic-from-one-surd-value는 f(t±1) 또는 f(−t)가 f(t)와 같으면 뺀다(묻는 수를 바꿔도 같은 값이기 때문).
- 새 구조 9개:
  - sum-and-product-as-new-roots, constant-from-sum-and-difference, roots-times-leading-coefficient, product-from-sum-and-value
  - coefficients-from-two-misreadings, equation-from-ratio-and-difference
  - product-when-leading-coefficient-misread: 합과 곱을 같이 묻고, 오답 다섯에는 «m 대신 그 역수»가 들어 있다.
  - integer-roots-with-parameter
  - constant-when-one-root-is-square-of-other (심화상 단답)
- 모자란 칸:
  - 심화상 객관식 11: 버린 후보 셋 — 절댓값이 든 근(답이 근호), 합과 곱을 거꾸로 구하기(sum-and-product-unknown-together의 쌍둥이), 정수근(심화중 서술에서 이미 씀).
  - 응용 서술 15, 심화중 단답 16: 상수만 다른 같은 판단이라 다섯에서 멈췄다.

## 4. HC10211

### 늘린 공개 유형(29)

judge-position-statements만 늘리지 않았다. 보기 상자(ㄱ ㄴ ㄷ)가 얼려 있어서다. 나머지는 유형마다 최대 5문항이고, 아래 셋은 그보다 적다.

| 유형 | 늘린 수 | 까닭 |
| ---- | ------- | ---- |
| shifted-roots-from-graph | 1 | 발문의 글에 옮기는 수 h 하나만 나오는데(두 근은 그림), 공개 판이 h 다섯을 이미 썼다 |
| tangent-to-graph-with-labeled-cuts | 3 | 발문의 글에 기울기 m 하나만 나온다 |
| three-points-with-two-lines | 5 | 두 기울기가 부호만 다르면 일차항의 부호를 바꿔도 답이 같다(변조 시험이 잡음) — 그 경우는 뺐다 |

- slopes-with-fixed-root-gap은 점이 그래프 아래에 있는 갈래를 열어, 위 · 아래 두 갈래를 반씩 둔다.
- constant-touching-x-axis는 후보가 적어 해시 자리로는 정답이 ②③에만 놓였다. 그래서 자리를 |b|와 볼록의 방향으로 돌린다.
- 답에 쓰이지 않는 선(difference-function-from-graph · remainder-from-line-intersections · sum-of-two-functions-from-graph 의 직선)은 조건에서 해시로 정한다. 후보 수를 줄였다. 처음 탐색은 CPU 19분을 넘겨 멈췄고, 줄인 뒤에는 8분 남짓에 끝난다.

### 새 구조(4)

| 키 | 칸 | 판단 |
| -- | -- | ---- |
| coefficients-from-touching-point | 기본 객관식 | x축에 접하는 점의 x좌표 = 중근 → 완전제곱식 전개. 오답 다섯(괄호 부호 · 상수항 부호 · 2 빠뜨림 · a만 · b만)을 audit로 다시 계산 |
| intersection-x-squares-sum | 응용 객관식 | 교점의 x좌표가 무리수(판별식이 제곱수가 아님) → 근과 계수의 관계로 α²+β². 오답 여섯(2αβ 계수 · 부호 · 직선 안 뺌 · 절편 · 기울기 · 제곱의 합 대신 합의 제곱) |
| integer-k-when-square-cancels | 심화중 객관식 | 판별식/4에서 k²이 없어져 k의 일차부등식이 된다. 나누는 수 2p의 부호가 최댓값 · 최솟값 두 갈래를 정한다. 오답 일곱(≤0 · 상수항 부호 · 전개 상수 · 전개 2 · 경계 바깥 · 이항 부호 · p로 나눔). 정수 k를 하나씩 넣어 끝값을 다시 찾는 시험이 있다 |
| touch-points-of-parametric-family | 심화상 단답형 | 접하게 하는 k가 둘(k의 방정식이 서로 다른 두 실근)이고 접점의 x좌표가 k 자체 → 두 경우를 근과 계수의 관계로 묶는다. 두 k가 다르고 각각 접하는지는 시험이 다시 잰다 |

### 모자란 칸

- 심화하 객관식 15: 공개 유형 하나(judge-position-statements)가 얼린 상자라 늘릴 수 없다. 이 칸에는 새 구조를 넣지 않았다(아래).
- 심화하 서술 18: tangent-to-graph-with-labeled-cuts가 3에서 멈췄다(위 표).
- 새 구조는 객관식 셋, 단답 하나만 넣었다. 나머지 칸은 공개 유형마다 다섯까지 늘린 20에서 멈췄다. 이 칸들은 후보를 따져 보고 버린 것이 아니라 시간 안에 새 구조를 짓지 못한 것이다 — 다음 회차에 채울 자리다.

## 5. 검사

차시마다 아래를 돌렸다.

- `vitest` 관련 파일만, `--maxWorkers=2`.
  - HC10209: H09 + highExpansion
  - HC10210: H10 + highExpansion, 44/44
  - HC10211: H11 + highExpansion, 44/44
  - 공용 시험이 보는 것: 검산 · 변조 · 겹침 · 상한 · 표기 · 정답 자리 · audit
  - 차시 시험이 보는 것: 칸 표 · 조사 · 기계 표기 · 정답 번호 1/3 · 경우 나눔의 다시 계산
- TS7 타입 검사는 한 번에 하나만 돌렸다. 예전부터 있던 오류 7건(reasoningPrint · descriptiveUnifiedPrint)만 남는다.
- `adoption/run.ts verify`: replayed 3900.

고침 기록:

- **HC10210** — 변이 시험이 다섯 곳을 잡았다. 축 대칭 f(2)=f(3) · 조사 · 표기 거짓 경보 · 정답 ⑤ 3/5 · 갈래 4>3이다.
- **HC10211** — 공용 시험과 차시 시험이 다섯 곳을 잡았다.
  - 변조 7건: 세 점 유형의 대칭과 k²이 없어지는 유형의 중간값 누락. 중간값으로 판별식/4를 더했다.
  - 표기: `k_1k_2`가 «1k»로 잡혔다. 시험의 정규식을 고쳤다.
  - 정답 자리: constant-touching-x-axis와 integer-k-when-square-cancels의 정답이 두 자리에만 놓였다.

## 6. 걸린 시간

| 차시 | 시각(커밋 기준) | 시간 |
| ---- | --------------- | ---- |
| HC10209 | ~ 05:10 | 약 3시간 반 |
| HC10210 | 05:10 ~ 11:07 | 약 6시간 |
| HC10211 | 11:07 ~ 13:30 | 약 2시간 반 |

HC10211의 탐색(`expansion-dump --probe`)은 한 번에 8분 남짓 걸린다.

## 7. 하지 않은 것

- 칸마다 37~38문항에는 어느 칸도 닿지 않았다(1절의 이유).
- 확장 판 명부(`build.ts --edition x1`)는 만들지 않았고, 커밋도 하지 않았다.
- 실물 인쇄 검수는 하지 않았다.
- HC10211의 judge-position-statements는 늘리지 않았다.
- 이 보고서의 문항은 독립 검토(다른 모델의 풀이 대조)를 거치지 않았다.
- HC10211의 빈 칸(심화하 객관식 · 단답 · 서술의 대부분)에 새 구조를 더 짓지 못했다.
- 참고: integer-k-when-square-cancels의 자리 씨앗을 바꿀 때 작업 규칙과 달리 sed로 한 번 고쳤다(내용은 시험과 덤프로 확인함).
