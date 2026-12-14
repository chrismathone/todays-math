# 중등 서술형 문제 재고

차시별 기본 · 응용 · 심화하 · 심화중 · 심화상에 각각 10문항을 목표로 잡는다. 기준 재고에는 앱의 공용 문제은행 출제 자격과 실제 서술형 판정을 통과한 문항을 넣는다. 기존 문항은 차시·난도 안에서 앱 문항 그룹과 숫자 정규화 발문으로 묶는다. 그림이 포함된 기존 문항은 자산이 같은 경우에 묶는다. 서로 다른 그림이 같은 수학적 관계를 표현하거나 표현이 아주 다른 문제는 기존 재고의 숫자 대조만으로 확인할 수 없다.

1. `.qa-artifacts/<배치 태그>/plan.json`에 후보를 적는다. 첫 배치의 계획을 복제하거나 앞 배치 항목을 그대로 두고 다음 후보를 뒤에 붙인다. 보존한 항목과 새 후보를 함께 넣으면 차시 안에서 난도와 문형 ID를 가로질러 대조한다. `cases <familyId>`로 현재 생성기의 유한한 사례와 풀이를 오프라인에서 볼 수 있다.
2. 각 항목에 고유 `ref`, 문형 ID, 0부터 시작하는 사례 번호, 주어진 관계·미지수·필요 추론, 별도 검산을 넣는다. `bankCues`는 이 세 축에 대응하는 정규식 세 묶음이다. 한 후보에서 세 묶음의 조건을 모두 만족하는 사례는 검토를 위해 보류한다. 숫자만 바꾼 사례에는 같은 구조를 기록한다. 문장이 비슷해도 관계나 미지수가 달라 별도 문항으로 남길 때는 `distinguish`에 먼저 등장한 후보의 `ref`와 판단 근거를 넣는다.
3. 출제 가능한 실문항과 대조할 때만 기존 환경 파일을 로드한다. `bank`는 확인된 PostgreSQL 읽기 전용 스냅샷에서 각 후보를 해당 차시의 모든 출제 가능 발문과 대조하며, 다른 난도와 형식도 포함한다. `bank-evidence.json`에는 셀 개수와 후보별 대조 횟수만 저장한다. 환경 파일과 DB 발문·답·DB 식별자는 산출물에 포함하지 않는다.
4. `review`는 은행 대조 결과를 재사용해 오프라인에서 `batch.json`을 다시 만든다. 별도 검산과 후보 간 구별 근거는 오프라인에서 수정할 수 있다. 후보나 차시 범위, 발문 또는 은행 검색 조건이 바뀌면 대조를 다시 실행한다. 검토본에서 채택한 후보와 남은 수를 확인한다.

```sh
node --conditions=react-server --import tsx scripts/qa/written-stock/run.ts cases reasoning-m1-lesson-c-bore
node --conditions=react-server --env-file=<existing-local-env> --import tsx scripts/qa/written-stock/run.ts bank .qa-artifacts/<batch-tag>
node --conditions=react-server --import tsx scripts/qa/written-stock/run.ts review .qa-artifacts/<batch-tag>
node --conditions=react-server --import tsx --test scripts/qa/written-stock/shape.test.ts
```

`bank-borderline`은 유사한 문장, 같은 발문에 붙은 그림, 또는 관계·미지수·추론 검토 신호다. 사람이 확인하기 전에는 재고에서 차감하지 않는다. 문장과 구조 단서는 다른 표현의 수학적 동치를 완전하게 판정할 수 없으므로 검토자는 발문과 풀이 구조를 함께 확인한다. `remaining`은 후보가 모두 검수를 통과할 때 이 배치의 기준 재고에서 추가로 필요한 수다. 운영에서 당장 필요한 수는 `before`다. 이 명령에는 등록이나 승인 동작이 없다.
