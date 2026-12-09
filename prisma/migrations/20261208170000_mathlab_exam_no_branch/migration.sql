-- 기출분석 «지점 없음» 시험지 — 지점이 없는 최고관리자가 올린 시험지는 지점 칸을 비워 둔다
-- (원장님 2026-12-08 «슈퍼 관리자 지점없이 가능하게 세팅» · «슈퍼 관리자 전용으로 전부 보이게»).
--
-- 비우는 칸은 «시험지의 지점을 따라 적는» 표의 것 셋이다.
--   mathlab_exam_paper.branch_id         — 시험지(올린 사람이 지점 없는 최고관리자면 NULL)
--   mathlab_exam_school_trend.branch_id  — 학교 경향 배치의 줄(«지점 없음» 묶음의 줄은 NULL)
--   mathlab_exam_feedback.branch_id      — 문항 피드백(지점은 시험지의 것)
-- 이미 비울 수 있는 칸: mathlab_metadata_correction_log · mathlab_question. 지점 칸이 없는 표: 분석 · 확장 · 복사 기록 등.
-- 그대로 두는 칸: mathlab_tenant_nearby_group.branch_id — 지점이 정하는 «주변 학교 묶음» 설정이라 시험지를 따르지 않는다.
--
-- 외래 키(mathlab_exam_paper → branch, ON DELETE RESTRICT)는 그대로 — NULL 은 외래 키 검사를 받지 않는다.
-- NOT NULL 을 걷기만 한다 — 지금 행은 하나도 바뀌지 않고, 지금 코드는 NULL 을 쓰지 않으므로 이 칸을 먼저 걷어도 산다.
-- 순서: DB 먼저 · 코드 나중(적용기 `scripts/qa/apply-mathlab-exam-no-branch-migration.ts`).
ALTER TABLE "mathlab_exam_paper" ALTER COLUMN "branch_id" DROP NOT NULL;
ALTER TABLE "mathlab_exam_school_trend" ALTER COLUMN "branch_id" DROP NOT NULL;
ALTER TABLE "mathlab_exam_feedback" ALTER COLUMN "branch_id" DROP NOT NULL;
