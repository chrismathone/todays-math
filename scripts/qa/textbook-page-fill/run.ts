// node --conditions=react-server --import tsx scripts/qa/textbook-page-fill/run.ts [case-id ...]
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import {
  A4,
  textbookBodyTopMm,
  type TextbookPage,
} from "@/lib/textbook/layout/paginate";
import { quickCreatePreviewModel } from "@/lib/textbook/quickCreatePreviewHtml";
import {
  measureTextbookChunk,
  renderTextbookChunk,
  TEXTBOOK_CHUNK_MAX_PAGES,
} from "@/lib/textbook/render/server";
import { planMeasuredTextbookChunks } from "@/lib/textbook/render/chunkPlan.server";
import { codexRenderer } from "@/lib/textbook/publish/codexRenderer";
import { QUICK_CREATE_COMPONENT_LIST } from "@/components/textbook/quickCreateComponentList";
import { qaDraftPageFlow as pageFlow } from "../textbook/draft-page-flow";
import {
  censusCases,
  controlCases,
  localFixture,
  type AuditCase,
} from "./fixtures";
import { inkProbe, measureInk, pdfFonts, rasterPdf } from "./ink";

const output = path.resolve(
  process.env.TEXTBOOK_PAGE_FILL_OUTPUT ??
    (pageFlow
      ? "output/pdf/textbook-page-fill-20261216/flow-on"
      : "output/pdf/textbook-page-fill-20261216"),
);
const issue = (error: unknown) =>
  error instanceof Error
    ? {
        message: error.message,
        issues: "issues" in error ? error.issues : undefined,
      }
    : { message: String(error) };

async function runCase(
  spec: AuditCase,
  fixture: Awaited<ReturnType<typeof localFixture>>,
  browser: Awaited<ReturnType<typeof launchExportBrowser>>,
  probe: Awaited<ReturnType<typeof inkProbe>>,
  scratch: string,
) {
  const { exchange, made, scope, input, readAsset } =
    await fixture.assemble(spec);
  const { model, owners } = quickCreatePreviewModel({
    exchange,
    lesson: { unitTitle: scope[0].chapter, sectionTitle: scope[0].section },
    assetUrls: {},
    warnings: [],
    conceptFormatReady: true,
  });
  const blocks = new Map(
    model.sections.flatMap((section) =>
      section.blocks.map((block) => [block.id, { block, section }] as const),
    ),
  );
  const itemActivity = exchange.units.flatMap((u) =>
    u.sections.flatMap((s) =>
      s.blocks.flatMap((block) =>
        block.kind === "problem"
          ? [{ itemId: block.itemId, activity: block.semantic?.activity }]
          : [],
      ),
    ),
  );
  const chosen = new Map(
    exchange.items.map((item) => [item.itemId, item.snapshotId]),
  );
  const sources = new Map(
    exchange.snapshots.map((snap) => [snap.snapshotId, snap]),
  );
  const stock = itemActivity.map(({ itemId, activity }) => {
    const snapshot = sources.get(chosen.get(itemId)!)!;
    return {
      activity,
      itemId,
      unitId: snapshot.unitId,
      difficulty: snapshot.difficulty,
      problemType: snapshot.problemType,
    };
  });
  const publicationContract =
    process.env.TEXTBOOK_THREE_EDITIONS === "on" ? 2 : 1;
  const chunks = pageFlow
    ? await planMeasuredTextbookChunks(
        {
          exchange,
          readAsset,
          officialOrigin: "https://textbook.invalid",
          publicationContract:
            process.env.TEXTBOOK_THREE_EDITIONS === "on" ? 2 : 1,
        },
        browser,
        pageFlow,
      )
    : codexRenderer.planChunks!(exchange);
  let next = 1;
  const base = {
    exchange,
    readAsset,
    browser,
    officialOrigin: "https://textbook.invalid",
    variant: "student" as const,
    mode: "draft" as const,
    draftPageFlow: pageFlow,
    maxPages: TEXTBOOK_CHUNK_MAX_PAGES,
  };
  const reservations: TextbookPage[][] = [];
  const hasReferences = model.sections.some(
    (s) =>
      s.templateKey.startsWith("auto-") &&
      /(?:contents|index)$/.test(s.templateKey),
  );
  if (hasReferences) {
    for (const sectionIndices of chunks) {
      const reserved = await measureTextbookChunk({
        ...base,
        sectionIndices,
        firstPhysicalPageIndex: next,
      });
      next = reserved.nextPhysicalPageIndex;
      reservations.push(reserved.pages);
    }
  }
  const referencePages = reservations.flat();
  const pages = [];
  const issues = [];
  const pageFlowDecisions: Record<string, number> = {};
  const dir = path.join(output, spec.id);
  await mkdir(dir, { recursive: true });
  next = 1;
  for (const [chunkIndex, sectionIndices] of chunks.entries()) {
    const result = await renderTextbookChunk({
      ...base,
      sectionIndices,
      firstPhysicalPageIndex: next,
      ...(hasReferences
        ? { referencePages, reservedPages: reservations[chunkIndex] }
        : {}),
    });
    next = result.nextPhysicalPageIndex;
    issues.push(...result.issues);
    for (const decision of result.pageFlowDecisions ?? [])
      pageFlowDecisions[decision] = (pageFlowDecisions[decision] ?? 0) + 1;
    const actual = path.join(dir, `chunk-${chunkIndex + 1}.pdf`);
    await writeFile(actual, result.pdf);
    const embedded = await pdfFonts(actual);
    const masked = await probe.mask(result.html);
    const maskPdf = path.join(scratch, "mask.pdf");
    const maskPrefix = path.join(scratch, "mask");
    await writeFile(maskPdf, masked.pdf);
    await rasterPdf(maskPdf, maskPrefix);
    const rasters = (await readdir(scratch))
      .filter((file) => /^mask-\d+\.png$/.test(file))
      .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
    assert.equal(rasters.length, result.pages.length);
    for (const [pageIndex, page] of result.pages.entries()) {
      const cover = page.kind === "cover";
      const first = blocks.get(page.blocks[0]?.blockId);
      const candidates = [
        ...new Set(
          page.blocks.flatMap(({ blockId }) =>
            owners.has(blockId) ? [owners.get(blockId)!] : [],
          ),
        ),
      ];
      if (!cover && !pageFlow)
        assert.equal(
          candidates.length,
          1,
          `Expected one component on page ${page.physicalPageIndex}, got ${candidates.join(",")}`,
        );
      const component = cover
        ? "cover"
        : (owners.get(page.blocks[0].blockId) ?? candidates[0]);
      assert(QUICK_CREATE_COMPONENT_LIST.some(({ key }) => key === component));
      const body = cover
        ? { left: 9, right: 201, top: 17, bottom: 278 }
        : {
            left: page.physicalPageIndex % 2 === 0 ? 13 : 18,
            right: A4.widthMm - (page.physicalPageIndex % 2 === 0 ? 18 : 13),
            top: textbookBodyTopMm(first!.section, first!.block),
            bottom:
              component === "unitIntro"
                ? 270
                : first!.section.blocks.some(
                      (block) => block.editorialStage === "opening",
                    )
                  ? 266
                  : A4.bodyBottomMm,
          };
      const ink = await measureInk(
        path.join(scratch, rasters[pageIndex]),
        body,
      );
      assert(
        ink.fill > 0,
        `Ink-free component page ${spec.id}/${page.physicalPageIndex}`,
      );
      pages.push({
        page: page.physicalPageIndex,
        component,
        ...(pageFlow
          ? {
              components: candidates,
              joinedHeadings: page.blocks.filter((block) => block.inlineHeading)
                .length,
              joins: page.blocks.flatMap((placement, offset) => {
                if (!placement.inlineHeading) return [];
                const activity = owners.get(placement.blockId);
                const preceding = page.blocks
                  .slice(0, offset)
                  .flatMap(({ blockId }) => owners.get(blockId) ?? []);
                return [{ activity, preceding: [...new Set(preceding)] }];
              }),
            }
          : {}),
        section: page.sectionTitle,
        body,
        ...ink,
        ...(first?.block.unitIntroPart
          ? { introductionPart: first.block.unitIntroPart }
          : {}),
        itemCount: page.blocks.filter((block) => block.itemId).length,
        blockCount: page.blocks.length,
        pdfPath: actual,
        pdfPage: pageIndex + 1,
        embedded,
        loadedFamilies: [...new Set(masked.loaded.map((face) => face.family))],
      });
    }
    await Promise.all(rasters.map((name) => rm(path.join(scratch, name))));
    console.log(
      `[${spec.id}] ${chunkIndex + 1}/${chunks.length}, ${pages.length}쪽`,
    );
  }
  const count = new Map<string, number>();
  for (const page of pages)
    for (const component of page.components?.length
      ? page.components
      : [page.component])
      count.set(component, (count.get(component) ?? 0) + 1);
  const absent = QUICK_CREATE_COMPONENT_LIST.filter(
    ({ key }) => input.components![key] && !count.has(key),
  ).map(({ key }) => key);
  const result = {
    ...spec,
    scope,
    publicationContract,
    problemCount: made.problemCount,
    ...(made.pageFill ? { exerciseFill: made.pageFill } : {}),
    warnings: made.warnings,
    issues,
    ...(pageFlow ? { pageFlowDecisions } : {}),
    stock,
    absent,
    pages,
  };
  await writeFile(
    path.join(dir, "manifest.json"),
    JSON.stringify(result, null, 2),
  );
  console.log(
    `[${spec.id}] 완료 ${pages.length}쪽, ${count.size}종, 미출력 ${absent.join(",") || "없음"}`,
  );
  return result;
}

async function main() {
  const all = [...censusCases, ...controlCases];
  const selected = process.argv.slice(2);
  assert(
    selected.every((id) => all.some((spec) => spec.id === id)),
    "Unknown audit case",
  );
  const cases = selected.length
    ? all.filter(({ id }) => selected.includes(id))
    : all;
  await mkdir(output, { recursive: true });
  const scratch = await mkdtemp(path.join(tmpdir(), "textbook-page-fill-"));
  // A new browser per case keeps a detached measurement frame from affecting
  // subsequent cases. This is local isolation, not a relaxed renderer limit.
  let fixture: Awaited<ReturnType<typeof localFixture>> | undefined;
  try {
    fixture = await localFixture();
    const failures = [];
    for (const [index, spec] of cases.entries()) {
      const browser = await launchExportBrowser();
      try {
        const probe = await inkProbe(browser);
        try {
          if (index === 0) {
            await writeFile(
              path.join(output, "font-proof.json"),
              JSON.stringify(probe.proof, null, 2),
            );
            console.log(
              "글꼴 사전 검증 통과",
              probe.proof.actual.map(({ fonts }) =>
                fonts.map(({ postScriptName }) => postScriptName),
              ),
            );
          }
          await runCase(spec, fixture, browser, probe, scratch);
        } finally {
          await probe.close().catch(() => undefined);
        }
      } catch (error) {
        console.error(spec.id, issue(error));
        failures.push({ id: spec.id, ...issue(error) });
        for (const name of await readdir(scratch))
          await rm(path.join(scratch, name));
      } finally {
        await browser.close().catch(() => undefined);
      }
    }
    await writeFile(
      path.join(
        output,
        `failures-${selected.length ? selected.join("-") : "all"}.json`,
      ),
      JSON.stringify(failures, null, 2),
    );
    if (failures.length) process.exitCode = 1;
  } finally {
    await fixture?.close();
    await rm(scratch, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(issue(error));
  process.exitCode = 1;
});
