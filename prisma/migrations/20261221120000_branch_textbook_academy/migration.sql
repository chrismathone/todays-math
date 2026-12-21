-- Textbook academy name per branch (owner, 2026-12-21 · Wire B · Hi-fi H3).
-- The branch owner sets, on /branch «교재 표지», the academy name printed on the
-- textbook pages (covers, running heads, footers, watermark, spine, back cover).
-- NULL name = the branch name with no Latin line. NULL Latin = no Latin line.
-- Drafts freeze the value into "textbook_edition"."config"->'academy' when they
-- are created; this column only decides the next textbook.
-- Deploy order: this migration first, then the code (Prisma reads every column
-- of "branch" when it selects a branch without a column list).
ALTER TABLE "branch"
  ADD COLUMN "textbook_academy_name" VARCHAR(20),
  ADD COLUMN "textbook_academy_latin" VARCHAR(16);

ALTER TABLE "branch" ADD CONSTRAINT "branch_textbook_academy_valid"
  CHECK (
    (
      "textbook_academy_name" IS NULL
      OR (
        "textbook_academy_name" = btrim("textbook_academy_name")
        AND char_length("textbook_academy_name") BETWEEN 1 AND 20
        AND "textbook_academy_name" !~ '[[:cntrl:]]'
      )
    )
    AND (
      "textbook_academy_latin" IS NULL
      OR "textbook_academy_latin" ~ '^[A-Z0-9]+( [A-Z0-9]+)*$'
    )
    AND ("textbook_academy_latin" IS NULL OR "textbook_academy_name" IS NOT NULL)
  );

-- Today every textbook prints «인재원 수학» · «INJAEWON». Keep exactly that for the
-- 침산 branch (the operating academy). Branch ids differ per environment, so the
-- row is found by its operating name — and only when exactly one branch has it.
-- After applying, check: SELECT "name", "textbook_academy_name",
-- "textbook_academy_latin" FROM "branch"; (침산 must show both values.)
UPDATE "branch"
   SET "textbook_academy_name" = '인재원 수학',
       "textbook_academy_latin" = 'INJAEWON'
 WHERE "name" = '인재원 침산'
   AND "textbook_academy_name" IS NULL
   AND "textbook_academy_latin" IS NULL
   AND (SELECT count(*) FROM "branch" WHERE "name" = '인재원 침산') = 1;
