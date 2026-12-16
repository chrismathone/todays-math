// @vitest-environment node
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { launchExportBrowser } from "@/lib/export/pdfServer";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { styleConceptFigureSvg } from "@/lib/textbook/conceptFigureSvg";
import {
  inlineBundleCss,
  loadTextbookLocalBundle,
} from "@/lib/textbook/render/bundle.server";
import {
  renderBlockHtml,
  textbookHtmlDocument,
} from "@/lib/textbook/render/html";
import { renderTextbookMarkdown } from "@/lib/textbook/render/markdown";
import type { RenderBlock } from "@/lib/textbook/render/model";
import { renderTextbookChunk } from "@/lib/textbook/render/server";
import { conceptManuscriptWithFigure } from "../fixtures/textbookConceptFormats/2026-12/m1/withFigure";
import { SYNTHETIC_ORIGIN, textbookFixture } from "../helpers/textbookFixture";

describe.skipIf(process.env.TEXTBOOK_VISUAL_TEST !== "1")(
  "교재 개념 그림의 Chromium 지면",
  () => {
    it("라벨을 본문과 같은 크기로 찍고 그림과 캡션의 실제 높이로 페이지를 나눈다", async () => {
      const draft = conceptManuscriptWithFigure();
      const { id, size, alt, spec } = draft.figures![0]!;
      const rendered = await renderFigureSpec(spec, { strict: true });
      if (!rendered.ok) throw new Error(rendered.error);
      const figure = {
        id,
        size,
        alt,
        svg: styleConceptFigureSvg(rendered.svg),
      };
      const exchange = textbookFixture(1, 0);
      Object.assign(exchange.config, {
        schoolLevel: "middle",
        grade: 1,
        semester: 1,
        displayCode: "QA-M1-01-01",
      });
      exchange.units[0]!.title = "소인수분해";
      const section = exchange.units[0]!.sections[0]!;
      section.title = "소수와 합성수";
      section.templateKey = "concept-opening";
      section.blocks = draft.book.map((block) => ({
        blockId: block.blockId,
        kind: "text",
        markdown: "",
        semantic: {
          activity: "dialogue",
          node: {
            kind: "conceptBook",
            block,
            ...(block.kind === "figure" && { figure }),
          },
        },
      }));
      const browser = await launchExportBrowser();
      try {
        const print = () =>
          renderTextbookChunk({
            exchange,
            readAsset: async () => {
              throw new Error("개념서 그림은 원고에 들어 있습니다.");
            },
            officialOrigin: SYNTHETIC_ORIGIN,
            sectionIndices: [0],
            firstPhysicalPageIndex: 2,
            variant: "student",
            browser,
            mode: "draft",
            draftPageFlow: false,
          });
        const withFigure = await print();
        section.blocks = section.blocks.filter(
          ({ blockId }) => blockId !== "b-figure",
        );
        const withoutFigure = await print();
        const placements = withFigure.pages
          .flatMap((page) => page.blocks)
          .filter(({ blockId }) => blockId === "b-figure");
        expect(placements).toHaveLength(1);
        const placeNextHeading = (pages: typeof withFigure.pages) =>
          pages.flatMap((page) =>
            page.blocks
              .filter(({ blockId }) => blockId === "b8")
              .map(({ yMm }) => ({
                physicalPageIndex: page.physicalPageIndex,
                yMm,
              })),
          );
        const afterFigure = placeNextHeading(withFigure.pages);
        const without = placeNextHeading(withoutFigure.pages);
        expect(afterFigure).not.toEqual(without);
        const page = await browser.newPage();
        await page.setContent(withFigure.html, { waitUntil: "load" });
        await page.evaluate(() => document.fonts.ready);
        const book = await page.$eval('[data-block-id="b-figure"]', (block) => {
          const figure = block.querySelector("figure")!;
          const svg = figure.querySelector("svg")!;
          const caption = figure.querySelector("figcaption")!;
          const mm = 25.4 / 96;
          return {
            svgHeightMm: svg.getBoundingClientRect().height * mm,
            heightMm: figure.getBoundingClientRect().height * mm,
            fits:
              caption.getBoundingClientRect().bottom <=
              block.getBoundingClientRect().bottom + 1,
            breakInside: getComputedStyle(figure).breakInside,
          };
        });
        expect(book.svgHeightMm).toBeCloseTo(166 * 0.26, 1);
        expect(book.heightMm).toBeGreaterThan(book.svgHeightMm);
        expect(placements[0]!.heightMm).toBeGreaterThanOrEqual(book.heightMm);
        expect(book.fits).toBe(true);
        expect(book.breakInside).toBe("avoid");
        const output = process.env.TEXTBOOK_FIGURE_EVIDENCE_DIR;
        if (output) {
          const sheet = await page.$(
            '.tb-paper:has([data-block-id="b-figure"])',
          );
          await sheet!.screenshot({
            path: join(output, "lane-figure-store-book.png"),
          });
        }

        const base = {
          sourceBlockId: "figure",
          unitKey: "unit",
          sectionKey: "01-01",
        };
        const dialogue = draft.dialogue.find(({ kind }) => kind === "board")!;
        const lecture = draft.lecture.find(({ kind }) => kind === "board")!;
        const blocks: RenderBlock[] = [
          {
            ...base,
            id: "dialogue-board",
            kind: "dialogue",
            speakerId: "teacher",
            side: "left",
            expression: "neutral",
            portraitAssetId: "teacher",
            mirrorPortrait: false,
            markdown: dialogue.markdown,
            presentation: {
              kind: "board",
              lessonKey: "prime",
              lessonTitle: dialogue.lessonTitle,
            },
            boardFigure: figure,
          },
          {
            ...base,
            id: "lecture-board",
            kind: "text",
            markdown: "",
            semantic: {
              activity: "dialogue",
              node: {
                kind: "lecture",
                block: lecture,
                lessonStart: false,
                figure,
              },
            },
          },
          {
            ...base,
            id: "book-figure",
            kind: "text",
            markdown: "",
            semantic: {
              activity: "dialogue",
              node: {
                kind: "conceptBook",
                block: draft.book.find(({ kind }) => kind === "figure")!,
                figure,
              },
            },
          },
        ];
        const html = blocks.map((block) =>
          renderBlockHtml(block, { assetUrl: () => "", qrDataUrl: () => "" }),
        );
        const bundle = await loadTextbookLocalBundle();
        const fontCss = inlineBundleCss(bundle.fontCss, bundle.resources);
        const katexCss = inlineBundleCss(bundle.katexCss, bundle.resources);
        const specimen = (contents: string, css = "") =>
          textbookHtmlDocument(
            "교재 개념 그림",
            `<main class="tb-paper figure-specimen">${contents}</main>`,
            fontCss,
            `${katexCss}\n${css}`,
          );
        const boardPanel = `<section class="figure-boards"><h2>대화형 판서</h2>${html[0]}<h2>강의형 판서</h2>${html[1]}</section>`;
        const bookPanel = `<section class="figure-book"><h2>개념서형</h2>${html[2]}<div class="tb-concept-book" id="body-digit">${renderTextbookMarkdown("$3$")}</div></section>`;
        const css =
          ".tb-paper.figure-specimen{padding:12mm 14mm}.figure-specimen h2{font-size:11pt;margin:5mm 0 4mm}.figure-specimen .tb-concept-figure-book{--tb-accent:#9e4b24}.figure-specimen .tb-lecture-board{--tb-board-bg:#3e3453;--tb-board-ink:#ffedcc;--tb-board-frame:#885e42}";
        await page.setContent(specimen(boardPanel + bookPanel, css), {
          waitUntil: "load",
        });
        const label = await page.evaluate(async () => {
          await document.fonts.ready;
          const digit = document.querySelector(
            "#body-digit .katex-html .mord",
          )!;
          const font = getComputedStyle(digit);
          const bigFont = `${font.fontStyle} ${font.fontWeight} ${parseFloat(font.fontSize) * 8}px ${font.fontFamily}`;
          await document.fonts.load(bigFont, "3");
          const ctx = document.createElement("canvas").getContext("2d")!;
          ctx.font = bigFont;
          const ink = ctx.measureText("3");
          const glyph = document
            .querySelector(
              '.tb-concept-figure-book [data-label="3"] path:last-child',
            )!
            .closest('[data-label="3"]')!
            .querySelectorAll("path");
          const pxToMm = 25.4 / 96;
          return {
            bodyMm:
              ((ink.actualBoundingBoxAscent + ink.actualBoundingBoxDescent) /
                8) *
              pxToMm,
            labelMm:
              glyph[glyph.length - 1]!.getBoundingClientRect().height * pxToMm,
          };
        });
        expect(label.labelMm / label.bodyMm).toBeGreaterThanOrEqual(0.9);
        expect(label.labelMm / label.bodyMm).toBeLessThanOrEqual(1.1);
        const colors = await page.$$eval(".tb-concept-figure svg", (svgs) =>
          svgs.map((svg) => ({
            stroke: getComputedStyle(svg.querySelector("line")!).stroke,
            fill: getComputedStyle(svg.querySelector("[data-region]")!).fill,
            halo: getComputedStyle(svg.querySelector("[data-halo] > g")!)
              .stroke,
          })),
        );
        expect(colors[0]).toMatchObject({
          stroke: "rgb(244, 242, 232)",
          halo: "rgb(46, 74, 59)",
        });
        expect(colors[1]).toMatchObject({
          stroke: "rgb(255, 237, 204)",
          halo: "rgb(62, 52, 83)",
        });
        expect(colors[2]).toMatchObject({
          stroke: "rgb(38, 61, 50)",
          halo: "rgb(255, 255, 255)",
        });
        expect(colors[2]!.fill).toMatch(/0\.619608.*\/ 0\.18/);
        if (output) {
          const board = await page.$(".figure-boards");
          await board!.screenshot({
            path: join(output, "lane-figure-store-boards.png"),
          });
          await page.setContent(
            specimen(bookPanel + boardPanel, `${css}#body-digit{display:none}`),
            { waitUntil: "load" },
          );
          const pdf = await page.pdf({
            printBackground: true,
            preferCSSPageSize: true,
          });
          await writeFile(join(tmpdir(), "cf-figure-store-print.pdf"), pdf);
          await writeFile(
            join(tmpdir(), "cf-figure-store-measurements.json"),
            JSON.stringify({
              ...label,
              ...book,
              placementMm: placements[0]!.heightMm,
              pages: [withoutFigure.pages.length, withFigure.pages.length],
              nextHeading: [without, afterFigure],
            }),
          );
        }
      } finally {
        await browser.close();
      }
    }, 90_000);
  },
);
