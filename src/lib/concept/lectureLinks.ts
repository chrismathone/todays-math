import "server-only";
import { LECTURE_CHECK_PREFIX } from "@/lib/problem/lectureCheck";
import type { ConceptLectureAdmin } from "@/contracts/conceptAdmin.contract";
import { readableEditionSql, type TextbookActor } from "@/lib/textbook/access";
import { textbookDb } from "@/lib/textbook/server/prismaSql";
import { assertSafeSvg } from "@/lib/textbook/assets";
import { lectureCheckPresentation } from "@/lib/textbook/server/lectureChecks";
import {
  isoColumn,
  uuidList,
  type TextbookSql,
} from "@/lib/textbook/server/sql";
import { idFor } from "./productionPlan";

type Links = Pick<ConceptLectureAdmin, "checks" | "books">;
type Lecture = { id: string; unitId: string; sourceJobId: string | null };
type Check = {
  id: string;
  unitId: string;
  externalId: string;
  questionNumber: number | null;
  content: string;
  figureSvg: string | null;
};
type Book = NonNullable<Links["books"]>[number];
type Page = Omit<Book, "pages"> & { problemId: string; page: string | null };
type Read = Pick<TextbookSql, "query">;
export type GetBookActor = () => Promise<TextbookActor | null>;

// 일반 출제 후보를 여는 조회가 아니다. 승인된 강의 전용 자작 문항도 주어진 차시와
// 제작 작업의 정확한 접두사로만 읽는다. 문항 ID는 수록본 대조에서만 쓰고 반환하지 않는다.
const CHECKS = `SELECT p."id", p."unit_id" AS "unitId", p."external_id" AS "externalId",
  p."question_number" AS "questionNumber", p."content", p."figure_svg" AS "figureSvg"
 FROM jsonb_to_recordset($1::jsonb) AS target("unitId" uuid, "lectureId" text)
 JOIN "problem" p ON p."unit_id" = target."unitId"
  AND starts_with(p."external_id", '${LECTURE_CHECK_PREFIX}' || target."lectureId" || ':')
 WHERE p."review_status" = 'approved'
   AND (p."pool" = 'shared' OR (p."pool" = 'private' AND p."source" = 'manual' AND NOT p."direct_use_allowed"))`;

const PAGES = `SELECT s."problem_id" AS "problemId", e."id" AS "editionId", t."id" AS "bookId",
  t."title", e."label", ${isoColumn('e."published_at"')} AS "publishedAt", i."printed_page_label" AS "page"
 FROM "textbook_item" i JOIN "textbook_problem_snapshot" s ON s."id" = i."snapshot_id"
 JOIN "textbook_edition" e ON e."id" = i."edition_id"
 JOIN "textbook" t ON t."id" = e."textbook_id" JOIN "user" o ON o."id" = t."user_id"
 WHERE s."problem_id" IN ${uuidList("$3")} AND i."section_id" IS NOT NULL
   AND e."status" = 'published' AND e."published_at" IS NOT NULL AND t."archived_at" IS NULL
   AND ${readableEditionSql("$1", "$2")}`;

/** 교재와 동일한 인라인 SVG 검사. 거절된 그림 때문에 발문까지 숨기지 않는다. */
function inlineFigure(svg: string | null) {
  if (!svg) return {};
  try {
    assertSafeSvg(svg, { inlineFigure: true });
    return { figureSvg: svg };
  } catch {
    return {};
  }
}

function booksFor(pages: Page[], numbers: Map<string, number>) {
  const editions = new Map<string, Book>();
  for (const { bookId, editionId, title, label, publishedAt, page } of pages) {
    const book = editions.get(editionId) ?? {
      bookId,
      editionId,
      title,
      label,
      publishedAt,
      pages: [] as string[],
    };
    if (page && !book.pages.includes(page)) book.pages.push(page);
    editions.set(editionId, book);
  }
  const books = [...editions.values()];
  for (const book of books) {
    book.pages.sort((a, b) => a.localeCompare(b, "ko", { numeric: true }));
    book.placements = book.pages.map((page) => ({
      page,
      numbers: [
        ...new Set(
          pages
            .filter((p) => p.editionId === book.editionId && p.page === page)
            .map((p) => numbers.get(p.problemId)!),
        ),
      ].sort((a, b) => a - b),
    }));
  }
  return books.sort(
    (a, b) =>
      b.publishedAt.localeCompare(a.publishedAt) ||
      a.editionId.localeCompare(b.editionId),
  );
}

/** 반이 여럿이어도 문항·발행본 각각 한 번만 읽는다. 판이 섞이거나 번호가 겹치면 확정 전까지 비운다. */
export async function loadLectureLinks(
  lectures: readonly Lecture[],
  getActor?: GetBookActor,
  sql: Read = textbookDb,
) {
  const result = new Map<string, Links>();
  const targets = lectures.flatMap(({ id, unitId, sourceJobId }) => {
    const lectureId = idFor(sourceJobId);
    return lectureId && /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(lectureId)
      ? [{ id, unitId, lectureId }]
      : [];
  });
  if (!targets.length) return result;
  const problems = await sql.query<Check>(CHECKS, [
    JSON.stringify(
      targets.map(({ unitId, lectureId }) => ({ unitId, lectureId })),
    ),
  ]);
  const owners = new Map<string, string>();
  const ordinals = new Map<string, number>();
  const presentation = new Map(
    (
      await Promise.all(
        [...new Set(targets.map((target) => target.lectureId))].map(
          lectureCheckPresentation,
        ),
      )
    )
      .flat()
      .map((row) => [row.current.external_id, row]),
  );
  for (const { id, unitId, lectureId } of targets) {
    const prefix = LECTURE_CHECK_PREFIX + lectureId + ":";
    const rows = problems.filter(
      (p) => p.unitId === unitId && p.externalId.startsWith(prefix),
    );
    const numbers = new Set<number>(),
      versions = new Set<string>();
    const checks = rows.flatMap((p) => {
      const match = /^([0-9]+)(?::([0-9a-f]{24}))?$/.exec(
        p.externalId.slice(prefix.length),
      );
      const number = Number(match?.[1]);
      if (
        !match ||
        !Number.isSafeInteger(number) ||
        number < 1 ||
        (p.questionNumber !== null && p.questionNumber !== number) ||
        !p.content.trim()
      )
        return [];
      ordinals.set(p.id, number);
      numbers.add(number);
      versions.add(match[2] ?? "");
      const display = presentation.get(p.externalId);
      const current =
        display &&
        (p.content === display.legacy.content ||
          p.content === display.current.content)
          ? display.current
          : null;
      return [
        {
          number,
          content: current?.content ?? p.content,
          ...inlineFigure(p.figureSvg),
          ...(current?.figure_urls.length
            ? {
                figureUrls: current.figure_urls,
                figureSourceMm: current.figure_source_mm,
              }
            : {}),
        },
      ];
    });
    if (versions.size !== 1 || numbers.size !== rows.length) continue;
    result.set(id, { checks: checks.sort((a, b) => a.number - b.number) });
    for (const row of rows) owners.set(row.id, id);
  }
  if (!owners.size) return result;
  const actor = await getActor?.();
  if (!actor) return result;
  const pages = await sql.query<Page>(PAGES, [
    actor.id,
    actor.branchId,
    JSON.stringify([...owners.keys()]),
  ]);
  for (const [id, links] of result) {
    const books = booksFor(
      pages.filter((p) => owners.get(p.problemId) === id),
      ordinals,
    );
    if (books.length) links.books = books;
  }
  return result;
}
