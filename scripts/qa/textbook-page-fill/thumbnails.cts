// node --import tsx scripts/qa/textbook-page-fill/thumbnails.cts
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import {
  QUICK_CREATE_COMPONENT_LIST,
  QUICK_CREATE_CONCEPT_FORMATS,
  type QuickCreateConceptFormat,
} from "@/components/textbook/quickCreateComponentList";
import {
  DEFAULT_TEXTBOOK_THEME,
  themeAccentFamily,
  themeBubbleEdge,
} from "@/contracts/textbookQuickCreateLayout.contract";

const requireModule = createRequire(__filename);
// Render the CSS module's real rules in an isolated document using the original class names.
const classes = new Proxy({}, { get: (_target, key) => key });
requireModule.extensions[".css"] = (module) => {
  module.exports = { __esModule: true, default: classes };
};
Object.assign(globalThis, { React });
const { QuickCreateMiniPage } = requireModule(
  "../../../src/components/textbook/QuickCreateMiniPage",
) as typeof import("../../../src/components/textbook/QuickCreateMiniPage");
delete requireModule.extensions[".css"];

const theme = DEFAULT_TEXTBOOK_THEME;
const colors = {
  accent: theme.accent,
  "accent-soft": themeAccentFamily(theme.accent).soft,
  student1: theme.student1,
  "student1-line": themeBubbleEdge("student1", theme.student1),
  student2: theme.student2,
  "student2-line": themeBubbleEdge("student2", theme.student2),
  teacher: theme.teacher,
  "teacher-line": themeBubbleEdge("teacher", theme.teacher),
  board: theme.board,
  concept: theme.conceptBox,
};
const width = 128;
const height = (width * 297) / 210;
const cards = QUICK_CREATE_COMPONENT_LIST.flatMap(
  ({ key: component, label }) => {
    const formats: QuickCreateConceptFormat[] =
      component === "dialogue"
        ? QUICK_CREATE_CONCEPT_FORMATS.map(({ key }) => key)
        : ["dialogue"];
    return formats.map((format) => ({
      component,
      format,
      label,
      markup: renderToStaticMarkup(
        React.createElement(QuickCreateMiniPage, {
          component,
          title: "초3 1학기",
          format,
        }),
      ),
    }));
  },
);

async function main() {
  const out = path.resolve("output/pdf/textbook-page-fill-20261216/thumbnails");
  await mkdir(out, { recursive: true });
  const css = await readFile(
    "src/components/textbook/QuickCreateMiniPage.module.css",
    "utf8",
  );
  const browser = await launchExportBrowser();
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1080, height: 950, deviceScaleFactor: 2 });
    await page.setRequestInterception(true);
    page.on("request", (request) => void request.abort());
    const vars = Object.entries(colors)
      .map(([slot, value]) => `--qc-${slot}:${value}`)
      .join(";");
    await page.setContent(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>
      ${css}
      :root{${vars}} body{display:grid;grid-template-columns:repeat(7,${width}px);gap:12px;font:12px sans-serif}
      figure{margin:0} .sample{width:${width}px;height:${height}px} figcaption{padding-top:4px;height:28px}
      </style></head><body>${cards
        .map(
          ({ markup, label, format, component }) =>
            `<figure><div class="sample">${markup}</div><figcaption>${label}${component === "dialogue" ? " · " + format : ""}</figcaption></figure>`,
        )
        .join("")}</body></html>`);
    const nodes = await page.$$(".sample");
    const metrics = [];
    for (const [index, node] of nodes.entries()) {
      const { component, format, label } = cards[index];
      const png = path.join(
        out,
        `${component}${component === "dialogue" ? "-" + format : ""}.png`,
      );
      const bytes = await node.screenshot({ path: png });
      const { data, info } = await sharp(bytes)
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      // Thumbnail decorations intentionally count. Use the sheet's CSS vertical padding.
      const lo = Math.ceil(width * 0.09 * 2);
      const hi = Math.floor(info.height - width * 0.08 * 2);
      const rows = [];
      for (let y = lo; y < hi; y++) {
        let paint = 0;
        for (let x = 2; x < info.width - 2; x++) {
          const i = (y * info.width + x) * info.channels;
          if (Math.min(data[i], data[i + 1], data[i + 2]) < 246) paint++;
        }
        if (paint >= 4) rows.push(y);
      }
      metrics.push({
        component,
        format,
        label,
        fill: rows.length
          ? (100 * (rows.at(-1)! + 1 - rows[0])) / (hi - lo)
          : 0,
        png,
      });
    }
    await page.screenshot({ path: path.join(out, "all.png"), fullPage: true });
    await writeFile(
      path.join(out, "metrics.json"),
      JSON.stringify(metrics, null, 2),
    );
  } finally {
    await browser.close();
  }
}
main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
