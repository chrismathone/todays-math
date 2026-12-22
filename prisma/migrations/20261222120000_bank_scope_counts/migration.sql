-- 시험지 만들기 «출제 범위 불러오기» — 단원별 출제 가능 수를 미리 세어 둔다(원장님 2026-12-22).
-- 계획 · 근거: docs/planning/tracks/reports/bank-scope-counts-precompute-20261222.md
--
-- 트리거는 값을 세지 않는다. 공용 풀 문항(과 그 provenance)이 바뀐 문장마다 «그 단원이 바뀌었다»는 줄만
-- bank_scope_dirty_unit 에 덧붙인다. 집계는 앱의 같은 함수(loadQuestionCounts)가 단원 단위로 계산해 넣고,
-- 읽는 쪽은 표지가 남은 단원을 그 자리에서 다시 센다 — 그래서 낡은 수가 나오는 창이 없다.
--
-- DB 먼저가 필수는 아니다: 새 코드는 이 표가 없거나 아직 안 세었으면 옛 길로 간다. 옛 코드는 이 표를 모른다.
-- 한 거래로 적용한다(다문장 한 번 보내기 · prisma migrate deploy · psql -1). lock_timeout 을 짧게 두고
-- 쓰기가 한가할 때 적용한다 — 아래 LOCK 은 진행 중인 쓰기 거래가 끝나기를 기다린다.
-- 처음 세기는 적용 뒤 scripts/db/refresh-bank-scope-counts.ts --apply (또는 첫 요청의 after · 5분 cron).
--
-- 트리거가 서기 전에 시작한 쓰기가 «표지 없이» 나중에 확정되는 틈을 막는다. 이 잠금 뒤에 확정되는 쓰기는
-- 모두 트리거를 지나고, 앞선 쓰기는 이 거래보다 먼저 확정되어 첫 세기의 스냅숏에 든다. 읽기는 막지 않는다.
-- statement
LOCK TABLE public.problem, public.problem_metadata IN SHARE ROW EXCLUSIVE MODE;
-- statement
CREATE TABLE public.bank_scope_count_state (
  scope_key text PRIMARY KEY,
  predicate_version text NOT NULL,
  refreshed_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT bank_scope_count_state_key CHECK (scope_key ~ '^[a-z][a-z0-9_]{0,39}$'),
  CONSTRAINT bank_scope_count_state_version CHECK (char_length(predicate_version) BETWEEN 1 AND 200)
);
-- statement
CREATE TABLE public.bank_scope_unit_count (
  scope_key text NOT NULL REFERENCES public.bank_scope_count_state (scope_key) ON DELETE CASCADE,
  unit_id uuid NOT NULL,
  held integer NOT NULL,
  available integer NOT NULL,
  row_count integer NOT NULL,
  PRIMARY KEY (scope_key, unit_id),
  CONSTRAINT bank_scope_unit_count_values CHECK (held >= 1 AND available BETWEEN 0 AND held AND row_count >= available)
);
-- statement
CREATE TABLE public.bank_scope_family_count (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  scope_key text NOT NULL REFERENCES public.bank_scope_count_state (scope_key) ON DELETE CASCADE,
  unit_id uuid NOT NULL,
  family_key text,
  held integer NOT NULL,
  available integer NOT NULL,
  row_count integer NOT NULL,
  CONSTRAINT bank_scope_family_count_values CHECK (held >= 1 AND available BETWEEN 0 AND held AND row_count >= available)
);
-- statement
CREATE INDEX bank_scope_family_count_unit_idx ON public.bank_scope_family_count (scope_key, unit_id);
-- statement
CREATE TABLE public.bank_scope_dirty_unit (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  unit_id uuid NOT NULL,
  noted_at timestamptz NOT NULL DEFAULT now()
);
-- statement
CREATE INDEX bank_scope_dirty_unit_unit_idx ON public.bank_scope_dirty_unit (unit_id);
-- statement
ALTER TABLE public.bank_scope_count_state ENABLE ROW LEVEL SECURITY;
-- statement
ALTER TABLE public.bank_scope_unit_count ENABLE ROW LEVEL SECURITY;
-- statement
ALTER TABLE public.bank_scope_family_count ENABLE ROW LEVEL SECURITY;
-- statement
ALTER TABLE public.bank_scope_dirty_unit ENABLE ROW LEVEL SECURITY;
-- statement
REVOKE ALL ON TABLE public.bank_scope_count_state, public.bank_scope_unit_count,
  public.bank_scope_family_count, public.bank_scope_dirty_unit FROM PUBLIC, anon, authenticated;
-- statement
-- 문항 표: 바뀐 공용 풀 행의 단원(옛 · 새 둘 다 — 공용↔비공개 · 단원 옮김도 든다). 문장마다 한 번 돈다.
-- TRUNCATE 는 전이 표가 없다 — 저장 집계를 통째로 버린다(다음 새로 고치기가 전부 다시 센다).
CREATE FUNCTION public.note_bank_scope_problem_units()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog
AS $$
BEGIN
  IF TG_OP = 'TRUNCATE' THEN
    DELETE FROM public.bank_scope_count_state;
    RETURN NULL;
  END IF;
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.bank_scope_dirty_unit (unit_id)
      SELECT DISTINCT n.unit_id FROM new_rows n WHERE n.pool = 'shared';
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO public.bank_scope_dirty_unit (unit_id)
      SELECT n.unit_id FROM new_rows n WHERE n.pool = 'shared'
      UNION
      SELECT o.unit_id FROM old_rows o WHERE o.pool = 'shared';
  ELSE
    INSERT INTO public.bank_scope_dirty_unit (unit_id)
      SELECT DISTINCT o.unit_id FROM old_rows o WHERE o.pool = 'shared';
  END IF;
  RETURN NULL;
END;
$$;
-- statement
-- 문항 메타데이터: 엔진 정의의 한 갈래가 provenance 를 본다(questionCountSql.ts metadataColumns 도 이 칸 하나).
-- (problem_id, provenance) 쌍이 달라진 문항의 단원만 — 다른 칸만 바뀐 문장은 아무것도 남기지 않는다.
-- 문항이 같은 문장에서 지워졌으면(연쇄 삭제) 문항 표 트리거가 이미 그 단원을 남겼다.
CREATE FUNCTION public.note_bank_scope_metadata_units()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog
AS $$
BEGIN
  IF TG_OP = 'TRUNCATE' THEN
    DELETE FROM public.bank_scope_count_state;
    RETURN NULL;
  END IF;
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.bank_scope_dirty_unit (unit_id)
      SELECT DISTINCT p.unit_id FROM public.problem p
      WHERE p.pool = 'shared' AND p.id IN (SELECT n.problem_id FROM new_rows n);
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO public.bank_scope_dirty_unit (unit_id)
      SELECT DISTINCT p.unit_id FROM public.problem p
      WHERE p.pool = 'shared' AND p.id IN (
        SELECT c.problem_id FROM (
          (SELECT n.problem_id, n.provenance FROM new_rows n
            EXCEPT SELECT o.problem_id, o.provenance FROM old_rows o)
          UNION
          (SELECT o.problem_id, o.provenance FROM old_rows o
            EXCEPT SELECT n.problem_id, n.provenance FROM new_rows n)
        ) c
      );
  ELSE
    INSERT INTO public.bank_scope_dirty_unit (unit_id)
      SELECT DISTINCT p.unit_id FROM public.problem p
      WHERE p.pool = 'shared' AND p.id IN (SELECT o.problem_id FROM old_rows o);
  END IF;
  RETURN NULL;
END;
$$;
-- statement
REVOKE ALL ON FUNCTION public.note_bank_scope_problem_units(),
  public.note_bank_scope_metadata_units() FROM PUBLIC, anon, authenticated;
-- statement
-- 전이 표는 사건 하나에만 붙는다 — 사건마다 트리거 하나.
CREATE TRIGGER bank_scope_problem_insert AFTER INSERT ON public.problem
  REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT
  EXECUTE FUNCTION public.note_bank_scope_problem_units();
-- statement
CREATE TRIGGER bank_scope_problem_update AFTER UPDATE ON public.problem
  REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows FOR EACH STATEMENT
  EXECUTE FUNCTION public.note_bank_scope_problem_units();
-- statement
CREATE TRIGGER bank_scope_problem_delete AFTER DELETE ON public.problem
  REFERENCING OLD TABLE AS old_rows FOR EACH STATEMENT
  EXECUTE FUNCTION public.note_bank_scope_problem_units();
-- statement
CREATE TRIGGER bank_scope_problem_truncate AFTER TRUNCATE ON public.problem
  FOR EACH STATEMENT EXECUTE FUNCTION public.note_bank_scope_problem_units();
-- statement
CREATE TRIGGER bank_scope_metadata_insert AFTER INSERT ON public.problem_metadata
  REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT
  EXECUTE FUNCTION public.note_bank_scope_metadata_units();
-- statement
CREATE TRIGGER bank_scope_metadata_update AFTER UPDATE ON public.problem_metadata
  REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows FOR EACH STATEMENT
  EXECUTE FUNCTION public.note_bank_scope_metadata_units();
-- statement
CREATE TRIGGER bank_scope_metadata_delete AFTER DELETE ON public.problem_metadata
  REFERENCING OLD TABLE AS old_rows FOR EACH STATEMENT
  EXECUTE FUNCTION public.note_bank_scope_metadata_units();
-- statement
CREATE TRIGGER bank_scope_metadata_truncate AFTER TRUNCATE ON public.problem_metadata
  FOR EACH STATEMENT EXECUTE FUNCTION public.note_bank_scope_metadata_units();

-- 되돌림(코드에서 BANK_SCOPE_COUNTS=off 로 끄거나 옛 코드로 되돌린 뒤, 한 거래로):
--   DROP TRIGGER bank_scope_problem_insert ON public.problem;
--   DROP TRIGGER bank_scope_problem_update ON public.problem;
--   DROP TRIGGER bank_scope_problem_delete ON public.problem;
--   DROP TRIGGER bank_scope_problem_truncate ON public.problem;
--   DROP TRIGGER bank_scope_metadata_insert ON public.problem_metadata;
--   DROP TRIGGER bank_scope_metadata_update ON public.problem_metadata;
--   DROP TRIGGER bank_scope_metadata_delete ON public.problem_metadata;
--   DROP TRIGGER bank_scope_metadata_truncate ON public.problem_metadata;
--   DROP FUNCTION public.note_bank_scope_problem_units();
--   DROP FUNCTION public.note_bank_scope_metadata_units();
--   DROP TABLE public.bank_scope_family_count, public.bank_scope_unit_count,
--     public.bank_scope_dirty_unit, public.bank_scope_count_state;
--   DELETE FROM public._prisma_migrations WHERE migration_name = '20261222120000_bank_scope_counts';
