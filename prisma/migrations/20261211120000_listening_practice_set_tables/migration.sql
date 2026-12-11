-- 듣기평가 연습(D-166) — 원장님 승인 2026-12-11 «연습도 넣어보자 … 넣자 전국거»로 공유 DB 에 적용.
-- 본문은 초안 `prisma/drafts/listening-practice-set-tables.sql` 그대로다(시험이 그 초안을 PGlite 에 깐다 — 둘을 같이 고친다).

-- 듣기평가 연습(D-166) — 세트 저장소의 표. 🔴 미적용 초안(2026-12-11, listen-store 갈래).
--
-- 적용하지 않았다. `schema.prisma` 에 모델을 넣지 않았다(코드는 원시 SQL 로만 읽고 쓴다 — 표가 없으면 503).
-- 순서는 DB 먼저 · 코드 나중: 이 SQL 을 공유 DB 에 적용한 뒤에 싣기 도구(`scripts/listening-practice/load-practice-sets.mts
-- --apply`)를 돌리고, 그 뒤에 연습 API 가 세트를 읽는다. 적용은 리드가 원장님께 여쭌 뒤.
-- 이 파일을 먼저, 그다음 `listening-practice-tables.sql`(숙제 · 판 · 실전)을 적용한다 — 서로 FK 는 없다(아래).
-- 시험: src/__tests__/helpers/listeningPracticeFixture.ts 의 `practiceSetPglite` 가 PGlite 에 이 파일을 그대로 적용한다.
-- 🔴 적용할 때는 이 저장소의 관례대로 `schema.prisma` 의 `@@map` 모델과 `prisma/migrations/` 폴더를 같이 만든다
--    (`listening-practice-tables.sql` 머리말과 같다). 지금은 만들지 않았다.
--
-- 세트는 서비스 전체의 것이다(교사 · 지점 소유가 아니다) — 학생은 영어듣기 메뉴가 있으면 모든 세트를 본다.
-- 🔴 원본(kind = 'original')은 서버 스위치 `ENGLISH_LISTENING_NATIONAL_IMPORT=on` 일 때만 싣고, 꺼져 있으면 읽기에서도 뺀다
--    (`setStore.ts` 의 목록 · `listening/nationalImport.ts`).
--
-- 음원은 이 표에 두지 않는다 — 기존 듣기 음원 자산(`english_listening_media_asset` · 비공개 Storage 버킷)을 쓴다.
-- 그 표의 "setId" 는 `english_listening_set` 을 가리키는 FK 라, 싣기 도구가 들인 사람마다 **숨긴 운반 세트** 한 줄을 둔다:
--   english_listening_set(id = 이름에서 정한 UUID, owner_id = 들인 사람, branch_id = NULL,
--                         document = {"id","ownerId","branchId":null,"practiceMediaCarrier":{"decision":"D-166"}},
--                         deleted_at = 만든 때)
-- deleted_at 이 있어 기존 듣기의 목록 · 상세 · 음원 · 발행 어디에도 나오지 않는다(`ownedSet` · `readablePublishedSet` 가 거절).
-- 연습 음원 길만 운반 세트의 자산을 내 준다(`practice/media.server.ts`). 판의 media.audio[].assetId 가 그 자산이다.

-- 세트 한 벌 — 계약(`listeningPracticeSetSchema`)의 setId. 지금 판을 가리킨다.
CREATE TABLE IF NOT EXISTS english_listening_practice_set (
  id uuid PRIMARY KEY,
  grade varchar(10) NOT NULL CHECK (grade IN ('middle1', 'middle2', 'middle3', 'high1', 'high2', 'high3')),
  year smallint NOT NULL CHECK (year IN (2025, 2026)),
  round smallint NOT NULL CHECK (round IN (1, 2)),
  kind varchar(10) NOT NULL CHECK (kind IN ('original', 'low', 'mid', 'high')),
  -- 원본 · 변형 — kind 에서 정해지지만 따로 둔다(원본만 거르는 읽기 · 스위치)
  origin varchar(10) NOT NULL CHECK (origin IN ('original', 'variant')),
  current_version integer NOT NULL CHECK (current_version >= 1),
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  CHECK ((kind = 'original') = (origin = 'original'))
);
-- 회차 · 난이도마다 세트는 하나 — 다른 setId 로 같은 회차를 또 들이면 거절된다
CREATE UNIQUE INDEX IF NOT EXISTS english_listening_practice_set_round_key
  ON english_listening_practice_set(grade, year, round, kind);

-- 판 — 같은 setId 를 다시 들일 때 내용이 다르면 판을 하나 올리고 옛 판은 남긴다(학생 기록이 옛 판을 가리킬 수 있다).
-- 내용이 지금 판과 같으면(content_sha256) 아무것도 쓰지 않는다.
CREATE TABLE IF NOT EXISTS english_listening_practice_set_version (
  set_id uuid NOT NULL REFERENCES english_listening_practice_set(id) ON DELETE RESTRICT,
  version integer NOT NULL CHECK (version >= 1),
  -- 계약 세트 — 음원 자리표를 실제 자산 ID 로 바꾼 것. 원장님 승인 기록(D-166)이 안에 있다.
  document jsonb NOT NULL CHECK (jsonb_typeof(document) = 'object'),
  approval jsonb NOT NULL CHECK (jsonb_typeof(approval) = 'object'),
  -- 음원 자산 · 실전 문항 구간(바이트) · 그림 열쇠 → 그림 지문(`practice/mediaMap.ts` 의 practiceSetMediaSchema)
  media jsonb NOT NULL CHECK (jsonb_typeof(media) = 'object'),
  -- 내용 지문 — 자리표 그대로의 세트 + 재생 음원 sha256 + 그림 sha256 의 정렬된 JSON 의 sha256(`setStore.ts`)
  content_sha256 char(64) NOT NULL CHECK (content_sha256 ~ '^[a-f0-9]{64}$'),
  -- 들인 폴더 이름(«중2/2026-2/low») · 원본 음원 sha256 · 사람 확인 남은 수 — 글(대본 · 발문)은 없다
  source jsonb NOT NULL CHECK (jsonb_typeof(source) = 'object'),
  imported_at timestamptz NOT NULL,
  imported_by uuid NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  PRIMARY KEY (set_id, version),
  CHECK (document->>'setId' = set_id::text),
  CHECK (document->'approval' = approval)
);

-- 지금 판은 있는 판이어야 한다 — 세트 줄과 첫 판을 한 거래에서 넣으므로 거래 끝에 잰다
ALTER TABLE english_listening_practice_set
  DROP CONSTRAINT IF EXISTS english_listening_practice_set_current_fkey;
ALTER TABLE english_listening_practice_set
  ADD CONSTRAINT english_listening_practice_set_current_fkey
  FOREIGN KEY (id, current_version)
  REFERENCES english_listening_practice_set_version(set_id, version)
  DEFERRABLE INITIALLY DEFERRED;

-- 그림 — 비공개(공개 버킷에 올리지 않는다 · 원본 그림은 권리 확인 전). 지문(sha256)으로 한 번만 둔다 — 판이 바뀌어도 같은
-- 그림은 같은 줄이다. 학생에게는 `practice/media.ts` 의 권한 확인을 지나서만 나간다. 회차당 수십 장 · 한 장 수백 KB 라 DB 에 둔다.
CREATE TABLE IF NOT EXISTS english_listening_practice_image (
  sha256 char(64) PRIMARY KEY CHECK (sha256 ~ '^[a-f0-9]{64}$'),
  mime_type varchar(20) NOT NULL CHECK (mime_type IN ('image/png')),
  width integer NOT NULL CHECK (width BETWEEN 1 AND 4000),
  height integer NOT NULL CHECK (height BETWEEN 1 AND 4000),
  byte_length integer NOT NULL CHECK (byte_length BETWEEN 1 AND 2097152),
  bytes bytea NOT NULL CHECK (octet_length(bytes) = byte_length),
  created_at timestamptz NOT NULL,
  -- 지문이 내용과 다르면 넣지 못한다
  CHECK (sha256 = encode(sha256(bytes), 'hex'))
);

-- 공개 API(Supabase 의 anon · authenticated 역할)로는 읽지 못하게 — 기존 듣기 표(`20261003120000_english_listening`)와 같은 처리.
-- 앱은 표 주인 역할로 붙어 RLS 를 지나지 않는다. 원본 그림 · 세트 문서가 공개 키로 새지 않게 하는 줄이다.
DO $$
DECLARE t text; r text;
BEGIN
  FOREACH t IN ARRAY ARRAY['english_listening_practice_set', 'english_listening_practice_set_version', 'english_listening_practice_image'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE %I FROM PUBLIC', t);
    FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
      IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
        EXECUTE format('REVOKE ALL ON TABLE %I FROM %I', t, r);
      END IF;
    END LOOP;
  END LOOP;
END $$;
