import type { TextbookConfig } from "@/contracts/textbookExchange.contract";
import type { RenderBlock, RenderSection } from "../render/model";
import {
  alignTextbookSpreads,
  paginateTextbookSections,
  TextbookLayoutError,
  type BlockMeasurement,
  type TextbookLayout,
} from "./paginate";

export interface ExerciseFillGroup {
  sectionKey: string;
  afterBlockId: string;
  blocks: RenderBlock[];
  /** Candidate identities include the bank ID, family and stem independently. */
  keys: string[];
}

type MeasuredLayout = Pick<TextbookLayout, "pages" | "nextPhysicalPageIndex">;

function placements(layout: MeasuredLayout) {
  return new Map(
    layout.pages.flatMap((page) =>
      page.blocks.map(
        (block) =>
          [`${page.physicalPageIndex}:${block.blockId}`, block] as const,
      ),
    ),
  );
}

/** Existing activities keep their page, their heading hierarchy and at least their reserved space. */
export function preservesExerciseLayout(
  before: MeasuredLayout,
  after: MeasuredLayout,
): boolean {
  if (
    before.pages.length !== after.pages.length ||
    before.nextPhysicalPageIndex !== after.nextPhysicalPageIndex
  )
    return false;
  if (
    before.pages.some((page, index) => {
      const next = after.pages[index];
      return (
        page.physicalPageIndex !== next.physicalPageIndex ||
        page.kind !== next.kind ||
        page.sectionKey !== next.sectionKey ||
        page.editorialStage !== next.editorialStage ||
        page.printedPageLabel !== next.printedPageLabel
      );
    })
  )
    return false;
  const next = placements(after);
  for (const [key, old] of placements(before)) {
    const placed = next.get(key);
    if (
      !placed ||
      placed.inlineHeading !== old.inlineHeading ||
      placed.continuation !== old.continuation ||
      placed.widthMm + 0.01 < old.widthMm ||
      placed.heightMm + 0.01 < old.heightMm
    )
      return false;
  }
  return true;
}

export function keepsExercisePage(
  before: MeasuredLayout,
  after: MeasuredLayout,
  addedBlockIds: readonly string[],
  afterBlockId: string,
): boolean {
  const page = before.pages.findLast((candidate) =>
    candidate.blocks.some(({ blockId }) => blockId === afterBlockId),
  );
  if (!page || !preservesExerciseLayout(before, after)) return false;
  const next = after.pages.find(
    ({ physicalPageIndex }) => physicalPageIndex === page.physicalPageIndex,
  );
  return addedBlockIds.every((id) =>
    next?.blocks.some(({ blockId }) => blockId === id),
  );
}

type LayoutOptions = Parameters<typeof paginateTextbookSections>[3];

export function fitMeasuredExercises(input: {
  sections: RenderSection[];
  measurements: BlockMeasurement[];
  config: TextbookConfig;
  options: LayoutOptions;
  groups: readonly ExerciseFillGroup[];
  limit: number;
  usedKeys: ReadonlySet<string>;
  /**
   * Decoded image bytes a group may add, within the renderer's decode budget of one page:
   * the chunk's page, and the solutions book that decodes every problem figure of the book.
   * Images the chunk already shows, or an accepted group added, count once.
   */
  images?: {
    pageBytesLeft: number;
    bookBytesLeft: number;
    /** Sources the solutions book decodes as well (figures, not the student QR codes). */
    inBook: (src: string) => boolean;
    seen: ReadonlySet<string>;
    of: (group: ExerciseFillGroup) => ReadonlyMap<string, number>;
  };
}) {
  const makeLayout = (sections: RenderSection[]) => {
    const result = paginateTextbookSections(
      sections,
      input.measurements,
      input.config,
      input.options,
    );
    alignTextbookSpreads(result.pages, sections);
    return result;
  };
  const baseline = makeLayout(input.sections);
  let acceptedSections = input.sections;
  let left = input.limit;
  const accepted = new Map<string, string[]>();
  const used = new Set(input.usedKeys);
  const shown = new Set(input.images?.seen);
  let pageBytesLeft = input.images?.pageBytesLeft ?? Infinity;
  let bookBytesLeft = input.images?.bookBytesLeft ?? Infinity;
  let bookImageBytesSpent = 0;
  for (const group of input.groups) {
    const items = group.blocks.flatMap((block) =>
      block.kind === "problem" ? [block.itemId] : [],
    );
    const images = [...(input.images?.of(group) ?? [])].filter(
      ([src]) => !shown.has(src),
    );
    const pageBytes = images.reduce((sum, [, size]) => sum + size, 0);
    const bookBytes = images.reduce(
      (sum, [src, size]) => sum + (input.images!.inBook(src) ? size : 0),
      0,
    );
    if (
      items.length > left ||
      // A group that adds nothing to a budget is never refused by it, even one already spent. On the page
      // that is rare: each problem carries its student QR (a data: image), so it always adds page bytes;
      // the book budget leaves data: images out, so a figure-free group is always free there.
      (pageBytes > 0 && pageBytes > pageBytesLeft) ||
      (bookBytes > 0 && bookBytes > bookBytesLeft) ||
      group.keys.some((key) => used.has(key))
    )
      continue;
    const previous = accepted.get(group.afterBlockId) ?? [];
    const anchor = previous.at(-1) ?? group.afterBlockId;
    const sections = acceptedSections.map((section) => {
      if (section.sectionKey !== group.sectionKey) return section;
      const at = section.blocks.findIndex(({ id }) => id === anchor);
      if (at < 0) return section;
      return {
        ...section,
        blocks: [
          ...section.blocks.slice(0, at + 1),
          ...group.blocks,
          ...section.blocks.slice(at + 1),
        ],
      };
    });
    let trial: TextbookLayout;
    try {
      trial = makeLayout(sections);
    } catch (error) {
      if (error instanceof TextbookLayoutError) continue;
      throw error;
    }
    const added = group.blocks.map(({ id }) => id);
    if (
      !keepsExercisePage(
        baseline,
        trial,
        [...previous, ...added],
        group.afterBlockId,
      ) ||
      [...accepted].some(
        ([priorAnchor, prior]) =>
          !keepsExercisePage(baseline, trial, prior, priorAnchor),
      )
    )
      continue;
    acceptedSections = sections;
    accepted.set(group.afterBlockId, [...previous, ...added]);
    left -= items.length;
    pageBytesLeft -= pageBytes;
    bookBytesLeft -= bookBytes;
    bookImageBytesSpent += bookBytes;
    images.forEach(([src]) => shown.add(src));
    group.keys.forEach((key) => used.add(key));
  }
  return {
    acceptedBlockIds: [...accepted.values()].flat(),
    baseline,
    usedKeys: used,
    bookImageBytesSpent,
  };
}
