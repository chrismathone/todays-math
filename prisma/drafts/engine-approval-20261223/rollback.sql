-- 이 표를 읽는 코드를 먼저 내린 뒤에만 쓴다(ENGINE_APPROVAL_TABLE 을 끄고 배포까지 확인). 승인 기록이 남아 있으면 멈춘다.
-- 한 거래로 돌린다(psql -1). 문항을 먼저 잡는다: 문항을 고치는 거래가 «문항 → 승인» 차례로 잡으므로,
-- 승인 표를 먼저 잡으면 서로 기다린다. 이 잠금 뒤에는 새 승인도 들어오지 못한다.
LOCK TABLE public.problem, public.problem_engine_approval IN ACCESS EXCLUSIVE MODE;
-- statement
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
DROP TABLE public.problem_engine_approval;
-- statement
DROP FUNCTION public.revoke_problem_engine_approval(),
  public.guard_problem_engine_approval(),
  public.note_problem_engine_approval();
-- statement
-- 이력 표는 Prisma 로 적용한 DB 에만 있다.
DO $$
BEGIN
  IF to_regclass('public._prisma_migrations') IS NOT NULL THEN
    DELETE FROM public._prisma_migrations
     WHERE migration_name = '20261223120000_problem_engine_approval';
  END IF;
END;
$$;
