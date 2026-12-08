import type { TextbookSemantic } from "@/contracts/textbookSemantic.contract";
import { escapeHtml as esc } from "../markdown";
import { renderConceptFigureHtml } from "./conceptFigure";
import { dialogueMarkdownHtml as md } from "./dialogue";
import { imageHtml, type RenderResources } from "./shared";

type Lecture = Extract<
  NonNullable<TextbookSemantic["node"]>,
  { kind: "lecture" }
>;

export function renderLectureBlockHtml(
  node: Lecture,
  placementId: string,
  resources?: RenderResources,
): string {
  const { block, speaker, lessonStart } = node;
  const heading = lessonStart
    ? `<div class="tb-lecture-title">${md(block.lessonTitle)}</div>`
    : "";
  const offset = "tb-lecture-offset";
  let content: string;
  switch (block.kind) {
    case "say": {
      const portrait =
        speaker && resources && !speaker.continued
          ? `<div class="tb-lecture-face" data-speaker-id="${esc(speaker.speakerId)}"><span class="tb-portrait-frame tb-expression-${block.expression}">${imageHtml(resources, speaker.portraitAssetId, "", undefined, true)}</span><span>${esc(speaker.name)}</span></div>`
          : "";
      content = `<div class="tb-lecture-say" data-role="${block.role}"${speaker ? ` aria-label="${esc(speaker.name)}"` : ""}>${portrait}<div class="tb-lecture-speech">${md(block.markdown)}${block.purpose === "check-question" ? '<span class="tb-lecture-check">확인 질문</span>' : ""}</div></div>`;
      break;
    }
    case "math":
      content = `<div class="${offset} tb-lecture-math">${block.lines.map((line) => md(line)).join("")}</div>`;
      break;
    case "steps":
      content = `<div class="${offset}"><ol class="tb-lecture-steps">${block.items.map((item) => `<li>${md(item)}</li>`).join("")}</ol></div>`;
      break;
    case "board": {
      const [title, ...body] = block.markdown.split("\n\n");
      const figure = node.figure
        ? renderConceptFigureHtml(node.figure, placementId, "board")
        : "";
      content = `<div class="${offset} tb-lecture-board"><div class="tb-lecture-board-title">${md(title)}</div>${md(body.join("\n\n"))}${figure}</div>`;
      break;
    }
  }
  return `<div class="tb-lecture" data-lecture-kind="${block.kind}">${heading}${content}</div>`;
}

export const TEXTBOOK_LECTURE_CSS = `
.tb-lecture{--tb-lecture-indent:14mm;color:var(--tb-format-ink);font-size:10.6pt;line-height:1.82;word-break:keep-all}
.tb-lecture-title{margin-bottom:2.5mm;padding:1mm 0;border-bottom:.45pt solid var(--tb-format-edge);color:var(--tb-format-accent);font-weight:700}
.tb-lecture-say{display:grid;grid-template-columns:var(--tb-lecture-indent) minmax(0,1fr);align-items:start}
.tb-lecture-face{grid-column:1;display:grid;justify-items:center;gap:.4mm;padding-right:2mm;color:var(--tb-format-muted);font-size:6pt;line-height:1.2;text-align:center}
.tb-lecture-face .tb-portrait-frame{width:10mm;height:10mm;border:.45pt solid var(--tb-format-edge);border-radius:50%;background:var(--tb-format-paper)}
.tb-lecture-speech{grid-column:2}
.tb-lecture-say[data-role^="student"] .tb-lecture-speech{border-left:.75mm solid var(--tb-student1-line,var(--tb-format-student1-line));padding-left:2.8mm}
.tb-lecture-say[data-role="student2"] .tb-lecture-speech{border-left-color:var(--tb-student2-line,var(--tb-format-student2-line))}
.tb-lecture-check{display:inline-block;color:var(--tb-format-muted);font-size:7pt;font-weight:700}
.tb-lecture-offset{margin-left:var(--tb-lecture-indent)}
.tb-lecture-math{display:grid;justify-items:center;gap:.8mm;text-align:center}
.tb-lecture .tb-lecture-math p,.tb-lecture .tb-lecture-math .katex-display{margin:0;text-align:center}
.tb-lecture .tb-lecture-steps li::marker{color:var(--tb-format-accent);font-weight:700}
.tb-lecture-board{padding:2mm 3.5mm;border:1mm solid var(--tb-board-frame,var(--tb-format-board-frame));border-radius:2mm;background:var(--tb-board-bg,var(--tb-format-board-bg));color:var(--tb-board-ink,var(--tb-format-board-ink))}
.tb-lecture-board-title{display:flex;align-items:center;gap:1.5mm;margin-bottom:1mm;color:var(--tb-board-title,var(--tb-format-board-title));font-size:9pt;font-weight:700}
.tb-lecture-board-title:before{content:"";width:1.5mm;height:1.5mm;border:.3mm solid currentColor;transform:rotate(45deg)}
`;
