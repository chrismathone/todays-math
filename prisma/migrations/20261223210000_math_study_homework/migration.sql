-- 2026-12-23 원장님 «영어듣기처럼 바로 그냥 수학 학습실로 들어갈 수 있게 · 개념학습을 기본으로 하고 이후에 연산 학습실은 추가로 더 얼마든지
-- · 영어듣기처럼 사전에 원하는 세팅으로 학생들에게 배정할 수 있게» — 수학 학습실 과제(배정).
--
-- 표 둘을 새로 만들고, 학습실 한 판의 표(math_arcade_round)에 «어느 과제의 어느 날 몫인가» 칸 둘(NULL 허용)을 더한다.
-- 지금 있는 행은 만지지 않는다(새 칸은 NULL — 자유 연습의 판). 🔴 DB 먼저 · 코드 나중.
-- 🔴 서버만 읽고 쓴다 — RLS 를 켜고 브라우저 역할(anon · authenticated)의 권한을 걷는다.
-- 문장 사이는 `-- statement` 줄로 가른다(적용 스크립트가 이 줄로 나눈다).

-- statement
CREATE TABLE "math_study_homework" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "branch_id" UUID,
  "settings" JSONB NOT NULL,
  "start_date" DATE NOT NULL,
  "end_date" DATE NOT NULL,
  "request_id" UUID NOT NULL,
  "cancelled_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "math_study_homework_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "math_study_homework_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "math_study_homework_dates_check" CHECK ("start_date" <= "end_date"),
  CONSTRAINT "math_study_homework_settings_check" CHECK (jsonb_typeof("settings") = 'object')
);

-- statement
CREATE UNIQUE INDEX "math_study_homework_request_id_key" ON "math_study_homework" ("request_id");

-- statement
CREATE INDEX "math_study_homework_user_id_created_at_idx" ON "math_study_homework" ("user_id", "created_at");

-- statement
CREATE TABLE "math_study_homework_target" (
  "id" UUID NOT NULL,
  "homework_id" UUID NOT NULL,
  "student_id" UUID NOT NULL,
  "class_id" UUID,
  "revoked_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "math_study_homework_target_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "math_study_homework_target_homework_id_fkey" FOREIGN KEY ("homework_id") REFERENCES "math_study_homework"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "math_study_homework_target_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "student"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- statement
CREATE UNIQUE INDEX "math_study_homework_target_homework_id_student_id_key" ON "math_study_homework_target" ("homework_id", "student_id");

-- statement
CREATE INDEX "math_study_homework_target_student_id_idx" ON "math_study_homework_target" ("student_id");

-- statement
ALTER TABLE "math_arcade_round" ADD COLUMN "homework_id" UUID, ADD COLUMN "homework_date" DATE;

-- statement
ALTER TABLE "math_arcade_round" ADD CONSTRAINT "math_arcade_round_homework_pair_check" CHECK (("homework_id" IS NULL) = ("homework_date" IS NULL));

-- statement
CREATE INDEX "math_arcade_round_homework_id_homework_date_idx" ON "math_arcade_round" ("homework_id", "homework_date");

-- statement
ALTER TABLE "math_study_homework" ENABLE ROW LEVEL SECURITY;

-- statement
ALTER TABLE "math_study_homework_target" ENABLE ROW LEVEL SECURITY;

-- statement
REVOKE ALL ON "math_study_homework" FROM PUBLIC;

-- statement
REVOKE ALL ON "math_study_homework_target" FROM PUBLIC;

-- statement
DO $$ DECLARE role_name text; BEGIN
  FOREACH role_name IN ARRAY ARRAY['anon','authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = role_name) THEN
      EXECUTE format('REVOKE ALL ON "math_study_homework" FROM %I', role_name);
      EXECUTE format('REVOKE ALL ON "math_study_homework_target" FROM %I', role_name);
    END IF;
  END LOOP;
END $$;
