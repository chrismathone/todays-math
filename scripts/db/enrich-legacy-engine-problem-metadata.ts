/**
 * npx tsx --env-file=<env> scripts/db/enrich-legacy-engine-problem-metadata.ts
 * ALLOW_SHARED_IMPORT=1 npx tsx --env-file=<env> scripts/db/enrich-legacy-engine-problem-metadata.ts --apply
 * Run the historical metadata backfill first to give legacy rows an existing_bank record.
 *
 * 추론 갈래(`reasoning:reasoning-*`) 행 — 메타데이터가 아예 없는 행을 채택 길 그대로 채운다(2026-12-17):
 *   node --conditions=react-server --import tsx --env-file=<env> scripts/db/enrich-legacy-engine-problem-metadata.ts --reasoning
 *   ALLOW_SHARED_IMPORT=1 … --reasoning --apply --expect-rows <드라이런의 fill> [--backup <실행 기록 파일>]
 *   ALLOW_SHARED_IMPORT=1 … --reasoning --revert <실행 기록 파일>
 * 이 도구의 옛 갈래(engine-* 바깥 열쇠 · existing_bank 메타데이터를 고치기만)는 그 행들을 못 덮는다 — 본문은
 * `enrich-reasoning-problem-metadata.ts`.
 */
import { Prisma, PrismaClient } from "@prisma/client";
import { CURRICULUM_UNITS } from "../../prisma/seed-data/units";
import {
  legacyNativeFamilyKey,
  nativeFamilyKey,
  parseNativeExternalId,
} from "@/contracts/nativeDescriptive.contract";
import { elementaryUnits, listedForms } from "@/lib/elementary/generate";
import { nativeDescriptiveDefinitions } from "@/lib/engine/nativeDescriptive20261018";
import { middleComboDefinitions } from "@/lib/middle/combo";
import { registeredTypes } from "@/lib/middle/generate";
import {
  judgeExternalId,
  parseJudgeExternalId,
} from "@/lib/middle/judge/contract";
import { judgementDefinitions } from "@/lib/middle/judge/registry";
import { DEFAULT_PROBLEM_POOL } from "@/lib/problemPool";
import { isDirectScript } from "../import/isDirectScript";
import { parseMetadataBackfillArgs } from "./backfill-problem-metadata";
import { readOnly, safeCode, type SqlClient } from "./problem-actual-format";

type Grade = ReturnType<typeof parseMetadataBackfillArgs>["grades"][number];
type Lesson = { grade: string; chapter: string; section: string };
type Stock = Lesson & {
  externalId: string;
  familyKey: string | null;
  questionType: string | null;
};
type Generation = {
  engine: "legacy-math";
  familyId?: string;
  familyVersion?: string;
  seed: number;
  variant?: number;
};
type Identity = {
  kind: "middle" | "elementary" | "combo" | "judge" | "native";
  typeKey?: string;
  typeLabel?: string;
  generation: Generation;
};

const lessonKey = (unit: Lesson) =>
  JSON.stringify([unit.grade, unit.chapter, unit.section]);
const elementaryLessons = new Map(
  elementaryUnits().map((unit) => [lessonKey(unit), unit]),
);
const middleChapters = new Map<string, string | null>();
for (const unit of CURRICULUM_UNITS) {
  if (!unit.grade.startsWith("중")) continue;
  const key = JSON.stringify([unit.grade, unit.section]);
  middleChapters.set(key, middleChapters.has(key) ? null : unit.chapter);
}
const middleTypes = new Map(
  registeredTypes().map((entry) => [entry.key, entry]),
);
const combos = new Map(
  middleComboDefinitions().map((entry) => [entry.id, entry]),
);
const judges = new Map(
  judgementDefinitions().map((entry) => [entry.key, entry]),
);
const native = new Map(
  nativeDescriptiveDefinitions().map((entry) => [entry.definitionId, entry]),
);

function matchesMiddleLesson(row: Lesson, grade: string, section: string) {
  return (
    row.grade === grade &&
    row.section === section &&
    middleChapters.get(JSON.stringify([grade, section])) === row.chapter
  );
}

function canonicalInteger(raw: string): number | undefined {
  const value = Number(raw);
  return Number.isSafeInteger(value) && String(value) === raw
    ? value
    : undefined;
}

/** The legacy loader built these IDs before insertion. Registry lookups do not run generators. */
export function recoverLegacyEngineIdentity(row: Stock): Identity | null {
  const { externalId, familyKey, questionType } = row;
  const elementary =
    /^engine-elem:([^|]+)\|([^|]+)\|([^|]+)\|f([^|]+)\|(단답형|객관식|서술형)\|s(-?\d+)$/.exec(
      externalId,
    );
  if (elementary) {
    const [, grade, chapter, section, formId, format, rawSeed] = elementary;
    const seed = canonicalInteger(rawSeed);
    const unit = elementaryLessons.get(lessonKey(row));
    if (
      !unit ||
      grade !== row.grade ||
      chapter !== row.chapter ||
      section !== row.section ||
      questionType !== format ||
      familyKey !== `elem:${grade}|${section}|${formId}` ||
      seed === undefined ||
      !listedForms(unit).some((form) => form.id === formId) ||
      externalId !==
        `engine-elem:${grade}|${chapter}|${section}|f${formId}|${format}|s${seed}`
    )
      return null;
    // Old elementary IDs carry the effective seed and omit the variant index.
    return {
      kind: "elementary",
      typeKey: familyKey,
      generation: { engine: "legacy-math", familyId: formId, seed },
    };
  }

  const middle =
    /^engine-(mid|mid-combo):(.+)\|s(-?\d+)\|v(\d+)\|(단답형|객관식|서술형)$/.exec(
      externalId,
    );
  if (middle) {
    const [, engine, key, rawSeed, rawVariant, format] = middle;
    const seed = canonicalInteger(rawSeed);
    const variant = canonicalInteger(rawVariant);
    if (
      familyKey !== `mid:${key}` ||
      questionType !== format ||
      seed === undefined ||
      variant === undefined ||
      externalId !== `engine-${engine}:${key}|s${seed}|v${variant}|${format}`
    )
      return null;
    const generation = { engine: "legacy-math", seed, variant } as const;
    if (engine === "mid") {
      const type = middleTypes.get(key);
      if (!type || !matchesMiddleLesson(row, type.grade, type.unitSection))
        return null;
      return {
        kind: "middle",
        typeKey: key,
        typeLabel: type.rpmTitle,
        generation: { ...generation, familyId: key },
      };
    }
    const combo = combos.get(key);
    if (
      !combo ||
      format === "서술형" ||
      !matchesMiddleLesson(row, combo.anchorGrade, combo.anchorSection)
    )
      return null;
    // A combo ID identifies its recipe. Multi-family recipes do not encode the selected subfamily.
    return {
      kind: "combo",
      typeKey: key,
      generation: {
        ...generation,
        ...(combo.familyIds.length === 1 && { familyId: combo.familyIds[0] }),
      },
    };
  }

  const judge = parseJudgeExternalId(externalId);
  if (judge) {
    const definition = judges.get(judge.judgeKey);
    if (
      !definition ||
      definition.ruleVersion !== judge.ruleVersion ||
      familyKey !== definition.familyKey ||
      questionType !== "객관식" ||
      judge.questionType !== questionType ||
      !Number.isSafeInteger(judge.seed) ||
      !Number.isSafeInteger(judge.variant) ||
      judgeExternalId(judge) !== externalId ||
      !matchesMiddleLesson(row, definition.grade, definition.unitSection)
    )
      return null;
    return {
      kind: "judge",
      typeKey: definition.key,
      typeLabel: definition.title,
      generation: {
        engine: "legacy-math",
        familyId: definition.familyId,
        familyVersion: `r${judge.ruleVersion}`,
        seed: judge.seed,
        variant: judge.variant,
      },
    };
  }

  const authored = parseNativeExternalId(externalId);
  const definition = authored && native.get(authored.definitionId);
  if (
    !authored ||
    !definition ||
    questionType !== "서술형" ||
    // 2026-12-17 이전 키(`native-desc:`)와 옮긴 뒤의 키(`reasoning:…`) 둘 다 같은 정의다
    (familyKey !== nativeFamilyKey(authored.definitionId) &&
      familyKey !== legacyNativeFamilyKey(authored.definitionId)) ||
    row.grade !== definition.grade ||
    row.chapter !== definition.chapter ||
    row.section !== definition.unitSection
  )
    return null;
  // The ordinary loader does not assign native descriptive rows a type key.
  return {
    kind: "native",
    typeLabel: definition.title,
    generation: {
      engine: "legacy-math",
      familyId: authored.definitionId,
      seed: authored.seed,
      variant: authored.variant,
    },
  };
}

type Metadata = { typeKey: string | null; details: Prisma.JsonObject };
type BankRow = Stock & {
  id: string;
  provenance: string | null;
  schemaVersion: number | null;
} & Metadata;

function missingPatch(
  row: Metadata,
  identity: Identity,
): Metadata | "conflict" | null {
  const stored = row.details.generation;
  if (stored != null && (typeof stored !== "object" || Array.isArray(stored)))
    return "conflict";
  const generation = { ...stored };
  let generationChanged = false;
  for (const [key, value] of Object.entries(identity.generation)) {
    if (generation[key] != null && generation[key] !== value) return "conflict";
    if (generation[key] == null && value !== undefined) {
      generation[key] = value;
      generationChanged = true;
    }
  }
  const typeKey = row.typeKey ?? identity.typeKey ?? null;
  const addLabel =
    row.details.typeLabel == null && identity.typeLabel !== undefined;
  if (typeKey === row.typeKey && !addLabel && !generationChanged) return null;
  return {
    typeKey,
    details: {
      ...row.details,
      ...(addLabel && { typeLabel: identity.typeLabel! }),
      ...(generationChanged && { generation }),
    },
  };
}

async function metadataTableExists(tx: SqlClient) {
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
  apply: boolean,
) {
  return tx.$queryRaw<BankRow[]>(Prisma.sql`
    SELECT p.id::text AS id, u.grade, u.chapter, u.section, p.external_id AS "externalId",
      p.family_key AS "familyKey", p.question_type AS "questionType",
      ${
        hasTable
          ? Prisma.sql`m.provenance, m.schema_version AS "schemaVersion", m.type_key AS "typeKey", m.details`
          : Prisma.sql`NULL::text AS provenance, NULL::int AS "schemaVersion", NULL::text AS "typeKey", NULL::jsonb AS details`
      }
    FROM public.problem p
    JOIN public.unit u ON u.id = p.unit_id
    ${
      apply
        ? Prisma.sql`JOIN public.problem_metadata m ON m.problem_id = p.id`
        : hasTable
          ? Prisma.sql`LEFT JOIN public.problem_metadata m ON m.problem_id = p.id`
          : Prisma.empty
    }
    WHERE p.pool = ${DEFAULT_PROBLEM_POOL}::public.problem_pool AND p.review_status = 'approved'
      AND p.direct_use_allowed AND p.source = 'manual' AND u.grade = ${grade}
      AND p.external_id LIKE ANY (ARRAY['engine-mid:%', 'engine-mid-combo:%', 'engine-mid-judge:%', 'engine-elem:%', 'engine-native-desc:%'])
      ${apply ? Prisma.sql`AND m.provenance = 'existing_bank' AND m.schema_version = 1` : Prisma.empty}
      ${cursor === null ? Prisma.empty : Prisma.sql`AND p.id > ${cursor}::uuid`}
    ORDER BY p.id LIMIT ${batchSize}
    ${apply ? Prisma.sql`FOR SHARE OF p, u FOR NO KEY UPDATE OF m` : Prisma.empty}`);
}

export async function processLegacyEnginePage(
  tx: SqlClient,
  grade: Grade,
  cursor: string | null,
  batchSize: number,
  hasTable: boolean,
  apply = false,
) {
  const rows = await readPage(tx, grade, cursor, batchSize, hasTable, apply);
  const coverage = { middle: 0, elementary: 0, combo: 0, judge: 0, native: 0 };
  const result = {
    scanned: rows.length,
    coverage,
    unmatched: 0,
    missingMetadata: 0,
    protectedMetadata: 0,
    conflicts: 0,
    complete: 0,
    enrichable: 0,
    updated: 0,
    nextCursor: rows.at(-1)?.id ?? null,
  };
  const changes = [];
  for (const row of rows) {
    const identity = recoverLegacyEngineIdentity(row);
    if (!identity) {
      result.unmatched++;
      continue;
    }
    coverage[identity.kind]++;
    if (row.provenance === null) {
      result.missingMetadata++;
      continue;
    }
    if (row.provenance !== "existing_bank" || row.schemaVersion !== 1) {
      result.protectedMetadata++;
      continue;
    }
    const patch = missingPatch(row, identity);
    if (patch === "conflict") {
      result.conflicts++;
      continue;
    }
    if (!patch) {
      result.complete++;
      continue;
    }
    result.enrichable++;
    changes.push({ id: row.id, ...patch });
  }
  // Apply holds the problem, canonical unit and metadata locks from this read until commit.
  if (apply && changes.length) {
    result.updated = await tx.$executeRaw(Prisma.sql`
      UPDATE public.problem_metadata m SET type_key = data."typeKey", details = data.details, updated_at = now()
      FROM jsonb_to_recordset(${JSON.stringify(changes)}::jsonb) AS data(id uuid, "typeKey" text, details jsonb)
      WHERE m.problem_id = data.id AND m.provenance = 'existing_bank' AND m.schema_version = 1`);
  }
  return result;
}

async function applyPage(
  db: PrismaClient,
  grade: Grade,
  cursor: string | null,
  batchSize: number,
) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await db.$transaction(
        (tx) =>
          processLegacyEnginePage(tx, grade, cursor, batchSize, true, true),
        { isolationLevel: "RepeatableRead", timeout: 20_000 },
      );
    } catch (error) {
      if (
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        attempt === 3 ||
        (error.code !== "P2034" &&
          error.meta?.code !== "40001" &&
          error.meta?.code !== "40P01")
      )
        throw error;
    }
  }
}

async function reportGrade(
  grade: Grade,
  page: (cursor: string | null) => ReturnType<typeof processLegacyEnginePage>,
) {
  const first = await page(null);
  const { nextCursor, coverage, ...counts } = first;
  let cursor = nextCursor;
  while (cursor !== null) {
    const batch = await page(cursor);
    for (const key of Object.keys(counts) as (keyof typeof counts)[])
      counts[key] += batch[key];
    for (const key of Object.keys(coverage) as (keyof typeof coverage)[])
      coverage[key] += batch.coverage[key];
    cursor = batch.nextCursor;
  }
  return { grade, ...counts, coverage };
}

/** `--reasoning` 이 맨 앞에 오면 추론 갈래 채우기로 — 나머지 인자는 그쪽이 읽는다 */
export function legacyEnrichMode(args: readonly string[]) {
  return args[0] === "--reasoning" ? "reasoning" : "legacy";
}

async function main() {
  const argv = process.argv.slice(2);
  if (legacyEnrichMode(argv) === "reasoning") {
    // 채택 길(`server-only`)을 그대로 쓰므로 그 갈래에서만 싣는다
    const { runReasoningMetadata } =
      await import("./enrich-reasoning-problem-metadata");
    await runReasoningMetadata(argv.slice(1));
    return;
  }
  const { apply, grades, batchSize, help } = parseMetadataBackfillArgs(argv);
  if (help) {
    console.log(
      "Usage: tsx --env-file=<env> scripts/db/enrich-legacy-engine-problem-metadata.ts [--grades 중1,중2,중3] [--batch-size 500] [--apply]",
    );
    console.log(
      "       node --conditions=react-server --import tsx --env-file=<env> scripts/db/enrich-legacy-engine-problem-metadata.ts --reasoning [--apply --expect-rows N [--backup F] | --revert F]",
    );
    console.log(
      "Audit is the default. Apply requires ALLOW_SHARED_IMPORT=1 and existing_bank metadata.",
    );
    return;
  }
  const db = new PrismaClient({ log: [] });
  try {
    if (apply) {
      if (!(await readOnly(db, metadataTableExists)))
        throw new Error("PROBLEM_METADATA_MIGRATION_REQUIRED");
      for (const grade of grades) {
        const report = await reportGrade(grade, (cursor) =>
          applyPage(db, grade, cursor, batchSize),
        );
        console.log(JSON.stringify({ mode: "apply", ...report }));
      }
      return;
    }
    const report = await readOnly(db, async (tx) => {
      const tablePresent = await metadataTableExists(tx);
      const byGrade = [];
      for (const grade of grades) {
        byGrade.push(
          await reportGrade(grade, (cursor) =>
            processLegacyEnginePage(tx, grade, cursor, batchSize, tablePresent),
          ),
        );
      }
      return { mode: "audit", tablePresent, byGrade };
    });
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await db.$disconnect();
  }
}

if (isDirectScript(import.meta.url)) {
  main().catch((error: unknown) => {
    console.error(
      error instanceof Error && error.message.startsWith("REASONING_")
        ? error.message
        : safeCode(error),
    );
    process.exitCode = 1;
  });
}
