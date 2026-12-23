-- 영어 문항 한 줄(원장님 2026-12-22 «생성되는 모든 영어문제에 … 메타데이터를 삽입하여 사용할 수 있게») — 더하기만.
--
-- 원본은 그대로 제 문서(연습 세트 · 듣기 자료 · 지문 세트)에 있고, 이 표는 찾고 고르기 위한 색인이다. 원본에서 언제든 다시 만들 수
-- 있다(`scripts/english-items/backfill.ts`) — 다시 만들 수 없는 것은 문항 코드와 교사가 고친 칸(edits)뿐이다.
-- 🔴 대본과 정답 글은 넣지 않는다.
-- 🔴 누가 볼 수 있는지는 owner_id · branch_id 가 아니라 읽을 때 원본 표의 소유자로 정한다(`src/lib/english/items/search.ts`) — 색인이
--    낡아도 남의 문항이 보이지 않게.
CREATE TABLE IF NOT EXISTS english_item (
  -- `EL21-K7M2` — 한 번 붙이면 바꾸지 않는다
  code varchar(9) PRIMARY KEY CHECK (code ~ '^E[LR][12][123]-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$'),
  store varchar(20) NOT NULL CHECK (store IN ('practice_set', 'listening_set', 'question_set')),
  set_id uuid NOT NULL,
  -- 이 줄을 만든 원본의 판(연습 세트의 판 · 나머지는 revision)
  version integer NOT NULL CHECK (version >= 1),
  item_id varchar(100) NOT NULL CHECK (item_id <> ''),
  skill varchar(10) NOT NULL CHECK (skill IN ('reading', 'listening')),
  -- 연습 세트는 서비스 전체의 것이라 소유자가 없다
  owner_id uuid NULL REFERENCES "user"(id) ON DELETE CASCADE,
  branch_id uuid NULL REFERENCES branch(id) ON DELETE SET NULL,
  -- 실제 기출이 들어 있다 — 서버 스위치 `ENGLISH_LISTENING_NATIONAL_IMPORT` 뒤에 있다
  "national" boolean NOT NULL,
  grade varchar(4) NOT NULL CHECK (grade IN ('중1', '중2', '중3', '고1', '고2', '고3')),
  difficulty varchar(4) NULL CHECK (difficulty IN ('low', 'mid', 'high')),
  type varchar(20) NOT NULL,
  theme varchar(20) NULL,
  ability varchar(12) NULL CHECK (ability IN ('detail', 'main_idea', 'inference', 'form', 'production')),
  origin varchar(20) NOT NULL CHECK (origin IN ('national', 'national_variant', 'ai', 'authored', 'pdf', 'restored')),
  source_year smallint NULL,
  source_round smallint NULL,
  number smallint NOT NULL CHECK (number BETWEEN 1 AND 100),
  set_title varchar(200) NOT NULL,
  set_item_count smallint NOT NULL CHECK (set_item_count >= 1),
  set_duration_ms integer NULL CHECK (set_duration_ms >= 0),
  -- 같은 회차의 실제 기출 · 변형 하 · 중 · 상은 family 가 같고 family_order 가 그 차례(0 ~ 3)다
  family varchar(80) NULL,
  family_order smallint NOT NULL DEFAULT 0,
  prompt varchar(2000) NOT NULL,
  words integer NOT NULL CHECK (words >= 0),
  words_per_minute smallint NULL,
  duration_ms integer NULL CHECK (duration_ms >= 0),
  grammar text[] NOT NULL DEFAULT '{}',
  -- 찾기 글(소문자) — 코드 · 발문 · 묶음 이름 · 소재 · 주제어 · 어려운 낱말
  search text NOT NULL,
  assignable boolean NOT NULL,
  blocked_reason varchar(200) NULL,
  -- 화면이 읽는 메타데이터(`englishItemMetadataSchema`) — 잰 값 · 분류 · 교사가 고친 칸을 합친 것
  metadata jsonb NOT NULL CHECK (jsonb_typeof(metadata) = 'object'),
  -- 교사가 고친 칸(`englishItemPatchSchema`) — 다시 재도 덮지 않는다
  edits jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(edits) = 'object'),
  -- 분류가 읽는 글의 지문 — 바뀌면 다시 분류한다
  content_sha256 char(64) NOT NULL CHECK (content_sha256 ~ '^[a-f0-9]{64}$'),
  measured_version smallint NOT NULL CHECK (measured_version >= 1),
  classify_state varchar(8) NOT NULL DEFAULT 'waiting' CHECK (classify_state IN ('waiting', 'done', 'failed')),
  classify_tries smallint NOT NULL DEFAULT 0,
  classified jsonb NULL CHECK (jsonb_typeof(classified) = 'object'),
  -- 이 줄 전체의 지문 — 같으면 다시 쓰지 않는다
  row_sha256 char(64) NOT NULL,
  source_updated_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  -- 원본에서 빠졌다 — 코드를 남겨 두려고 지우지 않는다
  removed_at timestamptz NULL,
  CHECK ((owner_id IS NULL) = (store = 'practice_set')),
  CHECK (assignable = (blocked_reason IS NULL)),
  CHECK ((classify_state = 'done') = (classified IS NOT NULL))
);
-- 한 문항에 코드는 하나 — 판이 올라가도 같은 줄이다
CREATE UNIQUE INDEX IF NOT EXISTS english_item_source_key ON english_item(store, set_id, item_id);
CREATE INDEX IF NOT EXISTS english_item_family_idx ON english_item(family, number) WHERE family IS NOT NULL;
CREATE INDEX IF NOT EXISTS english_item_owner_idx ON english_item(owner_id);
CREATE INDEX IF NOT EXISTS english_item_branch_idx ON english_item(branch_id);
-- 문항마다 정답률을 낼 때 그 문항의 판만 읽는다(지금 있는 색인은 학생으로 시작한다)
CREATE INDEX IF NOT EXISTS english_listening_practice_run_item_idx
  ON english_listening_practice_run(set_id, item_id, started_at);

-- 공개 API(Supabase 의 anon · authenticated 역할)로는 읽지 못하게 — 이웃 연습 표와 같은 처리
DO $$
DECLARE r text;
BEGIN
  ALTER TABLE english_item ENABLE ROW LEVEL SECURITY;
  REVOKE ALL ON TABLE english_item FROM PUBLIC;
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE ALL ON TABLE english_item FROM %I', r);
    END IF;
  END LOOP;
END $$;
