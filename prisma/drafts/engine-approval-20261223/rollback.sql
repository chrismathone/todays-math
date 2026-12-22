-- 이 표를 읽는 코드를 먼저 내린 뒤에만 쓴다. 승인 기록이 남아 있으면 멈춘다.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.problem_engine_approval) THEN
    RAISE EXCEPTION '승인 기록이 남아 있습니다. 원장을 내보내고 비운 뒤 되돌리십시오.';
  END IF;
END;
$$;
-- statement
DROP TRIGGER revoke_problem_engine_approval ON public.problem;
-- statement
DROP FUNCTION public.revoke_problem_engine_approval();
-- statement
DROP TABLE public.problem_engine_approval;
-- statement
DROP FUNCTION public.guard_problem_engine_approval();
