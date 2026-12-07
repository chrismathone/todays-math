-- 개념 백지 사진 채점: «확인 필요»의 까닭을 그때 적는다. 원장님 2026-12-07 «? 이유 저장도 진행해».
-- (1) 읽기 표지 tags — 읽는 모델이 칸마다 돌려주는 표지(흐림 · 지운 자국 · 답란 밖 · 빨간 글씨와 겹침 · 또렷함 · 빈칸)를
--     버리지 않고 남긴다. 판정에는 쓰지 않는 관찰 기록이다. NULL = 이 칸이 서기 전의 읽기(표지를 모른다) · [] = 표지 없음.
-- (2) 판정 응답 없음 model_row_missing — 자동 채점이 그 목표의 판정을 돌려주지 않아 «확인 필요»로 둔 판정.
--     지금까지는 판정 글이 고정 문장과 같은지로 갈랐다. NULL = 이 칸이 서기 전의 판정(그때만 글로 가른다).
-- (3) 이름 촬영의 읽기 표지 reading_tags — 1쪽을 이름 촬영으로 먼저 읽으면 학생을 고르기 전까지 읽기를 이 표의 readings 에
--     둔다. 옛 판 코드는 readings 의 칸을 엄격하게 읽으므로(되돌리면 학생 고르기가 깨진다) 표지는 readings 옆 칸에 칸 id → 표지로 둔다.
--     NULL = 이 칸이 서기 전의 촬영(모른다).
-- 새 칸 셋과 그 CHECK 뿐 — 지금 있는 행은 만지지 않는다(읽기 · 판정 행은 트리거가 고치기를 막는다).
-- 🔴 DB 먼저 · 코드 나중(이 칸에 쓰는 코드가 나가기 전에 적용한다).
-- statement
ALTER TABLE concept_blank_scan_read ADD COLUMN tags jsonb;
-- statement
ALTER TABLE concept_blank_scan_read ADD CONSTRAINT concept_blank_scan_read_tags_check CHECK (
  tags IS NULL OR CASE
    WHEN jsonb_typeof(tags) = 'array' THEN
      jsonb_array_length(tags) <= 6
      AND tags <@ '["clear","faint","erased","outside","red-overlap","blank"]'::jsonb
    ELSE false
  END
);
-- statement
ALTER TABLE concept_blank_scan_grade ADD COLUMN model_row_missing boolean;
-- statement
ALTER TABLE concept_blank_scan_grade ADD CONSTRAINT concept_blank_scan_grade_model_row_missing_check CHECK (
  model_row_missing IS NOT TRUE OR (origin = 'model' AND label = 'review')
);
-- statement
ALTER TABLE concept_blank_scan_name_capture ADD COLUMN reading_tags jsonb;
-- statement
ALTER TABLE concept_blank_scan_name_capture ADD CONSTRAINT concept_blank_scan_name_capture_reading_tags_check CHECK (
  reading_tags IS NULL OR jsonb_typeof(reading_tags) = 'object'
);
