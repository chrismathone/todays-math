-- 개념 백지 학생별 인쇄. 운영 적용은 리드 검토 뒤에만 한다.
-- 기존 지면·제출·이름 촬영에는 값을 채우지 않는다. 배정 당시 반과 수강은 과거 사실로만 둔다.
-- statement
CREATE TABLE concept_blank_print_batch (
  id uuid PRIMARY KEY CHECK (id::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab]'),
  user_id uuid NOT NULL REFERENCES "user"(id),
  branch_id uuid REFERENCES branch(id),
  class_id uuid NOT NULL,
  class_name varchar(100) NOT NULL CHECK (length(btrim(class_name)) > 0),
  request_id uuid NOT NULL,
  request_sha256 text NOT NULL CHECK (request_sha256 ~ '^[a-f0-9]{64}$'),
  student_count integer NOT NULL CHECK (student_count BETWEEN 1 AND 500),
  spare_count integer NOT NULL CHECK (spare_count BETWEEN 0 AND 99),
  variants boolean NOT NULL,
  print_name boolean NOT NULL,
  created_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, request_id)
);
-- statement
CREATE INDEX cb_print_batch_class ON concept_blank_print_batch(class_id, created_at);
-- statement
CREATE INDEX cb_print_batch_owner ON concept_blank_print_batch(user_id, created_at);
-- statement
CREATE TRIGGER cb_print_batch_immutable BEFORE UPDATE ON concept_blank_print_batch
  FOR EACH ROW EXECUTE FUNCTION cb_scan_immutable();

-- 기존 SELECT는 layout만으로 새 지면을 가릴 수 있다. 옛 p 주소가 새 발행에 접근할 수 없게 한다.
-- statement
ALTER TABLE concept_blank_printed_sheet
  ADD COLUMN print_batch_id uuid REFERENCES concept_blank_print_batch(id),
  ADD COLUMN print_version integer,
  ADD CONSTRAINT cb_sheet_batch_pair CHECK (
    (print_batch_id IS NULL AND print_version IS NULL AND NOT (layout ? 'printBatchId'))
    OR (print_batch_id IS NOT NULL AND print_version IS NOT NULL AND print_version > 0
      AND (layout->>'printBatchId' = print_batch_id::text) IS TRUE)
  ),
  ADD CONSTRAINT cb_sheet_batch_version UNIQUE(print_batch_id, print_version);

-- 새 지면은 교사·지점과 묶음별 허용 판 수까지 맞아야 한다. 구판 INSERT에는 실행하지 않는다.
-- statement
CREATE FUNCTION cb_print_sheet_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM concept_blank_print_batch b
      WHERE b.id=NEW.print_batch_id AND b.user_id=NEW.user_id AND b.user_id=NEW.created_by
        AND b.branch_id IS NOT DISTINCT FROM NEW.branch_id
        AND NEW.print_version BETWEEN 1 AND CASE WHEN b.variants THEN b.student_count ELSE 1 END) THEN
    RAISE EXCEPTION '발행과 인쇄 묶음이 다릅니다.' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
-- statement
CREATE TRIGGER cb_print_sheet_match BEFORE INSERT ON concept_blank_printed_sheet
  FOR EACH ROW WHEN (NEW.print_batch_id IS NOT NULL) EXECUTE FUNCTION cb_print_sheet_guard();

-- id 자체가 QR의 추측하기 어려운 부별 참조다. 인쇄할 모습과 지문은 생성할 때 고정한다.
-- statement
CREATE TABLE concept_blank_print_assignment (
  id uuid PRIMARY KEY CHECK (id::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab]'),
  batch_id uuid NOT NULL REFERENCES concept_blank_print_batch(id),
  printed_sheet_id uuid NOT NULL REFERENCES concept_blank_printed_sheet(id),
  ordinal integer NOT NULL CHECK (ordinal > 0),
  kind text NOT NULL CHECK (kind IN ('assigned','spare')),
  student_id uuid REFERENCES student(id),
  student_name varchar(50),
  -- 동명이인만 발행 당시 전체 명단 순번을 둔다. 일부 선택의 배부 순서와 다를 수 있다.
  roster_ordinal integer CHECK (roster_ordinal IS NULL OR (kind='assigned' AND roster_ordinal>0)),
  enrollment_id uuid,
  student_pages jsonb NOT NULL CHECK (jsonb_typeof(student_pages)='array' AND jsonb_array_length(student_pages)>0),
  pages_sha256 text NOT NULL CHECK (pages_sha256 ~ '^[a-f0-9]{64}$'),
  created_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK ((kind='assigned' AND student_id IS NOT NULL AND student_name IS NOT NULL AND length(btrim(student_name))>0)
      OR (kind='spare' AND student_id IS NULL AND student_name IS NULL AND enrollment_id IS NULL)),
  UNIQUE(batch_id, ordinal),
  UNIQUE(batch_id, student_id)
);
-- statement
CREATE INDEX cb_assignment_student ON concept_blank_print_assignment(student_id);
-- statement
CREATE INDEX cb_assignment_sheet ON concept_blank_print_assignment(printed_sheet_id);
-- statement
CREATE TRIGGER cb_print_assignment_immutable BEFORE UPDATE ON concept_blank_print_assignment
  FOR EACH ROW EXECUTE FUNCTION cb_scan_immutable();
-- statement
CREATE FUNCTION cb_assignment_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM concept_blank_print_batch b
    JOIN concept_blank_printed_sheet p ON p.print_batch_id=b.id AND p.user_id=b.user_id
      AND p.branch_id IS NOT DISTINCT FROM b.branch_id
    WHERE b.id=NEW.batch_id AND p.id=NEW.printed_sheet_id
      AND jsonb_array_length(NEW.student_pages)=(p.snapshot->>'pageCount')::integer
      AND NOT EXISTS (
        SELECT 1 FROM jsonb_array_elements(NEW.student_pages) WITH ORDINALITY AS page(item,n)
        WHERE item->>'part' IS DISTINCT FROM 'student' OR item->'number' IS DISTINCT FROM to_jsonb(n)
          OR jsonb_typeof(item->'html') IS DISTINCT FROM 'string' OR btrim(item->>'html')=''
      )
      AND ((NEW.kind='assigned' AND NEW.ordinal<=b.student_count
            AND p.print_version=CASE WHEN b.variants THEN NEW.ordinal ELSE 1 END)
        OR (NEW.kind='spare' AND NEW.ordinal>b.student_count
            AND NEW.ordinal<=b.student_count+b.spare_count AND p.print_version=1))
  ) THEN
    RAISE EXCEPTION '배정과 발행 묶음이 다릅니다.' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
-- statement
CREATE TRIGGER cb_assignment_match BEFORE INSERT ON concept_blank_print_assignment
  FOR EACH ROW EXECUTE FUNCTION cb_assignment_guard();

-- statement
ALTER TABLE concept_blank_scan_submission
  ADD COLUMN assignment_id uuid REFERENCES concept_blank_print_assignment(id),
  ADD COLUMN print_batch_id uuid REFERENCES concept_blank_print_batch(id),
  ADD CONSTRAINT cb_submission_assignment UNIQUE(assignment_id),
  ADD CONSTRAINT cb_submission_batch_student UNIQUE(print_batch_id,student_id),
  DROP CONSTRAINT concept_blank_scan_submission_name_match_method_check,
  ADD CONSTRAINT cb_submission_link_method CHECK (
    name_match_method IN ('name-exact','teacher-picked','teacher-selected','student-account','assigned-qr')
  );
-- statement
ALTER TABLE concept_blank_scan_name_capture
  ADD COLUMN assignment_id uuid REFERENCES concept_blank_print_assignment(id);
-- statement
CREATE INDEX cb_capture_assignment ON concept_blank_scan_name_capture(assignment_id) WHERE assignment_id IS NOT NULL;
-- statement
ALTER TABLE concept_blank_scan_submission_context
  DROP CONSTRAINT concept_blank_scan_submission_context_student_link_method_check,
  ADD CONSTRAINT cb_context_link_method CHECK (
    student_link_method IN ('name-exact','teacher-picked','teacher-selected','student-account','assigned-qr')
  );

-- 한 제출은 같은 부만 가리킨다. 옛 지면은 NULL을 유지하며 새 지면을 옛 요청으로 우회할 수 없다.
-- statement
CREATE FUNCTION cb_submission_assignment_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE a concept_blank_print_assignment%ROWTYPE;
BEGIN
  IF TG_OP='UPDATE' AND (OLD.assignment_id IS DISTINCT FROM NEW.assignment_id
      OR OLD.printed_sheet_id IS DISTINCT FROM NEW.printed_sheet_id
      OR OLD.print_batch_id IS DISTINCT FROM NEW.print_batch_id) THEN
    RAISE EXCEPTION '제출의 배정은 바꿀 수 없습니다.' USING ERRCODE='23514';
  END IF;
  IF NEW.assignment_id IS NULL THEN
    IF NEW.print_batch_id IS NOT NULL OR NEW.name_match_method='assigned-qr'
        OR EXISTS (SELECT 1 FROM concept_blank_printed_sheet WHERE id=NEW.printed_sheet_id AND print_batch_id IS NOT NULL) THEN
      RAISE EXCEPTION '배정 번호가 필요합니다.' USING ERRCODE='23514';
    END IF;
    RETURN NEW;
  END IF;
  SELECT * INTO a FROM concept_blank_print_assignment WHERE id=NEW.assignment_id;
  IF NOT FOUND OR a.printed_sheet_id<>NEW.printed_sheet_id OR a.batch_id IS DISTINCT FROM NEW.print_batch_id
      OR (a.kind='assigned' AND (a.student_id<>NEW.student_id OR NEW.name_match_method IS DISTINCT FROM 'assigned-qr'
          OR NEW.written_name IS NOT NULL OR NEW.written_name_status IS NOT NULL OR NEW.name_match_result IS NOT NULL))
      -- 여분은 첫 묶음으로 직접 다시 쓴 답만 받는다. 학생 중복은 묶음 유일 제약이 막는다.
      OR (a.kind='spare' AND NEW.name_match_method='assigned-qr') THEN
    RAISE EXCEPTION '학생과 배정된 지면이 다릅니다.' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
-- statement
CREATE TRIGGER cb_submission_assignment_match BEFORE INSERT OR UPDATE OF
  printed_sheet_id,student_id,assignment_id,print_batch_id,name_match_method,written_name,written_name_status,name_match_result
  ON concept_blank_scan_submission FOR EACH ROW EXECUTE FUNCTION cb_submission_assignment_guard();

-- statement
CREATE FUNCTION cb_capture_assignment_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (TG_OP='UPDATE' AND (OLD.assignment_id IS DISTINCT FROM NEW.assignment_id
      OR OLD.printed_sheet_id IS DISTINCT FROM NEW.printed_sheet_id))
    OR (NEW.assignment_id IS NULL AND EXISTS (
      SELECT 1 FROM concept_blank_printed_sheet WHERE id=NEW.printed_sheet_id AND print_batch_id IS NOT NULL))
    OR (NEW.assignment_id IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM concept_blank_print_assignment a WHERE a.id=NEW.assignment_id AND a.kind='spare'
        AND a.printed_sheet_id=NEW.printed_sheet_id
        AND (NEW.submission_id IS NULL OR EXISTS (SELECT 1 FROM concept_blank_scan_submission s
          WHERE s.id=NEW.submission_id AND s.assignment_id=a.id)))) THEN
    RAISE EXCEPTION '배정지는 손글씨 이름으로 연결할 수 없습니다.' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
-- statement
CREATE TRIGGER cb_capture_assignment_match BEFORE INSERT OR UPDATE OF printed_sheet_id,assignment_id,submission_id
  ON concept_blank_scan_name_capture FOR EACH ROW EXECUTE FUNCTION cb_capture_assignment_guard();

-- 첫 공개에 쓰는 연결 방식과 배정을 따로 바꾸지 못하게 한다.
-- statement
CREATE FUNCTION cb_context_assignment_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (NEW.student_link_method='assigned-qr') IS DISTINCT FROM EXISTS (
    SELECT 1 FROM concept_blank_scan_submission s WHERE s.id=NEW.submission_id
      AND s.student_id=NEW.student_id AND s.assignment_id IS NOT NULL AND s.name_match_method='assigned-qr'
  ) THEN
    RAISE EXCEPTION '제출과 첫 공개의 배정 방식이 다릅니다.' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
-- statement
CREATE TRIGGER cb_context_assignment_match BEFORE INSERT ON concept_blank_scan_submission_context
  FOR EACH ROW EXECUTE FUNCTION cb_context_assignment_guard();

-- 배정 촬영의 모든 시작 번호를 묶는다. 직접 취소·만료 회수 뒤에도 같은 번호는 다시 쓰지 않는다.
-- statement
CREATE TABLE concept_blank_scan_start_request (
  request_id uuid PRIMARY KEY,
  submission_id uuid REFERENCES concept_blank_scan_submission(id) ON DELETE SET NULL
);
-- statement
CREATE INDEX cb_scan_start_submission ON concept_blank_scan_start_request(submission_id);

-- 한 제출에 검사·전송 하나. 전송에 실패하면 제출을 놓고 비공개 객체의 정리 정보만 남긴다.
-- 실제 저장이 확인된 사진은 기존 사진 표로 옮긴 뒤 같은 트랜잭션에서 임시 행을 지운다.
-- statement
CREATE TABLE concept_blank_scan_photo_attempt (
  id uuid PRIMARY KEY,
  submission_id uuid UNIQUE REFERENCES concept_blank_scan_submission(id),
  state text NOT NULL CHECK (state IN ('checking','uploading','failed')),
  changed_at timestamptz(3) NOT NULL DEFAULT clock_timestamp(),
  bucket text CHECK (length(bucket)>0),
  object_key text CHECK (length(object_key)>0),
  CHECK ((submission_id IS NULL) = (state='failed')),
  CHECK ((bucket IS NULL) = (state='checking') AND (object_key IS NULL) = (state='checking')),
  UNIQUE(bucket,object_key)
);
-- statement
CREATE INDEX cb_scan_attempt_age ON concept_blank_scan_photo_attempt(state,changed_at);
-- statement
ALTER TABLE concept_blank_scan_start_request ENABLE ROW LEVEL SECURITY;
-- statement
ALTER TABLE concept_blank_scan_photo_attempt ENABLE ROW LEVEL SECURITY;

-- statement
ALTER TABLE concept_blank_print_batch ENABLE ROW LEVEL SECURITY;
-- statement
ALTER TABLE concept_blank_print_assignment ENABLE ROW LEVEL SECURITY;
-- statement
REVOKE ALL ON concept_blank_print_batch,concept_blank_print_assignment,concept_blank_scan_start_request,concept_blank_scan_photo_attempt FROM PUBLIC;
-- statement
DO $$ DECLARE role_name text; BEGIN
  FOREACH role_name IN ARRAY ARRAY['anon','authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname=role_name) THEN
      EXECUTE format('REVOKE ALL ON concept_blank_print_batch,concept_blank_print_assignment,concept_blank_scan_start_request,concept_blank_scan_photo_attempt FROM %I',role_name);
    END IF;
  END LOOP;
END $$;
