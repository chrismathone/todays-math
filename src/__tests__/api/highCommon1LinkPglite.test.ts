// @vitest-environment node
/**
 * 공통수학1 849행이 교재 · 시험지에 실제로 이어지는지를 제품 함수로 본다. 운영 DB 는 부르지 않는다.
 *
 * 두 상태를 잰다. «지금»은 명부를 싣고 아직 승인하지 않은 운영(143 열림 · 279 잠금 · 427 검수 대기),
 * «승인 뒤»는 회복 도구로 모두 연 상태다. 어느 쪽이든 명부 밖의 고등 행은 섞이지 않는다.
 *
 *   HIGH_COMMON1_SAMPLE=<폴더> 를 주면 승인 뒤의 교재를 운영 조판기로 PDF 까지 만든다.
 */
import { randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/db", () => ({
  get db() {
    return state.client;
  },
}));

import {
  releaseType,
  typesOf,
  writeType,
} from "../../../scripts/qa/high-gap-audit/adoption/store";
import {
  availableQuickCreateComponents,
  quickCreateInputSchema,
  RECOMMENDED_QUICK_CREATE_COMPONENTS,
  type QuickCreateInput,
  type QuickCreateScope,
} from "@/contracts/textbookQuickCreate.contract";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import { familyIdOf } from "@/lib/generator/familyKey";
import { LIVE_HIGH_ENGINE_ENTRIES } from "@/lib/problem/engineProvenance";
import type { TextbookActor } from "@/lib/textbook/access";
import {
  mergeTextbookPdfs,
  planTextbookChunks,
  renderSolutionsPdf,
  renderTextbookChunk,
  type TextbookChunkResult,
} from "@/lib/textbook/render/server";
import { assembleExchange } from "@/lib/textbook/server/exchange";
import {
  createQuickTextbook,
  listQuickCreateUnits,
} from "@/lib/textbook/server/quickCreate";
import { QUICK_CREATE_DIFFICULTIES } from "@/lib/textbook/server/quickCreate/context";
import type { TextbookDb } from "@/lib/textbook/server/sql";
import { composeUnifiedBankProblems } from "@/lib/unifiedBankSelection";
import {
  openHighCommon1World,
  recoveryManifest as manifest,
} from "../helpers/highCommon1World";
import { pglitePrisma } from "../helpers/pglitePrisma";
import type { Db } from "../helpers/textbookPglite";
import { pgliteTextbookDb } from "../helpers/textbookServerWorld";

const scope: QuickCreateScope = { schoolLevel: "high", grade: 1, semester: 1 };
const DIFFICULTIES = ["basic", "standard", "challenge"] as const;
const components = availableQuickCreateComponents(
  "high",
  RECOMMENDED_QUICK_CREATE_COMPONENTS,
);
const listed = new Set(manifest.rows.map((r) => r.id));
const deps = { loadFigure: async () => null };

let pg: Db;
let db: TextbookDb;
let actor: TextbookActor;
let client: PrismaClient;
let host: Awaited<ReturnType<typeof openHighCommon1World>>["host"];
/** 자격은 다 갖췄지만 명부에 없는 고등 행 */
const strangers: string[] = [];

type Chosen = {
  id: string;
  unitId: string;
  familyKey: string;
  difficulty: string;
  groupKey: string | null;
};
const rowsOf = async (ids: readonly string[]) =>
  (
    await pg.query<Chosen>(
      `SELECT id::text, unit_id::text AS "unitId", family_key AS "familyKey",
         difficulty::text, question_group_key AS "groupKey"
       FROM problem WHERE id = ANY($1::uuid[])`,
      [ids],
    )
  ).rows;
/** 한 차시에 같은 유형이나 같은 발문의 두 형식이 함께 들어가지 않는다. */
function expectDistinct(rows: readonly Chosen[]) {
  expect(rows.filter((r) => !listed.has(r.id))).toEqual([]);
  expect(new Set(rows.map(familyIdOf)).size).toBe(rows.length);
  const groups = rows.flatMap((r) => (r.groupKey ? [r.groupKey] : []));
  expect(new Set(groups).size).toBe(groups.length);
}

const catalog = () => listQuickCreateUnits(db, scope);
async function makeBook(difficulty: QuickCreateInput["difficulty"]) {
  const { units } = await catalog();
  const made = await createQuickTextbook(
    db,
    actor,
    quickCreateInputSchema.parse({
      ...scope,
      requestId: randomUUID(),
      startUnitId: units[0]!.id,
      endUnitId: units.at(-1)!.id,
      difficulty,
      problemCountPerUnit: 8,
      includeConcepts: false,
      components,
    }),
    deps,
  );
  const { rows } = await pg.query<{ id: string }>(
    `SELECT s."problem_id"::text AS id FROM "textbook_item" i
       JOIN "textbook_problem_snapshot" s ON s."id" = i."snapshot_id"
     WHERE i."edition_id" = $1 ORDER BY i."order_index"`,
    [made.book.draftEditionId],
  );
  const chosen = await rowsOf(rows.map((r) => r.id));
  expect(chosen).toHaveLength(made.problemCount);
  expectDistinct(chosen);
  const tiers: readonly string[] = QUICK_CREATE_DIFFICULTIES[difficulty];
  expect(chosen.filter((r) => !tiers.includes(r.difficulty))).toEqual([]);
  // 화면이 말한 유형 수가 담을 수 있는 상한이고, 문항이 모자라지 않으면 그만큼 담긴다.
  const families = units.map((u) => u.families![difficulty]);
  expect(made.problemCount).toBeLessThanOrEqual(
    families.reduce((n, v) => n + Math.min(v, 8), 0),
  );
  return { made, chosen, familyTotal: families.reduce((n, v) => n + v, 0) };
}
async function compose(count: number, extra: Record<string, unknown> = {}) {
  const { units } = await catalog();
  const result = await composeUnifiedBankProblems(
    {
      identity: "question",
      allocations: units.map((u) => ({ unitId: u.id, count })),
      filters: "sourceGroup=engine",
      ...extra,
    },
    { recentProblemIds: async () => [] },
    true,
  );
  const chosen = await rowsOf(result.problems.map((p) => p.id));
  expectDistinct(chosen);
  return { result, chosen };
}

beforeAll(async () => {
  const world = await openHighCommon1World();
  ({ pg, host } = world);
  actor = world.teacher;
  db = pgliteTextbookDb(pg);
  client = pglitePrisma(pg, "high-common1-link").client;
  state.client = client;
  // 명부의 행과 같은 차시에, 승인되고 열린 «명부 밖» 고등 행을 둔다. 한 번이라도 뽑히면 아래가 운다.
  const unitId = manifest.rows[0]!.unitId;
  const key = manifest.rows[0]!.familyKey;
  for (const [source, family, external] of [
    ["manual", key, `engine-high:${key}|s1|v999|단답형`],
    ["manual", null, null],
    ["school_textbook", null, `tb-${randomUUID()}`],
    ["past_exam", null, `exam-${randomUUID()}`],
    ["transformed", key, null],
  ] as const) {
    const id = randomUUID();
    strangers.push(id);
    await pg.query(
      `INSERT INTO problem (id, unit_id, source, difficulty, problem_type, question_type, content, answer,
         solution, family_key, external_id, review_status, direct_use_allowed, updated_at)
       VALUES ($1, $2, $3::problem_source, '기본', '계산', '단답형', $4, '$1$', '풀이', $5, $6, 'approved', true, now())`,
      [id, unitId, source, `명부 밖 문항 ${id}`, family, external],
    );
  }
  for (const type of typesOf(manifest))
    await writeType(host, manifest, type, () => {});
}, 180_000);
afterAll(async () => {
  await client?.$disconnect();
  await pg?.close();
});

describe("승인 전 — 지금의 운영", () => {
  it("53차시 가운데 열려 있던 143행의 10차시에만 문항이 있다", async () => {
    const { units } = await catalog();
    expect(units).toHaveLength(53);
    expect(units.filter((u) => u.problemCount > 0)).toHaveLength(10);
    expect(units.reduce((n, u) => n + u.problemCount, 0)).toBe(143);
  });

  it("교재와 시험지는 열린 행만 담는다. 잠긴 행 · 검수 대기 · 명부 밖은 없다", async () => {
    const open = new Set(
      (
        await pg.query<{ id: string }>(
          `SELECT id::text FROM problem WHERE direct_use_allowed AND review_status = 'approved'`,
        )
      ).rows.map((r) => r.id),
    );
    const { chosen } = await makeBook("standard");
    const exam = await compose(1);
    expect(chosen.length).toBeGreaterThan(0);
    expect(exam.chosen).toHaveLength(10);
    for (const r of [...chosen, ...exam.chosen])
      expect(open.has(r.id)).toBe(true);
  }, 60_000);
});

describe("승인 뒤", () => {
  const books: Record<string, Awaited<ReturnType<typeof makeBook>>> = {};
  beforeAll(async () => {
    for (const type of typesOf(manifest))
      await releaseType(host, manifest, type);
  }, 120_000);

  it("25차시 · 849문항이 보이고 나머지 28차시는 0 이다", async () => {
    const { units } = await catalog();
    const stocked = units.filter((u) => u.problemCount > 0);
    expect(stocked).toHaveLength(25);
    expect(units.reduce((n, u) => n + u.problemCount, 0)).toBe(849);
    expect(new Set(stocked.map((u) => u.id))).toEqual(
      new Set(LIVE_HIGH_ENGINE_ENTRIES.map((e) => e.unitId)),
    );
    for (const u of units.filter((x) => x.problemCount === 0))
      expect(u.families).toEqual({ basic: 0, standard: 0, challenge: 0 });
  });

  it("세 난이도 모두 전 범위 교재가 만들어지고, 한 유형은 한 번만 나온다", async () => {
    for (const difficulty of DIFFICULTIES) {
      books[difficulty] = await makeBook(difficulty);
      expect(books[difficulty].chosen.length).toBeGreaterThan(0);
      expect(books[difficulty].made.conceptCount).toBe(0);
    }
    const { rows } = await pg.query<{ title: string; code: string }>(
      `SELECT "title", "display_code" AS code FROM "textbook" WHERE "id" = $1`,
      [books.standard!.made.book.id],
    );
    expect(rows).toEqual([{ title: "공통수학1 자동 교재", code: "공통수학1" }]);
  }, 120_000);

  it("시험지도 같은 행만 고르고 형식 조건을 지킨다", async () => {
    const one = await compose(1);
    expect(one.chosen).toHaveLength(25);
    const many = await compose(1, {
      allocations: (await catalog()).units
        .filter((u) => u.problemCount > 0)
        .map((u) => ({ unitId: u.id, count: 1 })),
      formats: { 객관식: 10, 단답형: 15 },
    });
    expect(many.result.formats).toEqual([
      { format: "객관식", requested: 10, actual: 10 },
      { format: "단답형", requested: 15, actual: 15 },
    ]);
    // 한 차시에서 유형 수보다 많이 달라고 해도 같은 유형을 되풀이하지 않는다.
    const deep = await compose(1, {
      allocations: [{ unitId: one.chosen[0]!.unitId, count: 30 }],
    });
    expect(deep.chosen.length).toBeLessThan(30);
    if (process.env.HIGH_COMMON1_SAMPLE) {
      const out = path.resolve(process.env.HIGH_COMMON1_SAMPLE);
      mkdirSync(out, { recursive: true });
      const text = many.result.problems.map(
        (p, i) =>
          `## ${i + 1}. ${p.problemCode} · ${p.difficulty}\n\n${p.content}\n\n정답: ${p.answer}\n`,
      );
      writeFileSync(
        path.join(out, "시험지-25차시-1문항씩.md"),
        `# 공통수학1 시험지 구성 — 객관식 10 · 단답형 15\n\n${text.join("\n")}`,
      );
    }
    // 시험지에 담긴 문항을 빼고 다시 고르면 그 유형의 다른 판 · 다른 형식도 나오지 않는다.
    const again = await compose(1, {
      excludeIds: one.chosen.map((r) => r.id),
    });
    const used = new Set(one.chosen.map(familyIdOf));
    expect(again.chosen.filter((r) => used.has(familyIdOf(r)))).toEqual([]);
  }, 60_000);

  it("명부 밖의 행은 자격이 있어도 어디에도 담기지 않았다", async () => {
    const { rows } = await pg.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM "textbook_problem_snapshot" WHERE "problem_id" = ANY($1::uuid[])`,
      [strangers],
    );
    expect(rows).toEqual([{ n: 0 }]);
  });

  it.skipIf(!process.env.HIGH_COMMON1_SAMPLE)(
    "운영 조판기로 학생용과 정답과 해설 PDF 를 만든다",
    async () => {
      const out = path.resolve(process.env.HIGH_COMMON1_SAMPLE!);
      mkdirSync(out, { recursive: true });
      const browser = await launchExportBrowser();
      const report: Record<string, unknown>[] = [];
      try {
        for (const difficulty of DIFFICULTIES) {
          const { made, familyTotal } = books[difficulty]!;
          const exchange = await assembleExchange(
            db,
            made.book.draftEditionId!,
            { exportedAt: new Date().toISOString() },
          );
          const officialOrigin = "https://textbook-qa.example.org";
          exchange.qrTargets = exchange.items.map((item, i) => {
            item.qrTargetId = `qr-${i}`;
            const slug = `sample_target_${String(i).padStart(8, "0")}`;
            return {
              qrTargetId: item.qrTargetId,
              editionId: exchange.edition.editionId,
              itemId: item.itemId,
              slug,
              url: `${officialOrigin}/q/${slug}`,
            };
          });
          const readAsset = async (assetId: string) =>
            (
              await pg.query<{ bytes: Uint8Array }>(
                `SELECT "bytes" FROM "textbook_blob" WHERE "sha256" = $1`,
                [assetId],
              )
            ).rows[0]!.bytes;
          const chunks: (TextbookChunkResult & { sectionIndices: number[] })[] =
            [];
          let next = 1;
          for (const sectionIndices of planTextbookChunks(exchange, 2, {
            draftPageFlow: false,
          })) {
            const chunk = await renderTextbookChunk({
              exchange,
              officialOrigin,
              readAsset,
              sectionIndices,
              firstPhysicalPageIndex: next,
              variant: "student",
              browser,
            });
            next = chunk.nextPhysicalPageIndex;
            chunks.push({ ...chunk, sectionIndices });
          }
          const merged = await mergeTextbookPdfs(chunks, undefined, browser);
          exchange.pageMap = chunks.flatMap((c) => c.pageMap);
          const solutions = await renderSolutionsPdf({
            exchange,
            readAsset,
            studentChunks: chunks,
            browser,
          });
          writeFileSync(path.join(out, `교재-${difficulty}.pdf`), merged.pdf);
          writeFileSync(
            path.join(out, `교재-${difficulty}-정답과해설.pdf`),
            solutions.pdf,
          );
          report.push({
            difficulty,
            problems: made.problemCount,
            familyTotal,
            pages: merged.pageCount,
            solutionPages: solutions.pages.length,
            issues: [...chunks.flatMap((c) => c.issues), ...solutions.issues],
            warnings: made.warnings.length,
          });
          expect(exchange.pageMap).toHaveLength(made.problemCount);
        }
      } finally {
        await browser.close();
      }
      writeFileSync(
        path.join(out, "교재-요약.json"),
        JSON.stringify(report, null, 2) + "\n",
      );
    },
    240_000,
  );
});
