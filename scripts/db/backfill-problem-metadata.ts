/**
 * npx tsx --env-file=<env> scripts/db/backfill-problem-metadata.ts [--grades 중1,중2,중3]
 * ALLOW_SHARED_IMPORT=1 npx tsx --env-file=<env> scripts/db/backfill-problem-metadata.ts --apply --grades 중1,중2,중3
 * Audit is read-only and works before the migration. Apply needs the migrated
 * table and uses the server's Prisma connection. Reruns skip committed rows.
 */
import { parseArgs } from "node:util";
import { Prisma, PrismaClient } from "@prisma/client";
import { curriculumContentDomain } from "@/lib/problem/metadata/curriculum";
import { DEFAULT_PROBLEM_POOL } from "@/lib/problemPool";
import { isDirectScript } from "../import/isDirectScript";
import { readOnly, safeCode, type SqlClient } from "./problem-actual-format";

const GRADES = ["중1", "중2", "중3", "초3", "초4", "초5", "초6"] as const;
type Grade = (typeof GRADES)[number];

export function parseMetadataBackfillArgs(
  args: string[],
  env: { ALLOW_SHARED_IMPORT?: string } = {
    ALLOW_SHARED_IMPORT: process.env.ALLOW_SHARED_IMPORT,
  },
) {
  const { values } = parseArgs({
    args,
    options: {
      apply: { type: "boolean", default: false },
      grades: { type: "string" },
      "batch-size": { type: "string", default: "500" },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  const requested = values.grades?.split(",").map((grade) => grade.trim());
  const grades = requested
    ? GRADES.filter((grade) => requested.includes(grade))
    : GRADES;
  if (requested && grades.length !== requested.length)
    throw new Error("INVALID_GRADES");

  const batchSize = Number(values["batch-size"]);
  if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 2000)
    throw new Error("INVALID_BATCH_SIZE");
  if (values.apply && env.ALLOW_SHARED_IMPORT !== "1")
    throw new Error("SHARED_WRITE_GATE_CLOSED");

  return { apply: values.apply, grades, batchSize, help: values.help };
}

type CoverageFacts = {
  contentDomain: string | null;
  abilityDomain: string | null;
  typeKey: string | null;
};

type BankRow = {
  id: string;
  grade: Grade;
  chapter: string;
  section: string;
  calculationProven: boolean;
  hasMetadata: boolean;
  storedContentDomain: string | null;
  storedAbilityDomain: string | null;
  storedTypeKey: string | null;
  hasStoredDetails: boolean;
};

function classify(row: BankRow) {
  const { grade, chapter, section, calculationProven } = row;
  return {
    contentDomain: curriculumContentDomain({ grade, chapter, section }) ?? null,
    abilityDomain: calculationProven ? "calculation" : null,
    // Problem.family_key identifies bank siblings. It is not a learning type.
    typeKey: null,
    details: calculationProven
      ? { abilityEvidence: "explicit_source_calculation" }
      : {},
  };
}

async function metadataTableExists(tx: SqlClient): Promise<boolean> {
  const [row] = await tx.$queryRaw<{ exists: boolean }[]>`
    SELECT to_regclass('public.problem_metadata') IS NOT NULL AS "exists"`;
  return row.exists;
}

function readPage(
  tx: SqlClient,
  grade: Grade,
  cursor: string | null,
  batchSize: number,
  hasTable: boolean,
  apply = false,
) {
  // sourceMeta.ts also maps generic material labels such as «5분 TEST» to
  // 기초 연산. Require an explicit publisher label plus the item's reviewed
  // 계산 class (load-school-textbook.ts), which is independent of difficulty.
  const sourceIsCalculation = Prisma.sql`
    p.source = 'school_textbook' AND p.problem_type = '계산' AND EXISTS (
      SELECT 1 FROM public.source_material sm WHERE sm.id = p.source_material_id
        AND sm.kind = '기초 연산'
        AND regexp_replace(sm.kind_raw, '[[:space:]]+', '', 'g') IN ('계산력강화문제', '기초연산', '연산학습지')
      ${apply ? Prisma.sql`FOR SHARE OF sm` : Prisma.empty}
    )`;
  return tx.$queryRaw<BankRow[]>(Prisma.sql`
    SELECT p.id::text AS id, u.grade, u.chapter, u.section,
      (${sourceIsCalculation}) AS "calculationProven",
      ${
        hasTable
          ? Prisma.sql`
        m.problem_id IS NOT NULL AS "hasMetadata", m.content_domain AS "storedContentDomain",
        m.ability_domain AS "storedAbilityDomain", m.type_key AS "storedTypeKey",
        COALESCE(m.details <> '{}'::jsonb, false) AS "hasStoredDetails"`
          : Prisma.sql`
        false AS "hasMetadata", NULL::text AS "storedContentDomain",
        NULL::text AS "storedAbilityDomain", NULL::text AS "storedTypeKey", false AS "hasStoredDetails"`
      }
    FROM public.problem p
    JOIN public.unit u ON u.id = p.unit_id
    ${hasTable ? Prisma.sql`LEFT JOIN public.problem_metadata m ON m.problem_id = p.id` : Prisma.empty}
    WHERE p.pool = ${DEFAULT_PROBLEM_POOL}::public.problem_pool
      AND p.review_status = 'approved' AND p.direct_use_allowed AND u.grade = ${grade}
      ${cursor === null ? Prisma.empty : Prisma.sql`AND p.id > ${cursor}::uuid`}
      ${apply ? Prisma.sql`AND m.problem_id IS NULL` : Prisma.empty}
    ORDER BY p.id LIMIT ${batchSize}
    ${apply ? Prisma.sql`FOR SHARE OF p, u` : Prisma.empty}`);
}

const newCoverage = () => ({
  contentDomain: { known: 0, unknown: 0 },
  abilityDomain: { known: 0, unknown: 0 },
  typeKey: { known: 0, unknown: 0 },
  details: { known: 0, unknown: 0 },
});

function countCoverage(
  coverage: ReturnType<typeof newCoverage>,
  facts: CoverageFacts,
  hasDetails: boolean,
) {
  coverage.contentDomain[facts.contentDomain?.trim() ? "known" : "unknown"]++;
  coverage.abilityDomain[facts.abilityDomain?.trim() ? "known" : "unknown"]++;
  coverage.typeKey[facts.typeKey?.trim() ? "known" : "unknown"]++;
  coverage.details[hasDetails ? "known" : "unknown"]++;
}

export async function auditProblemMetadata(
  tx: SqlClient,
  grades: readonly Grade[],
  batchSize: number,
) {
  const tablePresent = await metadataTableExists(tx);
  const byGrade = [];
  let total = 0;
  for (const grade of grades) {
    const report = {
      grade,
      total: 0,
      existing: 0,
      missing: 0,
      backfillable: 0,
      withoutSupportedFacts: 0,
      storedCoverage: newCoverage(),
      missingCoverage: newCoverage(),
    };
    let cursor: string | null = null;
    while (true) {
      const rows = await readPage(tx, grade, cursor, batchSize, tablePresent);
      if (rows.length === 0) break;
      for (const row of rows) {
        report.total++;
        if (row.hasMetadata) {
          report.existing++;
          countCoverage(
            report.storedCoverage,
            {
              contentDomain: row.storedContentDomain,
              abilityDomain: row.storedAbilityDomain,
              typeKey: row.storedTypeKey,
            },
            row.hasStoredDetails,
          );
        } else {
          report.missing++;
          const facts = classify(row);
          if (facts.contentDomain || facts.abilityDomain) report.backfillable++;
          else report.withoutSupportedFacts++;
          countCoverage(report.missingCoverage, facts, row.calculationProven);
        }
      }
      cursor = rows[rows.length - 1].id;
    }
    total += report.total;
    byGrade.push(report);
  }
  return { mode: "audit", tablePresent, total, byGrade };
}

/** Run one batch in a repeatable-read transaction. The eligibility and
 * classification inputs stay locked until the insert commits. */
export async function applyMetadataBatch(
  tx: SqlClient,
  grade: Grade,
  cursor: string | null,
  batchSize: number,
) {
  const rows = await readPage(tx, grade, cursor, batchSize, true, true);
  const records = rows.flatMap((row) => {
    const facts = classify(row);
    if (!facts.contentDomain && !facts.abilityDomain) return [];
    return [
      Prisma.sql`(${row.id}::uuid, 1, ${facts.contentDomain}::text,
      ${facts.abilityDomain}::text, NULL, 'existing_bank', ${JSON.stringify(facts.details)}::jsonb)`,
    ];
  });
  const inserted =
    records.length === 0
      ? 0
      : await tx.$executeRaw(Prisma.sql`
    INSERT INTO public.problem_metadata
      (problem_id, schema_version, content_domain, ability_domain, type_key, provenance, details)
    VALUES ${Prisma.join(records)}
    ON CONFLICT (problem_id) DO NOTHING`);
  return {
    nextCursor: rows.at(-1)?.id ?? null,
    inserted,
    withoutSupportedFacts: rows.length - records.length,
  };
}

async function runApplyBatch(
  db: PrismaClient,
  grade: Grade,
  cursor: string | null,
  batchSize: number,
) {
  // A concurrent insert can abort a repeatable-read batch even with DO NOTHING.
  // Retry from the same cursor with a fresh snapshot after PostgreSQL rolls back.
  for (let attempt = 1; ; attempt++) {
    try {
      return await db.$transaction(
        (tx) => applyMetadataBatch(tx, grade, cursor, batchSize),
        { isolationLevel: "RepeatableRead", timeout: 20_000 },
      );
    } catch (error) {
      if (
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        attempt === 3
      )
        throw error;
      const sqlState = error.meta?.code;
      if (
        error.code !== "P2034" &&
        sqlState !== "40001" &&
        sqlState !== "40P01"
      )
        throw error;
    }
  }
}

async function main() {
  const args = parseMetadataBackfillArgs(process.argv.slice(2));
  if (args.help) {
    console.log(
      "Usage: tsx --env-file=<env> scripts/db/backfill-problem-metadata.ts [--grades 중1,중2,중3] [--batch-size 500] [--apply]",
    );
    console.log(
      "Audit is the default. Apply requires ALLOW_SHARED_IMPORT=1 and the problem_metadata migration.",
    );
    return;
  }
  const db = new PrismaClient({ log: [] });
  try {
    if (!args.apply) {
      const report = await readOnly(db, (tx) =>
        auditProblemMetadata(tx, args.grades, args.batchSize),
      );
      console.log(JSON.stringify(report, null, 2));
      return;
    }
    if (!(await readOnly(db, metadataTableExists)))
      throw new Error("PROBLEM_METADATA_MIGRATION_REQUIRED");

    for (const grade of args.grades) {
      let cursor: string | null = null;
      let inserted = 0;
      let withoutSupportedFacts = 0;
      while (true) {
        const batch = await runApplyBatch(db, grade, cursor, args.batchSize);
        if (batch.nextCursor === null) break;
        cursor = batch.nextCursor;
        inserted += batch.inserted;
        withoutSupportedFacts += batch.withoutSupportedFacts;
      }
      console.log(
        JSON.stringify({
          mode: "apply",
          grade,
          inserted,
          withoutSupportedFacts,
        }),
      );
    }
  } finally {
    await db.$disconnect();
  }
}

if (isDirectScript(import.meta.url)) {
  main().catch((error: unknown) => {
    console.error(safeCode(error));
    process.exitCode = 1;
  });
}
