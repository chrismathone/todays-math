# HC20201 집합의 뜻과 표현 — 인계 (2026-12-25)

가지 `BIGSHOL/bank-high-common2-hc20201-20204`. 코드는 `src/lib/examStudy/families/high/common2/HC20201/`,
시험은 `src/__tests__/unit/highSetsHC20201.test.ts`(11개). 설계는 `docs/planning/tracks/reports/high-common2-design-20201-20204.md`
(커밋 `c4b5602ee` 판 — 이 가지에는 없다, `git show c4b5602ee:<경로>` 로 읽는다) 3절과 8절.

## 지금 수

- `courseChecks.ts 공통수학2 HC20201`: **32유형 · 234문항 · 결함 없음**(바라는 수 300).
- 총괄이 «이 차시는 마감»으로 닫은 판은 `8917c8c96`. 그 뒤로 바뀐 것은 아래 높이 고침 하나뿐이다.
- 열에 못 미친 유형(유형 · 나온 수/바란 수): collection-is-a-set 6/7 · membership-true 5/10 · condition-to-roster-explain 7/10 ·
  powers-of-i-roster 2/8 · abs-values-set 5/10 · operation-set-explain 7/10 · integer-quotient-set 9/10 · two-membership-letter 7/10 ·
  venn-read-three-c 4/8 · product-set-with-letter 4/10 · closure-two-rules 9/10 · abs-inequality-roster 3/10 · periodic-complex-roster 3/6 ·
  element-sum-two-quadratics 2/8 · product-set-recover 6/8 · closure-cycles-proof 5/10 · closure-cycles-letter 3/10 · interval-roster-parameter 7/10.
  대부분 «같은 문항(평행이동 · 배수 · 부호 · 대칭)은 하나로 센다»와 갈래 · 같은 답 상한에 걸려 줄어든 것이다. 수를 채우려 같은 셈을 늘리지 않는다.

## 총괄의 고침

- 한 것 — **서술형 별책 높이 228.6mm**(msg_cbe6eff25ba9): 커밋 `cc4a6a4e5`. 고치기 전 HC20201 은 `8917c8c96` 과 글자까지 같았다.
  closure-cycles-letter 355.9 → 225.7mm(3문항) · closure-cycles-proof 330.3 → 224.2mm(5문항) · interval-roster-parameter 232.5 → 222.1mm(7문항).
  원소마다 따라가는 규칙 1/(1−x) 의 셈을 «1−x 의 역수» 꼴(겹친 분수 없이)로 배점 없는 줄에 모으고, 채점 줄에는 «세 번 만에 되돌아와 닫힌다»는
  까닭과 결론만 남겼다. 발문 · 수 · 정답 · 기준 수 · 배점은 그대로. 차시 서술형 67문항 모두 228.6mm 이하(가장 큰 것 closure-pairs-minimal 227.1mm —
  여유가 1.5mm 뿐이니 이 유형의 글을 늘리면 다시 잰다).
- 한 것 — 공집합 기호 뒤의 조사(msg_84e21c3c8476): 기반 `2eb8d4d29` 를 합쳤다(`821dabd3b`). 이 차시 행은 바뀐 것 0.
- 남은 것 — 이 세션이 받은 고침 가운데 남은 것은 없다.

## 설계에서 안 지은 것 · 짓다 만 파일

- 설계 8절에서 T4 gauss-values-set 는 뺐다(가우스 기호는 고등 전체에서 쓰지 않는다). 그 자리에 closure-cycles-letter 가 있다.
- 짓다 만 파일 없음.

## 주의할 점

- 별책 높이는 서술형의 채점 줄 만점 문장이 세 번(풀이 · 기준 머리 · 만점) 찍혀서 커진다. 겹친 분수(`\dfrac` 안의 `\dfrac`)가 든 줄은 높고,
  배점 없는 줄을 한 문단으로 합치면 문단 사이 여백이 줄어 크게 준다. 글을 줄여도 줄이 안 바뀌면 높이가 그대로다 — 재서 확인한다.
- 재는 도구는 커밋 `f78afc3b8` 의 `scripts/qa/high-items/solution-heights.ts`(추적하지 않는다). draft-rows 로 저장소 밖에 행을 뽑고
  `PER=1 npx tsx --conditions=react-server --tsconfig tsconfig.json scripts/qa/high-items/solution-heights.ts <행.json> <출력.json>` 의 `wide` 가 228.6 이하라야 한다.
- 채점 줄 i 에는 `check` 의 사실 묶음 i 의 값이 글로 있어야 한다. 사실을 줄에서 빼면 묶음도 같이 고친다(«채점 줄 N의 중간값이 다릅니다»).
