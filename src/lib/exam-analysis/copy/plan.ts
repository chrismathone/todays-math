/**
 * 대상에 쓰는 계획 — 같은 id 가 없으면 넣고, 있으면 글을 견준다. 글이 다르면 덮어쓰지 않고 멈춘다(충돌).
 * 넣기는 행 묶음 하나를 JSON 글 하나로 보내 `(r->>'칸')::"형"` 으로 푼다 — 파라미터는 글 하나뿐이라
 * Prisma 가 보내는 형에 기대지 않는다. 형은 대상 DB 의 칸 정보(udt)를 그대로 쓰고, 길이 · 자릿수(typmod)는
 * 붙이지 않는다 — `::varchar(20)` 은 넘치는 글을 소리 없이 자르지만, 칸에 넣을 때는 오류가 난다.
 */
import { quoteIdent, type ColumnInfo } from "./tables";
import type { CopySql, Row } from "./sql";

export interface TablePlan {
  readonly table: string;
  readonly expected: number;
  readonly insert: Row[];
  /** 같은 글로 이미 있는 id */
  readonly already: string[];
  /** 같은 id 인데 글이 다른 것 — 칸 이름만 */
  readonly conflicts: { id: string; columns: string[] }[];
}

export function planTable(
  table: string,
  expected: readonly Row[],
  existing: readonly Row[],
): TablePlan {
  const byId = new Map(existing.map((row) => [row.id!, row]));
  const insert: Row[] = [];
  const already: string[] = [];
  const conflicts: { id: string; columns: string[] }[] = [];
  for (const row of expected) {
    const found = byId.get(row.id!);
    if (!found) {
      insert.push(row);
      continue;
    }
    const columns = Object.keys(row).filter((c) => row[c] !== found[c]);
    if (columns.length) conflicts.push({ id: row.id!, columns });
    else already.push(row.id!);
  }
  return { table, expected: expected.length, insert, already, conflicts };
}

/** 보낼 글 크기로 묶는다 — 한 줄이 상한보다 커도 그 줄 하나로 한 묶음 */
export function batches(rows: readonly Row[], maxChars = 2_000_000): Row[][] {
  const out: Row[][] = [];
  let current: Row[] = [];
  let size = 0;
  for (const row of rows) {
    const length = JSON.stringify(row).length;
    if (current.length && size + length > maxChars) {
      out.push(current);
      current = [];
      size = 0;
    }
    current.push(row);
    size += length;
  }
  if (current.length) out.push(current);
  return out;
}

export async function targetColumns(
  sql: CopySql,
  table: string,
): Promise<ColumnInfo[]> {
  return sql.query<ColumnInfo>(
    `SELECT table_name AS "table", column_name AS "column", udt_name AS udt
       FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = $1::text
      ORDER BY ordinal_position`,
    [table],
  );
}

export async function insertRows(
  sql: CopySql,
  table: string,
  columns: readonly ColumnInfo[],
  rows: readonly Row[],
): Promise<number> {
  const names = columns.map((c) => quoteIdent(c.column)).join(", ");
  const values = columns
    .map((c) => `(r->>'${c.column}')::${quoteIdent(c.udt)}`)
    .join(", ");
  let total = 0;
  for (const batch of batches(rows)) {
    const payload = JSON.stringify(
      batch.map((row) =>
        Object.fromEntries(
          columns.map((c) => [c.column, row[c.column] ?? null]),
        ),
      ),
    );
    const n = await sql.execute(
      `INSERT INTO ${quoteIdent(table)} (${names}) SELECT ${values} FROM jsonb_array_elements($1::text::jsonb) AS r`,
      [payload],
    );
    if (n !== batch.length)
      throw new Error(
        `${table}: ${batch.length}줄을 넣으려 했는데 ${n}줄이 들어갔다 — 멈춘다`,
      );
    total += n;
  }
  return total;
}

/** 칸마다 `::text` 로 읽는다 — 원본 · 대상이 같은 글 꼴(setTextFormat)이어야 견줄 수 있다 */
export function textSelectList(columns: readonly string[]): string {
  return columns
    .map((c) => `${quoteIdent(c)}::text AS ${quoteIdent(c)}`)
    .join(", ");
}

export async function readRowsByIds(
  sql: CopySql,
  table: string,
  columns: readonly string[],
  ids: readonly string[],
): Promise<Row[]> {
  const out: Row[] = [];
  for (let i = 0; i < ids.length; i += 1000) {
    const chunk = ids.slice(i, i + 1000);
    out.push(
      ...(await sql.query<Row>(
        `SELECT ${textSelectList(columns)} FROM ${quoteIdent(table)} WHERE "id" = ANY($1::text[]) ORDER BY "id"`,
        [chunk],
      )),
    );
  }
  return out;
}
