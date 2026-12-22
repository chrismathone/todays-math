/**
 * 후보 연결 계약의 실측 — 제안한 정확 목록 조건을 SQL 과 Prisma 두 벌로 만들어 **읽기 전용 거래**에서 돌린다.
 *   npx tsx --conditions=react-server --env-file=<env> scripts/qa/high-gap-audit/link-check.ts <후보-연결-목록.json>
 * 여섯 값(외부 ID · 문항류 · 단원 · 난이도 · 형식 · 엔진 표지)이 다 맞는 행만 잡히고, 하나라도 다르면 0 이어야 한다.
 */
import { readFileSync } from "node:fs";
import { Prisma, PrismaClient } from "@prisma/client";
import {
  readOnly,
  formatInputDigest,
  sha256,
  type FormatRow,
} from "../../db/problem-actual-format";
import { ACTUAL_FORMAT_VERSION } from "../../../src/lib/problem/actualFormat";
import {
  ENGINE_PROBLEM_SQL,
  engineProblemWhere,
} from "../../../src/lib/problem/engineProvenance";

type Entry = Pick<Prisma.ProblemGetPayload<object>, "difficulty" | "unitId"> & {
  externalId: string;
  familyKey: string;
  questionType: string;
  formatDigest: string;
  rowDigest: string;
};

const lit = (v: string) => `'${v.replaceAll("'", "''")}'`;
export const linkSql = (list: readonly Entry[]) =>
  list.length
    ? `COALESCE((
  p."source" = 'manual' AND p."source_material_id" IS NULL AND p."origin_problem_id" IS NULL
  AND p."source_file" IS NULL AND p."exam_id" IS NULL
  AND EXISTS (SELECT 1 FROM "problem_metadata" m WHERE m."problem_id" = p."id" AND m."provenance" = 'engine')
  AND (${list
    .map(
      (
        e,
      ) => `(p."external_id" = ${lit(e.externalId)} AND p."family_key" = ${lit(e.familyKey)}
    AND p."unit_id" = ${lit(e.unitId)}::uuid AND p."difficulty" = ${lit(e.difficulty)} AND p."question_type" = ${lit(e.questionType)})`,
    )
    .join(" OR ")})
), FALSE)`
    : "FALSE";
export const linkWhere = (list: readonly Entry[]) =>
  ({
    source: "manual",
    sourceMaterialId: null,
    originProblemId: null,
    sourceFile: null,
    examId: null,
    metadata: { provenance: "engine" },
    OR: list.map(
      ({ externalId, familyKey, unitId, difficulty, questionType }) => ({
        externalId,
        familyKey,
        unitId,
        difficulty,
        questionType,
      }),
    ),
  }) satisfies Prisma.ProblemWhereInput;

async function main() {
  const list = JSON.parse(readFileSync(process.argv[2]!, "utf8")) as Entry[];
  const db = new PrismaClient({ log: [] });
  try {
    const result = await readOnly(db, async (tx) => {
      const bySql = (l: readonly Entry[]) =>
        tx.$queryRawUnsafe<{ id: string }[]>(
          `SELECT p.id::text AS id FROM public.problem p WHERE ${linkSql(l)} ORDER BY 1`,
        );
      const byPrisma = (l: readonly Entry[]) =>
        tx.problem.findMany({
          where: linkWhere(l),
          select: { id: true },
          orderBy: { id: "asc" },
        });
      const a = await bySql(list),
        b = await byPrisma(list);
      // 한 칸씩 틀리게 바꾼 목록 — 하나도 잡히면 안 된다.
      const other = <K extends keyof Entry>(k: K, v: (e: Entry) => Entry[K]) =>
        list.map((e) => ({ ...e, [k]: v(e) }));
      const tampered = {
        externalId: other("externalId", (e) => `${e.externalId}x`),
        familyKey: other("familyKey", (e) => `${e.familyKey}x`),
        unitId: other("unitId", () => "00000000-0000-4000-8000-000000000000"),
        difficulty: other(
          "difficulty",
          (e) =>
            (e.difficulty === "기본" ? "연산" : "기본") as Entry["difficulty"],
        ),
        questionType: other("questionType", (e) =>
          e.questionType === "객관식" ? "단답형" : "객관식",
        ),
      };
      const leaks: Record<string, number> = {};
      for (const [k, l] of Object.entries(tampered))
        leaks[k] = (await bySql(l)).length + (await byPrisma(l)).length;
      const ids = list.map((e) => e.externalId);
      const [now] = await tx.$queryRaw<{ n: number }[]>(
        Prisma.sql`SELECT count(*)::int AS n FROM public.problem p WHERE p.external_id = ANY(${ids}) AND ${Prisma.raw(ENGINE_PROBLEM_SQL)}`,
      );
      const nowPrisma = await tx.problem.count({
        where: { AND: [{ externalId: { in: ids } }, engineProblemWhere] },
      });
      const rows = await tx.$queryRaw<
        (FormatRow & { externalId: string })[]
      >`SELECT p.id::text AS id, p.external_id AS "externalId", p.content, p.answer, p.question_type AS "questionType",
        p.problem_type AS "problemType", p.family_key AS "familyKey", p.question_group_key AS "questionGroupKey" FROM public.problem p WHERE p.external_id = ANY(${ids})`;
      const want = new Map(list.map((e) => [e.externalId, e.formatDigest]));
      return {
        listed: list.length,
        sql: a.length,
        prisma: b.length,
        sameIds: JSON.stringify(a) === JSON.stringify(b),
        leaks,
        currentlyEngine: { sql: now!.n, prisma: nowPrisma },
        digestAgrees: rows.filter(
          (r) => formatInputDigest(r) === want.get(r.externalId),
        ).length,
      };
    });
    console.log(
      JSON.stringify(
        {
          ...result,
          actualFormatVersion: ACTUAL_FORMAT_VERSION,
          listDigest: sha256(JSON.stringify(list)),
        },
        null,
        1,
      ),
    );
    if (
      result.sql !== list.length ||
      !result.sameIds ||
      result.digestAgrees !== list.length ||
      Object.values(result.leaks).some(Boolean)
    )
      process.exitCode = 1;
  } finally {
    await db.$disconnect();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
