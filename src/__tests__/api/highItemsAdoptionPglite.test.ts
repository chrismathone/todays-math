// @vitest-environment node
/**
 * 공통수학1 원작 세 형식이 생성 → 채택 준비 → 검수 대기 → 승인 → 출제 자격을 지나는지 메모리
 * PostgreSQL(PGlite)에서 본다. 운영 DB 는 쓰지 않는다. Prisma 엔진과 SQL 판이 같은 답을 내는 것은
 * `highReasoningAdoptionPglite.test.ts`가 본다.
 */
import type { Prisma } from "@prisma/client";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import { bindPrismaPglite } from "../helpers/prismaPglite";
import { type Db, openTextbookDb } from "../helpers/textbookPglite";
import { insertTeacher } from "../helpers/textbookServerWorld";

const local = vi.hoisted(() => ({ transaction: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: { $transaction: local.transaction } }));
vi.mock("@/lib/errorLog/record", () => ({ recordErrorLog: vi.fn() }));

import { readFileSync } from "node:fs";
import { highItemAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import { prepareHighAdoption } from "@/lib/examStudy/adoptHigh";
import { highItemFamilies } from "@/lib/examStudy/families/high";
import { generate } from "@/lib/examStudy/serve";
import {
  storePendingAdoption,
  type PendingAdoptionItem,
} from "@/lib/examStudy/storePendingAdoption";
import {
  ENGINE_PROBLEM_SQL,
  engineProvenanceWith,
  type HighEngineEntry,
} from "@/lib/problem/engineProvenance";
import { questionPredicateSql } from "@/lib/problem/questionCountSql";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { problemIneligibleCode } from "@/lib/problemEligibility";
import { TEXTBOOK_BANK_ROW_SQL } from "@/lib/textbook/server/bankSource";

const families = highItemFamilies();
const FORMATS = ["객관식", "단답형", "서술형"] as const;
let pg: Db;
let teacherId: string;

beforeAll(async () => {
  pg = await openTextbookDb();
  await pg.exec(
    readFileSync(
      "supabase/migrations/20261018063016_question_group_identity.sql",
      "utf8",
    ),
  );
  teacherId = (await insertTeacher(pg)).id;
  await pg.query(
    `INSERT INTO unit (id, grade, chapter, section, order_index, problem_code_prefix)
    SELECT gen_random_uuid(), grade, chapter, section, "orderIndex", prefix
    FROM jsonb_to_recordset($1::jsonb) AS u(grade text, chapter text, section text, "orderIndex" int, prefix text)`,
    [
      JSON.stringify(
        buildUnitCodePrefixes(CURRICULUM_UNITS).filter(
          (u) => u.grade === "공통수학1",
        ),
      ),
    ],
  );
  local.transaction.mockImplementation(
    (run: (tx: unknown) => Promise<unknown>) =>
      pg.transaction((tx) =>
        run({
          $queryRaw: (sql: Prisma.Sql) =>
            bindPrismaPglite(tx).query(sql.text, sql.values),
          $executeRaw: async (sql: Prisma.Sql) => {
            await bindPrismaPglite(tx).query(sql.text, sql.values);
          },
        }),
      ),
  );
}, 120_000);
afterAll(async () => {
  await pg?.close();
});

async function prepare(
  format: (typeof FORMATS)[number],
  familyIds: string[],
  seed: number,
) {
  const current = await generate(
    new Request("http://localhost/high"),
    {
      course: "공통수학1",
      familyIds,
      seed,
      count: familyIds.length,
      format,
      maxPerFamily: 1,
    },
    families,
  );
  const input = highItemAdoptionRequestSchema.parse({
    recipe: current.recipe,
    expectedDigest: current.digest,
    itemIds: current.questions.map((q) => q.id),
  });
  return {
    current,
    input,
    rows: prepareHighAdoption(families, input, current),
  };
}

type StoredRow = Record<string, unknown>;
const storedRows = async (lessonIds: readonly string[] | null) =>
  (
    await pg.query<StoredRow>(
      `SELECT p.*, u.grade, u.chapter, u.section, m.content_domain, m.ability_domain, m.type_key, m.provenance, m.details
     FROM problem p JOIN unit u ON u.id = p.unit_id JOIN problem_metadata m ON m.problem_id = p.id
     WHERE $1::text[] IS NULL OR p.external_id = ANY($1::text[])
     ORDER BY p.external_id`,
      [lessonIds],
    )
  ).rows;
const sizeOf = (list: typeof families) =>
  list.reduce(
    (n, f) => n + (f.paramDomain.kind === "finite" ? f.paramDomain.size : 0),
    0,
  );

// 차시가 늘어도 시험 하나의 제한 시간에 걸리지 않게 차시마다 나누어 넣고 본다.
it.each([...new Set(families.map((f) => f.high.lesson))])(
  "%s: 세 형식의 모든 조건이 검수 대기로 한 번씩 들어간다",
  async (lesson) => {
    const own = families.filter((f) => f.high.lesson === lesson);
    const all: PendingAdoptionItem[] = [];
    for (const format of FORMATS) {
      const part = own.filter((f) => f.formats[0] === format);
      const size = Math.max(
        ...part.map((f) =>
          f.paramDomain.kind === "finite" ? f.paramDomain.size : 0,
        ),
      );
      for (let seed = 0; seed < size; seed++) {
        const { rows } = await prepare(
          format,
          part.map((f) => f.id),
          seed,
        );
        await storePendingAdoption(teacherId, rows);
        all.push(...rows);
      }
    }
    const wanted = new Map(all.map((r) => [r.externalId, r]));
    expect(wanted.size).toBe(sizeOf(own));
    const stored = await storedRows([...wanted.keys()]);
    expect(stored).toHaveLength(wanted.size);
    for (const row of stored) {
      const item = wanted.get(row.external_id as string)!;
      expect(row).toMatchObject({
        grade: "공통수학1",
        review_status: "pending",
        question_type: item.questionType,
        actual_format: item.actualFormat,
        actual_format_digest: item.actualFormatDigest,
        content: item.content,
        answer: item.answer,
        provenance: "engine",
        content_domain: item.metadata.contentDomain,
        ability_domain: item.metadata.abilityDomain,
      });
      const details = row.details as PendingAdoptionItem["metadata"]["details"];
      expect(details.approvalKey).toMatch(/^[a-f0-9]{64}$/);
      expect(details.solutionStrategy).toBeTruthy();
      expect(details.achievementStandards!.length).toBeGreaterThan(0);
      expect(details.conceptLinks!.some((c) => c.role === "target")).toBe(true);
      expect(details.conceptLinks!.some((c) => c.role === "prerequisite")).toBe(
        true,
      );
      if (item.questionType === "객관식")
        expect(details.distractorMarks).toHaveLength(4);
    }
  },
  120_000,
);

it("모든 차시를 넣은 뒤, 올린 행만 출제 자격을 얻는다", async () => {
  const stored = await storedRows(null);
  expect(stored).toHaveLength(sizeOf(families));

  // 형식마다 절반만 올린다.
  const entries = (stored as unknown as Record<string, string>[])
    .filter((_, i) => i % 2 === 0)
    .map(
      (r) =>
        ({
          externalId: r.external_id,
          familyKey: r.family_key,
          unitId: r.unit_id,
          difficulty: r.difficulty,
          questionType: r.question_type,
        }) as HighEngineEntry,
    );
  const { where, sql } = engineProvenanceWith(entries);
  const ids = async (text: string, values: unknown[] = []) =>
    (
      await pg.query<{ external_id: string }>(
        `SELECT p.external_id FROM problem p WHERE ${text} ORDER BY p.external_id`,
        values,
      )
    ).rows.map((r) => r.external_id);
  const compiled = questionPredicateSql(where);
  const listed = entries.map((e) => e.externalId);
  expect(await ids(sql)).toEqual(listed);
  expect(await ids(compiled.text, compiled.values)).toEqual(listed);
  expect(await ids(ENGINE_PROBLEM_SQL)).toEqual([]);
  expect(await ids(TEXTBOOK_BANK_ROW_SQL)).toEqual([]);

  // 형식을 바꾸면 자격을 잃는다.
  await pg.query(
    `UPDATE problem SET question_type = CASE question_type WHEN '서술형' THEN '단답형' ELSE '서술형' END WHERE external_id = $1`,
    [listed[0]],
  );
  expect(await ids(sql)).toEqual(listed.slice(1));

  const camel = (row: Record<string, unknown>) =>
    Object.fromEntries(
      Object.entries(row).map(([k, v]) => [
        k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase()),
        v,
      ]),
    ) as Parameters<typeof problemIneligibleCode>[0];
  expect(new Set(stored.map((r) => problemIneligibleCode(camel(r))))).toEqual(
    new Set(["notApproved"]),
  );
  await pg.exec("UPDATE problem SET review_status = 'approved'");
  const { rows: approved } = await pg.query<Record<string, unknown>>(
    `SELECT p.*, u.grade FROM problem p JOIN unit u ON u.id = p.unit_id`,
  );
  expect(new Set(approved.map((r) => problemIneligibleCode(camel(r))))).toEqual(
    new Set([null]),
  );
}, 600_000);

it("답이나 해설이 바뀐 생성 결과는 채택하지 않는다", async () => {
  for (const format of FORMATS) {
    const id = families.find((f) => f.formats[0] === format)!.id;
    const { current, input } = await prepare(format, [id], 1);
    for (const field of ["answer", "solution", "content"] as const) {
      const changed = structuredClone(current);
      changed.questions[0][field] += " $0$";
      expect(() => prepareHighAdoption(families, input, changed)).toThrow();
    }
  }
});
