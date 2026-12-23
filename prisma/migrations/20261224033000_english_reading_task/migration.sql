-- 오늘 영어 «지문 과제» — 지문 · 문법 문제 세트를 학생에게 내고 화면에서 풀어 채점한다.
-- 계획: docs/planning/english-classcard-parity-plan-20261223.md (단계 0)
--
-- 적용은 scripts/qa/apply-english-reading-migrations.ts(셋을 한 거래로) — 원장님 승인 2026-12-24. 🔴 DB 먼저 · 코드 나중.
--    표가 없는 서버에서는 스위치 `ENGLISH_READING_TASK` 를 켜도 503 이다(`ReadingUnavailableError`).
--
-- 새 표 셋을 만들 뿐이다. 지금 있는 표 · 칸 · 제약 · 행은 건드리지 않는다.
--  - 듣기 과제 표(`english_listening_practice_homework …`)에 얹지 않은 까닭: 그 표는 «요일 × 하루 문항 수»의 날마다 몫과
--    받아쓰기 칸에 묶여 있다. 지문 과제는 세트 한 벌을 한 판에 풀고 차수(재응시)로 이어진다 — 꼴이 다르다.
--  - 과제는 세트(`english_question_set`)를 가리키지 않는다. 세트는 고치면 덮어쓰고 지우면 사라지므로, 낼 때의 지문 · 문항 · 정답을
--    `snapshot` 에 얼려 둔다(계약 `englishReadingSnapshotSchema`). 어느 세트의 어느 판에서 떴는지는 그 안에 기록으로만 남는다.
-- 시험: src/__tests__/helpers/englishReadingFixture.ts 가 이 파일을 PGlite 에 그대로 적용한다.

-- statement
-- 과제 한 벌. 소유 범위는 듣기 과제와 같다(만든 교사 owner_id · 그때 지점 branch_id).
CREATE TABLE IF NOT EXISTS english_reading_task (
  id uuid PRIMARY KEY,
  owner_id uuid NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  branch_id uuid NULL REFERENCES branch(id) ON DELETE RESTRICT,
  -- 멱등 열쇠(화면이 만들기 창마다 하나)와 그 요청의 내용 지문(sha256 hex). 같은 열쇠 · 같은 내용이면 처음 것을 돌려주고,
  -- 같은 열쇠 · 다른 내용이면 409 — 응답을 잃은 뒤 다시 보내도 과제가 말없이 둘이 되지 않는다.
  request_id uuid NOT NULL,
  request_digest char(64) NOT NULL CHECK (request_digest ~ '^[0-9a-f]{64}$'),
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  title varchar(160) NOT NULL CHECK (btrim(title) <> ''),
  -- 얼린 문항 묶음(계약 `englishReadingSnapshotSchema`) — 정답 · 해설 · 근거가 들어 있다. 학생에게는 투영만 간다
  snapshot jsonb NOT NULL CHECK (jsonb_typeof(snapshot) = 'object'),
  -- 응시 규칙(계약 `englishReadingRulesSchema`) — 목표 점수 · 응시 횟수 · 오답만 다시 · 정답 공개 시점
  rules jsonb NOT NULL CHECK (jsonb_typeof(rules) = 'object'),
  start_date date NOT NULL,
  -- 마감 — 없을 수 있다
  end_date date NULL,
  -- 교사가 정답 · 해설을 연 때(공개 시점이 «교사가 열 때»인 과제)
  released_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  cancelled_at timestamptz NULL,
  CHECK (end_date IS NULL OR (start_date <= end_date AND end_date - start_date <= 366))
);
-- statement
CREATE UNIQUE INDEX IF NOT EXISTS english_reading_task_request_key
  ON english_reading_task(owner_id, request_id);
-- statement
CREATE INDEX IF NOT EXISTS english_reading_task_owner_idx
  ON english_reading_task(owner_id, created_at);
-- statement
CREATE INDEX IF NOT EXISTS english_reading_task_branch_idx
  ON english_reading_task(branch_id, created_at);

-- statement
-- 받는 학생. 반으로 걸었으면 그때의 반을 적는다(학생을 따로 골랐으면 NULL).
CREATE TABLE IF NOT EXISTS english_reading_target (
  task_id uuid NOT NULL REFERENCES english_reading_task(id) ON DELETE RESTRICT,
  student_id uuid NOT NULL REFERENCES student(id) ON DELETE RESTRICT,
  class_id uuid NULL REFERENCES class(id) ON DELETE RESTRICT,
  -- 교사가 이 학생에게 더 연 응시 횟수 — 규칙의 횟수에 더한다
  extra_attempts integer NOT NULL DEFAULT 0 CHECK (extra_attempts BETWEEN 0 AND 20),
  revoked_at timestamptz NULL,
  PRIMARY KEY (task_id, student_id)
);
-- statement
CREATE INDEX IF NOT EXISTS english_reading_target_student_idx
  ON english_reading_target(student_id) WHERE revoked_at IS NULL;

-- statement
-- 한 차수(응시 한 번). 학생 · 과제마다 1차부터 차례로 쌓이고, 푸는 중인 차수는 하나뿐이다.
CREATE TABLE IF NOT EXISTS english_reading_attempt (
  id uuid PRIMARY KEY,
  task_id uuid NOT NULL,
  student_id uuid NOT NULL,
  ordinal integer NOT NULL CHECK (ordinal BETWEEN 1 AND 30),
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  -- 낼 문항 · 답 · 지금 걸음 · 해설을 봤나(계약 `englishReadingAttemptStateSchema`)
  state jsonb NOT NULL CHECK (jsonb_typeof(state) = 'object'),
  -- 문항마다의 판정과 합계(계약 `englishReadingGradeSchema`) — 제출 전에는 NULL. 판정 대기를 교사 · AI 가 가리면 다시 적는다
  grade jsonb NULL CHECK (grade IS NULL OR jsonb_typeof(grade) = 'object'),
  score integer NULL CHECK (score IS NULL OR score BETWEEN 0 AND 100),
  correct integer NULL CHECK (correct IS NULL OR correct >= 0),
  pending integer NULL CHECK (pending IS NULL OR pending >= 0),
  total integer NULL CHECK (total IS NULL OR total >= 1),
  started_at timestamptz NOT NULL,
  submitted_at timestamptz NULL,
  FOREIGN KEY (task_id, student_id)
    REFERENCES english_reading_target(task_id, student_id) ON DELETE RESTRICT,
  CHECK ((submitted_at IS NULL) = (grade IS NULL)),
  CHECK ((submitted_at IS NULL) = (score IS NULL)),
  CHECK ((submitted_at IS NULL) = (correct IS NULL)),
  CHECK ((submitted_at IS NULL) = (pending IS NULL)),
  CHECK ((submitted_at IS NULL) = (total IS NULL)),
  CHECK (correct IS NULL OR correct + pending <= total)
);
-- statement
CREATE UNIQUE INDEX IF NOT EXISTS english_reading_attempt_ordinal_key
  ON english_reading_attempt(task_id, student_id, ordinal);
-- statement
-- 푸는 중인 차수는 학생 · 과제마다 하나 — 두 탭이 동시에 «시작»을 눌러도 둘이 되지 않는다
CREATE UNIQUE INDEX IF NOT EXISTS english_reading_attempt_open_key
  ON english_reading_attempt(task_id, student_id) WHERE submitted_at IS NULL;
-- statement
CREATE INDEX IF NOT EXISTS english_reading_attempt_student_idx
  ON english_reading_attempt(student_id, started_at);

-- statement
-- RLS — 듣기 과제 표와 같다: 켜고, 공개 역할(anon · authenticated)과 PUBLIC 의 권한을 걷는다. 앱은 표 주인 역할로 붙는다.
DO $$
DECLARE t text; r text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'english_reading_task',
    'english_reading_target',
    'english_reading_attempt'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE %I FROM PUBLIC', t);
    FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
      IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
        EXECUTE format('REVOKE ALL ON TABLE %I FROM %I', t, r);
      END IF;
    END LOOP;
  END LOOP;
END $$;
