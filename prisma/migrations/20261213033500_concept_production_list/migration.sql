-- 오늘의 개념 제작 목록. 미적용 초안. 리드 검토 후 DB 먼저, 읽기와 전송 도구 순으로 배포한다.
-- 목록 갱신 중에도 기존 초안의 제작 판 근거(anchors)는 바꾸지 않는다.
CREATE TABLE concept_production_list (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  revision char(64) NOT NULL CHECK (revision ~ '^[0-9a-f]{64}$'),
  generated_at timestamptz(3) NOT NULL,
  received_at timestamptz(3) NOT NULL DEFAULT now(),
  document jsonb NOT NULL CHECK (jsonb_typeof(document) = 'object'),
  anchors jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(anchors) = 'object')
);

ALTER TABLE concept_production_list ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE concept_production_list FROM PUBLIC;
DO $$
DECLARE
  r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE ALL ON TABLE concept_production_list FROM %I', r);
    END IF;
  END LOOP;
END $$;
