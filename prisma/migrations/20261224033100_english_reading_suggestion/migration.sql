-- 오늘 영어 «지문 과제» — 주관식 답에 AI 가 붙이는 판정 «제안»과 그 호출의 값.
-- 계획: docs/planning/english-classcard-parity-plan-20261223.md (단계 4)
-- 설계: docs/planning/tracks/reports/english-reading-suggestion-storage-20261223.md
--
-- 적용은 scripts/qa/apply-english-reading-migrations.ts — 원장님 승인 2026-12-24. 🔴 DB 먼저 · 코드 나중. 지문 과제 표 셋
--    (`20261224033000_english_reading_task`) 뒤에 온다. 부르는 것은 화면의 «AI 판정 제안» 스위치가 켜져 있을 때뿐이다.
--
-- 새 표 둘을 만들 뿐이다. 지금 있는 표 · 칸 · 제약 · 행은 건드리지 않는다(지문 과제의 채점 JSON 도 그대로다).
--  - 제안은 채점이 아니다. 점수는 차수의 `grade` 가 정하고, 거기에는 교사가 확정한 판정만 들어간다.
--  - 판정 · 까닭의 범주 · 문항 유형의 값 목록은 여기 적지 않는다 — 계약(`englishReadingSuggestion.contract.ts`) 한 곳에 있고, 저장
--    모듈이 넣을 때와 꺼낼 때 그것으로 읽는다. 표는 꼴(빈 값 · 짝이 맞는 칸)만 지킨다.
-- 시험: src/__tests__/unit/englishReadingSuggestionStore.test.ts 가 이 파일을 PGlite 에 그대로 적용한다.

-- statement
-- 모델을 부른 기록 한 줄 = 값의 예약 · 정산과, 같은 물음에 다시 쓰는 결과.
-- 🔴 학생 · 과제 · 차수 · 지점 · 교사 칸이 없다. 누구의 답인지는 아래 «제안» 표만 안다.
CREATE TABLE IF NOT EXISTS english_reading_suggestion_call (
  id uuid PRIMARY KEY,
  -- 예약한 달(UTC, YYYY-MM). 월말에 부른 것은 끝난 때가 아니라 예약한 달에 든다
  month text NOT NULL CHECK (month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  -- 물음의 지문 — 모델 · 요청문 판 · 보낸 글 전부의 sha256. 글자 하나라도 다르면 다른 물음이다
  ask_key char(64) NOT NULL CHECK (ask_key ~ '^[0-9a-f]{64}$'),
  model text NOT NULL CHECK (btrim(model) <> ''),
  prompt_version text NOT NULL CHECK (btrim(prompt_version) <> ''),
  -- 부르기 전에 잡아 둔 최대 값과, 끝난 뒤의 값(나노달러). 끝나지 않은 줄은 예약액으로, 끝난 줄은 실제 값으로 그달에 센다
  reserved_nano_usd bigint NOT NULL CHECK (reserved_nano_usd > 0),
  cost_nano_usd bigint NULL CHECK (cost_nano_usd >= 0),
  started_at timestamptz NOT NULL,
  -- 이때까지 끝났다는 말이 없으면 죽은 예약이다
  expires_at timestamptz NOT NULL,
  settled_at timestamptz NULL,
  -- 죽은 예약으로 정리됐다 — 값이 나갔는지 모르므로 예약액 전부를 쓴 것으로 센다
  expired boolean NOT NULL DEFAULT false,
  -- 실제 토큰 — 모르면 둘 다 NULL(그때도 예약액 전부를 쓴 것으로 센다)
  input_tokens integer NULL CHECK (input_tokens >= 0),
  output_tokens integer NULL CHECK (output_tokens >= 0),
  -- 읽힌 결과 — 응답을 못 받았거나 못 읽었으면 셋 다 NULL 이고 다시 쓰지 않는다
  verdict text NULL CHECK (btrim(verdict) <> ''),
  category text NULL CHECK (btrim(category) <> ''),
  note text NULL CHECK (btrim(note) <> ''),
  CHECK (expires_at > started_at),
  CHECK ((settled_at IS NULL) = (cost_nano_usd IS NULL)),
  CHECK ((input_tokens IS NULL) = (output_tokens IS NULL)),
  CHECK ((verdict IS NULL) = (category IS NULL)),
  CHECK ((verdict IS NULL) = (note IS NULL)),
  -- 끝나지 않은 줄에는 결과 · 토큰 · 만료가 없다
  CHECK (settled_at IS NOT NULL OR (verdict IS NULL AND input_tokens IS NULL AND NOT expired)),
  CHECK (NOT expired OR (verdict IS NULL AND input_tokens IS NULL AND cost_nano_usd = reserved_nano_usd))
);
-- statement
-- 같은 물음을 동시에 둘이 부르지 않는다
CREATE UNIQUE INDEX IF NOT EXISTS english_reading_suggestion_call_running_key
  ON english_reading_suggestion_call(ask_key) WHERE settled_at IS NULL;
-- statement
-- 같은 물음의 쓸 수 있는 결과는 하나다
CREATE UNIQUE INDEX IF NOT EXISTS english_reading_suggestion_call_result_key
  ON english_reading_suggestion_call(ask_key) WHERE verdict IS NOT NULL;
-- statement
CREATE INDEX IF NOT EXISTS english_reading_suggestion_call_ask_idx
  ON english_reading_suggestion_call(ask_key);
-- statement
CREATE INDEX IF NOT EXISTS english_reading_suggestion_call_month_idx
  ON english_reading_suggestion_call(month);

-- statement
-- 제안 한 줄 = 한 차수에서 한 문항에 낸 답 하나에 붙은 제안과 교사의 처분. 과제 · 학생 · 차수 번호는 `attempt_id` 가 안다.
CREATE TABLE IF NOT EXISTS english_reading_suggestion (
  -- 그 답을 **낸** 차수(제출한 것) — 제출한 차수의 답은 바뀌지 않으므로 차수와 문항이 답 하나를 가리킨다
  attempt_id uuid NOT NULL REFERENCES english_reading_attempt(id) ON DELETE RESTRICT,
  question_id text NOT NULL CHECK (btrim(question_id) <> ''),
  question_type text NOT NULL CHECK (btrim(question_type) <> ''),
  verdict text NOT NULL CHECK (btrim(verdict) <> ''),
  category text NOT NULL CHECK (btrim(category) <> ''),
  note text NOT NULL CHECK (btrim(note) <> ''),
  prompt_version text NOT NULL CHECK (btrim(prompt_version) <> ''),
  -- 이 제안을 만든 호출(모델은 거기 있다). 부르지 않고 규칙으로 정한 제안이면 NULL
  call_id uuid NULL REFERENCES english_reading_suggestion_call(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL,
  -- 교사의 처분 — 판정이 제안과 같으면 받아들임, 다르면 고침, NULL 이면 버림. 처분 전에는 넷 다 NULL
  decided_at timestamptz NULL,
  decided_by uuid NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  decided_verdict text NULL CHECK (btrim(decided_verdict) <> ''),
  decided_reason text NULL CHECK (btrim(decided_reason) <> ''),
  -- 답 하나에 제안 하나 — 교사가 본 것과 저장된 것이 늘 같고, 셀 때 두 번 세지 않는다
  PRIMARY KEY (attempt_id, question_id),
  CHECK ((decided_at IS NULL) = (decided_by IS NULL)),
  CHECK (decided_at IS NOT NULL OR (decided_verdict IS NULL AND decided_reason IS NULL))
);
-- statement
CREATE INDEX IF NOT EXISTS english_reading_suggestion_call_id_idx
  ON english_reading_suggestion(call_id);

-- statement
-- RLS — 지문 과제 표와 같다: 켜고, 공개 역할(anon · authenticated)과 PUBLIC 의 권한을 걷는다. 앱은 표 주인 역할로 붙는다.
DO $$
DECLARE t text; r text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'english_reading_suggestion_call',
    'english_reading_suggestion'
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
