import type { TextbookSemantic } from "@/contracts/textbookSemantic.contract";
import { renderTextbookLabel as label } from "../markdown";
import { renderConceptFigureHtml } from "./conceptFigure";
import { dialogueMarkdownHtml as md } from "./dialogue";

function renderSieve(n: number): string {
  const prime = Array<boolean>(n + 1).fill(true);
  prime[1] = false;
  for (let divisor = 2; divisor * divisor <= n; divisor++) {
    if (!prime[divisor]) continue;
    for (let multiple = divisor * divisor; multiple <= n; multiple += divisor) {
      prime[multiple] = false;
    }
  }
  const cells = prime
    .slice(1)
    .map(
      (value, index) =>
        `<span class="${value ? "tb-sieve-prime" : "tb-sieve-crossed"}">${index + 1}</span>`,
    );
  return `<figure class="tb-sieve"><div class="tb-sieve-grid">${cells.join("")}</div><figcaption>${md(`$1$부터 $${n}$까지 — 남은 수가 소수`)}</figcaption></figure>`;
}

type ConceptBook = Extract<
  NonNullable<TextbookSemantic["node"]>,
  { kind: "conceptBook" }
>;

export function renderConceptBookBlockHtml(
  { block, figure }: ConceptBook,
  placementId: string,
): string {
  let content: string;
  switch (block.kind) {
    case "head":
      content = `<div class="tb-book-heading"><span>${block.n}</span><h3>${label(block.title)}</h3></div>`;
      break;
    case "text":
      content = md(block.markdown);
      break;
    case "box":
      content = `<div class="tb-book-definition">${block.lines.map((line) => md(line)).join("")}</div>`;
      break;
    case "note":
      content = `<div class="tb-book-note"><span aria-hidden="true">›</span><div>${md(block.markdown)}</div></div>`;
      break;
    case "see":
      content = `<div class="tb-book-labelled"><span class="tb-book-chip">보기</span><div>${md(block.markdown)}</div></div>`;
      break;
    case "steps":
      content = `<ol>${block.items.map((item) => `<li>${md(item)}</li>`).join("")}</ol>`;
      break;
    case "example":
      content = `<div class="tb-book-example"><div class="tb-book-labelled"><span class="tb-book-chip">${label(block.label)}</span><div>${md(block.problem)}</div></div><div class="tb-book-labelled tb-book-solution"><span class="tb-book-chip">풀이</span><div>${md(block.solution)}</div></div></div>`;
      break;
    case "sieve":
      content = renderSieve(block.n);
      break;
    case "figure":
      if (!figure) return "";
      content = renderConceptFigureHtml(
        figure,
        placementId,
        "book",
        block.caption ? md(block.caption) : "",
      );
      break;
  }
  return `<div class="tb-concept-book" data-book-kind="${block.kind}">${content}</div>`;
}

export const TEXTBOOK_CONCEPT_BOOK_CSS = `
.tb-concept-book{color:var(--tb-format-ink);font-size:10.6pt;line-height:1.82;word-break:keep-all}
.tb-book-heading{display:flex;gap:2.5mm;align-items:center;border-bottom:.5pt solid var(--tb-format-edge);padding:1.5mm 0}
.tb-concept-book .tb-book-heading h3{font-size:13pt;margin:0}
.tb-book-heading>span{display:grid;place-items:center;min-width:6mm;height:6mm;border-radius:1.5mm;background:var(--tb-format-accent);color:var(--tb-format-paper);font-size:9.5pt;font-weight:700}
.tb-book-definition{background:var(--tb-format-definition);border-radius:2mm;padding:2mm 3.5mm}
.tb-book-definition p{margin-bottom:.6mm}
.tb-book-note,.tb-book-labelled{display:flex;align-items:baseline;gap:2mm}
.tb-book-note{font-size:10pt;color:var(--tb-format-secondary)}
.tb-book-note>span{color:var(--tb-format-accent);font-weight:700}
.tb-book-chip{flex:none;border:.45pt solid var(--tb-format-edge);padding:0 2mm;border-radius:10mm;color:var(--tb-format-accent);font-size:8pt;font-weight:700;line-height:1.7}
.tb-book-example{border:.5pt solid var(--tb-format-edge);border-radius:2mm;padding:2mm 3.5mm}
.tb-book-solution{margin-top:2mm;padding-top:2mm;border-top:.5pt dashed var(--tb-format-edge);color:var(--tb-format-secondary)}
.tb-book-solution .tb-book-chip{border-color:var(--tb-format-solution-line);color:var(--tb-format-solution-ink)}
.tb-sieve{max-width:117mm;margin:2mm auto 0;text-align:center}
.tb-sieve-grid{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:1mm;font-size:9.5pt;font-variant-numeric:tabular-nums}
.tb-sieve-grid span{padding:.35mm 0;border-radius:1mm}
.tb-sieve-crossed{color:var(--tb-format-sieve-crossed);text-decoration:line-through}
.tb-sieve-prime{color:var(--tb-format-paper);background:var(--tb-format-accent);font-weight:700}
.tb-sieve figcaption,.tb-concept-figure figcaption{margin-top:1mm;color:var(--tb-format-muted);font-size:8.5pt}
`;
