/**
 * 지문 문항 은행 — 표 읽기 · 쓰기. 표는 `prisma/migrations/20261225120000_english_reading_bank/migration.sql`.
 *
 * 판은 고치지 않는다 — 내용이 다르면 판을 하나 올리고 옛 판은 남긴다. 거둔 지문은 새 과제에 담지 못하고, 이미 낸 과제는 얼린 묶음으로 푼다.
 * 🔴 모든 SQL 매개변수에 형을 적는다(교훈 2026-11-25). 표가 없을 때의 503 은 부르는 쪽의 연결(`practiceDatabaseError` ·
 * `readingDatabaseError`)이 정한다.
 */
import { readingPassageSha256, readingUnitId, readingUnitSha256 } from "./ids";
import { readingBankUnitSchema, type ReadingBankUnit } from "./unit";

export interface ReadingBankSql {
  query<T extends object>(
    sql: string,
    values?: readonly unknown[],
  ): Promise<T[]>;
}

export interface StoredReadingUnit {
  id: string;
  version: number;
  unit: ReadingBankUnit;
  /** 지금 판을 실은 때 */
  updatedAt: string;
}
interface UnitRow {
  id: string;
  version: number;
  document: unknown;
  updated_at: string;
}
const CURRENT = `SELECT u.id::text AS id, u.current_version AS version, v.document,
    to_char(u.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS updated_at
  FROM english_reading_bank_unit u
  JOIN english_reading_bank_unit_version v ON v.unit_id = u.id AND v.version = u.current_version`;

/** 지금 판 — 거둔 지문과 없는 번호는 null. 지금 꼴로 읽히지 않으면 `unit` 이 null */
export async function readCurrentReadingUnit(
  db: ReadingBankSql,
  id: string,
): Promise<
  StoredReadingUnit | (Omit<StoredReadingUnit, "unit"> & { unit: null }) | null
> {
  const [row] = await db.query<UnitRow>(
    `${CURRENT} WHERE u.id = $1::uuid AND u.retired_at IS NULL`,
    [id],
  );
  if (!row) return null;
  return {
    id: row.id,
    version: Number(row.version),
    unit: readingBankUnitSchema.safeParse(row.document).data ?? null,
    updatedAt: row.updated_at,
  };
}

/** 과제에 담을 지문들의 지금 판 — 거둔 것 · 없는 것 · 읽히지 않는 것은 빠진다 */
export async function readCurrentReadingUnits(
  db: ReadingBankSql,
  ids: readonly string[],
): Promise<StoredReadingUnit[]> {
  if (!ids.length) return [];
  const rows = await db.query<UnitRow>(
    `${CURRENT} WHERE u.id = ANY($1::uuid[]) AND u.retired_at IS NULL`,
    [[...ids]],
  );
  return rows.flatMap((row) => {
    const unit = readingBankUnitSchema.safeParse(row.document);
    return unit.success
      ? [
          {
            id: row.id,
            version: Number(row.version),
            unit: unit.data,
            updatedAt: row.updated_at,
          },
        ]
      : [];
  });
}

// ── 쓰기(싣기 도구) ─────────────────────────────────────────────────────

export interface ReadingUnitState {
  version: number;
  contentSha256: string;
  retired: boolean;
}
export type ReadingUnitOutcome =
  "created" | "new_version" | "unchanged" | "reopened";

/** 지금 실린 판과 그 내용의 지문 — 없으면 null */
export async function readReadingUnitState(
  db: ReadingBankSql,
  id: string,
  lock = false,
): Promise<ReadingUnitState | null> {
  const [row] = await db.query<{
    version: number;
    sha: string;
    retired: boolean;
  }>(
    `SELECT u.current_version AS version, v.content_sha256 AS sha, u.retired_at IS NOT NULL AS retired
     FROM english_reading_bank_unit u
     JOIN english_reading_bank_unit_version v ON v.unit_id = u.id AND v.version = u.current_version
     WHERE u.id = $1::uuid${lock ? " FOR UPDATE OF u" : ""}`,
    [id],
  );
  return row
    ? {
        version: Number(row.version),
        contentSha256: row.sha,
        retired: row.retired,
      }
    : null;
}

/** 실으면 어떻게 되나 — 계획과 쓰기가 같은 판정을 쓴다 */
export function readingUnitOutcome(
  unit: ReadingBankUnit,
  state: ReadingUnitState | null,
): ReadingUnitOutcome {
  if (!state) return "created";
  if (state.contentSha256 !== readingUnitSha256(unit)) return "new_version";
  return state.retired ? "reopened" : "unchanged";
}

/** 지문 하나를 싣는다(🔴 거래 안에서 부른다 — 지금 판의 외래 열쇠는 거래 끝에 잰다). 거둔 지문을 다시 실으면 도로 열린다 */
export async function putReadingUnit(
  tx: ReadingBankSql,
  raw: ReadingBankUnit,
  by: { importedAt: string; importedBy: string },
): Promise<{ id: string; outcome: ReadingUnitOutcome; version: number }> {
  const unit = readingBankUnitSchema.parse(raw);
  const { id: name, grade } = unit.slot;
  const id = readingUnitId(name);
  const state = await readReadingUnitState(tx, id, true);
  const outcome = readingUnitOutcome(unit, state);
  if (outcome === "unchanged") return { id, outcome, version: state!.version };
  const version =
    outcome === "reopened" ? state!.version : (state?.version ?? 0) + 1;
  await tx.query(
    `INSERT INTO english_reading_bank_unit(id, name, grade, passage_key, current_version, created_at, updated_at)
     VALUES ($1::uuid, $2::text, $3::text, $4::text, $5::int, $6::timestamptz, $6::timestamptz)
     ON CONFLICT (id) DO UPDATE SET grade = EXCLUDED.grade, passage_key = EXCLUDED.passage_key,
       current_version = EXCLUDED.current_version, retired_at = NULL, updated_at = EXCLUDED.updated_at`,
    [id, name, grade, readingPassageSha256(unit), version, by.importedAt],
  );
  if (outcome !== "reopened")
    await tx.query(
      `INSERT INTO english_reading_bank_unit_version(unit_id, version, document, content_sha256, imported_at, imported_by)
       VALUES ($1::uuid, $2::int, $3::jsonb, $4::text, $5::timestamptz, $6::uuid)`,
      [
        id,
        version,
        JSON.stringify(unit),
        readingUnitSha256(unit),
        by.importedAt,
        by.importedBy,
      ],
    );
  return { id, outcome, version };
}

/** 거둔다 — 거둔 지문의 번호. 실린 적이 없거나 이미 거뒀으면 null */
export async function retireReadingUnit(
  db: ReadingBankSql,
  name: string,
  now: string,
): Promise<string | null> {
  const [row] = await db.query<{ id: string }>(
    `UPDATE english_reading_bank_unit SET retired_at = $2::timestamptz, updated_at = $2::timestamptz
     WHERE id = $1::uuid AND retired_at IS NULL RETURNING id::text AS id`,
    [readingUnitId(name), now],
  );
  return row?.id ?? null;
}
