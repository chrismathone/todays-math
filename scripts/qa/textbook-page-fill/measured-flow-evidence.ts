// TEXTBOOK_PAGE_FLOW=on node --conditions=react-server --import tsx scripts/qa/textbook-page-fill/measured-flow-evidence.ts
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import { planMeasuredTextbookChunks } from "@/lib/textbook/render/chunkPlan.server";
import { createTextbookRenderModel } from "@/lib/textbook/render/model";
import { renderTextbookChunk } from "@/lib/textbook/render/server";
import { TEXTBOOK_BOUNDED_FLOW_TEMPLATE_VERSION } from "@/lib/textbook/render/versions";
import { censusCases, localFixture } from "./fixtures";
import { rasterPdf } from "./ink";

async function main() {
  const browser = await launchExportBrowser();
  const fixture = await localFixture();
  try {
    const dir = path.resolve(
      "output/pdf/textbook-page-fill-20261216/flow-on-measured/examples",
    );
    await mkdir(dir, { recursive: true });
    const writePage = async (name: string, pdf: Uint8Array, index: number) => {
      const prefix = path.join(dir, name);
      await writeFile(`${prefix}.pdf`, pdf);
      await rasterPdf(`${prefix}.pdf`, prefix, index);
      console.log(`${prefix}.png`);
    };
    for (const spec of censusCases) {
      const { exchange, readAsset } = await fixture.assemble(
        { ...spec, size: 1, profile: "practice", quota: 2 },
        (input) => {
          input.includeConcepts = true;
          input.components = {
            ...input.components!,
            practice: false,
            concepts: true,
            basicCheck: true,
          };
        },
      );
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
      };
      const chunks = await planMeasuredTextbookChunks(
        { ...shared, publicationContract: 2 },
        browser,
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
              activities.get(placement.blockId) === "basicCheck" &&
              page.blocks
                .slice(0, i)
                .some(
                  (previous) => activities.get(previous.blockId) === "concepts",
                ),
          ),
        );
        if (onIndex < 0) continue;
        await writePage(
          "학생용-개념-기본확인-같은쪽",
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
          "교사용-개념-기본확인-같은쪽",
          teacher.pdf,
          onIndex + 1,
        );

        const previous = await renderTextbookChunk({
          ...base,
          exchange: {
            ...exchange,
            edition: { ...exchange.edition, status: "published" },
            templateVersion: TEXTBOOK_BOUNDED_FLOW_TEMPLATE_VERSION,
          },
          variant: "student",
        });
        const oldIndex = previous.pages.findIndex(({ blocks }) =>
          blocks.some(
            ({ blockId }) => activities.get(blockId) === "basicCheck",
          ),
        );
        assert(oldIndex >= 0);
        assert(
          !previous.pages[oldIndex].blocks.some(
            ({ blockId }) => activities.get(blockId) === "concepts",
          ),
        );
        await writePage("v4-기본확인-별도쪽", previous.pdf, oldIndex + 1);
        console.log(
          spec.id,
          "v5",
          current.pages.map(({ physicalPageIndex }) => physicalPageIndex),
          "v4",
          previous.pages.map(({ physicalPageIndex }) => physicalPageIndex),
        );
        return;
      }
    }
    throw new Error("No short concept-and-confirmation sample fit");
  } finally {
    await fixture.close();
    await browser.close();
  }
}
void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
