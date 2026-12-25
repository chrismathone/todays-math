// @vitest-environment node
/**
 * 공통수학1 원작 명부 전체의 채택 도구를 메모리 PostgreSQL에서 끝까지 돌린다. 운영 DB는 부르지 않는다.
 *
 * 회복한 849행이 이미 열린 운영 위에서 시작하고, «엔진 문항» 목록은 채택 명부로 연 상태를 흉내 낸다.
 * 저장소의 목록 파일은 바꾸지 않는다.
 *
 *   HIGH_ITEMS_SAMPLE=<폴더> 를 주면 교재를 운영 조판기로 PDF까지 만든다.
 */
import { randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/db", () => ({
  get db() {
    return state.client;
  },
}));
vi.mock("@/lib/problem/highItemEntries.json", async () => {
  const { buildItemEntries, readItemManifest } =
    await import("../../../scripts/qa/high-items/adoption/entries");
  return { default: buildItemEntries(readItemManifest()) };
});

import {
  releaseType,
  typesOf,
  writeType,
} from "../../../scripts/qa/high-gap-audit/adoption/store";
import { readItemManifest } from "../../../scripts/qa/high-items/adoption/entries";
import {
  replayBatch,
  type Batch,
  type ItemManifest,
} from "../../../scripts/qa/high-items/adoption/manifest";
import {
  formatState,
  inspect,
  releaseBatch,
  revertBatch,
  withdrawBatch,
  writeBatch,
  type Absent,
  type Host,
} from "../../../scripts/qa/high-items/adoption/store";
import {
  availableQuickCreateComponents,
  quickCreateInputSchema,
  RECOMMENDED_QUICK_CREATE_COMPONENTS,
  type QuickCreateScope,
} from "@/contracts/textbookQuickCreate.contract";
import type { PendingAdoptionItem } from "@/lib/examStudy/storePendingAdoption";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import { familyIdOf } from "@/lib/generator/familyKey";
import {
  ENGINE_PROBLEM_SQL,
  engineProblemWhere,
  LIVE_HIGH_ENGINE_ENTRIES,
} from "@/lib/problem/engineProvenance";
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
  recoveryManifest,
} from "../helpers/highCommon1World";
import { pglitePrisma } from "../helpers/pglitePrisma";
import type { Db } from "../helpers/textbookPglite";
import { pgliteTextbookDb } from "../helpers/textbookServerWorld";

const manifest = JSON.parse(readItemManifest()) as ItemManifest;
const { batches } = manifest;
/**
 * 이 시험은 승인 표가 없는 운영(엔진 목록으로 판정)을 본다. 표가 DB 에 있으면 공개 도구는 늘 표로 판정하므로
 * (`approvalMode`) 목록으로 판정하라고 적어서 부른다. 표로 판정하는 길은 `engineApprovalSwitchPglite`.
 */
const LIST = false;
/** 명부가 커져도 시험 하나의 제한 시간에 걸리지 않게 차시마다 나누어 돈다. */
const lessons = [...new Set(batches.map((b) => b.lesson))];
const batchesOf = (lesson: string) =>
  batches.filter((b) => b.lesson === lesson);
const ITEM_ROWS = batches.reduce((n, b) => n + b.rows.length, 0);
const scope: QuickCreateScope = { schoolLevel: "high", grade: 1, semester: 1 };
const DIFFICULTIES = ["basic", "standard", "challenge"] as const;
const made = new Map<string, PendingAdoptionItem[]>();
const ledger: Absent[] = [];

let pg: Db;
let db: TextbookDb;
let actor: TextbookActor;
let client: PrismaClient;
let host: Host;
/** 명부의 행을 넣기 전, 명부 밖의 지문 */
let untouched: Awaited<ReturnType<typeof outside>>;

const one = async <T>(sql: string, values: unknown[] = []) =>
  (await pg.query<T>(sql, values)).rows[0]!;
const write = (b: Batch, into = ledger) =>
  writeBatch(host, manifest, b, made.get(b.key)!, (rows) => {
    into.push(...rows);
  });
/** 명부 밖의 모든 문항과 메타데이터의 지문. 어떤 명령도 이것을 바꾸면 안 된다. */
const outside = () =>
  one<{ n: number; hash: string }>(
    `SELECT count(*)::int AS n, md5(string_agg(md5(p::text || coalesce(m::text, '')), '' ORDER BY p.id)) AS hash
     FROM problem p LEFT JOIN problem_metadata m ON m.problem_id = p.id
     WHERE p.external_id IS NULL OR NOT p.external_id = ANY($1::text[])`,
    [batches.flatMap((b) => b.rows.map((r) => r.externalId))],
  );
const statusOf = (b: Batch) =>
  one<{ pending: number; approved: number }>(
    `SELECT count(*) FILTER (WHERE review_status = 'pending')::int AS pending,
       count(*) FILTER (WHERE review_status = 'approved')::int AS approved
     FROM problem WHERE external_id = ANY($1::text[])`,
    [b.rows.map((r) => r.externalId)],
  );
const engineCount = async () =>
  (
    await one<{ n: number }>(
      `SELECT count(*)::int AS n FROM problem p WHERE ${ENGINE_PROBLEM_SQL}`,
    )
  ).n;

beforeAll(async () => {
  const world = await openHighCommon1World(undefined, batches);
  pg = world.pg;
  actor = world.teacher;
  db = pgliteTextbookDb(pg);
  client = pglitePrisma(pg, "high-items-release").client;
  state.client = client;
  // 저장 도구도 제품처럼 Prisma 엔진을 지난다.
  host = client as unknown as Host;
  for (const type of typesOf(recoveryManifest)) {
    await writeType(world.host, recoveryManifest, type, () => {});
    await releaseType(world.host, recoveryManifest, type);
  }
  await pg.query(
    `INSERT INTO bank_read_revision (id, format_version) VALUES (1, $1)
     ON CONFLICT (id) DO UPDATE SET format_version = $1`,
    [manifest.formatVersion],
  );
  untouched = await outside();
}, 240_000);
afterAll(async () => {
  await client?.$disconnect();
  await pg?.close();
});

it.each(lessons)(
  "%s: 명부의 문항이 글자까지 그대로 다시 만들어진다",
  async (lesson) => {
    for (const b of batchesOf(lesson)) {
      const items = await replayBatch(b);
      expect(items).toHaveLength(b.rows.length);
      made.set(b.key, items);
    }
  },
  120_000,
);

it("형식 판이 다르거나, 표기만 다른 같은 발문이 이미 있으면 넣지 않는다", async () => {
  const b = batches[0]!;
  const count = () =>
    one<{ n: number }>("SELECT count(*)::int AS n FROM problem");
  const before = await count();
  const setFormat = (v: string) =>
    pg.query("UPDATE bank_read_revision SET format_version = $1", [v]);
  await setFormat("format-v1:다른판");
  await expect(write(b, [])).rejects.toThrow("형식 판이 다르다");
  await setFormat(manifest.formatVersion);
  expect((await formatState(client, manifest)).ok).toBe(true);

  const item = made.get(b.key)!.find((i) => /\^\d/.test(i.content))!;
  const id = randomUUID();
  await pg.query(
    `INSERT INTO problem (id, unit_id, source, difficulty, problem_type, question_type, content, answer,
       solution, review_status, direct_use_allowed, updated_at)
     VALUES ($1, $2, 'manual', '기본', '계산', '객관식', $3, '①', '풀이', 'pending', false, now())`,
    [id, b.unitId, item.content.replace(/\^(\d)/g, "^{$1}")],
  );
  await expect(write(b, [])).rejects.toThrow("운영에 같은 발문이 있다");
  await pg.query("DELETE FROM problem WHERE id = $1", [id]);
  expect(await count()).toEqual(before);
  // 다시 만든 문항이 명부와 한 글자라도 다르면 되읽기에서 멈춘다.
  const wrong = structuredClone(b);
  wrong.rows[0]!.rowDigest = "0".repeat(64);
  await expect(replayBatch(wrong)).rejects.toThrow("명부와 다른 문항");
}, 240_000);

it.each(lessons)(
  "%s: 명부의 행이 검수 대기로 들어간다",
  async (lesson) => {
    // 묶음마다 50행 — 첫 공개 두 차시의 서술형은 별책 풀이가 한 쪽을 넘는 문항을 뺀 수다(withheld.json).
    for (const b of batchesOf(lesson))
      expect(await write(b)).toEqual({ created: b.rows.length, existing: 0 });
  },
  120_000,
);

it("명부의 모든 행이 들어간 뒤에는 다시 돌려도 늘지 않고, 다른 행은 그대로다", async () => {
  expect(new Set(ledger.map((l) => l.externalId)).size).toBe(ITEM_ROWS);
  for (const b of batches.slice(0, 3))
    expect(await write(b)).toEqual({ created: 0, existing: 50 });
  expect(ledger).toHaveLength(ITEM_ROWS);
  expect(await outside()).toEqual(untouched);
  const report = await inspect(client, manifest, batches, new Map());
  expect(report).toMatchObject({ missing: 0, pending: ITEM_ROWS, approved: 0 });
  expect(report.conflicts).toEqual([]);
  // 출처는 849 + 명부의 행 수로 인정되지만, 검수 대기라 교재 범위에는 849만 보인다.
  expect(LIVE_HIGH_ENGINE_ENTRIES).toHaveLength(849 + ITEM_ROWS);
  expect(await engineCount()).toBe(849 + ITEM_ROWS);
  expect(await client.problem.count({ where: engineProblemWhere })).toBe(
    849 + ITEM_ROWS,
  );
  const { units } = await listQuickCreateUnits(db, scope);
  expect(units.reduce((n, u) => n + u.problemCount, 0)).toBe(849);
}, 600_000);

it("잠기거나 고친 행이 하나라도 있으면 묶음 전체가 열리지 않는다", async () => {
  const b = batches[4]!;
  const id = b.rows[7]!.externalId;
  await pg.query(
    "UPDATE problem SET direct_use_allowed = false WHERE external_id = $1",
    [id],
  );
  await expect(releaseBatch(host, manifest, b, LIST)).rejects.toThrow(
    "다른 상태",
  );
  await pg.query(
    "UPDATE problem SET direct_use_allowed = true WHERE external_id = $1",
    [id],
  );
  await pg.query(
    "UPDATE problem SET answer = answer || ' ' WHERE external_id = $1",
    [id],
  );
  await expect(releaseBatch(host, manifest, b, LIST)).rejects.toThrow(
    "다른 상태",
  );
  await expect(revertBatch(host, b, ledger)).rejects.toThrow("다른 상태");
  expect(await statusOf(b)).toEqual({ pending: 50, approved: 0 });
  await pg.query("DELETE FROM problem WHERE external_id = $1", [id]);
  await expect(releaseBatch(host, manifest, b, LIST)).rejects.toThrow(
    "넣지 않은 행",
  );
  expect(await write(b)).toEqual({ created: 1, existing: 49 });
}, 240_000);

it("그림이 있는 문항은 엔진이 그린 그림 그대로일 때만 열린다", async () => {
  const b = batches.find((x) =>
    made.get(x.key)!.some((i) => i.figureSvg !== null),
  )!;
  const { externalId, figureSvg } = made
    .get(b.key)!
    .find((i) => i.figureSvg !== null)!;
  const set = (column: "figure_source" | "figure_svg", value: string | null) =>
    pg.query(`UPDATE problem SET ${column} = $2 WHERE external_id = $1`, [
      externalId,
      value,
    ]);
  for (const wrong of [null, "scan"]) {
    await set("figure_source", wrong);
    await expect(releaseBatch(host, manifest, b, LIST)).rejects.toThrow(
      "다른 상태",
    );
  }
  await set("figure_source", "engine");
  await set("figure_svg", `${figureSvg} `);
  await expect(releaseBatch(host, manifest, b, LIST)).rejects.toThrow(
    "다른 상태",
  );
  // 그림을 고친 행은 형식 판정도 함께 지워진다. 지우고 다시 넣으면 열린다.
  await pg.query("DELETE FROM problem WHERE external_id = $1", [externalId]);
  expect(await write(b)).toEqual({ created: 1, existing: 49 });
  expect(await releaseBatch(host, manifest, b, LIST)).toEqual({
    opened: 50,
    rows: 50,
  });
  expect(await withdrawBatch(host, b)).toEqual({ withdrawn: 50 });
  // 그림이 없는 문항에 그림 출처만 적힌 행도 받지 않는다.
  const plain = batches[0]!.rows[0]!.externalId;
  await pg.query(
    "UPDATE problem SET figure_source = 'engine' WHERE external_id = $1",
    [plain],
  );
  await expect(releaseBatch(host, manifest, batches[0]!, LIST)).rejects.toThrow(
    "다른 상태",
  );
  await pg.query(
    "UPDATE problem SET figure_source = NULL WHERE external_id = $1",
    [plain],
  );
}, 240_000);

it("되돌리기는 원장에 적힌 검수 대기 행만 지우고, 다시 넣을 수 있다", async () => {
  const b = batches[5]!;
  const before = await outside();
  expect(await revertBatch(host, b, [])).toEqual({ removed: 0, kept: 50 });
  await releaseBatch(host, manifest, b, LIST);
  await expect(revertBatch(host, b, ledger)).rejects.toThrow("withdraw");
  expect(await withdrawBatch(host, b)).toEqual({ withdrawn: 50 });
  expect(await revertBatch(host, b, ledger)).toEqual({ removed: 50, kept: 0 });
  expect(await outside()).toEqual(before);
  expect(await write(b)).toEqual({ created: 50, existing: 0 });
}, 240_000);

type Chosen = {
  id: string;
  unitId: string;
  familyKey: string;
  difficulty: string;
  external: string;
  type: string;
  groupKey: string | null;
};
const rowsOf = async (ids: readonly string[]) =>
  (
    await pg.query<Chosen>(
      `SELECT id::text, unit_id::text AS "unitId", family_key AS "familyKey", difficulty::text,
         external_id AS external, question_type AS type, question_group_key AS "groupKey"
       FROM problem WHERE id = ANY($1::uuid[])`,
      [ids],
    )
  ).rows;
const listed = new Set(LIVE_HIGH_ENGINE_ENTRIES.map((e) => e.externalId));
const fresh = new Set(batches.flatMap((b) => b.rows.map((r) => r.externalId)));
/** 승인된 엔진 행만, 한 유형은 한 번만 */
function expectDistinct(rows: readonly Chosen[]) {
  expect(rows.filter((r) => !listed.has(r.external))).toEqual([]);
  expect(new Set(rows.map(familyIdOf)).size).toBe(rows.length);
}

const books: Record<string, { id: string; editionId: string; rows: Chosen[] }> =
  {};

it.each(lessons)(
  "%s: 승인하면 묶음이 열린다",
  async (lesson) => {
    for (const b of batchesOf(lesson))
      expect(await releaseBatch(host, manifest, b, LIST)).toEqual({
        opened: b.rows.length,
        rows: b.rows.length,
      });
  },
  120_000,
);

it("승인하면 명부의 모든 차시의 교재와 시험지가 만들어진다", async () => {
  expect(await releaseBatch(host, manifest, batches[0]!, LIST)).toEqual({
    opened: 0,
    rows: 50,
  });
  expect(await outside()).toEqual(untouched);

  const { units } = await listQuickCreateUnits(db, scope);
  expect(units.reduce((n, u) => n + u.problemCount, 0)).toBe(849 + ITEM_ROWS);
  const ids = new Set(batches.map((b) => b.unitId));
  const mine = units.filter((u) => ids.has(u.id));
  const LESSONS = lessons.length;
  expect(batches).toHaveLength(LESSONS * 3);
  expect(mine).toHaveLength(LESSONS);
  // 고른 범위에는 원작이 아직 없고 회복한 문항만 있는 차시도 들어 있다.
  const span = units.slice(
    units.indexOf(mine[0]!),
    units.indexOf(mine.at(-1)!) + 1,
  );
  expect(mine.every((u) => span.includes(u))).toBe(true);
  for (const u of mine) {
    expect(u.problemCount).toBeGreaterThanOrEqual(
      batches
        .filter((b) => b.unitId === u.id)
        .reduce((n, b) => n + b.rows.length, 0),
    );
    // 별책 풀이가 한 쪽을 넘어 모든 문항을 뺀 유형(withheld.json — HC10216 셋 · HC10222 하나)은 그 차시에 행이 없다.
    const emptied = batches
      .filter((b) => b.unitId === u.id)
      .reduce(
        (n, b) =>
          n +
          b.familyIds.filter((f) => !b.rows.some((r) => r.familyId === f))
            .length,
        0,
      );
    // HC10232(첫 공개 — 2026-12-25)는 칸마다 유형 수가 정해져 있다(`highItems.test.ts` 의 HC10232_CELLS — 심화상 단답형은 비고
    // 유형 하나인 칸이 있다). 그 차시는 행이 있는 유형의 수를 그대로 기대한다.
    const own = batches.filter((b) => b.unitId === u.id);
    const fixedCells = own.some((b) => b.lesson === "HC10232");
    for (const d of DIFFICULTIES) {
      const tiers: readonly string[] = QUICK_CREATE_DIFFICULTIES[d];
      // «연산» 난도의 원작은 없다. 나머지 난도마다 여섯 유형이다.
      expect(u.families![d]).toBeGreaterThanOrEqual(
        fixedCells
          ? new Set(
              own
                .flatMap((b) => b.rows)
                .filter((r) => tiers.includes(r.difficulty))
                .map((r) => r.familyId),
            ).size
          : tiers.filter((t) => t !== "연산").length * 6 - emptied,
      );
    }
  }

  for (const difficulty of DIFFICULTIES) {
    const created = await createQuickTextbook(
      db,
      actor,
      quickCreateInputSchema.parse({
        ...scope,
        requestId: randomUUID(),
        startUnitId: mine[0]!.id,
        endUnitId: mine.at(-1)!.id,
        difficulty,
        problemCountPerUnit: 8,
        includeConcepts: false,
        components: availableQuickCreateComponents(
          "high",
          RECOMMENDED_QUICK_CREATE_COMPONENTS,
        ),
      }),
      { loadFigure: async () => null },
    );
    const { rows } = await pg.query<{ id: string }>(
      `SELECT s."problem_id"::text AS id FROM "textbook_item" i
         JOIN "textbook_problem_snapshot" s ON s."id" = i."snapshot_id"
       WHERE i."edition_id" = $1 ORDER BY i."order_index"`,
      [created.book.draftEditionId],
    );
    const chosen = await rowsOf(rows.map((r) => r.id));
    expect(chosen).toHaveLength(
      span.reduce((n, u) => n + Math.min(8, u.families![difficulty]), 0),
    );
    expectDistinct(chosen);
    const tiers: readonly string[] = QUICK_CREATE_DIFFICULTIES[difficulty];
    expect(chosen.filter((r) => !tiers.includes(r.difficulty))).toEqual([]);
    expect(chosen.some((r) => fresh.has(r.external))).toBe(true);
    books[difficulty] = {
      id: created.book.id,
      editionId: created.book.draftEditionId!,
      rows: chosen,
    };
  }

  // 시험지 한 벌은 100문항까지다. 차시를 서른씩 나누어 만들고 합쳐서 본다.
  const exam: {
    problems: Awaited<
      ReturnType<typeof composeUnifiedBankProblems>
    >["problems"];
  } = { problems: [] };
  for (let at = 0; at < LESSONS; at += 30) {
    const part = mine.slice(at, at + 30);
    const n = part.length;
    const { problems } = await composeUnifiedBankProblems(
      {
        identity: "question",
        allocations: part.map((u) => ({ unitId: u.id, count: 3 })),
        filters: "sourceGroup=engine",
        formats: { 객관식: n, 단답형: n, 서술형: n },
      } as Parameters<typeof composeUnifiedBankProblems>[0],
      { recentProblemIds: async () => [] },
      true,
    );
    exam.problems.push(...problems);
  }
  const sheet = await rowsOf(exam.problems.map((p) => p.id));
  expect(sheet).toHaveLength(LESSONS * 3);
  expectDistinct(sheet);
  for (const f of ["객관식", "단답형", "서술형"])
    expect(sheet.filter((r) => r.type === f)).toHaveLength(LESSONS);

  if (process.env.HIGH_ITEMS_SAMPLE) {
    const out = path.resolve(process.env.HIGH_ITEMS_SAMPLE);
    mkdirSync(out, { recursive: true });
    writeFileSync(
      path.join(out, `시험지-${LESSONS}차시-3문항씩.md`),
      `# 공통수학1 다항식·방정식과 부등식 시험지 구성 — 형식마다 ${LESSONS}문항\n\n${exam.problems
        .map(
          (p, i) =>
            `## ${i + 1}. ${p.problemCode} · ${p.difficulty}\n\n${p.content}\n\n정답: ${p.answer}\n`,
        )
        .join("\n")}`,
    );
    const browser = await launchExportBrowser();
    const report: Record<string, unknown>[] = [];
    try {
      for (const difficulty of DIFFICULTIES) {
        const exchange = await assembleExchange(
          db,
          books[difficulty]!.editionId,
          {
            exportedAt: new Date().toISOString(),
          },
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
            await one<{ bytes: Uint8Array }>(
              `SELECT "bytes" FROM "textbook_blob" WHERE "sha256" = $1`,
              [assetId],
            )
          ).bytes;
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
          problems: exchange.items.length,
          fresh: books[difficulty]!.rows.filter((r) => fresh.has(r.external))
            .length,
          pages: merged.pageCount,
          solutionPages: solutions.pages.length,
          issues: [...chunks.flatMap((c) => c.issues), ...solutions.issues],
        });
        expect(exchange.pageMap).toHaveLength(exchange.items.length);
      }
    } finally {
      await browser.close();
    }
    writeFileSync(
      path.join(out, "교재-요약.json"),
      JSON.stringify(report, null, 2) + "\n",
    );
  }
}, 600_000);

it("거두면 새 출제에서 빠지고, 이미 만든 교재는 그대로 남는다", async () => {
  expect(Object.keys(books)).toHaveLength(DIFFICULTIES.length);
  // 거두면 새 출제에서 빠지고, 이미 만든 교재의 문항은 그대로 남는다. 쓰인 문항은 지우지도 않는다.
  const kept = () =>
    one<{ hash: string }>(
      `SELECT md5(string_agg(s::text, '' ORDER BY s.id)) AS hash FROM textbook_problem_snapshot s`,
    );
  const snapshots = await kept();
  for (const b of batches) await withdrawBatch(host, b);
  expect(await kept()).toEqual(snapshots);
  const again = await listQuickCreateUnits(db, scope);
  expect(again.units.reduce((n, u) => n + u.problemCount, 0)).toBe(849);
  const used = batches.find((b) =>
    books.standard!.rows.some((r) =>
      b.rows.some((x) => x.externalId === r.external),
    ),
  )!;
  await expect(revertBatch(host, used, ledger)).rejects.toThrow("쓰인 기록");
}, 300_000);
