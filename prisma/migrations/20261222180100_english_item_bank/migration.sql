-- 문항 표에 은행 묶음(20261222180000_listening_bank)의 문항도 싣는다 — 값의 폭만 넓힌다. 있던 줄은 모두 그대로 맞는다.
ALTER TABLE english_item DROP CONSTRAINT IF EXISTS english_item_store_check;
ALTER TABLE english_item ADD CONSTRAINT english_item_store_check
  CHECK (store IN ('practice_set', 'bank_set', 'listening_set', 'question_set'));

ALTER TABLE english_item DROP CONSTRAINT IF EXISTS english_item_origin_check;
ALTER TABLE english_item ADD CONSTRAINT english_item_origin_check
  CHECK (origin IN ('national', 'national_variant', 'bank', 'ai', 'authored', 'pdf', 'restored'));

-- 연습 세트와 은행은 서비스 전체의 것이라 소유자가 없다
ALTER TABLE english_item DROP CONSTRAINT IF EXISTS english_item_check;
ALTER TABLE english_item ADD CONSTRAINT english_item_check
  CHECK ((owner_id IS NULL) = (store IN ('practice_set', 'bank_set')));

-- 찾기와 세기가 표를 통째로 읽지 않게 — 거르고 세고 차례를 정하는 칸이 모두 들어 있다(본문 · 메타데이터는 보일 줄만 따로 읽는다)
CREATE INDEX IF NOT EXISTS english_item_search_idx ON english_item(skill)
  INCLUDE (code, store, set_id, item_id, number, "national", origin, grade, difficulty, type, theme, ability,
    source_year, source_round, family, family_order, source_updated_at, assignable, words, words_per_minute)
  WHERE removed_at IS NULL;
