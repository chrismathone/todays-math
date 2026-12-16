// TEXTBOOK_PAGE_FLOW=on node --conditions=react-server --import tsx scripts/qa/textbook-page-fill/flow-evidence.ts
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import {
  measureTextbookChunk,
  planTextbookChunks,
  renderSolutionsPdf,
  renderTextbookChunk,
} from "@/lib/textbook/render/server";
import { qaDraftPageFlow as draftPageFlow } from "../textbook/draft-page-flow";
import { censusCases, localFixture } from "./fixtures";
import { rasterPdf } from "./ink";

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
    const chunks = [];
    let next = 1;
    for (const sectionIndices of planTextbookChunks(exchange, 4, {
      draftPageFlow,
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
    const referencePages = chunks.flatMap(({ layout }) => layout.pages);
    const dir = path.resolve(
      "output/pdf/textbook-page-fill-20261216/flow-on/examples",
    );
    await mkdir(dir, { recursive: true });
    const writePage = async (name: string, pdf: Uint8Array, index: number) => {
      const prefix = path.join(dir, name);
      await writeFile(`${prefix}.pdf`, pdf);
      await rasterPdf(`${prefix}.pdf`, prefix, index);
      console.log(`${prefix}.png`);
    };

    const withProblems = chunks.find(({ layout }) =>
      layout.pages.some(
        (page) =>
          page.blocks.some((block) => block.inlineHeading) &&
          page.blocks.some((block) => block.itemId),
      ),
    )!;
    const withRecall = chunks.find(({ layout }) =>
      layout.pages.some((page) =>
        page.blocks.some((block) => block.inlineHeading),
      ),
    )!;
    assert(withProblems && withRecall);
    const render = (
      chunk: typeof withProblems,
      variant: "student" | "teacher",
    ) =>
      renderTextbookChunk({
        ...base,
        sectionIndices: chunk.sectionIndices,
        firstPhysicalPageIndex: chunk.firstPhysicalPageIndex,
        referencePages,
        variant,
        ...(variant === "student"
          ? { reservedPages: chunk.layout.pages }
          : { studentPages: chunk.layout.pages }),
      });
    const studentRecall = await render(withRecall, "student");
    const recallIndex = studentRecall.pages.findIndex((page) =>
      page.blocks.some((block) => block.inlineHeading),
    );
    const recallPage = studentRecall.pages[recallIndex];
    const recallHtml = studentRecall.html
      .split(`data-textbook-page="${recallPage.physicalPageIndex}"`)[1]
      .split("</article>")[0];
    assert.match(recallHtml, /data-inline-stage="application"[^>]*>설명·적용/);
    assert.match(
      recallHtml,
      /문장이 옳으면 ○, 틀리면 ×에 표시하고 그 이유를 쓰시오/,
    );
    assert.equal((recallHtml.match(/이름 __________/g) ?? []).length, 1);
    await writePage(
      "학생용-준비학습과오류점검",
      studentRecall.pdf,
      recallIndex + 1,
    );
    const studentProblems = await render(withProblems, "student");
    const pageIndex = studentProblems.pages.findIndex(
      (page) =>
        page.blocks.some((block) => block.inlineHeading) &&
        page.blocks.some((block) => block.itemId),
    );
    const teacherProblems = await render(withProblems, "teacher");
    assert.deepEqual(teacherProblems.pages, studentProblems.pages);
    await writePage("학생용-문제활동", studentProblems.pdf, pageIndex + 1);
    await writePage("교사용-같은문제활동", teacherProblems.pdf, pageIndex + 1);
    const label = String(
      studentProblems.pages[pageIndex].physicalPageIndex,
    ).padStart(3, "0");
    const solutions = await renderSolutionsPdf({
      ...base,
      studentChunks: chunks.map(({ sectionIndices, layout }) => ({
        sectionIndices,
        pages: layout.pages,
      })),
    });
    const solutionIndex = solutions.sheets.findIndex(({ html }) =>
      html.includes(`학생용 ${label}쪽`),
    );
    assert(solutionIndex >= 0, `Missing student page reference ${label}`);
    await writePage("별책-학생용쪽인용", solutions.pdf, solutionIndex + 1);
  } finally {
    await browser.close();
    await fixture.close();
  }
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
