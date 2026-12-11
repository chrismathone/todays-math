-- 듣기평가 연습(D-166) — 원장님 승인 2026-12-11 «연습도 넣어보자 … 넣자 전국거»로 공유 DB 에 적용.
-- 본문은 초안 `prisma/drafts/listening-practice-tables.sql` 그대로다(시험이 그 초안을 PGlite 에 깐다 — 둘을 같이 고친다).

-- 듣기평가 연습(D-166) — 숙제 · 문항 한 판 · 실전 한 판 · 리포트 한마디의 표. 🔴 미적용 초안(2026-12-10, listen-feature 갈래).
--
-- 적용하지 않았다. `schema.prisma` 에 모델을 넣지 않았다(코드는 원시 SQL 로만 읽고 쓴다 — 표가 없으면 503).
-- 순서는 DB 먼저 · 코드 나중: 이 SQL 을 공유 DB 에 적용한 뒤에 연습 API 를 연다. 적용은 리드가 원장님께 여쭌 뒤.
-- 시험: src/__tests__/helpers/listeningPracticeFixture.ts 가 PGlite 에 이 파일을 그대로 적용한다
--       (listeningPracticeService · listeningPracticeGuards · listeningPracticeRuntimeAccess 시험이 그 위에서 돈다).
-- 🔴 적용할 때는 이 저장소의 관례대로 `schema.prisma` 의 `@@map` 모델과 `prisma/migrations/` 폴더를 같이 만든다
--    (모델 없이 공유 DB 에만 넣으면 `prisma migrate dev` 가 표류를 본다). 지금은 만들지 않았다 — 배포가 마이그레이션을
--    돌리면 공유 DB 에 붙기 때문이다. 원장님 승인 뒤 리드가 DB 먼저.
--
-- 소유 범위: 숙제는 만든 교사(owner_id) · 그때 지점(branch_id) — 읽기 · 쓰기는 `withinOwnerScope` / 목록은
-- `ownedRowsWhere` 와 같은 조건(코드 `store.ts` 의 homeworkScope). 학생 행(run · exam)은 학생 id 가 열쇠이고,
-- 교사가 볼 수 있는지는 학생 접근(`accessibleStudentsWhere`)으로 가른다. owner_id · branch_id 는 시작 때 학생 반의 것.
-- 세트 · 문항 id(set_id · item_id)는 listen-core 의 계약(`listeningPractice.contract.ts`) id 다 — 그 표가 아직 없어 FK 를 걸지 않았다.

CREATE TABLE IF NOT EXISTS english_listening_practice_homework (
  id uuid PRIMARY KEY,
  owner_id uuid NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  branch_id uuid NULL REFERENCES branch(id) ON DELETE RESTRICT,
  -- 멱등 열쇠(화면이 만들기 창마다 하나) — 같은 교사 · 같은 열쇠 · 같은 내용의 두 번째 요청은 처음 것을 돌려받는다
  request_id uuid NOT NULL,
  -- 그 요청의 내용 지문(sha256 hex — 반 · 학생(차례 · 겹침 없이) · 설정(기본값을 채운 뒤)). 같은 열쇠에 다른 내용이면
  -- 처음 것을 돌려주지 않고 409 IDEMPOTENCY_CONFLICT(교사 화면 2차 검토 2S1 — 응답을 잃은 뒤 설정을 바꿔 다시 보내도
  -- 숙제가 말없이 둘이 되지 않게)
  request_digest char(64) NOT NULL CHECK (request_digest ~ '^[0-9a-f]{64}$'),
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  -- 숙제 설정(계약 `listeningPracticeHomeworkSettingsSchema`)
  settings jsonb NOT NULL CHECK (jsonb_typeof(settings) = 'object'),
  -- 만든 때 얼린 문항 차례 [{setId,itemId}] — 세트가 늘어도 지난 날의 계획이 바뀌지 않는다
  sequence jsonb NOT NULL CHECK (jsonb_typeof(sequence) = 'array' AND jsonb_array_length(sequence) BETWEEN 1 AND 2000),
  start_date date NOT NULL,
  end_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  cancelled_at timestamptz NULL,
  CHECK (start_date <= end_date AND end_date - start_date <= 366)
);
CREATE UNIQUE INDEX IF NOT EXISTS english_listening_practice_homework_request_key
  ON english_listening_practice_homework(owner_id, request_id);
CREATE INDEX IF NOT EXISTS english_listening_practice_homework_owner_idx
  ON english_listening_practice_homework(owner_id, created_at);
CREATE INDEX IF NOT EXISTS english_listening_practice_homework_branch_idx
  ON english_listening_practice_homework(branch_id, created_at);

-- 숙제를 받는 학생. 반으로 걸었으면 그 반(class_id), 학생으로 걸었으면 NULL.
CREATE TABLE IF NOT EXISTS english_listening_practice_homework_target (
  homework_id uuid NOT NULL REFERENCES english_listening_practice_homework(id) ON DELETE RESTRICT,
  student_id uuid NOT NULL REFERENCES student(id) ON DELETE RESTRICT,
  class_id uuid NULL REFERENCES class(id) ON DELETE RESTRICT,
  revoked_at timestamptz NULL,
  PRIMARY KEY (homework_id, student_id)
);
CREATE INDEX IF NOT EXISTS english_listening_practice_target_student_idx
  ON english_listening_practice_homework_target(student_id) WHERE revoked_at IS NULL;

-- 문항 한 판 — 혼자 연습(homework_id NULL) 또는 숙제의 그날 한 문항. 기록 칸은 상태(state)에서 매번 다시 적는다.
-- 숙제 판의 homework_date 는 «그날»(기한)이다 — 늦은 숙제(기한 뒤 7일까지)도 그날로 적고, 늦음은 finished_at 의
-- 학원 날짜가 그날보다 뒤인지로 가른다(따로 칸을 두지 않는다).
CREATE TABLE IF NOT EXISTS english_listening_practice_run (
  id uuid PRIMARY KEY,
  student_id uuid NOT NULL REFERENCES student(id) ON DELETE RESTRICT,
  owner_id uuid NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  branch_id uuid NULL REFERENCES branch(id) ON DELETE RESTRICT,
  homework_id uuid NULL,
  homework_date date NULL,
  set_id uuid NOT NULL,
  item_id uuid NOT NULL,
  -- 판을 연 때 세트의 지금 판 — 문항 화면 · 받아쓰기 채점 · 리포트의 문장 글이 이 판을 읽는다(세트를 고쳐 판이 올라가도
  -- 연 판의 정답 · 문장으로). 판을 모르는 세트 목록은 1(listen-store 보고 store.md §8 ②)
  set_version integer NOT NULL DEFAULT 1 CHECK (set_version >= 1),
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  -- 흐름 상태(`flow.ts` ItemFlowState) · 마지막 받아쓰기 채점(`dictation.ts` DictationResult)
  state jsonb NOT NULL CHECK (jsonb_typeof(state) = 'object'),
  dictation_result jsonb NULL CHECK (dictation_result IS NULL OR jsonb_typeof(dictation_result) = 'object'),
  phase varchar(20) NOT NULL CHECK (phase IN ('listen', 'question', 'practice', 'dictation', 'done')),
  first_try_correct boolean NULL,
  wrong_count integer NOT NULL DEFAULT 0 CHECK (wrong_count >= 0),
  sentence_plays integer NOT NULL DEFAULT 0 CHECK (sentence_plays >= 0),
  translation_used boolean NOT NULL DEFAULT false,
  dictation_form varchar(10) NULL CHECK (dictation_form IS NULL OR dictation_form IN ('basic', 'advanced')),
  dictation_score integer NULL CHECK (dictation_score IS NULL OR dictation_score BETWEEN 0 AND 100),
  dictation_passed boolean NULL,
  -- 처음 받아쓰기(«미달이면 다시»로 다시 하기 전) — 검사표의 «첫 번에 합격» · 받아쓰기 평균(2026-12-11 Wire 결정)
  dictation_first_score integer NULL CHECK (dictation_first_score IS NULL OR dictation_first_score BETWEEN 0 AND 100),
  dictation_first_passed boolean NULL,
  dictation_attempts integer NOT NULL DEFAULT 0 CHECK (dictation_attempts >= 0),
  -- 판을 열고 끝낸 사이(밀리초) — 혼자 연습 판은 기한이 없어 25일(정수 칸의 끝 2^31 ms)을 넘을 수 있다(검토 B4)
  elapsed_ms bigint NULL CHECK (elapsed_ms IS NULL OR elapsed_ms >= 0),
  started_at timestamptz NOT NULL,
  finished_at timestamptz NULL,
  FOREIGN KEY (homework_id, student_id)
    REFERENCES english_listening_practice_homework_target(homework_id, student_id) ON DELETE RESTRICT,
  CHECK ((homework_id IS NULL) = (homework_date IS NULL)),
  CHECK ((phase = 'done') = (finished_at IS NOT NULL)),
  CHECK ((dictation_score IS NULL) = (dictation_passed IS NULL)),
  CHECK ((dictation_first_score IS NULL) = (dictation_first_passed IS NULL)),
  CHECK ((dictation_first_score IS NULL) = (dictation_attempts = 0))
);
-- 같은 학생 · 같은 숙제 날 · 같은 문항의 판은 하나(끝난 판이 있으면 그것을 돌려준다)
CREATE UNIQUE INDEX IF NOT EXISTS english_listening_practice_run_homework_key
  ON english_listening_practice_run(homework_id, homework_date, student_id, item_id)
  WHERE homework_id IS NOT NULL;
-- 혼자 연습은 같은 문항에 열린 판이 하나
CREATE UNIQUE INDEX IF NOT EXISTS english_listening_practice_run_open_self_key
  ON english_listening_practice_run(student_id, item_id)
  WHERE homework_id IS NULL AND finished_at IS NULL;
CREATE INDEX IF NOT EXISTS english_listening_practice_run_student_set_idx
  ON english_listening_practice_run(student_id, set_id, started_at);

-- 실전 한 판(회차 한 벌을 한 번에). 시작하면 취소가 없다 — 열린 판은 학생마다 하나.
CREATE TABLE IF NOT EXISTS english_listening_practice_exam (
  id uuid PRIMARY KEY,
  student_id uuid NOT NULL REFERENCES student(id) ON DELETE RESTRICT,
  owner_id uuid NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  branch_id uuid NULL REFERENCES branch(id) ON DELETE RESTRICT,
  set_id uuid NOT NULL,
  -- 실전을 시작한 때 세트의 지금 판 — 실전 화면 · 결과가 이 판의 문항을 읽는다(채점은 상태에 담은 정답으로)
  set_version integer NOT NULL DEFAULT 1 CHECK (set_version >= 1),
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  -- 진행 상태(`exam.ts` ExamState) · 끝난 뒤의 채점(`ExamGrade`)
  state jsonb NOT NULL CHECK (jsonb_typeof(state) = 'object'),
  grade jsonb NULL CHECK (grade IS NULL OR jsonb_typeof(grade) = 'object'),
  score integer NULL CHECK (score IS NULL OR score BETWEEN 0 AND 100),
  correct integer NULL CHECK (correct IS NULL OR correct >= 0),
  total integer NULL CHECK (total IS NULL OR total >= 1),
  started_at timestamptz NOT NULL,
  finished_at timestamptz NULL,
  CHECK ((finished_at IS NULL) = (score IS NULL)),
  CHECK ((finished_at IS NULL) = (grade IS NULL)),
  CHECK (correct IS NULL OR total IS NULL OR correct <= total)
);
CREATE UNIQUE INDEX IF NOT EXISTS english_listening_practice_exam_open_key
  ON english_listening_practice_exam(student_id) WHERE finished_at IS NULL;
CREATE INDEX IF NOT EXISTS english_listening_practice_exam_student_set_idx
  ON english_listening_practice_exam(student_id, set_id, started_at);

-- 학생 리포트(A4)의 선생님 한마디(교사 화면 갈래 teacher-ui.md §6.2 · 2026-12-11) — 학생 · 기간마다 한 글.
-- 기간은 A4 를 연 기간 그대로(기본은 지난달). 학생을 볼 수 있는 교사가 같은 글을 보고, 숙제를 걸 수 있는 교사(test:write)가
-- 쓴다(코드 — run · exam 처럼 학생 접근으로 가른다). 고칠 때는 판 번호를 맞춰야 한다(어긋나면 409). 빈 글은 지운 것.
-- 글은 500자 · 줄바꿈 3(넷째 줄)까지 — 안전 상한이다(네 줄 폭은 화면이 막는다 · 코드는 UTF-16 길이로 본다 — 이 CHECK 보다 엄하다). updated_by · branch_id 는 마지막으로 고친 교사 · 그때 지점.
CREATE TABLE IF NOT EXISTS english_listening_practice_report_note (
  id uuid PRIMARY KEY,
  student_id uuid NOT NULL REFERENCES student(id) ON DELETE RESTRICT,
  period_from date NOT NULL,
  period_to date NOT NULL,
  note text NOT NULL CHECK (
    char_length(note) <= 500
    AND array_length(regexp_split_to_array(note, E'\r\n|\r|\n'), 1) <= 4
  ),
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  updated_by uuid NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  branch_id uuid NULL REFERENCES branch(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  CHECK (period_from <= period_to AND period_to - period_from <= 366),
  CONSTRAINT english_listening_practice_report_note_period_key UNIQUE (student_id, period_from, period_to)
);

-- RLS — 기존 듣기 표 · 세트 저장소 초안(`listening-practice-set-tables.sql`)과 같다: 켜고, 공개 역할(anon · authenticated)과
-- PUBLIC 의 권한을 걷는다. 앱은 표 주인 역할로 붙어 RLS 를 지나지 않는다 — 학생 기록 · 숙제가 공개 키로 새지 않게 하는 줄이다.
DO $$
DECLARE t text; r text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'english_listening_practice_homework',
    'english_listening_practice_homework_target',
    'english_listening_practice_run',
    'english_listening_practice_exam',
    'english_listening_practice_report_note'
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
