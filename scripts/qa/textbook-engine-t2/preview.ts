/** Generate offline HTML with the existing middle preview renderer.
 * The companion measure-preview.py uses exactly one Orca browser page. */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import katex from "katex";
import { middlePreviewHtml } from "../../middle/preview";
import {
  generateMiddleProblem,
  registeredTypes,
} from "../../../src/lib/middle/generate";
import { createRng } from "../../../src/lib/elementary/rng";

const OUT = "/Volumes/새 볼륨/today-backups/textbook-engine-t2-preview";
const EVIDENCE = "docs/planning/tracks/reports/textbook-engine-t2";
const seeds = [20261129, 173, 9049];
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const keys = new Set(
  registeredTypes()
    .filter((e) => e.rpmMinor === "교과서 문자와 식")
    .map((e) => e.key),
);
for (const line of readFileSync(
  path.join(EVIDENCE, "replacement-ledger.jsonl"),
  "utf8",
)
  .trim()
  .split("\n")) {
  if (line) keys.add((JSON.parse(line) as { typeKey: string }).typeKey);
}
const katexDir = path.resolve("node_modules/katex/dist");
const css = readFileSync(path.join(katexDir, "katex.min.css"), "utf8").replace(
  /url\((fonts\/[^)]+)\)/g,
  (_, file: string) =>
    `url(data:font/${file.endsWith("woff2") ? "woff2" : "woff"};base64,${readFileSync(path.join(katexDir, file)).toString("base64")})`,
);
const bodyFont = readFileSync("public/fonts/NotoSerifKR-subset.woff2").toString(
  "base64",
);
const fontCss = `@font-face{font-family:"TM Noto Serif KR";src:url(data:font/woff2;base64,${bodyFont}) format("woff2");font-weight:100 900} .content,.ans,.sol{font-family:"TM Noto Serif KR",serif;word-break:keep-all;overflow-wrap:anywhere}`;

async function main() {
  mkdirSync(OUT, { recursive: true });
  const results = [];
  for (const key of [...keys].sort()) {
    const items = seeds.map((seed) => generateMiddleProblem(key, seed));
    const strictErrors: string[] = [];
    for (const p of items)
      for (const text of [p.content, p.answer, p.solution]) {
        for (const m of text.matchAll(/\$([^$]+)\$/g)) {
          try {
            katex.renderToString(m[1]!, {
              throwOnError: true,
              strict: "error",
            });
          } catch (error) {
            strictErrors.push(String(error));
          }
        }
      }
    const { html, figureErrors } = await middlePreviewHtml(items, seeds[0]!);
    const file = `${key.split("|").at(-1)}-${hash(key).slice(0, 8)}.html`;
    let sampleIndex = 0;
    const local = html
      .replace(
        /<link rel="stylesheet" href="https:[^"]+"\/>/,
        `<style>${css}\n${fontCss}</style>`,
      )
      .replaceAll(`(seed ${seeds[0]})`, `(seeds ${seeds.join(", ")})`)
      .replace(
        /<div class="meta">/g,
        () => `<div class="meta">seed ${seeds[sampleIndex++]} · `,
      );
    writeFileSync(path.join(OUT, file), local);
    const entry = registeredTypes().find((e) => e.key === key)!;
    results.push({
      key,
      title: entry.rpmTitle,
      unitSection: entry.unitSection,
      declaredDifficulty: entry.handler(createRng(1)).difficulty,
      publicDifficulties: [...new Set(items.map((p) => p.difficulty))],
      seeds,
      file,
      contentSha256: hash(JSON.stringify(items)),
      strictErrors,
      figureErrors,
    });
  }
  writeFileSync(
    path.join(OUT, "index.html"),
    `<!doctype html><meta charset="utf-8"><title>T2 검수용 미리보기</title><h1>T2 검수용 미리보기</h1><p>씨앗 ${seeds.join(", ")} · 실제 인쇄 검수와 별도</p><ul>${results.map((r) => `<li><a href="${r.file}">${r.key}</a></li>`).join("\n")}</ul>`,
  );
  const summary = {
    types: results.length,
    samples: results.length * seeds.length,
    seeds,
    strictKatexErrors: results.reduce((n, r) => n + r.strictErrors.length, 0),
    figureErrors: results.reduce((n, r) => n + r.figureErrors.length, 0),
  };
  writeFileSync(
    path.join(EVIDENCE, "preview-generation.json"),
    JSON.stringify({ summary, results }, null, 2) + "\n",
  );
  console.log(JSON.stringify(summary));
  if (summary.strictKatexErrors || summary.figureErrors) process.exitCode = 1;
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
