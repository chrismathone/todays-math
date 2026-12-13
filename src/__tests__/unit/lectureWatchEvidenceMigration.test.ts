import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bindPrismaPglite } from "../helpers/prismaPglite";
import {
  openTextbookDb,
  seedWorld,
  uuid,
  type Db,
} from "../helpers/textbookPglite";

const migration = "20261213210000_lecture_watch_evidence";
const now = "2026-12-13T10:00:00.000";
const lecture = uuid();
const anotherLecture = uuid();
const revision = uuid();
const session = uuid();
let db: Db;
let sql: ReturnType<typeof bindPrismaPglite>;
let student: string;

const insertEvent = `INSERT INTO lecture_watch_event
  (session_id, sequence, received_at, kind, position_ms, playback_rate, accepted)
  VALUES ($1::uuid, $2::int, $3::timestamp, 'heartbeat', 0, 2, false)`;
const insertSession = `INSERT INTO lecture_watch_session
  (id, student_id, lecture_id, revision_id, source, opened_at)
  VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5, $6::timestamp)`;

beforeAll(async () => {
  db = await openTextbookDb({ until: migration });
  sql = bindPrismaPglite(db);
  const world = await seedWorld(db);
  student = world.studentA;
  await sql.query(
    `INSERT INTO concept_lecture (id, unit_id, title, updated_at)
    VALUES ($1::uuid, $3::uuid, '강의', $4::timestamp), ($2::uuid, $3::uuid, '다른 강의', $4::timestamp)`,
    [lecture, anotherLecture, world.unitId, now],
  );
  await sql.query(
    `INSERT INTO lecture_video_revision
    (id, lecture_id, provider_video_id, duration_ms, published_at)
    VALUES ($1::uuid, $2::uuid, '영상', 10000, $3::timestamp)`,
    [revision, lecture, now],
  );
  await sql.query(insertSession, [
    session,
    student,
    lecture,
    revision,
    "list",
    now,
  ]);
}, 60_000);

afterAll(async () => {
  await db?.close();
});

describe("시청 증빙 표 제약", () => {
  it("세션 안에서 순번 중복을 막는다", async () => {
    await sql.query(insertEvent, [session, 1, now]);
    await expect(
      sql.query(insertEvent, [session, 1, now]),
    ).rejects.toMatchObject({ code: "23505" });
  });

  it("존재하지 않는 세션과 강의가 다른 판본을 막는다", async () => {
    await expect(
      sql.query(insertEvent, [uuid(), 1, now]),
    ).rejects.toMatchObject({ code: "23503" });
    await expect(
      sql.query(insertSession, [
        uuid(),
        student,
        anotherLecture,
        revision,
        "list",
        now,
      ]),
    ).rejects.toMatchObject({
      code: "23503",
      constraint: "lecture_watch_session_lecture_id_revision_id_fkey",
    });
  });

  it("0 순번과 알 수 없는 출처를 막는다", async () => {
    await expect(
      sql.query(insertEvent, [session, 0, now]),
    ).rejects.toMatchObject({
      code: "23514",
      constraint: "lecture_watch_event_values_check",
    });
    await expect(
      sql.query(insertSession, [
        uuid(),
        student,
        lecture,
        revision,
        "unknown",
        now,
      ]),
    ).rejects.toMatchObject({
      code: "23514",
      constraint: "lecture_watch_session_source_check",
    });
  });

  it("영상 구간 끝만 비어 있는 행을 막는다", async () => {
    await expect(
      sql.query(
        `INSERT INTO lecture_watch_event
      (session_id, sequence, received_at, kind, position_ms, playback_rate, accepted, media_start_ms, play_started_at)
      VALUES ($1::uuid, 2, $2::timestamp, 'heartbeat', 10, 2, true, 0, $2::timestamp - interval '1 second')`,
        [session, now],
      ),
    ).rejects.toMatchObject({
      code: "23514",
      constraint: "lecture_watch_event_observation_check",
    });
  });

  it.each([
    ["시작만 있음", 100, null, false],
    ["끝만 있음", null, 200, false],
    ["시작과 끝이 같음", 100, 100, false],
    ["시작이 끝보다 큼", 200, 100, false],
    ["인정 사건에 건너뛴 구간이 있음", 100, 200, true],
  ])(
    "미확인 구간 제약으로 막는다 (%s)",
    async (_label, start, end, accepted) => {
      await expect(
        sql.query(
          `INSERT INTO lecture_watch_event
      (session_id, sequence, received_at, kind, position_ms, playback_rate, accepted, skip_start_ms, skip_end_ms)
      VALUES ($1::uuid, 3, $2::timestamp, 'seek', 200, 2, $3::boolean, $4::int, $5::int)`,
          [session, now, accepted, start, end],
        ),
      ).rejects.toMatchObject({
        code: "23514",
        constraint: "lecture_watch_event_observation_check",
      });
    },
  );

  it("인정하지 않은 사건에는 건너뛴 구간을 저장한다", async () => {
    await sql.query(
      `INSERT INTO lecture_watch_event
      (session_id, sequence, received_at, kind, position_ms, playback_rate, accepted, skip_start_ms, skip_end_ms)
      VALUES ($1::uuid, 4, $2::timestamp, 'seek', 200, 2, false, 100, 200)`,
      [session, now],
    );
  });

  it("네 표 모두 RLS를 켜고 브라우저 권한을 회수한다", async () => {
    expect(
      await sql.query(`SELECT relrowsecurity AS rls,
      has_table_privilege('anon', oid, 'SELECT,INSERT,UPDATE,DELETE') AS anon,
      has_table_privilege('authenticated', oid, 'SELECT,INSERT,UPDATE,DELETE') AS authenticated
      FROM pg_class WHERE relname IN
      ('lecture_video_revision', 'lecture_watch_session', 'lecture_watch_event', 'lecture_watch_summary')`),
    ).toEqual(
      Array.from({ length: 4 }, () => ({
        rls: true,
        anon: false,
        authenticated: false,
      })),
    );
  });
});
