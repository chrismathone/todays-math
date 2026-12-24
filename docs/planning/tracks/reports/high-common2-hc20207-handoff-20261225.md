# HC20207 배수의 집합과 대칭차집합 — 인계 (2026-12-25)

가지 `chrismathone/bank-high-common2-hc20207-20261225`(바탕 `origin/chrismathone/bank-high-common2-base-20261224`, 2eb8d4d29)이고, 끝 커밋은 이 문서의 커밋이다. 폴더는 `src/lib/examStudy/families/high/common2/HC20207/`, 설계는 `high-common2-hc20207-design-20261225.md`(5f3b51a8d, 29유형)다.

## 지금 상태 — 4유형 40문항(설계 29유형 가운데 기본 넷)
- 차시 검사에서 흠이 없고, `highCourseItems` 의 HC20207 시험을 통과한다. 린트도 깨끗하다.
- 바탕 파일:
  - `terms.ts` 는 핵심 개념 아홉이다. 공개 뒤에는 뒤에만 더한다.
  - `pre.ts` 는 중1 약수 m1-01-02-c5, 최대공약수 m1-01-03-c2·c3, 최소공배수 m1-01-04-c2·c3 과 HC10225·HC10226·HC10303·HC20203 의 개념 ID 다.
  - `sets.ts` 는 최대공약수, 최소공배수, 소인수분해와 그 TeX, 대칭차 `sym`, `pickAt` 이다.
- 지은 유형:
  - B1 multiple-cap-lcm(객관식): A_m∩A_n=A_k 인 k 를 고른다. 서로소인 쌍과 한쪽이 다른 쪽의 배수인 쌍은 뺐다. 상수배는 같은 문항으로 본다. 갈래는 최소공배수의 소인수 둘·셋이다.
  - B2 divisor-cap-gcd(단답형): B_m∩B_n 의 원소의 합이나 개수를 구한다. 열쇠는 최대공약수다.
  - B3 symdiff-roster(객관식): 발문에서 X△Y 를 정의하고 A△B 를 고른다. 오답은 A∩B, A∪B, A−B, B−A 다. 수 하나를 바꾸면 답이 바뀌어야 한다.
  - B4 symdiff-venn-sum(단답형·그림): A△B, (A△B)ᶜ, (A∪B)△B 의 칸에 든 원소의 합을 구한다.
- 짓다 만 파일은 없다.

## 아직 짓지 않은 유형(설계 3절 표 그대로)
- 기본: B5 multiple-ops-explain(서술형), B6 symdiff-shade-expression(객관식·그림 — HC20205 의 `region.ts` 를 이 폴더에 옮기고 △ 를 더해 쓴다)
- 응용: A1 cap-subset-count, A2 union-in-multiple, A3 divisor-multiple-mix, A4 symdiff-letter, A5 symdiff-union-interval, A6 finite-three-multiples, A7 new-operation-explain
- 심화하: H1 lcm-partner-count, H2 gcd-partner-count, H3 sandwich-multiple, H4 symdiff-letters-cases, H5 symdiff-subset-count, H6 three-symdiff
- 심화중: M1 symdiff-two-conditions, M2 multiple-symdiff-finite, M3 new-operation-properties, M4 symdiff-size-count, M5 gcd-lcm-mixed, M6 symdiff-interval-explain
- 심화상: T1 gcd-lcm-pairs, T2 three-symdiff-letters, T3 new-operation-three, T4 symdiff-pair-count
- 총괄은 설계 요지만 받았고(passive note), 아직 답이 없다.

## 총괄 지시에서 지킬 것(이 차시에 받은 기준)
- 개수는 원소를 늘어놓아 세는 것만 쓴다. n(A∪B)=n(A)+n(B)−n(A∩B) 와 겹친 경우를 빼고 더하는 셈은 HC20208 의 몫이다. 명제와 조건도 쓰지 않는다.
- «최대공약수», «최소공배수»로 쓰고 약자는 쓰지 않는다. Aₖ, Bₖ, △ 는 발문에서 정의한 뒤에 쓴다.
- 흔한 실수 다섯을 함수로 두어 거르고, 문항마다 정답과 다른 답이 나오게 한다.
  - 최소공배수 대신 곱을 쓴다.
  - 최대공약수와 최소공배수를 바꾼다.
  - 포함관계를 거꾸로 본다.
  - 대칭차에 교집합을 넣는다.
  - 한쪽 차집합만 본다.
  - 서로소인 쌍은 쓰지 않는다.
- 다음은 같은 문항으로 본다: 여집합을 씌운 것, 두 집합을 맞바꾼 것, 합집합과 교집합을 맞바꾼 것, 이름만 바꾼 것, 상수배한 것.
- 모르는 집합을 공집합으로 놓아 끝나는 지름길은 단답형의 절반까지만 둔다. 객관식은 그렇게 해도 보기가 둘 이상 남아야 한다.
- 심화하 이상은 판단 둘을 파일 머리에 한 줄로 적는다. 서술형은 228.6mm 안으로 짓는다.
- HC20202, HC20203 의 약수·배수 포함관계 문항과 판단이 같으면 두지 않는다.
- HC20205·HC20206 검토의 공통 흠도 처음부터 막는다.
  - 흔한 오류의 답은 실수를 끝까지 적용한 함수로 구한다.
  - <보기> 오답 설명에는 그 번호가 되는 잘못을 모두 적는다.
  - 기준 4 와 답에서 두 번 깎지 않는다.
  - 만점 문장에 까닭을 넣는다.

## 주의할 점
- 갈래가 하나인 유형은 다섯 문항에서 멈춘다. 고르는 쪽이 갈래 하나에서 절반까지만 뽑기 때문이라, 갈래를 둘 이상 둔다.
- «$A_{k}=\{x\mid …\}$라» 꼴은 조사를 정하지 못해 던진다. «k 의 배수 전체의 집합을 $A_{k}$라 하자»로 쓴다. 발문의 «합를» 같은 조사는 ASK 글에 붙여 둔다.
- 객관식 수 보기의 정답 번호는 `pickAt(목록, 정답, 씨앗)`으로 흩는다.
- 변조 시험은 수마다 1 을 키운다. 유한한 U 의 끝 n 을 키워도 답이 같은 조건은 `test` 에서 거른다.
- 이 맥의 node_modules 는 함께 쓰므로 prisma generate, npm install, npm ci 를 돌리지 않는다. 무거운 검사는 하나씩 돌린다.
