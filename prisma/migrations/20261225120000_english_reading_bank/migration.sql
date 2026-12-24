-- 지문 문항 은행(원장님 2026-12-25 «진행시켜») — 새 표 둘을 만들고, 문항 표(english_item)가 받는 값의 폭을 넓힌다.
-- 설계: docs/planning/english-reading-bank-metadata-20261224.md §2.5 · §5
--
-- 🔴 DB 먼저 · 코드 나중. 이 표를 모르는 배포판은 아무것도 읽지 않으므로 코드를 배포하기 전에 적용하고 실어도 된다.
-- 🔴 은행 문항으로 과제를 낸 뒤에는 이 표를 읽는 배포판보다 앞으로 되돌리지 않는다 — 그런 과제의 얼린 묶음은 판 2다
--    (`src/contracts/englishReading.contract.ts`).
-- 지문 세트(english_question_set)에 넣지 않은 까닭: 세트는 선생님의 시험에 딸린 것이고 문항마다 글을 따로 든다. 은행은 서비스 전체의
-- 것이고, 글 하나에 모든 문항의 표시를 심어 두고 고른 문항만 드러낸다(`src/lib/english/reading-bank/unit.ts`).
-- 시험: src/__tests__/helpers/englishItemFixture.ts 가 이 파일을 PGlite 에 그대로 적용한다.

-- statement
-- 지문 하나 — 딸린 문항은 하나에서 여덟. 번호는 이름에서 짓는다(`reading-bank/pack.ts`) — 두 번 실어도 한 줄이다
CREATE TABLE IF NOT EXISTS english_reading_bank_unit (
  id uuid PRIMARY KEY,
  -- 만든 쪽의 이름 — «고1-5-07» · 그 글로 코드가 만든 것은 «고1-5-07-order»
  name varchar(80) NOT NULL CHECK (btrim(name) <> ''),
  grade varchar(4) NOT NULL CHECK (grade IN ('중1', '중2', '중3', '고1', '고2', '고3')),
  -- 표시를 원문으로 되돌린 글의 지문(sha256) — 같은 글로 만든 것끼리 같다. 한 과제에는 하나만 담는다
  passage_key char(64) NOT NULL CHECK (passage_key ~ '^[a-f0-9]{64}$'),
  current_version integer NOT NULL CHECK (current_version >= 1),
  -- 거둔 지문 — 찾기에서 빠지고 새 과제에 담지 못한다. 이미 낸 과제는 얼린 묶음으로 그대로 푼다
  retired_at timestamptz NULL,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL
);
-- statement
CREATE UNIQUE INDEX IF NOT EXISTS english_reading_bank_unit_name_key
  ON english_reading_bank_unit(name);
-- statement
CREATE INDEX IF NOT EXISTS english_reading_bank_unit_passage_idx
  ON english_reading_bank_unit(passage_key);

-- statement
-- 판 — 내용이 다르면 하나 올리고 옛 판은 남긴다(과제가 어느 판에서 떴는지 적는다)
CREATE TABLE IF NOT EXISTS english_reading_bank_unit_version (
  unit_id uuid NOT NULL REFERENCES english_reading_bank_unit(id) ON DELETE RESTRICT,
  version integer NOT NULL CHECK (version >= 1),
  -- `readingBankUnitSchema` — 정답 · 해설 · 전문 해석이 들어 있다. 교사에게만 간다
  document jsonb NOT NULL CHECK (jsonb_typeof(document) = 'object'),
  content_sha256 char(64) NOT NULL CHECK (content_sha256 ~ '^[a-f0-9]{64}$'),
  imported_at timestamptz NOT NULL,
  imported_by uuid NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  PRIMARY KEY (unit_id, version)
);
-- statement
ALTER TABLE english_reading_bank_unit
  DROP CONSTRAINT IF EXISTS english_reading_bank_unit_current_fkey;
-- statement
ALTER TABLE english_reading_bank_unit
  ADD CONSTRAINT english_reading_bank_unit_current_fkey
  FOREIGN KEY (id, current_version)
  REFERENCES english_reading_bank_unit_version(unit_id, version)
  DEFERRABLE INITIALLY DEFERRED;

-- statement
-- 문항 표에 은행 지문의 문항도 싣는다 — 값의 폭만 넓힌다. 있던 줄은 모두 그대로 맞는다
ALTER TABLE english_item DROP CONSTRAINT IF EXISTS english_item_store_check;
-- statement
ALTER TABLE english_item ADD CONSTRAINT english_item_store_check
  CHECK (store IN ('practice_set', 'bank_set', 'listening_set', 'question_set', 'reading_unit'));
-- statement
-- 은행 지문도 서비스 전체의 것이라 소유자가 없다
ALTER TABLE english_item DROP CONSTRAINT IF EXISTS english_item_check;
-- statement
ALTER TABLE english_item ADD CONSTRAINT english_item_check
  CHECK ((owner_id IS NULL) = (store IN ('practice_set', 'bank_set', 'reading_unit')));

-- statement
-- 공개 API(Supabase 의 anon · authenticated 역할)로는 읽지 못하게 — 이웃 듣기 은행 표와 같은 처리
DO $$
DECLARE t text; r text;
BEGIN
  FOREACH t IN ARRAY ARRAY['english_reading_bank_unit', 'english_reading_bank_unit_version'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE %I FROM PUBLIC', t);
    FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
      IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
        EXECUTE format('REVOKE ALL ON TABLE %I FROM %I', t, r);
      END IF;
    END LOOP;
  END LOOP;
END $$;
