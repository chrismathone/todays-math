-- 듣기 문항 은행(원장님 2026-12-22 «듣기문항을 각 학년별로 300개정도씩») — 더하기만.
--
-- 회차 세트의 표(english_listening_practice_set)에 넣지 않고 따로 둔다. 그 표를 읽는 배포판은 있는 줄을 모두 회차 세트로 해석해,
-- 회차가 없는 은행 줄이 끼면 듣기 목록이 깨진다. 이 표는 그 배포판이 모르므로 코드를 배포하기 전에 실어도 된다.
-- 읽는 길은 같다(`src/lib/english/listening/practice/setStore.ts`). 🔴 회차 목록 · 회차로 내는 과제 · 실전에는 나오지 않는다.
-- 음원은 연습 세트와 같은 자리(듣기 음원 자산 · 비공개 보관함)를 쓴다.

CREATE TABLE IF NOT EXISTS english_listening_bank_set (
  id uuid PRIMARY KEY,
  grade varchar(10) NOT NULL CHECK (grade IN ('middle1', 'middle2', 'middle3', 'high1', 'high2', 'high3')),
  -- 묶음 번호
  bank smallint NOT NULL CHECK (bank >= 1),
  kind varchar(10) NOT NULL CHECK (kind IN ('low', 'mid', 'high')),
  current_version integer NOT NULL CHECK (current_version >= 1),
  -- 거둔 묶음 — «듣기 문항»에서 빠지고 새 과제에 담지 못한다. 이미 낸 과제는 그대로 푼다(그래서 줄을 지우지 않는다)
  retired_at timestamptz NULL,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS english_listening_bank_set_name_key
  ON english_listening_bank_set(grade, bank, kind);

-- 판 — 내용이 다르면 하나 올리고 옛 판은 남긴다(과제와 학생 기록이 옛 판을 가리킨다)
CREATE TABLE IF NOT EXISTS english_listening_bank_set_version (
  set_id uuid NOT NULL REFERENCES english_listening_bank_set(id) ON DELETE RESTRICT,
  version integer NOT NULL CHECK (version >= 1),
  -- `listeningBankSetSchema`
  document jsonb NOT NULL CHECK (jsonb_typeof(document) = 'object'),
  -- 음원 자산 · 문항 구간(바이트) · 그림 열쇠 → 그림 지문(`mediaMap.ts` 의 bankSetMediaSchema)
  media jsonb NOT NULL CHECK (jsonb_typeof(media) = 'object'),
  content_sha256 char(64) NOT NULL CHECK (content_sha256 ~ '^[a-f0-9]{64}$'),
  -- 들인 폴더 이름 · 음원 지문 — 대본 · 발문은 없다
  source jsonb NOT NULL CHECK (jsonb_typeof(source) = 'object'),
  imported_at timestamptz NOT NULL,
  imported_by uuid NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  PRIMARY KEY (set_id, version),
  CHECK (document->>'setId' = set_id::text)
);
ALTER TABLE english_listening_bank_set
  DROP CONSTRAINT IF EXISTS english_listening_bank_set_current_fkey;
ALTER TABLE english_listening_bank_set
  ADD CONSTRAINT english_listening_bank_set_current_fkey
  FOREIGN KEY (id, current_version)
  REFERENCES english_listening_bank_set_version(set_id, version)
  DEFERRABLE INITIALLY DEFERRED;

-- 그림 — 바이트는 비공개 보관함에 있고 여기에는 열쇠 · 크기 · 지문만 둔다. 내용 지문마다 한 줄이라 여러 묶음의 문항이 같은 그림을
-- 가리킨다. 판이 바뀌거나 묶음을 거둬도 지우지 않는다.
CREATE TABLE IF NOT EXISTS english_listening_bank_image (
  sha256 char(64) PRIMARY KEY CHECK (sha256 ~ '^[a-f0-9]{64}$'),
  mime_type varchar(20) NOT NULL CHECK (mime_type = 'image/webp'),
  width integer NOT NULL CHECK (width BETWEEN 1 AND 4000),
  height integer NOT NULL CHECK (height BETWEEN 1 AND 4000),
  byte_length integer NOT NULL CHECK (byte_length BETWEEN 1 AND 1048576),
  storage_bucket varchar(63) NOT NULL,
  storage_key varchar(120) NOT NULL UNIQUE,
  storage_etag varchar(202) NOT NULL,
  created_at timestamptz NOT NULL
);

-- 공개 API(Supabase 의 anon · authenticated 역할)로는 읽지 못하게 — 이웃 연습 표와 같은 처리
DO $$
DECLARE t text; r text;
BEGIN
  FOREACH t IN ARRAY ARRAY['english_listening_bank_set', 'english_listening_bank_set_version', 'english_listening_bank_image'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE %I FROM PUBLIC', t);
    FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
      IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
        EXECUTE format('REVOKE ALL ON TABLE %I FROM %I', t, r);
      END IF;
    END LOOP;
  END LOOP;
END $$;
