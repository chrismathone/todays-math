// node --conditions=react-server --import tsx scripts/qa/textbook-page-fill/consult-geometry.ts
import { writeFile } from "node:fs/promises";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import { A4, textbookBodyTopMm } from "@/lib/textbook/layout/paginate";
import { quickCreatePreviewModel } from "@/lib/textbook/quickCreatePreviewHtml";
import { measureTextbookChunk } from "@/lib/textbook/render/server";
import { qaDraftPageFlow } from "../textbook/draft-page-flow";
import { censusCases, controlCases, localFixture } from "./fixtures";

async function main() {
  const browser = await launchExportBrowser();
  try {
    const fixture = await localFixture();
    try {
      const output = [];
      for (const spec of [...censusCases, ...controlCases]) {
        const { exchange, readAsset, scope } = await fixture.assemble(spec);
        const { model, owners } = quickCreatePreviewModel({
          exchange,
          lesson: {
            unitTitle: scope[0].chapter,
            sectionTitle: scope[0].section,
          },
          assetUrls: {},
          warnings: [],
          conceptFormatReady: true,
        });
        const blocks = new Map(
          model.sections.flatMap((section) =>
            section.blocks.map(
              (block) => [block.id, { section, block }] as const,
            ),
          ),
        );
        const chunks: number[][] = [];
        for (const [index, section] of model.sections.entries()) {
          const last = chunks.at(-1);
          if (
            last &&
            last.length < 6 &&
            last.reduce(
              (sum, n) => sum + model.sections[n].blocks.length,
              section.blocks.length,
            ) <= 250
          )
            last.push(index);
          else chunks.push([index]);
        }
        let next = 1;
        const pages = [];
        for (const sectionIndices of chunks) {
          const layout = await measureTextbookChunk({
            browser,
            exchange,
            readAsset,
            sectionIndices,
            officialOrigin: "https://textbook.invalid",
            variant: "student",
            mode: "draft",
            draftPageFlow: qaDraftPageFlow,
            maxPages: 80,
            firstPhysicalPageIndex: next,
          });
          next = layout.nextPhysicalPageIndex;
          for (const page of layout.pages) {
            const placements = page.blocks.map((placement) => {
              const { block } = blocks.get(placement.blockId)!;
              return {
                y: placement.yMm,
                h: placement.heightMm,
                kind: block.kind,
                col: placement.column,
                item: Boolean(placement.itemId),
                ...(block.kind === "problem"
                  ? {
                      workLines: block.layout.preferredWorkLines,
                      span: block.layout.columnSpan,
                    }
                  : {}),
                keep: Boolean(block.keepWithNext),
                node: block.semantic?.node?.kind,
              };
            });
            const first = blocks.get(page.blocks[0]?.blockId);
            pages.push({
              page: page.physicalPageIndex,
              component: first ? owners.get(first.block.id) : "cover",
              section: page.sectionTitle,
              key: page.sectionKey,
              template: first?.section.templateKey,
              top: first ? textbookBodyTopMm(first.section, first.block) : 17,
              bottom: first?.section.blocks.some(
                (block) => block.editorialStage === "opening",
              )
                ? 266
                : A4.bodyBottomMm,
              placements,
            });
          }
        }
        output.push({ id: spec.id, pages });
        console.log(`${spec.id} ${pages.length}쪽`);
      }
      await writeFile(
        "output/pdf/textbook-page-fill-20261216/consult-geometry.json",
        JSON.stringify(output, null, 2),
      );
    } finally {
      await fixture.close();
    }
  } finally {
    await browser.close();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
