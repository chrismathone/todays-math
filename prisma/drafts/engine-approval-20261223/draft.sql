-- 초안. 공유 DB 에 적용하지 않았다. 적용 차례와 까닭은 README.md
-- 검수를 마친 엔진 문항의 승인 원장. 지금 코드의 정확 목록(`highEngineEntries.json`)을 행으로 옮긴 것이다.
CREATE TABLE public.problem_engine_approval (
    problem_id uuid PRIMARY KEY REFERENCES public.problem(id) ON DELETE CASCADE,
    manifest_sha char(64) NOT NULL CHECK (manifest_sha ~ '^[0-9a-f]{64}$'),
    row_digest char(64) NOT NULL CHECK (row_digest ~ '^[0-9a-f]{64}$'),
    external_id text NOT NULL UNIQUE,
    family_key text NOT NULL,
    unit_id uuid NOT NULL,
    difficulty text NOT NULL,
    question_type text NOT NULL CHECK (question_type IN ('객관식', '단답형', '서술형')),
    approved_at timestamptz NOT NULL DEFAULT now()
);

-- statement
CREATE INDEX problem_engine_approval_manifest_idx
    ON public.problem_engine_approval(manifest_sha, problem_id);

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
  -- 견준 뒤 저장하기 전에 문항이 바뀌지 않게 잡아 둔다.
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
     FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION '승인할 문항의 칸이 명부와 다릅니다. %', NEW.external_id;
  END IF;
  RETURN NEW;
END;
$$;
-- statement
REVOKE EXECUTE ON FUNCTION public.guard_problem_engine_approval() FROM PUBLIC, anon, authenticated;
-- statement
CREATE TRIGGER guard_problem_engine_approval
BEFORE INSERT OR UPDATE ON public.problem_engine_approval
FOR EACH ROW EXECUTE FUNCTION public.guard_problem_engine_approval();

-- statement
-- 문항의 뜻이나 신분이 바뀌면 승인을 거둔다. 검수 상태나 화면 전용 칸은 여기 들지 않는다.
CREATE FUNCTION public.revoke_problem_engine_approval()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  DELETE FROM public.problem_engine_approval WHERE problem_id = NEW.id;
  RETURN NEW;
END;
$$;
-- statement
REVOKE EXECUTE ON FUNCTION public.revoke_problem_engine_approval() FROM PUBLIC, anon, authenticated;
-- statement
CREATE TRIGGER revoke_problem_engine_approval
AFTER UPDATE ON public.problem
FOR EACH ROW
WHEN (ROW(OLD.unit_id, OLD.difficulty, OLD.content, OLD.answer, OLD.solution, OLD.family_key,
    OLD.external_id, OLD.question_type, OLD.problem_type, OLD.figure_svg, OLD.figure_urls,
    OLD.choice_figure_index, OLD.origin_problem_id, OLD.source_material_id, OLD.source,
    OLD.source_file, OLD.exam_id)
  IS DISTINCT FROM ROW(NEW.unit_id, NEW.difficulty, NEW.content, NEW.answer, NEW.solution, NEW.family_key,
    NEW.external_id, NEW.question_type, NEW.problem_type, NEW.figure_svg, NEW.figure_urls,
    NEW.choice_figure_index, NEW.origin_problem_id, NEW.source_material_id, NEW.source,
    NEW.source_file, NEW.exam_id))
EXECUTE FUNCTION public.revoke_problem_engine_approval();
