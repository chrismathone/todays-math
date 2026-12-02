-- 개념 백지 사진 채점: 시험지 하나 · 학생 하나에 제출은 하나 (원장님 2026-12-02).
-- 채점하면 답이 보인다 — 같은 시험지를 다시 찍어 새 제출로 다시 채점받지 못하게 한다.
-- 적용 전 운영 확인: 제출 1행 · 겹친 (시험지, 학생) 0.
-- statement
CREATE UNIQUE INDEX cb_scan_sheet_student ON concept_blank_scan_submission(printed_sheet_id, student_id);
