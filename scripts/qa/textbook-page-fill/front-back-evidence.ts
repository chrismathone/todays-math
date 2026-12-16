// TEXTBOOK_PAGE_FLOW=on node --conditions=react-server --import tsx scripts/qa/textbook-page-fill/front-back-evidence.ts
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import {
  createTextbookRenderModel,
  type RenderBlock,
} from "@/lib/textbook/render/model";
import { withTextbookPageReferences } from "@/lib/textbook/render/pageReferences";
import {
  measureTextbookChunk,
  planTextbookChunks,
  renderSolutionsPdf,
  renderTextbookChunk,
  type RenderTextbookChunkInput,
} from "@/lib/textbook/render/server";
import { qaDraftPageFlow as draftPageFlow } from "../textbook/draft-page-flow";
import { censusCases, localFixture } from "./fixtures";
import { rasterPdf } from "./ink";

type Base = Pick<
  Extract<RenderTextbookChunkInput, { mode: "draft" }>,
  | "exchange"
  | "readAsset"
  | "browser"
  | "officialOrigin"
  | "mode"
  | "draftPageFlow"
>;

async function reserve(base: Base) {
  const chunks = [];
  let next = 1;
  for (const sectionIndices of planTextbookChunks(base.exchange, 4, {
    draftPageFlow: base.draftPageFlow,
  })) {
    const layout = await measureTextbookChunk({
      ...base,
      sectionIndices,
      firstPhysicalPageIndex: next,
      variant: "student",
    });
    chunks.push({ layout, sectionIndices, firstPhysicalPageIndex: next });
    next = layout.nextPhysicalPageIndex;
  }
  return chunks;
}

type Chunk = Awaited<ReturnType<typeof reserve>>[number];

function render(
  base: Base,
  chunks: Chunk[],
  chunk: Chunk,
  variant: "student" | "teacher",
) {
  return renderTextbookChunk({
    ...base,
    sectionIndices: chunk.sectionIndices,
    firstPhysicalPageIndex: chunk.firstPhysicalPageIndex,
    referencePages: chunks.flatMap(({ layout }) => layout.pages),
    variant,
    ...(variant === "student"
      ? { reservedPages: chunk.layout.pages }
      : { studentPages: chunk.layout.pages }),
  });
}

const dir = path.resolve(
  "output/pdf/textbook-page-fill-20261216/flow-on-pairs/examples",
);
async function writePage(name: string, pdf: Uint8Array, index: number) {
  const prefix = path.join(dir, name);
  await writeFile(`${prefix}.pdf`, pdf);
  await rasterPdf(`${prefix}.pdf`, prefix, index);
  console.log(`${prefix}.png`);
}

function references(block: RenderBlock) {
  return block.semantic?.node?.kind === "references"
    ? block.semantic.node.entries
    : [];
}

async function main() {
  assert(draftPageFlow, "Run with TEXTBOOK_PAGE_FLOW=on");
  const browser = await launchExportBrowser();
  const fixture = await localFixture();
  try {
    const { exchange, readAsset } = await fixture.assemble(censusCases[0]);
    const base = {
      exchange,
      readAsset,
      browser,
      officialOrigin: "https://textbook.invalid",
      mode: "draft" as const,
      draftPageFlow,
    };
    const model = createTextbookRenderModel(exchange, "student");
    const on = await reserve(base);
    await mkdir(dir, { recursive: true });
    const pages = on.flatMap(({ layout }) => layout.pages);
    const filled = withTextbookPageReferences(model, pages);
    const byId = new Map(
      model.sections.flatMap((section) =>
        section.blocks.map((block) => [block.id, block] as const),
      ),
    );
    const toc = filled.sections
      .flatMap((section) => section.blocks)
      .filter((block) => block.semantic?.activity === "tableOfContents")
      .flatMap(references);
    for (const [activity, name] of [
      ["learningPlan", "학생용-학습안내와학습계획"],
      ["typeIndex", "학생용-개념색인과유형색인"],
    ] as const) {
      const joinsActivity = (placement: {
        inlineHeading?: true;
        blockId: string;
      }) =>
        placement.inlineHeading &&
        byId.get(placement.blockId)?.semantic?.activity === activity;
      const chunk = on.find(({ layout }) =>
        layout.pages.some((page) => page.blocks.some(joinsActivity)),
      );
      assert(chunk, `Missing inline ${activity}`);
      const result = await render(base, on, chunk, "student");
      const teacher = await render(base, on, chunk, "teacher");
      assert.deepEqual(teacher.pages, result.pages);
      const index = result.pages.findIndex((page) =>
        page.blocks.some(joinsActivity),
      );
      const joined = result.pages[index];
      assert.equal(
        toc.find((entry) => entry.targetSectionKey === joined.sectionKey)
          ?.pageLabel,
        joined.printedPageLabel,
      );
      const right = byId.get(joined.blocks.find(joinsActivity)!.blockId)!;
      assert.equal(
        toc.find((entry) => entry.targetSectionKey === right.sectionKey)
          ?.pageLabel,
        joined.printedPageLabel,
      );
      if (activity === "learningPlan") {
        assert.match(
          result.html,
          /학습 예정일[\s\S]*학습한 날[\s\S]*스스로 설명/,
        );
        assert.match(result.html, /□/);
      }
      await writePage(name, result.pdf, index + 1);
    }

    const items = on.flatMap(({ layout }) => layout.pageMap);
    for (const block of filled.sections.flatMap((section) => section.blocks)) {
      for (const entry of references(block)) {
        if (entry.targetItemId)
          assert.equal(
            entry.pageLabel,
            items.find(({ itemId }) => itemId === entry.targetItemId)
              ?.printedPageLabel,
          );
        if (entry.targetConceptId) {
          const firstDefinition = pages.find((page) =>
            page.blocks.some(({ blockId }) => {
              const semantic = byId.get(blockId)?.semantic;
              return (
                semantic?.activity === "concepts" &&
                semantic.node?.kind === "concept" &&
                semantic.node.conceptId === entry.targetConceptId
              );
            }),
          );
          assert.equal(entry.pageLabel, firstDefinition?.printedPageLabel);
        }
      }
    }
    const solutions = await renderSolutionsPdf({
      ...base,
      studentChunks: on.map(({ sectionIndices, layout }) => ({
        sectionIndices,
        pages: layout.pages,
      })),
    });
    for (const item of items) {
      const tag = solutions.html.match(
        new RegExp(`data-solution-item="${item.itemId}"[^>]*`),
      )?.[0];
      assert(
        tag?.includes(
          `data-student-label="${item.printedPageLabel.padStart(3, "0")}"`,
        ),
      );
    }

    // The marked answer in the first-phase PNG is a concept-map recall block.
    const answerBlock = model.sections
      .find((section) =>
        section.blocks.some(
          (block) =>
            block.kind === "recall" &&
            block.semantic?.activity === "conceptMap" &&
            block.questionRows?.some(
              ({ prompt }) => prompt.includes("258") && prompt.includes("134"),
            ),
        ),
      )
      ?.blocks.find(
        (block) =>
          block.kind === "recall" &&
          block.questionRows?.some(
            ({ prompt }) => prompt.includes("258") && prompt.includes("134"),
          ),
      );
    assert(answerBlock, "The marked recall question was not found");
    const offBase = { ...base, draftPageFlow: false };
    const off = await reserve(offBase);
    const offChunk = off.find(({ layout }) =>
      layout.pages.some((page) =>
        page.blocks.some((block) => block.blockId === answerBlock.id),
      ),
    );
    assert(offChunk, "The same question was not laid out with the switch off");
    const teacherOff = await render(offBase, off, offChunk, "teacher");
    const offIndex = teacherOff.pages.findIndex((page) =>
      page.blocks.some((block) => block.blockId === answerBlock.id),
    );
    await writePage("교사용-답겹침-스위치끔", teacherOff.pdf, offIndex + 1);
    console.log(
      `교사용 스위치 끔 ${teacherOff.pages[offIndex].physicalPageIndex}쪽`,
    );
    const introPages = (rows: typeof pages) =>
      rows.flatMap((page) => {
        const part = page.blocks
          .map(({ blockId }) => byId.get(blockId)?.unitIntroPart)
          .find(Boolean);
        return part ? [`${page.physicalPageIndex}(${part})`] : [];
      });
    console.log(
      `단원 도입 쪽 번호 끔 ${introPages(off.flatMap(({ layout }) => layout.pages))} · 켬 ${introPages(pages)}`,
    );
  } finally {
    await browser.close();
    await fixture.close();
  }
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
