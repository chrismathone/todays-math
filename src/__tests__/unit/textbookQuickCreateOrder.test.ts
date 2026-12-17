// @vitest-environment node
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import {
  DEFAULT_QUICK_CREATE_COMPONENTS,
  type QuickCreateComponents,
  type QuickCreateInput,
} from "@/contracts/textbookQuickCreate.contract";
import {
  QUICK_CREATE_COMPONENT_GROUPS,
  TEXTBOOK_THEME_PRESETS,
  type QuickCreateComponentOrder,
} from "@/contracts/textbookQuickCreateLayout.contract";
import {
  createQuickTextbook,
  quickCreateSemester,
  type QuickCreateDependencies,
} from "@/lib/textbook/server/quickCreate";
import type { TextbookActor } from "@/lib/textbook/access";
import type { TextbookDb } from "@/lib/textbook/server/sql";
import { getEditionDetail } from "@/lib/textbook/server/editions";
import { getSection } from "@/lib/textbook/server/sections";
import { sha256 } from "@/lib/textbook/hash.server";
import { openTextbookDb, sqlNow, type Db } from "../helpers/textbookPglite";
import {
  insertTeacher,
  pgliteTextbookDb,
  tinyPng,
} from "../helpers/textbookServerWorld";

/**
 * 구성 확인 화면의 차례가 조립을 따라가는가(원장님 확정 2026-12-08 E안). 묶음 안에서만 옮기고,
 * 차례를 보내지 않은 요청은 지금 조립 순서 그대로다.
 */
let pg: Db, db: TextbookDb, actor: TextbookActor;
const ids = new Map<string, string>();
const seedKey = (u: { grade: string; chapter: string; section: string }) =>
  `${u.grade}::${u.chapter}::${u.section}`;
const e3 = CURRICULUM_UNITS.filter(
  (u) => u.grade === "초3" && quickCreateSemester(u) === 1,
).slice(0, 2);
const png = tinyPng(30, 40, "portrait");
const portraitId = sha256(png);
const deps: QuickCreateDependencies = {
  // Use this fixture’s dialogue and portrait even after the production lesson ships.
  loadConceptFormat: async () => () => undefined,
  loadFigure: async () => png,
  dialogueForSection: async (_key, cast) => ({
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
  }),
};
const allOff = Object.fromEntries(
  Object.keys(DEFAULT_QUICK_CREATE_COMPONENTS).map((key) => [key, false]),
) as QuickCreateComponents;
const components = (on: Partial<QuickCreateComponents>) => ({
  ...allOff,
  ...on,
});
function input(overrides: Partial<QuickCreateInput> = {}): QuickCreateInput {
  return {
    requestId: randomUUID(),
    schoolLevel: "elementary",
    grade: 3,
    semester: 1,
    startUnitId: ids.get(seedKey(e3[0]!))!,
    endUnitId: ids.get(seedKey(e3[1]!))!,
    difficulty: "standard",
    problemCountPerUnit: 4,
    includeConcepts: true,
    ...overrides,
  };
}
const order = (
  section: QuickCreateComponentOrder["section"] = [
    ...QUICK_CREATE_COMPONENT_GROUPS.section,
  ],
  rest: Partial<QuickCreateComponentOrder> = {},
): QuickCreateComponentOrder => ({
  front: [...QUICK_CREATE_COMPONENT_GROUPS.front],
  section,
  unitEnd: [...QUICK_CREATE_COMPONENT_GROUPS.unitEnd],
  back: [...QUICK_CREATE_COMPONENT_GROUPS.back],
  ...rest,
});

beforeAll(async () => {
  pg = await openTextbookDb();
  db = pgliteTextbookDb(pg);
  actor = await insertTeacher(pg);
  for (const [index, unit] of CURRICULUM_UNITS.filter((u) =>
    /^초3$/.test(u.grade),
  ).entries()) {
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
  for (const [u, unit] of e3.entries())
    for (let n = 0; n < 6; n++) {
      const a = 200 + u * 10 + n;
      const b = 100 + n;
      await pg.query(
        `INSERT INTO "problem" ("id","unit_id","source","difficulty","problem_type","content","answer","solution",
           "family_key","review_status","direct_use_allowed","pool","updated_at")
         VALUES ($1,$2,'manual','기본'::"difficulty",'계산',$3,$4,$5,COALESCE($6, 'mid:fixture-' || gen_random_uuid()::text),'approved'::"review_status",true,'shared',$7)`,
        [
          randomUUID(),
          ids.get(seedKey(unit))!,
          n === 4
            ? `$${a} + x = ${a + b}$ 에서 $x$를 구하시오.`
            : n === 5
              ? `$x - ${b} = ${a}$ 에서 $x$를 구하시오.`
              : `$${a} + ${b}$ 를 계산하시오.`,
          String(n === 4 ? b : a + b),
          n === 4
            ? `$x = ${a + b} - ${a} = ${b}$ 이다.`
            : `$${a} + ${b} = ${a + b}$ 이다.`,
          // Two recorded pairs share a stem. Practice has two independent tasks.
          n < 4 ? `elem:e3-order-${u}-${n % 2}` : null,
          sqlNow(),
        ],
      );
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
  return { edition, sections: sections.map((s) => s.section) };
}
/** Each section's activities in print order, one entry per run of the same activity. */
const runs = (section: { blocks: { semantic?: { activity: string } }[] }) =>
  section.blocks
    .map((block) => block.semantic?.activity ?? "")
    .filter((activity, index, list) => activity !== list[index - 1]);

describe("lesson order", () => {
  const lesson = components({
    dialogue: true,
    concepts: true,
    clozeRecall: true,
    workedExamples: true,
    practice: true,
  });

  it("keeps today's assembly order when no order is sent", async () => {
    const { sections } = await saved(
      await createQuickTextbook(db, actor, input({ components: lesson }), deps),
    );
    const lessons = sections.filter((s) => s.templateKey === "auto-lesson");
    expect(lessons).toHaveLength(2);
    for (const section of lessons)
      expect(runs(section)).toEqual([
        "dialogue",
        "concepts",
        "clozeRecall",
        "workedExamples",
        "practice",
      ]);
  });

  it("puts every lesson in the sent order, problems numbered in that order", async () => {
    const section = [
      "practice",
      "dialogue",
      ...QUICK_CREATE_COMPONENT_GROUPS.section.filter(
        (key) =>
          key !== "practice" && key !== "dialogue" && key !== "workedExamples",
      ),
      "workedExamples",
    ] as QuickCreateComponentOrder["section"];
    const result = await createQuickTextbook(
      db,
      actor,
      input({ components: lesson, componentOrder: order(section) }),
      deps,
    );
    const { edition, sections } = await saved(result);
    const lessons = sections.filter((s) => s.templateKey === "auto-lesson");
    expect(lessons).toHaveLength(2);
    for (const lessonSection of lessons) {
      expect(runs(lessonSection)).toEqual([
        "practice",
        "dialogue",
        "concepts",
        "clozeRecall",
        "workedExamples",
      ]);
      // Display numbers and item order follow the printed order of the problem blocks.
      const printed = lessonSection.blocks.flatMap((block) =>
        block.kind === "problem" ? [block.itemId] : [],
      );
      const items = await db.query<{
        id: string;
        orderIndex: number;
        displayNumber: string;
      }>(
        `SELECT i."id", i."order_index" AS "orderIndex", i."display_number" AS "displayNumber"
           FROM "textbook_item" i JOIN "textbook_section" s ON s."id" = i."section_id"
          WHERE i."edition_id" = $1::uuid AND s."section_key" = $2::text ORDER BY i."order_index"`,
        [edition.edition.editionId, lessonSection.sectionKey],
      );
      expect(items.map((item) => item.id)).toEqual(printed);
      expect(items.map((item) => item.displayNumber)).toEqual(
        printed.map((_, index) => String(index + 1)),
      );
      // A worked example still opens its own group: the pair moved as one card.
      const exampleHeads = lessonSection.blocks.filter(
        (block) =>
          block.kind === "text" &&
          block.semantic?.node?.kind === "exampleGroup",
      );
      expect(exampleHeads.length).toBeGreaterThan(0);
    }
  });

  it("refuses the reading check before the explanation, before writing anything", async () => {
    const [before] = await db.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM "textbook"`,
    );
    await expect(
      createQuickTextbook(
        db,
        actor,
        input({
          components: components({
            dialogue: true,
            dialogueCheck: true,
            concepts: true,
          }),
          componentOrder: order([
            "dialogueCheck",
            ...QUICK_CREATE_COMPONENT_GROUPS.section.filter(
              (key) => key !== "dialogueCheck",
            ),
          ] as QuickCreateComponentOrder["section"]),
        }),
        deps,
      ),
    ).rejects.toThrow();
    const [after] = await db.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM "textbook"`,
    );
    expect(after!.n).toBe(before!.n);
  });
});

describe("front and back order", () => {
  it("files the front matter and the indexes in the sent order; the contents stay first", async () => {
    const result = await createQuickTextbook(
      db,
      actor,
      input({
        components: components({
          learningGuide: true,
          learningPlan: true,
          questionLog: true,
          tableOfContents: true,
          conceptIndex: true,
          typeIndex: true,
          practice: true,
          concepts: true,
        }),
        componentOrder: order(undefined, {
          front: ["questionLog", "learningPlan", "learningGuide"],
          back: ["typeIndex", "conceptIndex"],
        }),
      }),
      deps,
    );
    const { sections } = await saved(result);
    const keys = sections.map((s) => s.templateKey);
    expect(keys.slice(0, 4)).toEqual([
      "auto-table-of-contents",
      "auto-question-log",
      "auto-learning-plan",
      "auto-learning-guide",
    ]);
    expect(keys.slice(-2)).toEqual(["auto-type-index", "auto-concept-index"]);
    // The contents list the indexes in the order they are printed.
    const contents = sections[0]!.blocks
      .flatMap((block) =>
        block.semantic?.node?.kind === "references"
          ? block.semantic.node.entries
          : [],
      )
      .map((entry) => entry.label);
    expect(contents.indexOf("유형 색인")).toBeLessThan(
      contents.indexOf("개념 색인"),
    );
    // The learning guide explains the activities in the order the book prints them.
    const guide = sections.find(
      (s) => s.templateKey === "auto-learning-guide",
    )!;
    const text =
      guide.blocks[0]!.kind === "text" ? guide.blocks[0]!.markdown : "";
    const at = (label: string) => text.indexOf(`**${label}**`);
    expect(at("질문 기록")).toBeGreaterThan(-1);
    expect(at("질문 기록")).toBeLessThan(at("학습 계획"));
    expect(at("개념 이해")).toBeGreaterThan(-1);
    expect(at("개념 이해")).toBeLessThan(at("유형 연습"));
  });

  it("keeps today's front order when no order is sent", async () => {
    const { sections } = await saved(
      await createQuickTextbook(
        db,
        actor,
        input({
          components: components({
            learningGuide: true,
            questionLog: true,
            conceptIndex: true,
            typeIndex: true,
            practice: true,
          }),
          includeConcepts: false,
        }),
        deps,
      ),
    );
    expect(sections.map((s) => s.templateKey)).toEqual([
      "auto-learning-guide",
      "auto-question-log",
      "auto-lesson",
      "auto-lesson",
      "auto-type-index",
    ]);
  });
});

describe("theme", () => {
  it("is saved with the book; a book without one has none", async () => {
    const theme = TEXTBOOK_THEME_PRESETS.mono.theme;
    const themed = await saved(
      await createQuickTextbook(
        db,
        actor,
        input({ components: components({ practice: true }), theme }),
        deps,
      ),
    );
    expect(themed.edition.config.theme).toEqual(theme);
    const plain = await saved(
      await createQuickTextbook(
        db,
        actor,
        input({ components: components({ practice: true }) }),
        deps,
      ),
    );
    expect(plain.edition.config).not.toHaveProperty("theme");
  });
});
