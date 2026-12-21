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
import { quickCreatePreviewSchema } from "@/contracts/textbookQuickCreatePreview.contract";
import {
  createQuickTextbook,
  quickCreateSemester,
} from "@/lib/textbook/server/quickCreate";
import { assembleExchange } from "@/lib/textbook/server/exchange";
import {
  previewConceptFormatReady,
  previewQuickCreateLesson,
  previewQuickCreateLessonReadOnly,
  refuseWrites,
} from "@/lib/textbook/server/quickCreate/preview";
import { quickCreatePreviewHtml } from "@/lib/textbook/quickCreatePreviewHtml";
import { createTextbookRenderModel } from "@/lib/textbook/render/model";
import { quickCreateLectureQrBlocks } from "@/lib/textbook/server/quickCreate/lectureQrs";
import type { TextbookActor } from "@/lib/textbook/access";
import type { TextbookDb, TextbookSql } from "@/lib/textbook/server/sql";
import { getTextbookCharacter } from "@/lib/textbook/characters";
import { openTextbookDb, type Db } from "../helpers/textbookPglite";
import {
  insertBankProblem,
  insertTeacher,
  pgliteTextbookDb,
  tinySvg,
} from "../helpers/textbookServerWorld";

/**
 * 크게 보기의 마른 실행: 범위의 첫 소단원 하나를 지금 조립 그대로 만들되 한 줄도 쓰지 않는다.
 */
let pg: Db, db: TextbookDb, actor: TextbookActor;
const ids = new Map<string, string>();
const seedKey = (u: { grade: string; chapter: string; section: string }) =>
  `${u.grade}::${u.chapter}::${u.section}`;
const m1 = CURRICULUM_UNITS.filter(
  (u) => u.grade === "중1" && quickCreateSemester(u) === 1,
);
// 문항 그림은 SVG — 스캔(래스터) 그림 문항은 출제에 열 수 없어(DB CHECK problem_raster_figure_locked) 열린 은행 문항에 PNG 를 달지 않는다
const figure = tinySvg(30, 40, "figure");
const allOff = Object.fromEntries(
  Object.keys(DEFAULT_QUICK_CREATE_COMPONENTS).map((key) => [key, false]),
) as QuickCreateComponents;
const components = (on: Partial<QuickCreateComponents>) => ({
  ...allOff,
  ...on,
});
const input = (
  overrides: Partial<QuickCreateInput> = {},
): QuickCreateInput => ({
  requestId: randomUUID(),
  schoolLevel: "middle",
  grade: 1,
  semester: 1,
  startUnitId: ids.get(seedKey(m1[0]!))!,
  endUnitId: ids.get(seedKey(m1[3]!))!,
  difficulty: "standard",
  problemCountPerUnit: 4,
  includeConcepts: true,
  cast: {
    teacherId: "teacher-f2",
    student1Id: "student-f3",
    student2Id: "student-m2",
  },
  components: components({
    cover: true,
    tableOfContents: true,
    learningGuide: true,
    unitIntro: true,
    dialogue: true,
    concepts: true,
    clozeRecall: true,
    dialogueCheck: true,
    practice: true,
    rest: true,
    conceptIndex: true,
  }),
  ...overrides,
});
/** Reads go to the test database; any write fails the dry run. */
const readOnly = (sql: TextbookSql): TextbookSql => ({
  query: (text, params) => {
    if (
      /^\s*(insert|update|delete|create|alter|drop)\b/i.test(text) ||
      /\bfor\s+(update|share)\b/i.test(text)
    )
      throw new Error(`write in a dry run: ${text.slice(0, 60)}`);
    return sql.query(text, params);
  },
  execute: (text) => {
    throw new Error(`write in a dry run: ${text.slice(0, 60)}`);
  },
});
const deps = { loadFigure: async () => figure };

beforeAll(async () => {
  pg = await openTextbookDb();
  db = pgliteTextbookDb(pg);
  actor = await insertTeacher(pg);
  for (const [index, unit] of CURRICULUM_UNITS.filter(
    (u) => u.grade === "중1",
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
  for (let n = 0; n < 5; n++)
    await insertBankProblem(pg, ids.get(seedKey(m1[0]!))!, {
      content: `다음 중 소수를 모두 고르면? (${n + 1})`,
      answer: "②, ④",
      solution: "약수가 1과 자기 자신뿐인 수를 고른다.",
      ...(n === 0
        ? {
            figureUrls: ["/figures-svg/preview.svg"],
            figureDims: [30, 40],
            figureSourceMm: [35],
          }
        : {}),
    });
}, 120_000);
afterAll(async () => {
  await pg.close();
});

async function counts() {
  const [row] = await db.query<Record<string, number>>(`SELECT
    (SELECT count(*)::int FROM "textbook") AS books, (SELECT count(*)::int FROM "textbook_edition") AS editions,
    (SELECT count(*)::int FROM "textbook_section") AS sections, (SELECT count(*)::int FROM "textbook_item") AS items,
    (SELECT count(*)::int FROM "textbook_request") AS requests, (SELECT count(*)::int FROM "textbook_problem_snapshot") AS snapshots,
    (SELECT count(*)::int FROM "textbook_asset") AS assets`);
  return row;
}

describe("previewQuickCreateLesson", () => {
  it("free recall uses the exact published lesson even without captured lecture questions", async () => {
    const lectureIds = [randomUUID(), randomUUID()];
    for (const [index, lectureId] of lectureIds.entries()) {
      await pg.query(
        `INSERT INTO "concept_lecture" ("id","unit_id","title","status","video_url","seconds","published_at","updated_at")
         VALUES ($1,$2,'개념 강의','published','https://www.youtube.com/watch?v=ABCDEFGHIJK',100,now(),now())`,
        [lectureId, ids.get(seedKey(m1[index]!))],
      );
    }
    const choice = input({
      insertLectureQr: true,
      components: components({ conceptBlankTest: true }),
    });
    const before = await counts();
    const preview = await previewQuickCreateLesson(
      readOnly(db),
      actor,
      choice,
      deps,
    );
    expect(await counts()).toEqual(before);
    expect(preview.exchange.config.insertLectureQr).toBe(true);
    expect(
      Object.values(preview.exchange.config.lectureQrBlocks ?? {}),
    ).toEqual([["J31000"]]);
    expect(
      quickCreatePreviewHtml(preview, "conceptBlankTest", undefined),
    ).toContain(
      'data-lecture-qr-url="https://today.aywa.co.kr/learn/l/J31000"',
    );
    const headings = (variant: "student" | "teacher" | "answers") =>
      createTextbookRenderModel(preview.exchange, variant).sections.flatMap(
        (section) =>
          section.blocks.flatMap((block) =>
            block.kind === "heading" && block.lectureQrUrl
              ? [block.lectureQrUrl]
              : [],
          ),
      );
    expect(headings("teacher")).toEqual(headings("student"));
    expect(headings("answers")).toEqual([]);

    const created = await createQuickTextbook(
      db,
      actor,
      {
        ...choice,
        endUnitId: choice.startUnitId,
      },
      deps,
    );
    const saved = await assembleExchange(db, created.book.draftEditionId!, {
      exportedAt: preview.exchange.exportedAt,
    });
    expect(saved.config.insertLectureQr).toBe(true);
    expect(Object.values(saved.config.lectureQrBlocks ?? {})).toEqual([
      ["J31000"],
    ]);

    const blockId = randomUUID();
    expect(
      await quickCreateLectureQrBlocks(db, [
        {
          blockId,
          exactUnitId: choice.startUnitId,
          lectureIds: [lectureIds[1]!, lectureIds[0]!, lectureIds[1]!],
        },
      ]),
    ).toEqual({ [blockId]: ["J31001", "J31000"] });

    const unmatched = await previewQuickCreateLesson(
      readOnly(db),
      actor,
      {
        ...choice,
        startUnitId: ids.get(seedKey(m1[2]!))!,
      },
      deps,
    );
    expect(
      quickCreatePreviewHtml(unmatched, "conceptBlankTest", undefined),
    ).not.toContain("data-lecture-qr-url");
  });

  it("assembles the first lesson of the range and writes nothing", async () => {
    const before = await counts();
    const preview = await previewQuickCreateLesson(
      readOnly(db),
      actor,
      input(),
      deps,
    );
    expect(await counts()).toEqual(before);
    expect(quickCreatePreviewSchema.parse(preview)).toEqual(preview);
    expect(preview.lesson).toEqual({
      unitTitle: m1[0]!.chapter,
      sectionTitle: m1[0]!.section,
    });
    const lessons = preview.exchange.units.flatMap((unit) =>
      // A long lesson is split into parts, as in the real book (`splitLargeAutomaticLesson`).
      unit.sections.filter((section) =>
        section.templateKey?.startsWith("auto-lesson"),
      ),
    );
    expect([...new Set(lessons.map((section) => section.title))]).toEqual([
      m1[0]!.section,
    ]);
    const activities = new Set(
      preview.exchange.units.flatMap((unit) =>
        unit.sections.flatMap((section) =>
          section.blocks.map((block) => block.semantic?.activity),
        ),
      ),
    );
    for (const key of [
      "learningGuide",
      "unitIntro",
      "dialogue",
      "concepts",
      "clozeRecall",
      "dialogueCheck",
      "practice",
      "rest",
      "conceptIndex",
    ])
      expect(activities).toContain(key);
    expect(preview.exchange.items.length).toBeGreaterThan(0);
    expect(preview.conceptFormatReady).toBe(true);
  });

  it("runs in a read-only transaction that the database also guards", async () => {
    const before = await counts();
    const preview = await previewQuickCreateLessonReadOnly(
      db,
      actor,
      input(),
      deps,
    );
    expect(preview.lesson.sectionTitle).toBe(m1[0]!.section);
    expect(await counts()).toEqual(before);
    const guarded = refuseWrites(db);
    await expect(guarded.execute(`DELETE FROM "textbook"`)).rejects.toThrow(
      "저장하지 않습니다",
    );
    await expect(
      guarded.query(`INSERT INTO "textbook" DEFAULT VALUES RETURNING 1`),
    ).rejects.toThrow("저장하지 않습니다");
    await expect(
      guarded.query(`SELECT 1 FROM "unit" FOR UPDATE`),
    ).rejects.toThrow("저장하지 않습니다");
    await expect(
      db.transaction(async (tx) => {
        await tx.execute("SET TRANSACTION READ ONLY");
        await tx.execute(`DELETE FROM "textbook_request"`);
      }),
    ).rejects.toThrow();
  });

  it("draws the chosen cast from the bundled portraits and the figures inline", async () => {
    const preview = await previewQuickCreateLesson(
      readOnly(db),
      actor,
      input(),
      deps,
    );
    for (const asset of preview.exchange.assets)
      expect(preview.assetUrls[asset.assetId]).toBeDefined();
    const urls = Object.values(preview.assetUrls);
    for (const id of ["teacher-f2", "student-f3", "student-m2"])
      expect(urls).toContain(getTextbookCharacter(id)!.src);
    expect(
      urls.some((url) => url.startsWith("data:image/svg+xml;base64,")),
    ).toBe(true);
    expect(urls.some((url) => url.startsWith("/textbook/illustrations/"))).toBe(
      true,
    );
  });

  it("follows the chosen order and keeps the chosen colours in the book's settings", async () => {
    const order: QuickCreateComponentOrder = {
      front: [...QUICK_CREATE_COMPONENT_GROUPS.front],
      section: [
        "practice",
        ...QUICK_CREATE_COMPONENT_GROUPS.section.filter(
          (key) => key !== "practice",
        ),
      ],
      unitEnd: ["rest"],
      back: ["conceptIndex", "typeIndex"],
    };
    const theme = TEXTBOOK_THEME_PRESETS.ocean.theme;
    const preview = await previewQuickCreateLesson(
      readOnly(db),
      actor,
      input({ componentOrder: order, theme }),
      deps,
    );
    const lesson = preview.exchange.units
      .flatMap((unit) => unit.sections)
      .find((section) => section.templateKey?.startsWith("auto-lesson"))!;
    expect(lesson.blocks[0]!.semantic?.activity).toBe("practice");
    expect(preview.exchange.config.theme).toEqual(theme);
  });

  it("says the chosen format's manuscript is not ready when it is not the dialogue", async () => {
    // The formats lane adds `conceptFormat` to the request; until this dry run builds those
    // manuscripts it draws today's one and says so («새 원고 준비 중»).
    const ready = await previewQuickCreateLesson(
      readOnly(db),
      actor,
      input(),
      deps,
    );
    expect(ready.conceptFormatReady).toBe(true);
    expect(previewConceptFormatReady(input())).toBe(true);
    expect(
      previewConceptFormatReady({ ...input(), conceptFormat: "dialogue" }),
    ).toBe(true);
    expect(
      previewConceptFormatReady({ ...input(), conceptFormat: "lecture" }),
    ).toBe(false);
    expect(
      previewConceptFormatReady({ ...input(), conceptFormat: "book" }),
    ).toBe(false);
  });

  it("is drawn by the product renderer, one card at a time, in the chosen colours", async () => {
    const theme = TEXTBOOK_THEME_PRESETS.mono.theme;
    const preview = await previewQuickCreateLesson(
      readOnly(db),
      actor,
      input({ theme }),
      deps,
    );
    const dialogue = quickCreatePreviewHtml(preview, "dialogue", theme);
    expect(dialogue).toMatch(
      /^<main class="tb-measure" data-tb-theme="accent" style="[^"]*--tb-board-bg:#333333/,
    );
    expect(dialogue).toContain("tb-dialogue-atlas");
    expect(dialogue).toContain(getTextbookCharacter("teacher-f2")!.src);
    expect(dialogue).not.toContain("tb-problem");
    const practice = quickCreatePreviewHtml(preview, "practice", theme);
    expect(practice).toContain("tb-problem");
    expect(practice).toContain("다음 중 소수를 모두 고르면?");
    expect(practice).not.toContain("tb-dialogue-atlas");
    // Answers never reach the student page.
    expect(practice).not.toContain("약수가 1과 자기 자신뿐인 수를 고른다.");
    expect(quickCreatePreviewHtml(preview, "written", theme)).toBe("");
    // 지점이 없는 계정 — 학원 이름이 기본이라 워터마크 변수를 달지 않는다
    expect(practice).not.toContain("--tb-academy-mark");
    // 판본에 얼린 다른 이름이면 쪽 뿌리와 같은 워터마크 변수를 단다
    const named = {
      ...preview,
      exchange: {
        ...preview.exchange,
        config: {
          ...preview.exchange.config,
          academy: { name: "모멘텀 수학", latin: "MOMENTUM" },
        },
      },
    };
    expect(quickCreatePreviewHtml(named, "practice", theme)).toMatch(
      /^<main class="tb-measure"[^>]* style="[^"]*--tb-academy-mark:&quot;MOMENTUM&quot;;--tb-academy-mark-size:min\(38pt, calc\(\(100cqi - 40px\) \/ [0-9.]+\)\);--tb-academy-container:inline-size"/,
    );
  });

  /**
   * The screen check's fixture (`scripts/qa/check-quick-create-review.mjs`): a real dry run of the
   * recommended book on this test database, written to the path in `TEXTBOOK_PREVIEW_DUMP`. Only
   * when asked — it adds rows that the tests above do not expect.
   */
  it.runIf(Boolean(process.env.TEXTBOOK_PREVIEW_DUMP))(
    "dumps a recommended-book preview for the screen check",
    async () => {
      const { writeFile } = await import("node:fs/promises");
      const { sqlNow } = await import("../helpers/textbookPglite");
      const { RECOMMENDED_QUICK_CREATE_COMPONENTS } =
        await import("@/contracts/textbookQuickCreate.contract");
      const unit = ids.get(seedKey(m1[0]!))!;
      // The placeholder rows above (and their fake PNG) step aside for readable problems.
      await pg.query(
        `UPDATE "problem" SET "direct_use_allowed" = false WHERE "content" LIKE '다음 중 소수를 모두 고르면? (%'`,
      );
      const rows: [string, string, string, string][] = [
        [
          "객관식",
          "다음 중 소수인 것을 모두 고르면?\n\n① $1$ ② $2$ ③ $9$ ④ $13$ ⑤ $21$",
          "②, ④",
          "약수가 2개인 수를 고른다.",
        ],
        [
          "단답형",
          "$2\\times2\\times3\\times3\\times3$ 을 거듭제곱을 사용하여 나타내시오.",
          "$2^2\\times3^3$",
          "같은 수의 곱을 거듭제곱으로 쓴다.",
        ],
        [
          "단답형",
          "$60$ 을 소인수분해하시오.",
          "$2^2\\times3\\times5$",
          "작은 소수부터 차례로 나눈다.",
        ],
        [
          "단답형",
          "$3^a=81$ 일 때, 자연수 $a$ 의 값을 구하시오.",
          "$4$",
          "$81=3^4$ 이다.",
        ],
        [
          "객관식",
          "다음 중 합성수가 아닌 것은?\n\n① $4$ ② $15$ ③ $23$ ④ $27$ ⑤ $49$",
          "③",
          "$23$ 의 약수는 $1, 23$ 뿐이다.",
        ],
        [
          "단답형",
          "$1$ 부터 $20$ 까지의 자연수 중 소수의 개수를 구하시오.",
          "$8$",
          "$2, 3, 5, 7, 11, 13, 17, 19$",
        ],
        [
          "서술형",
          "$1$ 은 소수도 합성수도 아닙니다. 그 까닭을 소수와 합성수의 뜻을 사용하여 설명하시오.",
          "약수가 1개뿐이다.",
          "소수는 약수가 2개, 합성수는 3개 이상이다.",
        ],
        [
          "서술형",
          "$2$ 를 뺀 소수는 모두 홀수입니다. 그 까닭을 설명하시오.",
          "짝수는 2를 약수로 가진다.",
          "2보다 큰 짝수는 약수가 3개 이상이다.",
        ],
      ];
      for (const [n, [type, content, answer, solution]] of [
        ...rows,
        ...rows,
      ].entries())
        await pg.query(
          `INSERT INTO "problem" ("id","unit_id","source","difficulty","problem_type","question_type","content","answer","solution",
             "review_status","direct_use_allowed","pool","updated_at","family_key")
           VALUES ($1,$2,'manual','기본'::"difficulty",$3,$4,$5,$6,$7,'approved'::"review_status",true,'shared',$8,'mid:fixture-' || gen_random_uuid()::text)`,
          [
            randomUUID(),
            unit,
            type === "서술형" ? "활용" : "계산",
            type,
            n < rows.length ? content : `${content} (${n})`,
            answer,
            solution,
            sqlNow(),
          ],
        );
      const preview = await previewQuickCreateLesson(
        readOnly(db),
        actor,
        input({
          endUnitId: ids.get(seedKey(m1.at(-1)!))!,
          problemCountPerUnit: 8,
          components: RECOMMENDED_QUICK_CREATE_COMPONENTS,
          cast: {
            teacherId: "teacher-f1",
            student1Id: "student-f1",
            student2Id: "student-m1",
          },
        }),
        deps,
      );
      expect(
        quickCreatePreviewHtml(
          preview,
          "practice",
          TEXTBOOK_THEME_PRESETS.basic.theme,
        ),
      ).toContain("tb-problem");
      await writeFile(
        process.env.TEXTBOOK_PREVIEW_DUMP!,
        JSON.stringify(preview),
      );
    },
  );
});
