/**
 * 은행 시험지 — 범위의 수 · 후보 · 자동 구성 · 저장한 판 되읽기. 계약은 `englishBankSheet.contract.ts`.
 *
 * 은행은 서비스 전체의 것이라 모두 같은 문항을 본다. 사람마다 다른 것은 «최근 낸 지문»뿐이고, 그것은 보는 사람 자신의 시험지와
 * 과제에서만 읽는다(🔴 남이 무엇을 냈는지는 수로도 새지 않는다).
 * 🔴 모든 SQL 매개변수에 형을 적는다(교훈 2026-11-25).
 */
import { randomInt } from "node:crypto";

import {
  bankScopeId,
  bankScopeOf,
  ENGLISH_BANK_RECENT_DAYS,
  ENGLISH_BANK_SET_SCOPE,
  ENGLISH_BANK_SHEET_BUILDER,
  type EnglishBankSheetCandidates,
  type EnglishBankSheetCompose,
  type EnglishBankSheetItem,
  type EnglishBankSheetItems,
  type EnglishBankSheetRef,
  type EnglishBankSheetResolve,
  type EnglishBankSheetScopesQuery,
  type EnglishBankSheetTier,
  type EnglishBankSheetUnit,
} from "@/contracts/englishBankSheet.contract";
import { ENGLISH_ITEM_DIFFICULTY_LABELS } from "@/contracts/englishItem.contract";
import type { EnglishBankType } from "@/contracts/englishReadingBank.contract";

import { seeded } from "../passage-engine/random";
import { typeSpec } from "../passage-engine/types";
import { composeBankSheet, type SheetCandidate } from "./sheetCompose";
import type { ReadingBankSql } from "./store";
import { readingBankUnitSchema } from "./unit";

/** 저장한 시험지의 문항이 은행에 없다 — 번호가 틀렸거나 읽히지 않는 판이다 */
export class BankSheetMissing extends Error {}

class Params {
  readonly values: unknown[] = [];
  add(value: unknown, type: string): string {
    this.values.push(value);
    return `$${this.values.length}::${type}`;
  }
}

interface Recent {
  recent: boolean;
  sheetId: string | null;
}

/** 지금 낼 수 있는 문항(`pool`) — `recent` 면 보는 사람이 최근 낸 지문을 뺀다 */
function pool(p: Params, viewerId: string, { recent, sheetId }: Recent) {
  const me = recent ? p.add(viewerId, "uuid") : "";
  const days = recent ? p.add(ENGLISH_BANK_RECENT_DAYS, "int") : "";
  const used = recent
    ? `used AS MATERIALIZED (
    SELECT DISTINCT r.passage_key FROM english_reading_bank_unit r WHERE r.id::text IN (
      SELECT x.value->>'unitId' FROM workspace_document d
        CROSS JOIN LATERAL jsonb_array_elements(
          CASE WHEN jsonb_typeof(d.payload->'problems') = 'array' THEN d.payload->'problems' ELSE '[]'::jsonb END) AS x(value)
      WHERE d.user_id = ${me} AND d.kind = 'englishDraft' AND d.payload->>'builder' = ${p.add(ENGLISH_BANK_SHEET_BUILDER, "text")}
        AND d.updated_at > (now() AT TIME ZONE 'UTC') - make_interval(days => ${days})
        AND d.id <> ${p.add(sheetId ?? "", "text")}
      UNION ALL
      SELECT s.value->'source'->>'unitId' FROM english_reading_task t
        CROSS JOIN LATERAL jsonb_array_elements(t.snapshot->'sets') AS s(value)
      WHERE t.owner_id = ${me} AND t.cancelled_at IS NULL AND t.snapshot->>'version' = '2'
        AND t.created_at > now() - make_interval(days => ${days})
    )
  ), `
    : "";
  return `WITH ${used}pool AS (
    SELECT u.id::text AS unit_id, u.current_version AS version, u.passage_key, u.name,
      substring(i.item_id from 2)::int AS q, i.grade, i.type, i.difficulty, i.search,
      i.metadata->'bank'->>'grouping' AS grouping
    FROM english_item i JOIN english_reading_bank_unit u ON u.id = i.set_id
    WHERE i.store = 'reading_unit' AND i.removed_at IS NULL AND u.retired_at IS NULL${
      recent
        ? "\n      AND NOT EXISTS (SELECT 1 FROM used WHERE used.passage_key = u.passage_key)"
        : ""
    }
  )`;
}

/** 범위마다 낼 수 있는 수 — 같은 글은 한 시험지에 한 번이라 글의 수로 센다. 장문은 딸린 문항의 수 */
export async function countBankSheetScopes(
  db: ReadingBankSql,
  viewerId: string,
  query: EnglishBankSheetScopesQuery,
): Promise<{ id: string; count: number }[]> {
  const p = new Params();
  const rows = await db.query<{ grade: string; type: string; n: number }>(
    `${pool(p, viewerId, query)}
     SELECT grade, type, count(DISTINCT passage_key)::int AS n FROM pool WHERE grouping <> 'together' GROUP BY 1, 2
     UNION ALL
     SELECT grade, ${p.add(ENGLISH_BANK_SET_SCOPE, "text")}, count(*)::int FROM pool WHERE grouping <> 'single' GROUP BY 1`,
    p.values,
  );
  return rows.map(({ grade, type, n }) => ({
    id: bankScopeId(grade, type as EnglishBankType),
    count: Number(n),
  }));
}

interface PoolRow {
  unit_id: string;
  version: number;
  q: number;
  grade: string;
  type: EnglishBankType;
  difficulty: "low" | "mid" | "high";
  passage_key: string;
  grouping: SheetCandidate["grouping"];
}
const COLUMNS =
  "unit_id, version, q, grade, type, difficulty, passage_key, grouping";

/** 범위에 드는 문항인가 — 한 문항씩 내는 범위와 장문 */
function inScopes(p: Params, scopeIds: readonly string[]) {
  const scopes = scopeIds.map((id) => bankScopeOf(id)!);
  const single = scopes.filter(({ type }) => type !== ENGLISH_BANK_SET_SCOPE);
  const sets = scopes.filter(({ type }) => type === ENGLISH_BANK_SET_SCOPE);
  const one = `(grouping <> 'together' AND (grade, type) IN (
    SELECT * FROM unnest(${p.add(
      single.map(({ grade }) => grade),
      "text[]",
    )}, ${p.add(
      single.map(({ type }) => type),
      "text[]",
    )})))`;
  const set = `(grouping <> 'single' AND grade = ANY(${p.add(
    sets.map(({ grade }) => grade),
    "text[]",
  )}))`;
  return { one, set };
}
const passagesOf = (p: Params, refs: readonly EnglishBankSheetRef[]) =>
  `SELECT x.passage_key FROM english_reading_bank_unit x WHERE x.id = ANY(${p.add(
    refs.map(({ unitId }) => unitId),
    "uuid[]",
  )})`;

/** 문항 줄에 지문을 붙인다 — 지문은 한 번씩만 */
async function withUnits(
  db: ReadingBankSql,
  items: EnglishBankSheetItem[],
): Promise<Pick<EnglishBankSheetItems, "items" | "units">> {
  const wanted = [
    ...new Map(
      items.map((one) => [`${one.unitId}:${one.version}`, one]),
    ).values(),
  ];
  if (!wanted.length) return { items: [], units: [] };
  const rows = await db.query<{
    id: string;
    version: number;
    current_version: number;
    retired: boolean;
    document: unknown;
    codes: Record<string, string>;
  }>(
    `SELECT u.id::text AS id, v.version, u.current_version, u.retired_at IS NOT NULL AS retired, v.document,
       coalesce((SELECT jsonb_object_agg(substring(i.item_id from 2), i.code) FROM english_item i
         WHERE i.store = 'reading_unit' AND i.set_id = u.id AND i.removed_at IS NULL), '{}'::jsonb) AS codes
     FROM unnest($1::uuid[], $2::int[]) AS w(unit_id, version)
     JOIN english_reading_bank_unit u ON u.id = w.unit_id
     JOIN english_reading_bank_unit_version v ON v.unit_id = w.unit_id AND v.version = w.version`,
    [wanted.map(({ unitId }) => unitId), wanted.map(({ version }) => version)],
  );
  const units = rows.flatMap((row): EnglishBankSheetUnit[] => {
    const unit = readingBankUnitSchema.safeParse(row.document);
    return unit.success
      ? [
          {
            id: row.id,
            version: Number(row.version),
            state: row.retired
              ? "retired"
              : Number(row.version) === Number(row.current_version)
                ? "current"
                : "updated",
            codes: row.codes,
            unit: unit.data,
          },
        ]
      : [];
  });
  const found = new Map(
    units.map((one) => [`${one.id}:${one.version}`, one.unit]),
  );
  return {
    items: items.filter(({ unitId, version, q }) =>
      found
        .get(`${unitId}:${version}`)
        ?.slot.questions.some((one) => one.q === q),
    ),
    units,
  };
}

const singleItem = (row: PoolRow): EnglishBankSheetItem => ({
  unitId: row.unit_id,
  version: Number(row.version),
  q: Number(row.q),
  scopeId: bankScopeId(row.grade, row.type),
});

/** 담거나 바꿀 후보 — 한 쪽씩. 장문은 지문마다 한 줄이다 */
export async function listBankSheetCandidates(
  db: ReadingBankSql,
  viewerId: string,
  request: EnglishBankSheetCandidates,
): Promise<EnglishBankSheetItems> {
  const p = new Params();
  const base = pool(p, viewerId, request);
  const { samePassageAs, difficulty, exclude, excludePassagesOf } = request;
  const where: string[] = [];
  let whole = "false";
  if (samePassageAs)
    // 같은 글의 다른 문항 — 늘 같이 내는 지문의 문항은 하나만 바꿔 넣을 수 없다
    where.push(
      `grouping <> 'together' AND passage_key IN (${passagesOf(p, [samePassageAs])})`,
    );
  else {
    const { one, set } = inScopes(p, request.scopeIds);
    where.push(`(${one} OR ${set})`);
    whole = `(${set} AND NOT ${one})`;
  }
  if (difficulty)
    where.push(
      `difficulty = ${p.add(
        Object.entries(ENGLISH_ITEM_DIFFICULTY_LABELS).find(
          ([, label]) => label === difficulty,
        )![0],
        "text",
      )}`,
    );
  for (const word of request.query.toLowerCase().split(/\s+/).filter(Boolean))
    where.push(
      `search LIKE ${p.add(`%${word.replace(/[\\%_]/g, "\\$&")}%`, "text")}`,
    );
  if (exclude.length)
    where.push(
      `(unit_id, q) NOT IN (SELECT * FROM unnest(${p.add(
        exclude.map(({ unitId }) => unitId),
        "text[]",
      )}, ${p.add(
        exclude.map(({ q }) => q),
        "int[]",
      )}))`,
    );
  if (excludePassagesOf.length)
    where.push(`passage_key NOT IN (${passagesOf(p, excludePassagesOf)})`);
  // 차례는 은행의 번호를 섞은 것 — 싣는 차례(묶음)대로 보이면 앞쪽에 비슷한 글이 몰린다. 쪽을 넘겨도 흔들리지 않는다
  const rows = await db.query<PoolRow & { whole: boolean; total: number }>(
    `${base}, matched AS (
       SELECT ${COLUMNS}, ${whole} AS whole FROM pool WHERE ${where.join(" AND ")}
     ), shown AS (
       SELECT *, row_number() OVER (PARTITION BY whole, CASE WHEN whole THEN unit_id ELSE unit_id || ':' || q END ORDER BY q) AS nth FROM matched
     )
     SELECT ${COLUMNS}, whole, (count(*) OVER ())::int AS total FROM shown WHERE nth = 1
     ORDER BY md5(unit_id), q
     LIMIT ${p.add(request.pageSize, "int")} OFFSET ${p.add((request.page - 1) * request.pageSize, "int")}`,
    p.values,
  );
  return {
    ...(await withUnits(
      db,
      rows.map((row) =>
        row.whole
          ? {
              ...singleItem(row),
              scopeId: bankScopeId(row.grade, ENGLISH_BANK_SET_SCOPE),
              whole: true,
            }
          : singleItem(row),
      ),
    )),
    total: Number(rows[0]?.total ?? 0),
  };
}

/** 자동 구성 — 뽑기 규칙은 `sheetCompose.ts` */
export async function composeBankSheetItems(
  db: ReadingBankSql,
  viewerId: string,
  request: EnglishBankSheetCompose,
  seed: number = randomInt(2 ** 31),
): Promise<EnglishBankSheetItems> {
  const p = new Params();
  const base = pool(p, viewerId, request);
  const { one, set } = inScopes(
    p,
    request.allocations.map(({ scopeId }) => scopeId),
  );
  const rows = await db.query<PoolRow & { one: boolean; set: boolean }>(
    `${base} SELECT ${COLUMNS}, ${one} AS one, ${set} AS set FROM pool WHERE (${one} OR ${set})${
      request.exclude.length
        ? ` AND passage_key NOT IN (${passagesOf(p, request.exclude)})`
        : ""
    } ORDER BY unit_id, q`,
    p.values,
  );
  const candidates = rows.flatMap((row): SheetCandidate[] => {
    const shared = {
      ...singleItem(row),
      type: row.type,
      tier: ENGLISH_ITEM_DIFFICULTY_LABELS[
        row.difficulty
      ] as EnglishBankSheetTier,
      passage: row.passage_key,
      grouping: row.grouping,
    };
    return [
      ...(row.one ? [shared] : []),
      ...(row.set
        ? [
            {
              ...shared,
              scopeId: bankScopeId(row.grade, ENGLISH_BANK_SET_SCOPE),
            },
          ]
        : []),
    ];
  });
  const { picks, notes } = composeBankSheet({
    candidates,
    allocations: request.allocations,
    difficulty: request.difficulty,
    formats: request.formats,
    random: seeded(seed),
  });
  return {
    ...(await withUnits(
      db,
      picks.map(({ unitId, version, q, scopeId }) => ({
        unitId,
        version,
        q,
        scopeId,
      })),
    )),
    notes,
  };
}

/** 저장한 문항을 고른 때의 판으로 — 거둔 지문도 읽는다. `current` 면 지금 판으로 */
export async function resolveBankSheetItems(
  db: ReadingBankSql,
  { items, current }: EnglishBankSheetResolve,
): Promise<EnglishBankSheetItems> {
  const versions = new Map<string, number>();
  if (current)
    for (const row of await db.query<{ id: string; version: number }>(
      `SELECT id::text AS id, current_version AS version FROM english_reading_bank_unit
       WHERE id = ANY($1::uuid[]) AND retired_at IS NULL`,
      [items.map(({ unitId }) => unitId)],
    ))
      versions.set(row.id, Number(row.version));
  const asked = items.map(({ unitId, version, q }) => ({
    unitId,
    version: versions.get(unitId) ?? version,
    q,
    // 유형은 지문을 읽어야 안다 — 아래에서 채운다
    scopeId: "",
  }));
  const { items: found, units } = await withUnits(db, asked);
  if (found.length !== items.length)
    throw new BankSheetMissing(
      "시험지의 문항 가운데 은행에서 찾지 못한 것이 있습니다.",
    );
  const byKey = new Map(units.map((one) => [`${one.id}:${one.version}`, one]));
  return {
    items: found.map((item) => {
      const { slot } = byKey.get(`${item.unitId}:${item.version}`)!.unit;
      const { type } = slot.questions.find(({ q }) => q === item.q)!;
      return {
        ...item,
        scopeId: bankScopeId(
          slot.grade,
          slot.grouping === "together"
            ? ENGLISH_BANK_SET_SCOPE
            : (typeSpec(type).ko as EnglishBankType),
        ),
      };
    }),
    units,
  };
}
