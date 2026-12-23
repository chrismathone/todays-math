import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { after } from "next/server";
import { db } from "@/lib/db";
import { generalBankWhere } from "@/lib/problemEligibility";
import { ACTUAL_FORMAT_VERSION } from "./problem/actualFormat";
import { loadQuestionCounts } from "./problem/questionCountProjection";
import {
  questionCountsSql,
  type CountBucket,
  type CountDimension,
} from "./problem/questionCountSql";

/**
 * 시험지 만들기 «출제 범위 불러오기» — 단원별 출제 가능 수를 미리 세어 둔다(원장님 2026-12-22).
 * 계획 · 근거: docs/planning/tracks/reports/bank-scope-counts-precompute-20261222.md
 *
 * 트리거(마이그레이션 `20261222120000_bank_scope_counts`)는 «바뀐 단원» 표지만 남긴다. 값은 여기서 **지금과 같은
 * 함수**(`loadQuestionCounts`)가 단원 단위로 세어 넣는다. 읽는 쪽은 한 스냅숏에서 «표지 없는 단원은 저장값,
 * 표지 있는 단원은 그 자리에서 다시 센 값»을 합친다 — 낡은 수가 나오는 창이 없다.
 *
 * 표가 없거나 · 아직 안 세었거나 · 셈의 정의(코드)가 바뀌었거나 · `BANK_SCOPE_COUNTS=off` 면 null 을 돌려
 * 부르는 쪽이 옛 길로 간다.
 */
export const BANK_SCOPE_COUNTS_VERSION = "bank-scope-counts-v1";

export interface BankScopeDefinition {
  /** `bank_scope_count_state.scope_key` */
  key: string;
  /** 요청 조건이 이 쌍들과 **정확히** 같을 때만 저장 집계를 쓴다(`matchBankScope`). */
  params: readonly (readonly [string, string])[];
}

/** 운영 시험지 만들기(수학)가 범위 셈에 싣는 조건은 이것 하나다(`MathExamBuilder.tsx`). */
export const BANK_SCOPE_COUNT_SCOPES: readonly BankScopeDefinition[] = [
  {
    key: "engine",
    params: [
      ["engineOnly", "1"],
      ["sourceGroup", "engine"],
    ],
  },
];

/** 저장 집계를 쓰는 차원 — 단원 칸과 (단원, 문항류) 칸. 다른 차원은 단원보다 넓다. */
const STORED_DIMENSIONS: readonly CountDimension[] = ["unit", "family"];
/** 한 판에 한 번만 도는 새로 고치기 — 프로세스 사이는 이 열쇠의 advisory lock 이 가른다. */
const REFRESH_LOCK_KEY = "4823190077";
const INSERT_CHUNK = 2000;
const UNIT_SENTINEL = "00000000-0000-4000-8000-000000000000";
/**
 * 트리거가 표지를 남기는 표와, 딸린 표에서 볼 수 있는 칸. 메타데이터는 `20261222120000_bank_scope_counts`,
 * 승인 표는 `20261223120000_problem_engine_approval` 의 트리거다(승인은 고칠 수 없어 넣기 · 지우기만 본다).
 */
const TRIGGER_TABLES: Readonly<Record<string, readonly string[] | "all">> = {
  problem: "all",
  problem_metadata: ["problem_id", "provenance"],
  problem_engine_approval: ["problem_id", "manifest_sha"],
};

export function bankScopeCountsEnabled(): boolean {
  return process.env.BANK_SCOPE_COUNTS !== "off";
}

/**
 * 요청 조건이 등록된 범위와 같은가. `identity=question` 과 부르는 쪽이 따로 다루는 열쇠(`ignore` — 화면의
 * 학년 · 고른 단원)만 더 허용한다. 열쇠가 겹치거나 · 하나라도 더 있거나(빈 값 포함) · 값이 다르면 null.
 */
export function matchBankScope(
  params: URLSearchParams,
  ignore: readonly string[],
): BankScopeDefinition | null {
  const rest = new Map<string, string>();
  for (const key of new Set(params.keys())) {
    const values = params.getAll(key);
    if (values.length !== 1) return null;
    if (ignore.includes(key)) continue;
    if (key === "identity") {
      if (values[0] !== "question") return null;
      continue;
    }
    rest.set(key, values[0]!);
  }
  return (
    BANK_SCOPE_COUNT_SCOPES.find(
      (scope) =>
        scope.params.length === rest.size &&
        scope.params.every(([key, value]) => rest.get(key) === value),
    ) ?? null
  );
}

const whereCache = new Map<string, Promise<Prisma.ProblemWhereInput>>();
/**
 * 범위의 조건 — 옛 길(`loadFilteredQuestionScopeCounts`)이 같은 요청에서 만드는 조건과 **같은 함수**로 만든다.
 * 매니페스트 · 규칙이 모두 코드 상수라 프로세스 안에서 한 번만 만든다.
 */
export function bankScopeWhere(
  scope: BankScopeDefinition,
): Promise<Prisma.ProblemWhereInput> {
  let found = whereCache.get(scope.key);
  if (!found) {
    found = (async () => {
      // unifiedPreview 가 이 모듈을 부른다 — 고리를 끊으려고 쓸 때 불러온다.
      const { resolveUnifiedBankQuery } = await import("./unifiedPreview");
      const resolved = await resolveUnifiedBankQuery(
        new URLSearchParams([
          ["identity", "question"],
          ...scope.params.map(([key, value]): [string, string] => [key, value]),
        ]),
      );
      if (resolved.format) throw new Error("BANK_SCOPE_FORMAT_UNSUPPORTED");
      return { AND: [generalBankWhere(), ...resolved.selection] };
    })();
    found.catch(() => whereCache.delete(scope.key));
    whereCache.set(scope.key, found);
  }
  return found;
}

/**
 * 셈의 정의 판 — 저장 집계를 셀 때 쓰는 SQL 의 글 · 인자(엔진 매니페스트 · 출제 자격 · 형식 판)의 지문.
 * 코드가 바뀌어 이것이 달라지면 저장 집계를 쓰지 않고 다시 센다. 문항류 정체(`familyIdOf`)는 읽을 때
 * 계산하므로 여기 들지 않는다 — 저장하는 것은 옛 SQL 의 칸 그대로다.
 *
 * 범위 조건이 트리거가 지키는 곳 밖을 보면 거절한다 — 그 변경은 표지를 안 남겨 저장값이 낡는다.
 * 지키는 곳은 허용 목록(`TRIGGER_TABLES`)이다(리드 2026-12-22): 메타데이터 칸은 `provenance`
 * 하나(트리거가 그 칸의 바뀜만 본다), 승인 표는 명부 지문 하나다. 엔진 정의를 고치다 다른 표 · 칸이 들면 여기서 거절되고, 읽는 쪽은
 * 옛 길(맞지만 느린 셈)로 간다 — 트리거를 넓힌 뒤 목록을 넓힌다.
 */
export function bankScopePredicateVersion(
  where: Prisma.ProblemWhereInput,
): string {
  const sql = questionCountsSql(
    { AND: [where, { unitId: { in: [UNIT_SENTINEL] } }] },
    STORED_DIMENSIONS,
    undefined,
    new Map(),
    undefined,
    false,
  );
  if (!sql) throw new Error("BANK_SCOPE_PREDICATE_UNSUPPORTED");
  if (
    /\b(?:FROM|JOIN)\s+(?:public\.)?(?:unit|source_material|source_book)\b/.test(
      sql.text,
    )
  )
    throw new Error("BANK_SCOPE_PREDICATE_CROSSES_TABLES");
  for (const [, table] of sql.text.matchAll(/\bpublic\.([a-z_]+)/g))
    if (!Object.hasOwn(TRIGGER_TABLES, table!))
      throw new Error("BANK_SCOPE_PREDICATE_CROSSES_TABLES");
  for (const [name, allowed] of Object.entries(TRIGGER_TABLES)) {
    if (allowed === "all") continue;
    for (const [, alias] of sql.text.matchAll(
      new RegExp(`\\bpublic\\.${name}\\s+(?:AS\\s+)?([a-z_]+)`, "gi"),
    ))
      for (const [, column] of sql.text.matchAll(
        new RegExp(`\\b${alias}\\."?([a-z_]+)"?`, "g"),
      ))
        if (!allowed.includes(column!))
          throw new Error("BANK_SCOPE_PREDICATE_METADATA_COLUMN");
  }
  return `v1:${createHash("sha256")
    .update(
      JSON.stringify([
        BANK_SCOPE_COUNTS_VERSION,
        sql.text,
        sql.values,
        ACTUAL_FORMAT_VERSION,
      ]),
    )
    .digest("hex")}`;
}

const versionCache = new Map<string, Promise<string>>();
export function bankScopeVersion(scope: BankScopeDefinition): Promise<string> {
  let found = versionCache.get(scope.key);
  if (!found) {
    found = bankScopeWhere(scope).then(bankScopePredicateVersion);
    found.catch(() => versionCache.delete(scope.key));
    versionCache.set(scope.key, found);
  }
  return found;
}

export interface StoredUnitCount {
  unitId: string;
  held: number;
  available: number;
  rowCount: number;
}
export interface StoredFamilyCount extends StoredUnitCount {
  familyKey: string | null;
}
export interface BankScopeRows {
  units: StoredUnitCount[];
  families: StoredFamilyCount[];
}
export interface BankScopeStoreSnapshot extends BankScopeRows {
  /** 저장된 판(없으면 null). `version` 과 다르면 행은 비어 온다. */
  version: string | null;
  /** 표지가 남은 단원 — 전부(요청 단원으로 좁히지 않는다). */
  dirty: readonly string[];
}
type RawClient = Pick<Prisma.TransactionClient, "$queryRaw">;
type CountClient = Prisma.TransactionClient;
/** 저장소를 읽는 쪽. 운영은 아래 SQL 판, 운영 대조 스크립트는 메모리 판을 끼운다(`withBankScopeStore`). */
export interface BankScopeStore {
  read(
    client: RawClient,
    scopeKey: string,
    version: string,
    units: readonly string[] | null,
    families: boolean,
  ): Promise<BankScopeStoreSnapshot | null>;
}

/** 표가 있나 — 마이그레이션 전 DB 에서 다음 문장이 «없는 표»로 거래를 깨지 않게 먼저 묻는다. */
export function bankScopeProbeSql() {
  return Object.assign(
    Prisma.sql`SELECT to_regclass('public.bank_scope_count_state')::text AS "table"`,
    { bankScopeCountsProbe: true },
  );
}

const unitFilter = (units: readonly string[] | null) =>
  units
    ? Prisma.sql` AND c.unit_id = ANY(${[...units]}::uuid[])`
    : Prisma.empty;

/** 상태 · 표지 · 저장 칸을 한 문장으로(판이 다르면 칸은 비어 온다). */
export function bankScopeReadSql(
  scopeKey: string,
  version: string,
  units: readonly string[] | null,
  families: boolean,
) {
  return Prisma.sql`SELECT s.predicate_version AS version,
      (SELECT COALESCE(array_agg(DISTINCT d.unit_id::text), ARRAY[]::text[])
        FROM public.bank_scope_dirty_unit d) AS dirty,
      (SELECT COALESCE(jsonb_agg(jsonb_build_array(c.unit_id::text, c.held, c.available, c.row_count)), '[]'::jsonb)
        FROM public.bank_scope_unit_count c
        WHERE c.scope_key = s.scope_key AND s.predicate_version = ${version}::text${unitFilter(units)}) AS units,
      ${
        families
          ? Prisma.sql`(SELECT COALESCE(jsonb_agg(jsonb_build_array(c.unit_id::text, c.family_key, c.held, c.available, c.row_count)), '[]'::jsonb)
        FROM public.bank_scope_family_count c
        WHERE c.scope_key = s.scope_key AND s.predicate_version = ${version}::text${unitFilter(units)})`
          : Prisma.sql`'[]'::jsonb`
      } AS families
    FROM (SELECT ${scopeKey}::text AS scope_key) k
    LEFT JOIN public.bank_scope_count_state s ON s.scope_key = k.scope_key`;
}

type JsonUnitRow = [string, number, number, number];
type JsonFamilyRow = [string, string | null, number, number, number];

export const sqlBankScopeStore: BankScopeStore = {
  async read(client, scopeKey, version, units, families) {
    const [probe] =
      await client.$queryRaw<{ table: string | null }[]>(bankScopeProbeSql());
    if (!probe?.table) return null;
    const [row] = await client.$queryRaw<
      {
        version: string | null;
        dirty: string[];
        units: JsonUnitRow[];
        families: JsonFamilyRow[];
      }[]
    >(bankScopeReadSql(scopeKey, version, units, families));
    if (!row) return null;
    return {
      version: row.version,
      dirty: row.dirty,
      units: row.units.map(([unitId, held, available, rowCount]) => ({
        unitId,
        held,
        available,
        rowCount,
      })),
      families: row.families.map(
        ([unitId, familyKey, held, available, rowCount]) => ({
          unitId,
          familyKey,
          held,
          available,
          rowCount,
        }),
      ),
    };
  },
};

const storeOverride = new AsyncLocalStorage<BankScopeStore>();
/** 운영 대조 스크립트 · 시험용 — 저장소를 바꿔 끼운다. 끼운 동안은 새로 고치기를 예약하지 않는다. */
export function withBankScopeStore<T>(
  store: BankScopeStore,
  run: () => Promise<T>,
): Promise<T> {
  return storeOverride.run(store, run);
}

function storedBucket(
  axis: "unit" | "family",
  row: StoredUnitCount & { familyKey?: string | null },
): CountBucket {
  return Object.defineProperty(
    {
      axis,
      key: row.unitId,
      extra: axis === "family" ? (row.familyKey ?? null) : null,
      held: row.held,
      available: row.available,
      rowCount: row.rowCount,
    },
    "firstAvailable",
    { value: Infinity },
  );
}

/**
 * 저장 집계로 단원 · 문항류 칸을 낸다 — 옛 `loadQuestionCounts(범위 ∧ 단원, dims)` 의 단원 · 문항류 칸과 같은 값.
 * `units` 가 있으면 그 단원의 칸만(옛 길의 `unitIds` 조건과 같다), null 이면 전부.
 * 쓸 수 없으면 null(부르는 쪽이 옛 길로).
 */
export async function loadStoredScopeBuckets(
  client: CountClient,
  scope: BankScopeDefinition,
  units: readonly string[] | null,
  dimensions: readonly CountDimension[],
): Promise<CountBucket[] | null> {
  if (!bankScopeCountsEnabled()) return null;
  if (
    !dimensions.includes("unit") ||
    dimensions.some((d) => !STORED_DIMENSIONS.includes(d))
  )
    return null;
  const store = storeOverride.getStore() ?? sqlBankScopeStore;
  // 범위를 저장 집계로 셀 수 없게 바뀌었으면(트리거 밖의 표 · 칸 — `bankScopePredicateVersion`) 요청을
  // 깨지 않고 옛 길로 — 새로 고치기 쪽(cron)은 같은 오류를 던져 오류 기록에 남긴다.
  let where: Prisma.ProblemWhereInput;
  let version: string;
  try {
    [where, version] = await Promise.all([
      bankScopeWhere(scope),
      bankScopeVersion(scope),
    ]);
  } catch {
    return null;
  }
  const requested = units
    ? [...new Set(units.map((id) => id.toLowerCase()))]
    : null;
  const families = dimensions.includes("family");
  const snapshot = await store.read(
    client,
    scope.key,
    version,
    requested,
    families,
  );
  if (!snapshot) return null;
  if (snapshot.version !== version) {
    scheduleBankScopeRefresh();
    return null;
  }
  const dirty = new Set(snapshot.dirty);
  if (dirty.size) scheduleBankScopeRefresh();
  const wanted = requested ? new Set(requested) : null;
  const buckets: CountBucket[] = [];
  for (const row of snapshot.units)
    if (!dirty.has(row.unitId) && (!wanted || wanted.has(row.unitId)))
      buckets.push(storedBucket("unit", row));
  if (families)
    for (const row of snapshot.families)
      if (!dirty.has(row.unitId) && (!wanted || wanted.has(row.unitId)))
        buckets.push(storedBucket("family", row));
  const live = [...dirty].filter((id) => !wanted || wanted.has(id));
  if (live.length)
    for (const bucket of await loadQuestionCounts(
      { AND: [where, { unitId: { in: live } }] },
      client,
      dimensions,
      undefined,
      undefined,
      false,
    ))
      if (bucket.axis === "unit" || bucket.axis === "family")
        buckets.push(bucket);
  return buckets;
}

/** 새로 고치는 쪽이 넣을 칸 — 옛 SQL 의 단원 · 문항류 칸 그대로(운영 대조 스크립트도 이것을 쓴다). */
export async function computeBankScopeRows(
  client: CountClient,
  where: Prisma.ProblemWhereInput,
  units: readonly string[] | null,
): Promise<BankScopeRows> {
  const buckets = await loadQuestionCounts(
    units ? { AND: [where, { unitId: { in: [...units] } }] } : where,
    client,
    STORED_DIMENSIONS,
    undefined,
    undefined,
    false,
  );
  return {
    units: buckets
      .filter((b) => b.axis === "unit")
      .map((b) => ({
        unitId: b.key,
        held: b.held,
        available: b.available,
        rowCount: b.rowCount,
      })),
    families: buckets
      .filter((b) => b.axis === "family")
      .map((b) => ({
        unitId: b.key,
        familyKey: b.extra,
        held: b.held,
        available: b.available,
        rowCount: b.rowCount,
      })),
  };
}

export type BankScopeRefreshResult =
  | { status: "off" | "missing" | "busy" | "clean" }
  | {
      status: "refreshed";
      scopes: {
        key: string;
        mode: "full" | "units";
        units: number;
        unitRows: number;
        familyRows: number;
      }[];
      dirtyRows: number;
    };

type TransactionRunner = Pick<typeof db, "$transaction">;

function serializationFailure(error: unknown): boolean {
  const e = error as {
    code?: string;
    message?: string;
    meta?: { code?: string };
  };
  return (
    e?.code === "P2034" ||
    e?.meta?.code === "40001" ||
    /\b40001\b|could not serialize access/i.test(String(e?.message ?? ""))
  );
}

function chunks<T>(rows: readonly T[]): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < rows.length; i += INSERT_CHUNK)
    out.push(rows.slice(i, i + INSERT_CHUNK));
  return out;
}

/**
 * 표지가 남은 단원(판이 다르거나 처음이면 전부)을 다시 세어 바꿔 넣는다. 한 RepeatableRead 거래:
 * advisory try-lock → 상태 · 표지 읽기 → (할 일이 있으면) 상태 줄 upsert(충돌 지점 — 늦은 스냅숏은 40001 로 진다)
 * → 칸 바꿔 넣기 → 이 스냅숏에서 본 표지만 지우기. 실패하면 아무것도 남지 않는다(표지도 그대로).
 */
export async function refreshBankScopeCounts(
  client: TransactionRunner = db,
  options: { timeoutMs?: number } = {},
): Promise<BankScopeRefreshResult> {
  if (!bankScopeCountsEnabled()) return { status: "off" };
  const plans = await Promise.all(
    BANK_SCOPE_COUNT_SCOPES.map(async (scope) => ({
      scope,
      where: await bankScopeWhere(scope),
      version: await bankScopeVersion(scope),
    })),
  );
  try {
    return await client.$transaction(
      async (tx): Promise<BankScopeRefreshResult> => {
        const [lock] = await tx.$queryRaw<{ locked: boolean }[]>(
          Prisma.sql`SELECT pg_try_advisory_xact_lock(${Prisma.raw(REFRESH_LOCK_KEY)}::bigint) AS locked`,
        );
        const [probe] =
          await tx.$queryRaw<{ table: string | null }[]>(bankScopeProbeSql());
        if (!probe?.table) return { status: "missing" };
        if (!lock?.locked) return { status: "busy" };
        const states = new Map(
          (
            await tx.$queryRaw<{ key: string; version: string }[]>(
              Prisma.sql`SELECT scope_key AS key, predicate_version AS version FROM public.bank_scope_count_state`,
            )
          ).map((row) => [row.key, row.version]),
        );
        const [dirty] = await tx.$queryRaw<
          { upto: string | null; units: string[]; rows: number }[]
        >(
          Prisma.sql`SELECT max(id)::text AS upto, COALESCE(array_agg(DISTINCT unit_id::text), ARRAY[]::text[]) AS units, count(*)::int AS rows
            FROM public.bank_scope_dirty_unit`,
        );
        const work = plans.map((plan) => ({
          ...plan,
          units:
            states.get(plan.scope.key) === plan.version
              ? (dirty?.units ?? [])
              : null,
        }));
        if (work.every((w) => w.units && !w.units.length) && !dirty?.rows)
          return { status: "clean" };
        for (const { scope, version } of work)
          await tx.$executeRaw(
            Prisma.sql`INSERT INTO public.bank_scope_count_state (scope_key, predicate_version, refreshed_at)
              VALUES (${scope.key}::text, ${version}::text, now())
              ON CONFLICT (scope_key) DO UPDATE
              SET predicate_version = EXCLUDED.predicate_version, refreshed_at = EXCLUDED.refreshed_at`,
          );
        const scopes = [];
        for (const { scope, where, units } of work) {
          const rows =
            units && !units.length
              ? { units: [], families: [] }
              : await computeBankScopeRows(tx, where, units);
          const only = units
            ? Prisma.sql` AND unit_id = ANY(${units}::uuid[])`
            : Prisma.empty;
          if (!units || units.length) {
            await tx.$executeRaw(
              Prisma.sql`DELETE FROM public.bank_scope_unit_count WHERE scope_key = ${scope.key}::text${only}`,
            );
            await tx.$executeRaw(
              Prisma.sql`DELETE FROM public.bank_scope_family_count WHERE scope_key = ${scope.key}::text${only}`,
            );
          }
          for (const part of chunks(rows.units))
            await tx.$executeRaw(
              Prisma.sql`INSERT INTO public.bank_scope_unit_count (scope_key, unit_id, held, available, row_count)
                SELECT ${scope.key}::text, r.unit_id, r.held, r.available, r.row_count
                FROM jsonb_to_recordset(${JSON.stringify(
                  part.map((row) => ({
                    unit_id: row.unitId,
                    held: row.held,
                    available: row.available,
                    row_count: row.rowCount,
                  })),
                )}::jsonb) AS r(unit_id uuid, held integer, available integer, row_count integer)`,
            );
          for (const part of chunks(rows.families))
            await tx.$executeRaw(
              Prisma.sql`INSERT INTO public.bank_scope_family_count (scope_key, unit_id, family_key, held, available, row_count)
                SELECT ${scope.key}::text, r.unit_id, r.family_key, r.held, r.available, r.row_count
                FROM jsonb_to_recordset(${JSON.stringify(
                  part.map((row) => ({
                    unit_id: row.unitId,
                    family_key: row.familyKey,
                    held: row.held,
                    available: row.available,
                    row_count: row.rowCount,
                  })),
                )}::jsonb) AS r(unit_id uuid, family_key text, held integer, available integer, row_count integer)`,
            );
          scopes.push({
            key: scope.key,
            mode: units ? ("units" as const) : ("full" as const),
            units: units ? units.length : rows.units.length,
            unitRows: rows.units.length,
            familyRows: rows.families.length,
          });
        }
        // 이 스냅숏에 보인 표지만 — 뒤에 확정된 쓰기의 표지는 안 보여 남는다(다음 차례에 다시 센다).
        if (dirty?.upto)
          await tx.$executeRaw(
            Prisma.sql`DELETE FROM public.bank_scope_dirty_unit WHERE id <= ${dirty.upto}::bigint`,
          );
        return { status: "refreshed", scopes, dirtyRows: dirty?.rows ?? 0 };
      },
      {
        isolationLevel: "RepeatableRead",
        maxWait: 10_000,
        timeout: options.timeoutMs ?? 120_000,
      },
    );
  } catch (error) {
    if (serializationFailure(error)) return { status: "busy" };
    throw error;
  }
}

let scheduled = false;
/** 응답 뒤에 한 번 새로 고친다(프로세스 안에서 겹치지 않게). 실패는 삼킨다 — 5분 cron 이 받친다. */
export function scheduleBankScopeRefresh(): void {
  if (scheduled || storeOverride.getStore() || !bankScopeCountsEnabled())
    return;
  scheduled = true;
  try {
    after(async () => {
      try {
        await refreshBankScopeCounts();
      } catch {
        // 다음 요청 · cron 이 다시 한다 — 읽기 응답은 이미 나갔다.
      } finally {
        scheduled = false;
      }
    });
  } catch {
    // 요청 밖(스크립트 · 시험)에서는 `after` 가 던진다 — 예약하지 않는다.
    scheduled = false;
  }
}
