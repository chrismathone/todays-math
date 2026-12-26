import "server-only";
import { withActualFormat } from "@/lib/problem/writeActualFormat";

import { Prisma } from "@prisma/client";
import { invalidateBankReadCache } from "@/lib/bankReadCache";
import { db } from "@/lib/db";
import { ACTUAL_FORMAT_VERSION } from "@/lib/problem/actualFormat";
import { DEFAULT_PROBLEM_POOL } from "@/lib/problemPool";
import { APP_VISIBLE_PROBLEM_POOL } from "@/lib/problemVisibility";
import type { Difficulty } from "@/contracts/difficulty";
import type { ProblemMetadata } from "@/contracts/problemMetadata.contract";
import { storeProblemMetadata } from "@/lib/problem/metadata/store";

export class PendingAdoptionConflict extends Error {}

export type AdoptionLesson = {
  grade: string;
  chapter: string;
  section: string;
};
export type PendingAdoptionItem = {
  unit: AdoptionLesson & { id?: string };
  externalId: string;
  familyKey: string;
  difficulty: Difficulty;
  problemType: "활용" | "서술형";
  questionType: "객관식" | "단답형" | "서술형";
  content: string;
  answer: string;
  solution: string;
  figureSvg: string | null;
  /**
   * 보기마다 그림인 객관식만 — 보기 그림의 SVG 데이터 주소와 짝(보기 번호). `figure_urls` · `choice_figure_index` 로
   * 들어간다(D-156). 없는 문항은 두 칸이 빈 배열로 들어가 전과 같은 행이다.
   */
  figureUrls?: string[];
  choiceFigureIndex?: number[];
  actualFormat: "multiple_choice" | "short_answer" | "descriptive";
  actualFormatDigest: string;
  metadata: ProblemMetadata;
};
type Match = { id: string; externalId: string; same: boolean; status: string };

export async function storePendingAdoption(
  /** 고른 교사. 채택 명부로 넣는 공용 문항에는 주인이 없다. */
  teacherId: string | null,
  selected: readonly PendingAdoptionItem[],
  beforeInsert?: (
    tx: Pick<Prisma.TransactionClient, "$queryRaw">,
    units: (AdoptionLesson & { id: string })[],
  ) => Promise<void>,
  /**
   * 행과 메타데이터를 넣은 뒤 같은 거래 안에서 부른다. 승인 표처럼 문항 행과 함께 들어가야 하는 기록을 넣는다.
   * 던지면 거래 전체가 되돌아간다.
   */
  afterStore?: (
    tx: Pick<Prisma.TransactionClient, "$queryRaw">,
    stored: { externalId: string; problemId: string; created: boolean }[],
  ) => Promise<void>,
  /**
   * 고쳐 바꾸는 문항만(`scripts/qa/high-items/adoption/swap.ts`): 새 외부 ID → 그 문항이 대신하는 옛 행의 외부 ID.
   * 해설만 고친 새 행은 옛 행과 발문이 같다. 여기 적힌 옛 행(같은 유형)과의 같은 발문만 겹침으로 세지 않는다.
   * 없으면 예외가 없다.
   */
  replacing?: ReadonlyMap<string, string>,
) {
  const result = await db.$transaction(
    async (tx) => {
      // Serialize overlapping selections in unit order. READ COMMITTED gives
      // the next statement a fresh view after a concurrent adopter commits.
      const units = await tx.$queryRaw<
        (AdoptionLesson & { id: string })[]
      >(Prisma.sql`
        SELECT id, grade, chapter, section FROM public.unit
        WHERE (grade, chapter, section) IN (
          SELECT grade, chapter, section
          FROM jsonb_to_recordset(${JSON.stringify(selected.map((q) => q.unit))}::jsonb)
            AS wanted(grade text, chapter text, section text)
        )
        ORDER BY id FOR NO KEY UPDATE`);
      const rows = selected.map(({ unit, ...item }) => {
        const matches = units.filter(
          (u) =>
            u.grade === unit.grade &&
            u.chapter === unit.chapter &&
            u.section === unit.section,
        );
        if (
          matches.length !== 1 ||
          (unit.id !== undefined && unit.id !== matches[0].id)
        )
          throw new PendingAdoptionConflict(
            "교재와 정확히 일치하는 단원을 하나로 확인할 수 없습니다.",
          );
        const row = withActualFormat(item);
        if (
          row.familyKey !== item.familyKey ||
          row.actualFormat !== item.actualFormat ||
          row.actualFormatDigest !== item.actualFormatDigest
        )
          throw new PendingAdoptionConflict(
            "승인한 문항과 저장할 형식 정보가 다릅니다.",
          );
        return {
          ...row,
          unitId: matches[0].id,
          replaces: replacing?.get(item.externalId) ?? null,
        };
      });
      await beforeInsert?.(tx, units);
      const candidates = Prisma.sql`jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) AS c(
        "externalId" text, "familyKey" text, "unitId" uuid, difficulty text,
        "problemType" text, "questionType" text, content text, answer text,
        solution text, "figureSvg" text, "actualFormat" text, "actualFormatDigest" text,
        replaces text, "figureUrls" text[], "choiceFigureIndex" int[])`;
      // Also guard against a reused prompt under a different key. A hidden,
      // rejected, locked or edited row can never be silently replaced.
      // Verified reasoning variants in one family may share instructions while
      // their original diagrams carry different mathematical conditions. The same
      // holds for the high-school engine families in every format (`high:` IDs).
      // A corrected published item gets a new external ID while the earlier
      // row stays (printed tests still read it). Only the caller-named earlier
      // row of the same family is no collision for it (`replacing`).
      const collision = Prisma.sql`(p.external_id = c."externalId"
        OR (
          p.unit_id = c."unitId" AND p.content = c.content
          AND (
            p.family_key = c."familyKey"
            AND (c."familyKey" LIKE 'reasoning:%' OR c."externalId" LIKE 'high:%')
            AND p.figure_source = 'engine'
            AND p.figure_svg <> c."figureSvg"
          ) IS NOT TRUE
          AND (
            c."figureUrls" IS NOT NULL
            AND cardinality(p.figure_urls) > 0
            AND p.figure_urls <> c."figureUrls"
          ) IS NOT TRUE
          AND (p.external_id = c.replaces AND p.family_key = c."familyKey") IS NOT TRUE
        ))`;

      // Filter BEFORE INSERT: the D-105 code trigger takes a family sequence
      // number even for ON CONFLICT DO NOTHING. Never update an existing row.
      // exam-wiring: 기출아님 — 원장이 고른 자체 제작 문항을 검수 대기로 넣는다.
      const inserted = await tx.$queryRaw<{ externalId: string }[]>(Prisma.sql`
        INSERT INTO public.problem (
          id, user_id, unit_id, external_id, family_key, source, difficulty,
          problem_type, question_type, content, answer, solution, solution_source,
          figure_svg, figure_source, actual_format, actual_format_version,
          actual_format_digest, pool, review_status, direct_use_allowed, updated_at,
          figure_urls, choice_figure_index
        )
        SELECT gen_random_uuid(), ${teacherId}::uuid, c."unitId", c."externalId", c."familyKey",
          'manual', c.difficulty::difficulty, c."problemType", c."questionType",
          c.content, c.answer, c.solution, 'original', c."figureSvg",
          CASE WHEN c."figureSvg" IS NOT NULL OR c."figureUrls" IS NOT NULL THEN 'engine' END,
          c."actualFormat", ${ACTUAL_FORMAT_VERSION}, c."actualFormatDigest",
          ${DEFAULT_PROBLEM_POOL}::problem_pool, 'pending', true, now() AT TIME ZONE 'UTC',
          COALESCE(c."figureUrls", '{}'::text[]), COALESCE(c."choiceFigureIndex", '{}'::int[])
        FROM ${candidates}
        WHERE NOT EXISTS (SELECT 1 FROM public.problem p WHERE ${collision})
        ORDER BY c."unitId", c."familyKey"
        ON CONFLICT (external_id) DO NOTHING
        RETURNING external_id AS "externalId"`);

      // Check every selection against the persisted facts under a row lock.
      // No private content or provenance leaves PostgreSQL. The existing
      // review action changes only review_status, so a manual lock still wins.
      const matches = await tx.$queryRaw<Match[]>(Prisma.sql`
        SELECT p.id::text AS id, c."externalId", p.review_status::text AS status,
          (p.external_id = c."externalId" AND p.unit_id = c."unitId"
           AND p.family_key = c."familyKey" AND p.difficulty::text = c.difficulty
           AND p.direct_use_allowed AND p.source = 'manual' AND p.solution_source = 'original'
           AND p.origin_problem_id IS NULL AND p.source_material_id IS NULL
           AND p.source_file IS NULL AND p.exam_id IS NULL AND p.school IS NULL
           AND p.subject IS NULL AND p.score IS NULL
           AND p.question_number IS NULL AND p.question_group_key IS NULL
           AND p.problem_type = c."problemType" AND p.question_type = c."questionType"
           AND p.content = c.content AND p.answer = c.answer AND p.solution = c.solution
           AND p.figure_svg IS NOT DISTINCT FROM c."figureSvg"
           AND p.figure_source IS NOT DISTINCT FROM CASE WHEN c."figureSvg" IS NOT NULL OR c."figureUrls" IS NOT NULL THEN 'engine' END
           AND p.figure_urls = COALESCE(c."figureUrls", '{}'::text[]) AND cardinality(p.figure_dims) = 0
           AND cardinality(p.figure_source_mm) = 0
           AND p.choice_figure_index = COALESCE(c."choiceFigureIndex", '{}'::int[])
           AND (p.actual_format IS NULL OR (p.actual_format = c."actualFormat"
             AND p.actual_format_digest = c."actualFormatDigest"))) AS same
        FROM ${candidates} JOIN public.problem p ON ${collision}
        WHERE p.pool = ${APP_VISIBLE_PROBLEM_POOL}::problem_pool
        ORDER BY p.id FOR SHARE OF p`);

      const created = new Set(inserted.map((row) => row.externalId));
      const byId = new Map(matches.map((m) => [m.externalId, m]));
      if (
        inserted.length !== created.size ||
        inserted.some(({ externalId }) => !byId.has(externalId)) ||
        matches.length !== selected.length ||
        byId.size !== selected.length ||
        rows.some(({ externalId }) => {
          const row = byId.get(externalId);
          return (
            !row?.same ||
            (row.status !== "pending" &&
              (created.has(externalId) || row.status !== "approved"))
          );
        })
      )
        throw new PendingAdoptionConflict(
          "이미 보관한 문항의 내용이나 검수 상태가 달라졌습니다. 문제은행에서 확인해 주세요.",
        );
      await storeProblemMetadata(
        tx,
        rows.map(({ externalId, metadata }) => ({
          problemId: byId.get(externalId)!.id,
          metadata,
        })),
      );
      await afterStore?.(
        tx,
        rows.map(({ externalId }) => ({
          externalId,
          problemId: byId.get(externalId)!.id,
          created: created.has(externalId),
        })),
      );
      return {
        created: created.size,
        existing: rows.length - created.size,
        items: rows.map(({ externalId }) => {
          const match = byId.get(externalId)!;
          return {
            externalId,
            problemId: match.id,
            reviewStatus:
              match.status === "approved"
                ? ("approved" as const)
                : ("pending" as const),
          };
        }),
      };
    },
    { isolationLevel: "ReadCommitted", timeout: 15_000 },
  );
  // Raw SQL does not pass through the Prisma model extension.
  if (result.created) invalidateBankReadCache();
  return result;
}
