import { afterAll, beforeAll, expect, it } from "vitest";
import { bindPrismaPglite } from "../helpers/prismaPglite";
import {
  openTextbookDb,
  seedWorld,
  uuid,
  type Db,
} from "../helpers/textbookPglite";
import {
  deleteExpiredWatchEvents,
  deleteExpiredWatchSessions,
  deleteExpiredWatchSummaries,
  lockWatchLectureForEvent,
  lockWatchLectureForOpen,
  lockWatchSession,
  lockWatchStudentLecture,
} from "@/lib/learn/watchEvidenceSql";

let db: Db;
beforeAll(async () => {
  db = await openTextbookDb({
    until: "20261213220000_lecture_watch_summary_intervals",
  });
}, 60_000);
afterAll(async () => {
  await db?.close();
});

it("Prisma 6 파라미터 형으로 PostgreSQL 잠금과 사건·세션·요약 파기 경계를 검증한다", async () => {
  const { unitId, studentA } = await seedWorld(db);
  const sql = bindPrismaPglite(db);
  const lecture = uuid();
  const revision = uuid();
  const recentRevision = uuid();
  const expired = uuid();
  const boundary = uuid();
  await sql.query(
    `INSERT INTO concept_lecture (id, unit_id, title, updated_at)
    VALUES ($1::uuid, $2::uuid, '강의', now())`,
    [lecture, unitId],
  );
  await sql.query(
    `INSERT INTO lecture_video_revision (id, lecture_id, provider_video_id, duration_ms, published_at)
    VALUES ($1::uuid, $3::uuid, '영상', 1000, now()), ($2::uuid, $3::uuid, '영상', 1000, now())`,
    [revision, recentRevision, lecture],
  );
  const eventCutoff = new Date("2026-09-14T12:00:00Z");
  const summaryCutoff = new Date("2025-12-13T12:00:00Z");
  await sql.query(
    `INSERT INTO lecture_watch_session (id, student_id, lecture_id, revision_id, source, opened_at, last_received_at)
    VALUES ($1::uuid, $3::uuid, $4::uuid, $5::uuid, 'list', $6::timestamp - interval '1 day', $6::timestamp - interval '1 millisecond'),
           ($2::uuid, $3::uuid, $4::uuid, $5::uuid, 'list', $6::timestamp - interval '1 day', $6::timestamp)`,
    [
      expired,
      boundary,
      studentA,
      lecture,
      revision,
      eventCutoff.toISOString().slice(0, -1),
    ],
  );
  await sql.query(
    `INSERT INTO lecture_watch_event (session_id, sequence, received_at, kind, position_ms, playback_rate, accepted)
    SELECT id, 1, last_received_at, 'playing', 0, 1, false FROM lecture_watch_session
    WHERE id IN ($1::uuid, $2::uuid)`,
    [expired, boundary],
  );
  await sql.query(
    `INSERT INTO lecture_watch_summary
    (student_id, revision_id, covered_ms, play_ms, unverified_ms, first_watched_at, last_watched_at)
    VALUES ($1::uuid, $2::uuid, 0, 0, 0, $4::timestamp - interval '1 day', $4::timestamp - interval '1 millisecond'),
           ($1::uuid, $3::uuid, 0, 0, 0, $4::timestamp - interval '1 day', $4::timestamp)`,
    [
      studentA,
      revision,
      recentRevision,
      summaryCutoff.toISOString().slice(0, -1),
    ],
  );

  await db.transaction(async (tx) => {
    const { query } = bindPrismaPglite(tx);
    const advisory = lockWatchStudentLecture(studentA, lecture);
    await expect(query(advisory.text, advisory.values)).resolves.toHaveLength(
      1,
    );
    await expect(
      query("SELECT pg_advisory_xact_lock(hashtextextended($1::text, 0))", [
        "다른 열쇠",
      ]),
    ).rejects.toThrow("void");
    for (const [statement, id] of [
      [lockWatchLectureForEvent(lecture), lecture],
      [lockWatchSession(boundary), boundary],
      [lockWatchLectureForOpen(lecture), lecture],
    ] as const)
      await expect(query(statement.text, statement.values)).resolves.toEqual([
        { id },
      ]);

    for (const [statement, column, id] of [
      [deleteExpiredWatchEvents(eventCutoff), "session_id", expired],
      [deleteExpiredWatchSessions(eventCutoff), "id", expired],
      [deleteExpiredWatchSummaries(summaryCutoff), "revision_id", revision],
    ] as const)
      await expect(
        query(
          `${statement.text} RETURNING ${column}::text AS id`,
          statement.values,
        ),
      ).resolves.toEqual([{ id }]);
  });
  await expect(
    sql.query("SELECT id::text FROM lecture_watch_session"),
  ).resolves.toEqual([{ id: boundary }]);
  await expect(
    sql.query("SELECT session_id::text AS id FROM lecture_watch_event"),
  ).resolves.toEqual([{ id: boundary }]);
  await expect(
    sql.query("SELECT revision_id::text AS id FROM lecture_watch_summary"),
  ).resolves.toEqual([{ id: recentRevision }]);
});
