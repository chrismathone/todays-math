-- 오늘 영어 «지문 과제» — «주간 오답»에서 학생이 다시 푼 답.
-- 계획: docs/planning/english-classcard-parity-plan-20261223.md (단계 6)
-- 설계: docs/planning/tracks/reports/english-reading-weekly-wrong-20261223.md (§2 «나»)
--
-- 적용은 scripts/qa/apply-english-reading-migrations.ts — 원장님 승인 2026-12-24. 🔴 DB 먼저 · 코드 나중. 지문 과제 표 셋
--    (`20261224033000_english_reading_task`) 뒤에 온다. 이 표만 없으면 «주간 오답»만 503 이고 과제는 그대로 돈다.
--
-- 새 표 하나를 만들 뿐이다. 지금 있는 표 · 칸 · 제약 · 행은 건드리지 않는다(지문 과제의 채점 JSON 도 그대로다).
--  - 고치지 않고 더하기만 한다. 같은 문항을 여러 번 다시 풀면 푼 만큼 줄이 쌓인다.
--  - 과제의 결과가 아니다. 점수 · 판정 대기 · 에이와로 나가는 결과는 차수 표만 읽고 이 표를 보지 않는다.
--  - 판정 · 판정한 쪽의 값 목록은 여기 적지 않는다 — 계약(`englishReading.contract.ts`) 한 곳에 있다. 표는 꼴만 지킨다.
-- 시험: src/__tests__/unit/englishReadingWeeklyService.test.ts 가 이 파일을 PGlite 에 그대로 적용한다.

-- statement
-- 한 줄 = 다시 푼 문항 하나. 정답 · 해설은 과제의 얼린 묶음에 있고 여기 없다.
CREATE TABLE IF NOT EXISTS english_reading_review_answer (
  student_id uuid NOT NULL,
  -- 멱등 열쇠(화면이 채점 단추 한 번마다 하나) — 같은 열쇠로 다시 온 요청은 이 줄들을 읽어 처음 채점을 돌려준다
  request_id uuid NOT NULL,
  task_id uuid NOT NULL,
  -- 얼린 묶음의 문항 id(`s1q3`)
  question_id text NOT NULL CHECK (btrim(question_id) <> ''),
  -- 어느 주 묶음에서 풀었나 — 그 주의 월요일(학원 날짜)
  week_from date NOT NULL CHECK (extract(isodow FROM week_from) = 1),
  -- 낸 답(앞뒤 빈칸을 걷은 것) — 비워 두고 낸 답은 빈 글자다
  answer text NOT NULL CHECK (char_length(answer) <= 3000),
  -- 판정과 판정한 쪽 — 값은 차수의 채점과 같다
  verdict text NOT NULL CHECK (btrim(verdict) <> ''),
  by text NOT NULL CHECK (btrim(by) <> ''),
  answered_at timestamptz NOT NULL,
  PRIMARY KEY (student_id, request_id, task_id, question_id),
  FOREIGN KEY (task_id, student_id)
    REFERENCES english_reading_target(task_id, student_id) ON DELETE RESTRICT,
  -- 빈 답은 어느 유형이든 오답이다(`judgeReadingAnswer`)
  CHECK (answer <> '' OR verdict = 'wrong')
);
-- statement
-- 한 학생의 최근 네 주를 읽는다
CREATE INDEX IF NOT EXISTS english_reading_review_answer_student_idx
  ON english_reading_review_answer(student_id, answered_at);

-- statement
-- RLS — 지문 과제 표와 같다: 켜고, 공개 역할(anon · authenticated)과 PUBLIC 의 권한을 걷는다. 앱은 표 주인 역할로 붙는다.
DO $$
DECLARE t text; r text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'english_reading_review_answer'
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
