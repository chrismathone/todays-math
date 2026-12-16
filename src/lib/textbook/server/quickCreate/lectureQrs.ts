import "server-only";
import { parseYouTubeId } from "@/lib/concept/youtube";
import { isLectureUnitCode } from "@/lib/learn/lectureQrPaths";
import { uuidList, type TextbookSql } from "../sql";
import type { QuickCreateAssembly, QuickCreateLesson } from "./context";

export function quickCreateLectureQrSource(
  ctx: QuickCreateAssembly,
  lesson: QuickCreateLesson,
) {
  if (!ctx.input.insertLectureQr) return null;
  const block = lesson.section.blocks.find(
    (row) => row.semantic?.activity === "conceptBlankTest",
  );
  if (!block) return null;
  const concept = ctx.concepts.find(
    (row) => row.unitId === lesson.unit.id && row.unitKey === ctx.unitKey,
  );
  const refs = ctx.outline.at(-1)?.conceptLectureRefs ?? [];
  return {
    blockId: block.blockId,
    exactUnitId: lesson.unit.id,
    lectureIds: refs.flatMap((ref) =>
      ref.conceptKey === concept?.conceptKey ? [ref.lectureId] : [],
    ),
  };
}

export async function quickCreateLectureQrBlocks(
  sql: TextbookSql,
  sources: readonly NonNullable<
    ReturnType<typeof quickCreateLectureQrSource>
  >[],
): Promise<Record<string, string[]>> {
  if (!sources.length) return {};
  const ids = [...new Set(sources.flatMap((row) => row.lectureIds))];
  // A reference identifies a curriculum unit even if its original upload has since been archived.
  const referenced = ids.length
    ? await sql.query<{ id: string; unitId: string }>(
        `SELECT "id", "unit_id" AS "unitId" FROM "concept_lecture" WHERE "id" IN ${uuidList("$1")}`,
        [JSON.stringify(ids)],
      )
    : [];
  const unitByLecture = new Map(referenced.map((row) => [row.id, row.unitId]));
  const unitIds = [
    ...new Set([
      ...sources.map((row) => row.exactUnitId),
      ...unitByLecture.values(),
    ]),
  ];
  const published = await sql.query<{
    unitId: string;
    code: string;
    videoUrl: string;
  }>(
    `SELECT u."id" AS "unitId", u."problem_code_prefix" AS "code", l."video_url" AS "videoUrl"
       FROM "concept_lecture" l JOIN "unit" u ON u."id" = l."unit_id"
      WHERE u."id" IN ${uuidList("$1")} AND l."status" = 'published' AND l."video_url" IS NOT NULL`,
    [JSON.stringify(unitIds)],
  );
  const ready = new Map(
    published
      .filter(
        ({ code, videoUrl }) =>
          isLectureUnitCode(code) && parseYouTubeId(videoUrl),
      )
      .map(({ unitId, code }) => [unitId, code]),
  );
  return Object.fromEntries(
    sources.flatMap(({ blockId, exactUnitId, lectureIds }) => {
      const referenceCodes = lectureIds.flatMap((id) => {
        const unit = unitByLecture.get(id);
        const code = unit && ready.get(unit);
        return code ? [code] : [];
      });
      const exact = ready.get(exactUnitId);
      const codes = referenceCodes.length
        ? [...new Set(referenceCodes)]
        : exact
          ? [exact]
          : [];
      return codes.length ? [[blockId, codes]] : [];
    }),
  );
}
