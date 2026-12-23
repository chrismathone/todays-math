# 공통수학1 확장 판 — HC10215 · HC10218 (갈래 j, 2026-12-24)

가지 `chrismathone/bank-high-common1-expand-j-20261224` · 커밋 `05f05f7e7`(HC10215) · `ae9c50db3`(HC10218) ·
시작 전 main 병합 `03b266166`. main 에는 밀지 않았다. 운영 DB · 채택 명부 · `highItemEntries.json` 은 건드리지 않았다.

## 요약

| 차시 | 공개 | 늘린 것 | 그 가운데 새 구조 | 합 |
|---|---:|---:|---:|---:|
| HC10215 삼차 · 사차방정식(2) | 150 | 143 | 53 (11유형) | 293 |
| HC10218 허근 ω의 성질 | 150 | 158 | 28 (6유형) | 308 |

목표(칸 평균 37~38)는 상한으로 읽었다. 두 차시 모두 평균 20 안팎에서 멈췄다 — 같은 판단을 다섯 넘게 늘리지 않고,
새 구조는 «주어진 것 → 묻는 것»이 공개한 유형과 다른 것만 들였다(아래 «못 한 것»).

## 칸마다의 수(공개 포함 · 겹침 열쇠 · 상한을 거친 뒤)

| 칸 | HC10215 | HC10218 |
|---|---:|---:|
| 기본 객관식 | 15 | 25 |
| 기본 단답형 | 20 | 20 |
| 기본 서술형 | 25 | 15 |
| 응용 객관식 | 21 | 20 |
| 응용 단답형 | 18 | 24 |
| 응용 서술형 | 25 | 20 |
| 심화하 객관식 | 16 | 25 |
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

새 구조(`common1/x15extra.ts`, 11유형 53문항):

| 유형 | 칸 | 수 |
|---|---|---:|
| real-root-square-sum-of-biquadratic | 기본 객관식 | 5 |
| imaginary-product-of-common-part-product | 기본 단답형 | 5 |
| all-roots-of-biquadratic | 기본 서술형 | 5 |
| imaginary-square-sum-of-four-factor-product | 응용 객관식 | 5 |
| distinct-real-root-count-of-common-part-quartic | 응용 단답형 | 3 (답이 개수라 같은 답 상한) |
| real-roots-of-four-factor-product | 응용 서술형 | 5 |
| coefficient-sum-of-biquadratic-from-imaginary-root | 심화하 객관식 | 5 |
| imaginary-product-from-given-root-of-common-part-quartic | 심화하 단답형 | 5 |
| remaining-real-roots-of-four-factor-product-with-given-root | 심화하 서술형 | 5 |
| smallest-integer-for-no-real-root-of-common-part-quartic | 심화중 객관식 | 5 |
| smallest-integer-for-no-real-root-of-symmetric-quartic | 심화중 단답형 | 5 |

늘린 공개 유형(`common1/x15.ts`, 22유형 90문항): 대부분 5, 다음은 적다 —
imaginary-part-of-root-by-square-difference 1 · real-root-sum-of-symmetric-quartic 1 ·
coefficient-total-when-real-root-equals-linear-coefficient 1 · coefficient-when-cube-of-imaginary-root-is-real 1 ·
largest-integer-for-four-distinct-real-roots-of-symmetric-quartic 1 (정답 자리 · 갈래 절반 · 공개 검산 속도).

늘리지 않은 공개 유형과 까닭은 `x15.ts` 머리 주석 «늘리지 않는 유형과 까닭»에 있다(공통부분 곱의 실근의 곱 ·
네 일차식 곱의 허근 곱 · 네 일차식 곱에서 실근의 곱 · 서로 다른 실근 넷/둘의 정수 개수 등 — 공개 검산이 k 를
전수로 돌려 20초 상한을 넘거나, 갈래 · 정답 자리가 공개 판에서 이미 막혀 있다).

## HC10218 — 유형별

새 구조(`common1/x18extra.ts`, 6유형 28문항):

| 유형 | 칸 | 수 | 판단 |
|---|---|---:|---|
| conjugate-and-root-power-sum-plus-constant | 기본 객관식 | 5 | ω̄=ω² 로 바꾼 뒤 나머지로 줄임 |
| count-where-conjugate-power-equals-next-power | 기본 단답형 | 5 | ω̄ⁿ=ωⁿ⁺¹ → ωⁿ=ω 의 개수 |
| product-of-power-polynomial-values-at-root-and-conjugate | 응용 단답형 | 4 | f(ω)=A+Bω, f(ω̄)=켤레 → A²−AB+B² |
| count-where-power-sum-for-minus-one-is-negative | 심화하 객관식 | 5 | x²−x+1 의 여섯 칸 표에서 음수 칸 세기 |
| weighted-sum-of-power-pairs-for-minus-one | 심화상 객관식 | 5 | 여섯 칸 묶음의 합 0 → 번호 앞부분이 지워짐 · 남는 항 |
| ordered-pairs-with-two-powers-summing-to-minus-one | 심화상 단답형 | 4 | 여섯 값을 a+bω 로 · ω 계수가 지워지는 짝만 |

갈래가 둘인 두 유형은 갈래마다 절반(둘)까지라 넷이다.

늘린 공개 유형(`common1/x18.ts`, 26유형 130문항): 모두 5. 객관식은 조건에 바라는 정답 자리를 붙여(`seated`)
그 자리에 놓이지 않으면 버리고, 개수 유형 셋은 끝 N 을 하나 늘려도 답이 같은 N 을 고르지 않는다(공개 검산이 끝 수를
중간값으로 보지 않아 변조 시험을 통과시키던 것).

늘리지 않은 공개 유형 넷(`x18.ts` 머리 주석): judge-signed-power-statements-and-identity-for-all-naturals(ㄱㄴㄷ 일곱
수가 묶여 있음) · sum-of-two-powers-for-cube-root-of-minus-one(값 다섯 가지뿐 · 같은 답 상한) ·
sum-of-powers-and-conjugate-powers-for-minus-one(공개 판이 한 갈래를 이미 절반까지 씀) ·
sum-of-even-powers-of-one-minus-root-and-conjugate(갈래 절반 · 지수 9 이상은 답이 수만 단위).

## 검사

| 검사 | 결과 |
|---|---|
| `highExpansion.test.ts`(공통: 발문 재검산 · 변조 · 겹침 · 갈래 절반 · 같은 답 삼분의 일 · 정답 자리 셋 · 부호 짝) + `highExpansionX15.test.ts` | 37/37 (HC10215 커밋 전) |
| `highExpansion.test.ts` + `highExpansionX18.test.ts` | 37/37 (HC10218 커밋 전) |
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
