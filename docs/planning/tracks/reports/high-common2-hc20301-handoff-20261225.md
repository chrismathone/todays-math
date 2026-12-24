# HC20301 «함수» 인계 (2026-12-25)

가지 `BIGSHOL/bank-high-common2-func-20301-20304`. 차시 폴더 `src/lib/examStudy/families/high/common2/HC20301/`.
설계 `docs/planning/tracks/reports/high-common2-design-20301-20304.md` §1.

## 지금 상태
- **28유형 238문항.** 설계의 유형을 다 지었다(24 · 25 는 설계 고침으로 HC20303 에 넘겼다).
- 이 가지의 HC20301 은 총괄이 검토를 마친 커밋 8c4168958 과 글자까지 같다(2026-12-25 `git diff 8c4168958 HEAD` 빈 결과).
- 서술형 다섯 유형의 별책 높이(넓은 단, 최대 · 넘친 수/문항):
  - functional-equation-value-by-substitution(`funcEquation.ts`) 263.0mm · 4/8 넘침
  - function-count-from-lower-bound-and-value-sum(`condSum.ts` — 열쇠는 `fixed.ts` 에도 있다) 247.6mm · 2/8 넘침
  - coefficient-from-minimum-on-interval 197.0 · same-function-three-coefficients 180.9 · other-element-of-equal-functions 176.1

## 남은 고침(총괄 msg_9f51c87d7798 — 손대지 않았다)
위 두 유형의 서술형이 별책 한도 228.6mm 를 넘는다. 고칠 것:
1. 발문 · 수 · 그림 · 답 · 보기 · 채점 기준의 수와 배점은 그대로 둔다. 풀이와 채점 글만 고치고, 유형 안의 모든 문항을 같은 짜임으로 맞춘다.
2. 긴 계산은 배점 없는 줄로 옮긴다. 만점 문장에는 점수를 받는 까닭 한 줄과 결론을 남긴다.
3. 허용 풀이 · 흔한 오류는 뜻을 바꾸지 않고 줄인다. 오류는 끝까지 풀어 답과 다른 값에서 끝나야 한다.
4. 그래도 넘치면 기준의 수를 바꾸기 전에 문항 번호와 높이를 총괄에게 알린다.
5. 차시의 서술형 전부를 다시 재고, 고치기 전 행과 견준다(이 두 유형의 풀이 · 채점만 바뀌어야 한다). 따로 한 커밋으로 올린다. 커밋 · 바뀐 문항 수 · 유형마다 최대 높이를 알린다.

높이를 재는 법:
- `git show f78afc3b8:scripts/qa/high-items/solution-heights.ts` 를 같은 경로에 둔다. 추적하지 않고 커밋하지 않는다(이 가지에 그렇게 놓여 있다).
- draft-rows 의 행은 저장소 밖 폴더에 쓴다: `npx tsx --conditions=react-server scripts/qa/high-items/draft-rows.ts <밖의 폴더> HC20301 --edition common2`.
- 그 다음 `PER=1 npx tsx --conditions=react-server --tsconfig tsconfig.json scripts/qa/high-items/solution-heights.ts <행.json> <출력.json>`. 출력의 `wide` 가 228.6 이하여야 한다.

## 주의할 점
- 채점 기준의 문장은 별책에 두 번 찍힌다(기준 줄 · «만점»). 긴 식을 기준 문장에 두면 두 줄씩 늘어난다.
- 서술형의 `steps` 는 다섯 이상이어야 한다(«발문, 그림 또는 풀이 정보 누락» 으로 던진다).
- 판정 열쇠 · 겹침 열쇠를 고치면 고르는 문항이 바뀔 수 있다. 고친 뒤에는 고치기 전 행과 발문 · 답을 견준다.
- 공용 파일(`families/high/*.ts`, 공용 시험)은 고치지 않는다. 필요하면 까닭을 적어 총괄에게 묻는다.
