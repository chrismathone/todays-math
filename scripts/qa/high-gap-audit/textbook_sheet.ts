/**
 * 새 판의 행을 **운영 교재와 같은 담기 · 조판 함수**에 넣어 학생용 쪽과 정답과 해설 별책을 만든다. DB 에 붙지 않는다.
 *   npx tsx --conditions=react-server scripts/qa/high-gap-audit/textbook_sheet.ts <출력 폴더> <이름> <새-판-행.json> [유형,유형…]
 *
 * 조판기는 칸을 넘치는 문항이 있으면 스스로 멈춘다. 그래서 전 행을 넣고, 눈으로 볼 쪽은 PDF 에서 고른다.
 * 학생용 · 해설의 글꼴과 폭은 조판기의 것이다 — 이 파일은 크기를 정하지 않는다.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { launchExportBrowser } from "../../../src/lib/export/pdfServer";
import {
  mergeTextbookPdfs,
  planTextbookChunks,
  renderSolutionsPdf,
  renderTextbookChunk,
  type TextbookChunkResult,
} from "../../../src/lib/textbook/render/server";
import {
  captureProblemSnapshot,
  type FrozenAsset,
} from "../../../src/lib/textbook/snapshotFromProblem";
import {
  fixtureUuid,
  SYNTHETIC_ORIGIN,
  textbookFixture,
} from "../../../src/__tests__/helpers/textbookFixture";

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
};
const PER_SECTION = 20;

async function main() {
  const [out, name, file, only] = process.argv.slice(2);
  if (!out || !name || !file)
    throw new Error("출력 폴더 · 이름 · 새-판-행.json 이 필요하다");
  const types = only?.split(",");
  const typeOf = (r: Row) => r.externalId.split("|")[2]!;
  const rows = (
    JSON.parse(readFileSync(file, "utf8")) as { rows: Row[] }
  ).rows.filter((r) => !types || types.includes(typeOf(r)));
  const exchange = textbookFixture(1, 1);
  exchange.config.schoolLevel = "high";
  exchange.config.grade = 1;
  exchange.config.semester = 1;
  exchange.config.title = `공통수학1 새 판 지면 확인 ${name}`;
  exchange.config.pageBudget.tolerance = 500;
  exchange.snapshots = [];
  exchange.items = [];
  exchange.qrTargets = [];
  const first = exchange.units[0]!;
  exchange.units = [];
  const assets = new Map<string, FrozenAsset>();
  const roster: Record<string, unknown>[] = [];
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
      },
      async () => null,
    );
    if (!captured.ok) throw new Error(`${r.externalId}: ${captured.reason}`);
    const { assets: figures, ...snapshot } = captured.snapshot;
    for (const a of figures) assets.set(a.assetId, a);
    const index = Math.floor(n / PER_SECTION);
    const sectionKey = `s${index}`;
    // 구획마다 단원을 따로 둔다 — 앞 구획의 쪽수가 홀수여도 이어 조판할 수 있다
    if (n % PER_SECTION === 0)
      exchange.units.push({
        ...first,
        unitKey: `unit-${index}`,
        title: `공통수학1 새 판 ${index + 1}`,
        sections: [
          {
            sectionKey,
            title: `${name} ${index + 1}`,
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
    });
    // 조판기는 문항마다 QR 자리를 요구한다 — 시험용 주소로 실제와 같은 칸을 차지하게 한다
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
      // 운영의 교재 만들기(quickCreate/problemStages.ts)는 문항마다 활동을 적는다. 조판기는 활동이 있는
      // 문항에만 분수 보기의 줄 간격을 넣는다. PLAIN=1 은 활동이 없는 옛 꼴을 견줄 때만 쓴다.
      ...(process.env.PLAIN !== "1" && {
        semantic: { activity: "practice" as const, title: "유형 연습" },
      }),
    });
    roster.push({ no: n + 1, externalId: r.externalId, answer: r.answer });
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
  const browser = await launchExportBrowser();
  const chunks: (TextbookChunkResult & { sectionIndices: number[] })[] = [];
  try {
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
    const merged = await mergeTextbookPdfs(chunks, undefined, browser);
    exchange.pageMap = chunks.flatMap((c) => c.pageMap);
    const book = await renderSolutionsPdf({
      exchange,
      readAsset,
      studentChunks: chunks,
      browser,
    });
    mkdirSync(out, { recursive: true });
    writeFileSync(path.join(out, `${name}-학생용.pdf`), merged.pdf);
    writeFileSync(path.join(out, `${name}-정답과해설.pdf`), book.pdf);
    const placed = new Map(
      exchange.pageMap.map((m) => [m.itemId, m.physicalPageIndex]),
    );
    const list = roster.map((r) => ({
      ...r,
      page: placed.get(`item-${Number(r.no) - 1}`) ?? null,
    }));
    writeFileSync(
      path.join(out, `${name}-명부.json`),
      JSON.stringify(list, null, 1) + "\n",
    );
    console.log(
      JSON.stringify({
        name,
        rows: rows.length,
        placed: placed.size,
        figures: assets.size,
        studentPages: merged.pageCount,
        solutionPages: book.pages.length,
        issues: [...chunks.flatMap((c) => c.issues), ...book.issues].length,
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
