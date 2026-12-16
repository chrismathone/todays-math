// @vitest-environment node
import { Prisma } from "@prisma/client";
import { PGlite } from "@electric-sql/pglite";
import { expect, it } from "vitest";
import {
  applyMetadataBatch,
  auditProblemMetadata,
  parseMetadataBackfillArgs,
} from "../../../scripts/db/backfill-problem-metadata";
import type { SqlClient } from "../../../scripts/db/problem-actual-format";
import { prismaPgParameter } from "../helpers/prismaPglite";

function sqlClient(db: Pick<PGlite, "query">): SqlClient {
  function query(sql: Prisma.Sql | TemplateStringsArray, args: unknown[]) {
    const statement = "text" in sql ? sql : Prisma.sql(sql, ...args);
    const params = statement.values.map(prismaPgParameter);
    return db.query(
      statement.text,
      params.map((param) => param.value),
      {
        paramTypes: params.map((param) => param.oid),
      },
    );
  }
  return {
    $queryRaw: async <T>(
      sql: Prisma.Sql | TemplateStringsArray,
      ...args: unknown[]
    ) => (await query(sql, args)).rows as T,
    $executeRaw: async (sql, ...args) =>
      (await query(sql, args)).affectedRows ?? 0,
  } as SqlClient;
}

it("defaults to audit, preserves middle-first scope, and fails closed on invalid grades or missing opt-in", () => {
  expect(parseMetadataBackfillArgs([]).apply).toBe(false);
  expect(parseMetadataBackfillArgs([]).grades).toEqual([
    "중1",
    "중2",
    "중3",
    "초3",
    "초4",
    "초5",
    "초6",
  ]);
  expect(
    parseMetadataBackfillArgs(["--grades", "초6, 중3, 중1", "--apply"], {
      ALLOW_SHARED_IMPORT: "1",
    }).grades,
  ).toEqual(["중1", "중3", "초6"]);
  for (const grades of ["초2", "중1,중1", "중1,", ""])
    expect(() => parseMetadataBackfillArgs(["--grades", grades])).toThrow(
      "INVALID_GRADES",
    );
  expect(() => parseMetadataBackfillArgs(["--batch-size", "0"])).toThrow(
    "INVALID_BATCH_SIZE",
  );
  expect(() => parseMetadataBackfillArgs(["--apply"], {})).toThrow(
    "SHARED_WRITE_GATE_CLOSED",
  );
});

const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

it("audits and backfills only supported facts in eligible rows, with idempotent batches", async () => {
  const pg = new PGlite();
  try {
    await pg.exec(`
      CREATE TYPE public.problem_pool AS ENUM ('shared', 'private');
      CREATE TYPE public.review_status AS ENUM ('pending', 'approved', 'rejected');
      CREATE TYPE public.problem_source AS ENUM ('manual', 'past_exam', 'transformed', 'school_textbook');
      CREATE TABLE public.unit (id uuid PRIMARY KEY, grade varchar(10), chapter text, section text);
      CREATE TABLE public.source_material (id uuid PRIMARY KEY, kind text, kind_raw text);
      CREATE TABLE public.problem (
        id uuid PRIMARY KEY, unit_id uuid REFERENCES public.unit,
        source_material_id uuid REFERENCES public.source_material,
        source public.problem_source NOT NULL DEFAULT 'manual', problem_type text NOT NULL DEFAULT '계산',
        pool public.problem_pool NOT NULL DEFAULT 'shared', review_status public.review_status NOT NULL DEFAULT 'approved',
        direct_use_allowed boolean NOT NULL DEFAULT true, difficulty text NOT NULL DEFAULT '연산',
        family_key text NOT NULL DEFAULT 'mid:legacy-family',
        content text NOT NULL DEFAULT 'fixture-question', answer text NOT NULL DEFAULT 'fixture-answer'
      );
      INSERT INTO public.unit VALUES
        ('${id(1)}', '중1', '2. 정수와 유리수', '유리수의 덧셈과 뺄셈'),
        ('${id(2)}', '중1', '2. 정수와 유리수', 'unknown section'),
        ('${id(3)}', '초3', '1-1 덧셈과 뺄셈', '1-1-1 받아올림이 없는, 한 번 있는 (세 자리 수)+(세 자리 수)'),
        ('${id(4)}', '초2', '1-1 덧셈과 뺄셈', 'out of scope');
      INSERT INTO public.source_material VALUES
        ('${id(5)}', '기초 연산', '  계산력  강화 문제  '),
        ('${id(6)}', '기초 연산', '5분 TEST');
      INSERT INTO public.problem (id, unit_id) VALUES
        ('${id(10)}', '${id(1)}'), ('${id(11)}', '${id(1)}'),
        ('${id(12)}', '${id(1)}'), ('${id(13)}', '${id(1)}'),
        ('${id(14)}', '${id(2)}'), ('${id(15)}', '${id(3)}'),
        ('${id(16)}', '${id(4)}'), ('${id(17)}', '${id(1)}'),
        ('${id(18)}', '${id(1)}'), ('${id(19)}', '${id(1)}'),
        ('${id(20)}', '${id(1)}');
      UPDATE public.problem SET pool = 'private' WHERE id = '${id(17)}';
      UPDATE public.problem SET review_status = 'pending' WHERE id = '${id(18)}';
      UPDATE public.problem SET direct_use_allowed = false WHERE id = '${id(19)}';
      UPDATE public.problem SET review_status = 'rejected' WHERE id = '${id(20)}';
      UPDATE public.problem SET source = 'school_textbook', source_material_id = '${id(5)}', difficulty = '응용'
        WHERE id = '${id(10)}';
      UPDATE public.problem SET source = 'school_textbook', source_material_id = '${id(6)}' WHERE id = '${id(11)}';
    `);
    const bankRows = () =>
      pg
        .query("SELECT * FROM public.problem ORDER BY id")
        .then(({ rows }) => rows);
    const original = await bankRows();
    const grades = parseMetadataBackfillArgs([
      "--grades",
      "초3,중1,중3",
    ]).grades;
    const audit = () =>
      pg.transaction(async (tx) => {
        await tx.exec(
          "SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY",
        );
        return auditProblemMetadata(sqlClient(tx), grades, 2);
      });
    const baseline = await audit();
    expect(baseline).toMatchObject({ tablePresent: false, total: 6 });
    expect(baseline.byGrade[0]).toMatchObject({
      grade: "중1",
      total: 5,
      missing: 5,
      backfillable: 4,
      withoutSupportedFacts: 1,
      missingCoverage: {
        contentDomain: { known: 4, unknown: 1 },
        abilityDomain: { known: 1, unknown: 4 },
        typeKey: { known: 0, unknown: 5 },
        details: { known: 1, unknown: 4 },
      },
    });
    expect(JSON.stringify(baseline)).not.toContain("fixture-");

    await pg.exec(`
      CREATE TABLE public.problem_metadata (
        problem_id uuid PRIMARY KEY REFERENCES public.problem, schema_version int NOT NULL,
        content_domain text, ability_domain text, type_key text, provenance text NOT NULL, details jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now()
      );
      INSERT INTO public.problem_metadata VALUES
        ('${id(13)}', 1, 'data_possibility', NULL, 'canonical-type', 'existing_bank', '{"verified":true}', '2000-01-01Z');
    `);
    const metadataRows = () =>
      pg
        .query<{ problem_id: string }>(
          "SELECT * FROM public.problem_metadata ORDER BY problem_id",
        )
        .then(({ rows }) => rows);
    const [existing] = await metadataRows();
    const apply = async () => {
      const insertedByGrade = [];
      for (const grade of grades) {
        let inserted = 0;
        let cursor: string | null = null;
        do {
          const result = await pg.transaction(async (tx) => {
            await tx.exec("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ");
            return applyMetadataBatch(sqlClient(tx), grade, cursor, 2);
          });
          inserted += result.inserted;
          cursor = result.nextCursor;
        } while (cursor !== null);
        insertedByGrade.push(inserted);
      }
      return insertedByGrade;
    };
    expect(await apply()).toEqual([3, 0, 1]);
    const stored = await metadataRows();
    expect(stored.map((row) => row.problem_id)).toEqual(
      [10, 11, 12, 13, 15].map(id),
    );
    expect(stored[0]).toMatchObject({
      schema_version: 1,
      content_domain: "number",
      ability_domain: "calculation",
      type_key: null,
      provenance: "existing_bank",
      details: { abilityEvidence: "explicit_source_calculation" },
    });
    for (const index of [1, 2, 4])
      expect(stored[index]).toMatchObject({
        ability_domain: null,
        type_key: null,
        details: {},
      });
    expect(stored[3]).toEqual(existing);
    expect(await apply()).toEqual([0, 0, 0]);
    expect(await metadataRows()).toEqual(stored);
    expect(await bankRows()).toEqual(original);
    expect((await audit()).byGrade[0]).toMatchObject({
      total: 5,
      existing: 4,
      missing: 1,
      backfillable: 0,
      withoutSupportedFacts: 1,
      storedCoverage: {
        contentDomain: { known: 4, unknown: 0 },
        abilityDomain: { known: 1, unknown: 3 },
        typeKey: { known: 1, unknown: 3 },
        details: { known: 2, unknown: 2 },
      },
    });
  } finally {
    await pg.close();
  }
});
