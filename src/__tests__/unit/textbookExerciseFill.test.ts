// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import {
  fitMeasuredExercises,
  keepsExercisePage,
} from "@/lib/textbook/layout/exerciseFill";
import {
  blockWidthMm,
  type BlockPlacement,
  type TextbookLayout,
} from "@/lib/textbook/layout/paginate";
import { createTextbookRenderModel } from "@/lib/textbook/render/model";
import { textbookFixture } from "../helpers/textbookFixture";

const placement = (id: string, heightMm = 35): BlockPlacement => ({
  blockId: id,
  column: 1,
  xMm: 18,
  yMm: 30,
  widthMm: 80,
  heightMm,
});
const layout = (...blocks: BlockPlacement[][]): TextbookLayout => ({
  pages: blocks.map((values, index) => ({
    physicalPageIndex: index + 1,
    printedPageLabel: String(index + 1),
    unitKey: "one",
    sectionKey: "one",
    unitTitle: "단원",
    sectionTitle: "소단원",
    kind: "content",
    blocks: values,
  })),
  pageMap: [],
  issues: [],
  nextPhysicalPageIndex: blocks.length + 1,
});

describe("whole-page work space when adding approved exercises", () => {
  it("only accepts additions on the activity's original last page", () => {
    const original = layout([placement("a")], [placement("b")]);
    expect(
      keepsExercisePage(
        original,
        layout([placement("a")], [placement("b"), placement("new")]),
        ["new"],
        "b",
      ),
    ).toBe(true);
    expect(
      keepsExercisePage(
        original,
        layout([placement("a"), placement("new")], [placement("b")]),
        ["new"],
        "b",
      ),
    ).toBe(false);
    expect(
      keepsExercisePage(
        original,
        layout([placement("a")], [placement("b")], [placement("new")]),
        ["new"],
        "b",
      ),
    ).toBe(false);
  });

  it("takes one candidate per bank ID, family or stem within the remaining edition quota", () => {
    const source = textbookFixture(1, 2);
    const section = createTextbookRenderModel(source, "student").sections[0];
    const anchor = section.blocks.findLast((block) => block.kind === "problem");
    if (anchor?.kind !== "problem") throw new Error("Missing practice fixture");
    const groups = [
      ["a", "id:1", "family:1", "stem:1"],
      ["same-id", "id:1", "family:5", "stem:5"],
      ["same-family", "id:2", "family:1", "stem:2"],
      ["same-stem", "id:3", "family:3", "stem:1"],
      ["b", "id:4", "family:4", "stem:4"],
      ["over-quota", "id:6", "family:6", "stem:6"],
    ].map(([id, ...keys]) => ({
      sectionKey: section.sectionKey,
      afterBlockId: anchor.id,
      keys,
      blocks: [{ ...anchor, id, itemId: id }],
    }));
    const measurements = [
      ...section.blocks,
      ...groups.flatMap(({ blocks }) => blocks),
    ].map((block) => ({
      blockId: block.id,
      heightMm: 30,
      widthMm: blockWidthMm(source.config, block),
    }));
    const outcome = fitMeasuredExercises({
      sections: [section],
      measurements,
      config: source.config,
      options: { firstPhysicalPageIndex: 2 },
      groups,
      limit: 2,
      usedKeys: new Set(),
    });
    expect(outcome.acceptedBlockIds).toEqual(["a", "b"]);
    expect(outcome.baseline.pages).toHaveLength(1);
  });

  it("keeps the decode budget of the page and of the solutions book, counting each image once", () => {
    const source = textbookFixture(1, 2);
    const section = createTextbookRenderModel(source, "student").sections[0];
    const anchor = section.blocks.findLast((block) => block.kind === "problem");
    if (anchor?.kind !== "problem") throw new Error("Missing practice fixture");
    const MiB = 2 ** 20;
    const images: Record<string, [string, number][]> = {
      "scan-1": [["https://textbook.invalid/assets/x", 40 * MiB]],
      "scan-2": [["https://textbook.invalid/assets/y", 40 * MiB]],
      shown: [["https://textbook.invalid/assets/z", 40 * MiB]],
      plain: [],
      qr: [["data:image/png;base64,AA", 10 * MiB]],
    };
    const groups = Object.keys(images).map((id) => ({
      sectionKey: section.sectionKey,
      afterBlockId: anchor.id,
      keys: [`id:${id}`],
      blocks: [{ ...anchor, id, itemId: id }],
    }));
    const measurements = [
      ...section.blocks.map((block) => ({ block, heightMm: 30 })),
      ...groups.flatMap(({ blocks }) =>
        blocks.map((block) => ({ block, heightMm: 4 })),
      ),
    ].map(({ block, heightMm }) => ({
      blockId: block.id,
      heightMm,
      widthMm: blockWidthMm(source.config, block),
    }));
    const fit = (pageBytesLeft: number, bookBytesLeft: number) =>
      fitMeasuredExercises({
        sections: [section],
        measurements,
        config: source.config,
        options: { firstPhysicalPageIndex: 2 },
        groups,
        limit: 10,
        usedKeys: new Set(),
        images: {
          pageBytesLeft,
          bookBytesLeft,
          inBook: (src) => !src.startsWith("data:"),
          seen: new Set(["https://textbook.invalid/assets/z"]),
          of: (group) => new Map(images[group.blocks[0].id]),
        },
      });
    const roomy = fit(50 * MiB, 50 * MiB);
    expect(roomy.acceptedBlockIds).toEqual(["scan-1", "shown", "plain", "qr"]);
    expect(roomy.bookImageBytesSpent).toBe(40 * MiB);
    // Each budget refuses on its own: the solutions book while the page has room, and the page
    // while the book has room (the student QR adds to the page only).
    const bookBound = fit(200 * MiB, 50 * MiB);
    expect(bookBound.acceptedBlockIds).toEqual([
      "scan-1",
      "shown",
      "plain",
      "qr",
    ]);
    expect(bookBound.bookImageBytesSpent).toBe(40 * MiB);
    const pageBound = fit(50 * MiB, 200 * MiB);
    expect(pageBound.acceptedBlockIds).toEqual([
      "scan-1",
      "shown",
      "plain",
      "qr",
    ]);
    expect(fit(45 * MiB, 200 * MiB).acceptedBlockIds).toEqual([
      "scan-1",
      "shown",
      "plain",
    ]);
    // A page or book already past its budget still takes candidates that add no image to it.
    const spent = fit(-1, -1);
    expect(spent.acceptedBlockIds).toEqual(["shown", "plain"]);
    expect(spent.bookImageBytesSpent).toBe(0);
  });

  it("will not fit by narrowing work space, losing a joined heading, or splitting an example pair", () => {
    const joined = { ...placement("heading"), inlineHeading: true as const };
    const original = layout([placement("a"), joined]);
    expect(
      keepsExercisePage(
        original,
        layout([placement("a", 30), joined, placement("new")]),
        ["new"],
        "a",
      ),
    ).toBe(false);
    expect(
      keepsExercisePage(
        original,
        layout([placement("a"), placement("heading"), placement("new")]),
        ["new"],
        "a",
      ),
    ).toBe(false);
    expect(
      keepsExercisePage(
        original,
        layout([placement("a"), joined, placement("example")]),
        ["example", "check"],
        "a",
      ),
    ).toBe(false);
  });
});

describe("the chunk page's decode count for exercise fill", () => {
  it("loads every document of a chunk through the one loader that counts its images", () => {
    // Local samples load no document outside the final and chosen ones, so a bare `loadReady(page`
    // in `renderChunk` would leave the page budget short without any sample failing (10차 검수 6번).
    const source = readFileSync(
      path.resolve("src/lib/textbook/render/server.ts"),
      "utf8",
    );
    const start = source.indexOf("async function renderChunk(");
    const end = source.indexOf("\nexport ", start);
    expect(start).toBeGreaterThan(0);
    const body = source.slice(start, end);
    expect(body.match(/\bloadReady\(page\b/g)).toHaveLength(1);
    expect(body).toMatch(
      /const loadPage = async \(html: string\) => \{\s*await loadReady\(page, html\);/,
    );
  });
});
