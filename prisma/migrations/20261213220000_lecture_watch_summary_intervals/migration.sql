ALTER TABLE "lecture_watch_summary"
  ADD COLUMN "covered_intervals" JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN "skip_intervals" JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD CONSTRAINT "lecture_watch_summary_intervals_check" CHECK (
    jsonb_typeof("covered_intervals") = 'array'
    AND jsonb_typeof("skip_intervals") = 'array'
  );
