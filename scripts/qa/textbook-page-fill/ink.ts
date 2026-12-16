import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { Browser, Page } from "puppeteer-core";
import katex from "katex";
import sharp from "sharp";
import {
  inlineBundleCss,
  loadTextbookLocalBundle,
} from "@/lib/textbook/render/bundle.server";
import { textbookHtmlDocument } from "@/lib/textbook/render/html";

const exec = promisify(execFile);
export const dpi = 144;
const writingRules =
  ".tb-work-line,.tb-write-line,.tb-semantic-line,.tb-bank-rule,.tb-lecture-work-line,.tb-blank-keyword,.tb-intro-date>span";
// Paint changes only. Preserve positions, dimensions, borders' widths and image objects.
const inkCss = `
.tb-paper, .tb-paper :not(svg, svg *) {
  background-color: transparent !important;
  background-image: none !important;
  box-shadow: none !important;
  text-shadow: none !important;
}
.tb-paper :not(svg, svg *, .katex *, td, th, ${writingRules}) {
  border-color: transparent !important;
  outline-color: transparent !important;
}
.tb-paper :is(${writingRules}, td, th) { border-color: #868686 !important; }
.tb-paper :not(svg, svg *) { color: #000 !important; }
.tb-paper :not(svg, svg *)::before, .tb-paper :not(svg, svg *)::after {
  background-color: transparent !important;
  background-image: none !important;
  box-shadow: none !important;
  border-color: transparent !important;
}
.tb-paper .repeat-dot::before { background: currentColor !important; }
.tb-paper :is(.tb-header,.tb-footer,.tb-edge-tab,.tb-dialogue-page-note) { visibility: hidden !important; }
`;

async function ready(page: Page, html: string) {
  await page.setContent(html, { waitUntil: "load" });
  return page.evaluate(async () => {
    const body = await Promise.all(
      [400, 700].map((weight) =>
        document.fonts.load(
          `${weight} 13px TextbookPretendard`,
          "가나다 수학 ABC 123",
        ),
      ),
    );
    await document.fonts.ready;
    const faces = [...document.fonts].map(
      ({ family, weight, style, status }) => ({
        family,
        weight,
        style,
        status,
      }),
    );
    if (
      body.some((faces) => faces.length === 0) ||
      faces.some((face) => face.status === "error")
    )
      throw new Error("Product font was absent or failed to load");
    const element = document.querySelector(".tb-paper")!;
    if (
      getComputedStyle(element).fontFamily.split(",")[0] !==
      "TextbookPretendard"
    )
      throw new Error("TextbookPretendard is not the computed paper font");
    if (
      element.querySelector(".katex-html") &&
      !faces.some(
        ({ family, status }) =>
          family.startsWith("KaTeX_") && status === "loaded",
      )
    )
      throw new Error("Visible math did not load a KaTeX face");
    return faces.filter((face) => face.status === "loaded");
  });
}

export async function inkProbe(browser: Browser) {
  const page = await browser.newPage();
  try {
    await page.setViewport({ width: 820, height: 1150, deviceScaleFactor: 1 });
    const blocked: string[] = [];
    await page.setRequestInterception(true);
    page.on("request", (request) => {
      if (request.url().startsWith("data:")) void request.continue();
      else {
        blocked.push(request.resourceType());
        void request.abort();
      }
    });
    await page.emulateMediaType("print");
    const bundle = await loadTextbookLocalBundle();
    const html = textbookHtmlDocument(
      "글꼴 확인",
      `<article class="tb-paper"><p id="normal">가나다 수학</p><strong id="bold">가나다 수학</strong>${katex.renderToString(String.raw`\frac{x+1}{2}+\sqrt{3}`)}</article>`,
      inlineBundleCss(bundle.fontCss, bundle.resources),
      inlineBundleCss(bundle.katexCss, bundle.resources),
    );
    const faces = await ready(page, html);
    const cdp = await page.createCDPSession();
    await cdp.send("DOM.enable");
    await cdp.send("CSS.enable");
    const document = await cdp.send("DOM.getDocument");
    const actual = [];
    for (const selector of [
      "#normal",
      "#bold",
      ".katex-html .mathnormal",
      ".katex-html .mfrac .mord",
    ]) {
      const { nodeId } = await cdp.send("DOM.querySelector", {
        nodeId: document.root.nodeId,
        selector,
      });
      const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", {
        nodeId,
      });
      assert(
        fonts.some((f) => f.isCustomFont && f.glyphCount > 0),
        `Custom glyphs missing at ${selector}`,
      );
      assert(
        fonts.every((f) => f.isCustomFont),
        `Probe used fallback fonts at ${selector}`,
      );
      actual.push({ selector, fonts });
    }
    await cdp.detach();
    assert.deepEqual(blocked, []);
    return {
      proof: { faces, actual, browser: await browser.version() },
      async mask(originalHtml: string) {
        const loaded = await ready(page, originalHtml);
        const bounds = () =>
          page.$$eval(".tb-paper, .tb-block, .tb-block-inner", (nodes) =>
            nodes.map((node) => {
              const { x, y, width, height } = node.getBoundingClientRect();
              return [x, y, width, height];
            }),
          );
        const original = await bounds();
        await page.addStyleTag({ content: inkCss });
        assert.deepEqual(
          await bounds(),
          original,
          "Ink CSS changed paper geometry",
        );
        const pdf = await page.pdf({
          format: "A4",
          printBackground: true,
          preferCSSPageSize: true,
          timeout: 60_000,
        });
        assert.deepEqual(blocked, []);
        return { pdf, loaded };
      },
      close: () => page.close(),
    };
  } catch (error) {
    await page.close();
    throw error;
  }
}

export async function pdfFonts(pdfPath: string) {
  const { stdout } = await exec("pdffonts", [pdfPath]);
  const rows = stdout.trimEnd().split("\n").slice(2);
  assert(
    rows.some((row) => /NotoSansKR/.test(row) && /\byes\s+yes\b/.test(row)),
    "Product body font missing from PDF",
  );
  return rows.map((row) =>
    row
      .trim()
      .split(/\s+/)[0]
      .replace(/^[A-Z]{6}\+/, ""),
  );
}

export async function rasterPdf(pdf: string, prefix: string, page?: number) {
  const range =
    page === undefined
      ? []
      : ["-f", String(page), "-l", String(page), "-singlefile"];
  await exec("pdftoppm", ["-r", String(dpi), "-png", ...range, pdf, prefix]);
}

export interface BodyMm {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
export async function measureInk(png: string, body: BodyMm) {
  const { data, info } = await sharp(png)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  assert(
    Math.abs(info.width - (210 / 25.4) * dpi) <= 2 &&
      Math.abs(info.height - (297 / 25.4) * dpi) <= 2,
  );
  const x0 = Math.ceil((body.left * info.width) / 210);
  const x1 = Math.floor((body.right * info.width) / 210);
  const y0 = Math.ceil((body.top * info.height) / 297);
  const y1 = Math.floor((body.bottom * info.height) / 297);
  const rows: number[] = [];
  for (let y = y0; y < y1; y++) {
    let marked = 0;
    for (let x = x0; x < x1; x++) {
      const at = (y * info.width + x) * info.channels;
      const luma =
        0.2126 * data[at] + 0.7152 * data[at + 1] + 0.0722 * data[at + 2];
      if (luma < 210) marked++;
    }
    if (marked >= 4) rows.push(y);
  }
  const first = rows[0] ?? y0;
  const last = rows.length ? rows.at(-1)! + 1 : y0;
  return {
    fill: (100 * (last - first)) / (y1 - y0),
    reach: (100 * (last - y0)) / (y1 - y0),
    inkRows: (100 * rows.length) / (y1 - y0),
    firstInkMm: (first * 297) / info.height,
    lastInkMm: (last * 297) / info.height,
  };
}
