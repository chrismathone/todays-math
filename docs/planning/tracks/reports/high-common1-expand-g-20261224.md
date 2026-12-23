# 공통수학1 확장 판 x1 — HC10206 ~ HC10208 (확장 g, 2026-12-24)

가지 `BIGSHOL/bank-high-common1-expand-g-20261224`(`chrismathone/bank-high-common1-expand-20261223`에서 만듦).
운영 DB 쓰기, main 푸시, 채택 명부와 `highItemEntries.json` 커밋, 유료 API, Codex, 하위 에이전트는 쓰지 않았다.
공용 틀(`more.ts` · `spec.ts` · `family.ts`)은 고치지 않았다. 공용 등록 파일 `high/index.ts`에는 맡은 차시의 줄
(`e06` · `r07` · `r08`)만 더했다.

## 1. 결과

| 차시 | 공개 | 확장 | 합 | 늘린 공개 유형 | 새 구조 | 커밋 |
| ---- | ---- | ---- | -- | -------------- | ------- | ---- |
| HC10206 | 150 | 123 | 273 | 23 | 8 | `70387167b` |
| HC10207 | 150 | 34 | 184 | 6 | 1 | `38106d377` |
| HC10208 | 150 | 7 | 157 | 1 | 1 | 이 보고서와 같은 커밋 |
| 합 | 450 | **164** | 614 | 30 | 10 | |

목표(차시마다 15칸 · 평균 37~38)는 상한이고 채울 수가 아니다. 총괄의 새 기준(상수만 다른 묶음은 다섯까지,
배수 · 부호 · 평행이동으로 같아지면 뺌, 발문 변조가 통과하면 뺌)을 먼저 지켰고, 그 때문에 HC10207 · HC10208은
목표에 크게 못 미친다(4 · 5절에 까닭).

### 칸마다의 문항 수(공개 + 확장)

| 난이도 | HC10206 객 · 단 · 서 | HC10207 객 · 단 · 서 | HC10208 객 · 단 · 서 |
| ------ | -------------------- | -------------------- | -------------------- |
| 기본 | 22 · 22 · 20 | 10 · 15 · 20 | 10 · 13 · 10 |
| 응용 | 15 · 24 · 18 | 10 · 20 · 15 | 10 · 14 · 10 |
| 심화하 | 17 · 22 · 18 | 10 · 14 · 10 | 10 · 10 · 10 |
| 심화중 | 11 · 20 · 19 | 10 · 10 · 10 | 10 · 10 · 10 |
| 심화상 | 10 · 15 · 20 | 10 · 10 · 10 | 10 · 10 · 10 |

시험 `highExpansionG06/G07/G08.test.ts`가 이 표를 지킨다(바꾸면 함께 고친다).

## 2. 공통 설계

- 차시 전체 «같은 수» 열쇠(`More.same`)
  - HC10206: `equations/xgkit.ts`의 `qkey`(이차식의 두 근에서 배수 · x→−x를 지운 것)
  - HC10207: `roots/x07.ts`의 `absKey`(실근과 버린 값의 목록에서 배수 · 부호를 지운 것). `|x²−m|=k`만 x²이 가질
    두 값의 비로 견준다 — 실근이 ±√u뿐이라 실근으로 견주면 «한쪽에서 실근 없음»이 모두 같은 열쇠가 된다.
  - HC10208: 유형마다 답에 쓰이는 두 수(중근과 이차항의 계수, 중근을 만드는 두 k)
- 평행이동(x→x+h, x→a−x)은 유형마다 `twin`이 막는다(평행이동에 변하지 않는 값만 열쇠에 넣는다).
- 차시 시험은 공용 도우미 `src/__tests__/unit/highExpansionLesson.ts` 하나를 세 파일이 부른다:
  칸 수 · 유형마다 다섯 이하 · 깨진 조사와 어미(«방향를» · «다이므로» · «없다로 답» …) · 뒤 차시 도구 ·
  객관식 정답 번호(공개 포함 한 번호가 셋 중 하나 이하) · 오답 설명대로 다시 센 값(`audit`) · 서술형 채점 기준
  (부분 점수 ≠ 만점 줄, 대안 · 오류 ≠ 부분 점수의 조건).

## 3. HC10206 이차방정식

### 새 구조 여덟(각 4문항, 32)

| 키 | 칸 | 판단 |
| -- | -- | ---- |
| keep-common-factor | 기본 객관식 | 공통 인수로 나누면 근을 잃음 · 5−x=−(x−5) |
| square-equals-square | 기본 단답형 | A²=B²를 (A−B)(A+B)=0으로 · x의 계수가 같으면 근 하나 |
| fraction-coefficients-by-formula | 기본 서술형 | 분모의 최소공배수를 곱한 뒤 근의 공식 · 근호 정리 |
| substitute-linear-expression | 응용 객관식 | 일차식 치환 후 x로 되돌림 · 묻는 값은 a+b(근을 보기로 두면 대입만으로 정답이 남는다) |
| root-given-as-quotient-or-power | 응용 단답형 | 복소수의 나눗셈 · 곱으로 주어진 근 → 실수부분 · 허수부분 |
| value-at-imaginary-root | 심화하 객관식 | α²=−bα−c로 차수를 낮춤(√m 허근) |
| rationalize-irrational-root | 심화하 단답형 | 무리수 계수의 근의 공식 · 유리화 |
| imaginary-root-with-one-known-part | 심화중 서술형 | 허수부분(√W)만 앎 → k 둘 / 실수부분만 앎 → k 하나, 허근이 실제로 있음을 확인 |

### 늘린 공개 유형(23, 91문항)

다섯: root-with-positive-imaginary-part, other-root-from-one-root, solve-by-completing-square, real-coefficients-from-complex-root,
chosen-root-shared-with-another, parameter-keeping-equation-quadratic, real-root-with-complex-coefficients, single-common-root,
roots-from-two-misread-equations, roots-of-reversed-coefficients, root-independent-of-parameter, common-imaginary-root,
always-imaginary-with-least-part, integer-root-with-integer-parameter · 셋: equation-having-given-root, squares-of-two-imaginary-roots,
reciprocal-sums-from-equation, product-of-expressions-at-both-roots, count-constants-with-integer-parts, rectangle-with-perimeter-and-area ·
하나: verify-root-and-find-other, rearranged-equation-parts, difference-of-factored-roots.

셋 이하인 것은 새 구조가 같은 허근의 «같은 수» 열쇠를 먼저 가져갔거나(차시 전체 열쇠), 아래 흠을 거르고 남은 것이다.

### 늘리지 않는 공개 유형과 까닭(`x06.ts` 머리 주석)

- irrational-leading-coefficient: (√m−k)(√m+k)=1인 m이 좁고 공개한 넷이 이미 썼다.
- judge-statements-on-roots: 조건이 <보기> 묶음의 차례뿐이다.
- powers-of-imaginary-root · count-natural-coefficient-pairs · telescoping-over-equations: 조건이 범위의 끝 하나뿐(상수만 다름).
- real-cube-of-imaginary-root: 늘린 조건마다 정답이 발문의 수와 같다(`echoes`). **공개한 판도 같은 흠 — 보고만 한다.**
- prove-conjugate-is-root: 증명하라는 발문에 증명을 보는 채점 기준이 없다. **공개한 판의 흠 — 보고만 한다.**

### 이번에 찾아 고친 흠

- 발문 변조가 통과: s+t·iⁿ 꼴의 근은 t의 부호를 바꾸면 켤레복소수라 a, b가 같다 → 곱의 꼴 (x1+x2·i)(e+i)로 바꿈.
  count-constants의 끝 수 N(45 → 46에도 개수가 같음) → N+1에서 개수가 바뀌는 N만. always-imaginary에서 최소일 때
  실수부분이 0이면 일차항의 부호를 바꾸어도 두 근이 같음 → 거름.
- «같은 수» 열쇠가 한 조건 안에서 겹침(k의 두 값이 부호만 다름) → 한 번만 냄.
- 부호 짝 보기가 «정답과 그 부호» 하나뿐(difference-of-factored-roots) → 짝이 둘 이상인 조건만(하나 남음).
- 정답 번호 몰림(rearranged-equation-parts ③③③) → ①③⑤ 자리만, 한 문항.
- 표기: 양수 분수에 괄호 `+\left(\dfrac{7}{5}\right)`, 음의 일차 인수 `(-x-1)`, 분모 1과 음수 분모 `\dfrac{…}{1}` · `\dfrac{…}{-4}`.

### 못 찾은 조합(심화중 객관식 · 단답형, 심화상 세 칸)

후보와 버린 까닭: 다각형의 대각선(중학교 활용) · 사차식 치환(뒤 차시 고차방정식) · 허근을 갖는 정수 k의 개수
(HC10208 판별식) · ω 문제(고차방정식) · 켤레근을 쓰는 계수 결정(공개 유형과 같은 판단). 이 칸들은 공개한 판과 늘린
공개 유형만 있다.

## 4. HC10207 절댓값 기호를 포함한 방정식

- 새 구조 nested-absolute-product(심화하 단답형, 4): ||x−p|−q|=k — 바깥을 벗겨 안쪽이 가질 두 값을 구하고 음수인
  값은 버린다. 검산은 정수를 하나씩 넣어 등식을 확인한다(풀이 함수의 경우 나누기를 쓰지 않는다).
- 늘린 공개 유형(6, 각 5): linear-with-one-side-absolute, two-linear-absolutes-equal, absolute-of-square-minus-constant,
  sum-of-two-absolutes, shifted-square-substitution, x-times-absolute-x.
- 늘리지 않은 것과 까닭
  - square-equals-absolute-linear: x²−bx−c, x²+bx+c가 모두 정수근인 (b, c)가 b≤20에서 열 쌍뿐이고 공개한 다섯이
    그 가운데 있다. 범위를 넓히면 수가 커진다.
  - 공개한 객관식 다섯(product-of-two-solutions 등): 보기를 이웃한 수로 채워(`split`) 실제 잘못의 값 넷을 새로
    지어야 한다. 곱의 부호 오답은 «정답과 그 부호» 짝을 만들어 걷으면 보기가 모자란다.
  - 심화 유형 열여섯: 조건이 여럿에 얽혀(상수 범위 · 세 실근 · 근호의 부호 조건) 늘릴 조건을 다시 세워야 했고,
    시간 안에 하지 못했다.
- 새 구조 후보로 본 것: |x−a|=|2x−b|(공개 two-linear와 같은 판단) · |x²−px|=qx(공개 three-roots와 같음) ·
  |x−p|=ax+q의 변형(공개 linear-with-one-side와 같음).

## 5. HC10208 판별식

- 판별식은 b²으로만 b를 보므로, 답이 판별식의 부호나 경계만으로 정해지는 유형은 b의 부호를 바꾼 발문이 같은 답을
  낸다. 발문 변조 시험이 이것을 «변조를 통과시킴»으로 막는다. 그래서 답에 근 자체가 들어가는 것만 늘렸다.
- 새 구조 larger-of-two-double-roots(응용 단답형, 4): x²−2kx+(qk+p)=0이 중근을 갖게 하는 k가 둘일 때 두 중근
  가운데 큰 것. q=0(두 k가 부호만 다름)은 뺀다.
- 늘린 공개 유형 constant-plus-double-root(기본 단답형, 3).
- 늘리지 않은 것과 까닭: three-cases-of-constant · count-natural-constants-by-kind · real-and-imaginary-together
  (b의 부호를 바꿔도 답이 같다) · rearrange-then-classify(답이 근의 종류 셋 가운데 하나라 수 하나를 바꿔도 답이
  같은 일이 잦다) · 객관식(보기를 다시 지어야 함) · 심화 유형(시간).

## 6. 확인

- 시험(관련 시험만 — 전체 시험은 돌리지 않았다)
  - HC10206 커밋 전: `highExpansion.test.ts` + `highExpansionG06.test.ts` 40 통과.
  - HC10207 · HC10208: `highExpansion.test.ts` + `highExpansionG07.test.ts` + `highExpansionG08.test.ts` 51 통과
    (공통 시험의 독립 검산 · 발문 변조 · 겹침 · 부호 짝 · 정답 자리 · «같은 수» 열쇠가 세 차시 모두에 돈다).
- 처음 시험에서 걸린 것(모두 고침): 정답 번호 ③③③, 부호 짝 보기 하나, 발문 변조 통과 넷(3절), «같은 수» 열쇠가
  한 문항 안에서 겹침, 차시 시험의 정규식 오탐(«절댓값»이라는 낱말), 채점 기준 꼴을 잘못 읽은 시험.
- 타입 검사(`tsc --noEmit`): 오류 0(세 차시 모두 등록한 상태). 처음에는 자기 참조 spec(`audit`가 제 `make`를 부름)의
  타입 추론 오류, `wrongs`에 넘긴 `as HighCase`가 걸렸다 — spec에 `HighSpec`을 적고 `wrongs`의 인자를 좁혔다.
- `adoption/run.ts verify`: 명부 sha `b24267554061…c821046`, 78묶음, 3,900행 재생 — 공개 문항의 글 · 지문 · 판
  번호는 그대로다(HC10206 커밋 전, HC10208 커밋 전 두 번).
- 읽은 문항
  - HC10206: 새 구조 32 가운데 30(분수 계수는 둘), 늘린 유형은 갈래마다 첫 문항(23유형). 읽으며 표기 셋을 고쳤다.
  - HC10207: 새 구조 4 전부, 늘린 유형 6의 첫 문항. 해설에서 «x−p=−a 또는 x−p=a»의 차례를 근의 차례에 맞췄다.
  - HC10208: 7문항 전부.

## 7. 차시 시험의 짜임

- `src/__tests__/unit/highExpansionLesson.ts` — 차시 하나의 검사 묶음(`lessonChecks(차시, 칸 표, 뒤 차시 도구, 채점 기준 줄 수)`).
- `highExpansionG06.test.ts`(뒤 차시 도구: 판별식 · 근과 계수 · 절댓값 기호가 든 식), `highExpansionG07.test.ts`
  (판별식 · 근과 계수, 그리고 `absKey`가 배수 · 부호를 같게 보고 다른 실근은 다르게 보는지), `highExpansionG08.test.ts`
  (근과 계수 · 이차부등식). 공용 `highExpansion.test.ts`는 고치지 않았다.

## 8. 든 시간

이 대화(이어 받은 뒤)는 2026-12-24 02:20 무렵 ~ 04:20 무렵(KST). 그 앞의 HC10206 · HC10207 저작은 앞 대화에서
했다. 덤프 · 고르기 한 번에 4분 안팎, 관련 시험 한 번에 10분 안팎(다른 작업의 vitest와 기계를 나눠 씀)이 들었다.

## 9. 못 한 것

- HC10207 심화 유형 열여섯과 객관식 다섯, HC10208 유형 대부분을 늘리지 못했다(4 · 5절의 까닭).
- HC10206 심화중 객관식 · 단답형, 심화상 세 칸의 새 구조를 찾지 못했다(3절의 후보).
- 공개한 판의 흠 둘(real-cube-of-imaginary-root의 echo, prove-conjugate-is-root의 채점 기준)은 보고만 했다.
