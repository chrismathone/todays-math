import { Prisma } from "@prisma/client";

export const lockWatchStudentLecture = (studentId: string, lectureId: string) =>
  Prisma.sql`SELECT pg_advisory_xact_lock(hashtextextended(${`lecture-watch:${studentId}:${lectureId}`}::text, 0))::text`;

export const lockWatchLectureForOpen = (id: string) =>
  Prisma.sql`SELECT id::text FROM concept_lecture WHERE id = ${id}::uuid FOR UPDATE`;

export const lockWatchLectureForEvent = (id: string) =>
  Prisma.sql`SELECT id::text FROM concept_lecture WHERE id = ${id}::uuid FOR SHARE`;

export const lockWatchSession = (id: string) =>
  Prisma.sql`SELECT id::text FROM lecture_watch_session WHERE id = ${id}::uuid FOR UPDATE`;

const utcTimestamp = (date: Date) => date.toISOString().slice(0, -1);

export const deleteExpiredWatchEvents = (cutoff: Date) =>
  Prisma.sql`DELETE FROM lecture_watch_event WHERE received_at < ${utcTimestamp(cutoff)}::timestamp`;

export const deleteExpiredWatchSessions = (cutoff: Date) =>
  Prisma.sql`DELETE FROM lecture_watch_session
    WHERE coalesce(last_received_at, opened_at) < ${utcTimestamp(cutoff)}::timestamp`;

export const deleteExpiredWatchSummaries = (cutoff: Date) =>
  Prisma.sql`DELETE FROM lecture_watch_summary summary
    WHERE summary.last_watched_at < ${utcTimestamp(cutoff)}::timestamp
       OR (summary.last_watched_at IS NULL AND NOT EXISTS (
         SELECT 1 FROM lecture_watch_session session
         WHERE session.student_id = summary.student_id AND session.revision_id = summary.revision_id
       ))`;
