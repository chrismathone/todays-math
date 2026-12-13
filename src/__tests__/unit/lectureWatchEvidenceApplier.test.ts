import { afterAll, beforeAll, expect, it } from "vitest";
import { migrate } from "../../../scripts/qa/apply-lecture-watch-evidence-migration";
import { bindPrismaPglite, prismaPgParameter } from "../helpers/prismaPglite";
import {
  migrationDirs,
  openTextbookDb,
  seedWorld,
  type Db,
} from "../helpers/textbookPglite";

const target = "20261213210000_lecture_watch_evidence";
let db: Db;

beforeAll(async () => {
  const dirs = migrationDirs();
  const index = dirs.indexOf(target);
  if (index < 1) throw new Error("시청 증빙 마이그레이션을 찾을 수 없습니다.");
  db = await openTextbookDb({ until: dirs[index - 1] });
  await seedWorld(db);
  // PGlite 하네스는 DDL 사슬만 실행한다. 적용기가 쓰는 Prisma 메타데이터 표를 준비한다.
  await db.exec(`CREATE TABLE public._prisma_migrations (
    id varchar(36) PRIMARY KEY, checksum varchar(64) NOT NULL, finished_at timestamptz,
    migration_name varchar(255) NOT NULL, logs text, rolled_back_at timestamptz,
    started_at timestamptz NOT NULL DEFAULT now(), applied_steps_count integer NOT NULL DEFAULT 0
  )`);
}, 60_000);

afterAll(async () => {
  await db?.close();
});

function run(revert = false, rollback?: Error) {
  return db.transaction(async (tx) => {
    const result = await migrate(
      {
        query: bindPrismaPglite(tx).query,
        execute: async (statement, values = []) => {
          const params = values.map(prismaPgParameter);
          const result = await tx.query(
            statement,
            params.map(({ value }) => value),
            {
              paramTypes: params.map(({ oid }) => oid),
            },
          );
          return result.affectedRows ?? 0;
        },
      },
      revert,
    );
    if (rollback) throw rollback;
    return result;
  });
}

it("드라이런 롤백, 적용, 재실행, 빈 표 되돌리기를 확인한다", async () => {
  const rollback = new Error("드라이런 롤백 시험");
  await expect(run(false, rollback)).rejects.toBe(rollback);
  await expect(run(true)).resolves.toContain("되돌릴 표와 이력 없음");
  await expect(run()).resolves.toContain("빈 시청 증빙 표 네 개");
  await expect(run()).resolves.toContain("이미 적용됨");
  await expect(run(true)).resolves.toContain("이력을 되돌림");
  await expect(run(true)).resolves.toContain("되돌릴 표와 이력 없음");
});

it("이력 없는 표, 권한 불일치, 데이터가 있는 상태에서 되돌리기를 거절한다", async () => {
  await db.exec("CREATE TABLE lecture_watch_event (id integer)");
  await expect(run()).rejects.toThrow("표와 완료 이력");
  await db.exec("DROP TABLE lecture_watch_event");
  await run();
  await db.exec("GRANT SELECT (sequence) ON lecture_watch_event TO PUBLIC");
  await expect(run()).rejects.toThrow("RLS·브라우저 권한");
  await db.exec("REVOKE SELECT (sequence) ON lecture_watch_event FROM PUBLIC");
  await db.exec(`WITH lecture AS (
    INSERT INTO concept_lecture (id, unit_id, title, updated_at)
    SELECT gen_random_uuid(), id, '시험 강의', now() FROM unit LIMIT 1 RETURNING id
  )
  INSERT INTO lecture_video_revision (id, lecture_id, provider_video_id, duration_ms, published_at)
  SELECT gen_random_uuid(), id, '시험 영상', 1000, now() FROM lecture`);
  await expect(run(true)).rejects.toThrow("lecture_video_revision에 행이 있어");
  await expect(run()).resolves.toContain("이미 적용됨");
});
