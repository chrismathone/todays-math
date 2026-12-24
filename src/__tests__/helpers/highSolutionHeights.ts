/**
 * 고등 차시 150문항의 별책(정답과 해설) 풀이가 한 항목씩 한 쪽에 드는지 운영 조판기로 잰다. DB · 명부를 부르지 않는다.
 *
 * - 문항은 `scripts/qa/high-items/draft-rows.ts` 와 같은 길(제품의 생성 → 채택 준비 → 저장할 행)로 만든다.
 * - 별책은 `renderSolutionsPdf` 가 만든다. 높이는 조판기가 측정 단계에서 제품 글꼴로 잰 값
 *   (`[data-solution-measure]`)을 그대로 읽는다 — 다른 자로 다시 재지 않는다.
 * - 한도는 조판기의 규칙과 같다. 본문 249mm(`render/solutions.ts` 의 `BODY_MM`)에서 차시 «· 계속» 머리의
 *   높이를 뺀 값이다. 이보다 높은 풀이는 어느 쪽에 놓여도 «별책 풀이 한 항목이 본문 한 쪽을 넘습니다»로 멈춘다.
 *
 * 번호는 검토의 번호(난도 → 형식 → 유형 → 생성 차례)다.
 */
import type { TextbookExchange } from "@/contracts/textbookExchange.contract";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import { highItemFamilies } from "@/lib/examStudy/families/high";
import {
  planTextbookChunks,
  renderSolutionsPdf,
  renderTextbookChunk,
} from "@/lib/textbook/render/server";
import {
  captureProblemSnapshot,
  type FrozenAsset,
} from "@/lib/textbook/snapshotFromProblem";
import {
  replay,
  storedOf,
} from "../../../scripts/qa/high-items/adoption/manifest";
import {
  fixtureUuid,
  SYNTHETIC_ORIGIN,
  textbookFixture,
} from "./textbookFixture";

/** `render/solutions.ts` 의 `BODY_MM` 과 같은 값(내보내지 않는 상수라 여기 적는다) */
const BODY_MM = 249;
const DIFFICULTIES = ["기본", "응용", "심화하", "심화중", "심화상"];
const FORMATS = ["객관식", "단답형", "서술형"];

type Row = ReturnType<typeof storedOf>;
type Measured = readonly (readonly [string, { height: number }])[];
export type SolutionHeight = { no: number; typeKey: string; mm: number };

/** draft-rows 와 같은 차례로 한 차시의 문항을 모두 만든다. */
async function lessonRows(lesson: string): Promise<Row[]> {
  const pool = highItemFamilies();
  const mine = pool.filter((f) => f.high.lesson === lesson);
  const rows: Row[] = [];
  for (const [format, list] of Map.groupBy(mine, (f) => f.formats[0]!)) {
    const ids = list.map((f) => f.id);
    const sizes = list.map((f) =>
      f.paramDomain.kind === "finite" ? f.paramDomain.size : 0,
    );
    for (let seed = 0; seed < Math.max(...sizes); seed++) {
      const { items } = await replay(
        ids,
        format as Parameters<typeof replay>[1],
        seed,
        pool,
      );
      for (const r of items.map(storedOf))
        if (!rows.some((x) => x.externalId === r.externalId)) rows.push(r);
    }
  }
  const at = new Map(rows.map((r, i) => [r, i]));
  const typeOf = (r: Row) => r.metadata?.typeKey ?? "";
  return [...rows].sort(
    (a, b) =>
      DIFFICULTIES.indexOf(a.difficulty) - DIFFICULTIES.indexOf(b.difficulty) ||
      FORMATS.indexOf(a.questionType ?? "") -
        FORMATS.indexOf(b.questionType ?? "") ||
      (typeOf(a) < typeOf(b) ? -1 : typeOf(a) > typeOf(b) ? 1 : 0) ||
      at.get(a)! - at.get(b)!,
  );
}

/** 한 차시의 별책 풀이 높이(mm)와 한도, 조판기가 멈춘 까닭(없으면 "") */
export async function lessonSolutionHeights(lesson: string): Promise<{
  count: number;
  limit: number;
  heights: SolutionHeight[];
  over: SolutionHeight[];
  error: string;
  /** 측정 순간 쪽에 실린 글꼴(«이름 굵기») */
  fonts: string[];
  /** 측정 상자의 계산된 font-family */
  probeFont: string;
}> {
  const rows = await lessonRows(lesson);
  const exchange: TextbookExchange = textbookFixture(1, 1);
  exchange.config.schoolLevel = "high";
  exchange.config.grade = 1;
  exchange.config.semester = 1;
  exchange.config.title = `${lesson} 별책 높이`;
  exchange.config.pageBudget.tolerance = 500;
  const first = exchange.units[0]!;
  exchange.units = [];
  exchange.snapshots = [];
  exchange.items = [];
  exchange.qrTargets = [];
  const assets = new Map<string, FrozenAsset>();
  // 한 단원에 스무 문항씩 — 학생용 조판의 한 묶음을 작게 둔다.
  const PER = 20;
  for (const [n, r] of rows.entries()) {
    const captured = await captureProblemSnapshot(
      {
        id: fixtureUuid(n + 1000),
        problemCode: `R${String(n + 1).padStart(4, "0")}`,
        unitId: fixtureUuid(3),
        familyKey: r.familyKey,
        difficulty: r.difficulty,
        problemType: r.problemType,
        questionType: r.questionType,
        content: r.content,
        answer: r.answer,
        solution: r.solution,
        figureSvg: r.figureSvg,
        figureUrls: [],
        figureDims: [],
        figureSourceMm: [],
        choiceFigureIndex: [],
        score: null,
        updatedAt: "2026-12-25T00:00:00.000Z",
        unitGrade: "공통수학1",
        unitChapter: "공통수학1",
        unitSection: r.section,
      },
      async () => null,
    );
    if (!captured.ok) throw new Error(`${r.externalId}: ${captured.reason}`);
    const { assets: figures, ...snapshot } = captured.snapshot;
    for (const a of figures) assets.set(a.assetId, a);
    const index = Math.floor(n / PER);
    const sectionKey = `s${index}`;
    if (n % PER === 0)
      exchange.units.push({
        ...first,
        unitKey: `unit-${index}`,
        title: `측정 ${index + 1}`,
        sections: [
          {
            sectionKey,
            title: `측정 ${index + 1}`,
            templateKey: "practice",
            startPolicy: index ? "continue" : "even-left",
            blocks: [],
          },
        ],
      });
    const unit = exchange.units[index]!;
    exchange.snapshots.push({
      ...snapshot,
      snapshotId: `snapshot-${n}`,
      capturedAt: "2026-12-25T00:00:00.000Z",
    } as TextbookExchange["snapshots"][number]);
    exchange.items.push({
      itemId: `item-${n}`,
      editionId: exchange.edition.editionId,
      snapshotId: `snapshot-${n}`,
      linkStatus: "linked",
      sourceTestId: null,
      sourceTestProblemId: null,
      unitKey: unit.unitKey,
      sectionKey,
      learningStage: "basic",
      displayNumber: String(n + 1).padStart(3, "0"),
      orderIndex: n,
      layout: {
        columnSpan: 1,
        minWorkLines: 4,
        preferredWorkLines: 6,
        maxWorkLines: 8,
        keepTogether: true,
      },
      qrTargetId: `qr-${n}`,
    });
    const slug = `synthetic_target_${String(n).padStart(8, "0")}`;
    exchange.qrTargets.push({
      qrTargetId: `qr-${n}`,
      editionId: exchange.edition.editionId,
      itemId: `item-${n}`,
      slug,
      url: `${SYNTHETIC_ORIGIN}/q/${slug}`,
    });
    unit.sections[0]!.blocks.push({
      blockId: `block-${n}`,
      kind: "problem",
      itemId: `item-${n}`,
      semantic: { activity: "practice", title: "유형 연습" },
    });
  }
  exchange.assets = [...assets.values()].map((a) => ({
    assetId: a.assetId,
    packagePath: `assets/${a.assetId}.svg`,
    mimeType: a.mimeType,
    sha256: a.assetId,
    widthPx: a.widthPx,
    heightPx: a.heightPx,
  }));
  const readAsset = async (assetId: string) => assets.get(assetId)!.bytes;

  const real = await launchExportBrowser();
  // 조판기가 측정 단계에서 읽은 값을 그대로 받아 둔다. 그 순간 쪽에 실린 글꼴과 측정 상자의 글꼴도 같이 —
  // 대체 글꼴로 잰 높이는 운영의 높이가 아니다.
  let measured: Measured = [];
  let fonts: string[] = [];
  let probeFont = "";
  const browser = new Proxy(real, {
    get(target, prop) {
      if (prop === "newPage")
        return async () => {
          const page = await target.newPage();
          const original = page.$$eval.bind(page) as (
            selector: string,
            ...rest: unknown[]
          ) => Promise<unknown>;
          Object.assign(page, {
            $$eval: async (selector: string, ...rest: unknown[]) => {
              const out = await original(selector, ...rest);
              if (selector === "[data-solution-measure]") {
                measured = out as Measured;
                [fonts, probeFont] = await page.evaluate(
                  (): [string[], string] => [
                    [...document.fonts]
                      .filter((f) => f.status === "loaded")
                      .map(
                        (f) => `${f.family.replace(/["']/g, "")} ${f.weight}`,
                      ),
                    getComputedStyle(
                      document.querySelector("[data-solution-measure]")!,
                    ).fontFamily,
                  ],
                );
              }
              return out;
            },
          });
          return page;
        };
      const value = Reflect.get(target, prop);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  try {
    const chunks: (Awaited<ReturnType<typeof renderTextbookChunk>> & {
      sectionIndices: number[];
    })[] = [];
    let next = 1;
    for (const sectionIndices of planTextbookChunks(exchange, 2, {
      draftPageFlow: false,
    })) {
      const chunk = await renderTextbookChunk({
        exchange,
        officialOrigin: SYNTHETIC_ORIGIN,
        readAsset,
        sectionIndices,
        firstPhysicalPageIndex: next,
        variant: "student",
        browser,
      });
      next = chunk.nextPhysicalPageIndex;
      chunks.push({ ...chunk, sectionIndices });
    }
    exchange.pageMap = chunks.flatMap((c) => c.pageMap);
    let error = "";
    try {
      await renderSolutionsPdf({
        exchange,
        readAsset,
        studentChunks: chunks,
        browser,
        previewOnly: true,
      });
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
    const byKey = new Map(measured);
    const continued = [...byKey.entries()]
      .filter(([key]) => key.startsWith("continued-"))
      .map(([, v]) => v.height);
    if (!continued.length)
      throw new Error(`측정 값을 받지 못했습니다. ${error}`);
    const limit = BODY_MM - Math.max(...continued);
    const wide = [...byKey.entries()]
      .filter(([key]) => /^w-\d+$/.test(key))
      .sort((a, b) => Number(a[0].slice(2)) - Number(b[0].slice(2)));
    if (wide.length !== rows.length)
      throw new Error(`측정 ${wide.length} ≠ 문항 ${rows.length}`);
    const heights = wide.map(([, v], i) => ({
      no: i + 1,
      typeKey: rows[i]!.metadata?.typeKey ?? "",
      mm: Math.round(v.height * 10) / 10,
    }));
    return {
      count: rows.length,
      limit: Math.round(limit * 10) / 10,
      heights,
      over: heights.filter((h) => h.mm > limit),
      error,
      fonts: [...new Set(fonts)].sort(),
      probeFont,
    };
  } finally {
    await real.close();
  }
}
