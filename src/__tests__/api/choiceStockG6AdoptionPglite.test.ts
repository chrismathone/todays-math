// @vitest-environment node
import { readFileSync } from "node:fs";
import { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";

import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import { bindPrismaPglite } from "../helpers/prismaPglite";
import { openTextbookDb } from "../helpers/textbookPglite";
import { insertTeacher } from "../helpers/textbookServerWorld";
import { choiceStockAdoptionResponseSchema } from "@/contracts/choiceStockAdoption.contract";
import { EXAM_STUDY_LIMITS } from "@/contracts/examStudy.contract";
import manifest from "@/lib/examStudy/choiceStock/review-manifest-e6-20261221.json";
import { readChoiceStockManifest } from "@/lib/examStudy/choiceStock/manifest";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { engineProblemWhere } from "@/lib/problem/engineProvenance";
import { questionPredicateSql } from "@/lib/problem/questionCountSql";
import { solveQuestionSelection } from "@/lib/problem/questionSelectionSolver";
import { problemEligibleWhere } from "@/lib/problemEligibility";
import { POST } from "@/app/api/problems/choice-stock/adopt/route";

const local = vi.hoisted(() => ({ auth: vi.fn(), transaction: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: { $transaction: local.transaction } }));
vi.mock("@/lib/auth", () => ({ auth: local.auth }));
vi.mock("@/lib/errorLog/record", () => ({ recordErrorLog: vi.fn() }));
vi.mock("@/lib/mathgen-engine/transport", () => ({
  requestEngine: () => {
    throw Error("Local renderer only");
  },
}));

it("stores exactly the reviewed G6 MCQ cells and exposes them only after approval", async () => {
  vi.stubEnv("AUTH_URL", "http://localhost");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("STUDIO_ENGINE_URL", "");
  const pg = await openTextbookDb();
  try {
    await pg.exec(
      readFileSync(
        "supabase/migrations/20261018063016_question_group_identity.sql",
        "utf8",
      ),
    );
    const teacher = await insertTeacher(pg);
    local.auth.mockResolvedValue({
      user: {
        ...teacher,
        role: "director",
        approvalStatus: "approved",
        menus: ["bank"],
      },
    });
    local.transaction.mockImplementation(
      (
        run: (tx: {
          $queryRaw: (sql: Prisma.Sql) => Promise<unknown>;
          $executeRaw: (sql: Prisma.Sql) => Promise<number>;
        }) => Promise<unknown>,
      ) =>
        pg.transaction((tx) =>
          run({
            $queryRaw: (sql) =>
              bindPrismaPglite(tx).query(sql.text, sql.values),
            $executeRaw: async (sql) => {
              await bindPrismaPglite(tx).query(sql.text, sql.values);
              return 0;
            },
          }),
        ),
    );

    const pack = readChoiceStockManifest(manifest);
    expect(pack.entries).toHaveLength(70);
    expect(
      pack.entries.filter((entry) => entry.difficulty === "심화중"),
    ).toHaveLength(28);
    expect(pack.entries.every((entry) => entry.unit.grade === "초6")).toBe(
      true,
    );
    expect(
      new Set(pack.entries.map((entry) => entry.unit.id + entry.difficulty))
        .size,
    ).toBe(70);
    const prefixes = buildUnitCodePrefixes(CURRICULUM_UNITS);
    const units = new Map(pack.entries.map(({ unit }) => [unit.id, unit]));
    for (const unit of units.values()) {
      const { orderIndex, prefix } = prefixes.find(
        (row) =>
          row.grade === unit.grade &&
          row.chapter === unit.chapter &&
          row.section === unit.section,
      )!;
      await pg.query(
        "INSERT INTO unit (id, grade, chapter, section, order_index, problem_code_prefix) VALUES ($1,$2,$3,$4,$5,$6)",
        [unit.id, unit.grade, unit.chapter, unit.section, orderIndex, prefix],
      );
    }
    const url = "http://localhost/api/problems/choice-stock/adopt";
    const send = (
      items: { id: string; candidateDigest: string; proofDigest: string }[],
    ) =>
      POST(
        new NextRequest(url, {
          method: "POST",
          headers: {
            origin: "http://localhost",
            "content-type": "application/json",
          },
          body: JSON.stringify({ manifestDigest: pack.manifestDigest, items }),
        }),
      );
    const items = pack.entries.map(({ id, candidateDigest, proofDigest }) => ({
      id,
      candidateDigest,
      proofDigest,
    }));
    expect(
      (await send([{ ...items[0], proofDigest: "0".repeat(64) }])).status,
    ).toBe(409);

    for (
      let start = 0;
      start < items.length;
      start += EXAM_STUDY_LIMITS.maxQuestions
    ) {
      const selection = items.slice(
        start,
        start + EXAM_STUDY_LIMITS.maxQuestions,
      );
      const response = await send(selection);
      expect(response.status, await response.clone().text()).toBe(200);
      const { data } = choiceStockAdoptionResponseSchema.parse(
        await response.json(),
      );
      expect(data.created).toBe(selection.length);
      expect(data.existing).toBe(0);
      expect(data.items.every((item) => item.reviewStatus === "pending")).toBe(
        true,
      );
    }
    const retry = await send(items.slice(0, 1));
    expect(
      choiceStockAdoptionResponseSchema.parse(await retry.json()).data,
    ).toMatchObject({
      created: 0,
      existing: 1,
    });
    const eligible = questionPredicateSql({
      AND: [
        engineProblemWhere,
        problemEligibleWhere(),
        { questionType: "객관식" },
      ],
    });
    const available = () =>
      bindPrismaPglite(pg).query<{
        id: string;
        external_id: string;
        actual_format: string;
        unit_id: string;
        family_key: string;
        difficulty: string;
        question_type: string;
      }>(
        `SELECT p.id, p.external_id, p.actual_format, p.unit_id, p.family_key, p.difficulty,
          p.question_type FROM problem p
        WHERE ${eligible.text} ORDER BY p.external_id`,
        eligible.values,
      );
    expect(await available()).toEqual([]);
    const stored = await pg.query<{ total: number; figures: number }>(
      "SELECT count(*)::int AS total, count(figure_svg)::int AS figures FROM problem",
    );
    expect(stored.rows).toEqual([{ total: 70, figures: 20 }]);
    // Simulate the status write from review in the isolated database.
    await pg.query(
      "UPDATE problem SET review_status = 'approved' WHERE review_status = 'pending'",
    );
    const approved = await available();
    expect(approved).toHaveLength(70);
    expect(
      approved.every(
        (row) =>
          row.actual_format === "multiple_choice" &&
          row.question_type === "객관식",
      ),
    ).toBe(true);
    expect(approved.map((row) => row.external_id)).toEqual(
      items.map((item) => item.id).sort(),
    );
    const approvedCandidates = approved.map((row) => ({
      id: row.id,
      questionId: row.id,
      familyId: row.family_key,
      unitId: row.unit_id,
      difficulty: row.difficulty,
      format: "multiple_choice" as const,
    }));
    for (const entry of pack.entries) {
      const selected = solveQuestionSelection({
        candidates: approvedCandidates,
        allocations: [{ unitId: entry.unit.id, count: 1 }],
        formats: { 객관식: 1 },
        difficulty: { [entry.difficulty]: 1 },
      });
      expect(selected.status).toBe("complete");
      expect(selected.selected[0]?.familyId).toBe(entry.familyKey);
    }
  } finally {
    vi.unstubAllEnvs();
    await pg.close();
  }
}, 120_000);
