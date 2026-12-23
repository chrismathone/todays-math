-- 영어듣기 «과제 틀»과 과제의 «문제풀이 단계»(원장님 2026-12-22 «각종 단계를 출제할 과제마다 커스텀해서 미리 만들어놓고
-- 반에 출제할 수 있게»). 🔴 만들어 두기만 했다 — 적용은 리드가 한다. 순서는 DB 먼저 · 코드 나중.
--
-- 더하기만 한다: 새 표 둘 · 과제 표에 null 을 받는 칸 셋. 있는 칸 · 제약 · 색인은 건드리지 않는다.
--  - 단계 구성을 `settings` 에 넣지 않는 까닭: 과제 설정 계약은 `strictObject` 라, 이 칸을 모르는 판이 떠 있는 동안 `settings` 에
--    새 칸이 들면 그 판의 화면이 그 과제를 읽다 깨진다. 새 칸은 옛 판이 SELECT 에 적지 않아 모른 채 지나간다(기본 흐름으로 돈다).
--  - `picked_items` = 직접 고른 문항으로 낸 과제(원장님 2026-12-22 «회차로는 전 듣기문항을 표현하기 어려울듯»). 푸는 차례는 지금도
--    있는 `sequence` 칸에도 그대로 적는다 — 옛 판은 범위를 다시 셈하지 않고 `sequence` 를 읽으므로 같은 문항을 같은 날에 낸다.
--    이 칸은 문항마다의 저장소 · 세트 판을 얼리고, «범위로 고른 과제가 아니다»를 말한다.
--  - `mode` 와 `…_homework_exam` 은 다음 일(과제를 «실전처럼» 내기)이 쓸 자리다. 지금 코드는 읽지도 쓰지도 않는다 — 같은 표를
--    두 번 고치지 않으려고 미리 둔다. 지금의 실전 표(`…_exam`)에 칸을 더하지 않은 까닭: 그 표의 판은 한 회차가 통째이고
--    학생마다 열린 판이 하나뿐인데, 과제의 하루 몫은 회차 여럿에 걸칠 수 있다. 옛 판이 그런 판을 열면 회차에 없는 문항을 찾다 죽는다.
-- 시험: src/__tests__/helpers/listeningPracticeFixture.ts 가 이 파일을 PGlite 에 그대로 적용한다(까는 바탕 · 안 까는 바탕 둘 다).

ALTER TABLE english_listening_practice_homework
  -- 낼 때 얼린 단계 구성(계약 `practiceFlowStepsSchema`) — null 이면 단계 구성이 생기기 전의 과제(기본 흐름)
  ADD COLUMN IF NOT EXISTS steps jsonb NULL
    CONSTRAINT english_listening_practice_homework_steps_check
    CHECK (steps IS NULL OR jsonb_typeof(steps) = 'object'),
  -- 직접 고른 문항(계약 `englishPickedItemsSchema` — 차례가 푸는 차례 · 판까지 얼림) — null 이면 범위(`settings.start`)로 고른 과제
  ADD COLUMN IF NOT EXISTS picked_items jsonb NULL
    CONSTRAINT english_listening_practice_homework_picked_check
    CHECK (picked_items IS NULL OR CASE WHEN jsonb_typeof(picked_items) = 'array'
      THEN jsonb_array_length(picked_items) BETWEEN 1 AND 100 ELSE FALSE END),
  -- 방식 — null · 'steps' = 문항마다 단계대로 · 'exam' = 실전처럼(다음 일)
  ADD COLUMN IF NOT EXISTS mode varchar(10) NULL
    CONSTRAINT english_listening_practice_homework_mode_check
    CHECK (mode IS NULL OR mode IN ('steps', 'exam'));

-- 과제 틀 — 대상과 기간을 뺀 과제 전부. 소유 범위는 과제와 같다(만든 교사 owner_id · 그때 지점 branch_id —
-- `withinOwnerScope` / 목록은 `homeworkScope`). 코드에 든 기본 틀 셋은 여기 넣지 않는다.
CREATE TABLE IF NOT EXISTS english_listening_practice_template (
  id uuid PRIMARY KEY,
  owner_id uuid NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  branch_id uuid NULL REFERENCES branch(id) ON DELETE RESTRICT,
  -- 멱등 열쇠(화면이 저장 한 번에 하나) — 두 번 누름 · 응답을 잃은 재시도가 틀을 둘로 만들지 않게
  request_id uuid NOT NULL,
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  name varchar(40) NOT NULL CHECK (btrim(name) <> ''),
  -- 학년 · 범위 · 난이도 · 하루 문항 수 · 요일(없을 수 있다) · 합격선(계약 `practiceTemplateSettingsSchema`)
  settings jsonb NOT NULL CHECK (jsonb_typeof(settings) = 'object'),
  -- 단계 구성(계약 `practiceFlowStepsSchema`) — 과제를 내면 그때의 값을 과제에 베낀다(틀을 고쳐도 낸 과제는 그대로)
  steps jsonb NOT NULL CHECK (jsonb_typeof(steps) = 'object'),
  mode varchar(10) NULL CHECK (mode IS NULL OR mode IN ('steps', 'exam')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS english_listening_practice_template_request_key
  ON english_listening_practice_template(owner_id, request_id);
CREATE INDEX IF NOT EXISTS english_listening_practice_template_owner_idx
  ON english_listening_practice_template(owner_id, updated_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS english_listening_practice_template_branch_idx
  ON english_listening_practice_template(branch_id, updated_at) WHERE deleted_at IS NULL;

-- 과제를 «실전처럼» 낸 날의 한 판(다음 일 — 지금 코드는 쓰지 않는다). 그날 몫을 이어 듣고 끝에 채점한다.
-- 학생 · 과제 · 날마다 하나. 문항마다의 회차 · 판 번호는 상태에 담는다(하루 몫이 회차 여럿에 걸친다).
CREATE TABLE IF NOT EXISTS english_listening_practice_homework_exam (
  id uuid PRIMARY KEY,
  homework_id uuid NOT NULL,
  homework_date date NOT NULL,
  student_id uuid NOT NULL REFERENCES student(id) ON DELETE RESTRICT,
  owner_id uuid NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  branch_id uuid NULL REFERENCES branch(id) ON DELETE RESTRICT,
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  state jsonb NOT NULL CHECK (jsonb_typeof(state) = 'object'),
  grade jsonb NULL CHECK (grade IS NULL OR jsonb_typeof(grade) = 'object'),
  score integer NULL CHECK (score IS NULL OR score BETWEEN 0 AND 100),
  correct integer NULL CHECK (correct IS NULL OR correct >= 0),
  total integer NULL CHECK (total IS NULL OR total >= 1),
  started_at timestamptz NOT NULL,
  finished_at timestamptz NULL,
  FOREIGN KEY (homework_id, student_id)
    REFERENCES english_listening_practice_homework_target(homework_id, student_id) ON DELETE RESTRICT,
  CHECK ((finished_at IS NULL) = (score IS NULL)),
  CHECK ((finished_at IS NULL) = (grade IS NULL)),
  CHECK (correct IS NULL OR total IS NULL OR correct <= total)
);
CREATE UNIQUE INDEX IF NOT EXISTS english_listening_practice_homework_exam_day_key
  ON english_listening_practice_homework_exam(homework_id, homework_date, student_id);
CREATE INDEX IF NOT EXISTS english_listening_practice_homework_exam_student_idx
  ON english_listening_practice_homework_exam(student_id, started_at);

-- RLS — 이웃 연습 표(`20261211120100_listening_practice_tables`)와 같다: 켜고, 공개 역할(anon · authenticated)과 PUBLIC 의 권한을
-- 걷는다. 앱은 표 주인 역할로 붙어 RLS 를 지나지 않는다.
DO $$
DECLARE t text; r text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'english_listening_practice_template',
    'english_listening_practice_homework_exam'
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
