-- CreateTable
CREATE TABLE "lecture_video_revision" (
    "id" UUID NOT NULL,
    "lecture_id" UUID NOT NULL,
    "provider_video_id" VARCHAR(100) NOT NULL,
    "duration_ms" INTEGER NOT NULL,
    "published_at" TIMESTAMP(3) NOT NULL,
    "withdrawn_at" TIMESTAMP(3),

    CONSTRAINT "lecture_video_revision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lecture_watch_session" (
    "id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "lecture_id" UUID NOT NULL,
    "revision_id" UUID NOT NULL,
    "source" VARCHAR(20) NOT NULL,
    "edition_id" UUID,
    "qr_target_id" UUID,
    "assignment_id" UUID,
    "opened_at" TIMESTAMP(3) NOT NULL,
    "first_playing_at" TIMESTAMP(3),
    "last_received_at" TIMESTAMP(3),

    CONSTRAINT "lecture_watch_session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lecture_watch_event" (
    "session_id" UUID NOT NULL,
    "sequence" INTEGER NOT NULL,
    "received_at" TIMESTAMP(3) NOT NULL,
    "kind" VARCHAR(12) NOT NULL,
    "position_ms" INTEGER NOT NULL,
    "playback_rate" DECIMAL(4,2) NOT NULL,
    "accepted" BOOLEAN NOT NULL,
    "media_start_ms" INTEGER,
    "media_end_ms" INTEGER,
    "play_started_at" TIMESTAMP(3),
    "skip_start_ms" INTEGER,
    "skip_end_ms" INTEGER,

    CONSTRAINT "lecture_watch_event_pkey" PRIMARY KEY ("session_id","sequence")
);

-- CreateTable
CREATE TABLE "lecture_watch_summary" (
    "student_id" UUID NOT NULL,
    "revision_id" UUID NOT NULL,
    "covered_ms" INTEGER NOT NULL,
    "play_ms" BIGINT NOT NULL,
    "unverified_ms" BIGINT NOT NULL,
    "completed_at" TIMESTAMP(3),
    "first_watched_at" TIMESTAMP(3),
    "last_watched_at" TIMESTAMP(3),

    CONSTRAINT "lecture_watch_summary_pkey" PRIMARY KEY ("student_id","revision_id")
);

-- CreateIndex
CREATE INDEX "lecture_video_revision_lecture_id_published_at_idx" ON "lecture_video_revision"("lecture_id", "published_at");

-- CreateIndex
CREATE UNIQUE INDEX "lecture_video_revision_lecture_id_id_key" ON "lecture_video_revision"("lecture_id", "id");

-- CreateIndex
CREATE INDEX "lecture_watch_session_student_id_revision_id_opened_at_idx" ON "lecture_watch_session"("student_id", "revision_id", "opened_at");

-- CreateIndex
CREATE INDEX "lecture_watch_session_lecture_id_revision_id_idx" ON "lecture_watch_session"("lecture_id", "revision_id");

-- CreateIndex
CREATE INDEX "lecture_watch_session_edition_id_idx" ON "lecture_watch_session"("edition_id");

-- CreateIndex
CREATE INDEX "lecture_watch_session_qr_target_id_idx" ON "lecture_watch_session"("qr_target_id");

-- CreateIndex
CREATE INDEX "lecture_watch_session_assignment_id_idx" ON "lecture_watch_session"("assignment_id");

-- CreateIndex
CREATE INDEX "lecture_watch_event_received_at_idx" ON "lecture_watch_event"("received_at");

-- CreateIndex
CREATE INDEX "lecture_watch_summary_revision_id_completed_at_idx" ON "lecture_watch_summary"("revision_id", "completed_at");

-- AddForeignKey
ALTER TABLE "lecture_video_revision" ADD CONSTRAINT "lecture_video_revision_lecture_id_fkey" FOREIGN KEY ("lecture_id") REFERENCES "concept_lecture"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lecture_watch_session" ADD CONSTRAINT "lecture_watch_session_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lecture_watch_session" ADD CONSTRAINT "lecture_watch_session_lecture_id_revision_id_fkey" FOREIGN KEY ("lecture_id", "revision_id") REFERENCES "lecture_video_revision"("lecture_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lecture_watch_session" ADD CONSTRAINT "lecture_watch_session_edition_id_fkey" FOREIGN KEY ("edition_id") REFERENCES "textbook_edition"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lecture_watch_session" ADD CONSTRAINT "lecture_watch_session_qr_target_id_fkey" FOREIGN KEY ("qr_target_id") REFERENCES "textbook_qr_target"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lecture_watch_session" ADD CONSTRAINT "lecture_watch_session_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "textbook_assignment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lecture_watch_event" ADD CONSTRAINT "lecture_watch_event_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "lecture_watch_session"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lecture_watch_summary" ADD CONSTRAINT "lecture_watch_summary_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lecture_watch_summary" ADD CONSTRAINT "lecture_watch_summary_revision_id_fkey" FOREIGN KEY ("revision_id") REFERENCES "lecture_video_revision"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- 판정에 쓰는 값은 비어 있거나 범위를 벗어나지 않는다.
ALTER TABLE "lecture_video_revision"
  ADD CONSTRAINT "lecture_video_revision_values_check" CHECK (
    "duration_ms" > 0 AND btrim("provider_video_id") <> ''
    AND ("withdrawn_at" IS NULL OR "withdrawn_at" >= "published_at")
  );

ALTER TABLE "lecture_watch_session"
  ADD CONSTRAINT "lecture_watch_session_source_check" CHECK (
    "source" IN ('textbook_concept_qr', 'textbook_problem_qr')
    OR ("source" IN ('list', 'student_srs')
      AND "edition_id" IS NULL AND "qr_target_id" IS NULL AND "assignment_id" IS NULL)
  ),
  ADD CONSTRAINT "lecture_watch_session_times_check" CHECK (
    ("last_received_at" IS NULL OR "last_received_at" >= "opened_at")
    AND ("first_playing_at" IS NULL OR (
      "last_received_at" IS NOT NULL
      AND "first_playing_at" BETWEEN "opened_at" AND "last_received_at"
    ))
  );

ALTER TABLE "lecture_watch_event"
  ADD CONSTRAINT "lecture_watch_event_values_check" CHECK (
    "sequence" >= 1 AND "position_ms" >= 0
    AND "playback_rate" > 0 AND "playback_rate" <= 2
    AND "kind" IN ('playing', 'heartbeat', 'paused', 'ended', 'hidden', 'buffering', 'error', 'rate', 'seek')
  ),
  ADD CONSTRAINT "lecture_watch_event_observation_check" CHECK (
    (("media_start_ms" IS NULL AND "media_end_ms" IS NULL)
      OR ("media_start_ms" IS NOT NULL AND "media_end_ms" IS NOT NULL
        AND "media_start_ms" >= 0 AND "media_end_ms" > "media_start_ms"
        AND "play_started_at" IS NOT NULL))
    AND ("play_started_at" IS NULL OR "play_started_at" < "received_at")
    AND (("skip_start_ms" IS NULL AND "skip_end_ms" IS NULL)
      OR ("skip_start_ms" IS NOT NULL AND "skip_end_ms" IS NOT NULL
        AND "skip_start_ms" >= 0 AND "skip_end_ms" > "skip_start_ms" AND NOT "accepted"))
    AND ("accepted"
      OR (NOT "accepted" AND "media_start_ms" IS NULL AND "play_started_at" IS NULL))
  );

ALTER TABLE "lecture_watch_summary"
  ADD CONSTRAINT "lecture_watch_summary_values_check" CHECK (
    "covered_ms" >= 0 AND "play_ms" >= 0 AND "unverified_ms" >= 0
    AND (("first_watched_at" IS NULL AND "last_watched_at" IS NULL)
      OR ("first_watched_at" IS NOT NULL AND "last_watched_at" IS NOT NULL
        AND "first_watched_at" <= "last_watched_at"))
    AND ("completed_at" IS NULL OR ("first_watched_at" IS NOT NULL
      AND "completed_at" BETWEEN "first_watched_at" AND "last_watched_at"))
  );

DO $$
DECLARE
  r text;
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['lecture_video_revision', 'lecture_watch_session', 'lecture_watch_event', 'lecture_watch_summary'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE %I FROM PUBLIC', t);
    FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
      IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
        EXECUTE format('REVOKE ALL ON TABLE %I FROM %I', t, r);
      END IF;
    END LOOP;
  END LOOP;
END $$;
