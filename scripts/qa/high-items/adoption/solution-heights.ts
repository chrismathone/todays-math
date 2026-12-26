/**
 * 공개할 문항의 «정답과 해설» 별책 풀이 높이를 운영 조판기로 잰다. DB 에 붙지 않는다 · PDF 를 만들지 않는다.
 *
 *   npx tsx --conditions=react-server scripts/qa/high-items/adoption/solution-heights.ts \
 *     --edition x1|published --lessons HC10101,HC10102 --out <폴더> [--probe]
 *
 * 재는 길은 운영 그대로다: `renderSolutionsPdf({ previewOnly: true })` 가 스스로 여는 쪽(제품 글꼴 · 자원)에서
 * `[data-solution-measure]` 를 재고 `paginateSolutions` 로 넘긴다. 이 도구는 그 쪽의 `$$eval` 만 엿들어 잰 값을
 * 받아 둔다 — 높이 계산을 따로 짓지 않는다. 한 문항이 한 쪽을 넘으면 조판기가 «별책 풀이 한 항목이 본문 한 쪽을
 * 넘습니다»로 멈추는데, 잰 값은 그 전에 받는다. 넘는지는 `paginateSolutions` 와 같은 규칙으로 가른다:
 *   넓은 줄(줄이 넓거나 좁은 단에서 넘치거나 높이가 BODY_MM − 35 를 넘는 것)의 높이(w + 0.15)가
 *   새 쪽의 자리 BODY_MM − (계속 머리 + 0.15)를 넘으면 멈춘다(차시의 첫 줄은 머리 «heading»).
 *
 * 학생용 쪽은 조판하지 않는다. 별책은 학생용 쪽 번호만 참조하므로, 구획마다 쪽 하나에 블록을 운영의 폭 · 위
 * 자리(`blockWidthMm` · `textbookBodyTopMm`)로 놓은 참조를 만든다 — 별책 풀이의 «○쪽 ○번» 글자만 실제와 다르다.
 *
 * 재는 차례(총괄 지시): 서술형은 모두 잰다. 객관식 · 단답형은 해설이 긴 차례로 40문항씩 재어, 한 묶음의 가장 긴
 * 높이가 한도의 절반 아래인 것이 두 번 이어지면 멈추고 나머지는 «재지 않음»으로 적는다.
 * `--probe` 는 제품 글꼴이 실렸는지와, 한 쪽을 넘게 지은 문항 하나를 넘는다고 가르는지를 먼저 본다.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import type { Browser, Page } from "puppeteer-core";
import { x1Families } from "@/lib/examStudy/families/high/expansion";
import type { PendingAdoptionItem } from "@/lib/examStudy/storePendingAdoption";
import { launchExportBrowser } from "../../../../src/lib/export/pdfServer";
import {
  A4,
  blockWidthMm,
  textbookBodyTopMm,
  type TextbookPage,
} from "../../../../src/lib/textbook/layout/paginate";
import { createTextbookRenderModel } from "../../../../src/lib/textbook/render/model";
import { renderSolutionsPdf } from "../../../../src/lib/textbook/render/server";
import {
  captureProblemSnapshot,
  type FrozenAsset,
} from "../../../../src/lib/textbook/snapshotFromProblem";
import {
  fixtureUuid,
  SYNTHETIC_ORIGIN,
  textbookFixture,
} from "../../../../src/__tests__/helpers/textbookFixture";
import { buildManifest, unitsOf } from "./build";
import {
  MANIFEST_PATH,
  replayBatch,
  type Batch,
  type ItemManifest,
} from "./manifest";

const X1_PATH = "scripts/qa/reports/high-common1-items-x1/manifest.json.gz";
/** `solutions.ts` 의 본문 높이와 넓은 줄 문턱 */
const BODY_MM = 249;
const WIDE_OVER = BODY_MM - 35;
const CHUNK = 40;

type Measured = { height: number; overflow: boolean };
type Row = {
  externalId: string;
  familyKey: string;
  lesson: string;
  section: string;
  difficulty: string;
  problemType: string;
  questionType: string;
  content: string;
  answer: string;
  solution: string;
  figureSvg: string | null;
};
export type Height = {
  externalId: string;
  familyKey: string;
  questionType: string;
  /** 별책 한 줄의 높이(mm, `paginateSolutions` 가 쓰는 값 — 0.15 를 더한 것) */
  heightMm: number;
  wide: boolean;
  /** 이 줄이 놓일 새 쪽의 자리(mm) */
  limitMm: number;
  over: boolean;
};

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? undefined : process.argv[i + 1];
};
const readJson = (file: string) =>
  JSON.parse(gunzipSync(readFileSync(file)).toString("utf8")) as ItemManifest;

/** 엿들은 쪽에서 받은 값 */
type Tap = {
  measured?: [string, Measured][];
  fonts?: [string, string][];
  family?: string;
};

/** 운영 조판기가 여는 쪽의 `$$eval("[data-solution-measure]")` 결과와 그때의 글꼴 상태를 받아 둔다 */
function tapBrowser(browser: Browser, tap: Tap): Browser {
  return new Proxy(browser, {
    get(target, key, receiver) {
      if (key !== "newPage") return Reflect.get(target, key, receiver);
      return async () => {
        const page: Page = await target.newPage();
        const real = page.$$eval.bind(page) as (
          ...a: unknown[]
        ) => Promise<unknown>;
        (page as unknown as { $$eval: unknown }).$$eval = async (
          ...a: unknown[]
        ) => {
          const out = await real(...a);
          if (a[0] === "[data-solution-measure]") {
            tap.measured = out as [string, Measured][];
            tap.fonts = await page.evaluate(() =>
              [...document.fonts].map(
                (f) => [f.family, f.status] as [string, string],
              ),
            );
            tap.family = await page.evaluate(() => {
              const node = document.querySelector(
                "[data-solution-measure] .tb-solutions-wide, [data-solution-measure]",
              );
              return node ? getComputedStyle(node).fontFamily : "";
            });
          }
          return out;
        };
        return page;
      };
    },
  });
}

/** 문항으로 교재 교환물을 짓는다(차시마다 구획 하나 · `high-gap-audit/textbook_sheet.ts` 와 같은 꼴) */
async function exchangeOf(
  groups: readonly { title: string; rows: readonly Row[] }[],
) {
  const exchange = textbookFixture(1, 1);
  exchange.config.schoolLevel = "high";
  exchange.config.grade = 1;
  exchange.config.semester = 1;
  exchange.config.title = "공통수학1 별책 높이";
  exchange.config.pageBudget.tolerance = 100_000;
  exchange.snapshots = [];
  exchange.items = [];
  exchange.qrTargets = [];
  const first = exchange.units[0]!;
  exchange.units = [];
  const assets = new Map<string, FrozenAsset>();
  let n = 0;
  for (const [g, group] of groups.entries()) {
    const sectionKey = `s${g}`;
    exchange.units.push({
      ...first,
      unitKey: `unit-${g}`,
      title: "공통수학1",
      sections: [
        {
          sectionKey,
          title: group.title,
          templateKey: "practice",
          startPolicy: g ? "continue" : "even-left",
          blocks: [],
        },
      ],
    });
    const unit = exchange.units[g]!;
    for (const r of group.rows) {
      const captured = await captureProblemSnapshot(
        {
          ...r,
          id: fixtureUuid(n + 1000),
          problemCode: `R${String(n + 1).padStart(5, "0")}`,
          unitId: fixtureUuid(3),
          figureUrls: [],
          figureDims: [],
          figureSourceMm: [],
          choiceFigureIndex: [],
          score: null,
          updatedAt: "2026-12-24T00:00:00.000Z",
          unitGrade: "공통수학1",
          unitChapter: "공통수학1",
          unitSection: r.section,
        },
        async () => null,
      );
      if (!captured.ok) throw new Error(`${r.externalId}: ${captured.reason}`);
      const { assets: figures, ...snapshot } = captured.snapshot;
      for (const a of figures) assets.set(a.assetId, a);
      exchange.snapshots.push({
        ...snapshot,
        snapshotId: `snapshot-${n}`,
        capturedAt: "2026-12-24T00:00:00.000Z",
      } as never);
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
        semantic: { activity: "practice" as const, title: "유형 연습" },
      });
      n++;
    }
  }
  exchange.assets = [...assets.values()].map((a) => ({
    assetId: a.assetId,
    packagePath: `assets/${a.assetId}.svg`,
    mimeType: a.mimeType,
    sha256: a.assetId,
    widthPx: a.widthPx,
    heightPx: a.heightPx,
  }));
  return { exchange, readAsset: async (id: string) => assets.get(id)!.bytes };
}

/** 구획마다 쪽 하나 — 블록을 운영의 폭 · 위 자리에 놓은 학생용 쪽 참조(별책은 쪽 번호만 읽는다) */
function studentChunksOf(
  exchange: Awaited<ReturnType<typeof exchangeOf>>["exchange"],
) {
  const student = createTextbookRenderModel(exchange, "student");
  const chunks: { sectionIndices: number[]; pages: TextbookPage[] }[] = [];
  let next = exchange.config.print.firstPhysicalPageIndex;
  student.sections.forEach((section, index) => {
    const pages: TextbookPage[] = [];
    // 학생용 쪽 하나에 네 블록 — 쪽 번호의 자릿수가 실제와 비슷하게
    for (let at = 0; at < section.blocks.length; at += 4) {
      const physical = next++;
      pages.push({
        physicalPageIndex: physical,
        printedPageLabel: String(physical),
        unitKey: section.unitKey,
        sectionKey: section.sectionKey,
        unitTitle: section.unitTitle,
        sectionTitle: section.title,
        kind: "content",
        blocks: section.blocks.slice(at, at + 4).map((b) => ({
          blockId: b.id,
          ...(b.kind === "problem" ? { itemId: b.itemId } : {}),
          column: 1 as const,
          xMm: exchange.config.print.innerMarginMm,
          yMm: textbookBodyTopMm(section, b),
          widthMm: blockWidthMm(exchange.config, b),
          heightMm: 1,
        })),
      });
    }
    // 한 묶음은 32쪽까지(`studentPageMapFromPages`) — 한 번에 재는 문항은 40개(10쪽)다.
    if (pages.length > 32) throw new Error("한 번에 재는 문항이 너무 많다");
    chunks.push({ sectionIndices: [index], pages });
  });
  return chunks;
}

/** 묶음 하나를 잰다. 차시마다 구획 하나 · 문항 차례 그대로 */
async function measure(
  browser: Browser,
  groups: readonly { title: string; rows: readonly Row[] }[],
): Promise<{
  heights: Height[];
  fonts: [string, string][];
  family: string;
  paginated: string;
}> {
  const { exchange, readAsset } = await exchangeOf(groups);
  const tap: Tap = {};
  let paginated = "조판됨";
  try {
    await renderSolutionsPdf({
      exchange,
      readAsset,
      studentChunks: studentChunksOf(exchange),
      browser: tapBrowser(browser, tap),
      previewOnly: true,
    });
  } catch (e) {
    paginated = (e as Error).message;
    if (!tap.measured) throw e;
  }
  const m = new Map(tap.measured!);
  const h = (key: string) => {
    const v = m.get(key);
    if (!v) throw new Error(`잰 값이 없다: ${key}`);
    return v;
  };
  const heights: Height[] = [];
  let id = 0;
  groups.forEach((group, g) => {
    const head = h(`heading-${g}`).height + 0.15;
    const cont = h(`continued-${g}`).height + 0.15;
    group.rows.forEach((r, i) => {
      const key = String(id++);
      const narrow = m.get(`n-${key}`);
      const w = h(`w-${key}`);
      const wide =
        !narrow || narrow.overflow || narrow.height + 0.15 > WIDE_OVER;
      const heightMm = (wide ? w.height : narrow!.height) + 0.15;
      // 넓은 줄은 새 쪽에서도 한 단 전체의 자리. 좁은 줄은 문턱(BODY_MM − 35) 아래라 늘 놓인다.
      const limitMm = BODY_MM - (i === 0 ? head : cont);
      heights.push({
        externalId: r.externalId,
        familyKey: r.familyKey,
        questionType: r.questionType,
        heightMm: Math.round(heightMm * 10) / 10,
        wide,
        limitMm: Math.round(limitMm * 10) / 10,
        over: wide && heightMm > limitMm,
      });
    });
  });
  return {
    heights,
    fonts: tap.fonts ?? [],
    family: tap.family ?? "",
    paginated,
  };
}

function rowOf(i: PendingAdoptionItem, lesson: string): Row {
  return {
    externalId: i.externalId,
    familyKey: i.familyKey,
    lesson,
    section: i.unit.section,
    difficulty: i.difficulty,
    problemType: i.problemType,
    questionType: i.questionType,
    content: i.content,
    answer: i.answer,
    solution: i.solution,
    figureSvg: i.figureSvg,
  };
}

async function rowsOf(edition: string, lesson: string): Promise<Row[]> {
  // `--fresh` 이면 저장된 명부 대신 지금 코드로 그 차시의 명부를 만든다(아직 명부에 넣지 않은 차시 · 고친 글을 잴 때).
  const manifest = process.argv.includes("--fresh")
    ? await buildManifest(
        unitsOf(readJson(MANIFEST_PATH)),
        edition === "x1" ? "x1" : undefined,
        new Set([lesson]),
        {
          ...(edition === "x1" ? { families: x1Families() } : {}),
        },
      )
    : readJson(edition === "x1" ? X1_PATH : MANIFEST_PATH);
  const batches: Batch[] = manifest.batches.filter((b) => b.lesson === lesson);
  if (!batches.length)
    throw new Error(`${edition} 명부에 ${lesson} 묶음이 없다`);
  const pool = edition === "x1" ? x1Families(undefined, lesson) : undefined;
  const out: Row[] = [];
  for (const b of batches) {
    const items = await replayBatch(b, ...(pool ? [pool] : []));
    const byId = new Map(items.map((i) => [i.externalId, i]));
    for (const r of b.rows) out.push(rowOf(byId.get(r.externalId)!, lesson));
  }
  return out;
}

async function main() {
  const edition = arg("edition");
  const lessons = arg("lessons")?.split(",");
  const out = arg("out");
  if (!edition || !lessons || !out)
    throw new Error("--edition · --lessons · --out");
  mkdirSync(out, { recursive: true });
  const browser = await launchExportBrowser();
  try {
    if (process.argv.includes("--probe")) {
      // 한 쪽을 넘게 지은 문항 하나(첫 서술형의 해설을 여덟 번 잇는다)와 그대로인 문항 하나
      const rows = await rowsOf(edition, lessons[0]!);
      const base = rows.find((r) => r.questionType === "서술형") ?? rows[0]!;
      const long = {
        ...base,
        externalId: `${base.externalId}#long`,
        solution: Array(8).fill(base.solution).join("\n"),
      };
      const r = await measure(browser, [
        { title: `${lessons[0]} 시험`, rows: [base, long] },
      ]);
      const loaded = r.fonts.filter(([, s]) => s === "loaded").map(([f]) => f);
      const failed = r.fonts.filter(([, s]) => s === "error").map(([f]) => f);
      console.log(
        JSON.stringify(
          {
            probe: r.heights,
            loaded: [...new Set(loaded)],
            failed,
            family: r.family,
            paginated: r.paginated,
          },
          null,
          1,
        ),
      );
      if (!loaded.length || failed.length)
        throw new Error("제품 글꼴이 실리지 않았다 — 잰 값을 쓰지 않는다");
      if (!r.heights[1]!.over || r.heights[0]!.over)
        throw new Error("넘는 문항을 가르지 못한다");
      return;
    }
    for (const lesson of lessons) {
      const started = Date.now();
      const rows = await rowsOf(edition, lesson);
      const written = rows.filter((r) => r.questionType === "서술형");
      const rest = rows
        .filter((r) => r.questionType !== "서술형")
        .sort((a, b) => b.solution.length - a.solution.length);
      const heights: Height[] = [];
      const title = rows[0]!.section;
      for (let at = 0; at < written.length; at += CHUNK)
        heights.push(
          ...(
            await measure(browser, [
              { title, rows: written.slice(at, at + CHUNK) },
            ])
          ).heights,
        );
      let low = 0;
      let at = 0;
      let limit = heights[0]?.limitMm ?? 228.7;
      for (; at < rest.length && low < 2; at += CHUNK) {
        const got = (
          await measure(browser, [{ title, rows: rest.slice(at, at + CHUNK) }])
        ).heights;
        heights.push(...got);
        limit = got[0]?.limitMm ?? limit;
        low = Math.max(...got.map((h) => h.heightMm)) < limit / 2 ? low + 1 : 0;
      }
      const skipped = rest.slice(at).map((r) => r.externalId);
      const over = heights.filter((h) => h.over);
      const top = [...heights]
        .sort((a, b) => b.heightMm - a.heightMm)
        .slice(0, 3);
      const report = {
        edition,
        lesson,
        rows: rows.length,
        measured: heights.length,
        skipped: skipped.length,
        limitMm: limit,
        over,
        top,
        seconds: Math.round((Date.now() - started) / 1000),
      };
      writeFileSync(
        path.join(out, `${lesson}.json`),
        JSON.stringify({ ...report, heights, skipped }, null, 1) + "\n",
      );
      console.log(
        JSON.stringify({
          ...report,
          top: top.map((t) => `${t.questionType} ${t.heightMm}`),
          over: over.map((o) => `${o.externalId} ${o.heightMm}`),
        }),
      );
    }
  } finally {
    await browser.close();
  }
}

void main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
