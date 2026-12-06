-- 개념 백지 사진 채점: 답안을 처음 공개할 때의 학생 · 반 · 지점 · 에이와 연결.
-- 원장님 2026-12-07 «선생님 · 반 · 학생이 동기화되므로 채점 기록이 학생에게 남을 수 있게 할 것. 가능한 모든 팩터들로».
-- 판정 이력은 concept_blank_scan_grade 에 그대로 쌓는다 — 이 표는 그때의 맥락만 제출 한 건에 한 번 적는다(Codex 협의
-- docs/planning/tracks/reports/cb-scan-student-record-codex-20261207.md (가) · (나) · (마)). 동기화가 학생의 반을 옮기거나
-- 반 이름을 바꿔도 그때 값이 남는다. 이 표가 서기 전에 공개된 답안은 legacy-unknown(그때 반을 모른다 — 지금 반으로 채우지 않는다).
-- 반 · 수강은 FK 없이 값만 — 지난 반을 지우는 일을 이 표가 막지 않게.
-- 새 표 하나뿐 — 지금 있는 표 · 행은 만지지 않는다. 🔴 DB 먼저 · 코드 나중(이 표에 쓰는 코드가 나가기 전에 적용한다).
-- statement
CREATE TABLE concept_blank_scan_submission_context (
  submission_id uuid PRIMARY KEY REFERENCES concept_blank_scan_submission(id),
  student_id uuid NOT NULL REFERENCES student(id),
  -- 제출의 연결 방식(name_match_method, 없으면 학생 계정 · 교사 선택)
  student_link_method text NOT NULL
    CHECK (student_link_method IN ('name-exact','teacher-picked','teacher-selected','student-account')),
  -- recorded = 처음 공개한 트랜잭션에서 적음 · legacy-unknown = 이 표가 서기 전에 공개된 답안
  context_basis text NOT NULL CHECK (context_basis IN ('recorded','legacy-unknown')),
  -- 학생(그때) — legacy-unknown 은 비운다
  is_test boolean,
  school_level varchar(2),
  school_grade int,
  student_branch_id uuid,
  eywa_binding_id uuid,
  eywa_source_epoch uuid,
  eywa_student_id uuid,
  -- 그때 반: single(발행 · 촬영 교사 범위에 맞는 반 하나) · local(연계 밖 학생의 반) ·
  --          ambiguous(맞는 반이 여럿 — 고르지 않는다) · none(맞는 반 없음) · legacy-unknown
  class_basis text NOT NULL
    CHECK (class_basis IN ('single','local','ambiguous','none','legacy-unknown')),
  class_id uuid,
  class_name varchar(100),
  class_grade varchar(10),
  class_branch_id uuid,
  class_owner_id uuid,
  eywa_class_id uuid,
  enrollment_id uuid,
  recorded_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK ((class_basis IN ('single','local')) = (class_id IS NOT NULL AND class_name IS NOT NULL)),
  CHECK ((context_basis = 'legacy-unknown') = (class_basis = 'legacy-unknown')),
  CHECK (context_basis = 'recorded' OR (is_test IS NULL AND school_level IS NULL AND school_grade IS NULL
    AND student_branch_id IS NULL AND eywa_binding_id IS NULL AND eywa_source_epoch IS NULL AND eywa_student_id IS NULL))
);
-- statement
CREATE INDEX cb_scan_context_student ON concept_blank_scan_submission_context(student_id);
-- statement
CREATE INDEX cb_scan_context_class ON concept_blank_scan_submission_context(class_id) WHERE class_id IS NOT NULL;
-- statement
CREATE TRIGGER cb_scan_context_immutable BEFORE UPDATE ON concept_blank_scan_submission_context
  FOR EACH ROW EXECUTE FUNCTION cb_scan_immutable();
-- statement
ALTER TABLE concept_blank_scan_submission_context ENABLE ROW LEVEL SECURITY;
-- statement
REVOKE ALL ON concept_blank_scan_submission_context FROM PUBLIC;
-- statement
DO $$ DECLARE role_name text; BEGIN
  FOREACH role_name IN ARRAY ARRAY['anon','authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = role_name) THEN
      EXECUTE format('REVOKE ALL ON concept_blank_scan_submission_context FROM %I', role_name);
    END IF;
  END LOOP;
END $$;
