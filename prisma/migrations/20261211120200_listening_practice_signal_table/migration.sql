-- 듣기평가 연습(D-166) — 원장님 승인 2026-12-11 «연습도 넣어보자 … 넣자 전국거»로 공유 DB 에 적용.
-- 본문은 초안 `prisma/drafts/listening-practice-signal-table.sql` 그대로다(시험이 그 초안을 PGlite 에 깐다 — 둘을 같이 고친다).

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
--    보관 기간 · 지움 작업을 만들지 않는다. 보통 문항 판 하나 ≈ 9.3 KiB(꾸러미 표 + 색인) + 결과 한 줄(보고서 §3.3 실측).
--
-- 한 줄 = 학생 화면이 보낸 꾸러미 하나(계약 `src/contracts/listeningPracticeSignals.contract.ts`). 꾸러미는 받은 그대로
-- 둔다 — 원 기록이 정본이다. 판마다의 계산 결과는 아래 결과 표에 규칙 판 번호와 함께 캐시로 둔다(검토 F6 · 리드 2026-12-11):
-- 규칙(`src/lib/english/listening/practice/signals/` · `SIGNAL_RULES_VERSION`)을 고치면 지난 판도 꾸러미에서 새 규칙으로 다시 나온다.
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
  -- 받은 본문의 UTF-8 바이트 — 상한은 계약 PRACTICE_SIGNAL_PACKET_MAX_BYTES(60 KiB)와 같다. 판 하나의 합은
  -- PRACTICE_SIGNAL_MAX_TARGET_BYTES(1 MiB — 검토 F7)까지 받는다(받기가 센다)
  bytes integer NOT NULL CHECK (bytes BETWEEN 1 AND 61440),
  -- 학생 기기의 벽시계(보낸 때) · 서버가 받은 때 — 둘의 차이가 시계 어긋남 + 망 지연
  sent_at timestamptz NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((run_id IS NULL) <> (exam_id IS NULL)),
  CHECK (exam_id IS NULL OR item_id IS NULL)
);
CREATE UNIQUE INDEX IF NOT EXISTS english_listening_practice_signal_packet_key
  ON english_listening_practice_signal(student_id, packet_id);
-- 판 · 실전 id 로 꾸러미를 읽는다. `bytes` 를 품어 받기의 상한 세기 · 결과가 맞는지 보는 합(수 · 바이트)을 색인만 읽고 낸다.
CREATE INDEX IF NOT EXISTS english_listening_practice_signal_run_idx
  ON english_listening_practice_signal(run_id, received_at) INCLUDE (bytes) WHERE run_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS english_listening_practice_signal_exam_idx
  ON english_listening_practice_signal(exam_id, received_at) INCLUDE (bytes) WHERE exam_id IS NOT NULL;
-- 🔴 원 기록은 지우지 않고 쌓는다(원장님 2026-12-11). 그래서 읽는 길에 없는 색인은 두지 않는다 — 꾸러미는 늘 판 · 실전 id 로
--    읽고(위 둘), 학생 · 기간 · 세트는 판 · 실전 표에서 고른다(아래 둘 · 연습 표의 (학생, 세트, 시작 시각) 색인).
-- 교사의 기간 읽기(세트 없이 «이 학생의 지난 30일»)는 판 · 실전 표를 (학생, 시작 시각)으로 좁혀야 한다 — 연습 표의 색인은
-- 세트가 가운데 있어 시작 시각을 색인으로 못 좁힌다(학생의 판이 쌓일수록 다 훑는다). 신호 읽기를 위한 색인이라 이 파일에 둔다.
CREATE INDEX IF NOT EXISTS english_listening_practice_run_student_started_idx
  ON english_listening_practice_run(student_id, started_at);
CREATE INDEX IF NOT EXISTS english_listening_practice_exam_student_started_idx
  ON english_listening_practice_exam(student_id, started_at);

-- 판마다의 계산 결과(검토 F6 · 리드 2026-12-11 «판마다 계산 결과를 규칙 판 번호와 함께 저장하는 쪽을 지금 짓는다»).
-- 🔴 캐시다 — 원 기록(위 표)이 정본. 판 · 실전 하나 · 규칙 판 하나 · 규칙 지문 하나에 한 줄이다(열쇠 (target_id, rules_version, rules_digest) — 2차 검토 2S2 · 3차 3F1:
-- 규칙 판이 다른 두 코드(배포 · 미리보기 · 작업 가지)가 이 DB 를 같이 읽어도 남의 줄을 제 값으로 읽지 않는다). 코드는 제 규칙 판
-- (`rules_version` = 코드의 SIGNAL_RULES_VERSION · `rules_digest` = SIGNAL_RULES_DIGEST)의 줄만 읽고, 아래 셋이 하나라도 다르면 꾸러미에서 다시 계산해 그 줄을 갈아
-- 끼운다: 판 상태의 판 번호(`revision` — 답이 바뀌면 오른다) · 꾸러미 수 · 바이트 합(꾸러미는 넣기만 하므로 새 꾸러미가 오면
-- 둘이 바뀐다). 🔴 결과를 쓸 때 같은 판의 다른 (규칙 판, 지문) 줄을 같은 문장에서 지운다(4차 검토 4S2 — 지문은 주석 고침에도
-- 바뀌어 옛 줄이 쌓인다) — 판마다 한 줄. 이 표는 캐시라 지워도 된다. 🔴 원 기록(위 꾸러미 표 · 판 · 실전 표)은 지우지 않는다
-- (원장님 2026-12-11). 규칙이 다른 두 코드가 번갈아 읽는 동안은 서로의 줄을 지워 매번 다시 계산한다(값은 맞다).
-- 저장하지 않는 것: 세트 판을 못 읽고 낸 결과(세트가 돌아오면 제 값) · 아직 안 끝난 실전(시각이 걸음을 넘기면 판 번호 없이
-- 답이 바뀐다). 학생 요약 · 취약 낱말 · 유형은 저장하지 않고 이 결과들에서 낸다(규칙 판이 바뀌어도 요약은 늘 새로).
-- 반 읽기는 이 결과만 읽는다 — 반 20명 · 31일 · 하루 10판의 꾸러미(약 50 MB)를 매번 펴지 않는다.
CREATE TABLE IF NOT EXISTS english_listening_practice_signal_result (
  -- 판 또는 실전 id(둘 중 하나와 같다) — 규칙 판과 함께 한 줄의 열쇠
  target_id uuid NOT NULL,
  run_id uuid NULL REFERENCES english_listening_practice_run(id) ON DELETE RESTRICT,
  exam_id uuid NULL REFERENCES english_listening_practice_exam(id) ON DELETE RESTRICT,
  student_id uuid NOT NULL REFERENCES student(id) ON DELETE RESTRICT,
  set_id uuid NOT NULL,
  rules_version integer NOT NULL CHECK (rules_version >= 1),
  -- 규칙 지문(signals/rulesDigest.ts — 계산 파일의 바이트 지문 · 3차 검토 3F1). 번호는 이름표, 지문이 바뀌면 다시 계산한다
  rules_digest text NOT NULL CHECK (rules_digest ~ '^[0-9a-f]{64}$'),
  revision integer NOT NULL CHECK (revision >= 1),
  packets integer NOT NULL CHECK (packets >= 0),
  bytes integer NOT NULL CHECK (bytes >= 0),
  -- `RunSignals` 또는 `ExamSignals` 그대로(signals/runSignals.ts · examSignals.ts)
  result jsonb NOT NULL CHECK (jsonb_typeof(result) = 'object'),
  computed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (target_id, rules_version, rules_digest),
  CHECK ((run_id IS NULL) <> (exam_id IS NULL)),
  CHECK (target_id = COALESCE(run_id, exam_id))
);

-- RLS — 연습 표 초안과 같다: 켜고, 공개 역할(anon · authenticated)과 PUBLIC 의 권한을 걷는다. 앱은 표 주인 역할로 붙는다.
DO $$
DECLARE
  r text;
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['english_listening_practice_signal', 'english_listening_practice_signal_result'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE %I FROM PUBLIC', t);
    FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
      IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
        EXECUTE format('REVOKE ALL ON TABLE %I FROM %I', t, r);
      END IF;
    END LOOP;
  END LOOP;
END $$;
