/**
 * 원고 그림 미리보기 — `figures[].spec`을 문제 추출과 같은 도형 엔진
 * (`renderFigureSpec` → `scripts/figure/render_spec.py`, 라벨 MathJax 조판)으로 그린다.
 *
 *   npx tsx scripts/textbook-formats/figures.ts <원고.json> <출력 폴더> [<그림 id> ...] [--styled]
 *
 * 그림마다 `<id>.json`(스펙) · `<id>.svg`를 쓰고, macOS면 `<id>.svg.png`도 만든다(qlmanage).
 * 치수를 빼고 그리는 너그러운 길은 쓰지 않는다(strict) — 원고가 적은 치수는 다 찍혀야 한다.
 * 스펙이 없는 그림은 «그릴 차례»로 적고 넘어간다. 하나라도 못 그리면 끝 코드 1.
 * `--styled`는 개념서와 칠판의 제품 스타일로 `styled.html`도 만든다.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { renderFigureSpec } from "../../src/lib/figure/renderFigureSpec";
import { styleConceptFigureSvg } from "../../src/lib/textbook/conceptFigureSvg";
import { renderConceptFigureHtml } from "../../src/lib/textbook/render/blocks/conceptFigure";
import { textbookHtmlDocument } from "../../src/lib/textbook/render/html";
import { readJson } from "./io";
import { draftSchema } from "./schema";

async function main(args: string[]) {
  const styled = args.includes("--styled");
  const [file, out, ...only] = args.filter((arg) => arg !== "--styled");
  if (!file || !out)
    throw new Error(
      "사용법: tsx scripts/textbook-formats/figures.ts <원고.json> <출력 폴더> [<그림 id> ...] [--styled]",
    );
  const draft = draftSchema.parse(readJson(file));
  mkdirSync(out, { recursive: true });
  let failed = 0;
  const previews: string[] = [];
  for (const figure of draft.figures ?? []) {
    if (only.length && !only.includes(figure.id)) continue;
    if (!figure.spec) {
      console.log(`${figure.id} · 그릴 차례 · ${figure.request}`);
      continue;
    }
    writeFileSync(
      join(out, `${figure.id}.json`),
      `${JSON.stringify(figure.spec, null, 2)}\n`,
    );
    const result = await renderFigureSpec(figure.spec, { strict: true });
    if (!result.ok) {
      failed++;
      console.log(`${figure.id} · 못 그림 · ${result.error}`);
      continue;
    }
    const svg = join(out, `${figure.id}.svg`);
    writeFileSync(svg, result.svg);
    if (process.platform === "darwin")
      spawnSync("qlmanage", ["-t", "-s", "900", "-o", out, svg], {
        stdio: "ignore",
      });
    console.log(`${figure.id} · 그림 · ${svg}`);
    if (styled) {
      try {
        const shaped = {
          id: figure.id,
          alt: figure.alt,
          size: figure.size,
          svg: styleConceptFigureSvg(result.svg),
        };
        previews.push(
          `<section class="figure-preview"><div class="tb-concept-book"><h2>${figure.id} · 개념서</h2>${renderConceptFigureHtml(shaped, `preview-book-${figure.id}`, "book")}</div><div><h2>${figure.id} · 칠판</h2><div class="tb-lecture-board">${renderConceptFigureHtml(shaped, `preview-board-${figure.id}`, "board")}</div></div></section>`,
        );
      } catch (error) {
        failed++;
        console.log(
          `${figure.id} · 스타일 변환 실패 · ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
  }
  if (styled) {
    const preview = join(out, "styled.html");
    const css =
      ".tb-measure{position:static;padding:8mm}.figure-preview{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6mm;max-width:200mm;margin:0 auto}.figure-preview h2{font:700 11pt sans-serif;margin:0 0 4mm}";
    writeFileSync(
      preview,
      textbookHtmlDocument(
        "교재 개념 그림",
        `<main class="tb-measure">${previews.join("")}</main>`,
        "",
        css,
      ),
    );
    console.log(`개념서 · 칠판 · ${preview}`);
  }
  if (failed) process.exitCode = 1;
}

main(process.argv.slice(2)).catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
