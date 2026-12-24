-- eywa 교시(요일 · 시각 · 교시 담당)를 반에 받아 둔다 — 에이와 s2_0268 의 classes.schedules.
-- NULL = 아직 못 받음. 읽는 코드가 없어도 앱은 그대로 돈다(DB 먼저 · 코드 나중).
ALTER TABLE "class" ADD COLUMN IF NOT EXISTS "eywa_schedules" JSONB;
