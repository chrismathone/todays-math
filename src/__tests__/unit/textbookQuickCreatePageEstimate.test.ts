// @vitest-environment node
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import {
  DEFAULT_QUICK_CREATE_COMPONENTS,
  RECOMMENDED_QUICK_CREATE_COMPONENTS,
  type QuickCreateComponents,
  type QuickCreateInput,
} from "@/contracts/textbookQuickCreate.contract";
import {
  estimateQuickCreatePages,
  pageCountLabel,
  QUICK_CREATE_PAGE_RATES,
  QUICK_CREATE_PROBLEM_STAGES,
  quickCreateStageQuota,
} from "@/lib/textbook/quickCreateEstimate";
import { enabledProblemStages } from "@/lib/textbook/server/quickCreate/problemStages";

/**
 * 구성 확인의 «대략 N쪽» — 어림 규칙과, 그 표가 제품 조판기의 측정에서 왔다는 것.
 */
const allOff = Object.fromEntries(
  Object.keys(DEFAULT_QUICK_CREATE_COMPONENTS).map((key) => [key, false]),
) as QuickCreateComponents;
const on = (keys: Partial<QuickCreateComponents>) => ({ ...allOff, ...keys });

describe("page estimate", () => {
  it("splits a lesson's problems as the server does", () => {
    expect([
      ...quickCreateStageQuota(on({ practice: true, workedExamples: true }), 8),
    ]).toEqual([
      ["workedExamples", 4],
      ["practice", 4],
    ]);
    // A worked example prints in pairs: one problem is borrowed from the first stage with more.
    expect([
      ...quickCreateStageQuota(
        on({
          basicCheck: true,
          workedExamples: true,
          practice: true,
          review: true,
          written: true,
        }),
        6,
      ),
    ]).toEqual([
      ["basicCheck", 1],
      ["workedExamples", 2],
      ["practice", 1],
      ["review", 1],
      ["written", 1],
    ]);
    const every = Object.fromEntries(
      Object.keys(allOff).map((key) => [key, true]),
    ) as QuickCreateComponents;
    expect(QUICK_CREATE_PROBLEM_STAGES).toEqual(
      enabledProblemStages(every).map((stage) => stage.activity),
    );
  });

  it("adds book, unit and lesson pages into one rounded total", () => {
    const estimate = estimateQuickCreatePages({
      components: RECOMMENDED_QUICK_CREATE_COMPONENTS,
      lessons: 6,
      units: 2,
      problemCount: 8,
    });
    const rates = QUICK_CREATE_PAGE_RATES;
    // Each problem stage opens its own page: four problems take at least one.
    const perLesson =
      rates.perLesson.dialogue +
      rates.perLesson.concepts +
      rates.perLesson.clozeRecall +
      rates.perLesson.sentenceRecall +
      rates.perLesson.conceptStudy +
      Math.max(1, 4 * rates.perProblem.workedExamples) +
      Math.max(1, 4 * rates.perProblem.practice);
    expect(estimate.total).toBe(
      Math.round(
        rates.perBook.cover +
          rates.perBook.tableOfContents +
          rates.perBook.learningGuide +
          2 * rates.perUnit.unitIntro +
          6 * perLesson,
      ),
    );
    expect(estimate.pagesOf.practice).toBe(1);
    expect(
      estimateQuickCreatePages({
        components: on({ practice: true }),
        lessons: 1,
        units: 1,
        problemCount: 24,
      }).pagesOf.practice,
    ).toBe(24 * rates.perProblem.practice);
    expect(estimate.pagesOf.rest).toBeUndefined();
    expect(pageCountLabel(0.2)).toBe("×1");
    expect(pageCountLabel(3.6)).toBe("×4");
    expect(pageCountLabel(undefined)).toBe("");
  });
});

/**
 * TEXTBOOK_ESTIMATE_MEASURE=1 — 구성 확인의 마른 실행을 제품 조판기로 나눠 구성마다 쪽을 센다(Chromium).
 * 표(`QUICK_CREATE_PAGE_RATES`)가 이 측정과 크게 어긋나면 운다. 숫자는 표준 출력으로 남긴다.
 */
const measure = process.env.TEXTBOOK_ESTIMATE_MEASURE === "1";
describe.skipIf(!measure)("measured on the product typesetter", () => {
  type Db = import("../helpers/textbookPglite").Db;
  let pg: Db;
  let db: import("@/lib/textbook/server/sql").TextbookDb;
  let actor: import("@/lib/textbook/access").TextbookActor;
  let browser: Awaited<
    ReturnType<typeof import("@/lib/export/pdfServer").launchExportBrowser>
  >;
  const ids = new Map<string, string>();
  const LESSONS = [
    { grade: "초4", schoolLevel: "elementary" as const, number: 4 },
    { grade: "중1", schoolLevel: "middle" as const, number: 1 },
    { grade: "중2", schoolLevel: "middle" as const, number: 2 },
  ];
  const semesterOf = async (unit: (typeof CURRICULUM_UNITS)[number]) =>
    (await import("@/lib/textbook/server/quickCreate")).quickCreateSemester(
      unit,
    );

  beforeAll(async () => {
    const { openTextbookDb, sqlNow } =
      await import("../helpers/textbookPglite");
    const { insertTeacher, pgliteTextbookDb } =
      await import("../helpers/textbookServerWorld");
    const { launchExportBrowser } = await import("@/lib/export/pdfServer");
    pg = await openTextbookDb();
    db = pgliteTextbookDb(pg);
    actor = await insertTeacher(pg);
    let index = 0;
    for (const { grade } of LESSONS)
      for (const unit of CURRICULUM_UNITS.filter((u) => u.grade === grade)) {
        const id = randomUUID();
        ids.set(`${unit.grade}::${unit.chapter}::${unit.section}`, id);
        await pg.query(
          `INSERT INTO "unit" ("id","grade","chapter","section","order_index","problem_code_prefix") VALUES ($1,$2,$3,$4,$5,$6)`,
          [
            id,
            unit.grade,
            unit.chapter,
            unit.section,
            unit.orderIndex,
            `J3${String(1000 + index++)}`,
          ],
        );
      }
    for (const { grade } of LESSONS) {
      const first = await firstLesson(grade);
      for (let n = 0; n < 24; n++)
        await pg.query(
          `INSERT INTO "problem" ("id","unit_id","source","difficulty","problem_type","question_type","content","answer","solution",
             "family_key","review_status","direct_use_allowed","pool","updated_at")
           VALUES ($1,$2,'manual','기본'::"difficulty",'계산',$3,$4,$5,$6,COALESCE($7, 'mid:fixture-' || gen_random_uuid()::text),'approved'::"review_status",true,'shared',$8)`,
          [
            randomUUID(),
            ids.get(`${first.grade}::${first.chapter}::${first.section}`)!,
            n % 3 === 2 ? "단답형" : "객관식",
            n % 3 === 2
              ? `어떤 수에 $${12 + n}$ 을 더했더니 $${40 + n}$ 이 되었습니다. 어떤 수를 구하시오.`
              : `다음 중 옳은 것을 고르시오. (${n + 1})\n\n① $${n + 2} + 3 = ${n + 5}$ ② $${n + 3} \\times 2 = ${2 * n + 7}$ ③ $${n + 9} - 4 = ${n + 4}$ ④ $${2 * n} \\div 2 = ${n + 1}$ ⑤ $${n} + 0 = ${n + 1}$`,
            n % 3 === 2 ? String(28) : "①",
            `식을 하나씩 계산해 본다. $${n + 2} + 3 = ${n + 5}$ 이므로 ①이 옳다.`,
            n < 12 ? `mid:estimate-${grade}-${n % 4}` : null,
            sqlNow(),
          ],
        );
      // Descriptive rows: the written and reasoning stages take only these.
      for (let n = 0; n < 12; n++)
        await pg.query(
          `INSERT INTO "problem" ("id","unit_id","source","difficulty","problem_type","question_type","content","answer","solution",
             "review_status","direct_use_allowed","pool","updated_at","family_key")
           VALUES ($1,$2,'manual','기본'::"difficulty",'활용','서술형',$3,$4,$5,'approved'::"review_status",true,'shared',$6,'mid:fixture-' || gen_random_uuid()::text)`,
          [
            randomUUID(),
            ids.get(`${first.grade}::${first.chapter}::${first.section}`)!,
            `$${n + 6}$ 과 $${n + 9}$ 중 더 큰 수를 고르고, 그렇게 생각한 까닭을 설명하시오. (${n + 1})`,
            `$${n + 9}$`,
            `두 수의 차를 구하면 $${n + 9} - ${n + 6} = 3$ 이 양수이므로 $${n + 9}$ 이 더 크다.`,
            sqlNow(),
          ],
        );
    }
    browser = await launchExportBrowser();
  }, 300_000);
  afterAll(async () => {
    await browser?.close();
    await pg?.close();
  });

  async function firstLesson(grade: string) {
    for (const unit of CURRICULUM_UNITS.filter((u) => u.grade === grade))
      if ((await semesterOf(unit)) === 1) return unit;
    throw new Error(grade);
  }

  /** Pages each component fills in one dry-run book: every page split by its blocks' heights. */
  async function pagesByComponent(
    lesson: (typeof LESSONS)[number],
    components: QuickCreateComponents,
  ): Promise<Map<string, number>> {
    const { previewQuickCreateLesson } =
      await import("@/lib/textbook/server/quickCreate/preview");
    const { quickCreatePreviewModel } =
      await import("@/lib/textbook/quickCreatePreviewHtml");
    const { renderTextbookChunk } =
      await import("@/lib/textbook/render/server");
    const unit = await firstLesson(lesson.grade);
    const id = ids.get(`${unit.grade}::${unit.chapter}::${unit.section}`)!;
    const input: QuickCreateInput = {
      requestId: randomUUID(),
      schoolLevel: lesson.schoolLevel,
      grade: lesson.number,
      semester: 1,
      startUnitId: id,
      endUnitId: id,
      difficulty: "standard",
      problemCountPerUnit: 8,
      includeConcepts: true,
      components,
    };
    const preview = await previewQuickCreateLesson(db, actor, input, {
      loadFigure: async () => null,
    });
    const bytes = new Map<string, Uint8Array>();
    for (const [assetId, url] of Object.entries(preview.assetUrls))
      bytes.set(
        assetId,
        url.startsWith("data:")
          ? new Uint8Array(
              Buffer.from(url.slice(url.indexOf(",") + 1), "base64"),
            )
          : new Uint8Array(
              await readFile(path.join(process.cwd(), "public", url.slice(1))),
            ),
      );
    const { owners } = quickCreatePreviewModel(preview);
    const count = preview.exchange.units.flatMap((u) => u.sections).length;
    const printed = [];
    let next = 1;
    for (let start = 0; start < count; start += 8) {
      const chunk = await renderTextbookChunk({
        exchange: preview.exchange,
        readAsset: async (assetId) => bytes.get(assetId)!,
        officialOrigin: "https://estimate.invalid",
        sectionIndices: Array.from(
          { length: Math.min(8, count - start) },
          (_, i) => start + i,
        ),
        firstPhysicalPageIndex: next,
        variant: "student",
        browser,
        mode: "draft",
        draftPageFlow: false,
        maxPages: 200,
      });
      printed.push(...chunk.pages);
      next = chunk.nextPhysicalPageIndex;
    }
    const pages = new Map<string, number>();
    for (const page of printed) {
      if (page.kind === "cover") {
        pages.set("cover", (pages.get("cover") ?? 0) + 1);
        continue;
      }
      const heights = new Map<string, number>();
      for (const block of page.blocks) {
        const owner = owners.get(block.blockId) ?? "?";
        heights.set(owner, (heights.get(owner) ?? 0) + block.heightMm);
      }
      const sum = [...heights.values()].reduce((a, b) => a + b, 0);
      for (const [owner, height] of heights)
        pages.set(owner, (pages.get(owner) ?? 0) + (sum ? height / sum : 0));
    }
    return pages;
  }

  it("matches the rates within a page or a third", async () => {
    const content = Object.fromEntries(
      Object.keys(allOff).map((key) => [
        key,
        !(QUICK_CREATE_PROBLEM_STAGES as readonly string[]).includes(key),
      ]),
    ) as QuickCreateComponents;
    const measured = new Map<string, number[]>();
    const add = (key: string, value: number) =>
      measured.set(key, [...(measured.get(key) ?? []), value]);
    for (const lesson of LESSONS) {
      for (const [key, pages] of await pagesByComponent(lesson, {
        ...content,
        practice: true,
      }))
        add(key, key === "practice" ? pages / 8 : pages);
      for (const stage of QUICK_CREATE_PROBLEM_STAGES.filter(
        (key) => key !== "practice",
      )) {
        const pages = await pagesByComponent(lesson, on({ [stage]: true }));
        add(stage, (pages.get(stage) ?? 0) / 8);
      }
    }
    const average = Object.fromEntries(
      [...measured].map(([key, values]) => [
        key,
        Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100) /
          100,
      ]),
    );
    console.log(
      `[estimate] measured pages ${JSON.stringify(average, null, 1)}`,
    );
    const rates: Record<string, number> = {
      ...QUICK_CREATE_PAGE_RATES.perBook,
      ...QUICK_CREATE_PAGE_RATES.perUnit,
      ...QUICK_CREATE_PAGE_RATES.perLesson,
      ...QUICK_CREATE_PAGE_RATES.perProblem,
    };
    for (const [key, rate] of Object.entries(rates)) {
      const value = average[key];
      // Every rate is measured: a stage that got no problems would read as zero pages.
      expect(value, key).toBeGreaterThan(0);
      const problem = key in QUICK_CREATE_PAGE_RATES.perProblem;
      expect(Math.abs(rate - value), key).toBeLessThanOrEqual(
        problem ? Math.max(0.08, value / 3) : Math.max(0.6, value / 3),
      );
    }
  }, 900_000);
});
