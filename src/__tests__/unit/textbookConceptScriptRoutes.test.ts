// @vitest-environment node
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import { POST } from "@/app/api/textbook/quick-create/preview/route";
import {
  DEFAULT_QUICK_CREATE_COMPONENTS,
  type QuickCreateComponents,
  type QuickCreateInput,
} from "@/contracts/textbookQuickCreate.contract";
import { quickCreatePreviewSchema } from "@/contracts/textbookQuickCreatePreview.contract";
import type { TextbookExchange } from "@/contracts/textbookExchange.contract";
import { canonicalHash } from "@/lib/textbook/hash.server";
import {
  conceptScriptCoverage,
  conceptScriptSemesterCoverage,
} from "@/lib/textbook/conceptScripts";
import {
  blockWidthMm,
  paginateTextbookSections,
} from "@/lib/textbook/layout/paginate";
import { createTextbookRenderModel } from "@/lib/textbook/render/model";
import { assembleExchange } from "@/lib/textbook/server/exchange";
import { createQuickTextbook } from "@/lib/textbook/server/quickCreate";
import { prepareQuickCreateVisuals } from "@/lib/textbook/server/quickCreate/visuals";
import type { TextbookActor } from "@/lib/textbook/access";
import type { TextbookDb } from "@/lib/textbook/server/sql";
import { openTextbookDb, type Db } from "../helpers/textbookPglite";
import {
  insertBankProblem,
  insertTeacher,
  pgliteTextbookDb,
  tinySvg,
} from "../helpers/textbookServerWorld";

let pg: Db, db: TextbookDb, actor: TextbookActor;
const grades = ["초3", "초4", "초5", "초6", "중1", "중2", "중3"];
const units = grades.map((grade) =>
  CURRICULUM_UNITS.find((unit) => unit.grade === grade)!,
);
const unitId = (i: number) => `00000000-0000-4000-8000-00000000000${i + 1}`;
const exportedAt = "2026-12-17T00:00:00.000Z";
// 문항 그림은 SVG — 스캔(래스터) 그림 문항은 출제에 열 수 없어(DB CHECK problem_raster_figure_locked) 열린 은행 문항에 PNG 를 달지 않는다
const figure = tinySvg(30, 40, "dialogue-regression");
const loadFigure = async () => figure;
const allOff = Object.fromEntries(
  Object.keys(DEFAULT_QUICK_CREATE_COMPONENTS).map((key) => [key, false]),
) as QuickCreateComponents;

vi.mock("@/lib/errorLog/withErrorLog", () => ({
  withErrorLog: (_name: string, handler: unknown) => handler,
}));
vi.mock("@/lib/textbook/server/authorize", () => ({
  authorizeTextbook: async () => ({ actor, response: null }),
  textbookHeaders: { "Cache-Control": "private, no-store" },
}));
vi.mock("@/lib/textbook/server/prismaSql", () => ({
  get textbookDb() {
    return db;
  },
}));
vi.mock("@/lib/textbook/server/figureBytes", () => ({
  createFigureLoader: () => loadFigure,
}));

beforeAll(async () => {
  pg = await openTextbookDb();
  db = pgliteTextbookDb(pg);
  actor = await insertTeacher(pg);
  for (const [i, unit] of units.entries()) {
    await pg.query(
      `INSERT INTO "unit" ("id","grade","chapter","section","order_index","problem_code_prefix")
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [
        unitId(i),
        unit.grade,
        unit.chapter,
        unit.section,
        unit.orderIndex,
        `J37${100 + i}`,
      ],
    );
    await insertBankProblem(pg, unitId(i), {
      figureUrls: ["/figures-svg/concept-script-regression.svg"],
      figureDims: [30, 40],
      figureSourceMm: [35],
    });
  }
}, 120_000);
afterAll(async () => {
  await pg?.close();
});

function contentHashes(exchange: TextbookExchange) {
  const sections = exchange.units.flatMap((unit) => unit.sections);
  const blocks = sections.flatMap((section) => section.blocks);
  const dialogue = blocks.flatMap((block) =>
    block.kind === "dialogue" ? block.turns : [],
  );
  const questions = blocks.flatMap((block) =>
    block.semantic?.activity === "dialogueCheck" ? [block.semantic] : [],
  );
  const figures = exchange.snapshots.flatMap((item) => item.payload.figures);
  expect(dialogue.length).toBeGreaterThan(0);
  expect(questions.length).toBeGreaterThan(0);
  expect(figures).toHaveLength(1);
  const model = createTextbookRenderModel(exchange, "student");
  const modelBlocks = model.sections.flatMap((section) => section.blocks);
  const measurements = modelBlocks.map((block) => ({
    blockId: block.id,
    widthMm: blockWidthMm(model.config, block),
    heightMm: block.kind === "heading" ? 12 : 80,
  }));
  const layout = paginateTextbookSections(
    model.sections,
    measurements,
    model.config,
  );
  expect(layout.pages.length).toBeGreaterThan(0);
  return {
    dialogue: canonicalHash(dialogue),
    questions: canonicalHash(questions),
    figures: canonicalHash(figures),
    pages: canonicalHash(
      layout.pages.map((page) => ({
        printedPageLabel: page.printedPageLabel,
        sectionTitle: page.sectionTitle,
        blocks: page.blocks.map((placement) => ({
          column: placement.column,
          xMm: placement.xMm,
          yMm: placement.yMm,
          widthMm: placement.widthMm,
          heightMm: placement.heightMm,
          position: modelBlocks.findIndex(
            (block) => block.id === placement.blockId,
          ),
        })),
      })),
    ),
  };
}

it("preserves preview, creation and fallback recovery output across all grades", async () => {
  const hashes = [];
  for (const [i, grade] of grades.entries()) {
    const body: QuickCreateInput = {
      requestId: unitId(i),
      schoolLevel: i < 4 ? "elementary" : "middle",
      grade: Number(grade[1]),
      semester: 1,
      startUnitId: unitId(i),
      endUnitId: unitId(i),
      difficulty: "standard",
      problemCountPerUnit: 1,
      includeConcepts: true,
      cast: {
        teacherId: "teacher-f2",
        student1Id: "student-f3",
        student2Id: "student-m2",
      },
      components: {
        ...allOff,
        dialogue: true,
        dialogueCheck: true,
        concepts: true,
        practice: true,
      },
    };
    const response = await POST(
      new Request("https://today.test/api/textbook/quick-create/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
    expect(response.status, grade).toBe(200);
    const preview = quickCreatePreviewSchema.parse(await response.json());
    const draft = await createQuickTextbook(db, actor, body, {
      now: () => new Date(exportedAt),
      loadFigure,
      prepareVisuals: prepareQuickCreateVisuals,
      loadConceptFormat: async () => () => undefined,
    });
    const stored = await assembleExchange(db, draft.book.draftEditionId!, {
      exportedAt,
    });
    hashes.push({
      grade,
      preview: contentHashes(preview.exchange),
      creation: contentHashes(stored),
    });
  }
  expect(hashes).toMatchSnapshot();
  expect({
    coverage: conceptScriptCoverage(),
    semesters: conceptScriptSemesterCoverage(),
  }).toMatchSnapshot();
}, 120_000);
