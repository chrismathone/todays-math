-- 개념 백지 사진 채점: 번호 자리를 재기 전(2026-12-04 20:09 전)에 발행한 지면의 문항 번호 자리.
-- 원장님 2026-12-04 «지금 첨삭도 해줄 수 있음 해줘» — 사진 위 ○ · △ · × 를 옛 지면에서도 문항 번호 위에 쓴다.
-- 발행 지면(concept_blank_printed_sheet)은 고칠 수 없다(cb_scan_issued_immutable) — 저장된 지면 HTML 을 다시 재어
-- 답 칸 · 표식이 저장된 것과 0.3mm 안에서 같을 때만 이 곁 표에 한 번 적는다(`backfill-question-spots.ts`).
-- 새 표 하나뿐 — 지금 있는 표 · 행은 만지지 않는다. 🔴 DB 먼저 · 코드 나중(이 표를 읽는 코드가 나가기 전에 적용한다).
-- statement
CREATE TABLE concept_blank_printed_sheet_spot (
  printed_sheet_id uuid PRIMARY KEY REFERENCES concept_blank_printed_sheet(id),
  -- [{ number: 쪽 번호, questions: [{ questionId, box, number? }] }] — 발행 layout.pages[].questions 와 같은 꼴(학생지 쪽만)
  pages jsonb NOT NULL CHECK (jsonb_typeof(pages) = 'array'),
  -- 다시 잰 답 칸 · 표식과 저장된 것의 가장 큰 차이(mm)
  gap_mm double precision NOT NULL CHECK (gap_mm >= 0 AND gap_mm <= 0.3),
  created_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
-- statement
CREATE TRIGGER cb_scan_sheet_spot_immutable BEFORE UPDATE ON concept_blank_printed_sheet_spot
  FOR EACH ROW EXECUTE FUNCTION cb_scan_immutable();
-- statement
ALTER TABLE concept_blank_printed_sheet_spot ENABLE ROW LEVEL SECURITY;
-- statement
REVOKE ALL ON concept_blank_printed_sheet_spot FROM PUBLIC;
-- statement
DO $$ DECLARE role_name text; BEGIN
  FOREACH role_name IN ARRAY ARRAY['anon','authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = role_name) THEN
      EXECUTE format('REVOKE ALL ON concept_blank_printed_sheet_spot FROM %I', role_name);
    END IF;
  END LOOP;
END $$;
