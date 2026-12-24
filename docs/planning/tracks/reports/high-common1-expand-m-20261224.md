# 공통수학1 문제은행 확장 판 x1 — HC10401 · HC10402 (행렬) 보고

2026-12-24 · 가지 `BIGSHOL/bank-high-common1-expand-m2-20261224` (main 에 올리지 않음)

## 0. 한 줄

HC10401 은 **113문항**(늘린 유형 16개 78 + 새 구조 8개 35), HC10402 는 **49문항**(늘린 유형 9개 45 + 새 구조 1개 4)을 더했다.
두 차시 모두 공개한 150문항은 그대로다(`adoption/run.ts verify` 통과). HC10402 는 목표에 크게 못 미쳤다 — 늘리지 못한 공개 유형
20개와 새 구조가 하나뿐인 것이 남은 일이다(§4).

수는 모두 겹침 열쇠(쌍둥이 · 같은 수 · 공개한 문항과의 겹침)를 지난 뒤의 수다.

## 1. 파일

| 파일 | 내용 |
|------|------|
| `src/lib/examStudy/families/high/common1/matrices/x401.ts` | HC10401 늘린 유형 16개(`more`) · 늘리지 않은 유형과 까닭(`SKIP`) |
| `…/matrices/x401extra.ts` | HC10401 새 구조 8개 |
| `…/matrices/x402.ts` | HC10402 늘린 유형 9개 · `SKIP` |
| `…/matrices/x402extra.ts` | HC10402 새 구조 1개 |
| `…/matrices/xkit.ts` | 두 차시가 같이 쓰는 도구(새 파일 — 공용 틀이 아니라 행렬 폴더 안): 겹침 열쇠 `bag` · `signed`, 변조 미리 보기 `steady`, 보기 짝 거름 `signPair`, 정답 자리 `seats` |
| `src/__tests__/unit/highExpansionHC10401.test.ts` · `…HC10402.test.ts` | 차시 시험(칸 수 · 유형당 다섯 이하 · 깨진 조사 · 뒤 차시 도구 · 정답 번호 쏠림 · audit · 채점 기준) |
| `src/__tests__/unit/highExpansionMatrix.ts` | 두 차시 시험이 같이 부르는 검사 묶음 |
| `src/lib/examStudy/families/high/index.ts` | `x401` · `x402` 두 줄만 더함 |

공용 틀(`more.ts` · `spec.ts` · `family.ts`)은 고치지 않았다. `highExpansionMatrix.ts` 는 다른 트랙의 `highExpansionLesson.ts` 와
같은 일을 하지만, 그 파일이 이 가지에 없어 따로 두었다(병합 때 하나로 합칠 수 있다).

## 2. HC10401 행렬

### 2.1 칸마다의 수 (공개한 10 + 확장)

| | 객관식 | 단답형 | 서술형 |
|---|---|---|---|
| 기본 | 24 | 23 | 15 |
| 응용 | 19 | 20 | 20 |
| 심화하 | 20 | 15 | 20 |
| 심화중 | 15 | 15 | 15 |
| 심화상 | 14 | 14 | 14 |

합계 263(공개 150 + 확장 113).

### 2.2 새 구조 8개 (35문항)

| 키 | 칸 | 수 | 짜임 | 갈래 |
|----|----|----|------|------|
| positive-entries-count | 기본 객관식 | 4 | a_ij 식으로 만든 행렬의 양수 성분 개수 | 2×3 / 3×2 / 3×3 |
| remainder-entries-sum | 기본 단답형 | 5 | a_ij = (pi+qj)를 k로 나눈 나머지의 합 | k = 3 / 4 / 5 |
| equal-common-root | 응용 객관식 | 4 | 1×3 행렬의 같음 — 두 이차식의 공통근으로 x, 다음 y | 근의 부호 |
| tournament-wins | 응용 서술형 | 5 | 경기 결과 행렬에서 마주 보는 성분 · 행의 합으로 빈 성분 되찾기 | A가 C에게 이긴 횟수가 많음 / 적음 / 같음 |
| distance-matrix-cases | 심화중 서술형 | 5 | 수직선 위 세 점의 거리 행렬, 성분의 합으로 t의 경우 나누기 | 두 값의 부호 |
| entry-difference-count | 심화상 단답형 | 4 | 성분이 {1..n}인 2×2 행렬 가운데 a11+a22 = a12+a21+c, a11<a12 인 개수 | c 양수 / 음수 |
| positive-count-parameter | 심화상 객관식 | 4 | 양수인 성분이 꼭 N개인 모든 정수 k의 합 | 아래 끝 값이 정수 / 위 끝 값만 정수 |
| equal-abs-sum-cases | 심화상 서술형 | 4 | (|x|+|y|, x−y) = (p, q) — 부호 넷의 경우, 둘은 버림 | x−y 양수 / 음수 |

### 2.3 늘린 공개 유형 16개 (78문항)

entries-by-position 5 · matrix-from-formula 5 · piecewise-entries-sum 5 · table-with-swapped-roles 3 · equal-with-three-letters 5 ·
equal-quadratic-pick 5 · formula-with-unknowns 5 · absolute-entries-extremes 5 · equal-power-sums 5 · equal-absolute-cases 5 ·
real-root-count-entries 5 · equal-no-solution 5 · equal-difference-of-squares 5 · identity-coefficients 5 ·
equal-diagonal-natural-pairs 5 · absolute-entries-sum-parameter 5.

### 2.4 늘리지 않은 공개 유형 14개

`x401.ts` 의 `SKIP` 에 까닭과 함께 적었다. 그림이 있는 두 유형(roads-figure-matrix · roads-balanced-count)은 그림 없이 도는 변조
미리 보기를 쓸 수 없어서다. 나머지 열둘은 **고르기를 돌려 잰 까닭이 아니라 유형을 읽고 짐작한 까닭**이다(<보기> 참 · 거짓 맞추기,
상수만 다른 묶음, 변조에 둔감한 끝 값 등). 다음 판에서 고르기를 돌려 보면 바뀔 수 있다.

### 2.5 새 구조 후보와 버린 까닭

만든 8개 말고 검토한 후보다. 이 판에서는 후보마다 문항을 만들어 본 것이 아니라 **짜임을 따져 본 단계에서** 버린 것이 대부분이다.

| 후보 | 버린 까닭 |
|------|-----------|
| 성분이 이차식인 행렬의 같음에서 x²+y² 묻기 | 공개한 equal-power-sums 와 판단이 같다 |
| 행과 열을 바꾼 표 두 개의 같음 | 전치행렬(교육과정 밖)의 꼴이 된다 |
| 성분의 최댓값 · 최솟값의 자리 묻기 | 답이 자리(글)라 검산 · 변조 시험의 짝이 안 맞는다 |
| a_ij = |i−j| 꼴의 성분 합 | 상수만 다른 묶음 하나로 다섯을 넘는다 |
| 대칭 조건 a_ij = a_ji 로 미지수 구하기 | 공개한 symmetric-entry-range-extremes 와 겹친다 |
| 성분이 자연수인 행렬의 개수(합 고정) | 공개한 natural-entries-lattice-count 와 판단이 같다 |
| 1×n 행렬의 같음으로 등차수열 | 수열은 뒤 과목 |
| 행렬의 성분으로 이차방정식 근의 판별 | 공개한 real-root-count-entries 와 같다 |
| 세 점의 좌표 행렬의 성분 합 | 거리 행렬(distance-matrix-cases)보다 판단이 적다 |
| 성분 조건으로 정한 행렬의 개수를 행 · 열의 합으로 | 변조 미리 보기에서 행의 합 하나가 답을 정하지 않는 조건이 많았다(짐작) |
| 두 행렬의 같음에서 절댓값 두 개(|x|=a, |y|=b, x+y=c) | equal-abs-sum-cases 로 합쳤다 |
| 경기 결과 행렬에서 승률 묻기 | 분수 답 · 반올림이 생겨 단답형 채점이 흔들린다 |
| 성분이 나머지인 행렬의 양수 개수 | remainder-entries-sum 과 판단이 같다 |
| 행렬의 같음에서 연립이차방정식 | 공개한 equal-quadratic-pick · equal-common-root 와 겹친다 |
| 거리 행렬에서 성분의 최솟값 | 답이 t에 무관한 조건이 많다(«숫자와 무관한 답» 금지) |
| 성분의 부호 표(+, −)로 a_ij 식의 계수 범위 | 답이 범위(부등식)라 객관식 보기 짝이 약하다 |
| 행렬의 성분 합이 같도록 하는 순서쌍의 개수 | 공개한 equal-pair-sums-count 와 같다 |
| 가위바위보 결과 행렬(비김 포함) | 비김이 들면 m_ij+m_ji 가 정해지지 않아 조건이 하나 더 필요 — 발문이 길어 심화하 몫이 아니다 |
| 성분이 i, j의 최대공약수인 행렬 | 3×3 까지는 값이 너무 작아 실제 잘못의 값이 넷 다르지 않다 |
| 성분이 i^j 인 행렬 | 거듭제곱 표기가 HC10404 의 A^n 과 헷갈린다(뒤 차시 도구 검사에 걸림) |

## 3. HC10402 행렬의 덧셈, 뺄셈, 실수배

### 3.1 칸마다의 수 (공개한 10 + 확장)

| | 객관식 | 단답형 | 서술형 |
|---|---|---|---|
| 기본 | 15 | 15 | 10 |
| 응용 | 10 | 15 | 15 |
| 심화하 | 10 | 14 | 10 |
| 심화중 | 15 | 20 | 10 |
| 심화상 | 10 | 15 | 15 |

합계 199(공개 150 + 확장 49). **비어 있는 칸(공개한 10만 있음): 기본 서술 · 응용 객관 · 심화하 객관 · 심화하 서술 · 심화중 서술 ·
심화상 객관.** 지시서의 «심화중 · 심화상을 비우지 말 것»을 심화중 서술 · 심화상 객관에서 지키지 못했다.

### 3.2 새 구조 1개 (4문항)

| 키 | 칸 | 수 | 짜임 | 갈래 |
|----|----|----|------|------|
| three-scalars-combination | 심화하 단답형 | 4 | xA+yB+zC = D, 등식 넷 · 모르는 수 셋 — 셋으로 풀고 남은 하나로 확인 | 문자가 하나뿐인 등식이 있음 / 없음 |

열쇠가 |x|, |y|, |z|의 모임이라(이름 바꾸기 · 부호 바꾸기를 쌍둥이로 봄) 3,000 조건에서 넷이 남았다.

### 3.3 늘린 공개 유형 9개 (45문항)

combination-of-two 5 · scalars-combination 5 · two-equations-two-matrices 5 · two-entry-conditions 5 · largest-entry-minimum 5 ·
natural-split-count 5 · abs-equal-entries 5 · abs-sum-min 5 · integer-sq-min 5.

### 3.4 늘리지 않은 공개 유형 21개

`x402.ts` 의 `SKIP`. 고르기를 돌려 잰 것은 둘이다.

- **lattice-count**: 공개한 풀이가 «네 부등식은 x의 범위»라 네 성분 모두에 x가 있는 조건만 쓸 수 있는데, 그러면 갈래가 하나라
  `pickMore` 가 셋 이상을 고르지 못한다(정답 값마다 floor(count/3), 갈래마다 floor(count/2)).
  ⚠️ 공개한 판의 «y만의 부등식이 있음» 갈래에서도 같은 문장이 나온다 — y만 든 부등식은 x의 범위가 아니다. 공개 문항이라 고치지 않았다.
- **sq-sum-range-min**: 최솟값을 묻는 객관식이라 실제 잘못의 값이 대개 정답보다 커서 늘린 다섯 가운데 넷이 ②였다(공용 시험 «정답 번호
  셋 중 하나» 에 걸림). ②를 빼고 2만 조건을 보아도 셋뿐이었다.

나머지 열아홉은 **이번 판에서 손대지 못했다**(조건이 글 · 표 · <보기>로 주어져 수만 바꾸는 고르기를 쓰려면 유형을 더 읽어야 한다).

### 3.5 새 구조 후보와 버린 까닭

| 후보 | 버린 까닭 |
|------|-----------|
| kA+B 의 모든 성분이 양수인 정수 k의 개수(심화하 객관식) | **만들어 보기 전 따짐에서 버림**: 성분 넷 가운데 가장 센 끝 값만 답을 정해, 나머지 성분의 수를 바꾸어도 답이 같다(변조 미리 보기에 다 걸린다) |
| xA+yB 의 비대각 성분이 0, (1,1) 성분이 p 일 때 (2,2) 성분(심화하 서술형) | 비대각 두 조건 가운데 하나가 늘 다른 하나에서 나와 «쓰지 않는 조건»이 된다 |
| X+Y, X−kY 로 X의 성분이 모두 정수가 되는 k | 공개한 pair-system-statements · system-product-extreme 과 겹친다 |
| 세 실수배 계수(심화하 단답형) | **만듦** — three-scalars-combination |
| 세 실수배 계수의 객관식 판 | 실제 잘못(어느 등식을 빠뜨림 · 부호)의 값이 넷 다르게 나오는 조건을 이번에 짜지 못했다 |
| kA+B 의 성분의 절댓값의 합이 최소인 k | 공개한 abs-sum-min 과 같다 |
| 두 표의 합 행렬에서 가장 큰 성분의 뜻 | 공개한 club-two-terms 와 같다 |
| 가중 평균 kA+(1−k)B 의 등수 바뀜 | 공개한 weighted-scores · largest-entry-minimum 과 겹친다 |
| 2X − A = B + X 꼴에서 X의 성분 | 공개한 equation-entry-sum · bracket-equation 과 같다 |
| xA+yB = O 가 되는 (x, y) 가 무수히 많을 조건 | 공개한 zero-combination-letters · many-solutions-k 와 같다 |
| 실수배의 합으로 만든 행렬이 대칭 | 전치(교육과정 밖)로 읽히기 쉽다 |
| 성분 식 a_ij, b_ij 의 결합의 특정 성분이 최대인 자리 | 답이 자리(글) |
| A+tB 의 성분이 모두 정수가 되는 유리수 t | 답이 무한히 많다 |
| tA+(1−t)B 가 영행렬 | 두 행렬이 나란해야 해 조건이 손으로만 맞는다 |
| xA+yB 의 성분 가운데 0 의 개수 | 개수가 0~4로 좁아 실제 잘못의 값이 넷 다르지 않다 |
| 세 행렬의 결합으로 표의 값 올리기(가격 · 비율) | 공개한 price-rate-table 과 같다 |
| xA+yB+C 의 성분이 모두 양수인 자연수 순서쌍 | 공개한 lattice-count 와 같다 |
| (x²)A + (x)B = C 에서 x | 공개한 quadratic-scalar-common · common-root-param 과 겹친다 |
| 두 행렬의 차의 성분의 제곱의 합의 최솟값 | 공개한 sq-sum-range-min 과 같다 |
| 실수배의 합이 주어진 행렬이 되는 (x, y) 가 없을 조건 | 공개한 consistency-scalar 의 거꾸로 — 판단이 같다 |

## 4. 하지 못한 것

1. **HC10402 의 양** — 목표(차시당 550 상한)는 물론 HC10401 의 절반에도 못 미친다. 늘리지 못한 공개 유형 19개와 비어 있는 여섯 칸이 남았다.
2. HC10401 의 `SKIP` 열둘은 고르기를 돌려 확인하지 않은 짐작이다.
3. 새 구조마다 «후보 셋 이상을 만들어 보고 고른다»를 칸마다 하지 못했다. 위 후보 표는 대부분 짜임을 따져 본 단계에서 버린 것이다.
4. 공개한 lattice-count 의 «y만의 부등식이 있음» 갈래 풀이 문장(§3.4) — 공개 문항이라 보고만 한다.

## 5. 검사

| 검사 | HC10401 | HC10402 |
|------|---------|---------|
| 개발 검사(검산 · 변조 · 겹침 · 깨진 조사 · 뒤 차시 도구 · 표기 · realWrong · audit) | 문제 0 | 문제 0 |
| `vitest highExpansionHC1040x.test.ts` + `highExpansion.test.ts` (--maxWorkers=2) | 44 통과 | 세 파일 함께 53 통과 |
| `adoption/run.ts verify` | 통과(87 묶음 · 4,350 재생) | 통과(같은 수 — 공개 판 그대로) |
| 타입 검사 | 제 파일 오류 0 | 제 파일 오류 0 |

타입 검사에서 `src/lib/math-study/service.ts` 의 오류 21건(`homeworkId` · `homeworkDate` 가 Prisma 형에 없음)은 이 가지가 빌려 쓴
`node_modules`(다른 워크트리의 Prisma 클라이언트) 탓으로 보이며, 이 작업과 무관하다.

고친 것(공용 시험이 잡아 준 것):
- HC10401 객관식 7문항이 «부호만 다른 보기의 짝이 정답과 그 부호를 바꾼 값 하나뿐» 에 걸렸다 → 고르는 단계에서 거르는 `signPair`.
- HC10402 abs-equal-entries 가 정답 자리 두 곳뿐(②④②②④) · sq-sum-range-min 이 ②에 쏠림 → 앞의 것은 `seats` 로 자리를 나누었고,
  뒤의 것은 늘리지 않았다.

## 6. 읽은 문항

- HC10401: 새 구조 8개는 전부(35문항) 읽었다. 늘린 유형은 갈래마다 하나 이상(16유형 · 약 34문항).
  읽고 고친 것: tournament-wins 의 쌍둥이 열쇠(행의 합만 다른 조건을 같은 문항으로), «행과 열을 바꾼 오류»의 값이 경기 수로 있을 수
  있는 조건만, positive-count-parameter 의 오답 설명 «…사이의 정수 k를 더했다».
- HC10402: 새 구조 4문항 전부, 늘린 유형은 유형마다 첫 문항(9유형). 읽고 고친 것: lattice-count 가 2×3 으로 만들어져 공개한 2×2 의 풀이
  문장(«네 부등식»)과 어긋남 → 2×2 로 바꾼 뒤 늘리지 않기로(§3.4), combination-of-two 에 0이 셋인 행렬이 섞임 → 0이 둘 이상인 행렬을 거름.

## 7. 걸린 시간

HC10401 이 대부분이었다(새 구조 여덟과 고침 · 검사). HC10402 는 계정을 옮긴 뒤 이어서 했고, 시간이 모자라 늘린 유형 위주로 했다.
