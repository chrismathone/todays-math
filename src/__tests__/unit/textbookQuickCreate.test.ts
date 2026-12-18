// @vitest-environment node
import { randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import {
  quickCreateInputSchema,
  DEFAULT_QUICK_CREATE_COMPONENTS,
  quickCreateResultSchema,
  type QuickCreateComponents,
  type QuickCreateInput,
} from "@/contracts/textbookQuickCreate.contract";
import {
  createQuickTextbook,
  listQuickCreateUnits,
  quickCreateSemester,
  QUICK_CREATE_DIFFICULTIES,
  type QuickCreateDependencies,
} from "@/lib/textbook/server/quickCreate";
import type { TextbookActor } from "@/lib/textbook/access";
import type { TextbookDb, TextbookSql } from "@/lib/textbook/server/sql";
import { getEditionDetail } from "@/lib/textbook/server/editions";
import { listBooks } from "@/lib/textbook/server/books";
import { sectionTitleTex } from "@/lib/concept-blank/sections";
import { putAsset, linkEditionAssets } from "@/lib/textbook/server/blobs";
import { getSection } from "@/lib/textbook/server/sections";
import { getConceptIndex } from "@/lib/textbook/server/quickCreate/context";
import { QUESTION_REVISION } from "@/lib/concept-blank/questions";
import { validateTextbookReferences } from "@/lib/textbook/references";
import { assembleExchange } from "@/lib/textbook/server/exchange";
import { createTextbookRenderModel } from "@/lib/textbook/render/model";
import {
  A4,
  blockWidthMm,
  paginateTextbookSections,
} from "@/lib/textbook/layout/paginate";
import { canonicalHash, sha256 } from "@/lib/textbook/hash.server";
import { runOnce } from "@/lib/textbook/server/requests";
import { loadTextbookConceptFormat } from "@/lib/textbook/server/quickCreate/conceptFormatSource";
import { prepareQuickCreateVisuals } from "@/lib/textbook/server/quickCreate/visuals";
import { renderBlockHtml } from "@/lib/textbook/render/html";
import { conceptManuscriptWithFigure } from "../fixtures/textbookConceptFormats/2026-12/m1/withFigure";
import { sectionSha256 } from "../../../scripts/textbook-formats/schema";
import { MISSING_ANSWER } from "@/lib/missingAnswer";
import { openTextbookDb, sqlNow, type Db } from "../helpers/textbookPglite";
import {
  insertTeacher,
  insertBankProblem,
  pgliteTextbookDb,
  tinyPng,
  tinySvg,
} from "../helpers/textbookServerWorld";

let pg: Db, db: TextbookDb, actor: TextbookActor;
const ids = new Map<string, string>();
const supportedSeeds = CURRICULUM_UNITS.filter((u) =>
  /^(초[3-6]|중[1-3])$/.test(u.grade),
);
const seedKey = (u: { grade: string; chapter: string; section: string }) =>
  `${u.grade}::${u.chapter}::${u.section}`;
const e3 = supportedSeeds
  .filter((u) => u.grade === "초3" && quickCreateSemester(u) === 1)
  .slice(0, 3);
const m1 = supportedSeeds.filter((unit) => unit.grade === "중1").slice(0, 2);
const fixtureRoot = "src/__tests__/fixtures/textbookConceptFormats/";
const readFormatFixture = (file: string) =>
  readFile(
    file.replace(/^.*\/data\/textbook\/concept-formats\//, fixtureRoot),
    "utf8",
  );
const fixtureCast = {
  teacherId: "teacher-f1",
  student1Id: "student-f1",
  student2Id: "student-m1",
};
const glyphSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 166"><defs><path id="MJX-3" d="M0 0L5 5"/></defs><use href="#MJX-3"/></svg>`;
const readWithFigure = (changeSvg = (svg: string) => svg, stale = false) => {
  const draft = conceptManuscriptWithFigure();
  const sha = sectionSha256(draft);
  const { id, size, alt, spec } = draft.figures![0]!;
  const data = {
    "dialogue.json": { sectionSha256: sha, turns: draft.dialogue },
    "lecture.json": { sectionSha256: sha, blocks: draft.lecture },
    "book.json": { sectionSha256: sha, blocks: draft.book },
    "figures.json": {
      sectionSha256: stale ? "0".repeat(64) : sha,
      figures: [{ id, size, alt, spec, svg: changeSvg(glyphSvg) }],
    },
  };
  return (file: string) => {
    const entry = data[file.split("/").at(-1) as keyof typeof data];
    return entry
      ? Promise.resolve(JSON.stringify({ sections: { "01-01": entry } }))
      : readFormatFixture(file);
  };
};
const formatDeps: QuickCreateDependencies = {
  loadFigure: async () => null,
  prepareVisuals: prepareQuickCreateVisuals,
  loadConceptFormat: (grade, format, cast) =>
    loadTextbookConceptFormat(grade, format, cast, readFormatFixture),
};
const png = tinyPng(30, 40, "portrait");
// 문항 그림은 SVG — 스캔(래스터) 그림 문항은 출제에 열 수 없어(DB CHECK problem_raster_figure_locked) 열린 은행 문항에 PNG 를 달지 않는다
const proofFigure = tinySvg(30, 40, "proof");
const portraitId = sha256(png);
// 원고는 늘 시험 고정 자료(중1 01-01 승인 견본)에서 읽는다. 운영 data/ 에 중2 원고가
// 저장되자 «중2 일곱 소단원» 시험이 그 원고를 읽어 등장인물 그림을 요구하며 깨졌다.
const deps: QuickCreateDependencies = {
  loadConceptFormat: formatDeps.loadConceptFormat,
  loadFigure: async () => proofFigure,
  dialogueForSection: vi.fn<
    NonNullable<QuickCreateDependencies["dialogueForSection"]>
  >(async (_key, cast) => ({
    turns: [
      {
        speakerId: cast.teacherId,
        side: "left",
        expression: "neutral",
        portraitAssetId: portraitId,
        mirrorPortrait: false,
        markdown: "준비된 개념 대화입니다.",
      },
    ],
    assets: [
      {
        assetId: portraitId,
        mimeType: "image/png",
        name: "portrait.png",
        widthPx: 30,
        heightPx: 40,
        bytes: png,
      },
    ],
  })),
};
const visualDeps: QuickCreateDependencies = {
  ...deps,
  prepareVisuals: async (tx, scope) => {
    await putAsset(
      tx,
      scope.userId,
      {
        assetId: portraitId,
        mimeType: "image/png",
        name: "story-and-portrait.png",
        widthPx: 30,
        heightPx: 40,
        bytes: png,
      },
      "portrait",
    );
    await linkEditionAssets(tx, scope.editionId, scope.userId, [portraitId]);
    return {
      assetIds: [portraitId],
      dialogueForSection: () => [
        {
          speakerId: scope.cast.teacherId,
          side: "left",
          expression: "neutral",
          portraitAssetId: portraitId,
          mirrorPortrait: false,
          markdown: "준비된 대화",
        },
      ],
      restForUnit: () => ({
        title: "수학 이야기",
        markdown: "같은 크기의 사과 여섯 개를 세 사람이 똑같이 나눕니다.",
        reflectionQuestions: ["한 사람은 몇 개를 받을까요?"],
        imageAssetId: portraitId,
      }),
    };
  },
};
const allOff: QuickCreateComponents = Object.fromEntries(
  Object.keys(DEFAULT_QUICK_CREATE_COMPONENTS).map((key) => [key, false]),
) as QuickCreateComponents;
const components = (overrides: Partial<QuickCreateComponents>) => ({
  ...allOff,
  ...overrides,
});
function input(overrides: Partial<QuickCreateInput> = {}): QuickCreateInput {
  return {
    requestId: randomUUID(),
    schoolLevel: "elementary",
    grade: 3,
    semester: 1,
    startUnitId: ids.get(seedKey(e3[0]))!,
    endUnitId: ids.get(seedKey(e3[2]))!,
    difficulty: "standard",
    problemCountPerUnit: 2,
    includeConcepts: true,
    components: components({ practice: true }),
    ...overrides,
  };
}
interface SourcedProblem {
  content: string;
  answer: string;
  solution: string | null;
  difficulty?: string;
  /** 계산 · 개념 · 활용 · 서술형 — the recorded type axis, not the answer format. */
  problemType?: string;
  questionType?: string | null;
  /** Recorded engine provenance (`elem:` / `mid:`). Absent: a fresh `mid:fixture-…` key (its own engine family). */
  familyKey?: string | null;
  reviewStatus?: string;
}
/** A real, distinct question with its recorded family and type (the shared helper has neither).
 * The family key marks it as an engine problem — textbooks take only those (2026-12-17). */
async function insertSourced(unitId: string, row: SourcedProblem) {
  const id = randomUUID();
  await pg.query(
    `INSERT INTO "problem" ("id","unit_id","source","difficulty","problem_type","question_type","content","answer","solution",
       "family_key","review_status","direct_use_allowed","pool","updated_at")
     VALUES ($1,$2,'manual',$3::"difficulty",$4,$5,$6,$7,$8,COALESCE($9, 'mid:fixture-' || gen_random_uuid()::text),$10::"review_status",true,'shared',$11)`,
    [
      id,
      unitId,
      row.difficulty ?? "기본",
      row.problemType ?? "계산",
      row.questionType ?? null,
      row.content,
      row.answer,
      row.solution,
      row.familyKey ?? null,
      row.reviewStatus ?? "approved",
      sqlNow(),
    ],
  );
  return id;
}
const sum = (a: number, b: number) => ({
  content: `$${a} + ${b}$ 를 계산하시오.`,
  answer: String(a + b),
  solution: `일의 자리부터 차례로 더하면 $${a} + ${b} = ${a + b}$ 이다.`,
});
const difference = (a: number, b: number) => ({
  content: `$${a} - ${b}$ 를 계산하시오.`,
  answer: String(a - b),
  solution: `일의 자리부터 차례로 빼면 $${a} - ${b} = ${a - b}$ 이다.`,
});
const product = (a: number, b: number) => ({
  content: `$${a} \\times ${b}$ 를 계산하시오.`,
  answer: String(a * b),
  solution: `$${a}$ 를 $${b}$ 번 더한 값이므로 $${a} \\times ${b} = ${a * b}$ 이다.`,
});
/** x + a = b: one recorded family, solved by the same step. */
const equation = (a: number, b: number) => ({
  content: `$x + ${a} = ${b}$ 일 때, $x$ 의 값을 구하시오.`,
  answer: String(b - a),
  solution: `양변에서 $${a}$ 를 빼면 $x = ${b} - ${a} = ${b - a}$ 이다.`,
});

beforeAll(async () => {
  pg = await openTextbookDb();
  db = pgliteTextbookDb(pg);
  actor = await insertTeacher(pg);
  for (const [index, unit] of supportedSeeds.entries()) {
    const id = randomUUID();
    ids.set(seedKey(unit), id);
    await pg.query(
      `INSERT INTO "unit" ("id","grade","chapter","section","order_index","problem_code_prefix") VALUES ($1,$2,$3,$4,$5,$6)`,
      [
        id,
        unit.grade,
        unit.chapter,
        unit.section,
        unit.orderIndex,
        `J3${String(1000 + index)}`,
      ],
    );
  }
  for (const unit of e3) {
    const id = ids.get(seedKey(unit))!;
    for (const difficulty of [
      "연산",
      "기본",
      "응용",
      "심화하",
      "심화중",
      "심화상",
    ]) {
      await insertBankProblem(pg, id, {
        difficulty,
        content: `${difficulty} 문제`,
        figureUrls: ["/figures-svg/proof.svg"],
        figureDims: [30, 40],
        figureSourceMm: [35],
        choiceFigureIndex: [0],
      });
      await insertBankProblem(pg, id, {
        difficulty,
        content: `${difficulty} 서술형 문제`,
        questionType: "서술형",
      });
    }
    for (const overrides of [
      { reviewStatus: "pending" as const },
      { directUseAllowed: false },
      { pool: "private" as const },
      { answer: MISSING_ANSWER },
    ])
      await insertBankProblem(pg, id, overrides);
    // Standard tier, without figures: one recorded engine pair (same family, type, difficulty
    // and format; different questions, answers and solutions), a word problem and a difference.
    const shift = 10 * e3.indexOf(unit);
    await insertSourced(id, {
      ...sum(213 + shift, 325),
      familyKey: "elem:e3-add-three-digit",
    });
    await insertSourced(id, {
      ...sum(416 + shift, 372),
      familyKey: "elem:e3-add-three-digit",
    });
    await insertSourced(id, {
      content: `사과가 $${213 + shift}$개, 배가 $142$개 있습니다. 과일은 모두 몇 개입니까?`,
      answer: `${355 + shift}개`,
      solution: `$${213 + shift} + 142 = ${355 + shift}$ 이므로 모두 $${355 + shift}$개이다.`,
      problemType: "활용",
      difficulty: "응용",
    });
    await insertSourced(id, difference(324 + shift, 231));
  }
}, 120_000);
afterAll(async () => {
  await pg.close();
});

async function saved(result: Awaited<ReturnType<typeof createQuickTextbook>>) {
  const edition = await getEditionDetail(
    db,
    actor,
    result.book.draftEditionId!,
  );
  const sections = await Promise.all(
    edition.outline.flatMap((unit) =>
      unit.sections.map((s) =>
        getSection(db, actor, edition.edition.editionId, s.id),
      ),
    ),
  );
  return {
    edition,
    sections,
    blocks: sections.flatMap((s) => s.section.blocks),
  };
}
async function counts() {
  const [row] = await db.query<{
    books: number;
    editions: number;
    items: number;
    requests: number;
    snapshots: number;
    assets: number;
  }>(`SELECT
    (SELECT count(*)::int FROM "textbook") AS books, (SELECT count(*)::int FROM "textbook_edition") AS editions,
    (SELECT count(*)::int FROM "textbook_item") AS items, (SELECT count(*)::int FROM "textbook_request") AS requests,
    (SELECT count(*)::int FROM "textbook_problem_snapshot") AS snapshots, (SELECT count(*)::int FROM "textbook_asset") AS assets`);
  return row;
}
/** Every placed item with the source row it was captured from, in print order. */
async function placed(editionId: string) {
  return db.query<{
    itemId: string;
    unitId: string;
    stage: string;
    lines: number;
    content: string;
    answer: string;
    solution: string | null;
    familyKey: string | null;
    problemType: string;
    difficulty: string;
    questionType: string | null;
  }>(
    `SELECT i."id" AS "itemId", s."unit_id" AS "unitId", i."learning_stage" AS stage,
            (i."layout" ->> 'preferredWorkLines')::int AS lines, s."payload" ->> 'content' AS content,
            s."payload" ->> 'answer' AS answer, s."payload" ->> 'solution' AS solution, s."family_key" AS "familyKey",
            s."problem_type" AS "problemType", s."difficulty" AS difficulty, s."payload" ->> 'questionType' AS "questionType"
       FROM "textbook_item" i JOIN "textbook_problem_snapshot" s ON s."id" = i."snapshot_id"
      WHERE i."edition_id" = $1::uuid ORDER BY i."section_id", i."order_index"`,
    [editionId],
  );
}
/** Example/confirmation links exactly as the writer saved them in the manuscript. */
function exampleGroups(blocks: Awaited<ReturnType<typeof saved>>["blocks"]) {
  const groups = new Map<string, { example: string; confirms: string[] }>();
  for (const block of blocks) {
    const node = block.semantic?.node;
    if (block.kind === "problem" && node?.kind === "exampleGroup")
      groups.set(node.groupId, {
        example: node.exampleItemId,
        confirms: node.confirmItemIds,
      });
  }
  return [...groups.values()];
}
type QuickModel = ReturnType<typeof createTextbookRenderModel>;
type QuickLayout = ReturnType<typeof paginateTextbookSections>;
type Measurement = {
  blockId: string;
  widthMm: number;
  heightMm: number;
  introTextFits?: boolean;
};
/** One fixed height per block: this checks which blocks are placed, never page geometry. */
const mockMeasurements = (model: QuickModel): Measurement[] =>
  model.sections.flatMap((section) =>
    section.blocks.map((block) => ({
      blockId: block.id,
      widthMm: blockWidthMm(model.config, block),
      heightMm: block.kind === "heading" ? 16 : 75,
    })),
  );
/**
 * Everything a pagination got wrong; empty when it is sound.
 *
 * - Every block outside a unit introduction is placed exactly once. Only a section heading may
 *   be placed again, on the pages that continue it, and never twice on one page.
 * - A unit introduction has three alternatives of the same content. Exactly its spread (left on
 *   an even page, right on the next) or exactly its single page is placed.
 * - The single page carries one AUTO_INTRO_SINGLE_PAGE warning, and only for a real reason: an
 *   odd start page, or a spread the measurements do not fit. No other issue is accepted.
 */
function paginationFaults(
  model: QuickModel,
  layout: Pick<QuickLayout, "pages" | "issues">,
  measurements: readonly Measurement[],
): string[] {
  const faults: string[] = [];
  const blocks = model.sections.flatMap((section) => section.blocks);
  const known = new Set(blocks.map((block) => block.id));
  const pagesOf = new Map<string, number[]>();
  for (const page of layout.pages) {
    const onPage = new Set<string>();
    for (const { blockId } of page.blocks) {
      if (!known.has(blockId))
        faults.push(
          `unknown block ${blockId} on page ${page.physicalPageIndex}`,
        );
      if (onPage.has(blockId))
        faults.push(`${blockId} is twice on page ${page.physicalPageIndex}`);
      onPage.add(blockId);
      pagesOf.set(blockId, [
        ...(pagesOf.get(blockId) ?? []),
        page.physicalPageIndex,
      ]);
    }
  }
  for (const block of blocks) {
    if (block.unitIntroPart) continue;
    const count = pagesOf.get(block.id)?.length ?? 0;
    if (count === 0) faults.push(`${block.id} is not placed`);
    else if (count > 1 && block.kind !== "heading")
      faults.push(`${block.id} is placed ${count} times`);
  }
  const size = new Map(measurements.map((m) => [m.blockId, m]));
  const accounted = new Set<QuickLayout["issues"][number]>();
  for (const section of model.sections) {
    const parts = section.blocks.filter((block) => block.unitIntroPart);
    if (!parts.length) continue;
    const where = `${section.unitKey}/${section.sectionKey}`;
    const part = (name: "left" | "right" | "single") =>
      parts.find((block) => block.unitIntroPart === name);
    const pages = (name: "left" | "right" | "single") =>
      pagesOf.get(part(name)?.id ?? "") ?? [];
    const [left, right, single] = [
      pages("left"),
      pages("right"),
      pages("single"),
    ];
    const spread =
      left.length === 1 && right.length === 1 && single.length === 0;
    const alone =
      left.length === 0 && right.length === 0 && single.length === 1;
    if (!spread && !alone)
      faults.push(
        `introduction ${where} is placed as left×${left.length} right×${right.length} single×${single.length}`,
      );
    if (spread && !(left[0] % 2 === 0 && right[0] === left[0] + 1))
      faults.push(
        `introduction ${where} spread is on pages ${left[0]} and ${right[0]}`,
      );
    const warnings = layout.issues.filter(
      (issue) =>
        issue.code === "AUTO_INTRO_SINGLE_PAGE" &&
        issue.path.join("/") ===
          `units/${section.unitKey}/sections/${section.sectionKey}`,
    );
    for (const warning of warnings) accounted.add(warning);
    if (!alone) {
      if (warnings.length)
        faults.push(
          `introduction ${where} has a single-page warning without a single page`,
        );
      continue;
    }
    if (warnings.length !== 1) {
      faults.push(
        `introduction ${where} on one page has ${warnings.length} warnings`,
      );
      continue;
    }
    const [warning] = warnings;
    if (
      warning.severity !== "warning" ||
      warning.physicalPageIndex !== single[0]
    )
      faults.push(
        `introduction ${where} warning is ${warning.severity} for page ${warning.physicalPageIndex}`,
      );
    // The two real reasons, judged from the page number and the measurements given.
    const fits = (name: "left" | "right") => {
      const block = part(name);
      const measured = block && size.get(block.id);
      return (
        !!block &&
        !!measured &&
        Number.isFinite(measured.heightMm) &&
        measured.heightMm > 0 &&
        measured.heightMm <= 254 &&
        measured.introTextFits !== false &&
        Math.abs(measured.widthMm - blockWidthMm(model.config, block)) <=
          A4.toleranceMm
      );
    };
    const oddStart = single[0] % 2 !== 0;
    if (!oddStart && fits("left") && fits("right"))
      faults.push(
        `introduction ${where} is on one page although its spread fits the even page ${single[0]}`,
      );
    if (oddStart !== warning.message.includes("홀수 시작 쪽"))
      faults.push(`introduction ${where} warning states the wrong reason`);
  }
  for (const issue of layout.issues)
    if (!accounted.has(issue))
      faults.push(`unexpected issue ${issue.code}: ${issue.message}`);
  return faults;
}
async function assertPaginates(
  result: Awaited<ReturnType<typeof createQuickTextbook>>,
) {
  const exchange = await assembleExchange(db, result.book.draftEditionId!, {
    exportedAt: new Date().toISOString(),
  });
  for (const variant of ["student", "answers"] as const) {
    const model = createTextbookRenderModel(exchange, variant);
    const measurements = mockMeasurements(model);
    const layout = paginateTextbookSections(
      model.sections,
      measurements,
      model.config,
      { includeCover: model.config.print.coverMode === "included" },
    );
    expect(layout.pages.length).toBeGreaterThan(0);
    expect(paginationFaults(model, layout, measurements), variant).toEqual([]);
  }
}
describe("quick create curriculum and validation", () => {
  it("defaults legacy requests to dialogue and discards book casts before validation", () => {
    expect(quickCreateInputSchema.parse(input()).conceptFormat).toBe(
      "dialogue",
    );
    expect(
      quickCreateInputSchema.parse({
        ...input(),
        conceptFormat: "book",
        cast: "ignored",
      }),
    ).not.toHaveProperty("cast");
    expect(
      quickCreateInputSchema.safeParse({ ...input(), conceptFormat: "lecture" })
        .success,
    ).toBe(false);
  });

  it.each(["dialogue", "lecture"] as const)(
    "rejects duplicate student roles for %s",
    (conceptFormat) => {
      expect(
        quickCreateInputSchema.safeParse({
          ...input(),
          conceptFormat,
          cast: {
            teacherId: "teacher-f1",
            student1Id: "student-f1",
            student2Id: "student-f1",
          },
        }).success,
      ).toBe(false);
    },
  );

  it("scopes every supported seed to exactly one semester", async () => {
    for (const schoolLevel of ["elementary", "middle"] as const)
      for (const grade of schoolLevel === "elementary"
        ? [3, 4, 5, 6]
        : [1, 2, 3]) {
        const expected = supportedSeeds.filter(
          (u) =>
            u.grade === `${schoolLevel === "elementary" ? "초" : "중"}${grade}`,
        );
        const terms = await Promise.all(
          ([1, 2] as const).map((semester) =>
            listQuickCreateUnits(db, { schoolLevel, grade, semester }),
          ),
        );
        expect(terms[0].units.length + terms[1].units.length).toBe(
          expected.length,
        );
        for (const [index, term] of terms.entries())
          expect(term.units.map((u) => u.id)).toEqual(
            expected
              .filter((u) => quickCreateSemester(u) === index + 1)
              .map((u) => ids.get(seedKey(u))),
          );
      }
    expect(
      quickCreateSemester({
        grade: "중1",
        chapter: "5. 기본 도형",
        section: "평행선",
      }),
    ).toBe(2);
    expect(
      quickCreateSemester({
        grade: "중2",
        chapter: "4. 함수",
        section: "함수와 함숫값",
      }),
    ).toBe(1);
    expect(
      quickCreateSemester({
        grade: "중3",
        chapter: "5. 삼각비",
        section: "삼각비의 뜻",
      }),
    ).toBe(2);
    expect(
      quickCreateSemester({
        grade: "초3",
        chapter: "새 단원",
        section: "알 수 없음",
      }),
    ).toBeNull();
  });
  it("rejects unsupported grades, all-off after includeConcepts, bad cast and missing stage quota", () => {
    expect(quickCreateInputSchema.safeParse(input({ grade: 2 })).success).toBe(
      false,
    );
    expect(
      quickCreateInputSchema.safeParse(
        input({ schoolLevel: "middle", grade: 4 }),
      ).success,
    ).toBe(false);
    expect(
      quickCreateInputSchema.safeParse(input({ components: allOff })).success,
    ).toBe(false);
    expect(
      quickCreateInputSchema.safeParse(
        input({
          includeConcepts: false,
          components: components({
            concepts: true,
            termRecall: true,
            clozeRecall: true,
            sentenceRecall: true,
          }),
        }),
      ).success,
    ).toBe(false);
    expect(
      quickCreateInputSchema.safeParse(
        input({
          cast: {
            teacherId: "teacher-f9",
            student1Id: "student-f1",
            student2Id: "student-m1",
          },
        }),
      ).success,
    ).toBe(false);
    expect(
      quickCreateInputSchema.safeParse(
        input({
          problemCountPerUnit: 1,
          components: components({ practice: true, review: true }),
        }),
      ).success,
    ).toBe(false);
  });
  it("includes both endpoints and preserves original figures without changing banks", async () => {
    const beforeBank = await pg.query(
      `SELECT "id","updated_at","content" FROM "problem" ORDER BY "id"`,
    );
    const result = await createQuickTextbook(db, actor, input(), deps);
    expect(result.problemCount).toBe(6);
    expect(result.conceptCount).toBe(0);
    const { edition, sections } = await saved(result);
    expect(edition.outline.flatMap((u) => u.sourceUnitIds)).toEqual(
      e3.map((u) => ids.get(seedKey(u))),
    );
    expect(sections.map((s) => s.section.title)).toEqual(
      e3.map((u) => u.section),
    );
    const exchange = await assembleExchange(db, edition.edition.editionId, {
      exportedAt: new Date().toISOString(),
    });
    expect(exchange.items).toHaveLength(6);
    expect(exchange.snapshots.some((s) => s.payload.figures.length > 0)).toBe(
      true,
    );
    expect(
      exchange.snapshots
        .filter((s) => s.payload.figures.length)
        .every((s) => s.rawSource?.figureSourceMm[0] === 35),
    ).toBe(true);
    expect(
      await pg.query(
        `SELECT "id","updated_at","content" FROM "problem" ORDER BY "id"`,
      ),
    ).toMatchObject({ rows: beforeBank.rows });
  });
  it("the book list shows each book's range and size, so same-titled books can be told apart (2026-12-04)", async () => {
    const result = await createQuickTextbook(db, actor, input(), deps);
    const listed = (await listBooks(db, actor)).find(
      (book) => book.id === result.book.id,
    )!;
    const sectionCount = (
      await db.query<{ n: number }>(
        `SELECT count(*)::int AS n FROM "textbook_section" WHERE "edition_id"=$1::uuid`,
        [result.book.draftEditionId],
      )
    )[0].n;
    expect(listed.overview).toEqual({
      schoolLevel: "elementary",
      grade: 3,
      semester: input().semester,
      firstSection: sectionTitleTex(e3[0].section),
      lastSection: sectionTitleTex(e3.at(-1)!.section),
      sectionUnitCount: e3.length,
      problemCount: result.problemCount,
      sectionCount,
      mode: expect.stringMatching(/^(integrated|concept|practice)$/),
      pageTarget: expect.any(Number),
    });
  });
  it.each(["basic", "standard", "challenge"] as const)(
    "selects only exact eligible %s tiers",
    async (difficulty) => {
      const result = await createQuickTextbook(
        db,
        actor,
        input({ difficulty }),
        deps,
      );
      const rows = await db.query<{
        difficulty: string;
        reviewStatus: string;
        direct: boolean;
        pool: string;
      }>(
        `SELECT p."difficulty"::text AS difficulty,p."review_status"::text AS "reviewStatus",p."direct_use_allowed" AS direct,p."pool"::text AS pool
      FROM "textbook_item" i JOIN "textbook_problem_snapshot" s ON s."id"=i."snapshot_id" JOIN "problem" p ON p."id"=s."problem_id" WHERE i."edition_id"=$1::uuid`,
        [result.book.draftEditionId],
      );
      expect(rows).toHaveLength(6);
      expect(
        rows.every(
          (row) =>
            (
              QUICK_CREATE_DIFFICULTIES[difficulty] as readonly string[]
            ).includes(row.difficulty) &&
            row.reviewStatus === "approved" &&
            row.direct &&
            row.pool === "shared",
        ),
      ).toBe(true);
    },
  );
  it("single-unit range works and wrong/reversed endpoints leave no book", async () => {
    expect(
      (
        await createQuickTextbook(
          db,
          actor,
          input({ endUnitId: input().startUnitId }),
          deps,
        )
      ).problemCount,
    ).toBe(2);
    const before = await counts();
    const otherTerm = supportedSeeds.find(
      (u) => u.grade === "초3" && quickCreateSemester(u) === 2,
    )!;
    for (const overrides of [
      { startUnitId: input().endUnitId, endUnitId: input().startUnitId },
      { endUnitId: ids.get(seedKey(otherTerm))! },
      { endUnitId: randomUUID() },
    ])
      await expect(
        createQuickTextbook(db, actor, input(overrides), deps),
      ).rejects.toThrow();
    expect(await counts()).toEqual(before);
  });
});

describe("released concept formats", () => {
  it("keeps all 36 dialogue turns and 340 commissioned lines in the fixture", async () => {
    const voices = `${fixtureRoot}2026-12/m1/voices`;
    const stamps = await Promise.all(
      (await readdir(voices)).map(async (file) => {
        const raw = JSON.parse(await readFile(`${voices}/${file}`, "utf8"));
        return Object.keys(raw.sections["01-01"].dialogue).length;
      }),
    );
    const read = vi.fn(readFormatFixture);
    const section = (
      await loadTextbookConceptFormat("m1", "dialogue", fixtureCast, read)
    )("01-01");
    expect(stamps).toHaveLength(20);
    expect(stamps.reduce((total, lines) => total + lines, 0)).toBe(340);
    expect(section?.format === "dialogue" && section.turns).toHaveLength(36);
    expect(read.mock.calls.map(([file]) => file.split("/").at(-1))).toEqual([
      "dialogue.json",
      "figures.json",
      "teacher-f1.json",
      "student-f1.json",
      "student-m1.json",
    ]);
    expect(section?.voiceFallbacks).toEqual([]);
  });

  it("checks voice digests and roles before inserting cast names, and takes neutral questions from the skeleton", async () => {
    const read = async (file: string) => {
      if (file.endsWith("/figures.json")) return readFormatFixture(file);
      const raw = JSON.parse(await readFormatFixture(file));
      if (file.endsWith("teacher-f1.json")) {
        raw.sections["01-01"].dialogue[3] = "{s1|이/가} 고른 예를 살펴보자.";
        raw.sections["01-01"].dialogue[2] = "다른 자리 말씨";
        raw.sections["01-01"].dialogue[25] = "{s2|이/가} 답해 볼까?";
      }
      if (file.endsWith("student-f5.json"))
        raw.sections["01-01"].sectionSha256 = "0".repeat(64);
      return JSON.stringify(raw);
    };
    const source = await loadTextbookConceptFormat(
      "m1",
      "dialogue",
      { ...fixtureCast, student1Id: "student-f5" },
      read,
    );
    const section = source("01-01");
    if (section?.format !== "dialogue")
      throw new Error("dialogue fixture missing");
    expect(section.turns.find(({ turnId }) => turnId === 3)?.markdown).toBe(
      "다은이 고른 예를 살펴보자.",
    );
    expect(
      section.turns.find(({ turnId }) => turnId === 2)?.markdown,
    ).toContain("$2$, $3$, $5$, $7$은");
    expect(section.turns.find(({ turnId }) => turnId === 25)?.markdown).toBe(
      "지호가 답해 볼까?",
    );
    expect(section.checkQuestions?.[0]).toContain("각각 소수인지 합성수인지");
    expect(section.voiceFallbacks).toEqual([
      { characterId: "student-f5", role: "student1", reason: "stale" },
    ]);
    expect(source("01-02")).toBeUndefined();
  });

  it("reads the book and the grade figures once even when a caller supplies a cast", async () => {
    const read = vi.fn(readFormatFixture);
    const book = (
      await loadTextbookConceptFormat("m1", "book", fixtureCast, read)
    )("01-01");
    expect(book).toMatchObject({ format: "book", voiceFallbacks: [] });
    expect(read).toHaveBeenCalledTimes(2);
    expect(read).toHaveBeenCalledWith(expect.stringMatching(/m1\/book\.json$/));
    expect(read).toHaveBeenCalledWith(
      expect.stringMatching(/m1\/figures\.json$/),
    );
  });

  it("overlays lecture speech selectively and falls back if a selected voice file is unavailable", async () => {
    const read = async (file: string) => {
      if (file.endsWith("student-m1.json"))
        throw Object.assign(new Error("missing"), { code: "ENOENT" });
      const raw = JSON.parse(await readFormatFixture(file));
      if (file.endsWith("teacher-f1.json"))
        raw.sections["01-01"].lecture.l1 = "{s1|이/가} 약수를 떠올려 볼까?";
      return JSON.stringify(raw);
    };
    const section = (
      await loadTextbookConceptFormat("m1", "lecture", fixtureCast, read)
    )("01-01");
    if (section?.format !== "lecture")
      throw new Error("lecture fixture missing");
    expect(section.blocks[0]).toMatchObject({
      markdown: "민서가 약수를 떠올려 볼까?",
    });
    expect(section.blocks[3]).toMatchObject({
      markdown: expect.stringContaining("약수가 자기 자신뿐이니까"),
    });
    expect(section.voiceFallbacks).toContainEqual({
      characterId: "student-m1",
      role: "student2",
      reason: "missing",
    });
  });

  it("ignores stale and unsafe SVG without dropping the lesson", async () => {
    for (const read of [
      readWithFigure(undefined, true),
      readWithFigure((svg) => svg.replace("</svg>", "<script/></svg>")),
      readWithFigure((svg) => svg.replace("</svg>", "<foreignObject/></svg>")),
      readWithFigure((svg) => svg.replace("<use ", '<use onload="bad" ')),
      readWithFigure((svg) =>
        svg.replace("#MJX-3", "https://example.test/glyph.svg#MJX-3"),
      ),
      readWithFigure((svg) => svg.replace("<use ", '<use fill="url(#MJX-3)" ')),
      readWithFigure((svg) =>
        svg.replace("<use ", String.raw`<use fill="u\72l(#MJX-3)" `),
      ),
    ]) {
      const section = (
        await loadTextbookConceptFormat("m1", "book", undefined, read)
      )("01-01");
      expect(section).toMatchObject({
        format: "book",
        figures: {},
        missingFigureIds: ["f1"],
      });
    }
  });

  it.each(["book", "lecture", "dialogue"] as const)(
    "freezes and renders the matching figure in %s",
    async (conceptFormat) => {
      const unit = ids.get(seedKey(m1[0]))!;
      const result = await createQuickTextbook(
        db,
        actor,
        input({
          schoolLevel: "middle",
          grade: 1,
          startUnitId: unit,
          endUnitId: unit,
          components: components({ dialogue: true }),
          conceptFormat,
          cast: fixtureCast,
        }),
        {
          ...formatDeps,
          loadConceptFormat: (grade, format, cast) =>
            loadTextbookConceptFormat(grade, format, cast, readWithFigure()),
        },
      );
      const exchange = await assembleExchange(db, result.book.draftEditionId!, {
        exportedAt: new Date().toISOString(),
      });
      const resources = {
        assetUrl: (id: string) => `/example/${id}.png`,
        qrDataUrl: () => "",
      };
      const model = createTextbookRenderModel(exchange, "student");
      const figures = model.sections
        .flatMap(({ blocks }) => blocks)
        .filter((block) =>
          renderBlockHtml(block, resources).includes(
            'aria-label="한 줄에 세 칸씩 세 줄로 놓인 아홉 칸"',
          ),
        );
      expect(figures).toHaveLength(1);
      const html = renderBlockHtml(figures[0]!, resources);
      expect(html).toContain('role="img"');
      expect(html).toMatch(/id="([^"]+-MJX-3)"[\s\S]*href="#\1"/);
      const second = renderBlockHtml(
        { ...figures[0]!, id: "different-placement" },
        resources,
      );
      expect(second.match(/href="([^"]+)"/)?.[1]).not.toBe(
        html.match(/href="([^"]+)"/)?.[1],
      );
      if (conceptFormat === "book") {
        expect(html).toContain("<figcaption>");
      } else {
        expect(html).toContain(`tb-${conceptFormat}-board`);
        expect(html).not.toContain("<figcaption>");
      }
    },
  );

  it.each(["dialogue", "lecture", "book"] as const)(
    "freezes %s and its check in the generated exchange and replays the receipt",
    async (conceptFormat) => {
      const unit = ids.get(seedKey(m1[0]))!;
      const request = input({
        schoolLevel: "middle",
        grade: 1,
        startUnitId: unit,
        endUnitId: unit,
        components: components({ dialogue: true, dialogueCheck: true }),
        conceptFormat,
        cast: fixtureCast,
      });
      const result = await createQuickTextbook(db, actor, request, formatDeps);
      expect(result.conceptFormat).toBe(conceptFormat);
      const exchange = await assembleExchange(db, result.book.draftEditionId!, {
        exportedAt: new Date().toISOString(),
      });
      expect(
        validateTextbookReferences(exchange, { mode: "draft" }).filter(
          (issue) => issue.severity === "error",
        ),
      ).toEqual([]);
      const blocks = exchange.units.flatMap(({ sections }) =>
        sections.flatMap((section) => section.blocks),
      );
      const model = createTextbookRenderModel(exchange, "student");
      const html = model.sections
        .flatMap((section) => section.blocks)
        .map((block) =>
          renderBlockHtml(block, {
            assetUrl: (id) => `/example/${id}.png`,
            qrDataUrl: () => "",
          }),
        )
        .join("");
      expect(html).not.toContain("katex-error");
      const check = blocks.find(
        (block) => block.semantic?.activity === "dialogueCheck",
      )?.semantic?.node;
      expect(check?.kind === "writing" && check.prompts[1]).toContain(
        conceptFormat === "book" ? "소수**의 조건" : "각각 소수인지 합성수인지",
      );
      if (conceptFormat === "dialogue") {
        expect(blocks[0].kind === "dialogue" && blocks[0].turns).toHaveLength(
          36,
        );
        expect(result.warnings).toEqual([]);
        expect(html).toContain("tb-dialogue-atlas");
      } else if (conceptFormat === "lecture") {
        expect(exchange.assets).toHaveLength(3);
        expect(
          blocks.filter((block) => block.semantic?.node?.kind === "lecture"),
        ).toHaveLength(24);
        expect(result.warnings).toEqual([
          expect.stringContaining("일부 대사 없음"),
        ]);
        expect(html).toContain("tb-lecture-math");
        expect(html).toContain("tb-lecture-board");
        expect(html).not.toContain("tb-bubble");
      } else {
        expect(exchange.assets).toEqual([]);
        expect(
          blocks.filter(
            (block) => block.semantic?.node?.kind === "conceptBook",
          ),
        ).toHaveLength(24);
        expect(html).toContain("tb-book-solution");
        expect(html.match(/class="tb-sieve-prime"/g)).toHaveLength(10);
      }
      const loadConceptFormat = vi.fn(formatDeps.loadConceptFormat);
      expect(
        await createQuickTextbook(db, actor, request, {
          ...formatDeps,
          loadConceptFormat,
        }),
      ).toEqual(result);
      expect(loadConceptFormat).not.toHaveBeenCalled();
    },
  );

  it("uses the legacy request hash and falls back to a prepared dialogue for an unpublished section", async () => {
    const unit = ids.get(seedKey(m1[1]))!;
    const request = input({
      schoolLevel: "middle",
      grade: 1,
      startUnitId: unit,
      endUnitId: unit,
      components: components({ dialogue: true }),
    });
    const legacy = await createQuickTextbook(
      db,
      actor,
      { ...request, requestId: randomUUID() },
      formatDeps,
    );
    const oldReceipt = { ...legacy, conceptFormat: undefined };
    await db.transaction((tx) =>
      runOnce(
        tx,
        {
          userId: actor.id,
          requestId: request.requestId,
          operation: "textbook-quick-create",
          bodyHash: canonicalHash(JSON.parse(JSON.stringify(request))),
        },
        async () => oldReceipt,
      ),
    );
    expect(
      await createQuickTextbook(
        db,
        actor,
        { ...request, conceptFormat: "dialogue" },
        formatDeps,
      ),
    ).toEqual(legacy);
    const book = await createQuickTextbook(
      db,
      actor,
      { ...request, requestId: randomUUID(), conceptFormat: "book" },
      formatDeps,
    );
    expect(book.conceptFormat).toBe("book");
    expect(book.warnings).toEqual([
      expect.stringContaining("기존 개념 대화를 사용했습니다"),
    ]);
    const exchange = await assembleExchange(db, book.book.draftEditionId!, {
      exportedAt: new Date().toISOString(),
    });
    expect(exchange.units[0].sections[0].blocks[0].kind).toBe("dialogue");
    expect(
      quickCreateResultSchema.parse({ ...legacy, conceptFormat: undefined })
        .conceptFormat,
    ).toBe("dialogue");
  });
});
describe("quick create component composition", () => {
  it.each(
    Object.keys(DEFAULT_QUICK_CREATE_COMPONENTS).filter(
      (key) => key !== "cover",
    ) as Exclude<keyof QuickCreateComponents, "cover">[],
  )("%s alone paginates with either cover choice", async (toggle) => {
    for (const cover of [false, true]) {
      const result = await createQuickTextbook(
        db,
        actor,
        input({ components: components({ [toggle]: true, cover }) }),
        visualDeps,
      );
      await assertPaginates(result);
    }
  });
  it("all components together cover every selected problem group within the shared maximum", async () => {
    const all = Object.fromEntries(
      Object.keys(DEFAULT_QUICK_CREATE_COMPONENTS).map((key) => [key, true]),
    ) as QuickCreateComponents;
    // Seven problem groups share one maximum: a smaller budget is refused, never trimmed silently.
    expect(
      quickCreateInputSchema.safeParse(
        input({ components: all, problemCountPerUnit: 6 }),
      ).success,
    ).toBe(false);
    for (const cover of [false, true]) {
      const result = await createQuickTextbook(
        db,
        actor,
        input({ components: { ...all, cover }, problemCountPerUnit: 8 }),
        visualDeps,
      );
      await assertPaginates(result);
      const exchange = await assembleExchange(db, result.book.draftEditionId!, {
        exportedAt: new Date().toISOString(),
      });
      const indexEntries = exchange.units
        .flatMap((unit) => unit.sections)
        .flatMap((section) => section.blocks)
        .filter((block) => block.semantic?.activity === "conceptIndex")
        .flatMap((block) =>
          block.semantic?.node?.kind === "references"
            ? block.semantic.node.entries
            : [],
        );
      expect(indexEntries.length).toBeGreaterThan(0);
      for (const entry of indexEntries) {
        expect(entry.targetConceptId).toBe(entry.key);
        const owner = exchange.units
          .find((unit) => unit.unitKey === entry.targetUnitKey)
          ?.sections.find(
            (section) => section.sectionKey === entry.targetSectionKey,
          );
        expect(owner?.blocks.some((block) => block.kind === "concept")).toBe(
          true,
        );
      }
      expect(result.problemCount).toBe(24);
      expect(
        result.warnings.filter((warning) => warning.includes("요청한 최대")),
      ).toEqual([]);
      const rows = await placed(result.book.draftEditionId!);
      for (const unit of e3)
        expect(
          rows
            .filter((row) => row.unitId === ids.get(seedKey(unit)))
            .map((row) => row.stage)
            .sort(),
        ).toEqual([
          "application",
          "concept-check",
          "concept-check",
          "cumulative-review",
          "type-practice",
          "unit-assessment",
          "worked-example",
          "written",
        ]);
      // One recorded pair per section: the solved example and a different unsolved question.
      const groups = exampleGroups((await saved(result)).blocks);
      expect(groups).toHaveLength(3);
      for (const group of groups) {
        const example = rows.find((row) => row.itemId === group.example)!;
        expect(group.confirms).toHaveLength(1);
        const confirm = rows.find((row) => row.itemId === group.confirms[0])!;
        expect(example.stage).toBe("worked-example");
        expect(confirm.stage).toBe("concept-check");
        expect(example.familyKey).toBe("elem:e3-add-three-digit");
        expect([
          confirm.familyKey,
          confirm.problemType,
          confirm.difficulty,
          confirm.questionType,
          confirm.unitId,
        ]).toEqual([
          example.familyKey,
          example.problemType,
          example.difficulty,
          example.questionType,
          example.unitId,
        ]);
        expect(confirm.content).not.toBe(example.content);
        expect(confirm.answer).not.toBe(example.answer);
        expect(example.solution?.trim()).toBeTruthy();
        expect(confirm.solution?.trim()).toBeTruthy();
      }
    }
    const seeds = supportedSeeds.filter(
      (unit) => unit.grade === "초3" && quickCreateSemester(unit) === 1,
    );
    const boundary = seeds.findIndex(
      (unit) => unit.chapter !== seeds[0].chapter,
    );
    for (const cover of [false, true])
      await assertPaginates(
        await createQuickTextbook(
          db,
          actor,
          input({
            startUnitId: ids.get(seedKey(seeds[boundary - 1]))!,
            endUnitId: ids.get(seedKey(seeds[boundary]))!,
            components: components({
              unitIntro: true,
              concepts: true,
              termRecall: true,
              clozeRecall: true,
              sentenceRecall: true,
              rest: true,
              cover,
            }),
          }),
          visualDeps,
        ),
      );
  });
  it("composes actual concept bank content for every section of 초3–중3", async () => {
    let total = 0;
    for (const schoolLevel of ["elementary", "middle"] as const)
      for (const grade of schoolLevel === "elementary"
        ? [3, 4, 5, 6]
        : [1, 2, 3])
        for (const semester of [1, 2] as const) {
          const catalog = await listQuickCreateUnits(db, {
            schoolLevel,
            grade,
            semester,
          });
          const result = await createQuickTextbook(
            db,
            actor,
            input({
              schoolLevel,
              grade,
              semester,
              startUnitId: catalog.units[0].id,
              endUnitId: catalog.units.at(-1)!.id,
              components: components({ concepts: true }),
            }),
            deps,
          );
          expect(result.conceptCount).toBe(catalog.units.length);
          total += result.conceptCount;
          await assertPaginates(result);
        }
    expect(total).toBe(supportedSeeds.length);
  }, 120_000);
  it("default components build bank explanations, three independent recall kinds and prepared dialogue", async () => {
    const result = await createQuickTextbook(
      db,
      actor,
      input({ components: undefined }),
      deps,
    );
    const { blocks, sections } = await saved(result);
    expect(result.conceptCount).toBe(3);
    expect(blocks.filter((b) => b.kind === "dialogue")).toHaveLength(3);
    expect(blocks.filter((b) => b.kind === "concept")).toHaveLength(3);
    // The bank carries reviewed questions for every 초3 entry (c53681418): per section, three
    // questions two to a block for 개념 질문 and 책 없이 답 쓰기, and one 빈칸 문항 rows block.
    expect(blocks.filter((b) => b.kind === "concept-recall")).toHaveLength(15);
    expect(
      sections.some((s) => s.section.templateKey === "auto-unit-intro"),
    ).toBe(true);
    const exchange = await assembleExchange(db, result.book.draftEditionId!, {
      exportedAt: new Date().toISOString(),
    });
    expect(
      exchange.conceptIntegration?.concepts.every(
        (c) =>
          c.body.definition.length > 0 &&
          c.blankItems.length > 0 &&
          c.frozen?.entries.length,
      ),
    ).toBe(true);
    expect(exchange.assets.some((a) => a.assetId === portraitId)).toBe(true);
  });
  it.each([
    ["termRecall", 6],
    ["clozeRecall", 3],
    ["sentenceRecall", 6],
  ] as const)(
    "honors independent %s without concept explanation or practice",
    async (toggle, recallBlocks) => {
      const result = await createQuickTextbook(
        db,
        actor,
        input({ components: components({ [toggle]: true }) }),
        deps,
      );
      const { blocks, sections } = await saved(result);
      expect(result.problemCount).toBe(0);
      expect(result.conceptCount).toBe(3);
      expect(sections).toHaveLength(3);
      // Reviewed questions go two to a block; the cloze rows fit one block per section.
      expect(blocks.filter((b) => b.kind === "concept-recall")).toHaveLength(
        recallBlocks,
      );
      expect(
        blocks.some((b) => ["concept", "problem", "dialogue"].includes(b.kind)),
      ).toBe(false);
    },
  );
  it("includeConcepts disables the concept family and selected cast reaches prepared dialogue", async () => {
    const result = await createQuickTextbook(
      db,
      actor,
      input({ includeConcepts: false, components: undefined }),
      deps,
    );
    const { blocks } = await saved(result);
    expect(result.conceptCount).toBe(0);
    expect(blocks.every((b) => b.kind === "text" || b.kind === "problem")).toBe(
      true,
    );
    const cast = {
      teacherId: "teacher-m5",
      student1Id: "student-m3",
      student2Id: "student-f2",
    };
    const dialogue = await createQuickTextbook(
      db,
      actor,
      input({ components: components({ dialogue: true }), cast }),
      deps,
    );
    const savedDialogue = await saved(dialogue);
    expect(
      savedDialogue.blocks.some(
        (b) => b.kind === "dialogue" && b.turns[0].speakerId === cast.teacherId,
      ),
    ).toBe(true);
  });
  it("distributes the total quota across all enabled problem stages with actual written sources", async () => {
    const result = await createQuickTextbook(
      db,
      actor,
      input({
        components: components({
          practice: true,
          review: true,
          assessment: true,
          written: true,
        }),
        problemCountPerUnit: 4,
      }),
      deps,
    );
    expect(result.problemCount).toBe(12);
    const rows = await db.query<{ stage: string; questionType: string }>(
      `SELECT i."learning_stage" AS stage,s."payload" ->> 'questionType' AS "questionType" FROM "textbook_item" i JOIN "textbook_problem_snapshot" s ON s."id"=i."snapshot_id" WHERE i."edition_id"=$1::uuid`,
      [result.book.draftEditionId],
    );
    // Practice is saved as type practice; the old catch-all "basic" stage is no longer written.
    for (const stage of [
      "type-practice",
      "cumulative-review",
      "unit-assessment",
      "written",
    ])
      expect(rows.filter((r) => r.stage === stage)).toHaveLength(3);
    expect(rows.filter((r) => r.stage === "basic")).toHaveLength(0);
    expect(
      rows
        .filter((r) => r.stage === "written")
        .every((r) => r.questionType === "서술형"),
    ).toBe(true);
  });
  it("intro-only and rest-only create nonempty native sections without fetching banks or portraits", async () => {
    for (const toggle of ["unitIntro", "rest"] as const) {
      const withStories: QuickCreateDependencies = {
        ...deps,
        prepareVisuals: async (tx, scope) => {
          await putAsset(
            tx,
            scope.userId,
            {
              assetId: portraitId,
              mimeType: "image/png",
              name: "story.png",
              widthPx: 30,
              heightPx: 40,
              bytes: png,
            },
            "image",
          );
          await linkEditionAssets(tx, scope.editionId, scope.userId, [
            portraitId,
          ]);
          return {
            assetIds: [portraitId],
            dialogueForSection: () => [],
            restForUnit: () => ({
              title: "수학 이야기",
              markdown: "세 사람이 사과 여섯 개를 똑같이 나눕니다.",
              reflectionQuestions: ["한 사람은 몇 개를 받을까요?"],
              imageAssetId: portraitId,
            }),
          };
        },
      };
      const result = await createQuickTextbook(
        db,
        actor,
        input({
          includeConcepts: false,
          components: components({ [toggle]: true }),
        }),
        withStories,
      );
      const { sections } = await saved(result);
      expect(result.problemCount).toBe(0);
      expect(result.conceptCount).toBe(0);
      expect(sections).toHaveLength(1);
      expect(sections[0].section.templateKey).toBe(
        toggle === "rest" ? "rest" : "auto-unit-intro",
      );
    }
  });
  it("cover and frontmatter toggles produce independent native content", async () => {
    const result = await createQuickTextbook(
      db,
      actor,
      input({
        components: components({
          learningGuide: true,
          learningPlan: true,
          questionLog: true,
        }),
        includeConcepts: false,
      }),
      deps,
    );
    const { edition, sections } = await saved(result);
    expect(edition.config.print.coverMode).toBe("separate");
    expect(sections.map((s) => s.section.templateKey)).toEqual([
      "auto-learning-guide",
      "auto-learning-plan",
      "auto-question-log",
    ]);
    const [guide, plan, log] = sections.map((s) => s.section.blocks);
    // The guide explains the selected activities only.
    expect(guide).toHaveLength(1);
    expect(guide[0].semantic?.activity).toBe("learningGuide");
    const guideText = guide[0].kind === "text" ? guide[0].markdown : "";
    expect(guideText).toContain("**학습 계획**");
    expect(guideText).toContain("**질문 기록**");
    for (const unselected of ["개념 대화", "유형 연습", "쉬어가기", "서술형"])
      expect(guideText).not.toContain(unselected);
    // The plan lists every selected section once.
    expect(plan.every((b) => b.semantic?.activity === "learningPlan")).toBe(
      true,
    );
    const planText = plan
      .map((b) => (b.kind === "text" ? b.markdown : ""))
      .join("\n");
    expect(planText.match(/^\| \d+ \|/gm)).toHaveLength(3);
    // The question log is real writing space, not a description of one.
    expect(log).toHaveLength(1);
    expect(log[0].semantic).toMatchObject({
      activity: "questionLog",
      node: { kind: "writing", lines: 4 },
    });
    const covered = await saved(
      await createQuickTextbook(
        db,
        actor,
        input({ components: components({ cover: true, unitIntro: true }) }),
        deps,
      ),
    );
    expect(covered.edition.config.print.coverMode).toBe("included");
  });
  it("preparation uses source prompts and error checking uses bank corrections", async () => {
    const result = await createQuickTextbook(
      db,
      actor,
      input({
        components: components({ preparation: true, errorCheck: true }),
      }),
      deps,
    );
    const { blocks } = await saved(result);
    expect(result.problemCount).toBe(0);
    expect(
      blocks
        .filter((b) => b.kind === "concept-recall")
        .every((b) => b.kind === "concept-recall" && Boolean(b.conceptKey)),
    ).toBe(true);
    // Reviewed sections prepare with their own questions, two to a block (three per section).
    expect(
      blocks.filter(
        (b) =>
          b.kind === "concept-recall" &&
          b.semantic?.activity === "preparation" &&
          b.semantic.node?.kind === "conceptQuestions",
      ),
    ).toHaveLength(6);
    expect(
      blocks.filter(
        (b) => b.kind === "concept-recall" && b.markdown.includes("{{"),
      ),
    ).toHaveLength(3);
  });
});
describe("quick create failure and idempotency", () => {
  it("freezes current question payloads and preserves all explanations when a form excludes a core entry", async () => {
    const entries = getConceptIndex("초3").get(seedKey(e3[0]))!;
    const before = entries.map((entry) => ({
      entry,
      value: structuredClone(entry),
    }));
    try {
      for (const entry of entries) {
        entry.questionRevision = QUESTION_REVISION;
        entry.bQuestion = {
          prompt: "낱개 $10$개를 십 묶음으로 바꾸면 몇 묶음인가요?",
          answer: "십 한 묶음이다.",
          requiredIdeas: [{ anyOf: ["십 묶음 하나"] }],
        };
        entry.clozeQuestion = {
          sentence: "낱개 $20$개를 십 묶음으로 바꾸면 {$2$}묶음이다.",
          acceptedAnswers: [["$2$"]],
        };
      }
      entries[0].bQuestion = null;
      entries[0].questionExclusions = {
        term: "검증용: B에서 제외하고 C에서 확인한다.",
      };
      const result = await createQuickTextbook(
        db,
        actor,
        input({
          endUnitId: ids.get(seedKey(e3[0]))!,
          components: components({
            concepts: true,
            termRecall: true,
            clozeRecall: true,
            preparation: true,
          }),
        }),
        deps,
      );
      const exchange = await assembleExchange(db, result.book.draftEditionId!, {
        exportedAt: new Date().toISOString(),
      });
      const concept = exchange.conceptIntegration!.concepts[0];
      expect(concept.frozen!.entries.map((row) => row.payload.id)).toEqual(
        entries.map((row) => row.id),
      );
      expect(
        concept
          .frozen!.selection.filter((row) => row.entryId === entries[0].id)
          .map((row) => row.form),
      ).toEqual(["cloze"]);
      expect(concept.frozen!.entries[1]).toMatchObject({
        payload: { bQuestion: entries[1].bQuestion },
      });
      for (const { value } of before)
        expect(concept.body.definition).toContain(
          value.definition.replace(/[{}]/g, ""),
        );
      const student = createTextbookRenderModel(exchange, "student");
      const question = student.sections
        .flatMap((section) => section.blocks)
        .find(
          (block) => block.kind === "recall" && Boolean(block.questionRows),
        )!;
      expect(JSON.stringify(question)).toContain("몇 묶음인가요?");
      expect(JSON.stringify(question)).not.toContain("십 한 묶음이다");
      expect(JSON.stringify(question)).not.toContain("십 묶음 하나");
      const preparation = student.sections
        .flatMap((section) => section.blocks)
        .filter(
          (block) =>
            block.kind === "recall" &&
            block.semantic?.activity === "preparation",
        );
      expect(
        preparation.every(
          (block) => block.kind === "recall" && Boolean(block.questionRows),
        ),
      ).toBe(true);
      expect(JSON.stringify(preparation)).not.toContain("십 한 묶음이다");
      expect(preparation.length).toBeGreaterThan(0);
      const changed = structuredClone(exchange);
      const edited = changed.units
        .flatMap((unit) => unit.sections)
        .flatMap((section) => section.blocks)
        .find((block) => block.semantic?.node?.kind === "conceptQuestions")!;
      if (edited.semantic?.node?.kind !== "conceptQuestions")
        throw new Error("Missing question fixture");
      edited.semantic.node.questions[0].question.answer =
        "고정된 참고 답과 다른 내용";
      expect(
        validateTextbookReferences(changed).map((issue) => issue.code),
      ).toContain("QUESTION_FROZEN");
      const missingKey = seedKey(e3[1]);
      const missingEntries = getConceptIndex("초3").get(missingKey)!;
      getConceptIndex("초3").delete(missingKey);
      // Every bank section is reviewed now (c53681418): turn the last one back into an
      // unreviewed section so the range mixes two question revisions.
      const legacyEntries = getConceptIndex("초3").get(seedKey(e3[2]))!;
      const legacyBefore = legacyEntries.map((entry) => structuredClone(entry));
      for (const entry of legacyEntries)
        for (const field of [
          "questionRevision",
          "bQuestion",
          "clozeQuestion",
          "questionExclusions",
        ] as const)
          delete entry[field];
      try {
        const practice = await createQuickTextbook(
          db,
          actor,
          input({
            components: components({ practice: true, learningGuide: true }),
          }),
          deps,
        );
        expect(practice.conceptCount).toBe(0);
        expect(practice.problemCount).toBeGreaterThan(0);
        await expect(
          createQuickTextbook(
            db,
            actor,
            input({
              components: components({ termRecall: true, learningGuide: true }),
            }),
            deps,
          ),
        ).rejects.toThrow("서로 다른 질문 판");
      } finally {
        getConceptIndex("초3").set(missingKey, missingEntries);
        legacyEntries.forEach((entry, index) =>
          Object.assign(entry, legacyBefore[index]),
        );
      }
    } finally {
      for (const { entry, value } of before) {
        for (const field of [
          "questionRevision",
          "bQuestion",
          "clozeQuestion",
          "questionExclusions",
        ] as const)
          delete entry[field];
        Object.assign(entry, value);
      }
    }
  });
  it("scopes the idempotency receipt to its authenticated owner", async () => {
    const body = input();
    const first = await createQuickTextbook(db, actor, body, deps);
    const otherActor = await insertTeacher(pg, { name: "다른 교사" });
    const second = await createQuickTextbook(db, otherActor, body, deps);
    expect(second.book.id).not.toBe(first.book.id);
    expect(second.book.ownerId).toBe(otherActor.id);
    expect(first.book.ownerId).toBe(actor.id);
  });
  it("replays exactly after source eligibility/figures change; reused id for new body conflicts", async () => {
    const body = input();
    const first = await createQuickTextbook(db, actor, body, deps);
    const before = await counts();
    const changedDeps = {
      ...deps,
      loadFigure: vi.fn(async () => {
        throw new Error("must not reread");
      }),
    };
    expect(await createQuickTextbook(db, actor, body, changedDeps)).toEqual(
      first,
    );
    expect(changedDeps.loadFigure).not.toHaveBeenCalled();
    expect(await counts()).toEqual(before);
    await expect(
      createQuickTextbook(db, actor, { ...body, title: "새 제목" }, deps),
    ).rejects.toMatchObject({ status: 409 });
  });
  it("확정 직전의 재확인은 엔진 조건으로 읽는다 — 후보를 고른 뒤 비엔진이 된 문항은 담지 않고 409", async () => {
    // 후보를 다 고른 뒤, 확정 직전 잠금(FOR SHARE) 바로 앞에서 그 문항들의 갈래 키를 엔진 밖으로 바꾼다.
    // 갱신 시각은 그대로 둔다 — 시각 대조가 아니라 엔진 조건만이 이 변화를 잡게.
    let flipped = 0;
    const racing: TextbookDb = {
      ...db,
      transaction: (run) =>
        db.transaction((tx) =>
          run({
            ...tx,
            query: async (text, params) => {
              if (
                /^SELECT "id" FROM "problem" WHERE "id" IN .* FOR SHARE$/.test(
                  text,
                )
              )
                flipped += await tx.execute(
                  `UPDATE "problem" SET "family_key" = 'manual:' || "id"::text
                    WHERE "id" IN (SELECT jsonb_array_elements_text($1::jsonb)::uuid)`,
                  [params![0]!],
                );
              return tx.query(text, params);
            },
          }),
        ),
    };
    const before = await counts();
    await expect(
      createQuickTextbook(racing, actor, input(), deps),
    ).rejects.toMatchObject({
      status: 409,
      message: "그사이 원본 문항이 바뀌었습니다. 다시 시도해 주세요.",
    });
    expect(flipped).toBeGreaterThan(0);
    // 거래째 버렸다 — 은행도 교재도 그대로
    expect(await counts()).toEqual(before);
    expect(
      (
        await pg.query(
          `SELECT count(*)::int AS n FROM "problem" WHERE "family_key" LIKE 'manual:%'`,
        )
      ).rows,
    ).toEqual([{ n: 0 }]);
  });
  it("replays a receipt saved by f1f06135e (book.publishing: false) — the old key is dropped, not refused", async () => {
    const body = input();
    const first = await createQuickTextbook(db, actor, body, deps);
    // f1f06135e 의 화면 계약은 교재 요약에 publishing 칸을 두었고, 완료 기록에 그대로 남았다(codex 둘째 재검토 2)
    // 닫힌 기록은 트리거가 지킨다 — 옛 꼴을 심는 동안만 끈다
    await pg.query(`ALTER TABLE "textbook_request" DISABLE TRIGGER USER`);
    try {
      await pg.query(
        `UPDATE "textbook_request" SET "result" = jsonb_set("result", '{book,publishing}', 'false'::jsonb)
          WHERE "user_id" = $1 AND "request_id" = $2`,
        [actor.id, body.requestId],
      );
    } finally {
      await pg.query(`ALTER TABLE "textbook_request" ENABLE TRIGGER USER`);
    }
    const stored = await pg.query<{
      result: { book: Record<string, unknown> };
    }>(
      `SELECT "result" FROM "textbook_request" WHERE "user_id" = $1 AND "request_id" = $2`,
      [actor.id, body.requestId],
    );
    expect(stored.rows[0]!.result.book.publishing).toBe(false);
    const replayed = await createQuickTextbook(db, actor, body, deps);
    expect(replayed).toEqual(first);
    expect(replayed.book).not.toHaveProperty("publishing");
  });
  it("missing figures reduce the count to intact alternatives and replay the saved result", async () => {
    // Eight eligible rows. Two figures cannot be frozen and the two sums count
    // only once in practice (the example/confirmation activity is disabled).
    const body = input({ problemCountPerUnit: 8 });
    const result = await createQuickTextbook(db, actor, body, {
      ...deps,
      loadFigure: async () => null,
    });
    expect(result.problemCount).toBe(15);
    expect(
      result.warnings.filter((warning) =>
        warning.includes(
          "요청한 최대 8문항 중 출제 가능한 서로 다른 5문항을 넣었습니다.",
        ),
      ),
    ).toHaveLength(3);
    expect(
      result.warnings.filter((warning) => warning.includes("숫자만 바꾼 문항")),
    ).toHaveLength(3);
    expect(
      result.warnings.filter((warning) =>
        warning.includes("그림 파일을 읽지 못했습니다"),
      ),
    ).toHaveLength(6);
    const exchange = await assembleExchange(db, result.book.draftEditionId!, {
      exportedAt: new Date().toISOString(),
    });
    expect(
      exchange.snapshots.every((s) => s.payload.figures.length === 0),
    ).toBe(true);
    const beforeReplay = await counts();
    expect(await createQuickTextbook(db, actor, body, deps)).toEqual(result);
    expect(await counts()).toEqual(beforeReplay);
  });
  it("capture exclusions are returned as warnings when enough intact alternatives exist", async () => {
    const result = await createQuickTextbook(db, actor, input(), {
      ...deps,
      loadFigure: async () => null,
    });
    expect(result.problemCount).toBe(6);
    expect(result.warnings.length).toBeGreaterThan(0);
  });
  it("late database write failure rolls back receipt, book, edition, assets, sections and snapshots", async () => {
    const before = await counts();
    const body = input();
    const failDb: TextbookDb = {
      ...db,
      transaction: (run) =>
        db.transaction((tx) =>
          run({
            ...tx,
            execute: async (sql, params) => {
              if (sql.includes('INSERT INTO "textbook_item"'))
                throw new Error("injected write failure");
              return tx.execute(sql, params);
            },
          } as TextbookSql),
        ),
    };
    await expect(
      createQuickTextbook(failDb, actor, body, deps),
    ).rejects.toThrow("injected write failure");
    expect(await counts()).toEqual(before);
    expect(
      (await createQuickTextbook(db, actor, body, deps)).problemCount,
    ).toBe(6);
  });
});

describe("quick create adapts to real bank availability", () => {
  const m2 = supportedSeeds.filter(
    (unit) => unit.grade === "중2" && quickCreateSemester(unit) === 1,
  );
  const scope = (start = 0, end = start) => ({
    schoolLevel: "middle" as const,
    grade: 2,
    semester: 1 as const,
    startUnitId: ids.get(seedKey(m2[start]))!,
    endUnitId: ids.get(seedKey(m2[end]))!,
  });

  it("creates all 28 components across seven middle-2 sections with no written candidates", async () => {
    // Per section, eight different standard questions: one recorded pair, one word problem and
    // five lone calculations. Nothing descriptive is eligible in the standard tier.
    for (const [index, unit] of m2.slice(0, 8).entries()) {
      const unitId = ids.get(seedKey(unit))!;
      await insertSourced(unitId, {
        ...equation(3 + index, 11 + 2 * index),
        familyKey: "mid:m2-one-step-equation",
      });
      await insertSourced(unitId, {
        ...equation(5 + index, 17 + 2 * index),
        familyKey: "mid:m2-one-step-equation",
      });
      await insertSourced(unitId, {
        content: `연필 한 자루의 값이 $${300 + 10 * index}$원일 때, 연필 $4$자루의 값을 구하시오.`,
        answer: `${4 * (300 + 10 * index)}원`,
        solution: `$${300 + 10 * index} \\times 4 = ${4 * (300 + 10 * index)}$ 이므로 $${4 * (300 + 10 * index)}$원이다.`,
        problemType: "활용",
        difficulty: "응용",
      });
      const a = index + 2;
      for (const task of [
        product(a, 3),
        sum(a, 4),
        difference(15, a),
        {
          content: `$${3 * a} \\div 3$ 을 계산하시오.`,
          answer: String(a),
          solution: `$3 \\times ${a} = ${3 * a}$ 이다.`,
        },
        {
          content: `$2x = ${2 * a}$ 일 때, $x$ 의 값을 구하시오.`,
          answer: String(a),
          solution: `양변을 $2$ 로 나누면 $x=${a}$ 이다.`,
        },
      ])
        await insertSourced(unitId, {
          ...task,
          questionType: "단답형",
        });
      await insertSourced(unitId, {
        content: `$x + ${index + 1} = ${index + 9}$ 의 풀이 과정을 설명하시오.`,
        answer: "8",
        solution: `양변에서 $${index + 1}$ 을 뺀다.`,
        questionType: "서술형",
        reviewStatus: "pending",
      });
      await insertSourced(unitId, {
        content: `$x + ${index + 2} = ${index + 9}$ 의 풀이 과정을 설명하시오.`,
        answer: "7",
        solution: `양변에서 $${index + 2}$ 를 뺀다.`,
        questionType: "서술형",
        difficulty: "심화상",
      });
    }
    const all = Object.fromEntries(
      Object.keys(DEFAULT_QUICK_CREATE_COMPONENTS).map((key) => [key, true]),
    ) as QuickCreateComponents;
    // Seven sections, not eight: with the reviewed questions of c53681418 every lesson splits
    // at its activity boundaries, and eight sections (152) pass the edition's 150-section cap.
    // m2[7] stays in range: one of its entries is excluded from the B question.
    const body = input({
      ...scope(1, 7),
      components: all,
      problemCountPerUnit: 8,
    });
    const result = await createQuickTextbook(db, actor, body, visualDeps);
    expect(result.problemCount).toBe(56);
    expect(result.conceptCount).toBe(7);
    expect(
      result.warnings.filter((warning) =>
        warning.includes("서술형 1문항 중 0문항을 넣었습니다."),
      ),
    ).toHaveLength(7);
    expect(
      result.warnings.filter((warning) => warning.includes("요청한 최대")),
    ).toEqual([]);
    const { blocks } = await saved(result);
    const rows = await placed(result.book.draftEditionId!);
    const byStage = (stage: string) =>
      rows.filter((row) => row.stage === stage);
    // Per section: the pair, one question for each other group, and the written share goes to
    // the first selected group that still has a different question.
    expect(byStage("written")).toHaveLength(0);
    expect(byStage("basic")).toHaveLength(0);
    expect(byStage("worked-example")).toHaveLength(7);
    expect(byStage("concept-check")).toHaveLength(21);
    expect(byStage("type-practice")).toHaveLength(7);
    expect(byStage("application")).toHaveLength(7);
    expect(byStage("cumulative-review")).toHaveLength(7);
    expect(byStage("unit-assessment")).toHaveLength(7);
    // A calculation is never relabelled as reasoning: only the recorded word problems qualify.
    expect(byStage("application").every((r) => r.problemType === "활용")).toBe(
      true,
    );
    for (const unit of m2.slice(1, 8)) {
      const inUnit = rows.filter(
        (row) => row.unitId === ids.get(seedKey(unit)),
      );
      expect(inUnit).toHaveLength(8);
      expect(new Set(inUnit.map((row) => row.content)).size).toBe(8);
    }
    const groups = exampleGroups(blocks);
    expect(groups).toHaveLength(7);
    for (const group of groups) {
      const example = rows.find((row) => row.itemId === group.example)!;
      const confirm = rows.find((row) => row.itemId === group.confirms[0])!;
      expect(group.confirms).toHaveLength(1);
      expect([example.stage, confirm.stage]).toEqual([
        "worked-example",
        "concept-check",
      ]);
      expect([example.familyKey, confirm.familyKey]).toEqual([
        "mid:m2-one-step-equation",
        "mid:m2-one-step-equation",
      ]);
      expect([
        confirm.problemType,
        confirm.difficulty,
        confirm.questionType,
        confirm.unitId,
      ]).toEqual([
        example.problemType,
        example.difficulty,
        example.questionType,
        example.unitId,
      ]);
      expect(confirm.content).not.toBe(example.content);
      expect(confirm.answer).not.toBe(example.answer);
      expect(example.solution?.trim()).toBeTruthy();
    }
    expect(
      blocks.some(
        (block) => block.kind === "text" && block.markdown === "### 서술형",
      ),
    ).toBe(false);
    expect(await createQuickTextbook(db, actor, body, visualDeps)).toEqual(
      result,
    );
    await assertPaginates(result);
    const catalog = await listQuickCreateUnits(db, {
      schoolLevel: "middle",
      grade: 2,
      semester: 1,
    });
    const first = catalog.units.find((unit) => unit.id === body.startUnitId)!;
    expect(first.availability?.standard).toEqual({ total: 8, written: 0 });
    // The word problem (응용) and the hardest written question.
    expect(first.availability?.challenge).toEqual({ total: 2, written: 1 });
  });

  it("keeps concepts in a section with zero eligible questions, with an honest count", async () => {
    const result = await createQuickTextbook(
      db,
      actor,
      input({
        ...scope(8),
        problemCountPerUnit: 8,
        components: components({ concepts: true, practice: true }),
      }),
      deps,
    );
    expect(result.problemCount).toBe(0);
    expect(result.conceptCount).toBe(1);
    expect(result.warnings).toEqual([
      expect.stringContaining("유형 연습 8문항 중 0문항을 넣었습니다."),
      expect.stringContaining(
        "요청한 최대 8문항 중 출제 가능한 서로 다른 0문항을 넣었습니다.",
      ),
    ]);
    const { blocks } = await saved(result);
    expect(blocks.some((block) => block.kind === "concept")).toBe(true);
    expect(
      blocks.some(
        (block) => block.kind === "text" && block.markdown === "### 유형 연습",
      ),
    ).toBe(false);
  });

  it("rolls back an entirely empty problem-only request and can retry after bank availability changes", async () => {
    const body = input({
      ...scope(9),
      problemCountPerUnit: 8,
      components: components({ practice: true }),
    });
    const before = await counts();
    await expect(createQuickTextbook(db, actor, body, deps)).rejects.toThrow(
      "출제 가능한 문항이 없습니다",
    );
    expect(await counts()).toEqual(before);
    await insertBankProblem(pg, body.startUnitId, { questionType: "단답형" });
    const result = await createQuickTextbook(db, actor, body, deps);
    expect(result.problemCount).toBe(1);
    expect(result.warnings).toEqual([
      expect.stringContaining("유형 연습 8문항 중 1문항을 넣었습니다."),
      expect.stringContaining(
        "요청한 최대 8문항 중 출제 가능한 서로 다른 1문항을 넣었습니다.",
      ),
    ]);
  });

  it("written-only requests include only actual written questions and reduce the target", async () => {
    const unitId = ids.get(seedKey(m2[10]))!;
    // Three short answers, two number variants of one written task, and a different written task.
    for (let index = 0; index < 3; index++)
      await insertSourced(unitId, {
        ...product(index + 2, 7),
        questionType: "단답형",
      });
    for (let index = 0; index < 2; index++)
      await insertSourced(unitId, {
        content: `$x + ${index + 4} = 12$ 의 풀이 과정을 설명하시오.`,
        answer: String(8 - index),
        solution: `양변에서 $${index + 4}$ 를 빼면 $x = ${8 - index}$ 이다.`,
        questionType: "서술형",
      });
    await insertSourced(unitId, {
      content: "$2x = 12$ 의 풀이 과정을 설명하시오.",
      answer: "6",
      solution: "양변을 $2$ 로 나누면 $x = 6$ 이다.",
      questionType: "서술형",
    });
    // A literal duplicate is not a third candidate either.
    await insertSourced(unitId, {
      content: "$x + 4 = 12$ 의 풀이 과정을 설명하시오.",
      answer: "8",
      solution: "양변에서 $4$ 를 빼면 $x = 8$ 이다.",
      questionType: "서술형",
    });
    const result = await createQuickTextbook(
      db,
      actor,
      input({
        ...scope(10),
        problemCountPerUnit: 8,
        components: components({ written: true }),
      }),
      deps,
    );
    expect(result.problemCount).toBe(2);
    expect(result.warnings).toEqual([
      expect.stringContaining("서술형 8문항 중 2문항을 넣었습니다."),
      expect.stringContaining(
        "요청한 최대 8문항 중 출제 가능한 서로 다른 2문항을 넣었습니다.",
      ),
    ]);
    const rows = await placed(result.book.draftEditionId!);
    expect(rows.filter((row) => row.content.includes("x +"))).toHaveLength(1);
    expect(result.warnings[0]).toContain("숫자만 바꾼 문항");
    expect(rows.map((row) => [row.stage, row.questionType, row.lines])).toEqual(
      [
        ["written", "서술형", 6],
        ["written", "서술형", 6],
      ],
    );
    expect(new Set(rows.map((row) => row.content)).size).toBe(2);
  });

  it("replans the whole pair after a capture failure without spending its family twice", async () => {
    const unitId = ids.get(seedKey(m2[11]))!;
    const familyKey = "mid:balance";
    const broken = await insertSourced(unitId, {
      ...equation(1, 7),
      familyKey,
    });
    await pg.query(
      `UPDATE "problem" SET "figure_urls"=ARRAY['/figures-svg/lost.svg'] WHERE "id"=$1`,
      [broken],
    );
    const intact = [
      equation(2, 10),
      {
        content: "$x - 3 = 12$ 일 때, $x$ 의 값을 구하시오.",
        answer: "15",
        solution: "양변에 $3$ 을 더하면 $x = 15$ 이다.",
      },
    ];
    for (const task of intact)
      await insertSourced(unitId, { ...task, familyKey });
    await insertSourced(unitId, {
      ...equation(4, 14),
      familyKey: "mid:other-key",
    });
    await insertSourced(unitId, { ...sum(10, 11), familyKey, solution: null });
    await insertSourced(unitId, product(4, 9));
    const body = input({
      ...scope(11),
      problemCountPerUnit: 4,
      components: components({ workedExamples: true, practice: true }),
    });
    const loadFigure = vi.fn(async () => null);
    const result = await createQuickTextbook(db, actor, body, {
      ...deps,
      loadFigure,
    });
    expect(loadFigure).toHaveBeenCalledTimes(1);
    expect(result.problemCount).toBe(3);
    expect(result.warnings).toEqual([
      expect.stringContaining("/figures-svg/lost.svg"),
      expect.stringContaining("숫자만 바꾼 문항"),
      expect.stringContaining(
        "요청한 최대 4문항 중 출제 가능한 서로 다른 3문항",
      ),
    ]);
    const rows = await placed(result.book.draftEditionId!);
    expect(rows.map(({ content }) => content)).toEqual([
      ...intact.map((task) => task.content),
      product(4, 9).content,
    ]);
    const groups = exampleGroups((await saved(result)).blocks);
    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({
      example: rows[0].itemId,
      confirms: [rows[1].itemId],
    });
    expect(
      await createQuickTextbook(db, actor, body, { ...deps, loadFigure }),
    ).toEqual(result);
    expect(loadFigure).toHaveBeenCalledTimes(1);
  });

  it("prints only the verified pair when the rest of the supply is the same type or numerical stem", async () => {
    const unitId = ids.get(seedKey(m2[12]))!;
    for (const n of [1, 2, 3, 4])
      await insertSourced(unitId, {
        ...equation(n, 2 * n + 1),
        familyKey: "mid:balance",
      });
    await insertSourced(unitId, {
      ...equation(5, 13),
      familyKey: "mid:other-key",
      difficulty: "응용",
    });
    const result = await createQuickTextbook(
      db,
      actor,
      input({
        ...scope(12),
        problemCountPerUnit: 5,
        components: components({
          workedExamples: true,
          practice: true,
          review: true,
        }),
      }),
      deps,
    );
    expect(result.problemCount).toBe(2);
    expect(result.warnings).toContainEqual(
      expect.stringContaining(
        "요청한 최대 5문항 중 출제 가능한 서로 다른 2문항",
      ),
    );
    expect(result.warnings).toContainEqual(
      expect.stringContaining("숫자만 바꾼 문항"),
    );
    const rows = await placed(result.book.draftEditionId!);
    expect(rows.map(({ stage }) => stage)).toEqual([
      "worked-example",
      "concept-check",
    ]);
    expect(exampleGroups((await saved(result)).blocks)).toHaveLength(1);
  });

  it("prints advanced tiers from a code-ordered pool while excluding unapproved and out-of-level rows", async () => {
    const unitId = ids.get(seedKey(m2[13]))!;
    for (const [difficulty, content] of [
      ["기본", "두 수의 합을 구하시오."],
      ["응용", "두 수의 차를 구하시오."],
      ["응용", "두 수의 곱을 구하시오."],
      ["응용", "몫을 구하시오."],
      ["응용", "분자를 구하시오."],
      ["심화하", "분모를 구하시오."],
      ["심화중", "기울기를 구하시오."],
      ["심화상", "절편을 구하시오."],
    ])
      await insertBankProblem(pg, unitId, {
        difficulty,
        content,
      });
    for (const exclusion of [
      { reviewStatus: "pending" as const },
      { directUseAllowed: false },
      { pool: "private" as const },
      { answer: MISSING_ANSWER },
    ])
      await insertBankProblem(pg, unitId, {
        difficulty: "심화상",
        content: "제외할 문항",
        ...exclusion,
      });
    const result = await createQuickTextbook(
      db,
      actor,
      input({
        ...scope(13),
        difficulty: "challenge",
        problemCountPerUnit: 8,
      }),
      deps,
    );
    const rows = await placed(result.book.draftEditionId!);
    expect(rows).toHaveLength(7);
    expect(rows.map((row) => row.difficulty).slice(0, 4)).toEqual([
      "심화하",
      "심화중",
      "심화상",
      "응용",
    ]);
    expect(
      rows.every(
        (row) => row.difficulty !== "기본" && row.content !== "제외할 문항",
      ),
    ).toBe(true);
  });
});

describe("the pagination check refuses what it must not accept", () => {
  let model: QuickModel;
  let measurements: Measurement[];
  /** The book starts at the given page: an even start prints the spread, an odd one the single page. */
  const layoutFrom = (
    firstPhysicalPageIndex: number,
    sizes: Measurement[] = measurements,
  ) =>
    paginateTextbookSections(model.sections, sizes, model.config, {
      firstPhysicalPageIndex,
    });
  const introPart = (name: "left" | "right" | "single") =>
    model.sections
      .flatMap((section) => section.blocks)
      .find((block) => block.unitIntroPart === name)!;
  const pageOf = (layout: QuickLayout, blockId: string) =>
    layout.pages.find((page) =>
      page.blocks.some((block) => block.blockId === blockId),
    )!;
  const faults = (
    layout: Pick<QuickLayout, "pages" | "issues">,
    sizes: Measurement[] = measurements,
  ) => paginationFaults(model, layout, sizes);

  beforeAll(async () => {
    const result = await createQuickTextbook(
      db,
      actor,
      input({
        components: components({
          unitIntro: true,
          practice: true,
          cover: false,
        }),
      }),
      visualDeps,
    );
    const exchange = await assembleExchange(db, result.book.draftEditionId!, {
      exportedAt: new Date().toISOString(),
    });
    model = createTextbookRenderModel(exchange, "student");
    measurements = mockMeasurements(model);
  });

  it("accepts the spread on an even start and the single page on an odd start", () => {
    const even = layoutFrom(2);
    expect(even.issues).toEqual([]);
    expect(pageOf(even, introPart("left").id).physicalPageIndex).toBe(2);
    expect(pageOf(even, introPart("right").id).physicalPageIndex).toBe(3);
    expect(faults(even)).toEqual([]);

    const odd = layoutFrom(1);
    expect(odd.issues.map((issue) => issue.code)).toEqual([
      "AUTO_INTRO_SINGLE_PAGE",
    ]);
    expect(pageOf(odd, introPart("single").id).physicalPageIndex).toBe(1);
    expect(faults(odd)).toEqual([]);
  });

  it("accepts the single page on an even start only when the measured spread does not fit", () => {
    // Two ways a measured spread does not fit: a part taller than the page, and a part whose
    // text was measured as not fitting its slot.
    for (const [side, unfit] of [
      ["left", { heightMm: 300 }],
      ["right", { introTextFits: false }],
    ] as const) {
      const sizes = measurements.map((m) =>
        m.blockId === introPart(side).id ? { ...m, ...unfit } : m,
      );
      const layout = layoutFrom(2, sizes);
      expect(pageOf(layout, introPart("single").id).physicalPageIndex).toBe(2);
      expect(layout.issues).toHaveLength(1);
      expect(layout.issues[0].message).not.toContain("홀수 시작 쪽");
      expect(faults(layout, sizes)).toEqual([]);
      // The same layout judged against measurements that do fit has no reason for one page.
      expect(faults(layout)).toEqual([
        expect.stringContaining("although its spread fits the even page 2"),
      ]);
    }
  });

  it("reports a block that is missing, placed twice, or unknown", () => {
    const sound = layoutFrom(2);
    const problem = model.sections
      .flatMap((section) => section.blocks)
      .find((block) => block.kind === "problem")!;
    const home = sound.pages.findIndex((page) =>
      page.blocks.some((block) => block.blockId === problem.id),
    );
    const placement = sound.pages[home].blocks.find(
      (block) => block.blockId === problem.id,
    )!;

    const missing = structuredClone(sound);
    missing.pages[home].blocks = missing.pages[home].blocks.filter(
      (block) => block.blockId !== problem.id,
    );
    expect(faults(missing)).toEqual([`${problem.id} is not placed`]);

    const elsewhere = structuredClone(sound);
    elsewhere.pages[home === 0 ? 1 : 0].blocks.push(placement);
    expect(faults(elsewhere)).toEqual([`${problem.id} is placed 2 times`]);

    const samePage = structuredClone(sound);
    samePage.pages[home].blocks.push(placement);
    expect(faults(samePage)).toEqual([
      `${problem.id} is twice on page ${sound.pages[home].physicalPageIndex}`,
      `${problem.id} is placed 2 times`,
    ]);

    const unknown = structuredClone(sound);
    unknown.pages[home].blocks.push({ ...placement, blockId: "no-such-block" });
    expect(faults(unknown)).toEqual([
      `unknown block no-such-block on page ${sound.pages[home].physicalPageIndex}`,
    ]);
  });

  it("lets a section heading repeat on another page, but not on its own page", () => {
    const sound = layoutFrom(2);
    const heading = model.sections
      .flatMap((section) => section.blocks)
      .find((block) => block.kind === "heading" && !block.unitIntroPart)!;
    const home = sound.pages.findIndex((page) =>
      page.blocks.some((block) => block.blockId === heading.id),
    );
    const placement = sound.pages[home].blocks.find(
      (block) => block.blockId === heading.id,
    )!;
    const repeated = structuredClone(sound);
    repeated.pages[home === 0 ? 1 : 0].blocks.push(placement);
    expect(faults(repeated)).toEqual([]);
    const doubled = structuredClone(sound);
    doubled.pages[home].blocks.push(placement);
    expect(faults(doubled)).toEqual([
      `${heading.id} is twice on page ${sound.pages[home].physicalPageIndex}`,
    ]);
  });

  it("reports an introduction that is neither exactly its spread nor exactly its single page", () => {
    const spread = layoutFrom(2);
    const single = layoutFrom(1);
    const singlePlacement = pageOf(single, introPart("single").id).blocks[0];

    // All three alternatives at once.
    const all = structuredClone(spread);
    all.pages[all.pages.length - 1].blocks.push(singlePlacement);
    expect(faults(all)).toEqual([
      expect.stringContaining("is placed as left×1 right×1 single×1"),
    ]);

    // Half a spread.
    const half = structuredClone(spread);
    const rightPage = half.pages.find((page) =>
      page.blocks.some((block) => block.blockId === introPart("right").id),
    )!;
    rightPage.blocks = [];
    expect(faults(half)).toEqual([
      expect.stringContaining("is placed as left×1 right×0 single×0"),
    ]);

    // No alternative at all.
    const none = structuredClone(single);
    none.pages = none.pages.filter(
      (page) =>
        !page.blocks.some((block) => block.blockId === introPart("single").id),
    );
    expect(faults(none)).toEqual([
      expect.stringContaining("is placed as left×0 right×0 single×0"),
      expect.stringContaining("single-page warning without a single page"),
    ]);

    // A spread that starts on an odd page.
    const shifted = structuredClone(spread);
    for (const page of shifted.pages) page.physicalPageIndex += 1;
    expect(faults(shifted)).toEqual([
      expect.stringContaining("spread is on pages 3 and 4"),
    ]);
  });

  it("reports a single-page warning that is absent, unearned, misstated or unrelated", () => {
    const spread = layoutFrom(2);
    const single = layoutFrom(1);
    const [warning] = single.issues;

    const silent = structuredClone(single);
    silent.issues = [];
    expect(faults(silent)).toEqual([
      expect.stringContaining("on one page has 0 warnings"),
    ]);

    const unearned = structuredClone(spread);
    unearned.issues = [warning];
    expect(faults(unearned)).toEqual([
      expect.stringContaining("single-page warning without a single page"),
    ]);

    const misstated = structuredClone(single);
    misstated.issues = [
      { ...warning, message: "두 쪽 도입의 측정 공간이 부족합니다." },
    ];
    expect(faults(misstated)).toEqual([
      expect.stringContaining("warning states the wrong reason"),
    ]);

    const elsewhere = structuredClone(single);
    elsewhere.issues = [
      { ...warning, path: ["units", "other-unit", "sections", "other"] },
    ];
    expect(faults(elsewhere)).toEqual([
      expect.stringContaining("on one page has 0 warnings"),
      expect.stringContaining("unexpected issue AUTO_INTRO_SINGLE_PAGE"),
    ]);

    for (const sound of [spread, single]) {
      const noisy = structuredClone(sound);
      noisy.issues = [
        ...noisy.issues,
        {
          code: "PAGE_BUDGET",
          severity: "warning",
          path: [],
          message: "쪽 수 예산을 넘었습니다.",
        },
      ];
      expect(faults(noisy)).toEqual([
        "unexpected issue PAGE_BUDGET: 쪽 수 예산을 넘었습니다.",
      ]);
    }
  });
});
