/**
 * 고등 보강(high-gap) 운영 행을 **읽기 전용 거래**로 뽑는다. 쓰는 질의는 없다.
 *   npx tsx --conditions=react-server --env-file=<env> scripts/qa/high-gap-audit/extract.ts <과목> <출력 json>
 */
import { writeFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { readOnly, safeCode } from "../../db/problem-actual-format";
import {
  discoverReferences,
  referenceCounts,
} from "../../import/protected-question-maintenance";

async function main() {
  const [grade, out] = process.argv.slice(2);
  if (!grade || !out) throw new Error("USAGE_GRADE_AND_OUTPUT");
  const db = new PrismaClient({ log: [] });
  try {
    const result = await readOnly(db, async (tx) => {
      const rows = await tx.$queryRaw<{ id: string }[]>`
        SELECT p.id::text AS id, p.external_id AS "externalId", p.family_key AS "familyKey",
          p.problem_code AS "problemCode", p.unit_id::text AS "unitId",
          u.grade, u.chapter, u.section, p.difficulty::text AS difficulty,
          p.problem_type AS "problemType", p.question_type AS "questionType",
          p.content, p.answer, p.solution, p.figure_svg AS "figureSvg", p.figure_source AS "figureSource",
          p.figure_urls AS "figureUrls", p.source::text AS source, p.source_file AS "sourceFile",
          p.source_material_id::text AS "sourceMaterialId", p.origin_problem_id::text AS "originProblemId",
          p.exam_id::text AS "examId", p.pool::text AS pool, p.review_status::text AS "reviewStatus",
          p.direct_use_allowed AS "directUseAllowed", p.question_group_key AS "questionGroupKey",
          p.actual_format AS "actualFormat", p.actual_format_version AS "actualFormatVersion",
          p.actual_format_digest AS "actualFormatDigest", p.created_at::text AS "createdAt",
          to_jsonb(m) - 'problem_id' AS metadata
        FROM public.problem p JOIN public.unit u ON u.id = p.unit_id
        LEFT JOIN public.problem_metadata m ON m.problem_id = p.id
        WHERE p.external_id LIKE 'engine-high:high-gap-%' AND u.grade = ${grade}
        ORDER BY p.external_id`;
      const formatVersions = await tx.$queryRaw<unknown[]>`
        SELECT actual_format_version AS version, count(*)::int AS n FROM public.problem
        WHERE pool = 'shared' GROUP BY 1 ORDER BY 2 DESC`;
      const units = await tx.$queryRaw<unknown[]>`
        SELECT id::text AS id, chapter, section FROM public.unit WHERE grade = ${grade} ORDER BY chapter, section`;
      const others = await tx.$queryRaw<unknown[]>`
        SELECT p.id::text AS id, p.external_id AS "externalId", p.source::text AS source,
          u.section, p.content, p.answer
        FROM public.problem p JOIN public.unit u ON u.id = p.unit_id
        WHERE u.grade = ${grade} AND (p.external_id IS NULL OR p.external_id NOT LIKE 'engine-high:high-gap-%')`;
      // 시험지 · 답안 · 장바구니 · 교재 확정본처럼 이 문항을 가리키는 줄의 수
      const references = await referenceCounts(
        tx,
        await discoverReferences(tx),
        rows.map((r) => r.id),
      );
      return {
        capturedAt: new Date().toISOString(),
        grade,
        transactionReadOnly: true,
        rows,
        formatVersions,
        units,
        others,
        references,
      };
    });
    writeFileSync(out, JSON.stringify(result, null, 1) + "\n", { mode: 0o600 });
    console.log(
      JSON.stringify({
        rows: result.rows.length,
        others: result.others.length,
        units: result.units.length,
        formatVersions: result.formatVersions,
      }),
    );
  } finally {
    await db.$disconnect();
  }
}
main().catch((error) => {
  console.error(
    `읽기 실패: ${safeCode(error)}`,
    process.env.AUDIT_DEBUG ? error : "",
  );
  process.exitCode = 1;
});
