-- Immutable item results captured in the same transaction as the score.
ALTER TABLE public.analysis_report
  ADD COLUMN question_diagnostics jsonb
  CHECK (question_diagnostics IS NULL OR jsonb_typeof(question_diagnostics) = 'array');
