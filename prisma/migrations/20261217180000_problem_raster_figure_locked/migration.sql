-- 스캔(래스터) 그림이 남은 문항은 출제에 열 수 없다 — 원장님 2026-12-17 «DB 규칙으로 막기».
-- 적용 · 되돌리기는 scripts/qa/apply-problem-raster-figure-lock-migration.ts 로 한다(체크섬 고정 · 걸기 전 위반 0 확인 ·
--   NOT VALID 와 VALIDATE 를 다른 거래로 · 이력 한 줄). DB 먼저 · 코드 나중.
--
-- 무엇을 막나: direct_use_allowed = true 이면서 figure_urls 에 래스터 주소(png · jpg · jpeg · gif · webp · avif · bmp 경로 —
--   뒤의 ?… #… · 끝 빈칸까지 본다 — 또는 data:image/<그 꼴> 주소)가 한 장이라도 있는 행. 출처(source)로 좁히지 않는다.
--   막지 않는 것: /figures-svg/…svg · data:image/svg+xml(작업실 SVG — 안에 에셋 PNG 가 base64 로 있어도) · figure_svg(엔진 인라인 SVG).
-- 정규식은 src/lib/problem/rasterFigure.ts 와 글자 그대로 같다(problemRasterFigureLock.test.ts 가 견준다).
--   배열을 줄바꿈으로 이어 (?n) 줄 단위 모드로 원소마다 ^…$ 를 댄다 — CHECK 안에서는 unnest 하위 질의를 못 쓴다.
-- 다시 그린 그림을 싣는 차례: 같은 거래에서 figure_urls 를 SVG 로 먼저 바꾸고 그 뒤에 연다(scripts/qa/scan-redraw/apply.ts).
--   거꾸로 하면 이 제약이 거절하고 거래가 되돌려진다.
-- NOT VALID 로 걸고 VALIDATE 를 따로 한다 — 기존 행 검사를 짧은 잠금(SHARE UPDATE EXCLUSIVE)으로. 기존 행에 위반이 있으면 VALIDATE 가 실패한다.
-- 되돌리기: ALTER TABLE public.problem DROP CONSTRAINT problem_raster_figure_locked;
ALTER TABLE public.problem
  ADD CONSTRAINT problem_raster_figure_locked
  CHECK (NOT (direct_use_allowed AND (array_to_string(figure_urls, E'\n') ~* '(?n)^(data:image/(png|jpe?g|gif|webp|avif|bmp)[;,]|(?!data:)[^?#]*[.](png|jpe?g|gif|webp|avif|bmp)([?#].*)?\s*$)'))) NOT VALID;
-- statement
ALTER TABLE public.problem VALIDATE CONSTRAINT problem_raster_figure_locked;
