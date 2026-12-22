/**
 * 운영 DB 읽기 전용 동일성 대조 — 미리 센 범위 수(2026-12-22).
 * 계획: docs/planning/tracks/reports/bank-scope-counts-precompute-20261222.md §5 ④ · §7
 *
 * «새 길의 응답 = 옛 길의 응답»을 시험지 만들기 범위 탐색이 실제로 부르는 응답 전부에서 견준다:
 *   학년 목록 · 학년마다 대단원 · 대단원마다 고른 단원(문항류 켬/끔) · 학년마다 단원 전부 · 최근 출제 빼기 ·
 *   등록 범위가 아닌 조건(옛 셈을 그대로 타야 한다).
 *
 * 새 표는 운영에 없다. 그래서 저장소는 **메모리 판**을 끼운다(`withBankScopeStore`) — 그 칸은 새로 고치는 쪽이
 * 넣을 칸을 같은 함수(`computeBankScopeRows`)로 운영 자료에서 센 것이다. 표지 시나리오(없음 · 몇 단원 ·
 * 한 학년 · 전부 · 판 다름)마다 읽는 쪽의 합치기 · 산 셈 · 응답 모양이 운영 자료 위에서 돈다.
 * 저장소 SQL(읽기 · 쓰기 · 트리거)은 PGlite 시험이 실제 마이그레이션으로 본다.
 *
 * 🔴 쓰지 않는다: 모든 대화형 거래를 `SET TRANSACTION READ ONLY` 로 열고(읽는 길의 형식 채워 쓰기도 돌지 않는다)
 *    바깥 `$executeRaw*` 는 막는다. 새로 고치기 예약도 메모리 저장소를 끼운 동안은 걸리지 않는다.
 *    시작과 끝의 `bank_read_revision.revision` 을 견줘 그 사이 운영 쓰기가 있었는지 적는다.
 *
 *   node --env-file=<.env> node_modules/.bin/tsx --conditions=react-server scripts/qa/bank-scope-counts-parity-live.ts
 */
import { Prisma, PrismaClient } from "@prisma/client";

type Client = PrismaClient;
function readOnly(client: Client): Client {
  return new Proxy(client, {
    get(target, prop) {
      if (prop === "$transaction")
        return (run: unknown, options?: unknown) => {
          if (typeof run !== "function")
            throw new Error("ARRAY_TRANSACTION_BLOCKED");
          return (
            target.$transaction as unknown as (
              fn: (tx: Client) => Promise<unknown>,
              options?: unknown,
            ) => Promise<unknown>
          )(async (tx) => {
            await tx.$executeRawUnsafe("SET TRANSACTION READ ONLY");
            return (run as (tx: Client) => Promise<unknown>)(tx);
          }, options);
        };
      if (prop === "$executeRaw" || prop === "$executeRawUnsafe")
        return () => {
          throw new Error("WRITE_BLOCKED");
        };
      if (prop === "$extends")
        return (...args: unknown[]) =>
          readOnly(
            (target.$extends as unknown as (...a: unknown[]) => Client).apply(
              target,
              args,
            ),
          );
      const value = Reflect.get(target, prop, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}

const raw = new PrismaClient({ log: [] });
(globalThis as { prisma?: Client }).prisma = readOnly(raw);
// 지문은 bank_read_revision 한 줄로(옛 길 재현의 은행 전체 훑기를 운영에 되풀이하지 않는다 — 수와 무관).
process.env.BANK_READ_REVISION = "on";

const sorted = (record: Record<string, number>) =>
  Object.fromEntries(
    Object.entries(record).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
const ms = (start: number) => Math.round(performance.now() - start);

async function main() {
  const { db } = await import("../../src/lib/db");
  const { loadUnifiedBankCurriculum, loadFilteredQuestionScopeCounts } =
    await import("../../src/lib/unifiedPreview");
  const { loadQuestionScopeCounts, unitFamilyCounts } =
    await import("../../src/lib/bankSourceQuestions");
  const { withBankReadFingerprint } =
    await import("../../src/lib/bankReadFingerprint");
  const {
    BANK_SCOPE_COUNT_SCOPES,
    bankScopeVersion,
    bankScopeWhere,
    computeBankScopeRows,
    withBankScopeStore,
  } = await import("../../src/lib/bankScopeCounts");
  type Store = Parameters<typeof withBankScopeStore>[0];
  type Rows = Awaited<ReturnType<typeof computeBankScopeRows>>;

  const revision = async () =>
    (
      await raw.$queryRawUnsafe<{ revision: string }[]>(
        "SELECT revision::text AS revision FROM public.bank_read_revision WHERE id = 1",
      )
    )[0]?.revision ?? null;
  const startRevision = await revision();

  const scope = BANK_SCOPE_COUNT_SCOPES.find((s) => s.key === "engine")!;
  const version = await bankScopeVersion(scope);
  const where = await bankScopeWhere(scope);
  const started = performance.now();
  const rows = (await db.$transaction(
    (tx) => computeBankScopeRows(tx, where, null),
    { isolationLevel: "RepeatableRead", timeout: 300_000, maxWait: 20_000 },
  )) as Rows;
  const storeMs = ms(started);

  const units = await raw.$queryRawUnsafe<
    { id: string; grade: string; chapter: string }[]
  >(
    "SELECT id::text AS id, grade, chapter FROM public.unit ORDER BY order_index, id",
  );
  const grades = [...new Set(units.map((u) => u.grade))];
  const chapters = new Map<string, string[]>();
  for (const unit of units) {
    const key = `${unit.grade}\u0000${unit.chapter}`;
    chapters.set(key, [...(chapters.get(key) ?? []), unit.id]);
  }
  const engineUnits = new Set(rows.units.map((r) => r.unitId));
  const recentIds = (
    await raw.$queryRawUnsafe<{ id: string }[]>(
      `SELECT id::text AS id FROM public.problem
       WHERE pool = 'shared' AND source = 'manual' AND (family_key LIKE 'mid:%' OR family_key LIKE 'elem:%')
       ORDER BY md5(id::text) LIMIT 80`,
    )
  ).map((r) => r.id);

  // 표지 시나리오 — 씨앗 고정(같은 단원을 다시 고른다)
  const pick = (ids: string[], n: number) =>
    [...ids].sort((a, b) => (a.slice(-6) < b.slice(-6) ? -1 : 1)).slice(0, n);
  const engineIds = [...engineUnits];
  const scenarios: { name: string; dirty: string[]; version?: string }[] = [
    { name: "표지 없음", dirty: [] },
    {
      name: "몇 단원(엔진 7 · 범위 밖 3)",
      dirty: [
        ...pick(engineIds, 7),
        ...pick(
          units.map((u) => u.id).filter((id) => !engineUnits.has(id)),
          3,
        ),
      ],
    },
    {
      name: "한 학년 전부(중1)",
      dirty: units.filter((u) => u.grade === "중1").map((u) => u.id),
    },
    { name: "전부", dirty: units.map((u) => u.id) },
    { name: "판 다름", dirty: [], version: "v1:old" },
  ];
  const memoryStore = (
    scenario: (typeof scenarios)[number],
    data: Rows,
  ): Store => ({
    async read(_client, key, expected, only, families) {
      if (key !== scope.key) return null;
      const stored = scenario.version ?? expected;
      const keep = (id: string) => !only || only.includes(id);
      return {
        version: stored,
        dirty: scenario.dirty,
        units:
          stored === expected ? data.units.filter((r) => keep(r.unitId)) : [],
        families:
          stored === expected && families
            ? data.families.filter((r) => keep(r.unitId))
            : [],
      };
    },
  });

  const context = { recentProblemIds: async () => recentIds };
  type Request =
    { kind: "curriculum"; query: string } | { kind: "scope"; query: string };
  const requests: { name: string; request: Request; stored: boolean }[] = [];
  const base = "identity=question&engineOnly=1&sourceGroup=engine";
  requests.push({
    name: "학년 목록",
    request: {
      kind: "curriculum",
      query: `${base}&view=curriculum&availability=1`,
    },
    stored: true,
  });
  for (const grade of grades)
    requests.push({
      name: `대단원 ${grade}`,
      request: {
        kind: "curriculum",
        query: `${base}&view=curriculum&availability=1&grade=${encodeURIComponent(grade)}`,
      },
      stored: true,
    });
  for (const [key, ids] of chapters)
    for (const families of [false, true])
      requests.push({
        name: `단원 ${key.replace("\u0000", " / ")} families=${families}`,
        request: {
          kind: "scope",
          query: `${base}&view=scope-counts&unitIds=${ids.join(",")}${families ? "&families=1" : ""}`,
        },
        stored: true,
      });
  for (const grade of grades)
    requests.push({
      name: `학년 전부 단원 ${grade}`,
      request: {
        kind: "scope",
        query: `${base}&view=scope-counts&families=1&unitIds=${units
          .filter((u) => u.grade === grade)
          .map((u) => u.id)
          .join(",")}`,
      },
      stored: true,
    });
  // 미리 셀 수 없는 것 · 등록 범위가 아닌 것 — 옛 셈 그대로여야 한다
  for (const grade of grades.slice(0, 8)) {
    const ids = units.filter((u) => u.grade === grade).map((u) => u.id);
    requests.push({
      name: `최근 출제 빼기 ${grade}`,
      request: {
        kind: "scope",
        query: `${base}&view=scope-counts&families=1&recent=1&unitIds=${ids.join(",")}`,
      },
      stored: false,
    });
    requests.push({
      name: `난이도 조건 ${grade}`,
      request: {
        kind: "scope",
        query: `${base}&view=scope-counts&families=1&difficulty=${encodeURIComponent("기본")}&unitIds=${ids.join(",")}`,
      },
      stored: false,
    });
  }
  for (const query of [
    "identity=question&engineOnly=1&view=curriculum&availability=1",
    "identity=question&sourceGroup=engine&view=curriculum&availability=1",
    `${base}&difficulty=${encodeURIComponent("기본")}&view=curriculum&availability=1`,
  ])
    requests.push({
      name: `등록 범위 아님 ${query}`,
      request: { kind: "curriculum", query },
      stored: false,
    });

  /** 2026-12-22 이전 `loadQuestionScopeCounts` 본문 그대로(은행 지문 거래 + 옛 셈) */
  async function oldScope(params: URLSearchParams) {
    const families = params.get("families") === "1";
    const filters = new URLSearchParams(params);
    for (const key of ["view", "version", "page", "pageSize", "families"])
      filters.delete(key);
    return db.$transaction(
      (tx) =>
        withBankReadFingerprint(tx, async () => {
          const buckets = await loadFilteredQuestionScopeCounts(
            filters,
            context,
            tx,
            ["unit", ...(families ? ["family" as const] : [])],
          );
          return {
            unitCounts: Object.fromEntries(
              buckets
                .filter((b) => b.axis === "unit")
                .map((b) => [b.key, b.available]),
            ),
            unitFamilies: families ? unitFamilyCounts(buckets) : {},
          };
        }),
      { isolationLevel: "RepeatableRead", timeout: 60_000, maxWait: 20_000 },
    );
  }
  async function answer(request: Request, legacy: boolean) {
    const params = new URLSearchParams(request.query);
    if (legacy && request.kind === "scope") {
      const value = await oldScope(params);
      return {
        unitCounts: sorted(value.unitCounts),
        unitFamilies: sorted(value.unitFamilies),
      };
    }
    if (legacy) process.env.BANK_SCOPE_COUNTS = "off";
    try {
      if (request.kind === "curriculum") {
        const value = await loadUnifiedBankCurriculum(params, context);
        return {
          grades: value.grades,
          chapters: value.chapters,
          gradeCounts: value.gradeCounts,
          chapterCounts: value.chapterCounts,
        };
      }
      const value = await loadQuestionScopeCounts(params, context);
      return {
        unitCounts: sorted(value.unitCounts),
        unitFamilies: sorted(value.unitFamilies),
      };
    } finally {
      delete process.env.BANK_SCOPE_COUNTS;
    }
  }

  const timings: Record<string, number[]> = {};
  const time = async <T>(label: string, run: () => Promise<T>) => {
    const start = performance.now();
    const value = await run();
    (timings[label] ??= []).push(ms(start));
    return value;
  };
  const mismatches: string[] = [];
  let compared = 0;
  const legacy = new Map<string, string>();
  for (const { name, request } of requests)
    legacy.set(
      name,
      JSON.stringify(
        await time(`옛 길 ${request.kind}`, () => answer(request, true)),
      ),
    );
  for (const scenario of scenarios) {
    const store = memoryStore(scenario, rows);
    for (const { name, request, stored } of requests) {
      if (!stored && scenario.name !== "표지 없음") continue;
      const value = JSON.stringify(
        await withBankScopeStore(store, () =>
          time(`새 길 ${scenario.name} ${request.kind}`, () =>
            answer(request, false),
          ),
        ),
      );
      compared++;
      if (value !== legacy.get(name))
        mismatches.push(
          `${scenario.name} · ${name}\n  옛: ${legacy.get(name)!.slice(0, 300)}\n  새: ${value.slice(0, 300)}`,
        );
    }
  }
  // 학년 목록 — 새 길(표지 없음)을 여러 번 재어 분포를 적는다
  const store = memoryStore(scenarios[0]!, rows);
  const gradeList = requests[0]!.request;
  for (let i = 0; i < 10; i++)
    await withBankScopeStore(store, () =>
      time("학년 목록 · 새 길 · 표지 없음 ×10", () => answer(gradeList, false)),
    );
  for (let i = 0; i < 5; i++)
    await time("학년 목록 · 옛 길 ×5", () => answer(gradeList, true));
  // 저장소 SQL 의 왕복을 운영 위에서 흉내 낸다 — 표 확인 문장(운영은 «없음»)과, 같은 크기(단원 360칸)의
  // jsonb 를 돌려주는 문장 하나. 값은 메모리 판의 것을 쓴다(저장소 SQL 의 DB 쪽 비용은 로컬 Postgres 에서 쟀다).
  const { bankScopeProbeSql } = await import("../../src/lib/bankScopeCounts");
  const roundTrips: Store = {
    async read(client, key, expected, only, families) {
      await client.$queryRaw(bankScopeProbeSql());
      await client.$queryRaw(
        Prisma.sql`SELECT jsonb_agg(jsonb_build_array(id::text, 1, 1, 1)) AS units
          FROM (SELECT id FROM public.unit ORDER BY id LIMIT ${only ? only.length : 360}::int) u`,
      );
      return store.read(client, key, expected, only, families);
    },
  };
  for (let i = 0; i < 10; i++)
    await withBankScopeStore(roundTrips, () =>
      time("학년 목록 · 새 길 · 저장소 왕복 흉내 ×10", () =>
        answer(gradeList, false),
      ),
    );
  for (const grade of grades)
    await withBankScopeStore(roundTrips, () =>
      time("대단원 · 새 길 · 저장소 왕복 흉내(학년마다)", () =>
        answer(
          {
            kind: "curriculum",
            query: `${base}&view=curriculum&availability=1&grade=${encodeURIComponent(grade)}`,
          },
          false,
        ),
      ),
    );

  const endRevision = await revision();
  const summary = (values: number[]) => {
    const s = [...values].sort((a, b) => a - b);
    return {
      n: s.length,
      min: s[0],
      median: s[Math.floor(s.length / 2)],
      max: s[s.length - 1],
    };
  };
  console.log(
    JSON.stringify(
      {
        version,
        storeRows: {
          units: rows.units.length,
          families: rows.families.length,
          available: rows.units.reduce((sum, r) => sum + r.available, 0),
          ms: storeMs,
        },
        requests: requests.length,
        scenarios: scenarios.map((s) => `${s.name}(${s.dirty.length})`),
        compared,
        mismatches: mismatches.length,
        revision: { start: startRevision, end: endRevision },
        timings: Object.fromEntries(
          Object.entries(timings).map(([k, v]) => [k, summary(v)]),
        ),
      },
      null,
      1,
    ),
  );
  for (const line of mismatches.slice(0, 10)) console.log(line);
}

main()
  .catch((error) => {
    console.error(
      "PARITY_FAILED",
      String((error as Error)?.message ?? error)
        .replace(/postgres(?:ql)?:\/\/\S+/g, "<url>")
        .slice(0, 400),
    );
    process.exitCode = 1;
  })
  .finally(() => raw.$disconnect());
