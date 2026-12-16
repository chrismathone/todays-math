-- Roll back the application first. This restores the previous guards,
-- and cannot restore any textbook rows deleted while the new policy was active.
BEGIN;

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

CREATE OR REPLACE FUNCTION "textbook_guard_qr_target"()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_status TEXT;
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'textbook: QR target % is permanent', OLD."id" USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'INSERT' THEN
    SELECT e."status" INTO v_status FROM public."textbook_edition" e WHERE e."id" = NEW."edition_id" FOR NO KEY UPDATE;
    IF v_status IS DISTINCT FROM 'draft' THEN
      RAISE EXCEPTION 'textbook: QR targets are reserved only while edition % is a draft', NEW."edition_id" USING ERRCODE = '23514';
    END IF;
    IF NEW."state" <> 'reserved' OR NEW."suspended_at" IS NOT NULL THEN
      RAISE EXCEPTION 'textbook: QR target % must start reserved', NEW."id" USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
  END IF;

  IF (to_jsonb(NEW) - 'state' - 'activated_at' - 'suspended_at') IS DISTINCT FROM (to_jsonb(OLD) - 'state' - 'activated_at' - 'suspended_at') THEN
    RAISE EXCEPTION 'textbook: QR target % slug, url and target are permanent', OLD."id" USING ERRCODE = '23514';
  END IF;
  IF NEW."state" <> OLD."state" THEN
    IF OLD."state" <> 'reserved' THEN
      RAISE EXCEPTION 'textbook: QR target % state % is final', OLD."id", OLD."state" USING ERRCODE = '23514';
    END IF;
    SELECT e."status" INTO v_status FROM public."textbook_edition" e WHERE e."id" = NEW."edition_id" FOR NO KEY UPDATE;
    IF v_status IS DISTINCT FROM 'draft' THEN
      RAISE EXCEPTION 'textbook: QR target % can change state only inside publish finalize', OLD."id" USING ERRCODE = '23514';
    END IF;
  ELSIF NEW."activated_at" IS DISTINCT FROM OLD."activated_at" THEN
    RAISE EXCEPTION 'textbook: QR target % activation time is permanent', OLD."id" USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION "textbook_guard_request"()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD."operation" = 'publish' AND OLD."state" = 'done' THEN
      RAISE EXCEPTION 'textbook: finished publish request % is permanent', OLD."request_id" USING ERRCODE = '23514';
    END IF;
    RETURN OLD;
  END IF;
  IF (to_jsonb(NEW) - 'state' - 'result' - 'updated_at') IS DISTINCT FROM (to_jsonb(OLD) - 'state' - 'result' - 'updated_at') THEN
    RAISE EXCEPTION 'textbook: request % identity and body hash are immutable', OLD."request_id" USING ERRCODE = '23514';
  END IF;
  IF OLD."state" <> 'open' AND (NEW."state" <> OLD."state" OR NEW."result" IS DISTINCT FROM OLD."result") THEN
    RAISE EXCEPTION 'textbook: request % is closed', OLD."request_id" USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

DROP FUNCTION public."textbook_edition_delete_blockers"(uuid, uuid);

COMMIT;
