# 문항을 저장할 때 형식을 채우는 경로 · 2026-12-26

세 칸은 `actual_format`, `actual_format_version`, `actual_format_digest`다.
판정은 [저장 공용 함수](../../../../src/lib/problem/writeActualFormat.ts)의 `classifyFact`가 한다.
`formatRuleVersion()`이 계산하는 판 번호와 원문 지문은 [쓰기 시험](../../../../src/__tests__/unit/problemActualFormatWrite.test.ts)에 고정했다.

새 문항은 INSERT 직전에 저장할 값으로 판정한다. 문항류 키가 비면 DB가 붙이는 단독 키를 쓰기 직전에 확정한다.
앱의 한 행 수정과 등록은 최종 입력을 같은 거래에서 판정한다. 도구의 UPDATE가 끝나면 트리거가 글 · 풀이 · 그림 변경에 따라 묶음 키와 형식 세 칸을 비울 수 있다. 빈 행은 조회할 때 직접 판정한다.
`fillMissingActualFormats`는 본 쓰기가 끝난 뒤 최대 200행씩 별도 거래에서 빈 행만 잠그고 최신 본문과 최종 묶음 키를 읽는다. 거래 한도 20초, 연결 대기 한도 5초다. 실패하면 경고를 쓰고 다음 묶음을 진행한다.
묶음 키 1판은 원래 행의 NULL 형식 열까지 지문에 넣어 원장과 맞춘다. 새 2판은 파생 열 셋을 원문 해시에서 빼고 키를 기록한 뒤 별도 거래에서 세 값과 원문을 다시 대조한다. 검증이 끝나야 영수증을 완료한다. 기존 영수증 형식은 1판이다.

## 실행 기준과 빈 칸 복구

이전 커밋이 손댄 스크립트 106개(시험 본문 제외)에서 35개를 유지하고 71개를 기준판으로 되돌렸다. 70개는 승인·사용 이력에 따른 복원이고, `refreshEngineContentCore.ts`는 호출부로 옮겨 원래대로 둔 한 개다. 이번에 거래 뒤 채우기를 붙인 명령 본체와 빈 칸 명령을 합치면 기준판과 달라지는 도구는 37개다.

`050c699bf`의 파일 이력과 원장, 2026-11-01 이후 문서, 현행 실행 지침을 맞춰 봤다. 승인 명세의 고정 해시와 대조한 파일은 승인본을 보존한다. 그림 6개와 보강·정비 도구 2개는 `bounded-final-r3/manifest.json`이 승인한 원본을 쓴다. 묶음 보정 도구 자체는 두 판을 읽도록 변경했다. 기존 1판의 승인 명세와 영수증은 그대로 읽고 새 2판은 새 승인을 확인한다.
그림 배열 `choice_figure_index`, `figure_dims`, `figure_source_mm`가 바뀌면 묶음 키가 지워질 수 있다. 복구 원장 16번 첫머리에 2026-08-27 대상 전량 삭제와 9월 1일 종료가 기록돼 있다. 모습 변경으로 지워진 묶음 키 복구는 별도 증명이 필요하다. 빈 칸 명령은 현재 키로 형식만 판정한다.

1판은 `payload`에서 묶음 키만 제외한다. 기존 영수증의 미결 묶음은 키와 1판 지문이 전부 쓰기 전 값인 경우에만 재개한다. 이미 커밋했는지 모호하면 기존의 명시적 정산 절차를 따른다. 원문이나 키가 바뀌었을 때는 같은 파일을 다시 승인한 것으로 간주하지 않는다.
2판은 쌍을 최대 100개씩 쓰고 원장에 소유권을 확정한 뒤 형식 세 칸을 검사한다. 키가 맞은 뒤 형식 검사가 중단되면 같은 명령과 영수증으로 다시 검증한다. 재검증 거래는 최대 200행·20초, 잠금 대기 3초, 문장 15초다. 원문 판정과 저장값이 어긋날 경우 완료 표시를 남기지 않는다.

승인본·종료 도구를 재사용했거나 뒤의 거래가 실패하면 아래 명령을 사용한다. 첫 명령은 읽기 전용이고 맨 먼저 공용 문항 중 빈 행 수(`missingRows`)를 출력한다. 두 번째 명령은 공유 쓰기 승인을 받은 실행 환경에서만 쓴다. 실행이 중단되면 같은 상태 파일로 재개한다. 각 쓰기 거래의 상한은 200행·30초이며 잠금 대기 한도는 3초다. 유효한 세 칸이 있는 행은 잠금 대상에서도 제외한다.

```sh
npx tsx scripts/db/backfill-problem-actual-format.ts --missing-only
ALLOW_SHARED_IMPORT=1 npx tsx scripts/db/backfill-problem-actual-format.ts --missing-only --apply --state ./format-missing-state.json
```

[전수 가드](../../../../src/__tests__/unit/problemFormatWriters.test.ts)가 표의 경로와 저장소의 Prisma·직접 SQL 쓰기를 대조한다. 새 INSERT는 공용 함수를 써야 하고 UPDATE는 채울 시점을 적어야 한다. 마이그레이션 이력과 시험 본문은 집계에서 제외한다.

| 경로 | 처리 | 근거 |
| --- | --- | --- |
| `e2e/helpers/seed.ts` | 안 채움 | 격리된 시험 자료 또는 거래 취소 검증 |
| `scripts/admin/clear-problem-owner.ts` | 안 채움 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/classify/apply-confirmed-grade-remediation.ts` | 안 채움 | 최종 수정 2026-09-01 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/classify/apply-polynomial-unit-fix.ts` | 안 채움 | 최종 수정 2026-08-20 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/classify/apply-unit-audit-hold-resolve.ts` | 안 채움 | 최종 수정 2026-08-18 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/classify/apply-unit-audit-mitigation.ts` | 안 채움 | 완료된 원천 자료 이관과 10월 회차 명단 |
| `scripts/classify/apply-unit-audit-reassign.ts` | 안 채움 | 최종 수정 2026-08-17 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/classify/apply-unit-audit-reassign2.ts` | 안 채움 | 최종 수정 2026-08-17 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/classify/apply-unit-audit-reassign3.ts` | 안 채움 | 최종 수정 2026-08-17 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/db/backfill-problem-actual-format.ts` | 안 채움 | 형식만 쓰는 복구 명령 · 기본 읽기 전용 |
| `scripts/db/migrate-native-descriptive-to-reasoning.ts` | 안 채움 | 형식 자체를 채우는 읽기·백필·판 이관 |
| `scripts/db/verify-problem-actual-format.ts` | 안 채움 | 시험 전용 데이터·격리 모형·거래 취소 검증 |
| `scripts/figure/attach-hwp-figures.mjs` | 안 채움 | 보강 3차 승인 명세가 바이트를 고정함 · 기준판 복원 |
| `scripts/figure/attach-load-figures.mjs` | 안 채움 | 보강 3차 승인 명세가 바이트를 고정함 · 기준판 복원 |
| `scripts/figure/load-figures.mjs` | 안 채움 | 보강 3차 승인 명세가 바이트를 고정함 · 기준판 복원 |
| `scripts/figure/prune-figures.mjs` | 안 채움 | 보강 3차 승인 명세가 바이트를 고정함 · 기준판 복원 |
| `scripts/figure/reconnect-figures.mjs` | 안 채움 | 보강 3차 승인 명세가 바이트를 고정함 · 기준판 복원 |
| `scripts/figure/strip-figure-text.ts` | 안 채움 | 보강 3차 승인 명세가 바이트를 고정함 · 기준판 복원 |
| `scripts/import/bounded-question-reinforcement.ts` | 안 채움 | 보강 3차 승인 명세가 바이트를 고정함 · 기준판 복원 · 이 삽입도 승인 예외 |
| `scripts/import/delete-derived-descriptive.ts` | 넣을 때 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/import/delete-legacy-corpus.ts` | 넣을 때 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/import/exam-paper/load-exam-paper.ts` | 넣을 때 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/import/lectureChecks/load.ts` | 넣을 때 | 원시 SQL에 넣는 값에 `classifyFact`를 적용하거나 승인본과 판·지문을 대조 |
| `scripts/import/lectureChecks/replaceEdition.ts` | 뒤에 채움 | 2026-12-25 변경 · 강의 교체 |
| `scripts/import/lectureChecks/syncPresentation.ts` | 뒤에 채움 | 2026-12-25 변경 · 강의 표기 갱신 |
| `scripts/import/load-classified.ts` | 넣을 때 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/import/load-engine-problems.ts` | 넣을 때 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/import/migrate-elem-family-keys.ts` | 안 채움 | 최종 수정 2026-08-30 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/import/protected-question-maintenance.ts` | 안 채움 | 보강 3차 승인 명세가 바이트를 고정함 · 기준판 복원 |
| `scripts/import/question-group-backfill.ts` | 뒤에 채움 | 승인된 1판과 새 2판을 모두 읽고 2판은 이미 맞는 키도 대조 |
| `scripts/import/rekey-adopted-transforms.ts` | 넣을 때 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/import/repair-descriptive-stems.ts` | 안 채움 | 최종 수정 2026-08-27 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/import/textbook/bulk-retry.ts` | 넣을 때 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/import/textbook/db-retry-20261011/insert.ts` | 넣을 때 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/import/textbook/hold-school-textbook.ts` | 안 채움 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/import/textbook/load-school-textbook.ts` | 뒤에 채움 | 2026-12-18 변경 · 교과서 갱신은 기존 배열 거래를 유지하고 새 문항은 INSERT에서 판정 |
| `scripts/import/textbook/load-supplement.ts` | 넣을 때 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/import/textbook/lock-orphan-slots.ts` | 안 채움 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/import/textbook/qualify-reviewed.ts` | 안 채움 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/import/textbook/recover-held.ts` | 뒤에 채움 | 교과서 잠금 복구 명령의 교정과 신규 등록 |
| `scripts/import/textbook/repair-owned-retry-display.ts` | 안 채움 | 최종 수정 2026-10-11 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/import/verified-engine-batch.ts` | 넣을 때 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT · UPDATE는 사용 허가 변경뿐 |
| `scripts/qa/adopt-figure-svg.ts` | 뒤에 채움 | 12월 17일 스캔 그림 다시 그리기 검토 보고서에서 채택 경로로 참조 |
| `scripts/qa/apply-ai-question-type.ts` | 안 채움 | 최종 수정 2026-08-26 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/apply-ai-solutions.ts` | 안 채움 | 최종 수정 2026-08-22 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/apply-ambiguous-answers.ts` | 안 채움 | 최종 수정 2026-08-19 · 8월 교정 원장 종료 · 원시 SQL 비교 후 갱신과 적용·복원 시각 보존 |
| `scripts/qa/apply-answer-corrections.ts` | 안 채움 | 최종 수정 2026-08-15 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/apply-basic-figure-unit-fix.ts` | 안 채움 | 최종 수정 2026-08-20 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/apply-choice-count-fix.ts` | 안 채움 | 최종 수정 2026-08-25 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/apply-choice-figure-discard.ts` | 안 채움 | 직접 출제 가능 여부만 수정 |
| `scripts/qa/apply-choice-figure-index.ts` | 안 채움 | 보기 그림 짝 · 묶음 키가 지워지면 세 칸도 비어짐 · 최종 수정 2026-08-19, 16번 그림 원장 종료, 11월 이후 사용 근거 없음 |
| `scripts/qa/apply-choice-marks-fix.ts` | 안 채움 | 최종 수정 2026-08-25 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/apply-choose-all-fix.ts` | 넣을 때 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT · UPDATE는 열림·검수 상태만 변경 |
| `scripts/qa/apply-content-damaged-lock.ts` | 안 채움 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/apply-exam-draft-review.ts` | 뒤에 채움 | 검수 지침 18번 133행의 기출 교정 명령 · 기존 배열 거래와 원장 유지 |
| `scripts/qa/apply-glyph-misdecode.ts` | 안 채움 | 최종 수정 2026-08-21 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/apply-hwp-replacement.ts` | 안 채움 | 최종 수정 2026-08-19 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/apply-hwp-rescue.ts` | 안 채움 | 최종 수정 2026-08-19 · 8월 교정 원장 종료 · 원시 SQL 비교 후 갱신과 적용·복원 시각 보존 |
| `scripts/qa/apply-math-residue.ts` | 안 채움 | 최종 수정 2026-08-18 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/apply-missing-figure-lock.ts` | 안 채움 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/apply-official-answers.ts` | 안 채움 | 최종 수정 2026-08-16 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/apply-problem-code-migration.ts` | 안 채움 | 종료된 문항 코드 이관 |
| `scripts/qa/apply-problem-type-fix.ts` | 안 채움 | 최종 수정 2026-08-16 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/apply-question-type-unify.ts` | 안 채움 | 최종 수정 2026-08-19 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/apply-render-postfix.ts` | 안 채움 | 최종 수정 2026-08-17 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/apply-rpm-book-fill.ts` | 안 채움 | 최종 수정 2026-08-19 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/apply-rpm-duplicate-policy.ts` | 안 채움 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/apply-rpm-square-repair.ts` | 안 채움 | 최종 수정 2026-08-19 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/apply-source-material-migration.ts` | 안 채움 | 완료된 원천 자료 이관과 10월 회차 명단 |
| `scripts/qa/apply-unusable-discard.ts` | 안 채움 | 직접 출제 가능 여부만 수정 |
| `scripts/qa/apply-view-normalize.ts` | 안 채움 | 최종 수정 2026-08-19 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/apply-wordy-operators.ts` | 안 채움 | 최종 수정 2026-08-26 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/audit-answers-vs-official.ts` | 안 채움 | 최종 수정 2026-08-19 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/audit-essay-badge.ts` | 안 채움 | 최종 수정 2026-08-18 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/audit-lsub.ts` | 안 채움 | 최종 수정 2026-08-21 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/audit-solution-hwp.ts` | 안 채움 | 최종 수정 2026-08-21 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/backfill-answers-from-twins.ts` | 안 채움 | 최종 수정 2026-08-15 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/backfill-figure-dimensions.ts` | 안 채움 | 그림 치수 · 묶음 키가 지워지면 세 칸도 비어짐 · 최종 수정 2026-08-18, 16번 그림 원장 종료, 11월 이후 사용 근거 없음 |
| `scripts/qa/backfill-figure-source-mm.ts` | 안 채움 | 그림 실측치 · 묶음 키가 지워지면 세 칸도 비어짐 · 최종 수정 2026-08-20, 16번 그림 원장 종료, 11월 이후 사용 근거 없음 |
| `scripts/qa/backfill-problem-code.ts` | 안 채움 | 종료된 문항 코드 이관 |
| `scripts/qa/backfill-question-type.ts` | 안 채움 | 최종 수정 2026-08-16 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/backfill-rpm-external-id.ts` | 안 채움 | 최종 수정 2026-08-16 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/backfill-source-meta.mjs` | 안 채움 | 최종 수정 2026-08-14 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/bank/double/store.ts` | 넣을 때 | 원시 SQL에 넣는 값에 `classifyFact`를 적용하거나 승인본과 판·지문을 대조 · UPDATE는 열림·검수 상태만 변경 |
| `scripts/qa/brief-solutions/apply.ts` | 뒤에 채움 | 2026-12-22 변경 · 짧은 풀이 원장과 풀이 변경 트리거 |
| `scripts/qa/check-reasoning-bank-race.ts` | 안 채움 | 격리된 시험 자료 또는 거래 취소 검증 |
| `scripts/qa/dedupe-identical-problems.ts` | 넣을 때 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/qa/demote-broken-rpm-answers.ts` | 안 채움 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/engine-approval/concurrency.ts` | 안 채움 | 시험 전용 데이터·격리 모형·거래 취소 검증 |
| `scripts/qa/engine-approval/scale.ts` | 안 채움 | 시험 전용 데이터·격리 모형·거래 취소 검증 |
| `scripts/qa/engine-approval/trigger-cost.ts` | 안 채움 | 시험 전용 데이터·격리 모형·거래 취소 검증 |
| `scripts/qa/fill-missing-figures.ts` | 안 채움 | 최종 수정 2026-09-02 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/fix-bank-josa.ts` | 뒤에 채움 | 2026-12-23 변경 · 12월 23일 조사 교정 원장 · 묶음 키 되맞춤이 끝난 뒤 처리 |
| `scripts/qa/fix-cm-sup.ts` | 안 채움 | 최종 수정 2026-08-21 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/fix-problem-text.ts` | 뒤에 채움 | 2026-12-23 변경 · 문항 문구 보정과 메타데이터 복원 뒤 처리 |
| `scripts/qa/fix-quad-arrangement-rows.ts` | 안 채움 | 최종 수정 2026-08-25 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/fix-solution-rm-batch.ts` | 안 채움 | 최종 수정 2026-08-21 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/fix-subnum-dup.ts` | 안 채움 | 최종 수정 2026-08-21 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/fix-unit-assignments.ts` | 안 채움 | 최종 수정 2026-08-15 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/fix-unit-grade.ts` | 안 채움 | 최종 수정 2026-08-16 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/high-gap-audit/adoption/link-scale.ts` | 안 채움 | 시험 전용 데이터·격리 모형·거래 취소 검증 |
| `scripts/qa/high-gap-audit/adoption/store.ts` | 뒤에 채움 | 2026-12-24 변경 · 채택과 난도 되돌림 뒤 처리 · 새 행은 INSERT에서 승인본 대조 |
| `scripts/qa/high-items/adoption/store.ts` | 안 채움 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/high-items/adoption/swap.ts` | 안 채움 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/hold-unresolved-grade.ts` | 안 채움 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/load-ai-replacements.ts` | 넣을 때 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/qa/load-answer-backfill.ts` | 안 채움 | 최종 수정 2026-08-19 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/load-answers.mjs` | 안 채움 | 최종 수정 2026-08-14 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/load-apply.ts` | 넣을 때 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/qa/load-rpm-origin.ts` | 안 채움 | 옛 RPM 원장 이관 종료 · 원본 복구 전용 |
| `scripts/qa/load2-apply.ts` | 넣을 때 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/qa/lock-legacy-elem-format.ts` | 안 채움 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/lock-problems.ts` | 안 채움 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/lockFigurelessLoadedRows.ts` | 안 채움 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/probe-approve-then-generate.ts` | 안 채움 | 시험 전용 데이터·격리 모형·거래 취소 검증 |
| `scripts/qa/reasoning-repair-20261218/manifest.ts` | 안 채움 | 저장하지 않는 점검용 SQL과 주석 |
| `scripts/qa/recover-rpm-answers.ts` | 안 채움 | 최종 수정 2026-08-19 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/recover-rpm-figures-from-pdf.ts` | 안 채움 | 최종 수정 2026-08-19 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/recover-rpm-figures.ts` | 안 채움 | 최종 수정 2026-08-16 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/redraw-table-dividers.ts` | 뒤에 채움 | 2026-12-26 변경 · 표 그림 구분선의 묶음 키를 복원한 뒤 처리 |
| `scripts/qa/refresh-engine-content.ts` | 뒤에 채움 | 2026-12-21 본문 갱신 · `refreshEngineContentCore.ts` 호출 후 거래 밖에서 채움 |
| `scripts/qa/refresh-engine-figures.ts` | 뒤에 채움 | 12월 9일 엔진 그림 원장과 검수 지침 18번 135행 |
| `scripts/qa/refreshEngineContentCore.ts` | 뒤에 채움 | 2026-12-21 변경 · 12월 엔진 원장 · 호출 도구에서 본 거래가 끝난 뒤 처리 |
| `scripts/qa/regen-engine-figures.ts` | 안 채움 | 최종 수정 2026-08-30 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/reject-empty-frac.ts` | 안 채움 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/reject-latex-leak.ts` | 안 채움 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/reject-merged-problem.ts` | 안 채움 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/repair-answer-glyphs.ts` | 안 채움 | 최종 수정 2026-08-16 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/repair-answer-render.ts` | 안 채움 | 최종 수정 2026-08-16 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/repair-bare-degree.ts` | 안 채움 | 최종 수정 2026-08-16 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/repair-empty-frac.ts` | 안 채움 | 최종 수정 2026-08-21 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/repair-lim-arrow.ts` | 안 채움 | 최종 수정 2026-08-21 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/repair-lsub.ts` | 안 채움 | 최종 수정 2026-08-21 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/repair-mcq-choices.ts` | 안 채움 | 최종 수정 2026-08-27 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/repair-solution-hwp.ts` | 안 채움 | 최종 수정 2026-08-21 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/restore-choice-markers.ts` | 안 채움 | 최종 수정 2026-08-19 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/restore-sub-questions.ts` | 안 채움 | 최종 수정 2026-08-15 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/restore-unit-grade-fixed.ts` | 안 채움 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/revert-overline-ge.ts` | 안 채움 | 최종 수정 2026-08-18 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/rowRepairsCore.ts` | 안 채움 | 최종 수정 2026-10-21 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/qa/scan-redraw/apply.ts` | 뒤에 채움 | 2026-12-21 변경 · 스캔 그림 적용 및 원장 되돌림이 끝난 뒤 처리 |
| `scripts/qa/srs-e5-harness/fixture.ts` | 안 채움 | 시험 전용 데이터·격리 모형·거래 취소 검증 |
| `scripts/qa/swap-figure-files.ts` | 안 채움 | 그림 교환 · 묶음 키가 지워지면 세 칸도 비어짐 · 최종 수정 2026-08-20, 16번 그림 원장 종료, 11월 이후 사용 근거 없음 |
| `scripts/qa/textbook-concurrency-check.ts` | 안 채움 | 시험 전용 데이터·격리 모형·거래 취소 검증 |
| `scripts/qa/textbook-page-fill/fixtures.ts` | 안 채움 | 시험 전용 데이터·격리 모형·거래 취소 검증 |
| `scripts/qa/textbook-page-fill/prod-timing-local.ts` | 안 채움 | 격리된 시험 자료 또는 거래 취소 검증 |
| `scripts/qa/textbook/codex-batch-qualify-20261011.ts` | 안 채움 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/textbook/codex-retry-qualify-20261011.ts` | 안 채움 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/textbook/db-retry-qualify-20261011.ts` | 안 채움 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/textbook/recovery/local-books.ts` | 안 채움 | 시험 전용 데이터·격리 모형·거래 취소 검증 |
| `scripts/qa/verify-problem-code-wiring.ts` | 안 채움 | 격리된 시험 자료 또는 거래 취소 검증 |
| `scripts/qa/wrap-bare-math.ts` | 안 채움 | 최종 수정 2026-08-16 · 기준판 복원 · 11월 이후 실행 원장·사용 기록과 현행 명령 근거가 없는 이전 보정 |
| `scripts/rpm/delete-textbook-problems.ts` | 넣을 때 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `src/app/api/problems/[id]/review-status/route.ts` | 안 채움 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `src/app/api/problems/[id]/review/route.ts` | 안 채움 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `src/app/api/problems/[id]/route.ts` | 앱 거래 | 한 행 PATCH가 반환한 최종 입력으로 판정 |
| `src/app/api/problems/generate/route.ts` | 넣을 때 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `src/app/api/problems/route.ts` | 넣을 때 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `src/app/api/problems/transform/adopt/route.ts` | 넣을 때 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `src/lib/examStudy/storePendingAdoption.ts` | 넣을 때 | 원시 SQL에 넣는 값에 `classifyFact`를 적용하거나 승인본과 판·지문을 대조 |
| `src/lib/problem/actualFormatProjection.ts` | 안 채움 | 형식 자체를 채우는 읽기·백필·판 이관 |
| `src/lib/problem/writeActualFormat.ts` | 내부 | 공용 형식 쓰기의 내부 SQL · 본문과 키를 잠금 뒤 읽음 |
| `src/lib/textbook/server/itemRegister.ts` | 앱 거래 | 교재 등록 시 DB가 만든 단독 문항류 키를 되읽어 형식 채움 |
