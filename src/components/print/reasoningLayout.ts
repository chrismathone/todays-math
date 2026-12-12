import { REASONING_REQUIREMENT_ID } from "@/lib/examStudy/families/reasoning/types";
import type { DescriptivePrintItem } from "@/lib/print/descriptive";

export function isReasoningItem({ data }: DescriptivePrintItem) {
  return (
    data.requirements.length === 1 &&
    data.requirements[0].requirementId === REASONING_REQUIREMENT_ID
  );
}

export function solutionParagraphs(text: string) {
  return text.split(/\r?\n/).filter((line) => line.trim());
}

/** One half-open range over the paragraphs, then the complete criterion rows. */
export type RubricSlice = { start: number; end: number };
export type RubricPageItem = DescriptivePrintItem & { slice?: RubricSlice };
export type RubricLayout = { index: number; slice?: RubricSlice }[][];

export interface ReasoningMetrics {
  heading: number;
  answer: number;
  paragraphs: number[];
  tableHead: number;
  rows: number[];
  ending: number;
}

interface Block {
  index: number;
  offset: number;
  height: number;
  /** Heading/answer/table head that must accompany this block at a page break. */
  atTop: number;
  /** Additional space before this block when following the preceding one. */
  after: number;
  kind: "paragraph" | "table" | "row";
}

function blocksFor(item: ReasoningMetrics, index: number, gap: number) {
  const blocks: Block[] = item.paragraphs.map((height, offset) => ({
    index,
    offset,
    height,
    atTop: item.heading + (offset === 0 ? item.answer : 0),
    after: offset === 0 ? gap + item.heading + item.answer : 0,
    kind: "paragraph",
  }));
  item.rows.forEach((height, i) => {
    blocks.push({
      index,
      offset: item.paragraphs.length + i,
      // The final criterion, carry-forward note and score line travel together.
      height: height + (i === item.rows.length - 1 ? item.ending : 0),
      atTop: item.heading + item.tableHead,
      after: i === 0 ? item.tableHead : 0,
      kind: i === 0 ? "table" : "row",
    });
  });
  return blocks;
}

/** Minimize physical pages first. Among equally short layouts prefer intact
 * tables, then balanced pages without isolated opening or closing paragraphs. */
function packRun(blocks: Block[], capacity: number): RubricLayout | null {
  const best: { pages: number; cost: number; end: number }[] = [];
  best[blocks.length] = { pages: 0, cost: 0, end: blocks.length };
  for (let i = blocks.length - 1; i >= 0; i--) {
    let height = blocks[i].atTop;
    for (let j = i; j < blocks.length; j++) {
      const block = blocks[j];
      height += block.height + (i === j ? 0 : block.after);
      if (height > capacity) break;
      const rest = best[j + 1];
      if (!rest) continue;
      const next = blocks[j + 1];
      let cost = rest.cost + ((capacity - height) / capacity) ** 2;
      if (next?.index === block.index) {
        if (next.kind === "row") cost += 1;
        else if (next.kind === "paragraph") {
          const single = block.offset === 0 || blocks[j + 2]?.kind === "table";
          cost += single ? 0.25 : 0.04;
        } else cost += 0.02;
      }
      const pages = 1 + rest.pages;
      const prev = best[i];
      if (
        !prev ||
        pages < prev.pages ||
        (pages === prev.pages && cost < prev.cost)
      )
        best[i] = { pages, cost, end: j + 1 };
    }
  }
  // An indivisible paragraph or row cannot fit. Never scale or clip it.
  if (!best[0]) return null;
  const pages: RubricLayout = [];
  for (let i = 0; i < blocks.length;) {
    const end = best[i].end;
    const page: RubricLayout[number] = [];
    while (i < end) {
      const { index, offset } = blocks[i];
      do {
        i++;
      } while (i < end && blocks[i].index === index);
      page.push({
        index,
        slice: { start: offset, end: blocks[i - 1].offset + 1 },
      });
    }
    pages.push(page);
  }
  return pages;
}

/** Non-reasoning r2 sheets retain their original single-item page boundaries. */
export function paginateRubrics(
  metrics: (ReasoningMetrics | null)[],
  capacity: number,
  gap: number,
): RubricLayout | null {
  const pages: RubricLayout = [];
  let run: Block[] = [];
  for (const [index, item] of metrics.entries()) {
    if (item) {
      run.push(...blocksFor(item, index, gap));
    } else {
      const packed = packRun(run, capacity);
      if (!packed) return null;
      pages.push(...packed, [{ index }]);
      run = [];
    }
  }
  const packed = packRun(run, capacity);
  return packed && [...pages, ...packed];
}
