-- 수식 밖 TeX 명령(«$l$\parallel $m$») — 본문 · 해설 · 정답의 수식($…$ · $$…$$) 밖에 역빗금 + 영문자가 남은 행을 막는다(2026-12-18).
-- 적용 · 되돌리기는 scripts/qa/apply-problem-no-bare-tex-migration.ts 로 한다(체크섬 고정 · 걸기 전 위반 0 확인 ·
--   NOT VALID 와 VALIDATE 를 다른 거래로 · 이력 한 줄). DB 먼저 · 코드 나중.
--
-- 왜: 제품 렌더러는 수식 안만 조판한다 — 밖의 \parallel 은 지면에 글자로 찍힌다. HWP 수식 경계에서 관계 기호가 끊겨
--   «$l$\parallel $m$» · «$\triangle FAE$\backsim $\triangle FCB$» 가 생겼고 사람이 두 번 손으로 고쳤다(2026-10-09 · 2026-12-18).
-- 무엇을 막나: content · solution · answer 가운데 하나라도 «$$…$$ · $…$ 를 빈칸으로 걷은 글에 \[A-Za-z] 가 있는» 행.
--   막지 않는 것: 수식 안의 명령 · \$ · \\ · \, 처럼 뒤가 영문자가 아닌 역빗금 · null(해설 없음).
-- 정규식은 src/lib/problem/bareTex.ts 와 글자 그대로 같다(problemNoBareTex.test.ts 가 견준다 · bareTex.test.ts 가 JS 와 같은 답인지 본다).
-- 만드는 쪽의 합치기(joinBareTexRelations)가 «$A$\cmd $B$» 를 «$A \cmd B$» 로 바꾼다 — 교과서 손질 · AI 후보정 · 적재 · 문항 저장 길.
-- NOT VALID 로 걸고 VALIDATE 를 따로 한다 — 기존 행 검사를 짧은 잠금(SHARE UPDATE EXCLUSIVE)으로. 기존 행에 위반이 있으면 VALIDATE 가 실패한다.
-- 되돌리기: ALTER TABLE public.problem DROP CONSTRAINT problem_no_bare_tex;
ALTER TABLE public.problem
  ADD CONSTRAINT problem_no_bare_tex
  CHECK (NOT (regexp_replace(content, '[$][$][^$]*[$][$]|[$][^$]*[$]', ' ', 'g') ~ '\\[A-Za-z]') AND NOT (regexp_replace(solution, '[$][$][^$]*[$][$]|[$][^$]*[$]', ' ', 'g') ~ '\\[A-Za-z]') AND NOT (regexp_replace(answer, '[$][$][^$]*[$][$]|[$][^$]*[$]', ' ', 'g') ~ '\\[A-Za-z]')) NOT VALID;
-- statement
ALTER TABLE public.problem VALIDATE CONSTRAINT problem_no_bare_tex;
