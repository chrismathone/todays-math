-- Per-problem instructional classification and generation evidence.
CREATE TABLE public.problem_metadata (
    problem_id uuid PRIMARY KEY REFERENCES public.problem(id) ON DELETE CASCADE,
    schema_version integer NOT NULL DEFAULT 1 CHECK (schema_version > 0),
    content_domain text CHECK (content_domain IN ('number', 'change_relation', 'shape_measure', 'data_possibility')),
    ability_domain text CHECK (ability_domain IN ('calculation', 'understanding', 'reasoning', 'problem_solving')),
    type_key text CHECK (length(type_key) BETWEEN 1 AND 300),
    provenance text NOT NULL CHECK (provenance IN ('existing_bank', 'engine', 'ai', 'reviewed')),
    details jsonb NOT NULL CHECK (jsonb_typeof(details) = 'object'),
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- statement
CREATE INDEX problem_metadata_domain_idx ON public.problem_metadata(content_domain, ability_domain);
-- statement
CREATE INDEX problem_metadata_type_key_idx ON public.problem_metadata(type_key);

-- statement
ALTER TABLE public.problem_metadata ENABLE ROW LEVEL SECURITY;
-- statement
REVOKE ALL ON TABLE public.problem_metadata FROM PUBLIC, anon, authenticated;

-- statement
-- A content edit invalidates the previous solution, rubric and classification.
-- Changes to approval or display-only fields leave the evidence in place.
CREATE FUNCTION public.invalidate_problem_metadata()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  DELETE FROM public.problem_metadata WHERE problem_id = NEW.id;
  RETURN NEW;
END;
$$;
-- statement
REVOKE EXECUTE ON FUNCTION public.invalidate_problem_metadata() FROM PUBLIC, anon, authenticated;

-- statement
CREATE TRIGGER invalidate_problem_metadata
AFTER UPDATE OF unit_id, difficulty, content, answer, solution, family_key,
    question_type, problem_type, figure_svg, figure_urls, choice_figure_index,
    origin_problem_id, source_material_id, source
ON public.problem
FOR EACH ROW
WHEN (ROW(OLD.unit_id, OLD.difficulty, OLD.content, OLD.answer, OLD.solution,
    OLD.family_key, OLD.question_type, OLD.problem_type, OLD.figure_svg, OLD.figure_urls,
    OLD.choice_figure_index, OLD.origin_problem_id, OLD.source_material_id, OLD.source)
  IS DISTINCT FROM ROW(NEW.unit_id, NEW.difficulty, NEW.content, NEW.answer, NEW.solution,
    NEW.family_key, NEW.question_type, NEW.problem_type, NEW.figure_svg, NEW.figure_urls,
    NEW.choice_figure_index, NEW.origin_problem_id, NEW.source_material_id, NEW.source))
EXECUTE FUNCTION public.invalidate_problem_metadata();
