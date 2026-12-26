# 문항을 저장할 때 형식을 채우는 경로 · 2026-12-26

세 칸은 `actual_format`, `actual_format_version`, `actual_format_digest`다.
판정은 [저장 공용 함수](../../../../src/lib/problem/writeActualFormat.ts)의 `classifyFact`가 한다.
`formatRuleVersion()`이 계산하는 판 번호와 원문 지문은 [쓰기 시험](../../../../src/__tests__/unit/problemActualFormatWrite.test.ts)에 고정했다.

새 문항은 INSERT 직전에 저장할 값으로 판정한다. 문항류 키가 비면 DB가 붙이는 단독 키를 쓰기 직전에 확정한다.
문항을 고칠 때는 풀이·그림·난도만 바뀌어도 묶음 키가 지워질 수 있다. 같은 거래에서 마지막 키까지 쓴 뒤 다시 읽어 형식을 계산한다.
엔진 적재와 묶음 증명이 별개 거래인 경우에는 INSERT와 묶음 키 확정 양쪽에서 각각 채운다.
복구·승인 도구가 미리 계산해 둔 값은 공용 판정과 대조한다. 적재 계획과 승인 자료에는 새 파생 필드를 덧붙이지 않는다.
묶음 키 보정 도구는 키가 바뀔 때 다시 계산되는 형식 세 칸을 문항 원문 해시에서 뺀다.
키 변경 직전의 행을 대조할 때는 전체 열을 확인한다.

[전수 가드](../../../../src/__tests__/unit/problemFormatWriters.test.ts)가 아래 표와 저장소의 Prisma·직접 SQL 쓰기 파일을 맞춘다.
파일 하나에 경로가 여럿이면 대표 동작을 적었다. 마이그레이션 이력, 시험 본문, 작업 사본은 집계에서 제외한다.

| 경로 | 처리 | 근거 |
| --- | --- | --- |
| `e2e/helpers/seed.ts` | 예외 | 격리한 종단 시험에서만 쓰는 초기 자료 |
| `scripts/admin/clear-problem-owner.ts` | 예외 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/classify/apply-confirmed-grade-remediation.ts` | 고침 | 트리거 뒤의 행을 재판정하고 같은 거래에서 세 칸을 갱신 |
| `scripts/classify/apply-polynomial-unit-fix.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/classify/apply-unit-audit-hold-resolve.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/classify/apply-unit-audit-mitigation.ts` | 예외 | 완료된 원천 자료 이관과 10월 회차 명단 |
| `scripts/classify/apply-unit-audit-reassign.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/classify/apply-unit-audit-reassign2.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/classify/apply-unit-audit-reassign3.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/db/backfill-problem-actual-format.ts` | 예외 | 형식 자체를 채우는 읽기·백필·판 이관 |
| `scripts/db/migrate-native-descriptive-to-reasoning.ts` | 예외 | 형식 자체를 채우는 읽기·백필·판 이관 |
| `scripts/db/verify-problem-actual-format.ts` | 예외 | 시험 전용 데이터·격리 모형·거래 취소 검증 |
| `scripts/figure/attach-hwp-figures.mjs` | 고침 | 트리거 뒤의 행을 재판정하고 같은 거래에서 세 칸을 갱신 |
| `scripts/figure/attach-load-figures.mjs` | 고침 | 트리거 뒤의 행을 재판정하고 같은 거래에서 세 칸을 갱신 |
| `scripts/figure/load-figures.mjs` | 고침 | 트리거 뒤의 행을 재판정하고 같은 거래에서 세 칸을 갱신 |
| `scripts/figure/prune-figures.mjs` | 고침 | 트리거 뒤의 행을 재판정하고 같은 거래에서 세 칸을 갱신 |
| `scripts/figure/reconnect-figures.mjs` | 고침 | 트리거 뒤의 행을 재판정하고 같은 거래에서 세 칸을 갱신 |
| `scripts/figure/strip-figure-text.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/import/bounded-question-reinforcement.ts` | 고침 | 같은 거래에서 마지막 묶음 키를 쓴 뒤 형식 갱신 |
| `scripts/import/delete-derived-descriptive.ts` | 고침 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/import/delete-legacy-corpus.ts` | 고침 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/import/exam-paper/load-exam-paper.ts` | 고침 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/import/lectureChecks/load.ts` | 고침 | 원시 SQL에 넣는 값에 `classifyFact`를 적용하거나 승인본과 판·지문을 대조 |
| `scripts/import/lectureChecks/replaceEdition.ts` | 고침 | 트리거 뒤의 행을 재판정하고 같은 거래에서 세 칸을 갱신 |
| `scripts/import/lectureChecks/syncPresentation.ts` | 고침 | 트리거 뒤의 행을 재판정하고 같은 거래에서 세 칸을 갱신 |
| `scripts/import/load-classified.ts` | 고침 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/import/load-engine-problems.ts` | 고침 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/import/migrate-elem-family-keys.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/import/protected-question-maintenance.ts` | 고침 | 트리거 뒤의 행을 재판정하고 같은 거래에서 세 칸을 갱신 |
| `scripts/import/question-group-backfill.ts` | 고침 | 같은 거래에서 마지막 묶음 키를 쓴 뒤 형식 갱신 |
| `scripts/import/rekey-adopted-transforms.ts` | 고침 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/import/repair-descriptive-stems.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/import/textbook/bulk-retry.ts` | 고침 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/import/textbook/db-retry-20261011/insert.ts` | 고침 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/import/textbook/hold-school-textbook.ts` | 예외 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/import/textbook/load-school-textbook.ts` | 고침 | 적재와 제자리 수정 양쪽을 처리하고 갱신 시에는 트리거 뒤 입력을 다시 읽음 |
| `scripts/import/textbook/load-supplement.ts` | 고침 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/import/textbook/lock-orphan-slots.ts` | 예외 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/import/textbook/qualify-reviewed.ts` | 예외 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/import/textbook/recover-held.ts` | 고침 | 적재와 제자리 수정 양쪽을 처리하고 갱신 시에는 트리거 뒤 입력을 다시 읽음 |
| `scripts/import/textbook/repair-owned-retry-display.ts` | 고침 | 트리거 뒤의 행을 재판정하고 같은 거래에서 세 칸을 갱신 |
| `scripts/import/verified-engine-batch.ts` | 고침 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/qa/adopt-figure-svg.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/apply-ai-question-type.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/apply-ai-solutions.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/apply-ambiguous-answers.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/apply-answer-corrections.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/apply-basic-figure-unit-fix.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/apply-choice-count-fix.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/apply-choice-figure-discard.ts` | 예외 | 트리거 입력 밖의 그림 치수·출처·검수 이력 |
| `scripts/qa/apply-choice-figure-index.ts` | 예외 | 트리거 입력 밖의 그림 치수·출처·검수 이력 |
| `scripts/qa/apply-choice-marks-fix.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/apply-choose-all-fix.ts` | 고침 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/qa/apply-content-damaged-lock.ts` | 예외 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/apply-exam-draft-review.ts` | 고침 | 트리거 뒤의 행을 재판정하고 같은 거래에서 세 칸을 갱신 |
| `scripts/qa/apply-glyph-misdecode.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/apply-hwp-replacement.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/apply-hwp-rescue.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/apply-math-residue.ts` | 고침 | 트리거 뒤의 행을 재판정하고 같은 거래에서 세 칸을 갱신 |
| `scripts/qa/apply-missing-figure-lock.ts` | 예외 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/apply-official-answers.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/apply-problem-code-migration.ts` | 예외 | 품질 검수 당시의 고정된 오류 번호 목록과 종료된 코드 이관 |
| `scripts/qa/apply-problem-type-fix.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/apply-question-type-unify.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/apply-render-postfix.ts` | 고침 | 트리거 뒤의 행을 재판정하고 같은 거래에서 세 칸을 갱신 |
| `scripts/qa/apply-rpm-book-fill.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/apply-rpm-duplicate-policy.ts` | 예외 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/apply-rpm-square-repair.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/apply-source-material-migration.ts` | 예외 | 완료된 원천 자료 이관과 10월 회차 명단 |
| `scripts/qa/apply-unusable-discard.ts` | 예외 | 트리거 입력 밖의 그림 치수·출처·검수 이력 |
| `scripts/qa/apply-view-normalize.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/apply-wordy-operators.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/audit-answers-vs-official.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/audit-essay-badge.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/audit-lsub.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/audit-solution-hwp.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/backfill-answers-from-twins.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/backfill-figure-dimensions.ts` | 예외 | 종료된 그림 수집 · RPM 원장 이관 및 원본 복원 |
| `scripts/qa/backfill-figure-source-mm.ts` | 예외 | 종료된 그림 수집 · RPM 원장 이관 및 원본 복원 |
| `scripts/qa/backfill-problem-code.ts` | 예외 | 문항 코드 일괄 이관이 끝난 뒤 보관한 일회성 도구 |
| `scripts/qa/backfill-question-type.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/backfill-rpm-external-id.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/backfill-source-meta.mjs` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/bank/double/store.ts` | 고침 | 원시 SQL에 넣는 값에 `classifyFact`를 적용하거나 승인본과 판·지문을 대조 |
| `scripts/qa/brief-solutions/apply.ts` | 고침 | 트리거 뒤의 행을 재판정하고 같은 거래에서 세 칸을 갱신 |
| `scripts/qa/check-reasoning-bank-race.ts` | 예외 | 시험 전용 데이터·격리 모형·거래 취소 검증 |
| `scripts/qa/dedupe-identical-problems.ts` | 고침 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/qa/demote-broken-rpm-answers.ts` | 예외 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/engine-approval/concurrency.ts` | 예외 | 시험 전용 데이터·격리 모형·거래 취소 검증 |
| `scripts/qa/engine-approval/scale.ts` | 예외 | 시험 전용 데이터·격리 모형·거래 취소 검증 |
| `scripts/qa/engine-approval/trigger-cost.ts` | 예외 | 시험 전용 데이터·격리 모형·거래 취소 검증 |
| `scripts/qa/fill-missing-figures.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/fix-bank-josa.ts` | 고침 | 같은 거래에서 마지막 묶음 키를 쓴 뒤 형식 갱신 |
| `scripts/qa/fix-cm-sup.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/fix-problem-text.ts` | 고침 | 트리거 뒤의 행을 재판정하고 같은 거래에서 세 칸을 갱신 |
| `scripts/qa/fix-quad-arrangement-rows.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/fix-solution-rm-batch.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/fix-subnum-dup.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/fix-unit-assignments.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/fix-unit-grade.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/high-gap-audit/adoption/link-scale.ts` | 예외 | 시험 전용 데이터·격리 모형·거래 취소 검증 |
| `scripts/qa/high-gap-audit/adoption/store.ts` | 고침 | 원시 SQL에 넣는 값에 `classifyFact`를 적용하거나 승인본과 판·지문을 대조 |
| `scripts/qa/high-items/adoption/store.ts` | 예외 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/high-items/adoption/swap.ts` | 예외 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/hold-unresolved-grade.ts` | 예외 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/load-ai-replacements.ts` | 고침 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/qa/load-answer-backfill.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/load-answers.mjs` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/load-apply.ts` | 고침 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/qa/load-rpm-origin.ts` | 예외 | 종료된 그림 수집 · RPM 원장 이관 및 원본 복원 |
| `scripts/qa/load2-apply.ts` | 고침 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `scripts/qa/lock-legacy-elem-format.ts` | 예외 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/lock-problems.ts` | 예외 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/lockFigurelessLoadedRows.ts` | 예외 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/probe-approve-then-generate.ts` | 예외 | 시험 전용 데이터·격리 모형·거래 취소 검증 |
| `scripts/qa/reasoning-repair-20261218/manifest.ts` | 예외 | 저장하지 않는 점검용 SQL과 주석 |
| `scripts/qa/recover-rpm-answers.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/recover-rpm-figures-from-pdf.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/recover-rpm-figures.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/redraw-table-dividers.ts` | 고침 | 같은 거래에서 마지막 묶음 키를 쓴 뒤 형식 갱신 |
| `scripts/qa/refresh-engine-figures.ts` | 고침 | 트리거 뒤의 행을 재판정하고 같은 거래에서 세 칸을 갱신 |
| `scripts/qa/refreshEngineContentCore.ts` | 고침 | 트리거 뒤의 행을 재판정하고 같은 거래에서 세 칸을 갱신 |
| `scripts/qa/regen-engine-figures.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/reject-empty-frac.ts` | 예외 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/reject-latex-leak.ts` | 예외 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/reject-merged-problem.ts` | 예외 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/repair-answer-glyphs.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/repair-answer-render.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/repair-bare-degree.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/repair-empty-frac.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/repair-lim-arrow.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/repair-lsub.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/repair-mcq-choices.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/repair-solution-hwp.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/restore-choice-markers.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/restore-sub-questions.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/restore-unit-grade-fixed.ts` | 예외 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/revert-overline-ge.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/qa/rowRepairsCore.ts` | 고침 | 트리거 뒤의 행을 재판정하고 같은 거래에서 세 칸을 갱신 |
| `scripts/qa/scan-redraw/apply.ts` | 고침 | 트리거 뒤의 행을 재판정하고 같은 거래에서 세 칸을 갱신 |
| `scripts/qa/srs-e5-harness/fixture.ts` | 예외 | 시험 전용 데이터·격리 모형·거래 취소 검증 |
| `scripts/qa/swap-figure-files.ts` | 예외 | 종료된 그림 수집 · RPM 원장 이관 및 원본 복원 |
| `scripts/qa/textbook-concurrency-check.ts` | 예외 | 시험 전용 데이터·격리 모형·거래 취소 검증 |
| `scripts/qa/textbook-page-fill/fixtures.ts` | 예외 | 시험 전용 데이터·격리 모형·거래 취소 검증 |
| `scripts/qa/textbook-page-fill/prod-timing-local.ts` | 예외 | 시험 전용 데이터·격리 모형·거래 취소 검증 |
| `scripts/qa/textbook/codex-batch-qualify-20261011.ts` | 예외 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/textbook/codex-retry-qualify-20261011.ts` | 예외 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/textbook/db-retry-qualify-20261011.ts` | 예외 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `scripts/qa/textbook/recovery/local-books.ts` | 예외 | 시험 전용 데이터·격리 모형·거래 취소 검증 |
| `scripts/qa/verify-problem-code-wiring.ts` | 예외 | 시험 전용 데이터·격리 모형·거래 취소 검증 |
| `scripts/qa/wrap-bare-math.ts` | 고침 | 적용과 되돌림의 갱신을 거래로 묶고 실제로 바뀐 행만 재판정 |
| `scripts/rpm/delete-textbook-problems.ts` | 고침 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `src/app/api/problems/[id]/review-status/route.ts` | 예외 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `src/app/api/problems/[id]/review/route.ts` | 예외 | 형식에 영향을 주지 않는 검수·잠금·권한 전용 |
| `src/app/api/problems/[id]/route.ts` | 고침 | 트리거 뒤의 행을 재판정하고 같은 거래에서 세 칸을 갱신 |
| `src/app/api/problems/generate/route.ts` | 고침 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `src/app/api/problems/route.ts` | 고침 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `src/app/api/problems/transform/adopt/route.ts` | 고침 | 적재 직전 `withActualFormat`으로 세 칸까지 INSERT |
| `src/lib/examStudy/storePendingAdoption.ts` | 고침 | 원시 SQL에 넣는 값에 `classifyFact`를 적용하거나 승인본과 판·지문을 대조 |
| `src/lib/problem/actualFormatProjection.ts` | 예외 | 형식 자체를 채우는 읽기·백필·판 이관 |
| `src/lib/problem/writeActualFormat.ts` | 예외 | 정체 키와 형식 칸을 다시 쓰는 공용 함수의 내부 쿼리 |
| `src/lib/textbook/server/itemRegister.ts` | 고침 | 교재 등록 시 DB가 만든 단독 문항류 키를 되읽어 형식 채움 |
