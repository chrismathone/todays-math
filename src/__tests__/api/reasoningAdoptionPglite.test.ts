// @vitest-environment node
/** The app's SQL, migration triggers and readers run in memory. PGlite queues
 * transactions on one connection, so this cannot measure physical lock contention. */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { NextRequest } from "next/server";
import { Prisma, type Problem } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import { bindPrismaPglite } from "../helpers/prismaPglite";
import {
  type Db,
  insertBook,
  insertSection,
  openTextbookDb,
  revisionOf,
} from "../helpers/textbookPglite";
import {
  insertTeacher,
  pgliteTextbookDb,
  requestKey,
} from "../helpers/textbookServerWorld";

const local = vi.hoisted(() => ({
  transaction: vi.fn(),
  findUnique: vi.fn(),
  findMany: vi.fn(),
  auth: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({
  db: {
    $transaction: local.transaction,
    problem: { findUnique: local.findUnique, findMany: local.findMany },
  },
}));
vi.mock("@/lib/auth", () => ({ auth: local.auth }));
vi.mock("@/lib/errorLog/record", () => ({ recordErrorLog: vi.fn() }));
vi.mock("@/lib/mathgen-engine/transport", () => ({
  requestEngine: () => {
    throw new Error("Local renderer only");
  },
}));

import { POST } from "@/app/api/problems/reasoning/adopt/route";
import { PATCH } from "@/app/api/problems/[id]/review-status/route";
import type { ExamStudyCourse } from "@/contracts/examStudy.contract";
import { serializeNativeSolution } from "@/contracts/nativeDescriptive.contract";
import { problemResponseSchema } from "@/contracts/problem.contract";
import { reasoningAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import { prepareReasoningAdoption } from "@/lib/examStudy/adoptReasoning";
import { bankSolution } from "@/lib/examStudy/briefSolution";
import {
  storeReasoningAdoption,
  ReasoningAdoptionConflict,
} from "@/lib/examStudy/adoptReasoningStore";
import { REASONING_STUDY_FAMILIES } from "@/lib/examStudy/families/reasoning";
import { seedFrom, sha256 } from "@/lib/examStudy/identity";
import { generate } from "@/lib/examStudyRoutes";
import { findEligibleProblems } from "@/lib/findEligibleProblems";
import { balanceDifficulty } from "@/lib/generator/balanceDifficulty";
import { ACTUAL_FORMAT_VERSION } from "@/lib/problem/actualFormat";
import { PROBLEM_BANK_ORDER_BY } from "@/lib/problem/problemOrder";
import {
  actualFormatDigestSql,
  questionPageSql,
  questionPredicateSql,
} from "@/lib/problem/questionCountSql";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { problemIneligibleCode } from "@/lib/problemEligibility";
import { findQueue } from "@/lib/review/queues";
import type { TextbookActor } from "@/lib/textbook/access";
import { captureItems } from "@/lib/textbook/server/items";
import { toBankProblem } from "@/lib/unifiedPreview";

let pg: Db;
let teacher: TextbookActor;
const origin = "http://localhost";
const url = `${origin}/api/problems/reasoning/adopt`;
const headers = { origin, "content-type": "application/json" };

type Client = Pick<Db, "query">;
type BankRow = Problem & {
  unit: { grade: string; chapter: string; section: string };
};
async function read(client: Client, where: Prisma.Sql) {
  const sql = Prisma.sql`SELECT p.*, jsonb_build_object('grade', u.grade, 'chapter', u.chapter, 'section', u.section) AS unit
    FROM problem p JOIN unit u ON p.unit_id = u.id WHERE ${where} ORDER BY p.problem_code`;
  const rows = await bindPrismaPglite(client).query(sql.text, sql.values);
  return rows.map(
    (row) =>
      Object.fromEntries(
        Object.entries(row).map(([key, value]) => [
          key.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase()),
          value,
        ]),
      ) as BankRow,
  );
}

type ById = { where: { id: string } };
function adapter(client: Client) {
  return {
    $queryRaw: (sql: Prisma.Sql) =>
      bindPrismaPglite(client).query(sql.text, sql.values),
    $executeRaw: async (sql: Prisma.Sql) => {
      await bindPrismaPglite(client).query(sql.text, sql.values);
    },
    problem: {
      // Only the existing review-status endpoint uses this Prisma model call.
      async update({ where, data }: ById & { data: { reviewStatus: string } }) {
        expect(data).toEqual({ reviewStatus: "approved" });
        await client.query(
          "UPDATE problem SET review_status=$2::review_status WHERE id=$1::uuid",
          [where.id, data.reviewStatus],
        );
        return (await read(client, Prisma.sql`p.id = ${where.id}::uuid`))[0];
      },
    },
  };
}

beforeAll(async () => {
  vi.stubEnv("AUTH_URL", origin);
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("STUDIO_ENGINE_URL", "");
  pg = await openTextbookDb();
  await pg.exec(
    readFileSync(
      "supabase/migrations/20261018063016_question_group_identity.sql",
      "utf8",
    ),
  );
  teacher = await insertTeacher(pg);
  local.auth.mockResolvedValue({
    user: {
      ...teacher,
      role: "director",
      menus: ["bank", "textbook"],
      approvalStatus: "approved",
    },
  });
  local.transaction.mockImplementation(
    (run: (tx: ReturnType<typeof adapter>) => Promise<unknown>) =>
      pg.transaction((tx) => run(adapter(tx))),
  );
  local.findUnique.mockImplementation(
    async ({ where }: ById) =>
      (await read(pg, Prisma.sql`p.id = ${where.id}::uuid`))[0],
  );
  local.findMany.mockImplementation(
    ({ where }: { where: Record<string, unknown> }) =>
      read(pg, questionPredicateSql(where)),
  );
  await pg.query(
    `INSERT INTO unit (id, grade, chapter, section, order_index, problem_code_prefix)
    SELECT gen_random_uuid(), grade, chapter, section, "orderIndex", prefix
    FROM jsonb_to_recordset($1::jsonb) AS u(grade text, chapter text, section text, "orderIndex" int, prefix text)`,
    [JSON.stringify(buildUnitCodePrefixes(CURRICULUM_UNITS))],
  );
}, 120_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await pg?.close();
});

async function preview(course: ExamStudyCourse, familyIds: string[], seed = 7) {
  const current = await generate(new Request(url), {
    course,
    familyIds,
    seed,
    count: familyIds.length,
    format: "서술형",
    maxPerFamily: 1,
  });
  const input = reasoningAdoptionRequestSchema.parse({
    recipe: current.recipe,
    expectedDigest: current.digest,
    itemIds: current.questions.map((q) => q.id),
  });
  return { input, current, rows: prepareReasoningAdoption(input, current) };
}
async function approve(id: string) {
  const response = await PATCH(
    new NextRequest(`${origin}/api/problems/${id}/review-status`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ reviewStatus: "approved" }),
    }),
    { params: Promise.resolve({ id }) },
  );
  expect(response.status).toBe(200);
  return problemResponseSchema.parse(await response.json()).data;
}
const bankPageSize = 30;
async function bankPage(unitId: string, review = false, offset = 0) {
  const where = {
    pool: "shared" as const,
    unitId,
    ...(review ? findQueue("pending").where : {}),
  };
  const sql = questionPageSql(
    where,
    PROBLEM_BANK_ORDER_BY,
    !review,
    "descriptive",
    offset,
    bankPageSize,
    new Map(),
  )!;
  return bindPrismaPglite(pg).query<{ id: string }>(sql.text, sql.values);
}

const stockManifest = process.env.WRITTEN_STOCK_ADOPTION_MANIFEST;
it.skipIf(!stockManifest)(
  "replays the stock manifest through the director-only route on an empty local bank",
  async () => {
    const manifest: {
      endpoint: { method: string; path: string; contentType: string };
      requests: {
        grade: string;
        request: unknown;
        reseededRequest?: unknown;
        expected: {
          stockId: string;
          lessonKey: string;
          lessonCode?: string;
          difficulty: string;
          contentDigest: string;
          preparedRowDigest?: string;
          svgSha256?: string | null;
        }[];
      }[];
    } = JSON.parse(readFileSync(stockManifest!, "utf8"));
    expect(manifest.endpoint).toEqual({
      method: "POST",
      path: new URL(url).pathname,
      contentType: "application/json",
    });
    expect(await read(pg, Prisma.sql`TRUE`)).toEqual([]);
    const submit = (value: unknown) =>
      POST(
        new Request(url, {
          method: manifest.endpoint.method,
          headers,
          body: JSON.stringify(value),
        }),
      );
    local.auth.mockResolvedValueOnce({
      user: {
        ...teacher,
        role: "teacher",
        menus: ["bank", "textbook"],
        approvalStatus: "approved",
      },
    });
    const denied = await submit(manifest.requests[0].request);
    expect(denied.status).toBe(403);
    expect(await read(pg, Prisma.sql`TRUE`)).toEqual([]);

    const evidence = [];
    for (const group of manifest.requests) {
      const body = reasoningAdoptionRequestSchema.parse(group.request);
      const current = await generate(new Request(url), body.recipe);
      const selected = prepareReasoningAdoption(body, current);
      expect(selected.map((item) => item.externalId)).toEqual(
        group.expected.map((item) => item.stockId),
      );
      expect(
        body.itemIds.map(
          (id) =>
            current.questions.find((item) => item.id === id)?.contentDigest,
        ),
      ).toEqual(group.expected.map((item) => item.contentDigest));
      const first = await submit(body);
      expect(first.status).toBe(200);
      const firstResult = await first.json();
      expect(firstResult).toEqual({
        data: { created: group.expected.length, existing: 0 },
      });
      const ids = new Set(group.expected.map((item) => item.stockId));
      const bankBeforeRetry = await read(pg, Prisma.sql`TRUE`);
      const saved = bankBeforeRetry.filter(
        (row) => row.externalId && ids.has(row.externalId),
      );
      expect(saved).toHaveLength(group.expected.length);
      for (const [index, expected] of group.expected.entries()) {
        const row = saved.find((row) => row.externalId === expected.stockId);
        expect(row).toBeDefined();
        const { content, answer, solution, figureSvg } = selected[index];
        if (expected.preparedRowDigest !== undefined) {
          expect(sha256(selected[index])).toBe(expected.preparedRowDigest);
        }
        if (expected.lessonCode !== undefined) {
          expect(row!.problemCode.slice(0, 6)).toBe(expected.lessonCode);
        }
        if (expected.svgSha256 !== undefined) {
          const actualSha256 = row!.figureSvg
            ? createHash("sha256").update(row!.figureSvg).digest("hex")
            : null;
          expect(actualSha256).toBe(expected.svgSha256);
        }
        expect(row).toMatchObject({
          pool: "shared",
          reviewStatus: "pending",
          difficulty: expected.difficulty,
          actualFormat: "descriptive",
          content,
          answer,
          solution,
          figureSvg,
        });
        expect(
          [row!.unit.grade, row!.unit.chapter, row!.unit.section].join("::"),
        ).toBe(expected.lessonKey);
        expect(problemIneligibleCode(row!)).toBe("notApproved");
        const metadata = await pg.query(
          "SELECT content_domain, ability_domain, type_key, provenance, details FROM public.problem_metadata WHERE problem_id=$1::uuid",
          [row!.id],
        );
        expect(metadata.rows).toEqual([
          {
            content_domain: selected[index].metadata.contentDomain,
            ability_domain: "reasoning",
            type_key: selected[index].metadata.typeKey,
            provenance: "engine",
            details: selected[index].metadata.details,
          },
        ]);
        expect(selected[index].metadata.details.rubric).toBeDefined();
        expect(
          selected[index].metadata.details.conceptLinks?.length,
        ).toBeGreaterThan(0);
      }
      const retry = await submit(body);
      expect(retry.status).toBe(200);
      const retryResult = await retry.json();
      expect(retryResult).toEqual({
        data: { created: 0, existing: saved.length },
      });
      expect(await read(pg, Prisma.sql`TRUE`)).toEqual(bankBeforeRetry);
      let reseededResult;
      if (group.reseededRequest !== undefined) {
        const reseeded = reasoningAdoptionRequestSchema.parse(
          group.reseededRequest,
        );
        expect(reseeded.recipe.seed).not.toEqual(body.recipe.seed);
        expect(reseeded.expectedDigest).not.toEqual(body.expectedDigest);
        const response = await submit(reseeded);
        expect(response.status).toBe(200);
        reseededResult = await response.json();
        expect(reseededResult).toEqual({
          data: { created: 0, existing: saved.length },
        });
        expect(await read(pg, Prisma.sql`TRUE`)).toEqual(bankBeforeRetry);
      }
      evidence.push({
        grade: group.grade,
        first: firstResult.data,
        retry: retryResult.data,
        ...(reseededResult ? { reseeded: reseededResult.data } : {}),
        pending: saved.length,
        eligible: 0,
      });
    }
    const bank = await read(pg, Prisma.sql`TRUE`);
    expect(bank).toHaveLength(
      manifest.requests.flatMap((group) => group.expected).length,
    );
    for (const [unitId, rows] of Map.groupBy(bank, (row) => row.unitId)) {
      const reviewPages = [];
      for (let offset = 0; offset < rows.length; offset += bankPageSize) {
        reviewPages.push(...(await bankPage(unitId, true, offset)));
      }
      expect(reviewPages.map(({ id }) => id).sort()).toEqual(
        rows.map(({ id }) => id).sort(),
      );
      expect(await bankPage(unitId)).toEqual([]);
      expect(await findEligibleProblems({ unitIds: [unitId] })).toEqual([]);
    }
    const proof = process.env.WRITTEN_STOCK_ADOPTION_PROOF;
    if (proof)
      writeFileSync(
        proof,
        JSON.stringify(
          {
            store: "in-memory PGlite",
            nonDirectorStatus: denied.status,
            requests: evidence,
          },
          null,
          2,
        ) + "\n",
        { mode: 0o600 },
      );
    // Keep this optional manifest replay independent of the older route fixtures.
    await pg.exec("DELETE FROM problem");
  },
  180_000,
);

it("makes the J20305 application written question eligible after director review", async () => {
  const current = await generate(new Request(url), {
    course: "중2",
    familyIds: ["reasoning-m2-application-special-system-box-weighing"],
    difficulty: "응용",
    format: "서술형",
    seed: 20261216,
    count: 1,
    maxPerFamily: 1,
  });
  const input = reasoningAdoptionRequestSchema.parse({
    recipe: current.recipe,
    expectedDigest: current.digest,
    itemIds: current.questions.map((item) => item.id),
  });
  const [candidate] = prepareReasoningAdoption(input, current);
  const response = await POST(
    new Request(url, { method: "POST", headers, body: JSON.stringify(input) }),
  );
  expect(response.status).toBe(200);
  const stored = await read(
    pg,
    Prisma.sql`p.external_id = ${candidate.externalId}`,
  );
  expect(stored).toHaveLength(1);
  const [row] = stored;
  expect(row).toMatchObject({
    problemCode: expect.stringMatching(/^J20305-/),
    difficulty: "응용",
    actualFormat: "descriptive",
    reviewStatus: "pending",
  });
  expect(await findEligibleProblems({ unitIds: [row.unitId] })).toEqual([]);
  await approve(row.id);
  expect(await bankPage(row.unitId)).toEqual([{ id: row.id }]);
  expect(await findEligibleProblems({ unitIds: [row.unitId] })).toMatchObject([
    { id: row.id, difficulty: "응용", familyKey: candidate.familyKey },
  ]);
}, 60_000);

describe("새 서술형의 검수 대기와 승인 후 재사용", () => {
  it("기본·응용·심화하 선택분만 검수 대기에 한 번 보관한다", async () => {
    const families = [
      "reasoning-g6-foundation-apex",
      "reasoning-g6-foundation-wheels",
      "reasoning-g6-foundation-join",
      "reasoning-g6-paper-transfer",
    ];
    const grade = Prisma.sql`u.grade = '초6'`;
    const { current, input } = await preview("초6", families);
    expect(current.questions).toHaveLength(4);
    expect(await read(pg, grade)).toEqual([]);
    const selected = current.questions.filter(
      (q) => q.familyId !== families[3],
    );
    expect(selected.map((q) => q.difficulty)).toEqual([
      "기본",
      "응용",
      "심화하",
    ]);
    const adopt = async (submission: typeof input) => {
      const response = await POST(
        new Request(url, {
          method: "POST",
          headers,
          body: JSON.stringify(submission),
        }),
      );
      expect(response.status).toBe(200);
      return (await response.json()).data;
    };
    const choice = { ...input, itemIds: selected.map((q) => q.id) };
    expect(await adopt(choice)).toEqual({ created: 3, existing: 0 });
    const saved = await read(pg, grade);
    expect(saved).toHaveLength(3);
    for (const item of selected) {
      const row = saved.find(
        (r) => r.familyKey === "reasoning:" + item.familyId,
      )!;
      expect(row).toMatchObject({
        pool: "shared",
        reviewStatus: "pending",
        directUseAllowed: true,
        questionType: "서술형",
        actualFormat: "descriptive",
        difficulty: item.difficulty,
        content: item.content,
        answer: item.answer,
        solution: serializeNativeSolution(
          bankSolution(row.externalId!, item.solution),
          item.rubric!,
        ),
        unit: { grade: "초6", section: item.unitSections[0] },
      });
      expect(problemIneligibleCode(row)).toBe("notApproved");
      expect(await bankPage(row.unitId, true)).toEqual([{ id: row.id }]);
      expect(await bankPage(row.unitId)).toEqual([]);
    }
    expect(await adopt(choice)).toEqual({ created: 0, existing: 3 });
    const nextCycle = await preview(
      "초6",
      families.slice(0, 3),
      input.recipe.seed + 16,
    );
    expect(await adopt(nextCycle.input)).toEqual({ created: 0, existing: 3 });
    expect(await read(pg, grade)).toEqual(saved);
  }, 60_000);

  it("keeps the selected drawing and full rubric through bank, review, exam and textbook capture", async () => {
    const { input, current } = await preview("중3", [
      "reasoning-m3-secant-areas",
      "reasoning-m3-spread",
    ]);
    const item = current.questions.find((q) => q.figureSvg)!;
    const body = JSON.stringify({ ...input, itemIds: [item.id] });
    const adopt = () =>
      POST(new Request(url, { method: "POST", headers, body }));
    const response = await adopt();
    expect(await response.json()).toEqual({
      data: { created: 1, existing: 0 },
    });
    const grade = Prisma.sql`u.grade = '중3'`;
    const all = await read(pg, grade);
    expect(all).toHaveLength(1);
    const [row] = all;
    const solution = serializeNativeSolution(item.solution, item.rubric!);
    expect(row).toMatchObject({
      userId: teacher.id,
      source: "manual",
      pool: "shared",
      reviewStatus: "pending",
      directUseAllowed: true,
      originProblemId: null,
      sourceMaterialId: null,
      sourceFile: null,
      examId: null,
      school: null,
      questionGroupKey: null,
      familyKey: `reasoning:${item.familyId}`,
      solutionSource: "original",
      content: item.content,
      answer: item.answer,
      solution,
      difficulty: item.difficulty,
      figureSvg: item.figureSvg,
      figureSource: "engine",
      figureUrls: [],
      questionType: "서술형",
      problemType: "서술형",
      actualFormat: "descriptive",
      actualFormatVersion: ACTUAL_FORMAT_VERSION,
    });
    const digest = Prisma.sql`SELECT p.actual_format_digest = ${actualFormatDigestSql()} AS same FROM problem p WHERE p.id = ${row.id}::uuid`;
    expect(await adapter(pg).$queryRaw(digest)).toEqual([{ same: true }]);
    expect(problemIneligibleCode(row)).toBe("notApproved");
    expect(toBankProblem(row)).toMatchObject({
      eligible: false,
      questionType: "descriptive",
    });
    expect(await bankPage(row.unitId, true)).toEqual([{ id: row.id }]);
    expect(await bankPage(row.unitId)).toEqual([]);
    expect(await findEligibleProblems({ unitIds: [row.unitId] })).toEqual([]);

    const other = await insertTeacher(pg);
    const { editionId } = await insertBook(pg, other.id);
    const sectionId = await insertSection(pg, editionId);
    const capture = async () =>
      captureItems(
        pgliteTextbookDb(pg),
        other,
        editionId,
        requestKey(other, "capture"),
        {
          expectedRevision: await revisionOf(pg, editionId),
          sectionId,
          source: { kind: "problems", problemIds: [row.id] },
        },
        async () => null,
      );
    const pending = await capture();
    expect(pending.items).toEqual([]);
    expect(pending.excluded[0].problemId).toBe(row.id);

    const approved = await approve(row.id);
    expect(approved).toMatchObject({
      reviewStatus: "approved",
      directUseAllowed: true,
      solution,
      figureSvg: item.figureSvg,
    });
    expect(toBankProblem((await read(pg, grade))[0])).toMatchObject({
      eligible: true,
      questionType: "descriptive",
    });
    expect(await bankPage(row.unitId, true)).toEqual([]);
    expect(await bankPage(row.unitId)).toEqual([{ id: row.id }]);
    expect(await findEligibleProblems({ unitIds: [row.unitId] })).toMatchObject(
      [{ id: row.id }],
    );
    const captured = await capture();
    expect(captured.excluded).toEqual([]);
    expect(captured.items).toHaveLength(1);
    const snapshot = await pg.query(
      `SELECT s.payload, b.bytes FROM textbook_problem_snapshot s
      JOIN textbook_blob b ON b.sha256 = s.raw_source->>'figureSvgAssetId' WHERE s.problem_id=$1`,
      [row.id],
    );
    expect(snapshot.rows[0]).toMatchObject({
      payload: {
        content: item.content,
        answer: item.answer,
        solution,
        questionType: "서술형",
      },
      bytes: new Uint8Array(Buffer.from(item.figureSvg!)),
    });
    const saved = await read(pg, grade);
    expect(await (await adopt()).json()).toEqual({
      data: { created: 0, existing: 1 },
    });
    expect(await read(pg, grade)).toEqual(saved);
  }, 30_000);

  it("deduplicates overlapping requests and regenerated IDs without consuming a D-105 number", async () => {
    const family = "reasoning-g3-spare-beads";
    const domain = REASONING_STUDY_FAMILIES.find(
      (f) => f.id === family,
    )!.paramDomain;
    if (domain.kind !== "finite") throw new Error("Expected finite conditions");
    const one = await preview("초3", [family]);
    const same = await preview("초3", [family], 7 + domain.size);
    const next = await preview("초3", [family], 8);
    expect(one.input.itemIds).not.toEqual(same.input.itemIds);
    expect(one.rows).toEqual(same.rows);
    const other = await insertTeacher(pg);
    const results = await Promise.all([
      storeReasoningAdoption(teacher.id, one.rows),
      storeReasoningAdoption(other.id, same.rows),
    ]);
    expect(results).toEqual(
      expect.arrayContaining([
        { created: 1, existing: 0 },
        { created: 0, existing: 1 },
      ]),
    );
    expect(await storeReasoningAdoption(teacher.id, next.rows)).toEqual({
      created: 1,
      existing: 0,
    });
    const variants = await read(
      pg,
      Prisma.sql`p.family_key = ${one.rows[0].familyKey}`,
    );
    expect(variants.map((q) => q.problemCode.slice(-7))).toEqual([
      "A01-001",
      "A01-002",
    ]);
    for (const row of variants) await approve(row.id);
    const eligible = await findEligibleProblems({
      unitIds: [variants[0].unitId],
    });
    expect(eligible).toHaveLength(2);
    const exam = balanceDifficulty(
      eligible,
      { 연산: 0, 기본: 0, 응용: 0, 심화하: 0, 심화중: 2, 심화상: 0 },
      2,
    );
    expect(exam.selected).toHaveLength(1);
  }, 30_000);

  it("keeps each selection complete when two teachers submit overlapping lessons in reverse order", async () => {
    const { rows } = await preview("중1", [
      "reasoning-m1-missing-angles",
      "reasoning-m1-digit-insertion",
      "reasoning-m1-bag-sets",
    ]);
    const other = await insertTeacher(pg);
    const results = await Promise.all([
      storeReasoningAdoption(teacher.id, rows.slice(0, 2)),
      storeReasoningAdoption(other.id, rows.slice().reverse()),
    ]);
    expect(results.map((r) => r.created + r.existing)).toEqual([2, 3]);
    expect(results[0].created + results[1].created).toBe(3);
    const persisted = await read(pg, Prisma.sql`u.grade = '중1'`);
    expect(persisted).toHaveLength(3);
    expect(persisted.every((q) => q.reviewStatus === "pending")).toBe(true);
    expect(persisted.map((q) => q.externalId).sort()).toEqual(
      rows.map((q) => q.externalId).sort(),
    );
  });

  it("rolls back the whole selection on a lock, rejection, private, edited or damaged row", async () => {
    const { input, rows } = await preview("초5", [
      "reasoning-g5-track-records",
      "reasoning-g5-flash-intervals",
    ]);
    const [first] = rows;
    await storeReasoningAdoption(teacher.id, [first]);
    const before = await read(pg, Prisma.sql`u.grade = '초5'`);
    for (const assignment of [
      "direct_use_allowed=false",
      "review_status='rejected'",
      "pool='private'",
      "solution=NULL",
      "answer='변경'",
      "content='발문 수정'",
      "family_key='다른 문항류'",
      "figure_svg='<svg/>'",
      "external_id='reasoning:another-key'",
    ]) {
      await pg.query(`UPDATE problem SET ${assignment} WHERE id=$1`, [
        before[0].id,
      ]);
      const changed = await read(pg, Prisma.sql`u.grade = '초5'`);
      await expect(storeReasoningAdoption(teacher.id, rows)).rejects.toThrow(
        ReasoningAdoptionConflict,
      );
      expect(await read(pg, Prisma.sql`u.grade = '초5'`)).toEqual(changed);
      await pg.query(
        `UPDATE problem SET direct_use_allowed=true, review_status='pending', pool='shared',
        solution=$2, answer=$3, content=$4, family_key=$5, figure_svg=NULL, external_id=$6 WHERE id=$1`,
        [
          before[0].id,
          first.solution,
          first.answer,
          first.content,
          first.familyKey,
          first.externalId,
        ],
      );
    }
    await pg.query("UPDATE problem SET direct_use_allowed=false WHERE id=$1", [
      before[0].id,
    ]);
    const conflict = await POST(
      new Request(url, {
        method: "POST",
        headers,
        body: JSON.stringify(input),
      }),
    );
    expect(conflict.status).toBe(409);
    expect(await conflict.json()).toEqual({
      error: { code: "CONFLICT", message: expect.any(String) },
    });
    await pg.query("UPDATE problem SET direct_use_allowed=true WHERE id=$1", [
      before[0].id,
    ]);
    expect(await storeReasoningAdoption(teacher.id, rows)).toEqual({
      created: 1,
      existing: 1,
    });
    expect(await read(pg, Prisma.sql`u.grade = '초5'`)).toHaveLength(2);
  });

  it("does not guess a lesson if grade, chapter or section differs or the exact triple is ambiguous", async () => {
    const { rows } = await preview("초4", [
      "reasoning-g4-partial-products",
      "reasoning-g4-product-endings",
    ]);
    const [a, b] = rows;
    for (const field of ["grade", "chapter", "section"]) {
      await expect(
        storeReasoningAdoption(teacher.id, [
          a,
          { ...b, unit: { ...b.unit, [field]: "없는 단원" } },
        ]),
      ).rejects.toThrow(ReasoningAdoptionConflict);
    }
    const { grade, chapter, section } = a.unit;
    await pg.query(
      `INSERT INTO unit (id, grade, chapter, section, order_index, problem_code_prefix)
      VALUES (gen_random_uuid(), $1, $2, $3, 9999, 'E49999')`,
      [grade, chapter, section],
    );
    await expect(storeReasoningAdoption(teacher.id, rows)).rejects.toThrow(
      ReasoningAdoptionConflict,
    );
    expect(await read(pg, Prisma.sql`u.grade = '초4'`)).toEqual([]);
  });
});

it("stores same-family graph tasks with different graph conditions and still rejects duplicate material", async () => {
  const familyId = "reasoning-m1-phase2-missing-graph-rise";
  const family = REASONING_STUDY_FAMILIES.find(
    (entry) => entry.id === familyId,
  )!;
  expect(family.paramDomain.kind).toBe("finite");
  if (family.paramDomain.kind !== "finite")
    throw new Error("Expected a finite family");
  const { size } = family.paramDomain;
  const offset = seedFrom(`${familyId}@${family.version}`) % size;
  const variants = await Promise.all(
    [3, 5].map((index) =>
      preview("중1", [familyId], (index - offset + size) % size),
    ),
  );
  const [first, second] = variants.map(({ rows }) => rows[0]);
  expect(first.content).toBe(second.content);
  expect(first.answer).not.toBe(second.answer);
  expect(first.figureSvg).toMatch(/^<svg/);
  expect(second.figureSvg).toMatch(/^<svg/);
  expect(first.figureSvg).not.toBe(second.figureSvg);
  for (const expected of [
    { created: 1, existing: 0 },
    { created: 0, existing: 1 },
  ]) {
    for (const { input } of variants) {
      const response = await POST(
        new Request(url, {
          method: "POST",
          headers,
          body: JSON.stringify(input),
        }),
      );
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ data: expected });
    }
  }
  const stored = await read(pg, Prisma.sql`p.family_key = ${first.familyKey}`);
  expect(stored).toHaveLength(2);
  for (const row of [first, second]) {
    expect(stored).toContainEqual(
      expect.objectContaining({
        externalId: row.externalId,
        content: row.content,
        answer: row.answer,
        figureSvg: row.figureSvg,
        figureSource: "engine",
        reviewStatus: "pending",
      }),
    );
  }
  for (const patch of [
    {},
    { familyKey: "reasoning:unrelated-strategy" },
    { figureSvg: null },
  ]) {
    const alternate = {
      ...first,
      ...patch,
      externalId: `reasoning:${sha256(patch)}`,
    };
    await expect(
      storeReasoningAdoption(teacher.id, [alternate]),
    ).rejects.toThrow(ReasoningAdoptionConflict);
  }
  expect(
    await read(
      pg,
      Prisma.sql`p.unit_id = ${stored[0].unitId}::uuid AND p.content = ${first.content}`,
    ),
  ).toEqual(stored);
}, 60_000);
