-- 기존 요청은 1을 유지한다. textbook_guard_request가 상태·결과 외의 모든 칸을 고정한다.
-- DB를 먼저 넓히고 새 별책 조판과 양쪽 계약을 읽는 코드가 준비된 뒤 계약 2 예약을 연다.
ALTER TABLE "textbook_request"
  ADD COLUMN "publication_contract" SMALLINT NOT NULL DEFAULT 1,
  ADD CONSTRAINT "textbook_request_publication_contract_check"
    CHECK ("publication_contract" = 1 OR ("operation" = 'publish' AND "publication_contract" = 2));

ALTER TABLE "textbook_publish_step"
  DROP CONSTRAINT "textbook_publish_step_view_check",
  ALTER COLUMN "view" TYPE VARCHAR(9),
  ADD CONSTRAINT "textbook_publish_step_view_check"
    CHECK ("view" IN ('student', 'answers', 'teacher', 'solutions'));

ALTER TABLE "textbook_artifact"
  DROP CONSTRAINT "textbook_artifact_kind_check",
  ADD CONSTRAINT "textbook_artifact_kind_check" CHECK ("kind" IN (
    'student-pdf', 'answer-pdf', 'teacher-pdf', 'solutions-pdf', 'spread-pdf',
    'offline-html', 'exchange-json', 'exchange-zip', 'mapping-csv', 'validation-json'
  ));

CREATE OR REPLACE FUNCTION "textbook_guard_edition"()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  publish_user uuid;
  publish_request uuid;
  publication_contract smallint;
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD."status" <> 'draft' THEN
      RAISE EXCEPTION 'textbook: published edition % cannot be deleted', OLD."id" USING ERRCODE = '23514';
    END IF;
    RETURN OLD;
  END IF;

  IF NEW."id" <> OLD."id" OR NEW."textbook_id" <> OLD."textbook_id" OR NEW."user_id" <> OLD."user_id"
     OR NEW."ordinal" <> OLD."ordinal" OR NEW."created_at" <> OLD."created_at"
     OR NEW."derived_from_edition_id" IS DISTINCT FROM OLD."derived_from_edition_id" THEN
    RAISE EXCEPTION 'textbook: edition % identity is immutable', OLD."id" USING ERRCODE = '23514';
  END IF;
  IF NEW."revision" < OLD."revision" OR NEW."structure_revision" < OLD."structure_revision" THEN
    RAISE EXCEPTION 'textbook: edition % revision cannot go backwards', OLD."id" USING ERRCODE = '23514';
  END IF;

  IF OLD."status" = 'draft' THEN
    IF NEW."status" = 'retired' THEN
      RAISE EXCEPTION 'textbook: draft edition % cannot be retired', OLD."id" USING ERRCODE = '23514';
    END IF;
    IF NEW."status" = 'published' THEN
      SELECT r."user_id", r."request_id", r."publication_contract"
        INTO publish_user, publish_request, publication_contract
        FROM public."textbook_request" r
       WHERE r."edition_id" = NEW."id" AND r."operation" = 'publish' AND r."state" = 'open';
      IF NOT FOUND OR NOT EXISTS (
        SELECT 1 FROM public."textbook_publish_step" s
         WHERE s."user_id" = publish_user AND s."request_id" = publish_request
      ) OR EXISTS (
        SELECT 1 FROM public."textbook_publish_step" s
         WHERE s."user_id" = publish_user AND s."request_id" = publish_request AND s."state" <> 'done'
      ) THEN
        RAISE EXCEPTION 'textbook: edition % has no completed server publish job', OLD."id" USING ERRCODE = '23514';
      END IF;

      IF publication_contract = 1 THEN
        IF (SELECT count(*) FROM public."textbook_artifact" a
             WHERE a."edition_id" = NEW."id" AND a."kind" IN ('student-pdf', 'answer-pdf', 'exchange-json')) <> 3
           OR EXISTS (SELECT 1 FROM public."textbook_artifact" a
                       WHERE a."edition_id" = NEW."id" AND a."kind" IN ('teacher-pdf', 'solutions-pdf'))
           OR EXISTS (SELECT 1 FROM public."textbook_publish_step" s
                       WHERE s."user_id" = publish_user AND s."request_id" = publish_request
                         AND s."view" NOT IN ('student', 'answers')) THEN
          RAISE EXCEPTION 'textbook: edition % is missing published artifacts for contract 1', OLD."id" USING ERRCODE = '23514';
        END IF;
      ELSE
        -- 새 지면 PDF의 해시는 그 지면의 병합 걸음에서 나와야 한다.
        IF (SELECT count(*) FROM public."textbook_artifact" a
             WHERE a."edition_id" = NEW."id" AND a."kind" IN ('student-pdf', 'teacher-pdf', 'solutions-pdf', 'exchange-json')) <> 4
           OR EXISTS (SELECT 1 FROM public."textbook_artifact" a
                       WHERE a."edition_id" = NEW."id" AND a."kind" = 'answer-pdf')
           OR EXISTS (SELECT 1 FROM public."textbook_publish_step" s
                       WHERE s."user_id" = publish_user AND s."request_id" = publish_request
                         AND s."view" = 'answers')
           OR EXISTS (
             SELECT 1 FROM (VALUES ('student', 'student-pdf'), ('teacher', 'teacher-pdf'), ('solutions', 'solutions-pdf')) AS required(view, artifact)
              WHERE NOT EXISTS (
                SELECT 1 FROM public."textbook_publish_step" s
                 WHERE s."user_id" = publish_user AND s."request_id" = publish_request
                   AND s."view" = required.view AND s."kind" = 'render'
              ) OR NOT EXISTS (
                SELECT 1 FROM public."textbook_publish_step" s
                JOIN public."textbook_artifact" a
                  ON a."edition_id" = NEW."id" AND a."kind" = required.artifact AND a."sha256" = s."sha256"
                 WHERE s."user_id" = publish_user AND s."request_id" = publish_request
                   AND s."view" = required.view AND s."kind" = 'merge'
              )
           ) THEN
          RAISE EXCEPTION 'textbook: edition % is missing published artifacts for contract 2', OLD."id" USING ERRCODE = '23514';
        END IF;
      END IF;
      IF EXISTS (
        SELECT 1 FROM public."textbook_item" i
         WHERE i."edition_id" = NEW."id" AND i."section_id" IS NOT NULL
           AND (i."link_status" <> 'linked' OR i."display_number" IS NULL OR i."physical_page_index" IS NULL
                OR i."printed_page_label" IS NULL OR i."page_column" IS NULL)
      ) THEN
        RAISE EXCEPTION 'textbook: edition % has placed items that are unlinked or unpaged', OLD."id" USING ERRCODE = '23514';
      END IF;
      IF EXISTS (SELECT 1 FROM public."textbook_qr_target" q WHERE q."edition_id" = NEW."id" AND q."state" = 'reserved') THEN
        RAISE EXCEPTION 'textbook: edition % still has reserved QR targets', OLD."id" USING ERRCODE = '23514';
      END IF;
      IF EXISTS (SELECT 1 FROM public."textbook_concept" c WHERE c."edition_id" = NEW."id" AND c."frozen" IS NULL) THEN
        RAISE EXCEPTION 'textbook: edition % has concepts that are not frozen', OLD."id" USING ERRCODE = '23514';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  IF (to_jsonb(NEW) - 'status' - 'retired_at' - 'updated_at') IS DISTINCT FROM (to_jsonb(OLD) - 'status' - 'retired_at' - 'updated_at') THEN
    RAISE EXCEPTION 'textbook: published edition % is immutable', OLD."id" USING ERRCODE = '23514';
  END IF;
  IF OLD."status" = 'published' AND NEW."status" NOT IN ('published', 'retired') THEN
    RAISE EXCEPTION 'textbook: published edition % can only be retired', OLD."id" USING ERRCODE = '23514';
  END IF;
  IF OLD."status" = 'retired' AND (NEW."status" <> 'retired' OR NEW."retired_at" IS DISTINCT FROM OLD."retired_at") THEN
    RAISE EXCEPTION 'textbook: retired edition % is final', OLD."id" USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
