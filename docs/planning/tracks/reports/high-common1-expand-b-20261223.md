# 고등 공통수학1 확장 판 x1 — HC10104 · HC10105 · HC10106 (작업자 b, 2026-12-23 ~ 24)

가지 `chrismathone/bank-high-common1-expand-20261223`. 운영 DB 쓰기 · main 푸시 · 채택 명부 커밋은 하지 않았다.
공개한 문항의 글 · 지문 · 판 번호는 그대로다 — `adoption/run.ts verify` 가 매번
`manifestSha b2426755…1046 · batches 78 · replayed 3900` 이었다.

## 1. 차시별 결과

| 차시 | 마지막 커밋 | 공개 | 늘린 판 | 비고 |
|---|---|---|---|---|
| HC10104 | `89047474a` · `2f20cc634` | 150 | 177 | 늘리지 않음 7유형(아래) |
| HC10105 | `080aab30f` | 150 | 186 | 검토한 조건만 고른다(`x05reviewed.ts`) |
| HC10106 | `0b519847c` | 150 | 136 | 공개 30유형 가운데 27개 · 새 구조 없음 |

### HC10104 (곱셈 공식의 변형)
- 차시 전체 «같은 수» 열쇠(배수 · 부호 · 같은 수 더하기 · 맞바꿈, 공개 문항 포함)로 거른다.
- 늘리지 않음: volume-gap · cubes-of-two-fractions · right-triangle · cubes-with-sign · fifth · reciprocal-cube-gap ·
  integer-reciprocal(열쇠를 넣으면 남는 조건이 공개와 겹치거나 판단이 하나뿐).
- 마지막 고침: 부호 짝 · 조건으로 부호가 정해지는 보기 · 99~101 크기 조건 · 오답 설명대로 다시 계산한 값.

### HC10105 (다항식의 나눗셈)
- 열쇠: `division(B, Q, R)`(평행이동 · x→−x · 상수배 · 맞바꿈에 그대로) · `remainders` · 이번에 `cr:`(나누는 식이
  같고 나누어지는 식의 상수항만 다름) · `dq:`(답 B 가 같고 몫만 상수배)를 더했다.
- 마지막 고침(080aab30f): x³−19x+1 · x³−7x−3 두 문항 뺌. 3(x+1)B−1 은 같은 갈래의 검토받은 조건
  x²+3x+5 · x+1 · 7 로 바꿈 — 빼기만 하면 갈래 상한(절반)이 줄어 다른 문항까지 빠진다.
  remainder-by-square-of-quadratic 네 문항은 심화하 → 응용. 채점 기준 일곱 곳.
- 순서쌍 셋 «하나나 둘만 찾았다»는 답이 셋인 x³−21x−20 에 넣었다(검토 번호 173 은 답이 하나인 문항이었다).
- 모자란 칸: 심화중 · 심화상 새 구조가 없다.

### HC10106 (조립제법)
- 유형마다 다섯(판단이 같은 묶음은 늘린 것 다섯까지). exact-twice-by-the-same-divisor 는 하나 —
  배수 발문 열쇠 · 갈래 상한 · 같은 답 상한이 겹쳐 더 고를 조건이 없다.
- 늘리지 않음:
  - why-the-table-works — 발문 자체가 계수 비교(항등식, HC10107)를 요구한다.
  - integer-value-by-two-divisions — 공개 판의 «있음» 갈래가 넷이라 상한에 걸리고, «모두 맞음»은
    «거꾸로 확인하지 않음»의 값이 정답과 같아 보기를 지을 수 없다.
- 공개 판의 흠을 늘린 판에서는 고쳤다(공개 글은 그대로): dividend-from-two-rows 넷째 오답이 언제나 첫째와 같음 ·
  least-coefficient · exact-twice 의 빈 오답 설명 · 차수로 지울 수 있는 보기 · 나머지정리 · 인수정리 ·
  계수 비교 대안 · 정답에 이르는 «쓰지 않았다» 오류.
- 칸: 심화상 객관식 11 · 응용 서술형 15 · 나머지 20.
- 답이 c · k · s 에 기대지 않는 유형이 있다(sum-of-quotient-coefficients · value-near-hundred) — 총괄 기준 4
  «조건 하나를 빼도 답이 정해지면 걷는다»에 걸리는지 검토가 필요하다.

## 2. 공용 틀에 더한 것(뜻은 바꾸지 않음)
- `spec.ts` · `more.ts`: FILLED 표지 · Marked after · More.same · roots · lessonSame · count 0 · pickAs ·
  Taken.clone · realWrong 의 채움 거절(HC10104 때). HC10105 · HC10106 에서는 틀을 고치지 않았다.
- `same.ts`: 평행이동 열쇠(HC10105).

## 3. 보고만 하는 것(고치지 않음)
- HC10101 ~ HC10103 늘린 판은 유형마다 9문항이고 `same:` 열쇠가 없다(x04 부터 있음). 총괄의 새 기준
  1 · 2(판단 묶음 다섯 · 공개 포함 평행이동 · 부호 · 배수 열쇠)로 다시 걸러 보지 않았다.
- 공개 p05 의 `make` 글의 흠: remainder-by-quadratic 부호 오답 · divisor-from-quotient B±R 오답 ·
  quadratic-divisors r² · 2r 오답 · two-divisions 채점 오류가 정답에 이름 · square-values 의 거짓 «양수» ·
  dividend-from-quotient 차수로 지울 보기. 늘린 판에서는 patch 로 고쳤다.
- 공개 p06 도 위 HC10106 의 흠이 공개 문항에 그대로 있다.

## 4. 검사
- 관련 시험: highExpansion 34 · highEquationItems 10 · highItems 33 · highQuadraticItems 22 ·
  highReasoningRegistry 5 · highRootItems 13 — 모두 통과(파일 하나씩, maxWorkers 1).
- TS7 타입 검사: 새 오류 없음.
- HC10105 마지막 고침은 고치기 전 · 뒤 덤프를 (유형, 조건)으로 맞대어, 요청한 문항 밖의 글이 바뀌지 않았음을 봤다.
