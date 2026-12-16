import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import { createTextbookRenderModel } from "@/lib/textbook/render/model";
import { renderTextbookChunk } from "@/lib/textbook/render/server";
import { qaDraftPageFlow } from "../textbook/draft-page-flow";
import { censusCases, localFixture } from "./fixtures";
import { rasterPdf } from "./ink";

async function main() {
  const fixture = await localFixture();
  const browser = await launchExportBrowser();
  try {
    const { exchange, readAsset } = await fixture.assemble(censusCases[0]);
    const { sections } = createTextbookRenderModel(exchange, "student");
    const index = sections.findIndex((section) =>
      section.blocks.some(
        (block) => block.semantic?.activity === "preparation",
      ),
    );
    assert.equal(
      sections[index + 1].blocks[0].semantic?.activity,
      "errorCheck",
    );
    const result = await renderTextbookChunk({
      exchange,
      readAsset,
      browser,
      sectionIndices: [index, index + 1],
      firstPhysicalPageIndex: 11,
      officialOrigin: "https://textbook.invalid",
      variant: "student",
      mode: "draft",
      draftPageFlow: qaDraftPageFlow,
    });
    const [previous, incoming] = result.pages.slice(-2);
    const inline = result.pages
      .flatMap((page) =>
        page.blocks
          .filter(({ inlineHeading }) => inlineHeading)
          .map(({ blockId }) => ({ blockId, index: page.physicalPageIndex })),
      )
      .find(({ blockId }) => blockId === sections[index + 1].blocks[0].id);
    if (qaDraftPageFlow) {
      assert(inline, "Expected the error-checking heading on the joined page");
    } else {
      assert.equal(previous.physicalPageIndex, 12);
      assert.equal(incoming.physicalPageIndex, 13);
    }
    const y = inline
      ? 0
      : Math.max(
          ...previous.blocks.map((block) => block.yMm + block.heightMm),
        ) + 4;
    const dir = path.resolve(
      "output/pdf/textbook-page-fill-20261216/heading-options",
    );
    await mkdir(dir, { recursive: true });
    const page = await browser.newPage();
    await page.emulateMediaType("print");
    await page.setRequestInterception(true);
    page.on(
      "request",
      (request) =>
        void (request.url().startsWith("data:")
          ? request.continue()
          : request.abort()),
    );
    for (const option of ["A", "B", "C"]) {
      await page.setContent(result.html);
      await page.evaluate(
        async ({ option, y, incoming, inline, previousIndex }) => {
          const kept = document.querySelector<HTMLElement>(
            `[data-textbook-page="${inline?.index ?? previousIndex}"]`,
          )!;
          let heading: HTMLElement;
          if (inline) {
            heading = kept.querySelector<HTMLElement>(
              `[data-block-id="${CSS.escape(inline.blockId)}"] .tb-inline-heading h3`,
            )!;
          } else {
            const moved = document.querySelector<HTMLElement>(
              `[data-textbook-page="${incoming.physicalPageIndex}"]`,
            )!;
            heading = document.createElement("h3");
            heading.textContent = moved.querySelector(
              ".tb-section-heading",
            )!.textContent;
            heading.style.cssText = `position:absolute;left:13mm;right:18mm;top:${y}mm;margin:0;height:8mm;box-sizing:border-box;font:700 12pt/7mm TextbookPretendard;color:var(--tb-dark);`;
            kept.append(heading);
            const bodyTop = incoming.blocks[1].yMm;
            for (const block of incoming.blocks.slice(1)) {
              const node = moved.querySelector<HTMLElement>(
                `[data-block-id="${CSS.escape(block.blockId)}"]`,
              )!;
              node.style.left = `${block.xMm - 5}mm`;
              node.style.top = `${y + 12 + block.yMm - bodyTop}mm`;
              kept.append(node);
            }
          }
          heading.style.borderLeft = "0";
          heading.style.paddingLeft = "0";
          if (option === "A")
            heading.style.borderBottom = "0.65pt solid var(--tb-light)";
          if (option === "B") {
            heading.style.borderLeft = "1.25pt solid var(--tb-accent)";
            heading.style.paddingLeft = "3mm";
          }
          if (option === "C") {
            heading.style.background = "var(--tb-soft)";
            heading.style.paddingLeft = "3mm";
          }
          for (const article of document.querySelectorAll(".tb-paper")) {
            if (article !== kept) article.remove();
          }
          const fonts = await document.fonts.load(
            "700 12pt TextbookPretendard",
            "오류 점검",
          );
          if (!fonts.length) throw new Error("Missing product font");
          await document.fonts.ready;
        },
        {
          option,
          y,
          incoming,
          inline,
          previousIndex: previous.physicalPageIndex,
        },
      );
      const base = path.join(dir, `중간-머리-${option}`);
      await writeFile(
        `${base}.pdf`,
        await page.pdf({
          format: "A4",
          preferCSSPageSize: true,
          printBackground: true,
        }),
      );
      await rasterPdf(`${base}.pdf`, base, 1);
    }
  } finally {
    await browser.close();
    await fixture.close();
  }
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
