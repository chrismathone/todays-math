import { describe, expect, it } from "vitest";
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1WrittenPhase2EighthFamilies } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2Eighth";
import { matchesStatisticsFigure } from "@/lib/examStudy/statisticsFigure";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";

const entries = m1WrittenPhase2EighthFamilies.map((author) => {
  const family = createReasoningFamily(author);
  const drafts = author.cases.map((_, variant) => family.generate(0, variant));
  return { title: author.title, family, drafts };
});

describe("Middle 1 advanced-low written strategy variants", () => {
  it.each(entries)(
    "verifies $title and preserves method credit",
    ({ family, drafts }) => {
      const size = [
        "reasoning-m1-phase2-exclusive-signals",
        "reasoning-m1-phase2-sphere-inventory",
        "reasoning-m1-phase2-sphere-cylinder-match",
      ].includes(family.id)
        ? 40
        : 20;
      expect(family.paramDomain).toMatchObject({ kind: "finite", size });
      expect(family.directSelectionOnly).toBe(true);
      expect(family.formats).toEqual(["서술형"]);
      expect(family.difficulties).toEqual(["심화하"]);
      expect(new Set(drafts.map(({ content }) => content)).size).toBe(size);
      for (const draft of drafts) {
        // The verifier re-solves the printed givens, without the author parameters.
        expect(family.verify(draft)).toEqual({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
          errors: [],
        });
        if (draft.rubric?.revision !== 2) throw Error("Missing native rubric");
        expect(draft.rubric.totalPoints).toBe(7);
        expect(draft.rubric.criteria.map(({ points }) => points)).toEqual([
          2, 2, 2, 1,
        ]);
        const methods = draft.rubric.criteria.slice(0, 3);
        for (const [index, criterion] of methods.entries()) {
          expect(criterion.scoring.partial).toEqual([
            { points: 1, condition: expect.any(String) },
          ]);
          expect(criterion.scoring.partial[0].condition).not.toBe(
            criterion.scoring.full,
          );
          expect(criterion.carryForward).toMatchObject({
            rule: "preserve-method-points",
            fromFactKeys: methods.slice(0, index).map(({ factKey }) => factKey),
          });
        }
        expect(family.verify({ ...draft, answer: "$0$" }).valid).toBe(false);
      }
    },
  );

  it("reads both distance distributions from the strict SVG and tests both keys", async () => {
    for (const draft of entries[4].drafts) {
      const columns = await readPrintedColumns(draft, [
        "가 줄기",
        "가 잎",
        "나 줄기",
        "나 잎",
      ]);
      const [left, right] = columns;
      const keys = [24, 240].map((key) => {
        const records = right.map((n) => n * (key / 24));
        const values = Array.from(new Set(records)).filter((record) =>
          left.includes(record),
        );
        return { key, records, values };
      });
      expect(keys.map(({ values }) => values.length).sort()).toEqual([1, 2]);
      const { key, records, values } = keys.find(
        ({ values }) => values.length === 2,
      )!;
      const leftCount = left.filter((value) => values.includes(value)).length;
      const rightCount = records.filter((value) =>
        values.includes(value),
      ).length;
      const [, stem, leaf] = draft.content
        .match(/나 모둠에서 \$(\d+)\\mid(\d)\$에 해당하는/)!
        .map(Number);
      expect(right).toContain(10 * stem + leaf);
      expect(numbers(draft.answer)).toEqual([
        stem,
        leaf,
        ((10 * stem + leaf) * key) / 24,
        ...values,
        leftCount,
        rightCount,
      ]);
    }
  });

  it("recovers both chronological lists from the positions and repeated digit paths in the strict SVG", async () => {
    for (const draft of entries[5].drafts) {
      const [values] = await readPrintedColumns(draft, ["줄기", "잎"]);
      const counts = new Map<number, number>();
      for (const value of values)
        counts.set(value, (counts.get(value) ?? 0) + 1);
      const repeated = [...counts].filter(([, count]) => count > 1);
      expect(values).toHaveLength(8);
      expect(repeated).toHaveLength(1);
      expect(repeated[0][1]).toBe(2);
      // Tuesday takes the second-smallest, the tie, and the two largest.
      const tuesday = [values[1], repeated[0][0], values[6], values[7]];
      const monday = [...values];
      for (const value of tuesday) monday.splice(monday.indexOf(value), 1);
      const tiePosition = draft.content.includes("월요일의 세 번째 기록과 같다")
        ? 2
        : 3;
      expect(monday[tiePosition]).toBe(tuesday[1]);
      expect(monday[0]).toBeLessThan(tuesday[0]);
      expect(tuesday[0]).toBeLessThan(monday[1]);
      expect(monday[3]).toBeLessThan(tuesday[2]);
      expect(numbers(draft.content).slice(-2)).toEqual([
        tuesday[0] - monday[0],
        tuesday[2] - monday[3],
      ]);
      expect(numbers(draft.answer)).toEqual([...monday, ...tuesday]);
    }
  });
});

function numbers(text: string) {
  return [...text.matchAll(/\d+/g)].map((match) => Number(match[0]));
}

async function readPrintedColumns(draft: ExamStudyDraft, headers: string[]) {
  const rendered = await renderFigureSpec(draft.figureSpec, { strict: true });
  if (!rendered.ok) throw Error(rendered.error);
  expect(
    draft.figureSpec && matchesStatisticsFigure(draft.figureSpec, rendered.svg),
  ).toBe(true);
  expect(rendered.droppedDimensions ?? []).toEqual([]);
  const doc = new DOMParser().parseFromString(rendered.svg, "image/svg+xml");
  expect(doc.querySelector("parsererror")).toBeNull();
  const headerBoxes = [...doc.querySelectorAll("text")].filter((box) =>
    headers.includes(box.textContent ?? ""),
  );
  expect(headerBoxes.map((box) => box.textContent)).toEqual(headers);
  const edges = [
    0,
    ...[...doc.querySelectorAll("line[x1]")].map((line) => {
      expect(line.getAttribute("x1")).toEqual(line.getAttribute("x2"));
      return Number(line.getAttribute("x1"));
    }),
    Infinity,
  ];
  expect(edges).toHaveLength(headers.length + 1);

  const rows = new Map<number, Map<number, number[]>>();
  const height = Number(
    doc.documentElement.getAttribute("viewBox")?.split(" ").at(-1),
  );
  for (const cell of doc.querySelectorAll("g[data-label]")) {
    const x = Number(cell.getAttribute("data-x"));
    const y = Number(cell.getAttribute("data-y"));
    const column = edges.findIndex((edge) => x < edge) - 1;
    expect(column).toBeGreaterThanOrEqual(0);
    expect(y).toBeGreaterThan(Number(headerBoxes[0].getAttribute("y")));
    expect(y).toBeLessThan(height);
    const glyphs = [...cell.querySelectorAll("path[data-c]")].map((path) => {
      expect(path.getAttribute("d")).toMatch(/^M/);
      const digit = Number.parseInt(path.getAttribute("data-c")!, 16) - 0x1d7ce;
      expect(digit).toBeGreaterThanOrEqual(0);
      expect(digit).toBeLessThan(10);
      return digit;
    });
    const labels = (cell.getAttribute("data-label") ?? "").split(" ");
    expect(glyphs.join("")).toEqual(labels.join(""));
    const row = rows.get(y) ?? new Map<number, number[]>();
    expect(row.has(column)).toBe(false);
    row.set(column, labels.map(Number));
    rows.set(y, row);
  }

  const orderedRows = [...rows].sort(([left], [right]) => left - right);
  return Array.from({ length: headers.length / 2 }, (_, index) => {
    const values = orderedRows.flatMap(([, row]) => {
      const stem = row.get(2 * index);
      const leaves = row.get(2 * index + 1);
      if (!stem && !leaves) return [];
      if (!stem || !leaves) throw Error("Missing stem or leaf cell");
      expect(stem).toHaveLength(1);
      return leaves.map((leaf) => 10 * stem[0] + leaf);
    });
    expect(values).toEqual([...values].sort((a, b) => a - b));
    return values;
  });
}
