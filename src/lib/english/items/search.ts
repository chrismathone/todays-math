/**
 * 영어 문항 찾기 — 목록 · 묶음 · 칸마다 개수 · 이어 보기 · 하나.
 *
 * 🔴 누가 볼 수 있는지는 **원본 표의 소유자**로 가른다(`open_set`). 문항 표의 owner_id 는 옮겨 적은 값이라 낡을 수 있다 — 그 값으로
 *    가르면 자료의 지점이 바뀐 날 남의 문항이 보인다. 판정은 `ownedRowsWhere` 와 같은 꼴이다: 서비스 관리자는 전부 · 지점 관리자는 그
 *    지점 · 그 밖은 내 것(내 지점이거나 지점 없음). 연습 세트와 은행(듣기 묶음 · 지문)은 서비스 전체의 것이라 모두 본다.
 * 🔴 개수 · 묶음 · 이어 보기도 같은 `open_set` 위에서만 센다 — 남의 문항은 줄이 아니라 수로도 새지 않는다.
 * 🔴 지문의 표(은행 지문 · 지문 과제)는 지문을 찾을 때만 읽는다 — 듣기 찾기가 그 표에 기대지 않는다.
 * 🔴 실제 기출은 서버 스위치가 켜졌을 때만 센다. 과제로 쓴 횟수와 정답률도 보는 사람의 범위 안에서만 낸다.
 */
import { z } from "zod";
import {
  englishItemMetadataSchema,
  englishItemPageSchema,
  type EnglishItemPage,
  type englishItemQuerySchema,
  type EnglishItemRow,
  type EnglishItemSetRow,
  type EnglishItemSkill,
} from "@/contracts/englishItem.contract";
import type { ScopeViewer } from "@/lib/ownerScope";
import { ownItemIdSql } from "../listening/practice/ownSets";
import { practiceInvalid, type PracticeSql } from "../listening/practice/store";

export interface EnglishItemAccess {
  viewer: ScopeViewer;
  /** 이 사람의 메뉴로 볼 수 있는 갈래 */
  skills: readonly EnglishItemSkill[];
  /** `ENGLISH_LISTENING_NATIONAL_IMPORT` */
  nationalOpen: boolean;
  /** `ENGLISH_LISTENING_PRACTICE` — 꺼지면 연습 세트와 은행의 문항이 없는 것이 된다 */
  practiceOpen: boolean;
}
/** 서비스 전체의 것 — 메타데이터는 서비스 관리자만 고친다 */
const SHARED_STORES: ReadonlySet<EnglishItemRow["ref"]["store"]> = new Set([
  "practice_set",
  "bank_set",
  "reading_unit",
]);
type Query = z.output<typeof englishItemQuerySchema>;
type Sort = NonNullable<Query["sort"]>;

/** 정답률을 보이는 최소 학생 수 */
export const ENGLISH_ITEM_RATE_STUDENTS = 5;

class Params {
  readonly values: unknown[] = [];
  add(value: unknown, type: string): string {
    this.values.push(value);
    return `$${this.values.length}::${type}`;
  }
}

function scope(viewer: ScopeViewer, p: Params, owner: string, branch: string) {
  if (viewer.isSuperAdmin === true) return "TRUE";
  if (viewer.isAdmin === true && viewer.branchId)
    return `${branch} = ${p.add(viewer.branchId, "uuid")}`;
  return `(${owner} = ${p.add(viewer.id, "uuid")} AND (${branch} IS NULL OR ${branch} = ${p.add(viewer.branchId ?? null, "uuid")}))`;
}

/** 볼 수 있는 원본과, 보는 사람이 그것을 과제로 낸 횟수 */
function sources(access: EnglishItemAccess, p: Params) {
  const { viewer } = access;
  const reading = access.skills.includes("reading");
  const practiceOpen = p.add(access.practiceOpen, "boolean");
  return `open_set AS MATERIALIZED (
    SELECT 'practice_set'::text AS store, s.id AS set_id, NULL::uuid AS owner_id
      FROM english_listening_practice_set s WHERE ${practiceOpen}
    UNION ALL
    SELECT 'bank_set', b.id, NULL FROM english_listening_bank_set b WHERE b.retired_at IS NULL AND ${practiceOpen}
    UNION ALL
    SELECT 'listening_set', s.id, s.owner_id FROM english_listening_set s
      WHERE s.deleted_at IS NULL AND ${scope(viewer, p, "s.owner_id", "s.branch_id")}
    UNION ALL
    SELECT 'question_set', q.id, e.user_id FROM english_question_set q JOIN english_exam e ON e.id = q.exam_id
      WHERE ${scope(viewer, p, "e.user_id", "e.branch_id")}${
        reading
          ? `
    UNION ALL
    SELECT 'reading_unit', b.id, NULL FROM english_reading_bank_unit b WHERE b.retired_at IS NULL`
          : ""
      }
  ), assigned AS MATERIALIZED (
    SELECT DISTINCT h.id, h.created_at, (e.value->>'setId')::uuid AS set_id, (e.value->>'itemId')::uuid AS item_id
    FROM english_listening_practice_homework h CROSS JOIN LATERAL jsonb_array_elements(h.sequence) AS e(value)
    WHERE h.cancelled_at IS NULL AND ${scope(viewer, p, "h.owner_id", "h.branch_id")}
  ), published AS MATERIALIZED (
    SELECT p.id, i.set_id, i.item_id, ${ownItemIdSql("p.id", "i.item_id")} AS played_id
    FROM english_listening_publication p JOIN english_item i ON i.store = 'listening_set' AND i.set_id = p.set_id
    WHERE p.id IN (SELECT set_id FROM assigned)
  ), used AS MATERIALIZED (
    -- 직접 만든 듣기는 과제에 발행본의 번호로 적힌다 — 자료의 문항으로 되돌리고, 두 번 발행해 한 과제에 든 것은 한 번으로
    SELECT DISTINCT a.id, a.created_at, coalesce(b.set_id, a.set_id)::text AS set_id,
      coalesce(b.item_id, a.item_id::text) AS item_id
    FROM assigned a LEFT JOIN published b ON b.id = a.set_id AND b.played_id = a.item_id${
      reading
        ? `
    UNION ALL
    -- 은행 지문은 지문 과제의 얼린 묶음에 적힌다(판 2 에만 있다)
    SELECT DISTINCT t.id, t.created_at, s.value->'source'->>'unitId', i.value
    FROM english_reading_task t
      CROSS JOIN LATERAL jsonb_array_elements(t.snapshot->'sets') AS s(value)
      CROSS JOIN LATERAL jsonb_array_elements_text(s.value->'source'->'items') AS i(value)
    WHERE t.snapshot->>'version' = '2' AND t.cancelled_at IS NULL AND ${scope(viewer, p, "t.owner_id", "t.branch_id")}`
        : ""
    }
  ), used_item AS MATERIALIZED (
    SELECT set_id, item_id, count(*)::int AS assignments, max(created_at) AS last_at FROM used GROUP BY 1, 2
  )`;
}
const visible = (access: EnglishItemAccess, p: Params) =>
  `i.removed_at IS NULL AND i.skill = ANY(${p.add([...access.skills], "text[]")})
   AND (NOT i."national" OR ${p.add(access.nationalOpen, "boolean")})`;

const RANK = (column: string) =>
  `CASE ${column} WHEN 'low' THEN 0 WHEN 'mid' THEN 1 WHEN 'high' THEN 2 ELSE 3 END`;
const GRADE_RANK = `array_position(ARRAY['중1','중2','중3','고1','고2','고3']::text[], i.grade::text)`;
/** 정렬 열쇠 — 모두 작은 것이 먼저다 */
const SORT_KEY: Record<Sort, string> = {
  recent: `-(extract(epoch FROM i.source_updated_at) * 1000)`,
  source: `-(coalesce(i.source_year, 0) * 1000 + coalesce(i.source_round, 0) * 10) + ${GRADE_RANK}`,
  difficulty: RANK("i.difficulty"),
  least_used: `coalesce(u.assignments, 0)`,
};

/** 화면의 고르는 칸 — 개수는 «그 칸만 풀었을 때»로 센다 */
const FACETS = [
  ["origins", "origin", "i.origin"],
  ["grades", "grade", "i.grade"],
  ["difficulties", "difficulty", "i.difficulty"],
  ["types", "type", "i.type"],
  ["themes", "theme", "i.theme"],
  ["abilities", "ability", "i.ability"],
  ["years", "source_year", "i.source_year"],
  ["rounds", "source_round", "i.source_round"],
] as const;

function base(access: EnglishItemAccess, query: Query, p: Params) {
  const where = [visible(access, p), `i.skill = ${p.add(query.skill, "text")}`];
  if (query.setId) where.push(`i.set_id = ${p.add(query.setId, "uuid")}`);
  if (query.mine) where.push(`o.owner_id = ${p.add(access.viewer.id, "uuid")}`);
  if (query.assignable !== undefined)
    where.push(`i.assignable = ${p.add(query.assignable, "boolean")}`);
  if (query.unused) where.push(`u.assignments IS NULL`);
  if (query.grammar?.length)
    where.push(`i.grammar && ${p.add(query.grammar, "text[]")}`);
  for (const [range, column] of [
    [query.words, "i.words"],
    [query.wordsPerMinute, "i.words_per_minute"],
  ] as const)
    if (range)
      where.push(
        `${column} BETWEEN ${p.add(range[0], "int")} AND ${p.add(range[1], "int")}`,
      );
  // 띄어 쓴 낱말은 모두 들어 있어야 한다. LIKE 의 특수 글자는 글자 그대로 찾는다
  for (const word of (query.q ?? "").toLowerCase().split(/\s+/).filter(Boolean))
    where.push(
      `i.search LIKE ${p.add(`%${word.replace(/[\\%_]/g, "\\$&")}%`, "text")}`,
    );
  const picked = FACETS.map(([name, , column]) => {
    const values = query[name];
    return values?.length
      ? `coalesce(${column}::text = ANY(${p.add(values.map(String), "text[]")}), false)`
      : "true";
  });
  return `${sources(access, p)}, base AS MATERIALIZED (
    SELECT x.*, ${picked.map((_, at) => `(NOT x.f${at})::int`).join(" + ")} AS misses FROM (
      SELECT i.code, i.store, i.set_id, i.number, i.origin, i.grade, i.difficulty, i.type, i.theme, i.ability,
        i.source_year, i.source_round, i.family_order, coalesce(i.family, i.set_id::text) AS fam,
        (${SORT_KEY[query.sort ?? "recent"]})::float8 AS k,
        ${picked.map((test, at) => `${test} AS f${at}`).join(", ")}
      FROM english_item i JOIN open_set o ON o.store = i.store AND o.set_id = i.set_id
        LEFT JOIN used_item u ON u.set_id = i.set_id::text AND u.item_id = i.item_id
      WHERE ${where.join(" AND ")}
    ) x
  )`;
}

type Counts = Pick<EnglishItemPage, "total" | "facets">;
/** 전체 수와 칸마다 개수 — `base` 를 읽는다 */
const COUNTED = (view: Query["view"]) => `
  SELECT 'total' AS facet, '' AS key, ${
    view === "sets" ? "count(DISTINCT (store, set_id))" : "count(*)"
  }::int AS n FROM base WHERE misses = 0
  ${FACETS.map(
    ([name, column], at) => `UNION ALL
  SELECT '${name}', ${column}::text, count(*)::int FROM base
  WHERE (misses = 0 OR (misses = 1 AND NOT f${at})) AND ${column} IS NOT NULL GROUP BY 2`,
  ).join("\n")}`;
function countsOf(
  rows: readonly { facet: string; key: string; n: number }[],
): Counts {
  const facets = Object.fromEntries(
    FACETS.map(([name]) => [name, {} as Record<string, number>]),
  ) as Counts["facets"];
  let total = 0;
  for (const { facet, key, n } of rows)
    if (facet === "total") total = Number(n);
    else facets[facet as keyof typeof facets][key] = Number(n);
  return { total, facets };
}

const cursorSchema = z.tuple([
  z.string(),
  z.number(),
  z.string().max(80),
  z.number().int(),
  z.uuid(),
  z.number().int(),
  z.string().max(9),
]);
type Cursor = z.infer<typeof cursorSchema>;
const cursorKind = (query: Query) => `${query.view}:${query.sort ?? "recent"}`;
const writeCursor = (cursor: Cursor) =>
  Buffer.from(JSON.stringify(cursor)).toString("base64url");
function readCursor(query: Query): Cursor | null {
  if (!query.cursor) return null;
  try {
    const cursor = cursorSchema.parse(
      JSON.parse(Buffer.from(query.cursor, "base64url").toString("utf8")),
    );
    if (cursor[0] === cursorKind(query)) return cursor;
  } catch {
    // 아래에서 같은 말로 거절한다
  }
  throw practiceInvalid(
    "이어 볼 자리가 맞지 않습니다. 처음부터 다시 찾아 주세요.",
  );
}
const after = (cursor: Cursor | null, p: Params, columns: string) =>
  cursor
    ? `AND (${columns}) > (${[
        p.add(cursor[1], "float8"),
        p.add(cursor[2], "text"),
        p.add(cursor[3], "int"),
        p.add(cursor[4], "uuid"),
        p.add(cursor[5], "int"),
        p.add(cursor[6], "text"),
      ].join(", ")})`
    : "";

interface Place {
  code: string;
  store: EnglishItemSetRow["store"];
  set_id: string;
  number: number;
  fam: string;
  family_order: number;
  k: number;
  /** 묶음 보기 — 지금 조건에 맞는 문항 수 */
  matched: number;
}

/** 이 쪽에 실을 문항의 자리 */
const ITEM_PLACES = `SELECT code, store, set_id, number, fam, family_order, k, 1 AS matched FROM base WHERE misses = 0`;
/** 이 쪽에 실을 묶음의 자리 — 같은 family 는 대표값(가장 앞선 묶음의 열쇠)으로 이어 놓는다 */
const SET_PLACES = `SELECT '' AS code, store, set_id, 0 AS number, fam, min(family_order) AS family_order,
    min(min(k)) OVER (PARTITION BY fam) AS k, count(*)::int AS matched
  FROM base WHERE misses = 0 GROUP BY store, set_id, fam`;
const PLACE_ORDER = `k, fam, family_order::int, set_id, number::int, code::text`;

/** 한 쪽의 자리와 개수 — 볼 수 있는 문항을 한 번만 추려 둘 다 낸다. 이어 보기(`count` 거짓)는 자리만 읽는다 */
async function readPage(
  db: PracticeSql,
  access: EnglishItemAccess,
  query: Query,
  count: boolean,
): Promise<{ places: Place[]; counts: Counts | null }> {
  const p = new Params();
  const cte = base(access, query, p);
  const from = after(readCursor(query), p, PLACE_ORDER);
  const [row] = await db.query<{
    places: Place[];
    counted: Parameters<typeof countsOf>[0] | null;
  }>(
    `WITH ${cte}, place AS (
       SELECT * FROM (${query.view === "sets" ? SET_PLACES : ITEM_PLACES}) every
       WHERE TRUE ${from} ORDER BY ${PLACE_ORDER} LIMIT ${p.add(query.limit + 1, "int")}
     )${count ? `, counted AS (${COUNTED(query.view)})` : ""}
     SELECT (SELECT coalesce(jsonb_agg(to_jsonb(place) ORDER BY ${PLACE_ORDER}), '[]') FROM place) AS places,
       ${count ? "(SELECT jsonb_agg(to_jsonb(counted)) FROM counted)" : "NULL::jsonb"} AS counted`,
    p.values,
  );
  return {
    places: row!.places,
    counts: row!.counted && countsOf(row!.counted),
  };
}
function page(query: Query, places: readonly Place[]) {
  const shown = places.slice(0, query.limit);
  const last = shown.at(-1);
  return {
    shown,
    nextCursor:
      last && places.length > query.limit
        ? writeCursor([
            cursorKind(query),
            Number(last.k),
            last.fam,
            Number(last.family_order),
            last.set_id,
            Number(last.number),
            last.code,
          ])
        : null,
  };
}

interface ItemRow {
  code: string;
  store: EnglishItemRow["ref"]["store"];
  set_id: string;
  version: number;
  item_id: string;
  skill: EnglishItemRow["skill"];
  grade: EnglishItemRow["grade"];
  difficulty: EnglishItemRow["difficulty"];
  type: EnglishItemRow["type"];
  theme: EnglishItemRow["theme"];
  origin: EnglishItemRow["origin"];
  set_title: string;
  set_item_count: number;
  number: number;
  prompt: string;
  mine: boolean;
  assignable: boolean;
  blocked_reason: string | null;
  metadata: unknown;
  assignments: number;
  last_used_on: string | null;
  answered: number;
  correct: number;
}

/** 볼 수 있는 문항만 — 코드를 안다고 남의 것이 나오지 않는다. 받은 코드의 차례로 돌려준다 */
export async function loadEnglishItems(
  db: PracticeSql,
  { skills, ...rest }: EnglishItemAccess,
  codes: readonly string[],
): Promise<EnglishItemRow[]> {
  // 코드의 둘째 글자가 갈래다(`EL21-…` 듣기 · `ER21-…` 지문)
  const asked = new Set(codes.map((code) => code[1]));
  const access = {
    ...rest,
    skills: skills.filter((s) => asked.has(s === "listening" ? "L" : "R")),
  };
  if (!access.skills.length) return [];
  const p = new Params();
  const wanted = p.add([...codes], "text[]");
  const rows = await db.query<ItemRow>(
    `WITH ${sources(access, p)}, shown AS MATERIALIZED (
       SELECT i.*, o.owner_id AS source_owner FROM english_item i
         JOIN open_set o ON o.store = i.store AND o.set_id = i.set_id
       WHERE i.code = ANY(${wanted}) AND ${visible(access, p)}
     ), played AS MATERIALIZED (
       SELECT code, set_id, item_id::uuid AS item_id FROM shown WHERE store IN ('practice_set', 'bank_set')
       UNION ALL
       SELECT s.code, p.id, ${ownItemIdSql("p.id", "s.item_id")} FROM shown s
         JOIN english_listening_publication p ON p.set_id = s.set_id WHERE s.store = 'listening_set'
     ), first_answer AS (
       SELECT DISTINCT ON (r.student_id, s.code) s.code, r.first_try_correct
       FROM english_listening_practice_run r JOIN played s ON s.set_id = r.set_id AND s.item_id = r.item_id
       WHERE r.first_try_correct IS NOT NULL AND ${scope(access.viewer, p, "r.owner_id", "r.branch_id")}
       ORDER BY r.student_id, s.code, r.started_at, r.id
     ), rate AS (
       SELECT code, count(*)::int AS answered, count(*) FILTER (WHERE first_try_correct)::int AS correct
       FROM first_answer GROUP BY 1
     )
     SELECT i.code, i.store, i.set_id::text AS set_id, i.version, i.item_id, i.skill, i.grade, i.difficulty, i.type,
       i.theme, i.origin, i.set_title, i.set_item_count, i.number, i.prompt,
       coalesce(i.source_owner = ${p.add(access.viewer.id, "uuid")}, false) AS mine,
       i.assignable, i.blocked_reason, i.metadata, coalesce(u.assignments, 0) AS assignments,
       to_char(u.last_at AT TIME ZONE 'Asia/Seoul', 'YYYY-MM-DD') AS last_used_on,
       coalesce(t.answered, 0) AS answered, coalesce(t.correct, 0) AS correct
     FROM shown i
       LEFT JOIN used_item u ON u.set_id = i.set_id::text AND u.item_id = i.item_id
       LEFT JOIN rate t ON t.code = i.code`,
    p.values,
  );
  const byCode = new Map(rows.map((row) => [row.code, row]));
  return codes.flatMap((code) => {
    const row = byCode.get(code);
    if (!row) return [];
    const answered = Number(row.answered);
    return [
      {
        code: row.code,
        ref: {
          store: row.store,
          setId: row.set_id,
          version: Number(row.version),
          itemId: row.item_id,
        },
        skill: row.skill,
        grade: row.grade,
        difficulty: row.difficulty,
        type: row.type,
        theme: row.theme,
        origin: row.origin,
        setTitle: row.set_title,
        setItemCount: Number(row.set_item_count),
        number: Number(row.number),
        prompt: row.prompt,
        mine: row.mine,
        editable:
          !SHARED_STORES.has(row.store) || access.viewer.isSuperAdmin === true,
        assignable: row.assignable,
        blockedReason: row.blocked_reason,
        use: {
          assignments: Number(row.assignments),
          lastUsedOn: row.last_used_on,
          correctRate:
            answered >= ENGLISH_ITEM_RATE_STUDENTS
              ? Number(row.correct) / answered
              : null,
          answered,
        },
        metadata: englishItemMetadataSchema.parse(row.metadata),
      },
    ];
  });
}

async function loadSets(
  db: PracticeSql,
  access: EnglishItemAccess,
  places: readonly Place[],
): Promise<EnglishItemSetRow[]> {
  if (!places.length) return [];
  const p = new Params();
  const wanted = p.add(
    places.map((place) => place.set_id),
    "text[]",
  );
  const rows = await db.query<{
    store: EnglishItemSetRow["store"];
    set_id: string;
    version: number;
    title: string;
    family: string | null;
    origin: EnglishItemSetRow["origin"];
    grade: EnglishItemSetRow["grade"];
    difficulty: EnglishItemSetRow["difficulty"];
    item_count: number;
    duration_ms: number | null;
    types: EnglishItemSetRow["types"];
    mine: boolean;
    assignable: boolean;
    blocked_reason: string | null;
    assignments: number;
    updated_at: string;
  }>(
    `WITH ${sources(access, p)}
     SELECT i.store, i.set_id::text AS set_id, max(i.version) AS version, max(i.set_title) AS title, max(i.family) AS family,
       mode() WITHIN GROUP (ORDER BY i.origin) AS origin, max(i.grade) AS grade,
       CASE WHEN count(DISTINCT coalesce(i.difficulty, '')) = 1 THEN max(i.difficulty) END AS difficulty,
       count(*)::int AS item_count, max(i.set_duration_ms) AS duration_ms,
       array_agg(DISTINCT i.type::text) AS types,
       coalesce(bool_and(o.owner_id = ${p.add(access.viewer.id, "uuid")}), false) AS mine,
       bool_and(i.assignable) AS assignable,
       (array_agg(i.blocked_reason ORDER BY i.number) FILTER (WHERE i.blocked_reason IS NOT NULL))[1] AS blocked_reason,
       (SELECT count(DISTINCT u.id)::int FROM used u WHERE u.set_id = i.set_id::text) AS assignments,
       to_char(max(i.source_updated_at) AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS updated_at
     FROM english_item i JOIN open_set o ON o.store = i.store AND o.set_id = i.set_id
     WHERE i.set_id::text = ANY(${wanted}) AND ${visible(access, p)}
     GROUP BY i.store, i.set_id`,
    p.values,
  );
  const byKey = new Map(rows.map((row) => [`${row.store}/${row.set_id}`, row]));
  return places.flatMap((place) => {
    const row = byKey.get(`${place.store}/${place.set_id}`);
    return row
      ? [
          {
            store: row.store,
            setId: row.set_id,
            version: Number(row.version),
            title: row.title,
            family: row.family,
            origin: row.origin,
            grade: row.grade,
            difficulty: row.difficulty,
            itemCount: Number(row.item_count),
            matched: Number(place.matched),
            durationMs:
              row.duration_ms === null ? null : Number(row.duration_ms),
            types: row.types,
            mine: row.mine,
            assignable: row.assignable,
            blockedReason: row.blocked_reason,
            assignments: Number(row.assignments),
            updatedAt: row.updated_at,
          },
        ]
      : [];
  });
}

/**
 * 첫 쪽에서 센 개수 — 이어 보기는 다시 세지 않고 이것을 돌려준다(같은 조건의 개수는 쪽이 바뀌어도 같다). 이 서버가 첫 쪽을 센 적이
 * 없으면 그때 센다. 열쇠에 보는 사람의 범위가 모두 든다.
 */
const counted = new WeakMap<PracticeSql, Map<string, Counts>>();
const COUNTED_LIMIT = 200;
function countMemo(
  db: PracticeSql,
  { viewer, ...access }: EnglishItemAccess,
  query: Query,
) {
  const memo = counted.get(db) ?? new Map<string, Counts>();
  counted.set(db, memo);
  const key = JSON.stringify([
    viewer.id,
    viewer.branchId ?? null,
    viewer.isAdmin === true,
    viewer.isSuperAdmin === true,
    access,
    // 차례와 쪽은 개수를 바꾸지 않는다 — undefined 인 칸은 글에서 빠져, 칸이 있던 요청과 없던 요청의 열쇠가 같다
    { ...query, cursor: undefined, limit: undefined, sort: undefined },
  ]);
  return {
    get: () => memo.get(key),
    set(counts: Counts) {
      memo.delete(key);
      if (memo.size >= COUNTED_LIMIT) memo.delete(memo.keys().next().value!);
      memo.set(key, counts);
      return counts;
    },
  };
}

export async function searchEnglishItems(
  db: PracticeSql,
  { skills, ...rest }: EnglishItemAccess,
  query: Query,
): Promise<EnglishItemPage> {
  const access = { ...rest, skills: skills.filter((s) => s === query.skill) };
  const memo = countMemo(db, access, query);
  const known = query.cursor ? memo.get() : undefined;
  const { places, counts } = await readPage(db, access, query, !known);
  const { shown, nextCursor } = page(query, places);
  return englishItemPageSchema.parse({
    items:
      query.view === "items"
        ? await loadEnglishItems(
            db,
            access,
            shown.map((place) => place.code),
          )
        : [],
    sets: query.view === "sets" ? await loadSets(db, access, shown) : [],
    ...(known ?? memo.set(counts!)),
    nextCursor,
  });
}
