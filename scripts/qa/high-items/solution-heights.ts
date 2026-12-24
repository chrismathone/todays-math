/**
 * draft-rows 의 서술형 행을 운영 교재와 같은 담기 · 조판 함수에 넣고(`scripts/qa/high-gap-audit/textbook_sheet.ts`와 같은
 * 짜임), 정답과 해설 별책이 문항마다 재는 높이(좁은 단 · 넓은 단)를 그대로 읽어 적는다. DB 에 붙지 않는다.
 *   PER=1 npx tsx --conditions=react-server --tsconfig tsconfig.json scripts/qa/high-items/solution-heights.ts <draft-rows 의 행.json> <출력.json> [유형,유형…]
 * 서술형만 모으면 학생용 펼침면의 행 맞춤이 넘칠 수 있어, 별책만 볼 때는 `PER=1`(구획마다 한 문항)로 돌린다.
 * 별책은 좁은 단 높이가 BODY_MM − 35 를 넘으면 넓은 단으로 싣고, 넓은 단 높이가 새 쪽의 «· 계속» 머리 아래 남는 높이를
 * 넘으면 멈춘다(`paginateSolutions`). 그 한도를 함께 적는다.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import {
  loadReady,
  planTextbookChunks,
  renderTextbookChunk,
  trustedPage,
  type TextbookChunkResult,
} from "@/lib/textbook/render/server";
import {
  editorialResourceUrl,
  loadTextbookAssets,
  loadTextbookLocalBundle,
  RESOURCE_ORIGIN,
} from "@/lib/textbook/render/bundle.server";
import { textbookFigureWidthResolver } from "@/lib/textbook/render/figureWidth";
import {
  createSolutionsBook,
  measureSolutionsHtml,
} from "@/lib/textbook/render/solutions";
import { textbookHtmlDocument } from "@/lib/textbook/render/html";
import {
  captureProblemSnapshot,
  type FrozenAsset,
} from "@/lib/textbook/snapshotFromProblem";
import {
  fixtureUuid,
  SYNTHETIC_ORIGIN,
  textbookFixture,
} from "@/__tests__/helpers/textbookFixture";

type Row = {
  externalId: string;
  familyKey: string;
  section: string;
  difficulty: string;
  problemType: string;
  questionType: string;
  content: string;
  answer: string;
  solution: string;
  figureSvg: string | null;
  metadata: { typeKey: string };
};
const PER_SECTION = Number(process.env.PER ?? 20);
const BODY_MM = 249;

async function main() {
  const [file, out, only] = process.argv.slice(2);
  const types = only?.split(",");
  const rows = (
    JSON.parse(readFileSync(file, "utf8")) as { rows: Row[] }
  ).rows.filter(
    (r) =>
      r.questionType === "서술형" &&
      (!types || types.includes(r.metadata.typeKey)),
  );
  const exchange = textbookFixture(1, 1);
  exchange.config.schoolLevel = "high";
  exchange.config.grade = 1;
  exchange.config.semester = 1;
  exchange.config.title = "공통수학1 서술형 풀이 높이";
  exchange.config.pageBudget.tolerance = 500;
  exchange.snapshots = [];
  exchange.items = [];
  exchange.qrTargets = [];
  const first = exchange.units[0]!;
  exchange.units = [];
  const assets = new Map<string, FrozenAsset>();
  for (const [n, r] of rows.entries()) {
    const captured = await captureProblemSnapshot(
      {
        ...r,
        id: fixtureUuid(n + 1000),
        problemCode: `R${String(n + 1).padStart(4, "0")}`,
        unitId: fixtureUuid(3),
        figureUrls: [],
        figureDims: [],
        figureSourceMm: [],
        choiceFigureIndex: [],
        score: null,
        updatedAt: "2026-12-23T00:00:00.000Z",
        unitGrade: "공통수학1",
        unitChapter: "공통수학1",
        unitSection: r.section,
      } as never,
      async () => null,
    );
    if (!captured.ok) throw new Error(`${r.externalId}: ${captured.reason}`);
    const { assets: figures, ...snapshot } = captured.snapshot;
    for (const a of figures) assets.set(a.assetId, a);
    const index = Math.floor(n / PER_SECTION);
    const sectionKey = `s${index}`;
    if (n % PER_SECTION === 0)
      exchange.units.push({
        ...first,
        unitKey: `unit-${index}`,
        title: `공통수학1 새 판 ${index + 1}`,
        sections: [
          {
            sectionKey,
            title: `서술형 ${index + 1}`,
            templateKey: "practice",
            startPolicy: index ? "continue" : "even-left",
            blocks: [],
          },
        ],
      } as never);
    const unit = exchange.units[index]!;
    exchange.snapshots.push({
      ...snapshot,
      snapshotId: `snapshot-${n}`,
      capturedAt: "2026-12-23T00:00:00.000Z",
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
    } as never);
    const slug = `synthetic_target_${String(n).padStart(8, "0")}`;
    exchange.qrTargets.push({
      qrTargetId: `qr-${n}`,
      editionId: exchange.edition.editionId,
      itemId: `item-${n}`,
      slug,
      url: `${SYNTHETIC_ORIGIN}/q/${slug}`,
    } as never);
    unit.sections[0]!.blocks.push({
      blockId: `block-${n}`,
      kind: "problem",
      itemId: `item-${n}`,
      semantic: { activity: "practice" as const, title: "유형 연습" },
    } as never);
  }
  exchange.assets = [...assets.values()].map((a) => ({
    assetId: a.assetId,
    packagePath: `assets/${a.assetId}.svg`,
    mimeType: a.mimeType,
    sha256: a.assetId,
    widthPx: a.widthPx,
    heightPx: a.heightPx,
  })) as never;
  const readAsset = async (assetId: string) => assets.get(assetId)!.bytes;
  const browser = await launchExportBrowser();
  try {
    const chunks: (TextbookChunkResult & { sectionIndices: number[] })[] = [];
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
    // 아래는 renderSolutionsPdf 가 쪽을 나누기 전에 하는 일과 같다.
    const [bundle, loaded] = await Promise.all([
      loadTextbookLocalBundle(),
      loadTextbookAssets(exchange.assets, readAsset),
    ]);
    const trusted = new Map([...bundle.resources, ...loaded]);
    const resolver = {
      editorialAssetUrl: editorialResourceUrl,
      assetUrl: (id: string) =>
        RESOURCE_ORIGIN + "/assets/" + encodeURIComponent(id),
      figureWidthMm: textbookFigureWidthResolver((id: string) =>
        loaded.get(RESOURCE_ORIGIN + "/assets/" + encodeURIComponent(id)),
      ),
      qrDataUrl: () => {
        throw new Error("정답과 해설에는 QR을 싣지 않습니다.");
      },
    };
    const model = createSolutionsBook(
      exchange,
      chunks as never,
      resolver as never,
    );
    const { page } = await trustedPage(browser, trusted);
    await loadReady(
      page,
      textbookHtmlDocument(
        exchange.config.title,
        measureSolutionsHtml(model),
        bundle.fontCss,
        bundle.katexCss,
      ),
    );
    const measured = new Map(
      await page.$$eval("[data-solution-measure]", (nodes) =>
        nodes.map((node) => {
          const element = node as HTMLElement;
          const box = element.getBoundingClientRect();
          return [
            element.dataset.solutionMeasure!,
            {
              height: (box.height * 25.4) / 96,
              overflow: element.scrollWidth > element.clientWidth + 2,
            },
          ] as const;
        }),
      ),
    );
    await page.close();
    const h = (k: string) => (measured.get(k)?.height ?? Number.NaN) + 0.15;
    const report: Record<string, unknown>[] = [];
    let i = 0;
    for (const [index, lesson] of model.lessons.entries()) {
      const room = BODY_MM - h("continued-" + index);
      for (const row of lesson.rows) {
        const r = rows[i++]!;
        const narrow = h("n-" + row.key);
        const wideH = h("w-" + row.key);
        const wide =
          Boolean(row.wide) ||
          Boolean(measured.get("n-" + row.key)?.overflow) ||
          narrow > BODY_MM - 35;
        report.push({
          externalId: r.externalId,
          type: r.metadata.typeKey,
          difficulty: r.difficulty,
          narrow: +narrow.toFixed(1),
          wide: +wideH.toFixed(1),
          placedWide: wide,
          room: +room.toFixed(1),
          fits: !wide || wideH <= room,
        });
      }
    }
    if (i !== rows.length)
      throw new Error(`행 수가 다르다: ${i} / ${rows.length}`);
    writeFileSync(out, JSON.stringify(report, null, 1) + "\n");
    const bad = report.filter((r) => !r.fits);
    console.log(
      JSON.stringify({
        rows: rows.length,
        over: bad.length,
        room: report[0]?.room,
      }),
    );
  } finally {
    await browser.close();
  }
}
main().catch((e: unknown) => {
  console.error(e);
  process.exitCode = 1;
});
