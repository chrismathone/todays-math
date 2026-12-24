/**
 * 보기마다 그림인 객관식의 본보기(`src/__tests__/helpers/highChoiceFigureSample.ts` — 시험용 · 유형 목록 밖)를 제품의 길로
 * 만들고 학습지 지면에 그린다. DB 와 네트워크를 쓰지 않는다. 운영에 쓰지 않는다.
 *
 *   ① 만들기(생성 → 그림 렌더 → 채택 준비 = 저장할 행 그대로, 크기를 잰다):
 *        npx tsx --conditions=react-server scripts/qa/high-items/choice-figure-sample.tsx make <행.json>
 *   ② 지면(제품 조판 `ProblemContent` 를 학습지 지면 탐침에 넣어 찍고, 번호와 그림이 겹치지 않는지 잰다):
 *        npx tsx scripts/qa/high-items/choice-figure-sample.tsx paper <행.json> <지면.png>
 *
 * 두 걸음인 까닭: 생성 쪽은 `react-server` 조건이 있어야 서고, 지면 탐침의 `react-dom/server` 는 그 조건에서 서지 않는다.
 */
import { readFileSync, writeFileSync } from "node:fs";

type Made = {
  externalId: string;
  content: string;
  answer: string;
  solution: string;
  figureUrls: string[];
  choiceFigureIndex: number[];
  sizes: { svg: number[]; url: number[]; urls: number; row: number };
};

async function make(out: string) {
  const { highItemAdoptionRequestSchema } =
    await import("@/contracts/reasoningAdoption.contract");
  const { prepareHighAdoption, CHOICE_FIGURES_MAX_BYTES } =
    await import("@/lib/examStudy/adoptHigh");
  const { createHighItemFamily } =
    await import("@/lib/examStudy/families/high/family");
  const { generate } = await import("@/lib/examStudy/serve");
  const { choiceFigureSample, SAMPLE_LESSON } =
    await import("../../../src/__tests__/helpers/highChoiceFigureSample");
  const family = createHighItemFamily(SAMPLE_LESSON, choiceFigureSample());
  const current = await generate(
    new Request("http://localhost/high"),
    {
      course: family.course as "공통수학2",
      familyIds: [family.id],
      seed: 0,
      count: 1,
      format: "객관식",
      maxPerFamily: 1,
    } as never,
    [family],
  );
  if (current.questions.length !== 1)
    throw new Error(
      `생성 실패: ${JSON.stringify({ ...current, questions: undefined }).slice(0, 3000)}`,
    );
  const input = highItemAdoptionRequestSchema.parse({
    recipe: current.recipe,
    expectedDigest: current.digest,
    itemIds: current.questions.map((q) => q.id),
  });
  const [row] = prepareHighAdoption([family], input, current);
  const urls = row!.figureUrls!;
  const svg = urls.map((u) =>
    Buffer.byteLength(decodeURIComponent(u.slice(u.indexOf(",") + 1)), "utf8"),
  );
  const url = urls.map((u) => Buffer.byteLength(u, "utf8"));
  const total = url.reduce((a, b) => a + b, 0);
  const made: Made = {
    externalId: row!.externalId,
    content: row!.content,
    answer: row!.answer,
    solution: row!.solution,
    figureUrls: urls,
    choiceFigureIndex: row!.choiceFigureIndex!,
    sizes: {
      svg,
      url,
      urls: total,
      row:
        total +
        [row!.content, row!.answer, row!.solution].reduce(
          (n, t) => n + Buffer.byteLength(t, "utf8"),
          0,
        ),
    },
  };
  writeFileSync(out, JSON.stringify(made));
  console.log(
    JSON.stringify({
      answer: made.answer,
      choiceFigureIndex: made.choiceFigureIndex,
      ...made.sizes,
      limit: CHOICE_FIGURES_MAX_BYTES,
    }),
  );
  if (made.sizes.row > CHOICE_FIGURES_MAX_BYTES)
    throw new Error("문항 하나가 60KB 를 넘는다 — 멈춘다");
}

async function paper(file: string, png: string) {
  const { chromium } = await import("@playwright/test");
  const probe = await import("../paperProbe");
  const made = JSON.parse(readFileSync(file, "utf8")) as Made;
  const slot = probe.renderSlot(
    {
      id: made.externalId,
      content: made.content,
      figureUrls: made.figureUrls,
      choiceFigureIndex: made.choiceFigureIndex,
      figureSvg: null,
    },
    1,
  );
  const html = (
    await probe.paperDocument([probe.renderPage("first", [slot], 1)])
  ).replace("background:#c9c9c7", "background:#fff");
  const url = probe.writeProbe("choice-figure-sample.html", html);
  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 950, height: 1200 },
    deviceScaleFactor: 2,
  });
  try {
    await page.emulateMedia({ media: "print" });
    await page.goto(url, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    probe.assertPaperSane(await page.evaluate(probe.GUARD_SCRIPT));
    // 보기 칸마다: 번호(span)와 그림(img)의 상자가 겹치지 않는가 · 그림이 실제로 그려졌는가 · 칸의 폭.
    const cells = (await page.evaluate(() =>
      [...document.querySelectorAll("[data-choice-layout='3x2'] > div")].map(
        (cell) => {
          const mark = cell.querySelector("span")!.getBoundingClientRect();
          const img = cell.querySelector("img");
          const box = img?.getBoundingClientRect();
          return {
            mark: [mark.left, mark.top, mark.right, mark.bottom],
            img: box ? [box.left, box.top, box.right, box.bottom] : null,
            drawn: img ? img.complete && img.naturalWidth > 0 : false,
          };
        },
      ),
    )) as {
      mark: number[];
      img: number[] | null;
      drawn: boolean;
    }[];
    const overlaps = cells.filter(
      ({ mark: m, img: g }) =>
        g && m[0] < g[2] && g[0] < m[2] && m[1] < g[3] && g[1] < m[3],
    ).length;
    const item = page.locator(".problemItem").first();
    await item.screenshot({ path: png });
    console.log(
      JSON.stringify({
        cells: cells.length,
        drawn: cells.filter((c) => c.drawn).length,
        overlaps,
        widths: cells.map((c) => (c.img ? Math.round(c.img[2] - c.img[0]) : 0)),
        heights: cells.map((c) =>
          c.img ? Math.round(c.img[3] - c.img[1]) : 0,
        ),
        png,
      }),
    );
    if (cells.length !== 5 || overlaps || cells.some((c) => !c.drawn))
      process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

const [command, a, b] = process.argv.slice(2);
(command === "make" && a
  ? make(a)
  : command === "paper" && a && b
    ? paper(a, b)
    : Promise.reject(
        new Error("명령: make <행.json> · paper <행.json> <지면.png>"),
      )
).catch((e: unknown) => {
  console.error(e instanceof Error ? (e.stack ?? e.message) : e);
  process.exitCode = 1;
});
