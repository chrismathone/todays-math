-- 검수를 마친 고등 엔진 문항의 승인 원장. 코드의 정확 목록(`highEngineEntries.json` · `highItemEntries.json`)을 행으로 옮긴다.
-- 근거 · 적용 차례 · 되돌리기: prisma/drafts/engine-approval-20261223/README.md
--
-- 더하기만 한다. 지금 배포된 코드는 이 표를 모르므로 먼저 적용해도 화면이 바뀌지 않는다.
-- 한 거래로 적용한다(psql -1). lock_timeout 을 짧게 두고 문항 쓰기가 한가할 때 적용한다:
-- 외래 키와 트리거를 만드는 동안 `problem` 의 쓰기가 기다린다. 읽기는 막지 않는다.
-- statement
CREATE TABLE public.problem_engine_approval (
    problem_id uuid PRIMARY KEY REFERENCES public.problem(id) ON DELETE CASCADE,
    manifest_sha char(64) NOT NULL CHECK (manifest_sha ~ '^[0-9a-f]{64}$'),
    row_digest char(64) NOT NULL CHECK (row_digest ~ '^[0-9a-f]{64}$'),
    -- 아래 다섯 칸은 승인할 때 문항과 같았고, 문항에서 바뀌면 승인이 지워진다. 그래서 늘 문항의 값과 같다.
    external_id text NOT NULL,
    family_key text NOT NULL,
    unit_id uuid NOT NULL,
    difficulty text NOT NULL,
    question_type text NOT NULL CHECK (question_type IN ('객관식', '단답형', '서술형')),
    approved_at timestamptz NOT NULL DEFAULT now()
);

-- statement
ALTER TABLE public.problem_engine_approval ENABLE ROW LEVEL SECURITY;
-- statement
REVOKE ALL ON TABLE public.problem_engine_approval FROM PUBLIC, anon, authenticated;

-- statement
-- 승인은 넣을 때 문항의 실제 칸과 견준다. 고치지 못하고, 다시 하려면 지우고 새로 넣는다.
CREATE FUNCTION public.guard_problem_engine_approval()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    RAISE EXCEPTION 'problem_engine_approval 은 고칠 수 없습니다.';
  END IF;
  -- 견준 뒤 저장하기 전에 문항이 바뀌지 않게 잡아 둔다. FOR UPDATE 는 이 문항을 시험지에 담는
  -- 외래 키 확인(FOR KEY SHARE)까지 막으므로 한 단계 낮은 잠금을 쓴다.
  PERFORM 1 FROM public.problem p
   WHERE p.id = NEW.problem_id
     AND p.external_id = NEW.external_id
     AND p.family_key = NEW.family_key
     AND p.unit_id = NEW.unit_id
     AND p.difficulty::text = NEW.difficulty
     AND p.question_type = NEW.question_type
     AND p.source::text = 'manual'
     AND p.actual_format = CASE NEW.question_type
           WHEN '객관식' THEN 'multiple_choice'
           WHEN '단답형' THEN 'short_answer'
           ELSE 'descriptive' END
     AND p.origin_problem_id IS NULL
     AND p.source_material_id IS NULL
     AND p.source_file IS NULL
     AND p.exam_id IS NULL
     FOR NO KEY UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION '승인할 문항의 칸이 명부와 다릅니다. %', NEW.external_id;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.problem_metadata m
     WHERE m.problem_id = NEW.problem_id AND m.provenance = 'engine') THEN
    RAISE EXCEPTION '승인할 문항에 엔진 근거가 없습니다. %', NEW.external_id;
  END IF;
  RETURN NEW;
END;
$$;
-- statement
CREATE TRIGGER guard_problem_engine_approval
BEFORE INSERT OR UPDATE ON public.problem_engine_approval
FOR EACH ROW EXECUTE FUNCTION public.guard_problem_engine_approval();

-- statement
-- 문항의 뜻이나 신분이 바뀌면 승인을 거둔다. 검수 상태 · 잠금 · 묶음 열쇠 · 형식 캐시는 여기 들지 않는다.
-- 바뀐 행마다 기본 키로 지운다. 한 문장에 한 번 도는 트리거는 한 행 수정에 맞춘 실행 계획이 연결에 남아
-- 4,000행 해설 수정이 0.6초에서 8.4초로 늘었다(scripts/qa/engine-approval/trigger-cost.ts, PGlite).
-- SECURITY DEFINER: 문항을 고칠 수 있는 역할이 이 표의 권한이나 RLS 때문에 승인을 조용히 못 지우는 일을 막는다.
CREATE FUNCTION public.revoke_problem_engine_approval()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  DELETE FROM public.problem_engine_approval WHERE problem_id = NEW.id;
  RETURN NULL;
END;
$$;
-- statement
CREATE TRIGGER revoke_problem_engine_approval
AFTER UPDATE ON public.problem
FOR EACH ROW
WHEN (
  ROW(OLD.unit_id, OLD.difficulty, OLD.content, OLD.answer, OLD.solution, OLD.family_key,
      OLD.external_id, OLD.question_type, OLD.problem_type, OLD.figure_svg, OLD.figure_urls,
      OLD.figure_dims, OLD.figure_source_mm, OLD.figure_source, OLD.choice_figure_index,
      OLD.origin_problem_id, OLD.source_material_id, OLD.source, OLD.source_file, OLD.exam_id)
  IS DISTINCT FROM
  ROW(NEW.unit_id, NEW.difficulty, NEW.content, NEW.answer, NEW.solution, NEW.family_key,
      NEW.external_id, NEW.question_type, NEW.problem_type, NEW.figure_svg, NEW.figure_urls,
      NEW.figure_dims, NEW.figure_source_mm, NEW.figure_source, NEW.choice_figure_index,
      NEW.origin_problem_id, NEW.source_material_id, NEW.source, NEW.source_file, NEW.exam_id)
)
EXECUTE FUNCTION public.revoke_problem_engine_approval();

-- statement
-- 승인이 생기거나 없어지면 «엔진 문항»의 수가 바뀐다. 미리 센 범위 수(bank_scope_*)에 그 단원의 표지를 남긴다.
-- 은행 읽기의 판(bank_read_revision)은 올리지 않는다. 엔진 조건이 든 읽기는 캐시에 담지 않는다(publicBankQueryKey).
CREATE FUNCTION public.note_problem_engine_approval()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'TRUNCATE' THEN
    DELETE FROM public.bank_scope_count_state;
  ELSE
    INSERT INTO public.bank_scope_dirty_unit (unit_id)
      SELECT DISTINCT c.unit_id FROM changed_rows c;
  END IF;
  RETURN NULL;
END;
$$;
-- statement
-- 전이 표는 사건 하나에만 붙는다. 고치기는 위의 guard 가 늘 거절한다.
CREATE TRIGGER note_problem_engine_approval_insert AFTER INSERT ON public.problem_engine_approval
  REFERENCING NEW TABLE AS changed_rows FOR EACH STATEMENT
  EXECUTE FUNCTION public.note_problem_engine_approval();
-- statement
CREATE TRIGGER note_problem_engine_approval_delete AFTER DELETE ON public.problem_engine_approval
  REFERENCING OLD TABLE AS changed_rows FOR EACH STATEMENT
  EXECUTE FUNCTION public.note_problem_engine_approval();
-- statement
CREATE TRIGGER note_problem_engine_approval_truncate AFTER TRUNCATE ON public.problem_engine_approval
  FOR EACH STATEMENT EXECUTE FUNCTION public.note_problem_engine_approval();

-- statement
REVOKE ALL ON FUNCTION public.guard_problem_engine_approval(),
  public.revoke_problem_engine_approval(),
  public.note_problem_engine_approval() FROM PUBLIC, anon, authenticated;
