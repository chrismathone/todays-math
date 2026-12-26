# HC20203 집합 사이의 포함관계 — 인계 (2026-12-25)

가지 `chrismathone/bank-high-common2-hc20203-20261224` · 끝 커밋 `3086355b4`. 폴더 `src/lib/examStudy/families/high/common2/HC20203/`.

## 지금 상태
- 28유형 205문항이다. 차시 검사에서 흠이 없고, `highCourseItems` 의 HC20203 시험을 통과한다.
- 서술형 49문항은 모두 별책 높이 228.6mm 안이다. 가장 큰 것은 roots-in-interval-subset 226.7mm, equal-solution-sets 222mm 다.
- 열 문항이 못 되는 유형이 있다(count-subsets 8, interval-subset 6, subset-letter 7, equal-sets-cases 6, roots-in-interval-subset 3 등). 서로 다른 꼴이 모자라 채우지 않았다.

## 총괄 재검토(fix203b) — 모두 반영했다
번호는 재검토 발문 번호다. 유형 대응은 208~215 roots-in-interval-subset, 201~207 equal-solution-sets, 162~171 subsets-even-sum, 172~181 nested-pairs-count, 153~161 min-max-subsets, 143~152 abs-interval-subset, 125~134 equal-sets-cases, 115~124 sum-of-subset-sums, 40~48 include-exclude-explain, 1~10 element-or-subset.
1. 근 문항의 겹침: x 와 a 를 함께 옮긴 것, 좌우를 뒤집은 것, 답에 쓰이지 않는 B 의 끝만 다른 것을 하나로 보는 열쇠를 넣었다(`shapeT6`). 8문항이 3꼴로 줄었다.
2. abs-interval: 열쇠를 B 의 길이와 등호로 했다. 3. min-max: 열쇠를 짝마다의 (가장 큰 원소 − 가장 작은 원소) 목록으로 했다.
4. equal-sets-cases: 버리는 후보만 다른 짝을 같은 문항으로 보아 10문항이 6문항이 되었다. 11. «a(a+1)=0» 차례도 고쳤다.
5. subsets-even-sum: 빼는 풀이는 «빼는 쪽을 모두 바르게 세면 세는 기준을 모두 만족하고, 하나를 빠뜨리거나 틀릴 때마다 1점씩 덜 준다»로 했다.
6. equal-solution-sets: a=b 를 먼저 나누는 풀이를 기준 2, 3, 4 의 허용 풀이에 넣고, 기준 2 의 증거에 «a 마다 b 의 값»을 넣었다. 격자점 풀이는 뺐다.
7. 근 문항의 기준 1 에 판별식의 식, 기준 2 에 세 조건을 보는 까닭, 기준 3 에 두 끝의 함숫값의 부등식을 되돌렸다. 정수를 넣는 풀이는 기준 2, 4 에도 허용했다.
8. include-exclude: 기준 2 의 부분 점수를 «넣는 것으로 정해진다고 썼으나 어느 원소인지 적지 않았다»로 했다.
9. element-or-subset: 3번과 9번의 정답을 집합인 원소의 ∈, 또는 공집합을 원소로 갖는 집합의 ⊂ 로 했다. **5번 대신 9번**이다. 5번의 집합 {2, {1}, {2, 3}} 은 어느 어려운 문장을 정답으로 해도 수 하나를 1 키우면 같은 수의 집합이 되어 변조 시험을 못 지난다. 총괄에게 알릴 것.
10. sum-of-subset-sums: 117, 119 의 집합을 원소 일곱으로 늘렸다. 12. nested-pairs: X≠∅, Y≠A (, X≠Y) 꼴의 해설을 «모두 있는 원소의 개수 k»로 경우를 나누어 세는 셈으로 바꾸었다. 겹친 경우를 빼고 더하는 셈은 쓰지 않는다.

**남은 것**: 바뀐 문항의 독립 재검토가 아직 없다. 3086355b4 이전 판과 맞대어 바뀐 번호를 총괄에게 알리는 일도 아직 하지 않았다.

## 주의할 점
- 겹침 열쇠를 넓히면 고르는 차례가 흔들려 다른 문항까지 바뀐다. 고친 뒤에는 앞 판의 행(draft-rows)과 유형마다 맞대어, 적히지 않은 문항이 글자까지 그대로인지 본다.
- 해설 문장을 «…라 하자.»로 끝내면 «단계 번호» 검사에 걸린다. 채점 기준 글의 숫자는 `$1$점`처럼 수식에 넣는다.
- 서술형 높이는 `scripts/qa/high-items/solution-heights.ts`(추적하지 않는 도구)로 잰다.
