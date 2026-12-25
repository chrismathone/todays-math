# HC20207 배수의 집합과 대칭차집합 — 인계 (2026-12-25)

가지 `chrismathone/bank-high-common2-base-20261224`(공통수학2 한 세션)이다. 폴더는 `src/lib/examStudy/families/high/common2/HC20207/`, 설계는
[`high-common2-hc20207-design-20261225.md`](high-common2-hc20207-design-20261225.md)(29유형)다. 공용 파일은 고치지 않았다(M3 가 `../HC20205/boxes` 를 가져다 쓴다).

## 1. 지금 문항 — 29유형 245문항(차시 검사 흠 없음 · 2026-12-25 닫음 · 독립 검토 전)

- 앞 52문항(B1 ~ B6 · 처음 기준선)은 글자까지 그대로다(행 덤프 맞대기 «같음 52 · 바뀜 0 · 빠짐 0»).
- `highCourseItems` 의 HC20207 시험 14개를 통과한다. 첫 시험(«범위»)이 차시 전체를 지으므로 유형마다 `each` · `test` 를 빠르게 둔다(M1 이 54초 걸려 고친 적 있다).
- 서술형 여섯의 풀이 높이: B5 165.1 · A7 138.4 · H4 159.9 · M1 150.2 · M6 170.7 · T2 195.8mm(모두 228.6mm 안).

| 유형 | 파일 | 문항 | 설계와 다른 것 · 비고 |
|---|---|---|---|
| B1 기객 | `multiple-cap-lcm.ts` | 10 | |
| B2 기단 | `divisor-cap-gcd.ts` | 10 | |
| B3 기객 | `symdiff-roster.ts` | 10 | |
| B4 기단 · 벤 | `symdiff-venn-sum.ts` | 10 | |
| B5 기서 | `multiple-ops-explain.ts` | 7 | |
| B6 기객 · 벤 | `symdiff-shade-expression.ts` | 5 | 빗금 꼴이 적어 다섯 |
| A1 응단 | `cap-subset-count.ts` | 7 | |
| A2 응단 | `union-in-multiple.ts` | 6 | |
| A3 응객 | `divisor-multiple-mix.ts` | 10 | 묶음을 X 가 아니라 D 로 |
| A4 응객 | `symdiff-letter.ts` | 8 | |
| A5 응단 | `symdiff-union-interval.ts` | 10 | 답은 자연수의 개수 |
| A6 응단 | `finite-three-multiples.ts` | 10 | |
| A7 응서 | `new-operation-explain.ts` | 10 | 연산 하나를 두 번 쓴다 |
| H1 심하단 | `lcm-partner-count.ts` | 10 | |
| H2 심하단 | `gcd-partner-count.ts` | 10 | |
| H3 심하객 | `sandwich-multiple.ts` | 10 | 묶음 U 하나 · ⑤ 정답 면제(총괄) |
| H4 심하서 | `symdiff-letters-cases.ts` | 5 | 갈래 하나라 절반에서 멈춤 |
| H5 심하단 | `symdiff-subset-count.ts` | 9 | `idle`(원소를 같은 칸의 다른 수로 바꾸어도 개수가 같다) |
| H6 심하객 · 벤 | `three-symdiff.ts` | 5 | 칸마다 한 자리 수 하나 · 밖의 칸은 열쇠에서 뺌 |
| M1 심중서 | `symdiff-two-conditions.ts` | 5 | 갈래 하나라 절반 |
| M2 심중단 | `multiple-symdiff-finite.ts` | 10 | |
| M3 심중객 | `new-operation-properties.ts` | 8 | 참인 것이 하나뿐인 셋이 둘뿐이라 ③ 정답 0 · «ㄴ, ㄷ» 꼴 뺌 |
| M4 심중단 | `symdiff-size-count.ts` | 7 | `idle` |
| M5 심중객 | `gcd-lcm-mixed.ts` | 10 | 큰 쪽 오답 둘을 더함(«이고 → 또는» · 첫 조건을 빠뜨림) |
| M6 심중서 | `symdiff-interval-explain.ts` | 10 | 발문에 A∩B≠∅ 를 더함(서로소인 두 구간도 맞아 답이 둘이었다) |
| T1 심상단 | `gcd-lcm-pairs.ts` | 10 | 묶음 M 하나 |
| T2 심상서 | `three-symdiff-letters.ts` | 5 | 갈래 하나(경우 1 의 값을 버리는 쪽은 오류가 정답과 같아 걸러진다)라 절반 |
| T3 심상객 | `new-operation-three.ts` | 8 | 연산 넷 × 괄호 둘에서 멈춤 — (X∪Y)ᶜ 는 서로 다른 오답이 넷이 안 된다 |
| T4 심상단 | `symdiff-pair-count.ts` | 10 | `idle`(A, B 의 원소) |

묶음의 문항 수(40 이하): X 36(H5 · M4 · M5 · T4) · M · D · S · L · I · N · E · F · U 모두 40 아래.

## 2. 커밋(이 가지)

기본 · 응용 B1 ~ A7(…ea8daf789) · H1 90d58a6a7 · H2 e4c3cb8d1 · H3 268cd8dd3 · H4 a51847345 · H5 887cc7f95 · H6 10d324b6a ·
M1 ~ M4 2e710e179 · M1 속도 8f12f4771 · M5 · M6 4e3b0178f · T1 c2474ae43 · T2 eb74e0e81 · T3 · T4 d86730f0b.

## 3. 다음

- 독립 검토: 닫을 때 새 193문항(B1 ~ B6 뒤)을 모아 한 번에 받는다(총괄 지시).
- 판단이 같은 문항으로 열을 채우지 않았다 — 다섯 · 일곱 · 여덟에서 멈춘 유형은 위 표의 까닭 그대로 둔다.

## 4. 총괄 지시에서 지킬 것(이 차시에 받은 기준)
- 개수는 원소를 늘어놓아 세는 것만 쓴다. n(A∪B)=n(A)+n(B)−n(A∩B) 와 겹친 경우를 빼고 더하는 셈은 HC20208 의 몫이다. 명제와 조건도 쓰지 않는다.
- «최대공약수», «최소공배수»로 쓰고 약자는 쓰지 않는다. Aₖ, Bₖ, △ 는 발문에서 정의한 뒤에 쓴다.
- 흔한 실수는 함수로 끝까지 적용해 거르고, 문항마다 정답과 다른 답이 나오게 한다. 서로소인 쌍은 쓰지 않는다.
- 여집합을 씌운 것, 두 집합을 맞바꾼 것, 합집합과 교집합을 맞바꾼 것, 이름만 바꾼 것, 상수배한 것은 같은 문항으로 본다.
- 모르는 집합을 공집합으로 놓아 끝나는 지름길은 단답형의 절반까지만 둔다. 객관식은 그렇게 해도 보기가 둘 이상 남아야 한다.
- 심화하 이상은 판단 둘을 파일 머리에 적는다. 서술형은 228.6mm 안으로 짓는다.
- <보기> 오답 설명에는 그 번호가 되는 잘못을 모두 적는다. 기준 4 와 답에서 두 번 깎지 않는다. 만점 문장에 까닭을 넣는다.

## 5. 주의할 점
- 갈래가 하나인 유형은 다섯 문항에서 멈춘다(고르는 쪽이 갈래 하나에서 절반까지만 뽑는다).
- 원소나열 바로 뒤의 조사(«…\}$가»)는 정하지 못해 던진다 — 글을 바꾼다. «$A_{k}=\{x\mid …\}$라» 꼴도 같다.
- 객관식 수 보기의 정답 번호는 `pickAt(목록, 정답, 씨앗)`으로 흩는다.
- `audit` 은 고르기 전에 후보를 버린다 — 보기에서 빼는 오답(정답과 같은 것)까지 «흠»으로 보면 후보가 거의 다 빠진다(T3 에서 68 → 2).
- 세 원의 칸에는 한 자리 수 하나만 들어간다(HC20201 선례).
- 이 맥의 node_modules 는 함께 쓰므로 prisma generate, npm install, npm ci 를 돌리지 않는다. 무거운 검사는 하나씩 돌린다.
