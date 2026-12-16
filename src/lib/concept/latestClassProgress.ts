import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

/** Same per-class LIMIT/order as /api/progress, in one database round trip. */
export function latestClassProgressSql(classIds: readonly string[]) {
  return Prisma.sql`/* concept-board-latest-progress */
    SELECT c.id::text AS "classId", p.unit_id::text AS "unitId",
      to_char(p.recorded_at, 'YYYY-MM-DD') AS "recordedAt"
    FROM jsonb_array_elements_text(${JSON.stringify(classIds)}::jsonb)
      WITH ORDINALITY AS c(id, position)
    CROSS JOIN LATERAL (
      SELECT unit_id, recorded_at FROM progress
      WHERE class_id = c.id::uuid AND student_id IS NULL AND retired_at IS NULL
      ORDER BY recorded_at DESC, created_at DESC LIMIT 1
    ) p
    ORDER BY c.position`;
}

export type LatestClassProgress = {
  classId: string;
  unitId: string;
  recordedAt: string;
};

export async function loadLatestClassProgress(classIds: readonly string[]) {
  return classIds.length
    ? db.$queryRaw<LatestClassProgress[]>(latestClassProgressSql(classIds))
    : [];
}

type DistinctClassProgress = {
  id: string;
  unitId: string;
  title: string;
  recordedDate: string;
};

/** Keep the newest record for each class day and unit before taking six. */
export function recentDistinctClassProgressSql(classId: string) {
  return Prisma.sql`/* teacher-watch-recent-progress */
    WITH distinct_progress AS (
      SELECT DISTINCT ON (recorded_at, unit_id) id, unit_id, recorded_at, created_at
      FROM progress
      WHERE class_id = ${classId}::uuid AND student_id IS NULL AND retired_at IS NULL
      ORDER BY recorded_at DESC, unit_id, created_at DESC, id DESC
    )
    SELECT p.id::text AS id, p.unit_id::text AS "unitId", u.section AS title,
      to_char(p.recorded_at, 'YYYY-MM-DD') AS "recordedDate"
    FROM (
      SELECT * FROM distinct_progress
      ORDER BY recorded_at DESC, created_at DESC, id DESC
      LIMIT 6
    ) p
    JOIN unit u ON u.id = p.unit_id
    ORDER BY p.recorded_at DESC, p.created_at DESC, p.id DESC`;
}

export function loadRecentDistinctClassProgress(classId: string) {
  return db.$queryRaw<DistinctClassProgress[]>(
    recentDistinctClassProgressSql(classId),
  );
}
