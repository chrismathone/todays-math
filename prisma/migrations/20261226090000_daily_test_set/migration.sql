-- 진도별 고정 일일테스트(원장님 2026-12-26 «미리 정해놓은 확인테스트와 일일테스트가 난이도 1~5정도로 5문항씩 모든 진도마다
-- 세트 · 숫자변경한 문제 세트가 3세트씩 추가 · 모든 학생이 같은 시험지» · «승인할게 진행해»).
-- 일일테스트와 확인테스트는 문제로 가르지 않는다 — 같은 시험지다(언제 치느냐의 차이).
--
-- 차시(unit) 하나에 회차 넷(1 = 기본 · 2~4 = 같은 유형에서 숫자만 바꾼 것). 한 회차는 다섯 자리, 자리 번호가 곧 난이도 단계(1~5)다.
-- 같은 자리의 네 회차는 같은 유형(problem.family_key)이다 — 만드는 쪽(`scripts/daily-sets/build.ts`)이 지킨다.
--
-- 🔴 DB 먼저 · 코드 나중. 이 표를 모르는 배포판은 아무것도 읽지 않는다.
-- 문항은 지우지 않는다(ON DELETE RESTRICT) — 시험지가 이미 그 문항으로 나갔을 수 있다.

-- statement
CREATE TABLE IF NOT EXISTS daily_test_set (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id uuid NOT NULL REFERENCES unit(id) ON DELETE RESTRICT,
  round smallint NOT NULL CHECK (round BETWEEN 1 AND 4),
  -- 만든 도구의 판 — 고르는 규칙을 바꿔 다시 만들면 올라간다
  builder varchar(40) NOT NULL CHECK (btrim(builder) <> ''),
  built_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT daily_test_set_unit_round_key UNIQUE (unit_id, round)
);

-- statement
CREATE TABLE IF NOT EXISTS daily_test_set_item (
  set_id uuid NOT NULL REFERENCES daily_test_set(id) ON DELETE CASCADE,
  -- 1~5 — 난이도 단계(1 쉬움 · 5 어려움)
  position smallint NOT NULL CHECK (position BETWEEN 1 AND 5),
  problem_id uuid NOT NULL REFERENCES problem(id) ON DELETE RESTRICT,
  PRIMARY KEY (set_id, position),
  CONSTRAINT daily_test_set_item_problem_key UNIQUE (set_id, problem_id)
);

-- statement
CREATE INDEX IF NOT EXISTS daily_test_set_item_problem_idx ON daily_test_set_item(problem_id);
