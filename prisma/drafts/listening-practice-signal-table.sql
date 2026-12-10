-- 듣기평가 연습(D-166) — 학생 신호 꾸러미 표. 🔴 미적용 초안(2026-12-11, listen-signals 갈래).
--
-- 적용하지 않았다. `schema.prisma` 에 모델을 넣지 않았다(코드는 원시 SQL 로만 읽고 쓴다 — 표가 없으면 503).
-- 🔴 순서: 연습 표 초안(`listening-practice-tables.sql`)을 먼저 적용한 뒤 이 파일(판 · 실전 표를 가리킨다). DB 먼저 · 코드 나중.
--    적용은 리드가 원장님께 여쭌 뒤. 적용할 때는 이 저장소의 관례대로 `schema.prisma` 의 `@@map` 모델과
--    `prisma/migrations/` 폴더를 같이 만든다(연습 표 초안의 머리말과 같다).
-- 시험: src/__tests__/unit/listeningPracticeSignalsService.test.ts 가 PGlite 에 연습 표 초안과 이 파일을 차례로 적용한다.
--       listeningPracticeSignalsStorage.test.ts 가 교사 읽기의 실제 질의로 색인을 타는지(EXPLAIN) · 디스크 크기를 잰다.
--
-- 🔴 지우지 않는다 — 원장님 2026-12-11 «누적해서 계속 쌓아가야함. db를 활용해서. 그래야 학원 데이터가 쌓이지».
--    보관 기간 · 지움 작업을 만들지 않는다. 보통 문항 판 하나 ≈ 9.3 KiB(표 + 색인 — 보고서 §3.3 실측).
--
-- 한 줄 = 학생 화면이 보낸 꾸러미 하나(계약 `src/contracts/listeningPracticeSignals.contract.ts`). 꾸러미는 받은 그대로
-- 둔다 — 지표(첫 반응 · 머뭇거림 · 취약 낱말 …)는 따로 저장하지 않고 읽을 때마다 이 꾸러미에서 다시 계산한다
-- (`src/lib/english/listening/practice/signals/` — 규칙을 고치면 지난 판도 새 규칙으로 다시 나온다).
--
-- 소유 범위: 판 표와 같은 결 — 학생 id 가 열쇠이고 owner_id · branch_id 는 그 판(또는 실전)의 것을 그대로 옮긴다.
-- 교사가 볼 수 있는지는 판 표와 같이 학생 접근(`accessibleStudentsWhere`)으로 가른다.
-- 문항 판(run_id) 또는 실전(exam_id) 둘 중 하나에 붙는다.
CREATE TABLE IF NOT EXISTS english_listening_practice_signal (
  id uuid PRIMARY KEY,
  student_id uuid NOT NULL REFERENCES student(id) ON DELETE RESTRICT,
  owner_id uuid NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  branch_id uuid NULL REFERENCES branch(id) ON DELETE RESTRICT,
  run_id uuid NULL REFERENCES english_listening_practice_run(id) ON DELETE RESTRICT,
  exam_id uuid NULL REFERENCES english_listening_practice_exam(id) ON DELETE RESTRICT,
  set_id uuid NOT NULL,
  -- 문항 판의 문항(실전은 NULL — 한 걸음에 물음이 둘일 수 있다)
  item_id uuid NULL,
  -- 판 · 실전을 연 때 세트의 판 번호(판 표의 set_version) — 받아쓰기 칸 · 정답을 그 판에서 다시 읽는다
  set_version integer NOT NULL CHECK (set_version >= 1),
  -- 받을 때 판 · 실전의 판 번호(revision) — 판 상태가 몇 번 바뀐 뒤에 온 꾸러미인가
  run_revision integer NOT NULL CHECK (run_revision >= 1),
  -- 꾸러미의 멱등 열쇠 — 같은 학생이 같은 열쇠로 다시 보내면(재시도 · 떠날 때 beacon) 넣지 않는다
  packet_id uuid NOT NULL,
  session_id uuid NOT NULL,
  seq integer NOT NULL CHECK (seq >= 0),
  step varchar(10) NOT NULL CHECK (step IN ('page', 'listen', 'question', 'practice', 'dictation', 'exam')),
  round integer NOT NULL CHECK (round BETWEEN 0 AND 999),
  packet jsonb NOT NULL CHECK (jsonb_typeof(packet) = 'object'),
  -- 받은 본문의 UTF-8 바이트 — 상한은 계약 PRACTICE_SIGNAL_PACKET_MAX_BYTES(60 KiB)와 같다
  bytes integer NOT NULL CHECK (bytes BETWEEN 1 AND 61440),
  -- 학생 기기의 벽시계(보낸 때) · 서버가 받은 때 — 둘의 차이가 시계 어긋남 + 망 지연
  sent_at timestamptz NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((run_id IS NULL) <> (exam_id IS NULL)),
  CHECK (exam_id IS NULL OR item_id IS NULL)
);
CREATE UNIQUE INDEX IF NOT EXISTS english_listening_practice_signal_packet_key
  ON english_listening_practice_signal(student_id, packet_id);
CREATE INDEX IF NOT EXISTS english_listening_practice_signal_run_idx
  ON english_listening_practice_signal(run_id, received_at) WHERE run_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS english_listening_practice_signal_exam_idx
  ON english_listening_practice_signal(exam_id, received_at) WHERE exam_id IS NOT NULL;
-- 🔴 원 기록은 지우지 않고 쌓는다(원장님 2026-12-11). 그래서 읽는 길에 없는 색인은 두지 않는다 — 꾸러미는 늘 판 · 실전 id 로
--    읽고(위 둘), 학생 · 기간 · 세트는 판 · 실전 표에서 고른다(아래 둘 · 연습 표의 (학생, 세트, 시작 시각) 색인).
-- 교사의 기간 읽기(세트 없이 «이 학생의 지난 30일»)는 판 · 실전 표를 (학생, 시작 시각)으로 좁혀야 한다 — 연습 표의 색인은
-- 세트가 가운데 있어 시작 시각을 색인으로 못 좁힌다(학생의 판이 쌓일수록 다 훑는다). 신호 읽기를 위한 색인이라 이 파일에 둔다.
CREATE INDEX IF NOT EXISTS english_listening_practice_run_student_started_idx
  ON english_listening_practice_run(student_id, started_at);
CREATE INDEX IF NOT EXISTS english_listening_practice_exam_student_started_idx
  ON english_listening_practice_exam(student_id, started_at);

-- RLS — 연습 표 초안과 같다: 켜고, 공개 역할(anon · authenticated)과 PUBLIC 의 권한을 걷는다. 앱은 표 주인 역할로 붙는다.
DO $$
DECLARE r text;
BEGIN
  ALTER TABLE english_listening_practice_signal ENABLE ROW LEVEL SECURITY;
  REVOKE ALL ON TABLE english_listening_practice_signal FROM PUBLIC;
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE ALL ON TABLE english_listening_practice_signal FROM %I', r);
    END IF;
  END LOOP;
END $$;
