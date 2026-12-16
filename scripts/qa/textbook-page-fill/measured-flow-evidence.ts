// TEXTBOOK_PAGE_FLOW=on node --conditions=react-server --import tsx scripts/qa/textbook-page-fill/measured-flow-evidence.ts
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import { planMeasuredTextbookChunks } from "@/lib/textbook/render/chunkPlan.server";
import { createTextbookRenderModel } from "@/lib/textbook/render/model";
import { renderTextbookChunk } from "@/lib/textbook/render/server";
import { qaDraftPageFlow as draftPageFlow } from "../textbook/draft-page-flow";
import { censusCases, localFixture } from "./fixtures";
import { rasterPdf } from "./ink";

async function main() {
  assert(draftPageFlow, "Run with TEXTBOOK_PAGE_FLOW=on");
  const browser = await launchExportBrowser();
  const fixture = await localFixture();
  try {
    const dir = path.resolve(
      "output/pdf/textbook-page-fill-20261216/flow-on-final/examples",
    );
    await mkdir(dir, { recursive: true });
    const writePage = async (name: string, pdf: Uint8Array, index: number) => {
      const prefix = path.join(dir, name);
      await writeFile(`${prefix}.pdf`, pdf);
      await rasterPdf(`${prefix}.pdf`, prefix, index);
      console.log(`${prefix}.png`);
    };
    const spec = censusCases.find(({ id }) => id === "g1-dialogue")!;
    const { exchange, readAsset } = await fixture.assemble(spec);
    const model = createTextbookRenderModel(exchange, "student");
    const activities = new Map(
      model.sections.flatMap(({ blocks }) =>
        blocks.map(({ id, semantic }) => [id, semantic?.activity] as const),
      ),
    );
    const shared = {
      exchange,
      readAsset,
      browser,
      officialOrigin: "https://textbook.invalid",
      mode: "draft" as const,
      draftPageFlow,
    };
    const chunks = await planMeasuredTextbookChunks(
      { ...shared, publicationContract: 2 },
      browser,
      draftPageFlow,
    );
    let next = exchange.config.print.firstPhysicalPageIndex;
    for (const sectionIndices of chunks) {
      const base = {
        ...shared,
        sectionIndices,
        firstPhysicalPageIndex: next,
      };
      const current = await renderTextbookChunk({
        ...base,
        variant: "student",
      });
      next = current.nextPhysicalPageIndex;
      const onIndex = current.pages.findIndex((page) =>
        page.blocks.some(
          (placement, i) =>
            placement.inlineHeading &&
            activities.get(placement.blockId) === "errorCheck" &&
            page.blocks
              .slice(0, i)
              .some(
                (previous) =>
                  activities.get(previous.blockId) === "preparation",
              ),
        ),
      );
      if (onIndex < 0) continue;
      await writePage(
        "학생용-준비학습-오류점검-같은쪽",
        current.pdf,
        onIndex + 1,
      );

      const teacher = await renderTextbookChunk({
        ...base,
        variant: "teacher",
        studentPages: current.pages,
      });
      assert.deepEqual(teacher.pages, current.pages);
      await writePage(
        "교사용-준비학습-오류점검-같은쪽",
        teacher.pdf,
        onIndex + 1,
      );

      console.log(spec.id, current.pages[onIndex].physicalPageIndex);
      return;
    }
    throw new Error("No preparation and error-checking sample fit");
  } finally {
    await fixture.close();
    await browser.close();
  }
}
void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
