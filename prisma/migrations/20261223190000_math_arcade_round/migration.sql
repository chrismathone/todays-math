-- 2026-12-23 원장님 «db는 승인해줌» · «모든 학생 관련 기록들이 db에 남고 참고할 수 있는 데이터가» · «필요한 기록만 남기도록» — 수학 오락실 한 판의 기록.
--
-- 표 하나를 새로 만든다. 지금 있는 표 · 행은 만지지 않는다. 🔴 DB 먼저 · 코드 나중.
-- 한 판에 한 줄 — 게임 · 단원 · 난이도 · 점수 · 걸린 시간 · 유형마다의 맞음/틀림(items). 학생이 쓴 답의 글자 · 누른 과정은 남기지 않는다.
-- id 는 화면이 판마다 한 번 짓는다 — 같은 판을 다시 보내도 한 줄이다. 학생을 지우면 같이 지워진다.
-- 🔴 서버만 읽고 쓴다 — RLS 를 켜고 브라우저 역할(anon · authenticated)의 권한을 걷는다.
-- 문장 사이는 `-- statement` 줄로 가른다(적용 스크립트가 이 줄로 나눈다).

-- statement

CREATE TABLE "math_arcade_round" (
  "id" UUID NOT NULL,
  "student_id" UUID NOT NULL,
  "game" VARCHAR(12) NOT NULL,
  "scope" VARCHAR(120) NOT NULL,
  "level" VARCHAR(8),
  "score" INTEGER NOT NULL,
  "total" INTEGER,
  "elapsed_ms" INTEGER,
  "items" JSONB NOT NULL DEFAULT '[]',
  "played_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "math_arcade_round_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "math_arcade_round_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "student"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "math_arcade_round_score_check" CHECK ("score" >= 0 AND ("total" IS NULL OR "total" >= "score")),
  CONSTRAINT "math_arcade_round_items_check" CHECK (jsonb_typeof("items") = 'array')
);

-- statement
CREATE INDEX "math_arcade_round_student_id_played_at_idx" ON "math_arcade_round" ("student_id", "played_at");

-- statement
ALTER TABLE "math_arcade_round" ENABLE ROW LEVEL SECURITY;

-- statement
REVOKE ALL ON "math_arcade_round" FROM PUBLIC;

-- statement
DO $$ DECLARE role_name text; BEGIN
  FOREACH role_name IN ARRAY ARRAY['anon','authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = role_name) THEN
      EXECUTE format('REVOKE ALL ON "math_arcade_round" FROM %I', role_name);
    END IF;
  END LOOP;
END $$;
