import type { DescriptivePrintItem } from "@/lib/print/descriptive";
import {
  isReasoningItem,
  paginateRubrics,
  solutionParagraphs,
  type ReasoningMetrics,
} from "./reasoningLayout";

const height = (node: Element) => node.getBoundingClientRect().height;

/** Read the actual unscaled pages, including after a font or width change.
 * Collect each paragraph/row once even if a previous pass split the table.
 * Only headings and table chrome can repeat, never the marked content. */
export function measureReasoning(
  root: HTMLElement,
  items: DescriptivePrintItem[],
) {
  const sections = new Map<number, Element[]>();
  let capacity = Infinity;
  let gap = 0;
  for (const part of root.querySelectorAll<HTMLElement>(
    "[data-reasoning-rubric]",
  )) {
    const number = Number(part.dataset.reasoningRubric);
    const group = sections.get(number) ?? [];
    group.push(part);
    sections.set(number, group);
    const body = part.closest("[data-descriptive-rubrics]")!;
    const footer = body.closest("[data-print-page]")!.querySelector("footer")!;
    capacity = Math.min(
      capacity,
      footer.getBoundingClientRect().top - body.getBoundingClientRect().top,
    );
    gap = parseFloat(getComputedStyle(body).rowGap) || 0;
  }
  const metrics: (ReasoningMetrics | null)[] = [];
  for (const item of items) {
    if (!isReasoningItem(item)) {
      metrics.push(null);
      continue;
    }
    const parts = sections.get(item.number) ?? [];
    const all = (selector: string) =>
      parts.flatMap((part) => Array.from(part.querySelectorAll(selector)));
    const paragraphs = all("[data-reasoning-paragraph]");
    const rows = all("[data-criterion]");
    const table = all("[data-reasoning-table]")[0];
    const headings = all("h3");
    const answers = all("[data-reasoning-answer]");
    const endings = all("[data-reasoning-ending]");
    if (
      !table ||
      !headings.length ||
      !paragraphs.length ||
      !rows.length ||
      answers.length !== 1 ||
      endings.length !== 1 ||
      paragraphs.length !== solutionParagraphs(item.data.modelAnswer).length ||
      paragraphs.some(
        (p, i) => p.getAttribute("data-reasoning-paragraph") !== String(i),
      ) ||
      rows.length !== item.data.rubric.criteria.length ||
      rows.some(
        (row, i) =>
          row.getAttribute("data-criterion") !==
          item.data.rubric.criteria[i].criterionId,
      )
    )
      return null;
    const measured: ReasoningMetrics = {
      heading: Math.max(...headings.map(height)),
      answer: height(answers[0]),
      paragraphs: paragraphs.map(height),
      tableHead: height(table) - height(table.querySelector("tbody")!),
      rows: rows.map(height),
      ending: height(endings[0]),
    };
    // A missing layout box is not free space for the next block.
    if (
      [
        measured.heading,
        measured.answer,
        ...measured.paragraphs,
        measured.tableHead,
        ...measured.rows,
        measured.ending,
      ].some((size) => !Number.isFinite(size) || size <= 0)
    )
      return null;
    metrics.push(measured);
  }
  // Keep a small reserve for subpixel borders and fractional mm conversions.
  return paginateRubrics(metrics, capacity - 3, gap);
}
